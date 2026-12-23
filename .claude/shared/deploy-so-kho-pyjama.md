# Deploy web Sổ Kho Pyjama (chốt 23/12/2026)

Web nhân viên kho dùng: https://nguyentheminh0610-ai.github.io/so-kho-pyjama/ — repo riêng `nguyentheminh0610-ai/so-kho-pyjama`.
**Nguồn chuẩn để sửa là `sokho-luong-moi/` trong repo này** (`index.html`, `don-ton.js`, `nhap-hang.js`, `quy-trinh-kho.html`).
Sửa xong commit + push repo này như thường, rồi deploy:

```powershell
# Trên PC (git của PC đã có credential GitHub)
powershell -ExecutionPolicy Bypass -File scripts\deploy-sokho.ps1
```

Script tự: pull repo chính → clone `so-kho-pyjama` → chép 4 file → in `diff --stat` → commit → push. Không khác gì thì không commit.
File `.sql` trong `sokho-luong-moi/` **không deploy**, đó là lệnh chạy tay 1 lần trên Supabase.

**Vì sao chỉ chạy trên PC:** 23/12/2026 Mac push repo `so-kho-pyjama` bị GitHub từ chối (credential trong Keychain không còn hợp lệ),
chủ shop chốt "làm trên PC đi". Mac sửa code + push repo chính; PC tự kéo về trong 15 phút (task `Claude - Dong bo kien thuc`) rồi chạy script.

**Bẫy cũ (1/12/2026):** từng có lúc PC sửa thẳng trong `so-kho-pyjama` mà quên chép về `sokho-luong-moi/`, hai bản lệch nhau nhiều ngày.
Script in `diff --stat` trước khi commit chính là để thấy ngay nếu bản live có thay đổi lạ (nhiều dòng bị xoá) → dừng lại, chép bản live về
`sokho-luong-moi/` trước rồi mới sửa tiếp.
