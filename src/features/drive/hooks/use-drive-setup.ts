import { clearMemoriesFeedCache } from "@features/memories/cache";
import { MEMORIES_QUERY_KEYS } from "@features/memories/hooks/use-memories-feed";
import {
  clearRootFolderConfig,
  loadRootFolderConfig,
  saveRootFolderConfig,
  verifyRootFolderAndEnsureSubfolders,
  type DriveApiError,
  type RootFolderConfig,
  type RootFolderVerification,
} from "@services/drive";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const DRIVE_SETUP_QUERY_KEYS = {
  savedConfig: ["drive", "root-folder-config"] as const,
};

interface VerifyFolderParams {
  folderId: string;
  getAccessToken: () => Promise<string | null>;
  onUnauthorized: (reason: string) => void;
}

export class DriveSetupError extends Error {
  readonly driveError: DriveApiError;

  constructor(driveError: DriveApiError) {
    super(driveError.message);
    this.name = "DriveSetupError";
    this.driveError = driveError;
  }
}

export const useSavedRootFolderConfig = () => {
  return useQuery<RootFolderConfig | null>({
    queryKey: DRIVE_SETUP_QUERY_KEYS.savedConfig,
    queryFn: loadRootFolderConfig,
    staleTime: Infinity,
  });
};

export const useVerifyRootFolderMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<RootFolderVerification, DriveSetupError, VerifyFolderParams>({
    mutationFn: async ({ folderId, getAccessToken, onUnauthorized }) => {
      const result = await verifyRootFolderAndEnsureSubfolders(folderId, {
        getAccessToken,
        onUnauthorized,
      });

      if (!result.ok) {
        throw new DriveSetupError(result.error);
      }

      await saveRootFolderConfig(result.data.config);
      return result.data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(DRIVE_SETUP_QUERY_KEYS.savedConfig, data.config);
    },
  });
};

export const useClearRootFolderConfigMutation = () => {
  const queryClient = useQueryClient();

  return useMutation<void, Error, void>({
    mutationFn: async () => {
      await clearRootFolderConfig();
      await clearMemoriesFeedCache();
    },
    onSuccess: () => {
      queryClient.setQueryData(DRIVE_SETUP_QUERY_KEYS.savedConfig, null);
      queryClient.removeQueries({ queryKey: MEMORIES_QUERY_KEYS.all });
    },
  });
};
