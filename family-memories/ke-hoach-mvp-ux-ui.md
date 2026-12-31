# Family Memories — Kế hoạch MVP & UX/UI

Ngày chốt khung: 2026-12-31
Phạm vi: ứng dụng nội bộ cho một nhóm nhỏ người thân, không phát hành công khai.

## 1. Bức tranh tổng thể đã thống nhất

- Kỷ niệm gồm Ảnh, Video và file nhạc `.mp3` / `.mp4`.
- Ai trong gia đình cũng tải lên được và xem được kỷ niệm của người khác.
- Không backend, không phí server: một thư mục Google Drive chung, gồm
  `images/`, `videos/`, `audio/`.
- Mỗi thành viên đăng nhập bằng Google cá nhân, được chủ nhóm cấp quyền
  Editor vào thư mục chung.
- React Native + TypeScript strict, không `any`, dùng `yarn`, feed dùng
  `FlashList`.
- Feed chỉ tải thumbnail; bản gốc chỉ tải khi mở chi tiết.
- Cache local theo `driveFileId`, xem lại offline được, có nút Xóa cache.
- Upload lớn/mạng yếu dùng Resumable Upload; trạng thái
  `uploading` / `synced` / `error`, có Retry, chống trùng bằng checksum
  hoặc tên + dung lượng.
- iOS: xử lý Limited Access; chọn nhạc bằng Document Picker.
- Chỉ một media phát tại một thời điểm; rời màn hình/chuyển bài thì dừng.

### Hệ quả cần nhớ của kiến trúc Pure Drive

- Không có push realtime thật khi người khác upload (không backend).
  Thay bằng: tự làm mới khi mở app/quay lại foreground + kéo xuống để
  làm mới + huy hiệu "Mới" cho kỷ niệm chưa xem.
- Metadata (chú thích, người đăng) phải sống trên Drive: dùng tên file,
  `description` hoặc `appProperties` của file Drive. Cần chốt một cách
  duy nhất trước khi code feed.
- Dung lượng tính vào quota của chủ thư mục; xóa file là xóa trên Drive
  chung nên phải xác nhận rõ và ưu tiên đưa vào thùng rác Drive.

## 2. Màn hình MVP tối giản (5 màn chính + 1 màn thiết lập + 2 sheet)

Nguyên tắc cho người lớn tuổi: chữ thân bài từ 16pt, vùng chạm tối thiểu
48–56pt, mọi nút đều có nhãn chữ (không icon đơn độc), không thao tác
chỉ bằng vuốt, hành động nguy hiểm luôn hỏi lại.

1. **Đăng nhập** — đã có bản mới. Một nút Google duy nhất; khối Dev thu gọn.
2. **Kết nối thư mục gia đình** (chỉ lần đầu): dán link/ID thư mục, app kiểm
   tra quyền Editor, tự tìm/tạo `images/ videos/ audio/`. Người lớn tuổi
   nên được người nhà cài giúp bước này một lần.
3. **Kỷ niệm (Trang chủ/feed)** — màn hình chính, mở app là vào đây.
4. **Xem chi tiết** — một khung chung cho cả 3 loại: ảnh phóng to/vuốt
   qua lại, video phát tại chỗ, nhạc phát với bìa + thanh tiến trình.
   Dưới media: chú thích, người đăng, ngày, nút Lưu về máy / Chia sẻ /
   Xóa (chỉ file của mình, có hỏi lại).
5. **Thêm kỷ niệm** — chọn Ảnh/Video từ thư viện hoặc Nhạc từ Files,
   xem trước, viết chú thích (không bắt buộc), bấm Đăng. Đăng nhiều file
   cùng lúc, một chú thích chung cho cả đợt.
6. **Gia đình & Cài đặt** — tài khoản đang đăng nhập, thư mục đang kết nối,
   dung lượng cache + nút Xóa cache, cỡ chữ, đăng xuất.

Hai sheet phụ (không tính là màn hình):
- **Hàng đợi tải lên**: danh sách file đang tải/lỗi kèm Retry; mở từ banner
  "Đang tải 3 kỷ niệm…" trên feed. Rời màn hình vẫn tải tiếp.
- **Mini player nhạc**: thanh phát nhạc thu nhỏ nằm trên thanh tab khi nhạc
  đang phát mà người dùng quay lại feed; chạm để mở lại màn chi tiết.

Điều hướng dưới cùng chỉ 3 mục, nhãn chữ luôn hiện:
**Kỷ niệm | ＋ Thêm (nút lớn ở giữa) | Gia đình**

## 3. Feed hỗn hợp Ảnh + Video + Nhạc

Không dùng lưới masonry (khó cho người lớn tuổi, thẻ nhạc không có chỗ).
Dùng **dòng thời gian một cột**, nhóm theo ngày: "Hôm nay", "Hôm qua",
"Tháng 12, 2026"…

- Đầu màn: lời chào ngắn ("Chào mẹ 👋" — cân nhắc emoji), tên thư mục gia
  đình, nút làm mới có nhãn.
- Chip lọc lớn, chạm dễ: **Tất cả · Ảnh · Video · Nhạc**. Mặc định Tất cả.
- Thẻ ảnh: ảnh 4:3 hoặc theo tỉ lệ gốc giới hạn chiều cao, bo góc 20,
  chân thẻ có avatar chữ cái đầu + tên người đăng + thời gian + chú thích
  tối đa 2 dòng.
- Thẻ video: thumbnail + nút phát lớn ở giữa + huy hiệu thời lượng
  (vd 0:42) góc dưới phải. Chạm là mở chi tiết và phát luôn, không tự
  phát trong feed (tiết kiệm data, tránh ồn).
- Thẻ nhạc: không có ảnh nên dùng nền ấm (kem/amber như màn login),
  nút phát tròn lớn bên trái, tên bài to rõ, thời lượng, sóng nhạc hoặc
  thanh tiến trình khi đang phát. Chạm nút phát là nghe ngay tại feed;
  chạm phần còn lại mở chi tiết.
- Huy hiệu "Mới" cho kỷ niệm đăng sau lần xem trước; mở ra thì mất huy hiệu.
- Kéo xuống làm mới; tự làm mới khi quay lại app. Đang tải thì hiện
  skeleton thẻ, không quay vòng trống trơn.
- Trạng thái rỗng thân thiện: "Chưa có kỷ niệm nào. Bấm nút Thêm ở dưới
  để đăng tấm ảnh đầu tiên của nhà mình." kèm nút Thêm lớn.
- Offline: vẫn xem được thẻ + media đã cache; thẻ chưa cache hiện nhãn
  "Cần mạng để xem" thay vì lỗi.

## 4. Luồng thêm kỷ niệm

1. Bấm ＋ Thêm → 3 lựa chọn lớn có nhãn: **Ảnh hoặc Video**,
   **Nhạc (.mp3/.mp4)**, (sau này: Chụp ngay).
2. Chọn một hoặc nhiều file → màn xem trước dạng lưới, bỏ bớt được,
   viết một chú thích chung (không bắt buộc).
3. Bấm **Đăng kỷ niệm** → quay về feed ngay, thẻ mới xuất hiện ở đầu với
   trạng thái "Đang tải… 45%"; lỗi thì thẻ hiện "Chưa tải được — Thử lại".
4. Trùng file (cùng checksum, hoặc cùng tên + dung lượng): hỏi
   "File này nhà mình đã có rồi. Vẫn đăng thêm bản nữa?" — mặc định Không.

## 5. Ngoài phạm vi MVP (để sau)

Bình luận/thả tim (cần metadata dùng chung phức tạp), album/sự kiện,
tìm kiếm, thông báo đẩy, nhiều thư mục gia đình, chỉnh sửa ảnh trong app.

## 6. Thứ tự làm gợi ý

1. Chốt metadata trên Drive (chú thích/người đăng lưu ở đâu) + model
   `MemoryItem` dùng chung cho 3 loại file.
2. Khung điều hướng 3 tab + feed bằng dữ liệu giả (mock) đúng thiết kế trên.
3. Nối Drive: liệt kê 3 thư mục con, thumbnail, phân trang, làm mới.
4. Màn chi tiết: ảnh → video → nhạc, quy tắc một media phát một lúc.
5. Upload: chọn file, resumable, hàng đợi, retry, chống trùng.
6. Cache offline + Xóa cache, kiểm tra Limited Access iOS, cỡ chữ lớn.
