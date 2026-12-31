import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

import { Screen } from "@components/screen";
import { cn } from "@utils/style";

import { useAuth } from "../hooks/use-auth";

const MEDIA_PILLS = ["Ảnh", "Video", "Nhạc"] as const;

const HOW_IT_WORKS_STEPS = [
  "Đăng nhập bằng tài khoản Google cá nhân (hoặc Email giả lập trên Simulator).",
  "Nhập ID hoặc đường dẫn thư mục Drive gốc mà gia đình đang chia sẻ (quyền Editor).",
  "Ứng dụng tự tìm hoặc tạo 3 thư mục con: images/, videos/, audio/.",
] as const;

export const Login = () => {
  const {
    state,
    isSigningIn,
    isConfigured,
    signInWithGoogle,
    signInWithEmailDev,
    signOut,
  } = useAuth();

  const [emailInput, setEmailInput] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailFocused, setEmailFocused] = useState(false);
  const [showDev, setShowDev] = useState(false);

  const isExpired = state.status === "expired";
  const errorMessage =
    state.status === "unauthenticated" ? state.errorMessage : undefined;

  const emailReady = emailInput.trim().length > 0 && !isSigningIn;

  const handleEmailDevLogin = async () => {
    setEmailError(null);
    const result = await signInWithEmailDev(emailInput);
    if (!result.ok) {
      setEmailError(result.message);
    }
  };

  return (
    <Screen className="bg-[#F7F3EC] dark:bg-[#0B1220]">
      <KeyboardAvoidingView
        className="flex-1 bg-[#F7F3EC] dark:bg-[#0B1220]"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-5 py-8"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full max-w-[430px] self-center">
            {/* ---------- Header ---------- */}
            <View className="mb-6 items-center">
              <View className="mb-[18px] h-[76px] w-[76px]">
                <View className="absolute left-2.5 top-1.5 h-16 w-16 rotate-[8deg] rounded-[20px] bg-[#F59E0B] opacity-90 dark:bg-[#FBBF24]" />
                <View className="absolute left-0 top-0 h-[68px] w-[68px] items-center justify-center rounded-[20px] bg-[#1D4ED8] shadow-lg shadow-[#17233B]/20 dark:bg-[#2563EB]">
                  <Text className="text-[25px] font-extrabold tracking-[0.5px] text-white">
                    FM
                  </Text>
                  <View className="mt-[5px] flex-row gap-1">
                    <View className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
                    <View className="h-1.5 w-1.5 rounded-full bg-[#F87171]" />
                    <View className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                  </View>
                </View>
              </View>

              <Text className="text-center text-[32px] font-extrabold tracking-[-0.6px] text-[#17233B] dark:text-[#F1F5F9]">
                Family Memories
              </Text>
              <Text className="mt-2.5 px-1.5 text-center text-[15px] leading-[23px] text-[#5B6B84] dark:text-[#A8B6CC]">
                Lưu giữ và xem chung Ảnh, Video và Nhạc gia đình trực tiếp trên
                Google Drive cá nhân — không qua máy chủ trung gian.
              </Text>

              <View className="mt-4 flex-row gap-2">
                {MEDIA_PILLS.map((label) => (
                  <View
                    key={label}
                    className="flex-row items-center gap-1.5 rounded-full border border-[#E7DFD2] bg-white px-3 py-1.5 dark:border-[#24344F] dark:bg-[#111C30]"
                  >
                    <View className="h-1.5 w-1.5 rounded-full bg-[#F59E0B] dark:bg-[#FBBF24]" />
                    <Text className="text-[13px] font-semibold text-[#5B6B84] dark:text-[#A8B6CC]">
                      {label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ---------- Card ---------- */}
            <View className="rounded-[28px] border border-[#E7DFD2] bg-white p-5 shadow-md shadow-[#17233B]/10 dark:border-[#24344F] dark:bg-[#111C30]">
              {isExpired ? (
                <View className="mb-3.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5 dark:border-[#7C5A10] dark:bg-[#2A1F08]">
                  <Text className="text-sm font-bold text-[#92400E] dark:text-[#FDE68A]">
                    Phiên đăng nhập đã hết hạn
                  </Text>
                  <Text className="mt-1 text-[13px] leading-[19px] text-[#92400E] dark:text-[#FDE68A]">
                    {state.user.name} ({state.user.email}) — {state.reason}
                  </Text>
                </View>
              ) : null}

              {errorMessage ? (
                <View className="mb-3.5 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 dark:border-[#7F1D1D] dark:bg-[#2B1114]">
                  <Text className="text-sm font-bold text-[#991B1B] dark:text-[#FCA5A5]">
                    Không thể đăng nhập
                  </Text>
                  <Text className="mt-1 text-[13px] leading-[19px] text-[#991B1B] dark:text-[#FCA5A5]">
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              {!isConfigured ? (
                <View className="mb-3.5 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3.5 dark:border-[#1D4ED8] dark:bg-[#10233F]">
                  <Text className="text-sm font-bold text-[#1E40AF] dark:text-[#BFDBFE]">
                    Cần cấu hình Google OAuth Client ID
                  </Text>
                  <Text className="mt-1 text-[13px] leading-[19px] text-[#1E40AF] dark:text-[#BFDBFE]">
                    Hãy sao chép .env.example thành .env và điền
                    EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID / ANDROID / WEB rồi khởi
                    động lại Metro.
                  </Text>
                </View>
              ) : null}

              {/* Google */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  isExpired
                    ? "Đăng nhập lại bằng Google"
                    : "Đăng nhập bằng Google"
                }
                disabled={isSigningIn}
                onPress={() => {
                  void signInWithGoogle();
                }}
                className={cn(
                  "h-14 flex-row items-center justify-center gap-2.5 rounded-[18px] bg-[#1D4ED8] active:bg-[#1E40AF] dark:bg-[#2563EB] dark:active:bg-[#1D4ED8]",
                  isSigningIn && "opacity-65",
                )}
              >
                {isSigningIn ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <>
                    <View className="h-[26px] w-[26px] items-center justify-center rounded-full bg-white">
                      <Text className="text-base font-extrabold text-[#1D4ED8]">
                        G
                      </Text>
                    </View>
                    <Text className="text-base font-bold text-white">
                      {isExpired
                        ? "Đăng nhập lại bằng Google"
                        : "Đăng nhập bằng Google"}
                    </Text>
                  </>
                )}
              </Pressable>

              <Text className="mt-3 px-2 text-center text-[12.5px] leading-[18px] text-[#8A97AC] dark:text-[#7C8DA6]">
                Dữ liệu nằm trong Drive của gia đình bạn. Ứng dụng không lưu
                ảnh, video hay nhạc trên máy chủ riêng.
              </Text>

              {isExpired ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    void signOut();
                  }}
                  className="mt-3.5 h-12 items-center justify-center rounded-2xl border border-[#E7DFD2] active:opacity-70 dark:border-[#24344F]"
                >
                  <Text className="text-sm font-semibold text-[#17233B] dark:text-[#F1F5F9]">
                    Dùng tài khoản Google khác
                  </Text>
                </Pressable>
              ) : null}

              {/* Divider */}
              <View className="mb-1.5 mt-5 flex-row items-center gap-3">
                <View className="h-px flex-1 bg-[#E7DFD2] dark:bg-[#24344F]" />
                <Text className="text-[11px] font-bold tracking-[1.2px] text-[#8A97AC] dark:text-[#7C8DA6]">
                  HOẶC
                </Text>
                <View className="h-px flex-1 bg-[#E7DFD2] dark:bg-[#24344F]" />
              </View>

              {/* Dev toggle */}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showDev }}
                onPress={() => setShowDev((v) => !v)}
                className="h-11 flex-row items-center justify-center gap-1.5 active:opacity-70"
              >
                <Text className="text-sm font-semibold text-[#5B6B84] dark:text-[#A8B6CC]">
                  Đăng nhập Dev / Simulator
                </Text>
                <Text className="text-base leading-4 text-[#8A97AC] dark:text-[#7C8DA6]">
                  {showDev ? "⌃" : "⌄"}
                </Text>
              </Pressable>

              {showDev ? (
                <View className="mt-1 rounded-[20px] border border-[#FDE68A] bg-[#FFFBEB] p-4 dark:border-[#7C5A10] dark:bg-[#2A1F08]">
                  <Text className="text-sm font-bold text-[#92400E] dark:text-[#FDE68A]">
                    Đăng nhập bằng Email (chế độ giả lập)
                  </Text>
                  <Text className="mt-[5px] text-[13px] leading-[19px] text-[#B45309] dark:text-[#FCD34D]">
                    Dùng khi test trên Simulator không mở được browser OAuth.
                    Phiên này không có token Google Drive thật.
                  </Text>

                  <View
                    className={cn(
                      "mt-3.5 h-[52px] flex-row items-center rounded-2xl border-[1.5px] bg-[#FFFCF7] px-3.5 dark:bg-[#0E1830]",
                      emailError
                        ? "border-[#991B1B] dark:border-[#FCA5A5]"
                        : emailFocused
                          ? "border-[#F59E0B] dark:border-[#FBBF24]"
                          : "border-[#FDE68A] dark:border-[#7C5A10]",
                    )}
                  >
                    <TextInput
                      value={emailInput}
                      onChangeText={(text) => {
                        setEmailInput(text);
                        if (emailError) {
                          setEmailError(null);
                        }
                      }}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      placeholder="Ví dụ: dev.simulator@gmail.com"
                      placeholderTextColorClassName="accent-[#8A97AC] dark:accent-[#7C8DA6]"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      textContentType="emailAddress"
                      returnKeyType="go"
                      editable={!isSigningIn}
                      onSubmitEditing={() => {
                        void handleEmailDevLogin();
                      }}
                      className="flex-1 py-0 text-[15px] text-[#17233B] dark:text-[#F1F5F9]"
                    />
                    {emailInput.length > 0 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Xóa email"
                        hitSlop={8}
                        onPress={() => setEmailInput("")}
                        className="h-[26px] w-[26px] items-center justify-center rounded-full"
                      >
                        <Text className="text-xl leading-5 text-[#8A97AC] dark:text-[#7C8DA6]">
                          ×
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {emailError ? (
                    <Text className="mt-2 text-[13px] font-semibold text-[#991B1B] dark:text-[#FCA5A5]">
                      {emailError}
                    </Text>
                  ) : null}

                  <Pressable
                    accessibilityRole="button"
                    disabled={!emailReady}
                    onPress={() => {
                      void handleEmailDevLogin();
                    }}
                    className={cn(
                      "mt-3.5 h-[50px] items-center justify-center rounded-2xl bg-[#D97706] active:opacity-85",
                      !emailReady && "opacity-45",
                    )}
                  >
                    <Text className="text-[15px] font-bold text-white">
                      Đăng nhập nhanh bằng Email
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* ---------- How it works ---------- */}
            <View className="mt-6 gap-3 px-1">
              <Text className="text-[11px] font-extrabold tracking-[1.4px] text-[#8A97AC] dark:text-[#7C8DA6]">
                CÁCH HOẠT ĐỘNG
              </Text>
              {HOW_IT_WORKS_STEPS.map((step, index) => (
                <View key={step} className="flex-row items-start gap-3">
                  <View className="mt-px h-[26px] w-[26px] items-center justify-center rounded-full bg-[#F1EADD] dark:bg-[#1B2A44]">
                    <Text className="text-[13px] font-extrabold text-[#17233B] dark:text-[#F1F5F9]">
                      {index + 1}
                    </Text>
                  </View>
                  <Text className="flex-1 text-[13.5px] leading-5 text-[#5B6B84] dark:text-[#A8B6CC]">
                    {step}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
};
