# Sự cố Supabase PGRST002 — "Chưa kết nối được dữ liệu" trên Sổ Kho / Sổ Vận Hành

**Chốt 04/11/2026** sau sự cố thật sáng 04/11: app Sổ Kho Pyjama báo
"Chưa kết nối được dữ liệu, thử lại sau" suốt nhiều giờ, mọi bảng đều hỏng.

## Triệu chứng

- App Sổ Kho / Sổ Vận Hành báo lỗi đỏ không tải được dữ liệu.
- Gọi REST API trả **HTTP 503** với body:
  `{"code":"PGRST002","message":"Could not query the database for the schema cache. Retrying."}`
- **Mọi bảng đều hỏng cùng lúc** (warehouse_return_checks, monthly_reports,
  cskh_reviews, koc_scores...) — không phải riêng 1 bảng.
- Lúc treo thì request không trả lời tới 15–40 giây rồi mới 503.

## Nguyên nhân gốc (đã xác nhận bằng cách sửa thử)

Role `authenticator` (role PostgREST dùng để kết nối) có
`statement_timeout = 8s` — mặc định của Supabase.

PostgREST trước khi phục vụ BẤT KỲ request nào phải nạp **schema cache**:
một câu truy vấn lớn vào `pg_catalog` để lấy danh sách bảng, cột, hàm, policy.
Khi câu đó chạy quá 8 giây thì bị cắt → PostgREST không có schema cache →
trả PGRST002 cho mọi request → nó thử lại, lại bị cắt, lặp vô hạn.

**Bằng chứng:** nới timeout lên 30s thì hết lỗi hoàn toàn trong ~4 phút,
KHÔNG cần restart project.

Vì sao câu nạp schema chậm dần: mỗi lần thêm bảng/index/RLS policy thì câu
catalog nặng thêm. Từ 20/10 đến 30/10 đã thêm nhiều bảng (hoàn về chưa nhận,
CSKH, KOC 3 bảng + 7 index). Gói **Free tier compute yếu** nên đến lúc nào đó
vượt ngưỡng 8 giây. Đây là lỗi tích luỹ, không phải "tự nhiên bị".

## Cách xử lý (lần sau gặp lại)

**Bước 1 — chẩn đoán nhanh, chạy trên PC:**
```bash
curl -s -m 30 "https://dyvublxyrldmmnsrfvpz.supabase.co/rest/v1/warehouse_return_checks?select=id&limit=1" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <ANON_KEY>"
```
Thấy `PGRST002` → đúng sự cố này.

**Bước 2 — sửa, chạy trong Supabase SQL Editor:**
```sql
alter role authenticator set statement_timeout = '30s';
```
Đợi 3–5 phút cho PostgREST xoay vòng kết nối (nó giữ pool cũ nên không khỏi
ngay — test lại sau 1 phút vẫn lỗi là BÌNH THƯỜNG, đừng vội restart).

**Bước 3 — nếu sau 5 phút vẫn lỗi:** Settings → General → Restart project.
Không mất dữ liệu, mất 2–3 phút.

## Những thứ KHÔNG phải nguyên nhân (đã loại trừ 04/11/2026)

Đừng mất thời gian kiểm lại mấy thứ này:

- **Không phải mạng nhà / mạng PC.** Lỗi xảy ra ở cả PC trực lẫn máy khác.
- **Không phải do tắt/khởi động lại PC.** PC chỉ là máy khách gọi HTTP, không
  giữ kết nối hay khoá nào trong database. (Sáng 04/11 có restart PC lúc 10:42
  nhưng lỗi đã bắt đầu trước đó.)
- **Không phải quá tải.** Observability lúc sự cố: CPU 2%, connections 7/60,
  disk usage 14%, disk IO balance 99%, memory 58% — tất cả đều rảnh.
  **Nâng gói compute không giải quyết được lỗi này.**
- **Không phải kẹt khoá (lock).** `pg_stat_activity` trả 0 dòng, không có phiên
  nào `idle in transaction` hay chờ khoá.
- **Không phải database chết.** SQL Editor vẫn chạy bình thường, `/auth/v1/health`
  và `/storage/v1` vẫn trả 200. Chỉ lớp PostgREST hỏng.
- **Không phải script nào của shop gây ra.** Không script nào chạy DDL lúc
  vận hành (đã rà `tools/*.py`, `scripts/*.py`, `*.js`).

## Phòng ngừa lâu dài (chưa làm — cần chủ shop duyệt)

1. **Giữ `statement_timeout = 30s`** cho authenticator. Đã set 04/11/2026.
   Lưu ý: giới hạn của người dùng cuối vẫn do role `anon` (3s) và
   `authenticated` (8s) quyết định, nên nới cái này không làm app chậm đi.
2. **App Sổ Kho cần tự thử lại + lưu tạm lượt quét offline** để nhân viên vẫn
   quét được khi server trục trặc, gửi bù khi có lại mạng. Hiện tại server lỗi
   là kho dừng hẳn.
3. **Cảnh báo sớm qua Telegram** khi API trả 503, gộp vào task đồng bộ 15 phút
   (0 token), để biết trước khi nhân viên kêu.
4. **Cân nhắc lên gói Pro.** Free tier compute yếu (chính là lý do câu nạp
   schema chậm), không SLA, và tự pause khi nhàn rỗi 7 ngày.

---

# Lần 2 — 10–11/11/2026: KHÁC triệu chứng, cùng một gốc

**Chốt 11/11/2026.** Sổ Kho lại chết từ tối 10/11 đến sáng 11/11.

## Triệu chứng lần 2 (khác lần 1, đừng nhầm)

| | Lần 1 (04/11) | Lần 2 (10–11/11) |
|---|---|---|
| Phản hồi | 503 ngay 1–2 giây | **Treo 60 giây không trả lời** |
| Mã lỗi | PGRST002 liên tục | Lúc có lúc không |
| Hỏi bảng KHÔNG tồn tại | Cũng hỏng | **09:04 trả PGRST205 trong 0,2s (còn nhớ danh mục) → 09:10 mất sạch, 503** |

Mẹo chẩn đoán quan trọng: **hỏi một bảng không tồn tại**. PostgREST trả
PGRST205 từ bộ nhớ, không chạm database. Nếu câu này NHANH mà bảng thật lại
treo → PostgREST còn sống, vấn đề ở tầng kết nối/tài nguyên. Nếu câu này cũng
hỏng → đã mất schema cache.

```bash
curl -s -m 25 "https://dyvublxyrldmmnsrfvpz.supabase.co/rest/v1/bang_ao_khong_co?select=id" \
  -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <ANON_KEY>"
```

## Đã loại trừ thêm ở lần 2

- **KHÔNG phải cạn kết nối.** `select state, count(*) from pg_stat_activity
  where datname='postgres' group by state` → active 1, idle 6 (giới hạn 60).
- **KHÔNG phải database chết.** SQL Editor chạy mượt suốt lúc API sập.
- **KHÔNG phải PC.** Không tiến trình python/node nào chạy; Chrome chỉ đang
  retry. (2 task tự động 17h30 ngày 10/11 và 8h ngày 11/11 đều LastTaskResult=1
  vì sự cố này.)
- **KHÔNG phải schema quá nặng** — xem dưới, đây là phát hiện quan trọng nhất.

## ⚠️ Phát hiện quyết định: schema RẤT NHỎ

Đo ngày 11/11/2026 (script `scripts/do-schema.sql`):

| so_bang | so_index | so_cot | so_ham | so_policy | tong_object_toan_db |
|---|---|---|---|---|---|
| 14 | 46 | 283 | 2 | 24 | 782 |

Đây là schema **tí hon**. Đọc danh mục cỡ này đáng lẽ mất **dưới 1 giây** trên
bất kỳ máy chủ bình thường nào.

**Vì vậy giả thuyết cũ "thêm nhiều bảng KOC/CSKH làm danh mục nặng dần" là SAI.
Đừng đi dọn bảng/index — không có gì để dọn, và dọn cũng không giải quyết.**

## Kết luận nguyên nhân gốc (11/11/2026)

Schema nhỏ xíu mà việc đọc danh mục vẫn quá 8 giây → không phải do khối lượng
công việc, mà do **máy chủ bị bóp tài nguyên tại thời điểm đó**.

Gói **Free tier của Supabase chạy trên máy nhỏ dùng chung, có hạn mức CPU tích
luỹ (burst credit)**. Khi hết hạn mức, máy bị bóp xuống rất thấp: mọi truy vấn
chậm gấp hàng chục lần, trong khi biểu đồ vẫn hiện "CPU 2%" (vì nó KHÔNG ĐƯỢC
PHÉP dùng nhiều hơn, chứ không phải nó rảnh). Điều này khớp với toàn bộ dữ liệu
đã quan sát:

- schema nhỏ nhưng vẫn quá 8 giây
- CPU hiển thị thấp, kết nối ít, database rảnh — mà vẫn chậm
- tự khỏi sau một lúc (hạn mức hồi lại)
- lặp lại sau vài ngày (hạn mức lại cạn)

**Mức độ chắc chắn:** cao nhưng chưa có log xác nhận. Nếu muốn chắc 100%, xem
**Logs → Postgres Logs** quanh giờ sự cố, tìm `out of memory`, `terminating`,
`shutting down`.

## Hướng xử lý chốt lại

1. **Nâng lên gói Pro (~25 USD/tháng).** Đây là cách sửa gốc duy nhất ở phía
   mình: máy chủ riêng, không bị bóp hạn mức, đủ RAM, có hỗ trợ khi sự cố.
   Gói Free còn tự tạm dừng nếu 7 ngày không ai dùng.
2. **Giữ `statement_timeout = 30s`** cho authenticator (đã set 04/11).
3. **KHÔNG dọn bảng/index** — schema đã nhỏ, không phải nguyên nhân.
4. **Làm quét offline cho Sổ Kho** — chủ shop muốn xử lý gốc trước, nhưng chừng
   nào chưa có thì mỗi lần server trục trặc là kho dừng hẳn. 2 lần trong 7 ngày.

---

# Vượt hạn mức gói miễn phí (đo 23/12/2026, KHÁC 2 sự cố trên)

Kỳ 04/12–04/01: Egress 5,12/5 GB, Log Ingestion 1,014/1 GB. Hết gói thì reset dự án không giúp gì. Trang Usage ghi phần Log chưa tính
tiền tới khi hết thời gian ân hạn, đầu 2027.

- Theo ngày: egress 04–15/12 khoảng 155 MB/ngày, 22/12 là 734 MB; log từ khoảng 20 MB lên 242 MB/ngày.
- Nhật ký 24 giờ (Logs → Explorer, bảng `logs`, `source = 'edge_logs'`): khoảng 93% lượt hỏi (135.232) từ web Sổ Kho thật, job PC khoảng 3.300.
- **Nặng nhất là thẻ "Hàng về kho"** (`loadReturnAlerts`): 10.478 lượt x khoảng 45 KB, cỡ 2/3 egress. Mỗi tab tải 1 lần/phút, nên suy ra 4–14 tab
  mở cùng lúc, cả đêm vẫn khoảng 5 tab. Tab đang ẩn vẫn tải.
- Dòng cảnh báo đơn treo 7 ngày: khoảng 24.000 lượt, cỡ 100 MB. Đã bỏ 23/12/2026.
- Job 5 phút (`sync_returns_feed.py --nhanh`) đọc 161 KB không nén mỗi lượt, khoảng 38 MB/ngày.
- Đã sửa 23/12/2026, xem mục "Giảm tải" ngay dưới.
- Tab đang mở vẫn chạy code cũ cho tới khi tải lại trang.

## Giảm tải: ĐÃ LÀM 23/12/2026 (chủ shop duyệt 12 mục, bản Sổ Kho "s")

**Luật cho mọi phiên sau: KHÔNG thêm `setInterval` tải bảng Supabase vào Sổ Kho.** Thẻ mới cần tự cập nhật thì móc vào nhịp chung.

- **Nhịp chung** (`index.html`, khối "NHỊP CHUNG"): tab đang hiện cứ 15 giây gọi `rpc/kho_nhip` (162 byte), trả "dấu vân tay" từng bảng
  (số dòng + id lớn nhất). Bảng nào đổi mới tải thẻ dùng bảng đó. Thẻ phụ (việc cần làm, đơn trễ, đơn trên sàn, hàng về kho) tải tối đa
  30 giây/lần. 10 phút tải lại hết 1 lần cho chắc. Máy vừa tự ghi thì bỏ qua 1 nhịp (đã tự tải lại rồi). Tab bị che: ngừng hẳn, mở lại tải ngay.
- **Dấu vân tay không thấy được việc SỬA dòng cũ** (số dòng và id không đổi), ví dụ sửa lý do chưa đóng trên máy khác: máy kia thấy sau tối đa 10 phút.
- **Hàng về kho**: `rpc/kho_hang_ve` so sẵn trên Supabase, khoảng 3 KB thay vì 58 KB. Đã so với cách cũ trên dữ liệu thật: 72 kiện chưa quét và
  146 kiện đang về, khớp từng kiện. Hàm lỗi thì web tự lùi về cách cũ (`hvkDocCu`).
- **Đơn trên sàn**: số trên sàn chưa đổi (`quet_luc`) thì dùng lại danh sách đã tải, chỉ tra lại mã đã tích.
- **Vật tư**: Tổng quan dùng lại bản tải trong 30 phút (mỗi lần tải là khoảng 3.000 dòng giờ tích đi).
- **Tự nhận bản mới**: 10 phút hỏi GitHub Pages `HEAD index.html` (không tốn Supabase), ETag đổi thì tự tải lại khi yên 90 giây hoặc vừa quay lại
  tab, và không có ô nào đang gõ dở. Mỗi tab tự tải lại tối đa 1 lần / 30 phút. Nhờ vậy đưa bản mới lên không cần nhắc bạn kho tải lại.
- **Job PC**: `sync_cutoff_daily.sb` và `sync_returns_feed.http` đọc dạng nén; lượt 5 phút `--nhanh` chỉ hỏi đúng phiếu Sapo vừa đổi.
- SQL: `sokho-luong-moi/11-giam-tai.sql` (2 hàm chỉ đọc), đã chạy trên Supabase 23/12/2026. Hàm `kho_nhip` lỗi thì web lùi về tải lại hết 60 giây/lần.
- Đo trên bản thử: lúc yên chỉ còn `kho_nhip` (4 câu/phút); máy khác tích 1 đơn thì tab này hỏi thêm 9 câu nhỏ; mở trang 19 câu (trước 24).
- Chưa đo lại trên web thật sau 1 ngày chạy. Xem trang Usage và Logs → Explorer để biết số thật.

## Giảm tải lượt 2: theo giờ dùng thật (chủ shop chốt 23/12/2026, bản Sổ Kho "t")

Chủ shop nói rõ cách dùng, các phiên sau cứ theo đây mà giữ nhịp thưa, đừng tăng lại:

- **Sổ Kho chỉ dùng 8h sáng đến 2h đêm.** 2h–8h sáng web không tự hỏi Supabase gì (kể cả tab Nhập hàng). Mở trang giờ đó vẫn tải 1 lần.
- **Thẻ Hàng về kho** chỉ để kho xem hôm nay kiện hoàn nào về để ra kiểm; kho làm tối đa tới 18h. Tự cập nhật **2 tiếng/lần, chỉ trong 8h–18h**.
  Máy tự quét hoàn hoặc bấm "Đã xử lý" thì vẫn cập nhật ngay. Kho tích trước 1 đơn chưa có trong danh sách cũng không sao, hôm sau hệ thống tự trừ bù.
  Job PC: lượt `sync_returns_feed.py --nhanh` trong `scripts/run-don-tren-san.ps1` chỉ chạy 8h–18h, 30 phút/lần (trước 5 phút/lần); task đồng bộ đầy đủ mỗi giờ giữ nguyên.
- **Tab 3 Tổng quan, 5 Thống kê lỗi, 6 Lương, 7 Vật tư** ít dùng, không quan trọng: chỉ tải khi bấm vào tab, không tự tải lại. **Vật tư (chốt lại cùng ngày, bản "u"):** chủ shop nói không cần thiết lắm, 1–2 ngày cập nhật 1 lần cũng được → mỗi máy nhớ kết quả 24 tiếng (`localStorage kho_vattu_nho`); mở trang, Tổng quan, bấm tab 7 đều dùng bản nhớ. Chỉ tải mới khi quá 24 tiếng, có người nhập tồn / xoá dòng, hoặc bấm "Tính lại ngay" ở tab 7. Vật tư KHÔNG lấy đơn từ Sapo: nó đếm đơn tích đi ở Sổ Kho rồi nhân tỷ lệ đơn 1/2/3/4 SP do chủ shop tự nhập.
- **Nhập hàng, tổng chưa thanh toán từ Sapo**: không cần thường xuyên, chỉ dùng lúc có phiếu kiểm và nhập kho lên Sapo rồi gửi tin nhà cung cấp. Đo 23/12: job 15 phút/lần chỉ 1 câu ghi, `nh_doc` khoảng 0,5 KB, **không đáng kể nên giữ nguyên**. Nếu sau này phải cắt thì cắt được.

## Vật tư trừ theo đơn Sapo đếm thật (chủ shop chốt 23/12/2026, bản Sổ Kho "v")

Thay cách cũ "đếm lượt tích đi ở Sổ Kho × tỷ lệ đơn 1/2/3/4 SP tự nhập". Lý do: chủ shop muốn số sát thật và không phải tự ước tỷ lệ.

- Job PC `tools/sync_vat_tu_don.py --ghi-so`, task `Claude - Vat tu dem don`, **2 ngày/lần lúc 07:30** (cài bằng `scripts/setup-vat-tu-don-task.ps1`, log `logs/vat-tu-don.log`).
- Đếm đơn TikTok + Shopee trên Sapo **đã xuất kho** (`fulfillment.issued_on`), ngày tính theo giờ VN của lúc xuất kho; số SP = tổng số lượng các dòng hàng. Đơn huỷ trước khi xuất kho không tính.
- Ghi vào `warehouse_supplies_log`: `viec=sapo`, `loai=d1..d4` (d4 = từ 4 SP), `at` = 00:00 giờ VN ngày đó, `so_luong` = số đơn. Chỉ ghi ngày đã qua hết; mỗi lượt ghi đè 8 ngày gần nhất.
- Web (`supSapo`, `supCalc`): trừ theo số đếm thật; từ sau ngày đếm cuối tới hiện tại thì ước theo trung bình 7 ngày đếm gần nhất. Không còn tải 3.000 dòng tích đi. Ô "Tỷ lệ đơn theo số SP" tự ẩn.
- Chưa có dòng `sapo` nào thì web tự lùi về cách cũ.
- So 6 ngày 17–22/12: Sapo 2.774 đơn, Sổ Kho tích đi 2.764 đơn; tồn ước tính 2 cách lệch dưới 0,3 kg.
- **Chỗ dễ sai:** job hỏng nhiều ngày thì số tồn chỉ còn là ước theo trung bình (dòng chú thích ở tab 7 ghi rõ "tới hết ngày nào"); đơn gộp nhiều đơn vào 1 túi và túi hỏng/dùng việc khác Sapo không biết; đơn gửi bù tạo ngoài sàn (SPX) không được đếm. Lệch thì kho điền lại "Tồn hiện tại".

## Rà ngoài Sổ Kho: Sổ Vận Hành + job PC cũng dùng chung Supabase (đo 24/12/2026)

Chủ shop hỏi "các dự án khác có ảnh hưởng không". Có: Sổ Vận Hành (`init.js`, `cskh.js`, `koc.js`,
`resend.js`) và mọi job PC đều gọi cùng project Supabase với Sổ Kho. Số đo (KB thô / KB nén):

- **Job `Claude - Doi soat chat hau mai` (30 phút/lần, cả đêm) là chỗ tốn nhất còn lại: ~1,1 MB/lượt
  không nén ≈ 1,6 GB/tháng** (gần 1/3 hạn mức 5 GB). `scripts/doi_soat_chat.py` đọc `select=*` 60 ngày
  của `cskh_chat_errors`/`cskh_returns`/`cskh_reviews` (hàm `known()`), rồi đọc lại 45 ngày lần nữa
  (`fill_codes()`), `sb()` không gửi `Accept-Encoding: gzip`. **ĐÃ SỬA 24/12/2026** (chủ shop chốt: "hạ xuống 30 ngày,
  tên khách + mã đơn + vận đơn vẫn cần, nội dung chat không cần"): cả 2 hàm chỉ nhìn 30 ngày, chỉ
  `select` tên khách, mã đơn và vài cờ nhỏ (không lấy nội dung chat), đọc nén. Đo sau sửa: 32,5 KB/lượt
  (trước ~1.125 KB) ≈ 47 MB/tháng; chạy thử `--dry-run` kết quả giống hệt bản cũ. Đánh đổi đã nói với
  chủ shop: khách có thẻ cũ hơn 30 ngày mà chat báo lỗi lại thì có thể bị tạo thêm thẻ. ĐỪNG đổi lại
  `select=*`.
- `Claude - Watchdog` (30 phút/lần): 16 KB/lượt. **Đã bật gzip 24/12/2026** (chủ shop duyệt).
- `Claude - KOC cap nhat ngay` (hỏi `koc_sync_requests` MỖI PHÚT = 43.000 câu/tháng, tính vào Log):
  **chủ shop chốt "bỏ hẳn" 24/12/2026** → task đã Disable (không xoá), nút "Cập nhật ngay" ở tab KOC
  đã ẩn (`hidden` trong `koc.js`). Số KOC vẫn tự kéo theo task `Claude - Dong bo KOC` lúc 09:00.
  KHÔNG chạy lại `scripts/setup-koc-sync-task.ps1` nếu chưa hỏi chủ shop (nó cài lại task mỗi phút).
- `Claude - Dong bo hoan ve` (1 giờ/lần): ~57 KB nén/lượt ≈ 40 MB/tháng. Chưa cho nghỉ đêm.
- Sổ Vận Hành tab Hậu mãi: mỗi lần mở tab tải lại ~145 KB nén. Tab KOC ~38 KB, lương ~26 KB/tháng tính.
- Trong Sổ Kho, từng thao tác rất nhẹ (tìm đơn 1–2 KB, tích đơn ~1 KB, mở trang ~40 KB). Cái tốn là
  SỐ TAB MỞ CẢ NGÀY: mỗi tab ~0,2–0,3 GB/tháng (câu nhịp 15 giây + tải lại khi máy khác tích đơn).
