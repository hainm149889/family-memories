import { Button } from "@components/button";
import { InputField } from "@components/input-field";
import { NoticeBox } from "@components/notice-box";
import { Pressable } from "@components/pressable";
import { Screen } from "@components/screen";
import { StatusBanner } from "@components/status-banner";
import { useAuth } from "@features/auth";
import { AppScreen, type AuthStackParamList } from "@navigation/screen-types";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getDefaultRootFolderId, type DriveApiError } from "@services/drive";
import { extractDriveFolderId } from "@utils/error";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";

import {
  useClearRootFolderConfigMutation,
  useSavedRootFolderConfig,
  useVerifyRootFolderMutation,
} from "../hooks/use-drive-setup";

type SetupNavigationProp = NativeStackNavigationProp<
  AuthStackParamList,
  AppScreen.Setup
>;

export const Setup = () => {
  const navigation = useNavigation<SetupNavigationProp>();
  const { state, getValidAccessToken, markSessionExpired, signOut } = useAuth();

  const [folderInput, setFolderInput] = useState<string>(getDefaultRootFolderId());
  const [validationError, setValidationError] = useState<DriveApiError | null>(null);

  const savedConfigQuery = useSavedRootFolderConfig();
  const verifyMutation = useVerifyRootFolderMutation();
  const clearMutation = useClearRootFolderConfigMutation();

  const savedConfig = savedConfigQuery.data ?? null;

  useEffect(() => {
    if (!savedConfig) {
      return;
    }
    setFolderInput((current) => (current.trim().length > 0 ? current : savedConfig.rootFolderId));
  }, [savedConfig]);

  if (state.status !== "authenticated") {
    return null;
  }

  const isDevEmailSession = state.mode === "dev_email";
  const isChecking = verifyMutation.isPending;

  const activeError: DriveApiError | null =
    validationError ?? verifyMutation.error?.driveError ?? null;

  const handleVerifyFolder = async () => {
    setValidationError(null);
    verifyMutation.reset();

    if (isDevEmailSession) {
      setValidationError({
        kind: "unauthorized",
        message:
          "Bạn đang dùng phiên đăng nhập Email giả lập (Dev/Simulator) nên chưa có token Google Drive thật. Để kết nối Drive thật, hãy đăng xuất và đăng nhập bằng Google OAuth.",
      });
      return;
    }

    const extractedId = extractDriveFolderId(folderInput);
    if (!extractedId) {
      setValidationError({
        kind: "invalid_folder",
        message:
          "ID hoặc đường dẫn thư mục không hợp lệ. Hãy dán Folder ID hoặc URL đầy đủ từ Google Drive.",
      });
      return;
    }

    try {
      const data = await verifyMutation.mutateAsync({
        folderId: extractedId,
        getAccessToken: getValidAccessToken,
        onUnauthorized: markSessionExpired,
      });
      setFolderInput(data.config.rootFolderId);
    } catch {
      // Error state is handled by verifyMutation.error
    }
  };

  const handleResetFolder = async () => {
    setValidationError(null);
    verifyMutation.reset();
    await clearMutation.mutateAsync();
    setFolderInput("");
  };

  const connectedData = verifyMutation.data ?? null;

  return (
    <Screen>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow px-6 py-6"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mx-auto w-full max-w-md gap-5">
            {/* Header & Sign out */}
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                  Cấu hình Drive
                </Text>
                <Text className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Milestone 1 • Kết nối thư mục gia đình
                </Text>
              </View>
              <Button
                accessibilityRole="button"
                variant="outline"
                size="sm"
                onPress={() => {
                  void signOut();
                }}
                className="h-9 px-1"
              >
                <Text className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Đăng xuất
                </Text>
              </Button>
            </View>

            {/* User card */}
            <View className="gap-2 rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Tài khoản đã đăng nhập
                </Text>
                {isDevEmailSession ? (
                  <View className="rounded-full bg-amber-100 px-2.5 py-0.5 dark:bg-amber-900/50">
                    <Text className="text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                      DEV EMAIL
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {state.user.name}
              </Text>
              <Text className="text-sm text-slate-600 dark:text-slate-300">
                {state.user.email}
              </Text>
            </View>

            {isDevEmailSession ? (
              <NoticeBox tone="warning">
                <Text className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                  Đang ở chế độ giả lập (Dev / Simulator)
                </Text>
                <Text className="mt-0.5 text-xs leading-5 text-amber-800 dark:text-amber-300">
                  Bạn đã đăng nhập nhanh bằng email để kiểm tra giao diện mà không cần browser. Phiên này không có token Google Drive thật nên thao tác kiểm tra thư mục Drive sẽ không gọi API thật.
                </Text>
              </NoticeBox>
            ) : null}

            {/* Folder ID config form */}
            <View className="gap-4 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <InputField
                label="ID hoặc URL thư mục Google Drive gốc"
                value={folderInput}
                onChangeText={setFolderInput}
                placeholder="Ví dụ: 1aBcDeFgHiJkLmNoPqRsTuVwXyZ"
                helperText="Dán ID thư mục hoặc đường dẫn đầy đủ (ví dụ: https://drive.google.com/drive/folders/...). Tài khoản cần quyền Editor để tải lên và tạo thư mục con."
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isChecking}
                showClearButton
              />

              <Button
                accessibilityRole="button"
                disabled={isChecking || folderInput.trim().length === 0}
                onPress={() => {
                  void handleVerifyFolder();
                }}
                className="h-12 rounded-2xl bg-blue-600 active:bg-blue-700"
              >
                {isChecking ? (
                  <View className="flex-row items-center gap-2">
                    <ActivityIndicator color="#ffffff" size="small" />
                    <Text className="text-sm font-semibold text-white">
                      Đang kiểm tra kết nối...
                    </Text>
                  </View>
                ) : (
                  <Text className="text-sm font-semibold text-white">
                    Kiểm tra & Kết nối thư mục
                  </Text>
                )}
              </Button>

              {activeError ? (
                <StatusBanner
                  tone={activeError.kind === "forbidden" ? "warning" : "error"}
                  title={
                    activeError.kind === "forbidden"
                      ? "Chưa có quyền truy cập (403)"
                      : activeError.kind === "not_found"
                        ? "Không tìm thấy thư mục (404)"
                        : "Kiểm tra kết nối thất bại"
                  }
                  message={activeError.message}
                />
              ) : null}

              {connectedData ? (
                <View className="gap-3">
                  <StatusBanner
                    tone={connectedData.canWrite ? "success" : "warning"}
                    title={`Đã kết nối: ${connectedData.config.rootFolderName}`}
                    message={
                      connectedData.canWrite
                        ? "Tài khoản có quyền Editor. 3 thư mục con đã sẵn sàng."
                        : "Bạn chỉ có quyền Xem (Viewer). Liên hệ chủ nhóm nếu cần tải lên ảnh/video/nhạc."
                    }
                  />
                  <View className="gap-2 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                    {connectedData.subfolderChecks.map((item) => (
                      <View
                        key={item.name}
                        className="flex-row items-center justify-between"
                      >
                        <Text className="text-sm font-medium text-slate-800 dark:text-slate-100">
                          {item.name}/
                        </Text>
                        <Text
                          className={`text-xs font-semibold ${
                            item.status === "created"
                              ? "text-blue-600 dark:text-blue-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          }`}
                        >
                          {item.status === "created" ? "Đã tạo mới" : "Đã tồn tại"}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <Button
                    accessibilityRole="button"
                    onPress={() => {
                      navigation.navigate(AppScreen.Feed);
                    }}
                    className="h-11 rounded-2xl bg-emerald-600 active:bg-emerald-700"
                  >
                    <Text className="text-sm font-semibold text-white">
                      Mở thư viện kỉ niệm
                    </Text>
                  </Button>
                </View>
              ) : null}
            </View>

            {/* Saved config summary */}
            {savedConfig ? (
              <View className="gap-3 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Cấu hình đang lưu
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      void handleResetFolder();
                    }}
                  >
                    <Text className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      Xóa cấu hình
                    </Text>
                  </Pressable>
                </View>
                <Text className="text-xs text-slate-600 dark:text-slate-300">
                  Thư mục gốc: {savedConfig.rootFolderName}
                </Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400">
                  ID: {savedConfig.rootFolderId}
                </Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400">
                  images: {savedConfig.subfolders.images}{"\n"}
                  videos: {savedConfig.subfolders.videos}{"\n"}
                  audio: {savedConfig.subfolders.audio}
                </Text>
                <Button
                  accessibilityRole="button"
                  onPress={() => {
                    navigation.navigate(AppScreen.Feed);
                  }}
                  className="mt-1 h-11 rounded-2xl bg-blue-600 active:bg-blue-700"
                >
                  <Text className="text-sm font-semibold text-white">
                    Mở thư viện kỉ niệm
                  </Text>
                </Button>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};
