export function getErrorMessage(error: unknown, fallback = "Đã xảy ra lỗi không xác định."): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  if (typeof error === "string" && error.trim().length > 0) {
    return error;
  }

  return fallback;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Extracts a Google Drive folder ID from either a raw ID or a full Drive folder URL.
 * Supports:
 * - https://drive.google.com/drive/folders/<ID>?usp=sharing
 * - https://drive.google.com/drive/u/0/folders/<ID>
 * - https://drive.google.com/open?id=<ID>
 * - raw folder ID strings
 */
export function extractDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed.length === 0) {
    return null;
  }

  const folderPathMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderPathMatch?.[1]) {
    return folderPathMatch[1];
  }

  const queryIdMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (queryIdMatch?.[1]) {
    return queryIdMatch[1];
  }

  const rawIdMatch = trimmed.match(/^[a-zA-Z0-9_-]{10,}$/);
  if (rawIdMatch?.[0]) {
    return rawIdMatch[0];
  }

  return null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function getDisplayNameFromEmail(email: string): string {
  const localPart = email.trim().split("@")[0] ?? "Dev User";
  const cleaned = localPart.replace(/[._-]+/g, " ").trim();
  if (cleaned.length === 0) {
    return "Dev User";
  }
  return cleaned.replace(/\b\w/g, (char) => char.toUpperCase());
}
