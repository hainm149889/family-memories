# Family Memories — Ảnh từng màn hình cho agent code (Antigravity)

Mỗi file PNG là một màn hình riêng, kích thước 1080×2340, để đưa cho
agent code theo ảnh từng màn một. Ảnh là mockup thiết kế: vùng màu
gradient cam/xanh/tím là vị trí ảnh/video thật, không phải màu nền cần code.

| File | Màn hình | Ghi chú khi code |
|---|---|---|
| `01-login.png` | Đăng nhập | Đã có sẵn `Login.tsx` trong gói này, dùng lại |
| `02-connect-folder.png` | Kết nối thư mục Drive (lần đầu) | Dán link/ID, kiểm tra quyền Editor, tự tìm/tạo images/videos/audio |
| `03-feed.png` | Feed Kỷ niệm | FlashList 1 cột, chip lọc, banner tải lên, thẻ ảnh/nhạc/video, tab bar 3 mục |
| `04-detail-photo-video.png` | Chi tiết ảnh/video | Một khung chung; ảnh pinch/vuốt, video stream Range |
| `05-detail-music.png` | Chi tiết nhạc | Bìa tròn amber, thanh tua, một media phát một lúc |
| `06-add-source-sheet.png` | Sheet chọn nguồn | Ảnh/Video từ thư viện, Nhạc .mp3/.mp4 từ Document Picker |
| `07-compose-memory.png` | Soạn kỷ niệm | Lưới xem trước, chú thích chung, Đăng xong về feed ngay |
| `08-upload-queue.png` | Sheet hàng đợi tải lên | uploading/queued/error+Retry/synced, resumable |
| `09-family-settings.png` | Gia đình & Cài đặt + mini player | Cache + xóa đệm, cỡ chữ, đăng xuất; mini player trên tab bar |

Tài liệu đi kèm trong gói zip:
- `spec-drive-api-model.md` — spec Drive API + model dữ liệu (đọc trước khi code)
- `thiet-ke-tung-man-hinh.md` — thiết kế chi tiết, trạng thái, câu chữ lỗi
- `ke-hoach-mvp-ux-ui.md` — kế hoạch MVP tổng thể
- `memory-model.ts` — type + hàm chuẩn hóa dùng sẵn
- `Login.tsx` — màn đăng nhập đã code xong bằng StyleSheet

## Prompt gợi ý dán cho Antigravity

> Bạn code ứng dụng React Native + TypeScript strict (không dùng `any`,
> dùng yarn) tên Family Memories theo đúng các ảnh màn hình đính kèm và
> hai tài liệu `spec-drive-api-model.md`, `thiet-ke-tung-man-hinh.md`.
> Kiến trúc Pure Drive: không backend, dữ liệu nằm trong một thư mục
> Google Drive chung gồm images/, videos/, audio/; mỗi thành viên đăng
> nhập Google cá nhân (scope drive) với quyền Editor. Feed dùng
> FlashList + thumbnail, cache local theo driveFileId, upload resumable
> có trạng thái uploading/synced/error + Retry + chống trùng, iOS
> Limited Access + Document Picker cho nhạc, chỉ một media phát một lúc.
> Giao diện cho người lớn tuổi: chữ thân bài từ 16, vùng chạm tối thiểu
> 48, mọi nút icon kèm nhãn chữ. Làm từng màn theo thứ tự ảnh 01→09,
> mỗi màn xong thì dừng lại báo cáo để tôi kiểm tra trước khi đi tiếp.
> Không tự thêm tính năng ngoài spec.
