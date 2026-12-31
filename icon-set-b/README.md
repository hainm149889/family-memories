# Family Memories — Bộ icon mẫu B (ngôi nhà mascot)

Logo chính thức: ngôi nhà béo đội mái amber, ôm khung ảnh trái tim/nút
phát, nốt nhạc mint. Màu nền icon `#2052D1`, nền kem `#F7F3EC`.

## Dùng nhanh với Expo

Copy thư mục `expo/` vào `assets/` của project rồi khai báo trong
`app.json`:

```json
{
  "expo": {
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#F7F3EC"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#2052D1"
      }
    },
    "web": { "favicon": "./assets/favicon.png" }
  }
}
```

## Nội dung gói

- `icon-1024.png` — icon chính full-bleed 1024×1024 (không bo góc sẵn,
  hệ điều hành tự bo).
- `expo/` — `icon.png`, `adaptive-icon.png` (mascot trong suốt, đã chừa
  vùng an toàn), `splash-icon.png`, `favicon.png`.
- `ios/` — đủ cỡ 20→1024 cho Xcode asset catalog.
- `android/` — launcher mdpi→xxxhdpi, `play-store-512.png`,
  adaptive foreground/background, `monochrome-1024.png` cho themed icon.
- `logo-transparent.png` — mascot nền trong suốt, cắt sát.
- `logo-transparent-square-1024.png` — bản trong suốt vuông, dùng trong
  màn đăng nhập thay logo FM.
- `logo-on-cream-1024.png` — bản trên nền kem của app.
- `logo-monochrome-navy-1024.png` — bản đơn sắc navy.

Lưu ý: icon gốc là ảnh raster 1024×1024; khi cần in ấn lớn hoặc sửa chi
tiết, nên vẽ lại vector từ mẫu này.
