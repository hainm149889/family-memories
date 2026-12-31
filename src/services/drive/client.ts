import { getErrorMessage } from "@utils/error";
import type { z } from "zod";

import {
  DRIVE_API_BASE_URL,
  DRIVE_RETRY_BASE_DELAY_MS,
  DRIVE_RETRY_MAX_ATTEMPTS,
} from "./config";
import { DriveErrorPayloadSchema } from "./schemas";
import type { DriveApiError, DriveResult } from "./types";

const RETRYABLE_STATUS_CODES = new Set<number>([429, 500, 503]);

export interface DriveRequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  query?: Record<string, string | number | boolean | undefined>;
  body?: Record<string, unknown>;
  signal?: AbortSignal;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized?: (reason: string) => void;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function buildDriveUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
): string {
  const url = new URL(`${DRIVE_API_BASE_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function mapHttpError(status: number, rawBody: unknown): DriveApiError {
  const parsed = DriveErrorPayloadSchema.safeParse(rawBody);
  const apiMessage = parsed.success ? parsed.data.error.message : undefined;
  const apiReason = parsed.success ? parsed.data.error.errors?.[0]?.reason : undefined;

  if (status === 401) {
    return {
      kind: "unauthorized",
      statusCode: 401,
      message: 'Phiên đăng nhập Google đã hết hạn. Vui lòng bấm "Đăng nhập lại".',
      detail: apiMessage,
    };
  }

  if (status === 403) {
    const isRateLimitReason =
      apiReason === "rateLimitExceeded" || apiReason === "userRateLimitExceeded";
    if (isRateLimitReason) {
      return {
        kind: "rate_limited",
        statusCode: 403,
        message: "Google Drive tạm thời giới hạn lượt truy cập. Vui lòng thử lại sau ít phút.",
        detail: apiMessage,
      };
    }

    return {
      kind: "forbidden",
      statusCode: 403,
      message:
        "Tài khoản của bạn chưa được chia sẻ quyền truy cập thư mục gia đình này. Vui lòng liên hệ chủ nhóm để được cấp quyền Editor trên Google Drive.",
      detail: apiMessage,
    };
  }

  if (status === 404) {
    return {
      kind: "not_found",
      statusCode: 404,
      message:
        "Không tìm thấy thư mục Google Drive với ID này. Hãy kiểm tra lại ID hoặc xác nhận thư mục đã được chia sẻ với bạn.",
      detail: apiMessage,
    };
  }

  if (status === 429) {
    return {
      kind: "rate_limited",
      statusCode: 429,
      message: "Quá nhiều yêu cầu tới Google Drive. Vui lòng thử lại sau giây lát.",
      detail: apiMessage,
    };
  }

  if (status >= 500) {
    return {
      kind: "server_error",
      statusCode: status,
      message: "Máy chủ Google Drive đang bận hoặc gặp sự cố. Vui lòng thử lại.",
      detail: apiMessage,
    };
  }

  return {
    kind: "unknown",
    statusCode: status,
    message: apiMessage ?? `Yêu cầu Google Drive thất bại (HTTP ${status}).`,
    detail: apiMessage,
  };
}

export async function driveJsonRequest<T>(
  options: DriveRequestOptions,
  schema: z.ZodType<T>,
): Promise<DriveResult<T>> {
  const { method = "GET", path, query, body, signal, getAccessToken, onUnauthorized } = options;

  const accessToken = await getAccessToken();
  if (!accessToken) {
    const message = "Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.";
    onUnauthorized?.(message);
    return {
      ok: false,
      error: {
        kind: "unauthorized",
        statusCode: 401,
        message,
      },
    };
  }

  const url = buildDriveUrl(path, query);

  for (let attempt = 0; attempt < DRIVE_RETRY_MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        method,
        signal,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const responseJson: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        if (RETRYABLE_STATUS_CODES.has(response.status) && attempt < DRIVE_RETRY_MAX_ATTEMPTS - 1) {
          const delayMs = DRIVE_RETRY_BASE_DELAY_MS * 2 ** attempt;
          await sleep(delayMs);
          continue;
        }

        const mappedError = mapHttpError(response.status, responseJson);
        if (mappedError.kind === "unauthorized") {
          onUnauthorized?.(mappedError.message);
        }
        return { ok: false, error: mappedError };
      }

      const parsed = schema.safeParse(responseJson);
      if (!parsed.success) {
        return {
          ok: false,
          error: {
            kind: "validation_error",
            statusCode: response.status,
            message: "Dữ liệu trả về từ Google Drive không đúng định dạng mong đợi.",
            detail: parsed.error.issues
              .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
              .join("; "),
          },
        };
      }

      return { ok: true, data: parsed.data };
    } catch (error: unknown) {
      if (attempt < DRIVE_RETRY_MAX_ATTEMPTS - 1) {
        const delayMs = DRIVE_RETRY_BASE_DELAY_MS * 2 ** attempt;
        await sleep(delayMs);
        continue;
      }

      return {
        ok: false,
        error: {
          kind: "network_error",
          message: "Không thể kết nối tới Google Drive. Vui lòng kiểm tra kết nối mạng.",
          detail: getErrorMessage(error),
        },
      };
    }
  }

  return {
    ok: false,
    error: {
      kind: "unknown",
      message: "Không thể hoàn thành yêu cầu tới Google Drive.",
    },
  };
}
