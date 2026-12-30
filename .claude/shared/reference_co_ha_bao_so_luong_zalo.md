# Cô Hà báo số lượng hàng trên Zalo — ở ĐÂU và gộp thế nào

Chốt **22/12/2026**. Lý do có file này: chủ shop cần tổng số lượng cô Hà đã
giao để đối chiếu với đơn nhập "Đang giao dịch" trên Sapo, nhưng cô báo ở **2
nơi khác nhau**, ngày có ngày không, nên nhìn 1 bên là hụt số.

## 1. Hai kênh cô Hà báo số

| Kênh | Tên trên Zalo | Ghi chú |
|---|---|---|
| Chat riêng | **Cô Hằng Hà Tam Hiệp** | kênh chính, vẫn đang dùng |
| Nhóm | **Nhóm Thế Minh** (3 thành viên) | lập 05/12/2026 riêng để cô báo số lượng; **cô ngừng báo nhóm từ 19/12/2026** |

Ngày 05/12/2026 chủ shop nhắn trong nhóm: "Cô ơi giờ giao hàng báo cháu số
lượng vào đây cô nhé @Hằng Hà" — đó là lý do nhóm tồn tại.

## 2. Quy tắc gộp (chủ shop chốt 22/12/2026)

- Cùng một ngày **cả 2 bên đều báo** → chỉ lấy **1 lần** (thực tế kiểm 08→22/12:
  mọi ngày trùng đều khớp số y hệt, chưa từng lệch).
- Ngày **chỉ 1 bên báo** → lấy bên đó.
- Ngày **2 bên báo khác số** → KHÔNG tự chọn, phải hỏi chủ shop.

## 3. Mẫu câu cô hay dùng (để biết đường tìm)

- `Nay 4 bao 960` / `Nay 4 bao tổng 960` / `Nay 2 bao 480`
- `Nay 480 q lông` / `Nay 440q lông` / `Nay 140 qu long 170kẻ thô đỏ`
- `Qua 4 bao 960` ← **báo bù cho HÔM TRƯỚC**, không phải hôm gửi. Phải mở tin
  nhắn xem giờ gửi rồi lùi 1 ngày.
- `Cô cat dc 475` = **cắt vải**, KHÔNG phải hàng giao — đừng cộng vào.

**1 bao ≈ 240 cái** (4 bao = 960, 2 bao = 480), nhưng có bao lẻ (08/12: 1 bao
240 + 1 bao 270) nên luôn lấy con số cô ghi, đừng nhân 240.

## 4. Cách đọc nhanh (không phải cuộn cả tháng)

Dùng **"Tìm kiếm trong trò chuyện"** (kính lúp ở đầu khung chat), lọc
`Người gửi = Cô Hằng Hà Tam Hiệp`, rồi tra lần lượt các từ khoá: `bao`, `nay`,
`qua`, `cat`. Kết quả hiện ngày (tin cũ hơn ~7 ngày hiện ngày tuyệt đối, mới
hơn hiện "N ngày"/"Hôm qua"). Bấm vào 1 kết quả là nhảy thẳng tới chỗ đó trong
chat để xem giờ gửi + mốc ngày.

Bẫy: cuộn nhanh qua một đoạn có thể **không render** tin của ngày đó (đã gặp
với 08/12 trong nhóm) → tưởng ngày đó không có tin. Luôn kiểm lại bằng search
rồi bấm nhảy tới, đừng tin mỗi mắt nhìn khi cuộn.

## 5. Đối chiếu với Sapo

Đơn nhập Cô Hà = `/admin/receive_inventories.json`, lọc `status == "active"`
(= "Đang giao dịch" trên giao diện Sapo, tức **chưa thanh toán**). Mốc thanh
toán gần nhất: ngày 12/12/2026 chủ shop ghi "cháu tt 5331 quần, tức tính hết
ngày 7/12" → vì vậy mọi đơn từ **08/12/2026** trở đi còn đang giao dịch.

**Sapo luôn TRỄ hơn Zalo** vì phải kiểm hàng xong mới lên đơn nhập. Hàng cô báo
ngày X thường vào Sapo ngày X+1 hoặc X+2, và 1 ngày Zalo có thể tách thành 2
đơn Sapo. Ví dụ đã khớp tay 22/12/2026:

| Zalo | Sapo |
|---|---|
| 08/12 = 510 | REI00135 (08/12, 270) + REI00136 (10/12, 240) |
| 09/12 = 310 | REI00137 (10/12, 310) |
| 11/12 = 440 | REI00146 (12/12, 200) + REI00147 (12/12, 240) |

→ Lệch Zalo−Sapo **không mặc nhiên là cô báo sai**, phần lớn là hàng về rồi mà
kho chưa kiểm. Số chốt 22/12/2026: Zalo 7.663 vs Sapo 4.581, lệch 3.082.

## 6. Số đã chốt 08→22/12/2026

| Ngày | Riêng | Nhóm | Chốt |
|---|---|---|---|
| 08/12 | — | 510 | 510 |
| 09/12 | — | 310 | 310 |
| 10/12 | — | — | 0 (⚠️ không ai báo) |
| 11/12 | 440 | 440 | 440 |
| 12/12 | 480 | 480 | 480 |
| 13/12 | 440 | 440 | 440 |
| 14/12 | 480 | 480 | 480 |
| 15/12 | — | — | 0 (⚠️ không ai báo) |
| 16/12 | 480 | 480 | 480 |
| 17/12 | 203 (dạ kẻ) | — | 203 |
| 18/12 | 960 | 960 | 960 |
| 19/12 | 960 | 960 | 960 |
| 20/12 | 960 | — | 960 |
| 21/12 | 960 | — | 960 |
| 22/12 | 480 | — | 480 |
| **Tổng** | 6.843 | 5.060 | **7.663** |

Hai ngày 10/12 và 15/12 chưa rõ cô nghỉ hay quên báo — chủ shop cần hỏi lại cô.

## 7. Máy Mac đọc Zalo bằng cách nào

Zalo bản Mac là app riêng, không có API. Phải điều khiển qua computer-use:
- macOS 12 trên máy Mac này **không chụp được màn hình bằng computer-use**
  (ScreenCaptureKit đòi macOS 14) → chụp bằng `screencapture -x` qua Bash, rồi
  đọc file ảnh. Bấm/cuộn/gõ vẫn dùng computer-use bình thường.
- Phải cấp **Accessibility** cho Claude một lần:
  System Preferences → Security & Privacy → Privacy → Accessibility → tick Claude.
- Toạ độ truyền cho computer-use là **hệ ảnh full-res** (2880×1800 trên máy này),
  gấp đôi hệ "logical points" mà `cursor_position` trả về.

## 8. Tin chủ shop nhắn LẠI cho nhà cung cấp sau khi nhập Sapo (chốt 23/12/2026)

Chủ shop kể quy trình thật ngày 23/12/2026: mỗi lần vào Sapo nhập hàng xong,
chủ shop nhắn Zalo cho cô 2 con số:

1. **Tổng số lượng hôm nay đã kiểm** — để xác nhận hàng về hôm nay khớp với số
   cô báo giao.
2. **Tổng số sản phẩm đã kiểm, đã nhập nhưng chưa thanh toán** — "chưa thanh
   toán" = đơn nhập ở trạng thái **"Đang giao dịch"** trên Sapo (`status ==
   "active"`, xem mục 5).

**Lý do:** đến kỳ thanh toán, chủ shop **dựa duy nhất vào số tổng chưa thanh
toán đó** để trả tiền cô. Nên hai bên phải thấy cùng một con số sau mỗi lần nhập.

Tin nhắn **không ghi mã SKU** (cô không cần), có thêm **tổng số chưa kiểm**
(bao đã về mà kho chưa đếm).

Sổ Kho tab "8. Nhập hàng" được dựng theo đúng quy trình này (đang làm, chưa lên
web tính đến 23/12/2026): người nhập trước ghi ngày về + nhà cung cấp + bao số
mấy + số lượng tổng → kho chọn bao để kiểm → chủ shop gõ Sapo → nút "Tin nhắn
gửi nhà cung cấp" soạn sẵn tin. Tổng "Đang giao dịch" theo từng nhà cung cấp do
`tools/sync_nhap_hang_sapo.py` đọc từ Sapo (chỉ đọc).

### Luồng mới chủ shop chốt 30/12/2026 (thay cho bước "chủ shop gõ Sapo" ở trên)

1. Nhân viên kho kiểm bao, bấm gửi đơn kiểm.
2. Ngọc (quản lý) vào xem rồi bấm **Duyệt**. Hệ thống tự tạo đơn nhập trên Sapo và cộng tồn.
3. Ngọc bấm **Cập nhật** để lấy tổng chưa thanh toán mới nhất, rồi chép tin nhắn gửi nhà cung cấp.

**Lý do:** đỡ phải gõ lại Sapo bằng tay; và tin nhắn chỉ cần lúc nhập xong, có khi cả tháng mới một lần, nên không cần
máy đọc Sapo 15 phút/lần. Chủ shop yêu cầu việc này phải **ổn định và chính xác**, thử kỹ rồi mới chạy thật.

**Trạng thái 30/12/2026: ĐÃ LẮP LÊN HỆ THỐNG THẬT, ĐANG TẮT, CHƯA THỬ VỚI SAPO THẬT.** Còn chờ chủ shop dán khoá Sapo, đặt mã PIN
cho Ngọc, rồi thử 1 bao thật. Cho tới khi ở đây ghi "đã bật" thì vẫn nhập Sapo theo cách cũ (gửi chủ shop duyệt trước, xem mục
"Tạo phiếu nhập hàng" ở [reference_sapo_lien_ket_sku.md](reference_sapo_lien_ket_sku.md)).

Các phần đã lắp:
- Cơ sở dữ liệu: `sokho-luong-moi/13-duyet-sapo.sql` (đã chạy). Câu lệnh đặt PIN, bật, tắt nằm cuối file đó.
- Hàm máy chủ `nhap-sapo` trên Supabase: `supabase/functions/nhap-sapo/index.ts`. Khoá Sapo để ở Secrets (`SAPO_KEY`, `SAPO_SECRET`),
  chủ shop tự dán, không ghi vào repo. Sửa file này thì phải dán lại lên Supabase, git push không tự cập nhật.
- Web: `sokho-luong-moi/nhap-hang.js`. Khi tắt thì màn hình giống hệt bản cũ.
- Bộ thử: `python tools/thu-nhap-sapo/serve.py` (Sapo giả, 35 tình huống). Sửa bất cứ phần nào ở trên thì chạy lại, phải ra toàn "OK".

Việc còn lại khi bật: (1) so tồn từng mã trước/sau ở bao thật đầu tiên; (2) xem Sapo có giữ mã tham chiếu `SOKHO-<id bao>` trên đơn
không, vì chống trùng lúc mất mạng dựa vào mã đó; (3) tắt task `Claude - Nhap hang Sapo` (15 phút/lần); (4) cập nhật mục 14 trong
`sokho-luong-moi/huong-dan-so-kho.html`.

Nguyên tắc khi làm tiếp, không được bỏ:
- **Chống nhập trùng:** giữ bao trong Sổ Kho trước khi gọi Sapo; lưu id đơn ngay khi Sapo tạo xong; mất mạng thì tìm đơn cũ theo
  mã tham chiếu `SOKHO-<id bao>` trước, không tạo đơn mới.
- **Giá:** lấy theo đơn gần nhất cùng nhà cung cấp, cùng mẫu, giá > 0. Không có thì người duyệt tự điền, máy không đoán.
- **Người duyệt chọn riêng + mã PIN**, không lấy theo tên "Đang trực" (đổi người trực là sai chấm công).
- **Tổng chưa thanh toán không tính đơn đã trả hàng hết** (`return_status = totally`).
