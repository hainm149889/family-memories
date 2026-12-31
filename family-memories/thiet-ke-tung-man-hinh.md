# Family Memories — Thiết kế chi tiết từng màn hình

Ngày: 2026-12-31 · Bám theo `spec-drive-api-model.md` và `ke-hoach-mvp-ux-ui.md`
Đối tượng ưu tiên: người lớn tuổi trong nhà dùng hằng ngày không cần hướng dẫn.

---

## 0. Hệ thống thiết kế dùng chung

### 0.1 Màu (kế thừa màn Login đã chốt)

| Vai trò | Light | Dark | Dùng cho |
|---|---|---|---|
| Nền | `#F7F3EC` kem ấm | `#0B1220` | Toàn app |
| Thẻ | `#FFFFFF` | `#111C30` | Card, sheet |
| Chữ chính | `#17233B` | `#F1F5F9` | Tiêu đề, nội dung |
| Chữ phụ | `#5B6B84` | `#A8B6CC` | Metadata, mô tả |
| Chữ mờ | `#8A97AC` | `#7C8DA6` | Timestamp, placeholder |
| Viền | `#E7DFD2` | `#24344F` | Card, divider, chip |
| Primary | `#1D4ED8` | `#2563EB` | Nút chính, tab active, nút Thêm |
| Accent | `#F59E0B` | `#FBBF24` | Thẻ nhạc, điểm nhấn ấm |
| Nguy hiểm | `#991B1B` trên `#FEF2F2` | `#FCA5A5` trên `#2B1114` | Xóa, lỗi |

Quy tắc: màu chỉ để phân vai, không trang trí. Ảnh/video tự mang màu;
khung app giữ kem–trắng–xanh để kỷ niệm là thứ nổi bật nhất.

### 0.2 Chữ & khoảng cách

- Font hệ thống (SF Pro / Roboto), tôn trọng cỡ chữ hệ thống của máy;
  trong Cài đặt có thêm nấc "Chữ lớn" nhân 1.15 toàn app.
- Thang chữ: Tiêu đề màn 26/800 · Tiêu đề thẻ 17/700 · Thân bài 16/400
  dòng 1.5 · Metadata 13–14 · Nhãn chip/tab 13–14/600. Không chữ nào
  dưới 12, và chữ 12 chỉ cho timestamp.
- Lề màn 20, khoảng cách thẻ 14, đệm trong thẻ 16, bo góc thẻ 22,
  bo góc nút 16–18, chip bo tròn 999.
- Vùng chạm tối thiểu 48, nút chính cao 56, nút phát tròn 56–64.
- Mọi nút icon đều kèm nhãn chữ bên cạnh hoặc bên dưới. Không ngoại lệ.

### 0.3 Component dùng chung (map thẳng vào model)

| Component | Nhận dữ liệu | Ghi chú |
|---|---|---|
| `MemoryCard` | `MemoryItem` + trạng thái upload nếu có | 3 biến thể ảnh/video/nhạc, §3 |
| `UploaderRow` | `MemoryUploader`, `createdTime` | Avatar chữ cái đầu nếu không có `photoLink` |
| `FilterChips` | `MemoryKind \| "all"` | Lọc local theo spec §3 |
| `UploadBanner` | `UploadTask[]` đang chạy/lỗi | Chạm mở sheet hàng đợi |
| `MiniPlayer` | bài đang phát + tiến trình | Nằm trên tab bar, §7 |
| `EmptyState` | tiêu đề, mô tả, nút hành động | Luôn có 1 nút rõ ràng |
| `ErrorBanner` | `DriveErrorCode` | Dịch sang câu tiếng Việt, §8 |
| `ConfirmDialog` | tiêu đề, mô tả, 2 nút | Nút an toàn là nút chính, nút nguy hiểm đặt dưới |

### 0.4 Điều hướng

```
Chưa đăng nhập ──> Login ──> (chưa có thư mục) Kết nối thư mục ──┐
                                                                  v
        ┌─────────────── Tab bar: Kỷ niệm | ＋ Thêm | Gia đình ───┘
        │                      │                │
     Feed ──chạm thẻ──> Chi tiết        Gia đình & Cài đặt
        │                      │
        └── ＋ Thêm ──> Sheet chọn nguồn ──> Soạn kỷ niệm ──Đăng──> về Feed
     Banner tải lên ──> Sheet hàng đợi        Mini player ──chạm──> Chi tiết nhạc
```

- Tab bar cao ~72 + safe area, nhãn chữ luôn hiện, nút Thêm tròn 58 nổi
  lên giữa, màu primary, chữ "Thêm" bên dưới.
- Chi tiết và Soạn kỷ niệm là màn đẩy (push) có nút "← Quay lại" kèm chữ,
  không chỉ mũi tên. Vuốt cạnh để quay lại vẫn hoạt động nhưng không bắt buộc.
- Không màn nào sâu quá 2 lớp từ feed.

---

## 1. Đăng nhập (đã có bản code)

Giữ nguyên bản `Login.tsx` đã giao: logo FM chồng thẻ amber, nút Google
56, dòng cam kết riêng tư, khối Dev thu gọn, 3 bước cách hoạt động.
Bổ sung theo spec: trạng thái `expired` hiện banner vàng "Phiên đăng nhập
đã hết hạn" + nút "Đăng nhập lại bằng Google" + "Dùng tài khoản khác" —
đã có sẵn trong code. Sau đăng nhập: có `DriveFolderConfig` local thì vào
thẳng Feed, chưa có thì sang màn Kết nối thư mục.

## 2. Kết nối thư mục gia đình (chỉ lần đầu)

Mục đích: người nhà cài giúp một lần, xong là không bao giờ thấy lại.

Bố cục từ trên xuống:
1. Tiêu đề "Kết nối thư mục của nhà mình", mô tả 2 dòng: "Dán đường dẫn
   thư mục Google Drive mà gia đình đang chia sẻ. Ứng dụng sẽ tự tìm hoặc
   tạo 3 thư mục Ảnh, Video, Nhạc bên trong."
2. Ô nhập lớn (cao 56) dán link/ID, nút dán nhanh "Dán từ bộ nhớ tạm"
   ngay dưới ô cho người không quen thao tác dán.
3. Nút chính **Kết nối thư mục** (disabled khi ô trống).
4. Khối hướng dẫn thu gọn "Chưa có thư mục chung?" mở ra 3 bước tạo thư
   mục trên Drive và chia sẻ quyền Editor cho từng thành viên — viết cho
   người chủ nhóm, không phải người lớn tuổi.

Trạng thái:
- Đang kiểm tra: nút hiện spinner + chữ "Đang kiểm tra thư mục…", khóa ô nhập.
- Không phải thư mục / link sai: banner đỏ "Đường dẫn này chưa đúng.
  Hãy kiểm tra lại link thư mục rồi thử lại."
- Không có quyền ghi (`canAddChildren=false`): banner vàng "Tài khoản
  này chưa được cấp quyền chỉnh sửa thư mục. Nhờ người quản lý thư mục
  chia sẻ quyền Editor cho email <email> rồi thử lại." — hiện rõ email
  đang đăng nhập để người nhà biết cấp cho ai.
- Thành công: màn xác nhận ngắn "Đã kết nối thư mục <tên>" + 3 dòng
  ✓ Ảnh ✓ Video ✓ Nhạc (đánh dấu cái nào vừa được tạo mới), nút
  **Vào xem kỷ niệm**.

## 3. Kỷ niệm — Feed (màn chính)

### 3.1 Đầu màn
- Dòng 1: "Kỷ niệm nhà mình" 26/800. Dòng 2 nhỏ: tên thư mục gốc.
- Bên phải: nút **↻ Làm mới** dạng pill có chữ (người lớn tuổi không
  biết kéo xuống; kéo xuống vẫn hỗ trợ cho người quen).
- Dưới: chip lọc **Tất cả · Ảnh · Video · Nhạc**, cao 40, chip active
  nền primary chữ trắng. Lọc local, đổi chip không gọi mạng.

### 3.2 Banner tải lên (chỉ hiện khi có task)
Thanh mỏng dưới chip lọc: "Đang tải 2 kỷ niệm… 45%" hoặc khi lỗi
"1 kỷ niệm chưa tải được — Chạm để xem". Chạm mở sheet hàng đợi (§6).
Không banner khi mọi thứ đã synced.

### 3.3 Thẻ kỷ niệm (một cột, nhóm theo ngày)
Nhãn nhóm: "HÔM NAY", "HÔM QUA", "THÁNG 12, 2026" — chữ mờ 12/800
letter-spacing, dính trên cùng khi cuộn qua nhóm (sticky header).

**Thẻ ảnh**
- Ảnh tỉ lệ gốc giới hạn chiều cao tối đa ~420, tối thiểu 200; bo góc
  trên 22. Dùng thumbnail cache local; chưa có thumbnail thì nền kem +
  chữ "Đang chuẩn bị ảnh…".
- Huy hiệu **MỚI** đỏ góc trên trái nếu `createdTime > lastSeenAt`.
- Chân thẻ: `UploaderRow` (avatar 34 + tên 14/700 + "9:24 sáng nay" 12
  mờ), chú thích 15 tối đa 2 dòng, chạm thẻ mở chi tiết.

**Thẻ video**
- Như thẻ ảnh nhưng thumbnail 16:9, nút phát tròn 60 trắng mờ ở giữa,
  huy hiệu thời lượng "0:42" nền đen mờ góc dưới phải, nhãn nhỏ "Video"
  góc trên trái để phân biệt với ảnh khi thumbnail giống ảnh tĩnh.
- Không tự phát trong feed. Chạm bất cứ đâu trên thẻ → chi tiết và phát.

**Thẻ nhạc**
- Không ảnh: nền amber nhạt `#FFFBEB`, viền `#FDE68A` (dark: tông nâu).
- Trái: nút phát tròn 56 màu `#D97706`, biểu tượng ▶/❚❚ trắng.
  Chạm nút = phát/dừng ngay tại feed. Đang phát: viền thẻ đậm hơn +
  thanh tiến trình mỏng dưới tên bài + thời gian đã phát/tổng.
- Phải: tên bài 16/700 tối đa 2 dòng, dòng phụ "Nhạc · 3:42 · Bố đăng
  hôm qua". Chạm phần chữ → chi tiết nhạc.
- Chỉ một bài phát một lúc: bấm phát bài khác thì bài cũ dừng và về 0.

**Thẻ đang tải lên của chính mình**
- Hiện ngay đầu feed sau khi bấm Đăng: ảnh xem trước từ file local mờ
  60% + thanh tiến trình + "Đang tải… 45%". Lỗi: nền đỏ nhạt, "Chưa tải
  được" + nút **Thử lại** ngay trên thẻ. Trùng file: §6.

### 3.4 Trạng thái feed
- Lần đầu tải: 3 skeleton thẻ nhấp nháy nhẹ, không spinner trống.
- Rỗng (chưa có kỷ niệm): minh họa đơn giản bằng logo FM mờ + "Chưa có
  kỷ niệm nào" + "Bấm nút Thêm ở dưới để đăng tấm ảnh đầu tiên của nhà
  mình." + nút **＋ Thêm kỷ niệm** lớn.
- Rỗng theo bộ lọc: "Chưa có bài nhạc nào" + nút "Xem tất cả".
- Offline: banner mỏng "Đang offline — đang xem kỷ niệm đã lưu trên máy";
  thẻ chưa cache media hiện nhãn "Cần mạng để xem" khi chạm vào.
- Lỗi tải: giữ feed cũ (stale-while-revalidate), banner "Chưa làm mới
  được. Chạm để thử lại." Không bao giờ xóa trắng feed vì lỗi mạng.
- Cuối danh sách: chữ mờ "Đã xem hết kỷ niệm của nhà mình" — dấu hiệu
  dừng rõ ràng cho người lớn tuổi.

## 4. Xem chi tiết (một khung, ba biến thể)

Khung chung: nút "← Quay lại" trên trái, media chiếm phần trên, dưới là
`UploaderRow` lớn hơn, chú thích đầy đủ 16, dòng metadata mờ
("Đăng 9:24, 31/12/2026 · 2,4 MB" + nếu có EXIF "Chụp ngày …"),
hàng nút hành động có nhãn chữ: **Lưu về máy · Chia sẻ · Sửa chú thích**
(chỉ file của mình) **· Xóa** (chỉ file của mình, chữ đỏ, đặt cuối).

**Ảnh**: pinch phóng to, chạm đúp phóng 2x, vuốt ngang qua ảnh kế/trước
trong cùng bộ lọc đang xem; vuốt xuống đóng. Đang tải bản gốc: hiện
thumbnail mờ + vòng tiến trình nhỏ góc dưới; xong thì nét dần. Đã cache
thì mở tức thì, kể cả offline.

**Video**: trình phát 16:9 (hoặc theo tỉ lệ dọc nếu video dọc, tối đa
70% chiều cao), nút phát/dừng lớn ở giữa khi tạm dừng, thanh tua cao
vùng chạm 32, thời gian hiện tại/tổng, nút toàn màn hình có nhãn.
Stream bằng Range, không chờ tải trọn. Rời màn = dừng hẳn. Mạng yếu:
giữ thumbnail + "Đang tải video…" thay vì màn đen.

**Nhạc**: bìa tròn lớn tông amber với nút phát 72 ở giữa (hoặc ảnh bìa
nhúng trong file nếu đọc được), tên bài 20/700, người đăng, thanh tua +
thời gian, nút **Phát lại từ đầu**. Phát tiếp khi quay về feed qua mini
player; rời hẳn app thì dừng (MVP không phát nền). Chuyển bài khác thì
bài này dừng — đúng quy tắc một media một lúc.

**Sửa chú thích**: chạm bút chì cạnh chú thích (chỉ file của mình) →
ô sửa tại chỗ + **Lưu** / **Hủy**; lưu gọi PATCH `description`, lỗi thì
giữ nguyên chữ đang gõ và báo "Chưa lưu được, thử lại".

**Xóa**: hộp xác nhận "Xóa kỷ niệm này?" + "Ảnh sẽ vào thùng rác Google
Drive, khôi phục được trong 30 ngày. Cả nhà sẽ không thấy nữa." Hai nút:
**Giữ lại** (chính, xanh) trên, **Xóa kỷ niệm** (đỏ) dưới. Xóa xong về
feed, thẻ biến mất, toast "Đã xóa. Khôi phục trong thùng rác Drive".

## 5. Thêm kỷ niệm

### 5.1 Sheet chọn nguồn (bấm ＋ Thêm)
Sheet trượt từ dưới, 3 lựa chọn hàng lớn cao 72, icon + chữ + mô tả ngắn:
- **Ảnh hoặc Video** — "Chọn từ thư viện ảnh của máy"
- **Nhạc** — "Chọn file .mp3 hoặc .mp4 từ Files"
- (Sau MVP: Chụp ảnh ngay)

iOS Limited Access: nếu quyền ảnh đang giới hạn, dưới lựa chọn đầu hiện
dòng phụ "Đang chỉ thấy một số ảnh — Chạm để chọn thêm ảnh cho ứng dụng"
mở lại trình chọn giới hạn của hệ thống, không chặn luồng.

### 5.2 Màn Soạn kỷ niệm
- Lưới xem trước các file đã chọn (3 cột, ô vuông bo 14), mỗi ô có nút
  × góc trên để bỏ; nút **＋ Chọn thêm** cuối lưới.
- Video/nhạc trong lưới hiện huy hiệu thời lượng/loại để phân biệt.
- Ô chú thích chung: "Viết vài dòng về kỷ niệm này (không bắt buộc)",
  cao tối thiểu 56, tự giãn. Chú thích áp cho mọi file trong đợt.
- Dòng tóm tắt: "3 ảnh · 1 video · khoảng 48 MB" và nếu mạng di động +
  file lớn: nhắc nhẹ "File khá lớn, nên tải khi có Wi-Fi" nhưng không chặn.
- Nút chính cố định dưới cùng: **Đăng kỷ niệm** cao 56. Bấm → tạo
  `UploadTask` cho từng file, về Feed ngay, thẻ đang tải hiện đầu feed.
  Không màn chờ upload.

## 6. Sheet hàng đợi tải lên + xử lý trùng

Mở từ banner feed. Danh sách từng task: thumbnail nhỏ 48, tên file,
trạng thái bằng chữ người: "Đang chờ", "Đang tải… 45%", "Đã đăng ✓",
"Chưa tải được" + nút **Thử lại**, "Đã có trong nhà mình rồi".
- Task lỗi hiện lý do dễ hiểu theo `DriveErrorCode` (§8), không mã thô.
- Nút **Hủy tải** cho task đang chờ/đang tải (hỏi lại nếu đã tải >50%).
- Trùng file (checksum hoặc tên+dung lượng): hộp hỏi "Kỷ niệm này nhà
  mình đã có rồi" + xem trước file cũ + hai nút **Không đăng nữa**
  (chính) / **Vẫn đăng thêm bản nữa**.
- Đóng sheet không dừng upload; hàng đợi chạy nền trong app, tắt app mở
  lại vẫn tiếp tục từ `uploadedBytes` đã lưu.

## 7. Mini player nhạc

Thanh cao 64 nằm ngay trên tab bar khi nhạc đang phát mà người dùng ở
feed/cài đặt: nút phát/dừng tròn 44, tên bài 1 dòng + người đăng,
thanh tiến trình mỏng chạy dưới cùng của thanh, nút × dừng hẳn.
Chạm phần tên bài → mở chi tiết nhạc. Mở video/nhạc khác thì mini player
nhường chỗ, không bao giờ hai nguồn tiếng cùng lúc.

## 8. Gia đình & Cài đặt

Danh sách hàng lớn cao tối thiểu 60, mỗi hàng nhãn + giá trị phụ:
1. **Tài khoản** — avatar, tên, email; nút phụ "Đăng xuất" (hỏi lại,
   hỏi luôn có xóa cache media trên máy không, mặc định giữ).
2. **Thư mục gia đình** — tên thư mục + "Đã kết nối ✓"; chạm mở chi tiết
   3 thư mục con và nút "Kết nối thư mục khác" (cảnh báo feed sẽ đổi).
3. **Bộ nhớ trên máy** — "Ảnh, video, nhạc đã lưu: 1,2 GB" + nút
   **Xóa bộ nhớ đệm**; xác nhận ghi rõ "Chỉ xóa bản sao trên máy này,
   kỷ niệm trên Drive vẫn nguyên. Xem lại sẽ cần mạng."
4. **Cỡ chữ** — 3 nấc Thường / Lớn / Rất lớn, xem trước ngay một dòng mẫu.
5. **Giới thiệu** — phiên bản app, dòng "Kỷ niệm của nhà mình nằm trên
   Google Drive của gia đình, không qua máy chủ nào khác."

## 9. Câu chữ lỗi (map từ DriveErrorCode trong spec)

| Mã | Câu hiện cho người dùng | Hành động kèm |
|---|---|---|
| `unauthorized` | Phiên đăng nhập đã hết hạn | Nút Đăng nhập lại |
| `forbidden` | Tài khoản này chưa có quyền chỉnh sửa thư mục gia đình | Hiện email cần cấp quyền |
| `rateLimited` | Đang tải hơi nhanh, chờ một chút rồi thử lại | Tự thử lại, đếm ngược |
| `notFound` | Kỷ niệm này không còn trên Drive nữa | Làm mới feed |
| `quotaExceeded` | Google Drive của người đăng đã đầy | Gợi ý dọn Drive / đổi người đăng |
| `network` | Mất mạng rồi. Kỷ niệm đã lưu trên máy vẫn xem được | Nút Thử lại |
| `server` | Google Drive đang trục trặc, thử lại sau ít phút | Nút Thử lại |
| `unknown` | Có trục trặc chưa rõ, thử lại giúp mình | Nút Thử lại |

Nguyên tắc: không mã HTTP, không thuật ngữ, luôn nói được bước tiếp theo.

## 10. Chuyển động & cảm giác

- Chuyển màn: trượt ngang 250ms; sheet trượt lên 300ms; thẻ mới đăng
  hiện đầu feed bằng mờ dần + trượt xuống nhẹ.
- Nút bấm: thu nhỏ 0.98 + tối màu khi nhấn, phản hồi tức thì.
- Skeleton nhấp nháy chậm; không spinner toàn màn trừ lúc kết nối thư mục.
- Tôn trọng "Giảm chuyển động" của hệ điều hành: tắt hiệu ứng trượt,
  chỉ mờ dần.

## 11. Kiểm tra thiết kế trước khi code xong

1. Đưa máy cho người lớn tuổi nhất nhà: tự mở app, tìm một ảnh, phát một
   bài nhạc, đăng một ảnh — không hướng dẫn. Kẹt ở đâu sửa ở đó.
2. Cỡ chữ hệ thống lớn nhất + nấc "Rất lớn": không vỡ layout, không mất nút.
3. Dark mode đủ 6 màn + 2 sheet; thẻ nhạc amber không chói trên nền tối.
4. Feed 500 kỷ niệm cuộn FlashList không giật, thumbnail không nhấp nháy
   lại khi cuộn ngược (cache local theo driveFileId).
