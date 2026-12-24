# Nội dung Union Lab

Bài học, chữ trên màn hình, giọng đọc và tranh của app Union Lab. App chỉ điều phối: mục **Cộng đồng** lấy thẳng danh sách từ đây, ai cần bài nào thì bấm **Tải** bài đó, sau đó học được cả khi mất mạng.

**Sửa ở đây là app của mọi người đổi theo, không phải cài lại.** Sau khi lưu, chờ 1 đến 2 phút cho máy kiểm tra. App lấy lại danh sách mỗi lần mở Cộng đồng; bài đã tải mà có sửa thì tự cập nhật.

## Sửa nhanh trên web

1. Mở file cần sửa, bấm hình cây bút.
2. Sửa rồi bấm **Commit changes**.
3. Vào mục **Actions**: dấu xanh là đã lên, dấu đỏ thì bấm vào xem dòng báo lỗi. Khi đỏ, app vẫn dùng bản đúng gần nhất.

Muốn quay về bản trước: mở **History** của file và lấy lại nội dung cũ.

## Sửa trang chủ

Mọi thông tin của trang chủ nằm trong một file: `trang-chu/thong-tin.json`.

- `tai_ve.link`: dán đường dẫn bản cài vào đây thì nút **Tải về** hiện ra. Để trống thì trang ghi "Sắp có bản cài".
- `tin_tuc`: thêm tin mới lên đầu danh sách.
- `hoi_dap`: câu hỏi và câu trả lời.
- `lien_he`: email, điện thoại, Zalo, Facebook. Mục nào để trống thì không hiện.

## Để gì ở đâu

| Thư mục | Nội dung |
|---|---|
| `bai-hoc/<danh mục>/category.json` | Tên, thứ tự và danh sách bài của một danh mục |
| `bai-hoc/<danh mục>/<bài>/manifest.json` | Tên và mô tả bài |
| `bai-hoc/<danh mục>/<bài>/items.json` | Các mục trong bài; mỗi mục cần `id`, `label`, `value` |
| `bai-hoc/<danh mục>/<bài>/audio/<id>.mp3` | Giọng riêng của một mục |
| `giong/<chữ>.mp3` | Giọng đọc dùng chung, ví dụ `giong/bàn.mp3`. Tên kiểu Telex (`banf.mp3`) cũng được và được dùng trước |
| `tranh/<tiếng>.webp` | Tranh của một tiếng, vuông, nền trong. Có tranh ở đây thì thay tranh sẵn trong app |
| `chu/vi.json`, `chu/en.json` | Sửa chữ trên màn hình: `"mã": "chữ mới"`. Chỉ ghi dòng cần sửa |
| `lop-1/tap-1.json`, `lop-1/bia.json` | Bộ lớp 1 và tên, số bài để hiện trong Cộng đồng. Bỏ cả hai thì bộ này không còn trong app |

Xoá file là app bỏ theo.

## App chạy trên web

Thư mục `ung-dung` là app đã dựng sẵn, mở ở `https://ktruong-afk.github.io/storge-a/ung-dung/`. Không sửa tay ở đây: người làm app dựng lại rồi đưa lên bằng `DUA-WEB.cmd`. Bài học trên web cũng lấy từ kho này, nên sửa bài thì web đổi theo ngay.

## Bài do thầy cô gửi

Thầy cô bấm **Tạo bài › Chép bài** trong app rồi dán vào mục **Issues**. Bài dán vào đã ghi sẵn tên từng file: duyệt xong thì tạo đúng các file đó (**Add file › Create new file**) và lưu.

## Xin đừng đưa lên

Kho này ai cũng xem được. Không đưa mật khẩu, khoá, tên hay ảnh học sinh, nội dung hoặc giọng đọc chưa được phép dùng.

## Mở kho lần đầu

Chỉ làm một lần, đúng thứ tự:

1. **Settings › Pages › Source**: chọn **GitHub Actions**.
2. Mở `may/phat-hanh.yml`, chép hết nội dung.
3. Bấm **Add file › Create new file**, đặt tên `.github/workflows/phat-hanh.yml`, dán vào rồi **Commit changes**. Đây là phần để GitHub tự kiểm tra và đưa nội dung lên app sau mỗi lần sửa.
