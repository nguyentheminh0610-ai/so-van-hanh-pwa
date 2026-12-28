# Deploy web Sổ Kho Pyjama (chốt 23/12/2026, chạy được cả Mac lẫn PC)

Web nhân viên kho dùng: https://nguyentheminh0610-ai.github.io/so-kho-pyjama/ — repo riêng `nguyentheminh0610-ai/so-kho-pyjama`.
**Nguồn chuẩn để sửa là `sokho-luong-moi/` trong repo này** (`index.html`, `don-ton.js`, `nhap-hang.js`, `tra-cuu.js` (ô Tra cứu 1 mã, thêm 23/12/2026), `quy-trinh-kho.html`, `huong-dan-so-kho.html` + `luu-y-in-don.html` + ảnh `huong-dan-anh/` (tài liệu đào tạo NV kho, thêm 28/12/2026)).
Sửa xong commit + push repo này như thường, rồi deploy:

```powershell
# Trên PC (git của PC đã có credential GitHub)
powershell -ExecutionPolicy Bypass -File scripts\deploy-sokho.ps1
```
```bash
# Trên Mac (mượn credential trong remote của repo chính, chỉ đổi tên repo, không in token)
bash scripts/deploy-sokho.sh
```

Script tự: pull repo chính → clone `so-kho-pyjama` → chép **mọi file .html/.js** → in `diff --stat` → commit → push. Không khác gì thì không commit.
File `.sql` trong `sokho-luong-moi/` **không deploy**, đó là lệnh chạy tay 1 lần trên Supabase.

**Lịch sử 23/12/2026:** Mac clone trần rồi push `so-kho-pyjama` bị GitHub từ chối (credential Keychain không còn hợp lệ). Hoá ra remote
của repo chính đã có sẵn credential dùng được cho cả 2 repo → `deploy-sokho.sh` chỉ việc lấy địa chỉ remote đó và đổi tên repo. Cả 2 máy
đều deploy được; máy nào vừa sửa thì deploy luôn, đừng để bản live và `sokho-luong-moi/` lệch nhau.

**Bẫy cũ (1/12/2026):** từng có lúc PC sửa thẳng trong `so-kho-pyjama` mà quên chép về `sokho-luong-moi/`, hai bản lệch nhau nhiều ngày.
Script in `diff --stat` trước khi commit chính là để thấy ngay nếu bản live có thay đổi lạ (nhiều dòng bị xoá) → dừng lại, chép bản live về
`sokho-luong-moi/` trước rồi mới sửa tiếp.

**Sự cố 23/12/2026 (lý do chép mọi file thay vì liệt kê):** bản script đầu liệt kê cứng 4 file; PC vừa thêm `tra-cuu.js` mới cùng ngày,
deploy xong index.html live gọi `tra-cuu.js` mà file không có (404), ô Tra cứu không hiện. Giờ chép hết `*.html *.js`; thêm file mới
trong `sokho-luong-moi/` thì tự theo.


**Bẫy khi THÊM FILE MỚI vào `sokho-luong-moi/` (gặp thật 23/12/2026 với `tra-cuu.js`):** script
`deploy-sokho.ps1` đọc danh sách `$Files` lúc khởi động rồi mới `git pull`, nên lượt deploy đầu tiên
sau khi thêm file vào danh sách vẫn dùng danh sách cũ → file mới không được chép (index.html lên trước,
file .js mới chưa lên, trang báo lỗi 404 cho tới lượt sau). Thêm file mới thì: (a) chạy script 2 lần,
hoặc (b) push thẳng từ Mac bằng token nhúng trong remote repo chính (xem memory máy Mac).


**28/12/2026:** script giờ chép mọi `*.html *.js *.pdf` + thư mục `huong-dan-anh/` (ảnh minh hoạ tài liệu đào tạo). `deploy-sokho.ps1` lấy danh sách file SAU khi pull (bỏ danh sách cứng `$Files`), nên bẫy "thêm file mới phải chạy 2 lần" ở trên không còn.

**Sự cố 28/12/2026:** script chép file từ ổ đĩa, nên `index.html` đang sửa dở (chưa commit) của 1 phiên khác bị đẩy lên web cùng lượt deploy tài liệu. Đã trả web về bản đã commit. Từ nay cả 2 script **dừng nếu `sokho-luong-moi/` còn file chưa commit**. Gặp thông báo đó thì để phiên đang sửa commit xong rồi mới deploy, đừng tự commit hộ.
