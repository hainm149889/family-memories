# Family Memories — Ghi chú kỹ thuật & Setup

Tài liệu tổng hợp các quyết định kiến trúc, cấu trúc thư mục theo chuẩn **LBZ** (`/Volumes/KIOXIA500/Datacom/VNB/Code/App`), các bước đã thực hiện, và những lỗi quan trọng đã xử lý trong **Milestone 1**.

> **Bảo mật**: Không commit file `.env` hoặc dán Google OAuth Client ID thật vào tài liệu/Git. File `.env` đã được thêm vào `.gitignore`.

---

## 1. Tổng quan & Quy tắc bắt buộc
- **Mục tiêu**: Ứng dụng nội bộ gia đình lưu giữ và xem chung **Ảnh, Video và File nhạc (`.mp3`, `.mp4`)** qua **Google Drive API** (không backend riêng, không Firebase/Supabase).
- **Kiến trúc dự án**: **React Native CLI kết hợp Expo SDK 54 (Bare Workflow)**, tổ chức theo **kiến trúc LBZ**:
  - Entry gốc: `index.js` + `App.tsx` (không dùng `expo-router`).
  - Điều hướng: **React Navigation v7** (`@react-navigation/native`, `@react-navigation/native-stack`).
  - State & Data: **Zustand v5** (`src/core/session/store.ts`, `src/app/store.ts`) + **TanStack Query v5** (`src/services/query/`, `src/features/drive/hooks/use-drive-setup.ts`).
  - Styling: **Uniwind (Tailwind CSS v4)** + **HeroUI Native** (`src/theme/global.css`, `src/theme/uniwind-types.d.ts`).
  - Path aliases: `@app/*`, `@navigation/*`, `@features/*`, `@shared/*`, `@components/*`, `@core/*`, `@services/*`, `@hooks/*`, `@utils/*`, `@theme/*`, `@assets/*` (cấu hình đồng bộ trong `tsconfig.json` và `babel.config.js`).
  - Giữ các module Expo cần thiết (`expo-auth-session`, `expo-crypto`, `expo-linking`, `expo-secure-store`, `expo-web-browser`, `expo-status-bar`, `expo/metro-config`).
  - Không thêm các thư viện doanh nghiệp không cần thiết (Firebase, SignalR, CASL, SSL Pinning, Revopush OTA).
- **Package manager**: `yarn` (tuyệt đối không dùng `npm`).
- **TypeScript strict**: Tuyệt đối không dùng `any`; mọi dữ liệu từ Google Drive API và local storage đều dùng `unknown` + type guard hoặc **Zod** (`safeParse`).
- **Mô hình Drive (Hướng B)**:
  - Mỗi thành viên đăng nhập Google cá nhân, truy cập chung 1 thư mục gốc (`rootFolderId`, quyền Editor).
  - 3 thư mục con tự động tìm hoặc tạo: `images/`, `videos/`, `audio/`.
- **Danh sách (từ Milestone 2)**: Dùng Shopify `FlashList` với `keyExtractor`, `estimatedItemSize`, `getItemType`, và memoized item component.

---

## 2. Trạng thái các Milestone
- **Milestone 1 (Đã hoàn thành — đã chuyển sang kiến trúc LBZ)**:
  - Cấu trúc thư mục theo LBZ (`App.tsx`, `index.js`, `babel.config.js`, `src/app`, `src/navigation`, `src/core`, `src/services`, `src/features`, `src/components`, `src/shared`, `src/utils`, `src/theme`).
  - Types/Zod schemas (0 `any`), TanStack Query + Zustand.
  - Màn hình Login hỗ trợ **Google OAuth thật** và **Đăng nhập bằng Email (Chế độ giả lập Dev/Simulator)**.
  - Màn hình Setup kiểm tra & kết nối `rootFolderId` + 3 thư mục con (có cảnh báo rõ khi đang dùng phiên `dev_email`).
  - TypeScript strict check (`./node_modules/.bin/tsc --noEmit`) đạt **0 lỗi**.
- **Milestone 2 (Chưa làm)**: Đọc danh sách từ `images/`, `videos/`, `audio/` có phân trang + Feed dùng `FlashList` + filter (`Tất cả`, `Ảnh`, `Video`, `Nhạc`) + cache local.
- **Milestone 3 (Chưa làm)**: Upload ảnh/video từ Gallery & `.mp3`/`.mp4` từ Document Picker, chống trùng (`md5Checksum` / `name + sizeBytes`), validate, Resumable Upload, progress & retry.
- **Milestone 4 (Chưa làm)**: Trình xem ảnh full-screen, phát video, phát nhạc `.mp3`/`.mp4` có cleanup đúng chuẩn + Tải về máy & Xóa cache.

---

## 3. Cấu trúc thư mục hiện tại
```text
App.tsx                             # Root providers: SafeArea, GestureHandler, HeroUI, AppQueryProvider, GoogleOAuthBridge, AppNavigation
index.js                            # AppRegistry.registerComponent(appName, () => MyApp)
babel.config.js                     # babel-preset-expo + module-resolver aliases
metro.config.js                     # Uniwind cssEntryFile: ./src/theme/global.css, dtsFile: ./src/theme/uniwind-types.d.ts
tsconfig.json                       # TypeScript strict + path aliases (@app/*, @navigation/*, ...)
app.json                            # name: "main", displayName: "Family Memories", scheme: "familymemories"

src/
├── app/
│   ├── store.ts                    # Zustand store cấp app (isSplashMounted)
│   ├── screens/
│   │   └── splash.tsx              # Khôi phục session khi mở app
│   └── lifecycle/
│       └── logout.ts               # Single-flight logout: clear QueryCache, revoke Google token, xóa SecureStore, reset store
├── navigation/
│   ├── screen-types.ts             # AppScreen enum + Root/Unauth/Auth param lists
│   ├── navigation-service.ts       # navigationRef + navigate/replace/goBack/popToTop/reset
│   ├── app-navigation.tsx          # RootStack (Splash -> AuthNavigation | UnauthNavigation | NotFound)
│   ├── auth-navigation.tsx         # Stack đã đăng nhập (Setup)
│   └── unauth-navigation.tsx       # Stack chưa đăng nhập (Login)
├── core/
│   └── session/
│       ├── types.ts                # AuthMode ("google" | "dev_email"), AuthState, AuthTokens, GoogleUser, StoredSession
│       ├── schemas.ts              # Zod schemas cho session & token refresh
│       ├── store.ts                # Zustand useAuthStore
│       └── index.ts
├── services/
│   ├── auth/                       # Google OAuth config, userinfo/refresh/revoke, SecureStore/AsyncStorage storage
│   ├── drive/                      # Drive API client (retry 429/500/503, map 401/403/404), folder service, AsyncStorage config
│   └── query/                      # TanStack QueryClient (focusManager theo AppState) & AppQueryProvider
├── features/
│   ├── auth/
│   │   ├── components/
│   │   │   └── google-oauth-bridge.tsx   # Mount Google.useAuthRequest chỉ khi isConfigured === true
│   │   ├── hooks/
│   │   │   └── use-auth.ts         # signInWithGoogle, signInWithEmailDev, signOut, getValidAccessToken
│   │   ├── screens/
│   │   │   └── login.tsx           # Màn hình Login: Google OAuth + Email Dev/Simulator
│   │   └── index.ts
│   ├── drive/
│   │   ├── hooks/
│   │   │   └── use-drive-setup.ts  # useQuery / useMutation cho rootFolderConfig & verify folder
│   │   ├── screens/
│   │   │   └── setup.tsx           # Màn hình nhập & kiểm tra kết nối rootFolderId + 3 thư mục con
│   │   └── index.ts
│   ├── memories/                   # Discriminated union MemoryItem (image | video | audio), Zod schemas, MIME validators
│   └── player/                     # Placeholder PlayerState types cho Milestone 4
├── components/
│   └── status-banner.tsx           # UI thuần: Banner thông báo tiếng Việt (info/success/warning/error)
├── shared/
│   └── screens/
│       └── not-found.tsx           # Màn hình NotFound
├── utils/
│   └── error.ts                    # getErrorMessage, isAbortError, isRecord, extractDriveFolderId, isValidEmail, getDisplayNameFromEmail
└── theme/
    ├── global.css                  # Tailwind v4 + Uniwind + HeroUI Native styles
    └── uniwind-types.d.ts          # Uniwind type declarations
```

---

## 4. Các vấn đề quan trọng đã gặp & cách xử lý

### 4.1. Xung đột phiên bản Expo SDK 54
- **Triệu chứng**: Khi chạy `yarn ios`, Expo cảnh báo `expo`, `react-native-screens@4.25.0` (peer dep `react-native >= 0.82.0`) không khớp với RN `0.81.5`.
- **Cách fix**: Cài đúng phiên bản tương thích (`expo@~54.0.37`, `react-native-screens@~4.16.0`). Sau đó đã gỡ hẳn `expo-router` khi chuyển sang React Navigation v7.

### 4.2. Xcode 27.3 không còn `Simulator.app`
- **Triệu chứng**: `expo start --ios` báo `CommandError: Can't determine id of Simulator app`.
- **Nguyên nhân**: Máy cài **Xcode 27.3 (Build `27C47`)**, Apple thay `Contents/Developer/Applications/Simulator.app` bằng `Contents/Applications/DeviceHub.app` (`com.apple.dt.Devices`), nhưng Expo CLI SDK 54 kiểm tra cứng `Simulator.app`. `xcode-select -p` đã trỏ đúng nên chạy `sudo xcode-select -s` không giải quyết được.
- **Cách fix**: Chuyển sang **React Native CLI + Expo Bare Workflow**:
  - Thêm `ios.bundleIdentifier` và `android.package` (`com.familymemories.app`) vào `app.json`.
  - Cài `@react-native-community/cli`, `@react-native-community/cli-platform-ios`, `@react-native-community/cli-platform-android`.
  - Chạy `yarn prebuild` (`expo prebuild --no-install`) sinh `ios/` & `android/`.
  - Chạy `cd ios && pod install` để tạo `ios/FamilyMemories.xcworkspace`.

### 4.3. Lỗi `IPHONEOS_DEPLOYMENT_TARGET` quá thấp khi build bằng Xcode 27.3
- **Triệu chứng**: `xcodebuild` lỗi ở `RNCAsyncStorage-RNCAsyncStorage_resources` (`13.4`) và `RNSVG-RNSVGFilters` (`12.4`) vì Xcode 27.3 chỉ hỗ trợ `15.0` trở lên.
- **Cách fix**: Thêm vòng lặp trong `post_install` của `ios/Podfile` tự nâng mọi pod target có `IPHONEOS_DEPLOYMENT_TARGET < 15.1` lên `15.1`, rồi chạy lại `cd ios && pod install`.

### 4.4. Metro lỗi `Cannot resolve '@react-native/metro-config'`
- **Triệu chứng**: `react-native start` crash ngay khi mở cửa sổ Metro.
- **Cách fix**: Cài `yarn add -D @react-native/metro-config@0.81.5` (khớp với `react-native: 0.81.5`).

### 4.5. App crash ngay khi mở trên iOS 27.3 (`SIGTRAP`)
- **Triệu chứng**: Build thành công nhưng mở app bị văng. Crash log (`FamilyMemories-*.ips`) báo:
  `___UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption_block_invoke`
- **Nguyên nhân**: iOS 27.3 bắt buộc app hỗ trợ **`UIScene` lifecycle**.
- **Cách fix**:
  - Tạo `ios/FamilyMemories/SceneDelegate.swift` (khởi tạo `UIWindow(windowScene:)`, gọi `factory.startReactNative(withModuleName: "main", ...)` và chuyển tiếp URL/Universal Link cho `AppDelegate`).
  - Bỏ phần tạo `UIWindow` cũ trong `didFinishLaunchingWithOptions` của `ios/FamilyMemories/AppDelegate.swift`.
  - Thêm `UIApplicationSceneManifest` vào `ios/FamilyMemories/Info.plist`.
  - Đăng ký `SceneDelegate.swift` vào `ios/FamilyMemories.xcodeproj/project.pbxproj`.
  - Xác nhận: Build sạch (`exit code 0`), cài & chạy ổn định trên **iPhone 18 Pro Max (iOS 27.3)**.

### 4.6. Chuyển bundle root từ `expo-router` sang `index.js`
- Khi gỡ `expo-router` và chuyển sang `App.tsx` + `index.js`:
  - `package.json`: `"main": "index.js"`.
  - `app.json`: `"name": "main"` (khớp với `SceneDelegate.swift` & `MainActivity.kt`).
  - `ios/FamilyMemories/AppDelegate.swift`: `jsBundleURL(forBundleRoot: "index")`.
  - `android/app/src/main/java/com/familymemories/app/MainApplication.kt`: `getJSMainModuleName(): String = "index"`.

### 4.7. Render Error khi chưa cấu hình `.env`
- **Triệu chứng**: `Client Id property 'iosClientId' must be defined to use Google auth on this platform.`
- **Nguyên nhân**: `Google.useAuthRequest(...)` của `expo-auth-session` ném lỗi đồng bộ khi render nếu thiếu client ID theo từng nền tảng.
- **Cách fix**:
  - Tách hook vào `src/features/auth/components/google-oauth-bridge.tsx` và **chỉ mount `GoogleOAuthInner` khi `isConfigured === true`**.
  - Trong `src/services/auth/config.ts`, trên iOS chỉ đọc `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` (Android chỉ đọc `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`) để khớp điều kiện của `useAuthRequest`.

### 4.8. Lấy SHA-1 Android Debug Keystore
- **Triệu chứng**: `keytool` báo không tìm thấy `~/.android/debug.keystore`.
- **Nguyên nhân**: Project React Native/Expo prebuild đặt debug keystore ngay trong repo tại `android/app/debug.keystore`.
- **Lệnh đúng**:
  ```bash
  keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android
  ```

### 4.9. Biến môi trường `.env`
- **Có cần `react-native-dotenv` / `react-native-env` không?** → **Không cần.** Expo SDK 54 (`expo/metro-config`) tự nạp file `.env` cho mọi biến có tiền tố `EXPO_PUBLIC_`.
- Đã thêm `.env` vào `.gitignore` và đưa `.env.example` về mẫu trống.

### 4.10. Đăng nhập Email giả lập trên Simulator
- Trên simulator không mở trực tiếp luồng Google OAuth browser được, nên màn `src/features/auth/screens/login.tsx` có thêm chế độ **Đăng nhập bằng Email (Dev / Simulator)** (`mode: "dev_email"`).
- Phiên `dev_email` được lưu vào `SecureStore`/`AsyncStorage` để test restore/logout/UI màn `Setup`, nhưng **không có token Google Drive thật**. Khi bấm **Kiểm tra & Kết nối thư mục** ở màn `Setup`, app sẽ báo rõ cần đăng nhập Google OAuth thật.

---

## 5. Checklist cấu hình Google OAuth
1. Mở [Google Cloud Console](https://console.cloud.google.com/), tạo project **Family Memories** và **Enable** **Google Drive API**.
2. Cấu hình **OAuth consent screen** (External):
   - Scopes: `https://www.googleapis.com/auth/drive`, `openid`, `profile`, `email`.
   - **Test users**: thêm email Google của bạn và các thành viên gia đình.
3. Tạo **OAuth Client ID** tại `https://console.cloud.google.com/apis/credentials`:
   - **iOS**: Bundle ID = `com.familymemories.app`.
   - **Android**: Package name = `com.familymemories.app` + SHA-1 từ `android/app/debug.keystore`.
   - **Web** *(tùy chọn)*: Authorized redirect URI = `http://localhost:8081`.
4. Điền các Client ID vào `.env` (dựa trên `.env.example`), sau đó dừng Metro (`Ctrl+C`) và chạy lại `yarn start:reset`.

> Nếu khi đăng nhập iOS Google báo `redirect_uri_mismatch`, cần cấu hình **iOS URL scheme** (`com.googleusercontent.apps.<PREFIX>`) vào `ios/FamilyMemories/Info.plist` và `redirectUri` trong `src/features/auth/components/google-oauth-bridge.tsx`.

---

## 6. Các lệnh thường dùng (`package.json`)
| Lệnh | Tác dụng |
| :--- | :--- |
| `yarn start` | Chạy Metro bundler (`react-native start`) |
| `yarn start:reset` | Chạy Metro & xóa cache (dùng sau khi sửa `.env`, `babel.config.js` hoặc alias) |
| `yarn ios` | Build & chạy iOS qua RN CLI (`--scheme FamilyMemories`) |
| `yarn android` | Build & chạy Android qua RN CLI |
| `yarn pod` | Cài CocoaPods (`cd ios && pod install && cd ..`) |
| `yarn pod:update` | Cập nhật CocoaPods repo & cài lại |
| `yarn prebuild` | Chạy `expo prebuild --no-install` |
| `yarn typecheck` | Kiểm tra TypeScript strict (`tsc --noEmit`) |

> Từ giờ nếu mở project bằng Xcode, luôn mở `ios/FamilyMemories.xcworkspace` (không mở `.xcodeproj`).

---

## 7. Bước tiếp theo
1. Chạy `yarn start:reset` và rebuild app (`yarn ios` hoặc `yarn android`) để nhận bundle root mới (`index.js`).
2. Test luồng đăng nhập **Email (Dev / Simulator)** → kiểm tra UI màn `Setup` và luồng đăng xuất.
3. Test đăng nhập **Google OAuth thật** → dán ID hoặc URL thư mục Google Drive gốc (quyền Editor) → bấm **Kiểm tra & Kết nối thư mục** → xác nhận 3 thư mục con `images/`, `videos/`, `audio/` sẵn sàng.
4. Xác nhận Milestone 1 ổn để bắt đầu **Milestone 2**.
