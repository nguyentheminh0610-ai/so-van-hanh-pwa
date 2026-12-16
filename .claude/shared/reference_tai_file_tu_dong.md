# Hệ thống TẢI FILE tự động cho Sổ Vận Hành — lưu Drive theo tháng

> ## ⚠ CẬP NHẬT 18/11/2026 — LỊCH MỚI "NGÀY 1 + NGÀY 15" (thay cho "chỉ sau ngày 20")
> Chủ shop Minh chốt (phương án A): **hoàn toàn tự động, không đụng tay**.
> - **Ngày 1 hằng tháng** → máy tự tải bộ file THÁNG TRƯỚC, xếp Drive, upload sổ, Tính, **Lưu**.
>   Chủ shop vào xem là có số tháng trước ngay. Số này **chưa chốt** (còn đơn chưa hoàn thành;
>   sổ tự hiện cảnh báo "LỆCH KỲ" trong thẻ lãi lỗ — đó là dấu hiệu "số tạm").
> - **Từ ngày 15** → máy tải LẠI cùng tháng đó, **ghi đè cùng nhãn kỳ** (`01/MM/YYYY – dd/MM/YYYY`),
>   nên mọi đơn đã hoàn thành sau 2 tuần được cập nhật. Chi phí vận hành đã nhập tay được giữ lại.
> - Lý do bỏ quy tắc "sau ngày 20": chủ shop muốn có số ngay đầu tháng; đổi lại chấp nhận số tạm
>   rồi tự cập nhật. Số thật chốt hẳn vẫn đẹp nhất sau ngày 20 (TikTok cần ~3 tuần để "Đã hoàn tất").
> - Task: `Claude - Tai file thang`, chạy **hằng ngày 05:30**; `tools/chay_tai_file.py` tự chọn lần 1/2
>   và dùng marker `~/.svh-tai-file-state/thang-YYYY-MM-l1|l2.done` để mỗi lần chỉ làm 1 lượt; lỗi thì
>   hôm sau tự thử lại; PC tắt đúng ngày thì bật lên chạy bù (`StartWhenAvailable`).
> - **Chặn ghi đè số tốt bằng số hỏng:** cảnh báo `THIẾU CỘT` / `CHƯA KHỚP` → KHÔNG Lưu + Telegram.
>   Cảnh báo mềm (`LỆCH KỲ`, thiếu giá vốn) → vẫn Lưu + Telegram ghi rõ. Lưu xong đọc lại Supabase
>   xác nhận bản ghi cập nhật mới tính thành công.
> - **Dùng chung Chrome riêng** `C:/Users/Admin/koc-chrome-profile` (xem
>   [reference_chrome_rieng_cho_script.md](reference_chrome_rieng_cho_script.md)), chạy bằng Google Chrome
>   cài sẵn (`channel="chrome"`), KHÔNG dùng Chromium của Playwright. Đăng nhập lại: bấm đúp
>   `scripts/dang-nhap-tai-file.bat`. Task này **không được chạy cùng lúc** với `Dong bo KOC` (09:00).
> - Giao diện TikTok đã kiểm thật 18/11 (luồng nằm trong `tools/tai_file_san.py`):
>   Đơn hàng = tab Tất cả → Bộ lọc "Thời gian đã tạo" → Xuất (Excel) → chờ ~30s → "Tải xuống" ở Lịch sử;
>   Trả hàng = lọc "Thời gian tạo" → icon tải xuống (nút icon thứ 3) → Excel → Xuất;
>   Tài chính = Giao dịch → Đã quyết toán → Xuất → chọn khoảng ngày → OK → Xuất → "Lịch sử xuất dữ liệu".
>   Có hộp giới thiệu tính năng hiện trễ chặn click → `dong_popup()` tắt. Bộ lịch lúc `p-picker-*`,
>   lúc `core-picker-*` tuỳ trang → dùng selector `[class*="-picker-…"]`.
> - **Thêm 15/12/2026 — Shop Stats Shopee đã có luồng** (`sp_shop_stats`): trước đó mục này
>   khai trong registry nhưng KHÔNG có `kieu` nên script bỏ qua im lặng, 5 tháng (T4, T5, T7,
>   T10, T11/2026) mất hẳn Voucher extra + Doanh thu theo kênh, phải tải tay bù. Luồng:
>   `/datacenter/dashboard` → Loại Đơn Hàng = "Đơn Đã Thanh Toán" → Khung Thời Gian → rê vào
>   "Theo tháng" → bấm tháng → "Tải dữ liệu" (tải thẳng, không qua lịch sử xuất).
>   Shopee **chặn 1 lần xuất/phút** → luồng tự chờ 65s và thử lại tối đa 3 lượt.
> - Giữ NGUYÊN tên file gốc nên Drive có cả file lần 1 và lần 2 (khác giờ xuất) — cố ý, để đối chiếu.
> - Phần "lịch tuần" bên dưới là bản 31/10, **chưa cài task** (chưa có luồng chọn kỳ vắt tháng).

Chốt 31/10/2026 (chủ shop Minh yêu cầu: tải file phục vụ Sổ Vận Hành phải
**miễn phí + ổn định + theo lịch**, lưu Drive theo đúng cấu trúc đang có, có mục
theo tháng và mục theo tuần). Dựng theo mẫu chuẩn
[reference_auto_data_pull_pattern.md](reference_auto_data_pull_pattern.md):
**đẩy việc tải ra khỏi Claude** → script thuần + Playwright chạy trên PC trực,
Task Scheduler gọi theo lịch = **0 token**.

## Chạy ở đâu

**CHỈ trên PC trực** (`C:\sokho\so-van-hanh-pwa`). Lý do: cần profile Chrome đã
đăng nhập sẵn + ổ Google Drive for Desktop đã đồng bộ (đều nằm trên PC). Máy Mac
chỉ sửa code/kiến thức.

## Luồng (0 token)

```
tools/chay_tai_file.py  (orchestrator — Task Scheduler gọi)
  ├─ 1. tools/tai_file_san.py      Playwright mở Chrome đã login → bấm Xuất → tải file
  ├─ 2. tools/xep_file_vao_drive.py  nhận diện file theo NỘI DUNG → copy vào ổ Drive đồng bộ
  └─ 3. tools/up_so_van_hanh.py    (CHỈ bộ THÁNG) upload web + Tính + tự Lưu nếu file sạch
```

- **Lên Drive = miễn phí, ổn định nhất:** script chỉ **ghi file vào ổ Drive for
  Desktop** (mặc định `G:\My Drive`, đổi bằng biến môi trường `SVH_DRIVE_ROOT`).
  Drive tự đẩy lên cloud — **không API key, không token OAuth hết hạn, không gì
  phải bảo trì**.
- Mất đăng nhập / sàn đổi giao diện / file lỗi → **tự gửi Telegram báo**, không
  fail âm thầm (đặt `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` cấp Máy).

## Cấu trúc Drive (ĐÚNG theo cái shop đang có — đã kiểm 31/10)

Gốc **`Dashboard Vận Hành - Data`** (trong My Drive). Giữ **NGUYÊN tên file gốc**
do sàn đặt.

```
Dashboard Vận Hành - Data/
  Tháng 9-2026/            ← lịch THÁNG (tên: "Tháng {M}-{YYYY}", M không zero-pad)
    TikTok Shop/
    Shopee/
  Tháng 10-2026/ ...
  Theo tuần/               ← lịch TUẦN (mới thêm 31/10, theo đề xuất)
    Tuần 44-2026/          ← "Tuần {số tuần ISO}-{YYYY}"
      TikTok Shop/
      Shopee/
```

## Lịch & mức tự động (chốt với chủ shop 31/10)

| Lịch | File | Đích | Đẩy lên Sổ Vận Hành? |
|---|---|---|---|
| **Tháng** | 6 file bắt buộc + Shop Stats + Creator List | `Tháng M-YYYY/` | ✅ upload + Tính + **tự Lưu nếu file sạch** |
| **Tuần** | Đơn hoàn/trả 2 sàn + Tất cả đơn 2 sàn + Shop Stats | `Theo tuần/Tuần Www-YYYY/` | ❌ chỉ lưu trữ Drive |

**Chốt chặn an toàn cho bộ THÁNG** (chủ shop chọn phương án "tự Lưu nếu file
sạch", nhưng có 3 lớp chặn — xem `up_so_van_hanh.py`):
1. Chỉ chạy **sau ngày 20 tháng kế tiếp** (lệch kỳ làm lãi tụt giả tạo — đã đo
   thật tháng 8/2026: báo 10,5% thay vì ~22%). Chưa tới hạn → thoát, không tải.
2. Chạy `check_month_files.py` trước: thiếu file / tải quá sớm / đổi cột → dừng.
3. Sau khi Tính, **quét khối cảnh báo của sổ**; dính bất kỳ cảnh báo chặn nào
   (LỆCH KỲ, THIẾU CỘT, CHƯA KHỚP, CAO hơn thật) → **KHÔNG Lưu**, Telegram báo
   chủ shop tự xem. Sạch hết mới tự bấm "Lưu vào lịch sử".

Task tháng chạy **hằng ngày 05:00** nhưng orchestrator chỉ làm **đúng 1 lần/kỳ**
(qua ngày 20 + marker `~/.svh-tai-file-state/thang-YYYY-MM.done`). Task tuần:
**Thứ Hai 05:30**.

## ➕ Khi cần THÊM 1 FILE MỚI — chỉ sửa 1 chỗ

Toàn hệ chạy quanh **registry khai báo** `tools/registry_tai_file.json`. Thêm 1
file = thêm 1 mục vào mảng `files`:

```json
{
  "id": "ten_duy_nhat", "mo_ta": "...", "san": "tiktok|shopee",
  "role": "KHỚP role trong check_month_files.py (để nhận diện + xếp đúng thư mục)",
  "lich": "thang|tuan", "bat_buoc": true,
  "export": { "url": "...", "nut_text": ["Xuất","Export"], "chon_ky": "...", "ghi_chu": "..." }
}
```

- Nếu file thuộc loại **đã có trong bộ nhận diện** (`role` đã có trong
  `check_month_files.py`) → xong, không đụng code.
- Nếu là **loại file hoàn toàn mới** → thêm 1 nhánh nhận diện trong
  `classify()` của `.claude/skills/thang-moi/scripts/check_month_files.py` (nhận
  theo tên sheet/tiêu đề cột), đặt `role` mới vào `ROLES`, rồi khai trong registry.

## CÀI 1 LẦN TRÊN PC

```powershell
py -m pip install playwright openpyxl
py -m playwright install chromium
cd C:\sokho\so-van-hanh-pwa
# đăng nhập 3 trang vào profile script: bấm đúp scripts\dang-nhap-tai-file.bat
# (tương đương `py tools\tai_file_san.py --login ca-hai`, nhưng .bat còn tự kiểm + chạy bù)
py tools\tai_file_san.py --kiem-phien      # kiểm Chrome riêng còn đăng nhập không (rc=1 nếu mất)
# (tuỳ chọn) đặt biến môi trường cấp Máy: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID,
#            và SVH_DRIVE_ROOT nếu ổ Drive không phải "G:\My Drive"
powershell -ExecutionPolicy Bypass -File scripts\setup-tai-file-task.ps1
```

Chạy thử tay: `py tools\chay_tai_file.py --lich tuan`

## ⚠ PHẦN CÒN PHẢI CHỐT TRÊN PC (chưa test được từ Mac)

Hai chỗ phụ thuộc giao diện thật của sàn, phải mở trang trên PC (đã login) rồi
hoàn thiện — đây là phần "kém ổn định" cố hữu khi sàn là bên thứ 3:

1. **`chon_ky()` trong `tai_file_san.py`** — thao tác chọn khoảng ngày trên bộ
   lịch của từng sàn. Hiện để best-effort + tự chụp màn hình vào `<downloads>/_loi/`
   khi lỗi. Mở trang Xuất thật, xem DOM, điền thao tác chọn lịch cho khớp.
2. **Nút Xuất** — script bấm theo **chữ** trong `registry.nut_text` (bền hơn CSS).
   Nếu sàn dùng chữ khác / cần bấm thêm "Tải xuống" ở danh sách báo cáo đã xuất
   → bổ sung chữ vào `nut_text` hoặc thêm bước trong `tai_mot_file()`.

Sau khi chốt xong trên PC, chạy `--chi <id>` để test từng file:
`py tools\tai_file_san.py --lich thang --downloads C:\tmp\test --chi tiktok_don_hang_thang`

## Phần ĐÃ kiểm chạy đúng (từ Mac, 31/10)

- `xep_file_vao_drive.py`: nhận diện file Income tháng 9 thật → xếp đúng
  `Dashboard Vận Hành - Data/Tháng 9-2026/Shopee/`; tên thư mục khớp Drive.
- Tính kỳ (tháng trước / tuần ISO trước), chốt chặn ngày-20, marker idempotent.
- `up_so_van_hanh.py` lái web theo đúng id phần tử thật: `#up-multi-input`
  (nạp file), `#btn-compute` (Tính), `#btn-save-history` (Lưu); nhãn kỳ nhận qua
  dialog `prompt()`.

---

## Cập nhật 22/11/2026 — Shopee + Income tay (chốt với chủ shop)

- **Shopee đã tự tải được** (chạy thật tháng 10/2026): đơn hàng (`sp_don_hang`, `Order.all.<từ>_<đến>.xlsx`)
  và trả hàng (`sp_tra_hang`, `Order.return_refund.<từ>_<đến+1>.xls` — Shopee cộng thêm 1 ngày cuối tên).
  Cả hai dùng chung 1 danh sách "Lịch sử Xuất Báo cáo" (mở từ trang Đơn hàng), khoảng tối đa 31 ngày,
  bộ chọn ngày `eds-daterange-picker` (nhãn tháng lúc tiếng Việt, lúc tiếng Anh).
- **Income Shopee = chủ shop TỰ TẢI** (registry `thu_cong: true`). Lý do: mục Tài Chính đòi nhập MẬT KHẨU,
  mở khoá chỉ giữ được một lúc (hết trong < 1 ngày), mà script không bao giờ được nhập mật khẩu. Đã thử mục
  "Báo Cáo Của Tôi" (chỉ liệt kê Order.*, không có Income) → không có đường nào không cần mật khẩu, trừ API
  Shopee Open Platform (chưa làm; cần chủ shop đăng ký app + cấp quyền). Code `sp_income` còn trong
  `tai_file_san.py` nhưng KHÔNG được gọi.
  Chủ shop bỏ file `Income*.xlsx` vào `Drive/Dashboard Vận Hành - Data/Tháng M-YYYY/Shopee/`;
  `chay_tai_file.py` lấy file đó vào bộ file. Chưa có → vẫn xếp 5 file kia vào Drive, báo Telegram, hôm sau thử lại.
  **Ngày 15 phải tải lại Income và ghi đè** file đã bỏ hồi ngày 1, nếu không lần 2 dùng số cũ.
- **Sửa lỗi nặng 22/11:** TikTok trả danh sách lịch sử nhiều file; bản cũ lọc `tr, div` + `.last` có thể
  bấm "Tải xuống" của file CŨ (đã tải nhầm file 18/11). Nay `tt_bam_tai_hang` chọn đúng HÀNG theo tên file.
- Chống tải nhầm Shopee: lấy hàng khớp tên ở TRÊN CÙNG (mới nhất); hàng đang "Đang được xử lý" chưa có
  nút Tải về thì chờ. Danh sách Shopee giữ cả file đã tải nên đừng tin "chưa tải".

---

## Cập nhật 30/11/2026 — chỉ tải NGÀY 1 và NGÀY 15, và Income Shopee là file .ZIP

**Sự cố phát hiện 30/11:** sổ vẫn chưa có tháng 10/2026 (bản ghi mới nhất là T9), trong khi
Drive `Tháng 10-2026/TikTok Shop/` có **7 bộ file TikTok trùng nhau** (22→28/11, mỗi sáng 1 bộ).

Nguyên nhân kép:
1. **Income Shopee chủ shop tải về là file `.zip`** (`Income.đã phát hành.vn.YYYYMMDD_YYYYMMDD.zip`),
   không phải `.xlsx` như code đoán → `glob('Income*.xls*')` không thấy → chuỗi dừng ở bước
   thiếu file, không bao giờ lên sổ.
2. Dừng như vậy **không đánh dấu "đã tải"** → hôm sau task lại mở sàn tải lại từ đầu. Chạy 7 ngày
   = 7 bộ file trùng trên Drive (và `check_month_files` coi 2 file cùng vai trò là lỗi TRÙNG).

**Chủ shop chốt:** chỉ tải **ngày 1 và ngày 15**, không tải lại hằng ngày. Đã sửa
`tools/chay_tai_file.py`:
- Tách 2 marker: `thang-YYYY-MM-l{n}-tai.done` (đã tải + xếp Drive) và `thang-YYYY-MM-l{n}.done`
  (đã lên sổ). Tải xong là đánh dấu ngay, **kể cả khi còn thiếu Income Shopee**.
- Lượt chạy sau của cùng kỳ/lần: **không mở sàn nữa**, chỉ `gom_bo_file_tu_drive()` — lấy lại bộ
  file đã xếp trên Drive, mỗi vai trò giữ **file mới nhất** (Drive còn file các lượt cũ) — rồi thử
  đẩy lên sổ. Nhờ vậy chủ shop bỏ Income vào Drive ngày nào cũng được, hôm sau máy tự lên sổ.
- `lay_income_shopee()` nhận **cả `.zip`**: giải nén, lấy đúng file bên trong được
  `classify()` nhận là role `income` (sheet `Doanh thu` + `Service Fee Details`), các file khác
  trong zip bỏ qua. Không dò theo TÊN file nữa — file tài chính TikTok cũng tên `income_*.xlsx`
  nên dò tên là nhận nhầm sàn.

### Chạy bù kỳ cũ + lên SỐ TẠM khi thiếu Income (chủ shop chốt 30/11/2026)

**1. Chạy bù kỳ cũ** — `chay_bu_ky_cu()` trong `chay_tai_file.py`, chạy TRƯỚC phần việc của kỳ
mới, mỗi lượt quét **3 kỳ gần nhất**. Trước đây sang ngày 1 là `ky_thang_truoc()` nhảy sang kỳ
mới, kỳ cũ còn dở bị bỏ rơi (đã dính thật T10/2026).
3 lớp an toàn:
- **Không mở sàn** — `tai_file_san.py` chỉ xuất được "tháng trước theo hôm nay", xuất cho kỳ cũ
  là ra sai khoảng ngày. Bù chỉ dùng file ĐÃ xếp trên Drive (`gom_bo_file_tu_drive`).
- **Chỉ làm kỳ nào sổ CÒN TRỐNG** (`so_da_co_ky()` hỏi Supabase theo nhãn kỳ). Kỳ đã có số —
  có thể do chủ shop tự chốt tay — thì **không bao giờ tự ghi đè**. Không hỏi được server cũng
  coi như "đã có" → không đụng.
- Thiếu file bắt buộc (trừ Income) thì **bỏ qua im lặng**, không nhắc Telegram mỗi ngày.

**2. Thiếu Income Shopee vẫn lên SỐ TẠM** — thay cho cách cũ "đứng im chờ". Cơ chế:
- `check_month_files.py`: cờ `SVH_CHO_PHEP_THIEU_INCOME=1` biến "thiếu file bắt buộc Income"
  thành ghi chú, không chặn.
- `up_so_van_hanh.py`: cùng cờ đó hạ `CHƯA KHỚP` xuống cảnh báo mềm (thiếu Income thì không có
  thực nhận Shopee để đối chiếu nên sổ luôn báo CHƯA KHỚP). `THIẾU CỘT` vẫn chặn.
- **ĐÁNH ĐỔI phải nhớ:** thiếu Income = thiếu phí sàn + thực nhận Shopee → **lãi CAO GIẢ TẠO**.
  Telegram nói rõ câu đó mỗi lần lưu số tạm.
- Lưu số tạm thì đánh dấu `…-l{n}-sotam.done`, **KHÔNG** đánh dấu hoàn tất → lượt sau có Income
  là tự tính lại ghi đè. Đã có `sotam` mà Income vẫn chưa về thì im lặng chờ, không nhắc lại.
- **Sửa 14/12/2026 — số tạm trước đó CHƯA BAO GIỜ chạy được.** Hai tầng trên chỉ nới ở phía
  script; còn chính trang sổ thì vẫn khoá nút Tính khi thiếu file bắt buộc (`init.js`
  `updateValidityAndButton`), và `calc.js` `computeAll` gặp lỗi khi `files.income` không có
  (`readWorkbook(undefined)`). Lượt T11/2026 ngày 12/12 vì thế hỏng: TimeoutError chờ `#btn-compute`.
  Đã sửa:
  - `up_so_van_hanh.py` (khi `SVH_CHO_PHEP_THIEU_INCOME=1`) chạy `page.add_init_script` đặt
    `window.SVH_CHO_PHEP_THIEU_INCOME = true` trước khi mở sổ.
  - `init.js` chỉ bỏ qua đúng việc thiếu **Income Shopee** khi có cờ đó. Người bấm tay trên sổ
    vẫn bị chặn như cũ (đã thử: không cờ → "Còn thiếu file bắt buộc: Shopee — Tài chính").
  - `calc.js`: không có Income thì các sheet income coi như rỗng (`rowsAsDicts` chịu được
    `undefined`). Sổ hiện "Shopee: Chưa có — cần file tài chính".
  - Thử với bộ T11 thật trên sổ chạy ở máy: Tính xong, không có chữ `THIẾU CỘT` hay `CHƯA KHỚP`
    nên Lưu không bị chặn.
  - **Lỗi thứ 2 lộ ra khi chạy thật (cũng 14/12):** `up_so_van_hanh.py` chờ ô `#history-note`
    có chữ "Đã lưu", nhưng ô này **sẵn có** câu "Đã lưu 13 tháng trên server." ngay từ lúc mở
    sổ → script thoát ngay, đóng trình duyệt giữa lúc đang tải file gốc lên → bản ghi không bao
    giờ được ghi. Đây mới là gốc của lỗi T10 ngày 11/12 (lúc đó tưởng do chờ 60s chưa đủ).
    Giờ chờ đúng câu xác nhận của init.js: `Đã lưu "<nhãn kỳ>" lên server`. Chạy lại T11: đã lưu
    thật (doanh thu 955,2tr, có kênh TikTok + traffic), marker `thang-2026-11-l1-sotam.done`,
    rc=3 là mã "đã lưu số tạm, chờ Income".

## Cập nhật 1/12/2026 — kiểm phiên mỗi sáng + đăng nhập 1 cửa sổ + tự chạy bù

**Sự cố:** sáng 1/12 profile Chrome riêng hết phiên cả TikTok lẫn Shopee → tải file T11
hỏng, bộ file "không hợp lệ" (thực ra 0 file), KOC 09:00 báo nhầm "TikTok đổi API". Chủ
shop mở Chrome thường thấy vẫn đăng nhập nên không tin tin báo; tin báo lại bảo "chạy lệnh
py ... --login" trong khi chủ shop dùng chuột. Mất cả buổi sáng cho một việc 2 phút.

**Sửa (0 token khi chạy):**
1. **`tai_file_san.py --kiem-phien`** — mở Chrome riêng ẩn, vào 3 trang (TikTok Seller
   đơn hàng, Shopee đơn hàng, TikTok Affiliate), kiểm cả URL lẫn ô mật khẩu trên trang.
   Mất phiên → 1 tin Telegram nói rõ *Chrome RIÊNG của script, Chrome thường không liên
   quan* + đường dẫn file .bat. `--khong-telegram` để chỉ in (dùng trong .bat).
2. **`chay_tai_file.py`** gọi kiểm phiên **mỗi sáng 05:30** (ngày thường trước đây thoát
   ngay) và kiểm **trước khi tải** ngày 1/15 (mất phiên → dừng, không đánh dấu, mai thử lại).
3. **`dang-nhap-tai-file.bat`** mở 1 cửa sổ 3 tab (thêm tab Affiliate cho KOC), đóng cửa sổ
   xong tự `--kiem-phien`, đủ 3 thì tự `Start-ScheduledTask` "Tai file thang" → chờ xong →
   "Dong bo KOC". Chủ shop không phải gõ lệnh gì. `dang-nhap-koc.bat` chỉ còn gọi sang file này.
4. **`koc_auto_sync.py`**: `mat_dang_nhap()` kiểm thêm `input[type=password]`; khi "không bắt
   được request" thì kiểm đăng nhập lần cuối trước khi đổ cho "TikTok đổi API"; tin báo
   dùng cùng lời với tải file.

Chưa test được trên PC từ Mac (Playwright chỉ chạy thử với profile trống trên Mac). Lần
chạy thật đầu tiên là 05:30 ngày 2/12 — nếu Telegram không có tin gì là kiểm phiên OK.

## Cập nhật 4/12/2026 — vá lỗi chạy bù + log lên Drive

Chủ shop hỏi "sao chưa thấy xong tháng 10": sổ vẫn chỉ có tới T9 (bản ghi mới nhất
cập nhật 30/10), **cả T10 và T11 đều chưa lên**.

- **LỖI THẬT đã vá:** `chay_bu_ky_cu()` bị đặt SAU nhánh `lan is None` trong `main()`,
  nên hôm nào kỳ mới đã xong việc là script thoát luôn (chỉ kiểm phiên) → kỳ cũ còn dở
  **không bao giờ được bù**, đúng cái mà chạy bù sinh ra để chống. Nay bù chạy trước,
  và bù không cần trình duyệt nên mất phiên Chrome vẫn bù được.
- **Không im lặng nữa:** kỳ nào sổ còn trống mà Drive thiếu file thì Telegram báo
  **đúng 1 lần/kỳ** (marker `…-l2-bu-thieu.done`), ghi rõ gom được mấy file / thiếu gì.
  Trước đây bỏ qua im lặng hoàn toàn → đứng im nhiều ngày không ai biết vì sao.
- **Log lên Drive:** `run-tai-file.ps1` chép 400 dòng cuối `logs/tai-file.log` vào
  `Dashboard Vận Hành - Data/_nhat-ky/tai-file-moi-nhat.log`. `logs/` bị gitignore nên
  từ Mac trước đây không soi được log PC, mất mấy ngày đoán mò. Giờ đọc được qua Drive.
- **`scripts/chay-tai-file-ngay.bat`** — bấm đúp là chạy ngay 1 lượt (khỏi chờ 05:30)
  rồi in 40 dòng log cuối.

**Nguyên nhân T11 vẫn đang treo:** profile Chrome riêng mất phiên (mục 1/12 ở trên) —
phải bấm `scripts/dang-nhap-tai-file.bat` đăng nhập lại mới tải được file T11 từ sàn.
T10 thì không cần: file đã đủ trên Drive (có cả Income chủ shop tải tay 30/11), chỉ
chờ lượt chạy có bản vá này.

## ⚠ Cập nhật 11/12/2026 — TÌM RA lý do sổ chưa bao giờ tự lưu được (2 lỗi)

Nhờ log đã chép lên Drive (`_nhat-ky/tai-file-moi-nhat.log`) mới đọc được từ Mac. Hoá ra
`up_so_van_hanh.py` **chưa thành công lần nào** từ khi dựng — sổ vẫn dừng ở T9 (lưu tay 30/10).

**Lỗi 1 — bấm "Tính toán" ở tab chưa mở (lỗi chặn mọi thứ):** khung tải file nằm ở **tab 2
"Tải file & lịch sử"**, sổ mặc định mở tab Dashboard. Phần tử vẫn `attached` nên
`set_input_files('#up-multi-input')` chạy được, nhưng `#btn-compute` **không nhìn thấy** →
`page.click` chờ 30s rồi `TimeoutError: element is not visible`, mỗi sáng y hệt.
Đã kiểm thật bằng trình duyệt: trước khi bấm tab → `nhinThay: false`; sau khi bấm
`.tab-btn[data-tab="library"]` → `nhinThay: true`.
**Sửa:** bấm sang tab 2 trước khi nạp file, và chờ `state='visible'` cho cả `#btn-compute`
lẫn `#btn-save-history` (`.history-bar` để `display:none` tới khi tính xong).
**Bài học:** `wait_for_selector(state='attached')` KHÔNG đủ cho phần tử nằm trong tab/khối ẩn.

**Lỗi 2 — marker "đã tải" sai làm T11 kẹt vĩnh viễn:** 1/12 sàn không trả file nào (Chrome
mất phiên) nhưng vẫn `danh_dau_hoan_tat(...,'tai')` → từ đó mỗi sáng chỉ "gom bộ file từ
Drive" trên thư mục rỗng rồi báo lỗi, **không bao giờ tải lại**. Kẹt từ 1/12 tới 11/12.
**Sửa:** (a) chỉ đánh dấu đã tải khi Drive THẬT SỰ có file của kỳ đó; (b) nếu marker nói đã
tải mà Drive rỗng thì **xoá marker** để lượt sau tải lại.

Chrome riêng vẫn phải đăng nhập lại (`scripts/dang-nhap-tai-file.bat`) mới tải được T11.
T10 thì không cần: 6/6 file đã đủ trên Drive, chỉ chờ lượt chạy có bản vá này.

**Bổ sung cùng ngày (phiên PC, 11/12/2026):** thêm gốc rễ cho Lỗi 2 — trong
`tai_file_san.py`, khi một file báo "MẤT ĐĂNG NHẬP" thì code gửi Telegram nhưng **không ghi
vào danh sách lỗi** → script vẫn trả rc=0 dù tải 0 file → `chay_tai_file` tưởng tải xong.
Nay ghi vào `loi` để rc≠0. Kiểm thật 11/12: profile `koc-chrome-profile` **còn phiên TikTok**
(tải được Shop Performance + đơn hàng T11). File đơn hàng T11 + Shop Performance T10, T11 đã
được đặt sẵn vào thư mục Drive của từng tháng; marker T11 sai đã đổi tên thành `.bak-kep-11-12`.

## Thêm file Shop Performance (kênh bán + traffic TikTok) — 11/12/2026
Registry `tiktok_shop_performance_thang` (tuỳ chọn, role `tiktokShopPerformance`), hàm
`tt_shop_performance`. Đã chạy thật trên PC: tải đúng kỳ T10 (lùi lịch 2 tháng) và T11, số
khớp dashboard. Chi tiết: [reference_tiktok_channel_breakdown.md](reference_tiktok_channel_breakdown.md).
Thiếu file này thì sổ vẫn có số đơn theo kênh (từ file đơn hàng), chỉ thiếu GMV kiểu
dashboard + traffic.

**Lỗi 3 (tìm ra 11/12/2026 khi chạy thật sau 2 bản vá trên):** bấm Lưu xong `up_so_van_hanh.py`
chỉ chờ 60s rồi đóng trình duyệt, trong khi Lưu phải tải ~7 file gốc lên Storage trước →
bị cắt giữa chừng, bản ghi không được ghi ("không xác nhận được bản ghi"). Chạy tay cùng bộ file
T10 thì lưu được → nay chờ tới 10 phút. T10/2026 đã lên sổ 11/12 (kèm số kênh TikTok).
T11 vẫn chờ: Chrome riêng **mất phiên Shopee** (TikTok còn) → chủ shop bấm
`scripts/dang-nhap-tai-file.bat` đăng nhập Shopee.

## ⚠ Cập nhật 12/12/2026 — "mất phiên" giả: profile Chrome bị chiếm (exitCode 21)

Bổ sung cho mục 11/12 ở trên (phiên Mac). Ngoài việc **mất phiên Shopee thật** mà phiên PC
đã xác minh, log còn cho thấy một bệnh KHÁC bị gộp nhầm thành "mất phiên".

Log (11/12 16:36 và 12/12 05:30) cho thấy `kiem_phien()` chết ngay khi mở Chrome:
`TargetClosedError: ... has been closed`, browser log `process did exit: exitCode=21`.
**21 = PROFILE_IN_USE** — thư mục `C:\Users\Admin\koc-chrome-profile` đang bị một cửa
sổ Chrome khác giữ khoá (cửa sổ do `dang-nhap-tai-file.bat` mở ra mà chưa đóng hẳn,
hoặc `chrome.exe` còn sót trong Task Manager).

Code cũ coi **mọi** lỗi của bước kiểm phiên là "mất đăng nhập" → Telegram bảo chủ shop
đi đăng nhập lại, đăng nhập xong vẫn hỏng y hệt. Mất mấy ngày đi sai hướng.

**Sửa:**
- `ChromeKhongMoDuoc` + `_mo_chrome_rieng()` / `_mo_chrome_rieng_tai()`: thử lại 1 lần
  sau 15s (Chrome tắt dở sẽ nhả khoá), vẫn hỏng thì ném lỗi RIÊNG.
- Telegram đổi lời: "KHÔNG MỞ ĐƯỢC Chrome riêng (profile đang bị chiếm) — không phải
  mất đăng nhập; đóng hết cửa sổ Chrome của script rồi bấm `chay-tai-file-ngay.bat`".
- Mã thoát 2 (khác 1 = mất đăng nhập thật) để `chay_tai_file.py` in đúng bệnh.

**Quy tắc cho người dùng:** sau khi đăng nhập bằng `dang-nhap-tai-file.bat` phải ĐÓNG
HẲN cửa sổ Chrome đó, nếu không mọi lượt chạy sau đều hỏng.

## 15/12/2026 — thêm 4 file quảng cáo (ads)

- 3 file TikTok GMV Max tự tải được: `kieu: tt_ads_gmvmax` trong
  `tools/tai_file_san.py` (chọn kỳ bằng 2 ô ngày → Product/LIVE GMV Max → tab
  Chiến dịch hoặc Mẫu quảng cáo → Xuất → Tổng hợp → chờ "Lịch sử xuất" → bấm icon
  tải đúng hàng). File sinh chậm (Creative data vài nghìn dòng), đã để chờ 300 giây.
- File quảng cáo Shopee là **CSV** — trước đây cả 3 script Python đều lọc bỏ
  `.csv` nên robot không bao giờ đẩy được file này lên sổ. Đã cho `.csv` đi qua
  `check_month_files.py`, `xep_file_vao_drive.py`, `up_so_van_hanh.py`.
  File này vẫn `thu_cong: true` (chủ shop tự tải, robot lấy từ Drive).
- Cả 4 đều tuỳ chọn: thiếu thì sổ vẫn lên số, chỉ mất phần tách video/LIVE/KOC.
  Chi tiết cột + bẫy: [reference_ads_cost.md](reference_ads_cost.md).

## Cập nhật 17/12/2026 — file tài chính TikTok hỏng 2 sáng liền + không ghi đè mất số

- **`tt_tai_chinh` lỗi `element is not enabled` (15 + 16/12):** hàng file mới hiện ngay lúc còn "Đang
  xuất", nút "Tải xuống" mờ, robot bấm luôn → TimeoutError → dừng cả chuỗi. `tt_bam_tai_hang` giờ
  thấy nút mờ thì chờ vòng sau.
- **3 file quảng cáo GMV Max chuyển sang tải tay** vì `ads.tiktok.com` trả 403 cho robot — xem
  [reference_ads_cost.md](reference_ads_cost.md).
- **Trước khi lên sổ luôn bù file tuỳ chọn còn thiếu** (`bo_sung_file_tuy_chon`): Drive trước, kho
  của sổ sau. Lý do: lên sổ ghi đè cả kỳ, thiếu file nào là mất phần đó.
