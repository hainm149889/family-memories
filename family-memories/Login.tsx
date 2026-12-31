import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from "react-native";

import { Screen } from "@components/screen";
import { useAuth } from "../hooks/use-auth";

/**
 * Family Memories — Login
 *
 * Bản này cố ý dùng StyleSheet thay cho className/NativeWind.
 * Lý do: trong ảnh chụp, các class màu như bg-blue-600 / bg-amber-600 /
 * border-slate-200 không được áp dụng (nút trắng, chữ trắng nên "mất" nút,
 * logo FM trắng trên nền sáng, viền đen mặc định). StyleSheet chạy độc lập
 * với cấu hình Tailwind nên giao diện hiển thị đúng ngay, kể cả khi
 * NativeWind chưa cấu hình xong. Khi NativeWind đã chạy ổn, có thể chuyển
 * dần các style này về className sau.
 */

type Palette = {
  bg: string;
  card: string;
  text: string;
  muted: string;
  faint: string;
  border: string;
  inputBg: string;
  primary: string;
  primaryPressed: string;
  onPrimary: string;
  accent: string;
  devBg: string;
  devBorder: string;
  devText: string;
  devMuted: string;
  dangerBg: string;
  dangerBorder: string;
  dangerText: string;
  warningBg: string;
  warningBorder: string;
  warningText: string;
  infoBg: string;
  infoBorder: string;
  infoText: string;
  stepBg: string;
};

const light: Palette = {
  bg: "#F7F3EC",
  card: "#FFFFFF",
  text: "#17233B",
  muted: "#5B6B84",
  faint: "#8A97AC",
  border: "#E7DFD2",
  inputBg: "#FFFCF7",
  primary: "#1D4ED8",
  primaryPressed: "#1E40AF",
  onPrimary: "#FFFFFF",
  accent: "#F59E0B",
  devBg: "#FFFBEB",
  devBorder: "#FDE68A",
  devText: "#92400E",
  devMuted: "#B45309",
  dangerBg: "#FEF2F2",
  dangerBorder: "#FECACA",
  dangerText: "#991B1B",
  warningBg: "#FFFBEB",
  warningBorder: "#FDE68A",
  warningText: "#92400E",
  infoBg: "#EFF6FF",
  infoBorder: "#BFDBFE",
  infoText: "#1E40AF",
  stepBg: "#F1EADD",
};

const dark: Palette = {
  bg: "#0B1220",
  card: "#111C30",
  text: "#F1F5F9",
  muted: "#A8B6CC",
  faint: "#7C8DA6",
  border: "#24344F",
  inputBg: "#0E1830",
  primary: "#2563EB",
  primaryPressed: "#1D4ED8",
  onPrimary: "#FFFFFF",
  accent: "#FBBF24",
  devBg: "#2A1F08",
  devBorder: "#7C5A10",
  devText: "#FDE68A",
  devMuted: "#FCD34D",
  dangerBg: "#2B1114",
  dangerBorder: "#7F1D1D",
  dangerText: "#FCA5A5",
  warningBg: "#2A1F08",
  warningBorder: "#7C5A10",
  warningText: "#FDE68A",
  infoBg: "#10233F",
  infoBorder: "#1D4ED8",
  infoText: "#BFDBFE",
  stepBg: "#1B2A44",
};

export const Login = () => {
  const {
    state,
    isSigningIn,
    isConfigured,
    signInWithGoogle,
    signInWithEmailDev,
    signOut,
  } = useAuth();

  const scheme = useColorScheme();
  const c = scheme === "dark" ? dark : light;

  const [emailInput, setEmailInput] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailFocused, setEmailFocused] = useState(false);
  // Mặc định thu gọn khối Dev để màn đăng nhập thật gọn gàng;
  // khi test Simulator chỉ cần chạm một lần để mở.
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
    <Screen>
      <KeyboardAvoidingView
        style={[styles.flex, { backgroundColor: c.bg }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.column}>
            {/* ---------- Header ---------- */}
            <View style={styles.header}>
              <View style={styles.logoWrap}>
                <View
                  style={[
                    styles.logoCardBack,
                    { backgroundColor: c.accent },
                  ]}
                />
                <View
                  style={[styles.logo, { backgroundColor: c.primary }]}
                >
                  <Text style={[styles.logoText, { color: c.onPrimary }]}>
                    FM
                  </Text>
                  <View style={styles.logoDots}>
                    <View
                      style={[styles.logoDot, { backgroundColor: "#FBBF24" }]}
                    />
                    <View
                      style={[styles.logoDot, { backgroundColor: "#F87171" }]}
                    />
                    <View
                      style={[styles.logoDot, { backgroundColor: "#34D399" }]}
                    />
                  </View>
                </View>
              </View>

              <Text style={[styles.title, { color: c.text }]}>
                Family Memories
              </Text>
              <Text style={[styles.subtitle, { color: c.muted }]}>
                Lưu giữ và xem chung Ảnh, Video và Nhạc gia đình trực tiếp
                trên Google Drive cá nhân — không qua máy chủ trung gian.
              </Text>

              <View style={styles.pillRow}>
                {["Ảnh", "Video", "Nhạc"].map((label) => (
                  <View
                    key={label}
                    style={[
                      styles.pill,
                      { backgroundColor: c.card, borderColor: c.border },
                    ]}
                  >
                    <View
                      style={[styles.pillDot, { backgroundColor: c.accent }]}
                    />
                    <Text style={[styles.pillText, { color: c.muted }]}>
                      {label}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            {/* ---------- Card ---------- */}
            <View
              style={[
                styles.card,
                { backgroundColor: c.card, borderColor: c.border },
              ]}
            >
              {isExpired ? (
                <View
                  style={[
                    styles.banner,
                    {
                      backgroundColor: c.warningBg,
                      borderColor: c.warningBorder,
                    },
                  ]}
                >
                  <Text style={[styles.bannerTitle, { color: c.warningText }]}>
                    Phiên đăng nhập đã hết hạn
                  </Text>
                  <Text style={[styles.bannerBody, { color: c.warningText }]}>
                    {state.user.name} ({state.user.email}) — {state.reason}
                  </Text>
                </View>
              ) : null}

              {errorMessage ? (
                <View
                  style={[
                    styles.banner,
                    {
                      backgroundColor: c.dangerBg,
                      borderColor: c.dangerBorder,
                    },
                  ]}
                >
                  <Text style={[styles.bannerTitle, { color: c.dangerText }]}>
                    Không thể đăng nhập
                  </Text>
                  <Text style={[styles.bannerBody, { color: c.dangerText }]}>
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              {!isConfigured ? (
                <View
                  style={[
                    styles.banner,
                    { backgroundColor: c.infoBg, borderColor: c.infoBorder },
                  ]}
                >
                  <Text style={[styles.bannerTitle, { color: c.infoText }]}>
                    Cần cấu hình Google OAuth Client ID
                  </Text>
                  <Text style={[styles.bannerBody, { color: c.infoText }]}>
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
                style={({ pressed }) => [
                  styles.primaryButton,
                  {
                    backgroundColor: pressed
                      ? c.primaryPressed
                      : c.primary,
                    opacity: isSigningIn ? 0.65 : 1,
                  },
                ]}
              >
                {isSigningIn ? (
                  <ActivityIndicator color={c.onPrimary} size="small" />
                ) : (
                  <>
                    <View style={styles.googleBadge}>
                      <Text style={styles.googleBadgeText}>G</Text>
                    </View>
                    <Text
                      style={[styles.primaryButtonText, { color: c.onPrimary }]}
                    >
                      {isExpired
                        ? "Đăng nhập lại bằng Google"
                        : "Đăng nhập bằng Google"}
                    </Text>
                  </>
                )}
              </Pressable>

              <Text style={[styles.privacyNote, { color: c.faint }]}>
                Dữ liệu nằm trong Drive của gia đình bạn. Ứng dụng không lưu
                ảnh, video hay nhạc trên máy chủ riêng.
              </Text>

              {isExpired ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={signOut}
                  style={({ pressed }) => [
                    styles.outlineButton,
                    {
                      borderColor: c.border,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.outlineButtonText, { color: c.text }]}>
                    Dùng tài khoản Google khác
                  </Text>
                </Pressable>
              ) : null}

              {/* Divider */}
              <View style={styles.dividerRow}>
                <View
                  style={[styles.dividerLine, { backgroundColor: c.border }]}
                />
                <Text style={[styles.dividerText, { color: c.faint }]}>
                  HOẶC
                </Text>
                <View
                  style={[styles.dividerLine, { backgroundColor: c.border }]}
                />
              </View>

              {/* Dev toggle */}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showDev }}
                onPress={() => setShowDev((v) => !v)}
                style={({ pressed }) => [
                  styles.devToggle,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Text style={[styles.devToggleText, { color: c.muted }]}>
                  Đăng nhập Dev / Simulator
                </Text>
                <Text style={[styles.devChevron, { color: c.faint }]}>
                  {showDev ? "⌃" : "⌄"}
                </Text>
              </Pressable>

              {showDev ? (
                <View
                  style={[
                    styles.devBox,
                    { backgroundColor: c.devBg, borderColor: c.devBorder },
                  ]}
                >
                  <Text style={[styles.devTitle, { color: c.devText }]}>
                    Đăng nhập bằng Email (chế độ giả lập)
                  </Text>
                  <Text style={[styles.devBody, { color: c.devMuted }]}>
                    Dùng khi test trên Simulator không mở được browser OAuth.
                    Phiên này không có token Google Drive thật.
                  </Text>

                  <View
                    style={[
                      styles.inputWrap,
                      {
                        backgroundColor: c.inputBg,
                        borderColor: emailError
                          ? c.dangerText
                          : emailFocused
                            ? c.accent
                            : c.devBorder,
                      },
                    ]}
                  >
                    <TextInput
                      value={emailInput}
                      onChangeText={(text) => {
                        setEmailInput(text);
                        if (emailError) setEmailError(null);
                      }}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      placeholder="Ví dụ: dev.simulator@gmail.com"
                      placeholderTextColor={c.faint}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      textContentType="emailAddress"
                      returnKeyType="go"
                      editable={!isSigningIn}
                      onSubmitEditing={handleEmailDevLogin}
                      style={[styles.input, { color: c.text }]}
                    />
                    {emailInput.length > 0 ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Xóa email"
                        hitSlop={8}
                        onPress={() => setEmailInput("")}
                        style={styles.clearButton}
                      >
                        <Text style={[styles.clearText, { color: c.faint }]}>
                          ×
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {emailError ? (
                    <Text style={[styles.fieldError, { color: c.dangerText }]}>
                      {emailError}
                    </Text>
                  ) : null}

                  <Pressable
                    accessibilityRole="button"
                    disabled={!emailReady}
                    onPress={handleEmailDevLogin}
                    style={({ pressed }) => [
                      styles.devButton,
                      {
                        backgroundColor: "#D97706",
                        opacity: !emailReady ? 0.45 : pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text style={styles.devButtonText}>
                      Đăng nhập nhanh bằng Email
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* ---------- How it works ---------- */}
            <View style={styles.steps}>
              <Text style={[styles.stepsTitle, { color: c.faint }]}>
                CÁCH HOẠT ĐỘNG
              </Text>
              {[
                "Đăng nhập bằng tài khoản Google cá nhân (hoặc Email giả lập trên Simulator).",
                "Nhập ID hoặc đường dẫn thư mục Drive gốc mà gia đình đang chia sẻ (quyền Editor).",
                "Ứng dụng tự tìm hoặc tạo 3 thư mục con: images/, videos/, audio/.",
              ].map((step, index) => (
                <View key={step} style={styles.stepRow}>
                  <View
                    style={[styles.stepNumber, { backgroundColor: c.stepBg }]}
                  >
                    <Text style={[styles.stepNumberText, { color: c.text }]}>
                      {index + 1}
                    </Text>
                  </View>
                  <Text style={[styles.stepText, { color: c.muted }]}>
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  column: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 430,
  },

  header: { alignItems: "center", marginBottom: 24 },
  logoWrap: { width: 76, height: 76, marginBottom: 18 },
  logoCardBack: {
    position: "absolute",
    top: 6,
    left: 10,
    width: 64,
    height: 64,
    borderRadius: 20,
    transform: [{ rotate: "8deg" }],
    opacity: 0.9,
  },
  logo: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#17233B",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 6,
  },
  logoText: { fontSize: 25, fontWeight: "800", letterSpacing: 0.5 },
  logoDots: { flexDirection: "row", gap: 4, marginTop: 5 },
  logoDot: { width: 6, height: 6, borderRadius: 3 },
  title: {
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -0.6,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    paddingHorizontal: 6,
  },
  pillRow: { flexDirection: "row", gap: 8, marginTop: 16 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillDot: { width: 6, height: 6, borderRadius: 3 },
  pillText: { fontSize: 13, fontWeight: "600" },

  card: {
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
    shadowColor: "#17233B",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  banner: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  bannerTitle: { fontSize: 14, fontWeight: "700" },
  bannerBody: { marginTop: 4, fontSize: 13, lineHeight: 19 },

  primaryButton: {
    height: 56,
    borderRadius: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  googleBadgeText: { color: "#1D4ED8", fontSize: 16, fontWeight: "800" },
  primaryButtonText: { fontSize: 16, fontWeight: "700" },
  privacyNote: {
    marginTop: 12,
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: "center",
    paddingHorizontal: 8,
  },
  outlineButton: {
    height: 48,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  outlineButtonText: { fontSize: 14, fontWeight: "600" },

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 20,
    marginBottom: 6,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 11, fontWeight: "700", letterSpacing: 1.2 },

  devToggle: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  devToggleText: { fontSize: 14, fontWeight: "600" },
  devChevron: { fontSize: 16, lineHeight: 16 },

  devBox: { borderWidth: 1, borderRadius: 20, padding: 16, marginTop: 4 },
  devTitle: { fontSize: 14, fontWeight: "700" },
  devBody: { marginTop: 5, fontSize: 13, lineHeight: 19 },
  inputWrap: {
    marginTop: 14,
    height: 52,
    borderWidth: 1.5,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
  },
  input: { flex: 1, fontSize: 15, paddingVertical: 0 },
  clearButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  clearText: { fontSize: 20, lineHeight: 20 },
  fieldError: { marginTop: 8, fontSize: 13, fontWeight: "600" },
  devButton: {
    height: 50,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  devButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },

  steps: { marginTop: 24, paddingHorizontal: 4, gap: 12 },
  stepsTitle: { fontSize: 11, fontWeight: "800", letterSpacing: 1.4 },
  stepRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumberText: { fontSize: 13, fontWeight: "800" },
  stepText: { flex: 1, fontSize: 13.5, lineHeight: 20 },
});
