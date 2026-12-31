# Family Memories — Spec kỹ thuật Drive API + Model dữ liệu

Ngày: 2026-12-31 · Trạng thái: chốt để code MVP
Kiến trúc: Pure Drive, không backend. Một thư mục Drive chung gồm
`images/`, `videos/`, `audio/`. React Native + TypeScript strict, không `any`.

---

## 0. Ba quyết định nền (đọc trước khi code)

### 0.1 OAuth scope: dùng `drive` (full), KHÔNG dùng `drive.file`

`drive.file` chỉ cho app thấy file do chính người dùng đó tạo/mở bằng app.
File mẹ đăng sẽ **không hiện** trên máy bố — vỡ mục tiêu cốt lõi.
`drive.readonly` đọc được của nhau nhưng không sửa/xóa/trash được.

→ Scope duy nhất cho MVP:

```
openid email profile https://www.googleapis.com/auth/drive
```

Đây là restricted scope. Vì app nội bộ không phát hành công khai, để OAuth
consent screen ở chế độ **Testing** và thêm email từng thành viên vào
Test users (tối đa 100). Đánh đổi: màn hình cảnh báo "app chưa được xác
minh" khi đăng nhập lần đầu — người nhà bấm "Tiếp tục" một lần là xong;
refresh token của app Testing có thể hết hạn sau 7 ngày với một số loại
scope, cần xử lý trạng thái `expired` (màn login đã có sẵn) cho thật mượt.

Hệ quả bảo mật phải nói rõ với gia đình: token này về lý thuyết chạm được
toàn bộ Drive của từng người, dù app chỉ đụng vào thư mục chung. Đây là
đánh đổi bắt buộc của kiến trúc Pure Drive không backend.

### 0.2 Metadata của kỷ niệm: `description` + `properties`, không dùng `appProperties` cho dữ liệu dùng chung

Giới hạn custom properties của Drive: tối đa 30 public / 30 private mỗi
file, và **key + value ≤ 124 byte UTF-8** — chú thích tiếng Việt dài sẽ
vượt ngay. `appProperties` lại là private theo app, không đảm bảo thành
viên khác đọc được.

Chốt:
- **Chú thích** → trường `description` của file (dài thoải mái, hiện cả
  trong giao diện Drive web — càng minh bạch cho gia đình).
- **Metadata máy đọc, ngắn, dùng chung** → `properties` (public):
  - `fmClientId`: UUID do app sinh trước khi upload (chống trùng khi mất
    response, xem §6.3). 36 ký tự, vừa giới hạn.
  - `fmKind`: `image` | `video` | `audio` (phân loại `.mp4` theo thư mục
    đích, không theo mime — xem §2).
  - `fmVersion`: `1` để sau này nâng cấp schema.
- **Người đăng** → lấy từ `owners[0]` / `lastModifyingUser` của Drive,
  không tự lưu. Lưu ý: file trong thư mục share thuộc sở hữu người tạo và
  tính vào quota của người đó; nếu người đó xóa tài khoản/rút file, kỷ
  niệm mất theo. Chủ nhóm nên định kỳ sao lưu thư mục.

### 0.3 Đồng bộ: làm mới theo sự kiện, chưa dùng Changes API ở MVP

Không backend = không push. MVP đồng bộ bằng:
- Mở app / quay lại foreground → refresh trang đầu.
- Kéo xuống để làm mới.
- Sau khi upload xong → chèn thẻ vào đầu feed từ response, không chờ list.

`changes.list` + `startPageToken` để dành phase 1.5: nó trả thay đổi của
toàn bộ Drive của người dùng nên phải lọc theo `parents`, phức tạp hơn
nhiều so với lợi ích ở quy mô gia đình.

---

## 1. Cấu trúc thư mục & thiết lập lần đầu

```
<Thư mục gốc gia đình>/        (rootFolderId, lưu local sau khi kết nối)
  images/
  videos/
  audio/
```

Luồng kết nối (một lần, người nhà cài giúp người lớn tuổi):
1. Dán link hoặc ID thư mục → trích `rootFolderId`
   (regex `/folders/([a-zA-Z0-9_-]+)` hoặc nhận ID trần).
2. `GET /drive/v3/files/{id}?fields=id,name,mimeType,capabilities(canAddChildren,canEdit)`
   — kiểm tra là folder và có quyền ghi; không có thì báo rõ
   "Tài khoản này chưa được cấp quyền Editor vào thư mục".
3. Tìm 3 thư mục con theo tên trong root; thiếu cái nào thì tạo
   (`POST /drive/v3/files`, mimeType `application/vnd.google-apps.folder`,
   `parents: [rootFolderId]`). Trùng tên do tạo tay trước đó: lấy cái
   `createdTime` sớm nhất, ghi nhận ID, không tự xóa cái còn lại.
4. Lưu local: `rootFolderId`, `imagesFolderId`, `videosFolderId`,
   `audioFolderId`, tên thư mục. Mọi request sau chỉ dùng 4 ID này.

Mọi request đều kèm `supportsAllDrives=true` (phòng khi gia đình chuyển
sang Shared Drive sau này) và header `Authorization: Bearer <accessToken>`.

## 2. Model dữ liệu (TypeScript strict)

```ts
export type MemoryKind = "image" | "video" | "audio";

export interface MemoryUploader {
  displayName: string;
  emailAddress: string | null;
  photoLink: string | null;
}

export interface MemoryItem {
  driveFileId: string;
  kind: MemoryKind;
  name: string;                 // tên file gốc trên Drive
  caption: string | null;       // từ description
  mimeType: string;
  sizeBytes: number;            // Drive trả string -> parse ở biên API
  createdTime: string;          // ISO 8601, thời điểm đăng lên Drive
  modifiedTime: string;
  takenTime: string | null;     // imageMediaMetadata.time nếu có (EXIF)
  width: number | null;
  height: number | null;
  durationMs: number | null;    // videoMediaMetadata.durationMillis
  thumbnailLink: string | null; // link ngắn hạn, KHÔNG lưu bền (xem §5)
  md5Checksum: string | null;
  uploader: MemoryUploader | null;
  clientId: string | null;      // properties.fmClientId
  trashed: boolean;
}
```

Quy tắc phân loại `kind` (thứ tự ưu tiên):
1. `properties.fmKind` nếu có và hợp lệ.
2. Theo thư mục cha: trong `audio/` → `audio` (kể cả `.mp4`),
   `videos/` → `video`, `images/` → `image`.
3. Theo mimeType: `image/*`, `video/*`, `audio/*`.
4. Không khớp → bỏ qua khỏi feed (file lạ ai đó thả vào thư mục).

Kiểu dữ liệu thô từ Drive khai báo riêng (`DriveFileResource`) với mọi
trường optional, rồi một hàm `toMemoryItem(raw): MemoryItem | null`
chuẩn hóa tại biên. UI không bao giờ chạm JSON thô của Drive.

### Model hàng đợi upload (lưu bền local)

```ts
export type UploadStatus =
  | "queued" | "uploading" | "synced" | "error" | "duplicate";

export interface UploadTask {
  clientId: string;             // UUID, cũng ghi vào properties.fmClientId
  localUri: string;
  kind: MemoryKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  caption: string | null;
  targetFolderId: string;
  status: UploadStatus;
  progress: number;             // 0..1
  sessionUri: string | null;    // resumable session, coi như secret
  uploadedBytes: number;
  driveFileId: string | null;   // khi synced
  errorCode: UploadErrorCode | null;
  retryCount: number;
  createdAt: string;
}
```

## 3. Đọc feed

Một query cho cả 3 thư mục (không gọi 3 lần):

```
GET /drive/v3/files
  ?q=('<imagesId>' in parents or '<videosId>' in parents or '<audioId>' in parents)
     and trashed = false
  &orderBy=createdTime desc
  &pageSize=50
  &pageToken=<cursor>
  &supportsAllDrives=true
  &includeItemsFromAllDrives=true
  &fields=nextPageToken,files(
      id,name,mimeType,size,createdTime,modifiedTime,description,
      parents,thumbnailLink,hasThumbnail,md5Checksum,trashed,
      owners(displayName,emailAddress,photoLink),
      lastModifyingUser(displayName,emailAddress,photoLink),
      properties,
      imageMediaMetadata(width,height,time),
      videoMediaMetadata(width,height,durationMillis),
      capabilities(canDownload,canTrash,canDelete))
```

- Lọc theo chip Ảnh/Video/Nhạc làm **local** trên dữ liệu đã tải (feed gia
  đình nhỏ); chỉ khi một loại quá ít mới cân nhắc query riêng theo thư mục.
- Phân trang bằng `nextPageToken`; FlashList gọi trang tiếp khi gần cuối.
- Sắp xếp hiển thị theo `createdTime` (lúc đăng), không theo `takenTime`,
  để kỷ niệm mới đăng luôn ở đầu — đúng kỳ vọng "ai đăng là thấy ngay".
- Cache metadata trang đầu xuống local để mở app là có feed ngay, refresh
  ngầm phía sau (stale-while-revalidate).

## 4. Tải nội dung & cache

- Bản gốc: `GET /drive/v3/files/{id}?alt=media` kèm Bearer token.
  Hỗ trợ `Range: bytes=start-end` cho phát video/nhạc stream và tải dở.
- Cache theo `driveFileId` (kèm `md5Checksum`/`modifiedTime` để phát hiện
  bản mới): thư mục cache riêng của app, file đặt tên
  `<driveFileId>.<ext>`. Mở chi tiết: có cache thì phát/xem ngay, không
  thì stream/tải rồi ghi cache.
- Ảnh chi tiết: tải bản gốc vào cache; ảnh feed: chỉ thumbnail (§5).
- Nhạc/video: ưu tiên stream bằng Range để nghe/xem ngay; tải trọn vào
  cache khi người dùng bấm "Lưu để xem offline" hoặc sau khi phát hết
  (tùy chọn, mặc định không tự tải trọn file lớn qua 4G).
- Cài đặt hiện tổng dung lượng cache + nút **Xóa cache** (chỉ xóa file
  cache, không đụng metadata/hàng đợi upload). Giới hạn mềm gợi ý 2 GB,
  vượt thì xóa dần file lâu không mở nhất (LRU theo `lastOpenedAt` local).

Bảng index cache local (SQLite hoặc MMKV/AsyncStorage tùy stack hiện có):

```ts
interface CacheEntry {
  driveFileId: string;
  localPath: string;
  sizeBytes: number;
  md5Checksum: string | null;
  cachedAt: string;
  lastOpenedAt: string;
}
```

## 5. Thumbnail

- `thumbnailLink` là link **ngắn hạn (cỡ vài giờ)** và file không public
  thì phải fetch kèm credential. Không lưu link này bền; mỗi lần refresh
  feed lấy link mới.
- Feed tải thumbnail qua image component có header Authorization, hoặc tải
  về cache thumbnail riêng theo `driveFileId` (nhẹ, giữ lâu được).
  Khuyến nghị: cache thumbnail local — cuộn lại feed không tốn mạng.
- Có thể đổi kích thước bằng hậu tố `=s400` / `=w800` trên link thumbnail
  của Google (thực tế dùng được, nhưng là hành vi không cam kết chính
  thức — code phải chịu được khi hậu tố bị bỏ qua).
- `hasThumbnail=false` hoặc chưa có link (video vừa upload, Drive chưa xử
  lý xong): hiện placeholder theo loại file, refresh sau sẽ có.

## 6. Upload

### 6.1 Chọn đường upload theo dung lượng
- `< 5 MB`: multipart một request
  `POST /upload/drive/v3/files?uploadType=multipart`.
- `>= 5 MB` (mọi video, nhạc dài): **resumable**.

Metadata gửi kèm cả hai đường:
```json
{
  "name": "<tên file gốc>",
  "parents": ["<folderId theo kind>"],
  "description": "<chú thích nếu có>",
  "properties": { "fmClientId": "<uuid>", "fmKind": "video", "fmVersion": "1" }
}
```

### 6.2 Resumable protocol
1. `POST /upload/drive/v3/files?uploadType=resumable` với metadata JSON,
   header `X-Upload-Content-Type`, `X-Upload-Content-Length`.
   Nhận `Location` = session URI (hết hạn sau 1 tuần) → lưu vào
   `UploadTask.sessionUri` ngay.
2. `PUT` từng chunk vào session URI, chunk là **bội số của 256 KiB**
   (chọn 4 MiB cho cân bằng tốc độ/độ mịn progress), header
   `Content-Range: bytes <start>-<end>/<total>`.
3. Server trả `308` + header `Range: bytes=0-<n>` → cập nhật
   `uploadedBytes`, gửi tiếp từ `n+1`. Trả `200/201` + JSON file → xong.
4. Mất mạng/app bị kill: khi mở lại, hỏi trạng thái bằng `PUT` rỗng với
   `Content-Range: bytes */<total>` để biết server đã nhận tới đâu, rồi
   gửi tiếp. Session hết hạn (404/410) → tạo session mới từ đầu.
5. Hàng đợi chạy **tuần tự từng file** (mạng gia đình yếu, tránh tranh
   băng thông), file lỗi không chặn file sau.

### 6.3 Chống trùng & idempotency (hai lớp)
- **Trước khi upload**: tính MD5 local (file lớn tính streaming), query
  `q='<folderId>' in parents and md5Checksum = '<md5>' and trashed = false`.
  Trùng → trạng thái `duplicate`, hỏi người dùng, mặc định không đăng lại.
  Không tính được MD5 (file qua Document Picker không đọc trước được):
  fallback so `name` + `size`.
- **Khi mất response** (upload xong mà không biết): trước khi retry tạo
  mới, query `properties has { key='fmClientId' and value='<uuid>' }`.
  Thấy file → coi như `synced`, lấy `driveFileId` đó. Không bao giờ tạo
  bản thứ hai chỉ vì timeout.

### 6.4 Trạng thái hiển thị
Thẻ trên feed hiện ngay khi bấm Đăng với trạng thái `uploading` + %;
`error` hiện nút **Thử lại** ngay trên thẻ; `synced` thay bằng dữ liệu
thật từ response. Hàng đợi lưu bền nên tắt app mở lại vẫn thấy.

## 7. Sửa / xóa

- Sửa chú thích: `PATCH /drive/v3/files/{id}` với `{ "description": ... }`.
- Xóa: **trash, không delete vĩnh viễn** —
  `PATCH /drive/v3/files/{id}` với `{ "trashed": true }`, luôn hỏi lại,
  chỉ hiện nút xóa khi `capabilities.canTrash` và (MVP) file của chính
  mình. Khôi phục được từ thùng rác Drive trong 30 ngày.

## 8. Lỗi & retry

Chuẩn hóa mọi lỗi Drive về một union type, UI chỉ dịch sang tiếng Việt
thân thiện, không hiện mã lỗi thô cho người lớn tuổi:

```ts
export type DriveErrorCode =
  | "unauthorized"      // 401 -> refresh token 1 lần, vẫn lỗi -> về màn login (expired)
  | "forbidden"         // 403 không phải rate limit -> mất quyền Editor
  | "rateLimited"       // 403/429 rate limit -> backoff, tôn trọng Retry-After
  | "notFound"          // 404 -> file/thư mục đã bị xóa hoặc rút quyền
  | "quotaExceeded"     // storageQuotaExceeded -> Drive của người đăng đầy
  | "network"           // mất mạng/timeout -> retry được
  | "server"            // 5xx -> retry backoff
  | "unknown";
```

Retry tự động chỉ cho `network`, `server`, `rateLimited`: exponential
backoff 1s → 2s → 4s → 8s + jitter, tối đa 5 lần cho request thường;
upload chunk retry vô hạn chừng nào người dùng chưa hủy, nhưng giãn dần.
401: refresh access token đúng một lần rồi phát lại request; refresh token
chết → chuyển trạng thái auth `expired` (màn login đã hỗ trợ).

## 9. Lưu trữ local

| Dữ liệu | Nơi lưu | Ghi chú |
|---|---|---|
| Access/refresh token | Secure storage (Keychain/Keystore) | Không bao giờ vào AsyncStorage thường |
| 4 folder ID + tên thư mục | KV thường | Mất thì kết nối lại |
| Metadata feed trang đầu | KV/SQLite | Stale-while-revalidate |
| Hàng đợi upload | SQLite/KV bền | Gồm sessionUri — coi như secret |
| File cache + thumbnail cache | Thư mục cache của app | Xóa được từ Cài đặt |
| `lastSeenAt` cho huy hiệu Mới | KV thường | So với `createdTime` |

Đăng xuất: xóa token + hàng đợi của tài khoản đó; hỏi có xóa cache media
không (mặc định giữ, vì máy gia đình dùng chung).

## 10. Kiểm thử tối thiểu trước khi đưa cho gia đình

1. Hai tài khoản thật: A đăng ảnh/video/nhạc, B refresh thấy đủ, đúng
   tên người đăng và chú thích tiếng Việt có dấu.
2. Video > 50 MB trên mạng yếu: tắt Wi-Fi giữa chừng, mở lại app, upload
   tiếp tục từ chỗ dở, không trùng file.
3. Đăng lại đúng file cũ → bị chặn trùng; bấm "vẫn đăng" mới tạo bản hai.
4. `.mp4` nhạc bỏ vào `audio/` hiện thẻ nhạc; `.mp4` quay bỏ vào
   `videos/` hiện thẻ video.
5. Mất quyền Editor / thư mục bị xóa → thông báo dễ hiểu, không crash.
6. Token hết hạn → về màn login trạng thái expired, đăng nhập lại xong
   feed nguyên vẹn.
7. iOS Limited Access: chỉ chọn vài ảnh vẫn đăng được; nhạc chọn qua
   Document Picker phát được và dừng khi chuyển bài/rời màn.

## 11. Ngoài phạm vi spec này

Changes API/push, bình luận/thả tim, album, tìm kiếm, nhiều thư mục,
Shared Drive chính thức, nén/transcode video trước upload.
