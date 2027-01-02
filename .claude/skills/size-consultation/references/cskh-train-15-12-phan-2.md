# Chủ shop train 15/12/2026 (phần 2) — các chat tồn 24/11–13/12 chưa train

Nguồn: 252 dòng nhật ký `C:\sokho\cskh-log\` từ 24/11 đến 13/12/2026 (khoảng 110 khách task để trống). Claude gom thành 20
nhóm, chủ shop trả lời qua chat ngày 15/12/2026 cho **nhóm 1, 2, 3, 4, 6, 7, 8, 9, 10, 13, 14**. Phần 1 (chat 14–15/12) ở
[cskh-train-15-12.md](cskh-train-15-12.md).

> ✅ **TRẠNG THÁI CÂU CHỮ: ĐÃ DUYỆT ngày 16/12/2026** (chủ shop: "ok e bật đi"). Task CSKH được gửi đúng nguyên văn các "Câu đã
> duyệt" bên dưới. Phần ghi *Chưa có ý* thì KHÔNG tự trả lời, vẫn ghi `cskh-log`.
>
> **Riêng dữ liệu size ở nhóm 6 (Caro Hồng có size S) là dữ liệu, HIỆU LỰC NGAY** — đã sửa `size-rules.json` + `size-spec.md`.

---

## Nhóm 1 — Cách đọc bảng size

Case thật: `mr.bean89dn` (hỏi 3 lần "đùi là vòng hay đo ngang"), `umbalaxibua465` ("số đo ống là phần bé nhất?"),
`cto1asvs4w` ("size S eo bao nhiêu"), `namquan0308` ("cạp ngang hông hay bụng").

**Ý chủ shop:** đùi trong bảng là **số đo vòng đùi**. Ống là **phần bé nhất**. Eo size S **lấy trong bảng**. Cạp là **bụng**.

**Câu đã duyệt (16/12/2026):**
- **N1.1 — đùi:** Dạ số đo đùi trong bảng size là số đo vòng đùi ạ.
- **N1.2 — ống:** Dạ đúng rồi ạ, số đo ống quần trong bảng là phần bé nhất của ống quần ạ.
- **N1.3 — eo/bụng (quần caro, bảng có cột Bụng):** Dạ theo bảng size thì size {size} số đo bụng là {bung}cm ạ. Quần cạp chun
  nên co giãn thoải mái ạ. *(Bụng theo bảng caro: M 96 · L 98 · XL 103 · XXL 110.)*
- **N1.4 — cạp:** Dạ cạp quần mặc ở ngang bụng ạ.

**Chốt thêm 16/12/2026 — chủ shop trả lời:**
- **"Eo" chính là phần BỤNG.** Khách hỏi eo → đọc cột **Bụng**.
- **Ống quần CARO (23–26cm) là NỬA VÒNG** (đo ngang). Ống quần lông (44–54cm) là cả vòng *(Claude suy ra từ số đo)*. Anh dặn "lưu
  lại chỗ này, sau anh sửa thì báo sau": anh có thể sửa bảng size, khi đó cập nhật lại mục này.
- **N1.5 — ống quần caro:** Dạ số đo ống quần caro trong bảng là nửa vòng ạ, cả vòng ống size {size} là {gap_doi}cm
  ạ. *(Cả vòng: M 46 · L 48 · XL 48 · XXL 52.)*

**Số đo bụng quần lông (tìm ra 16/12/2026, chủ shop nhắc "có phần bụng trong bảng size rồi mà"):** shop đang có **2 ảnh bảng size
Quần Hoạt Hình khác nhau**. Ảnh đang đăng trên Shopee (sản phẩm Chất Lông-Shin 55703535619, lưu ở
`assets/bang-size-hoat-hinh-shopee.jpg`) **có cột Bụng: M 96 · L 98 · XL 103**, nhưng chỉ có size M–XL.
Ảnh `assets/bang-size-hoat-hinh.jpg` (S–3XL, từ Drive 14/9) không có cột Bụng.
- Khách hỏi eo/bụng quần lông size M, L, XL → dùng N1.3 với số trên. **Size S, XXL, 3XL chưa có số** → câu cạp chun trong
  SKILL.md, không bịa số.
- Dài quần 2 ảnh cũng lệch: ảnh Shopee M 92 · L 95 · XL 97, ảnh Drive M 95 · L 97 · XL 99. Tư vấn size vẫn theo `size-spec.md`.

## Nhóm 2 — Xin may riêng

Case thật: `bin.070367` (xin may riêng quần dài 65cm).

**Ý chủ shop:** hiện shop **không hỗ trợ may riêng từng size**, mong bạn thông cảm.

**Câu đã duyệt (16/12/2026):**
- **N2.1:** Dạ hiện shop không hỗ trợ may riêng từng size ạ, mong bạn thông cảm giúp shop nhé ạ.

*Chưa có ý:* khách tự đo chân rồi hỏi size (`namquan0308` "hông đến chân 94", `lgkhlinh.12` "chân dài 104", `shun.lai2910` "eo
xuống gót 91", `lopsjiuu` "quần dài 110 mặc size gì"). Claude đề xuất: so số khách đo từ eo xuống gót với cột **Dài quần**, lấy
size có dài quần gần nhất và không vượt quá — chờ anh chốt.

## Nhóm 3 — Đặc điểm quần

Case thật: `sutichconcubtbay` (bên trong có lông không), `khoad_26` (có túi không), `thanhtrung0506.se` (có chun không),
`trantuanhehe0` (mặc đi chơi được không), `_kieuoanh02_` (dáng quần là gì), `subinnn1811` (đùi to có lộ không), `haih109`
(115kg mặc được không), `phc.zzzzzzz` (kiểu nào đẹp nhất).

**Ý chủ shop:** lông **2 mặt**; **có túi**; quần **cạp chun**; mặc đi chơi **thoải mái**; dáng quần là **quần ống rộng**; phần
đùi quần shop làm to nên **không lộ đùi to**; khách 115kg → **hỏi số đo bụng và đùi**, đồng thời **gửi bảng size** cho khách
tự check, **bé hơn thông số là vừa**; kiểu **chạm gót** đẹp nhất.

**Câu đã duyệt (16/12/2026):**
- **N3.1 — bên trong có lông không (quần lông):** Dạ quần lông bên mình là lông 2 mặt, bên trong cũng có lông ạ.
- **N3.2 — có túi không:** Dạ quần có túi ạ. *(Quần lông: tên sản phẩm trên sàn ghi rõ "Có Túi". Nhóm khác thì đọc tên/mô tả
  sản phẩm trên sàn trước khi trả lời, không thấy ghi thì ghi log.)*
- **N3.3 — có chun không:** Dạ quần bên mình là cạp chun ạ.
- **N3.4 — mặc đi chơi:** Dạ quần mặc đi chơi thoải mái luôn bạn ạ.
- **N3.5 — dáng quần:** Dạ dáng quần là quần ống rộng ạ.
  *(Khách hỏi "ống suông hay ống bó" (`hihiihihihuihi`, 02/01/2027, chủ shop duyệt) → "Dạ quần bên mình dáng ống rộng, mặc suông thoải mái chứ không bó ạ.")*
- **N3.6 — đùi to có lộ không:** Dạ phần đùi quần shop làm rộng nên mặc không bị lộ đùi to đâu ạ.
- **N3.7 — khách nặng cân vượt bảng (vd 115kg):** gửi ảnh bảng size + câu: Dạ bạn cho shop xin số đo vòng bụng và vòng đùi của
  mình ạ. Shop gửi bạn bảng size, số đo của bạn bé hơn thông số trong bảng là mặc vừa ạ.
- **N3.8 — kiểu nào đẹp nhất:** Dạ mặc kiểu chạm gót là đẹp nhất ạ.

*Chưa có ý:* có mẫu nào không lót lông không (`cto1asvs4w`); XL ống có bị dư không (`qntnhii15_01`); muốn mặc ôm, ống không
rộng (`nga.kim2811`).

## Nhóm 4 — So sánh các mẫu

Case thật: `qunhnhii` (2 link Shin "thường" và "form rộng"), `levietchat` (bản nâng cấp và bản cao cấp), `phongli650` (Dạ Đen
và Đen 04 cùng vải không, hỏi 3 lần), `zzuha0929` (quần nào form cũng như nhau?).

**Ý chủ shop:**
- Quần **chất lông form giống nhau, đều là form rộng**; tên khác nhau có thể do **viết thiếu**.
- **Nâng cấp và cao cấp giống nhau về chất liệu, đều là cotton mềm.**
- Đỏ 03 có mẫu **Đỏ 03 thường**, chất **không bằng bản nâng cấp** nhưng **hoạ tiết giống nhau**. **Đỏ 02 cao cấp là một hoạ
  tiết khác.**
- **Dạ là chất vải riêng**, dày và co giãn nhiều nhất.
- **Các quần form giống nhau.**

**Câu đã duyệt (16/12/2026):**
- **N4.1 — 2 link quần lông tên khác nhau:** Dạ các quần chất lông bên mình form giống nhau, đều là form rộng ạ. Tên sản phẩm
  khác nhau là do cách ghi tên thôi ạ.
- **N4.2 — nâng cấp và cao cấp:** Dạ bản nâng cấp và bản cao cấp giống nhau về chất liệu, đều là cotton mềm ạ.
- **N4.3 — Đỏ 03 thường và Đỏ 03 bản nâng cấp:** Dạ hai mẫu cùng hoạ tiết ạ, bản nâng cấp là chất cotton mềm, đẹp hơn bản
  thường ạ.
- **N4.4 — Đỏ 02 cao cấp:** Dạ Đỏ 02 cao cấp là hoạ tiết khác với Đỏ 03 ạ, chất cũng là cotton mềm ạ.
- **N4.5 — chất dạ so với mẫu cotton (vd Dạ Đen và Đen 04):** Dạ hai mẫu khác chất vải ạ. Chất dạ là chất vải riêng, dày và co
  giãn nhiều nhất, còn {mau_kia} là chất cotton mềm ạ. *(Đen 04: tên sản phẩm trên sàn ghi "Chất Cotton Mềm, Co giãn Vừa".)*
- **N4.6 — các quần form có giống nhau không:** Dạ các quần bên mình form giống nhau ạ.

## Nhóm 5 — Khách thắc mắc số đo lệch

Case thật: `trandinhthiennecmm` (shop báo size S dài 92cm nhưng sàn ghi 90cm), `ltkhanh.ngoc` ("size đặt không khớp bảng size").

**Ý chủ shop (16/12/2026):** báo là bảng size bên mình ghi **ngắn hơn 1-2cm**.

**Câu đã duyệt (16/12/2026):**
- **N5.1:** Dạ bảng size bên mình ghi ngắn hơn 1-2cm ạ.

*Chưa có ý:* màu nhận khác ảnh (`snlinhh`).

## Nhóm 6 — Sản phẩm / size shop không có

Case thật: `ceyt37nr79`, `minhngocccc_2711` (dép lông Shin có size 45–46 không), `babicao.29` (xin làm Kuromi XXXL),
`phangialinh` (Caro Hồng size S).

**Ý chủ shop:** dép **size to nhất là 41**. **Kuromi không về nữa.** **Caro Hồng giờ có size S rồi.**

**Câu đã duyệt (16/12/2026):**
- **N6.1 — dép:** Dạ dép bên shop size to nhất là 41 ạ. *(Tên sản phẩm trên sàn: "Size 36-41".)*
- **N6.2 — Kuromi, khách hỏi size shop không còn:** Dạ mẫu Kuromi size {size} bên shop không về nữa ạ. *(Chốt 16/12/2026: anh xác nhận Kuromi không về nữa. Size nào còn tồn vẫn bán bình thường; hết là hết,
  không hẹn khách "sắp về".)*
- **N6.3 — Caro Hồng size S:** tư vấn size bình thường, Caro Hồng có size S (dài 92cm). Khách hỏi "có size S không":
  Dạ mẫu Caro Hồng hiện có size S rồi ạ.

**Dữ liệu đã sửa (hiệu lực ngay, 15/12/2026):** thêm `"Chất Lông-Caro Hồng": S, M, L, XL` vào `sku_overrides` của
`size-rules.json` và ghi chú ở mục 1 `size-spec.md`. Trước khi báo "còn hàng" vẫn phải kiểm tồn thật theo quy tắc hỏi tồn kho.

*Chưa có ý:* có áo nỉ không (`chim.2600`), xin ảnh mẫu mặc size S (`th_taam2`), Caro Đỏ 03 XXL có về nữa không
(`nguyentruongphuu`).

## Nhóm 7 — Giá / thanh toán

Case thật: `kyjunmin` (mua số lượng lớn + VAT, giục 4 ngày), `....54230` (trả trước thì nhận hàng thu 0đ?), `mn.nguyn8644`
(nhận hàng có phát sinh phí không), `ng.manhh_` (trả hàng có được hoàn voucher Got It không).

**Ý chủ shop:** VAT **anh trả lời sau**. Trả trước rồi thì **nhận không cần trả gì nữa**. Trả hàng thì **không được hoàn
voucher**.

**Câu đã duyệt (16/12/2026):**
- **N7.1 — đã thanh toán trước:** Dạ đơn mình đã thanh toán trước rồi thì khi nhận hàng bạn không cần trả thêm gì nữa ạ.
- **N7.2 — trả hàng có hoàn voucher không:** Dạ trả hàng thì voucher không được hoàn lại ạ.
- **VAT / mua số lượng lớn:** chưa có đáp án → vẫn ghi log + báo chủ shop như cũ.

## Nhóm 8 — Đơn đang hoàn về shop mà khách xin huỷ / hỏi còn giao không

Case thật: `nhhhh10508` (hỏi 3 lần), `trai13cm`, `nl28555`, `wibu33099`.

**Ý chủ shop:** đơn **đang hoàn rồi thì không cần huỷ nữa**. **Kiểm tra tình trạng kho vận** rồi báo khách: nếu trong tình
trạng kho vận có trạng thái **đang hoàn về** thì **sẽ không giao lại**, nhờ khách **đặt đơn mới**.

**Cách làm:** mở đơn của khách → xem lịch sử vận chuyển (hành trình kiện). Có dòng "đang hoàn về / đang trả lại cho người
bán" thì mới gửi câu dưới; không có thì không phải case này.

**Câu đã duyệt (16/12/2026):**
- **N8.1 — khách xin huỷ đơn đang hoàn:** Dạ đơn này đang được hoàn về shop rồi nên bạn không cần huỷ nữa ạ.
- **N8.2 — khách hỏi còn giao không / vẫn cần hàng:** Dạ shop kiểm tra thì đơn này đang trên đường hoàn về shop rồi nên bên
  vận chuyển sẽ không giao lại nữa ạ. Bạn vẫn muốn nhận hàng thì đặt giúp shop đơn mới nhé ạ.

## Nhóm 9 — Kiện đứng im / "sao đơn bị hoàn"

Case thật: `babboobearlly`, `ph_lam193` (kiện đứng im ở kho), `bo.thin.1`, `user03.09013` ("sao đơn bị hoàn").

**Ý chủ shop:** kiện đứng im → báo khách **shop hỗ trợ khiếu nại** cho. Đơn bị hoàn → **kiểm trạng thái đơn hàng, tìm dòng có
lý do trả hàng** rồi thông báo cho khách.

**Câu đã duyệt (16/12/2026):**
- **N9.1 — kiện đứng im:** Dạ shop sẽ hỗ trợ khiếu nại lên sàn cho bạn ạ. → **báo chủ shop** (Telegram, kiểm cờ
  chống báo trùng: tên khách + mã đơn) để anh khiếu nại. *(Chốt 16/12/2026: KHÔNG đặt
  mốc giờ. Khách nói là báo anh luôn, và báo khách shop sẽ hỗ trợ khiếu nại lên sàn.)*
- **N9.2 — "sao đơn bị hoàn":** mở đơn → hành trình kiện → chép đúng dòng ghi lý do hoàn, rồi gửi: Dạ shop kiểm tra thì đơn
  của bạn bị hoàn về, bên vận chuyển ghi lý do là: {ly_do}. Bạn vẫn muốn nhận hàng thì đặt giúp shop đơn mới nhé ạ.
  Không tìm thấy dòng lý do → ghi log, không đoán.

*Chưa có ý:* giao bị dời ngày, lấy hàng thất bại 3 lần (`kazuluoibieng`), shipper báo mất hàng (`6zmgh81thh`).

## Nhóm 10 — Đổi địa chỉ / SĐT / người nhận sau khi đặt

Case thật: `concacbamay693`, `phng.chi070809`, `beocuong916`, `29.chuminhtin`.

**Ý chủ shop:** đơn **chưa đi** thì được đổi địa chỉ, SĐT, người nhận **1 lần**. Đơn **đi rồi thì không đổi được**, mong khách
thông cảm.

**Câu đã duyệt (16/12/2026):**
- **N10.1 — đơn chưa gửi đi:** Dạ đơn chưa gửi đi thì bạn được đổi địa chỉ, số điện thoại, người nhận 1 lần ạ. Bạn vào đơn
  hàng trên sàn sửa lại thông tin nhận hàng giúp shop nhé ạ. *(Anh xác nhận 16/12/2026: khách tự sửa trên sàn.)*
- **N10.2 — đơn đã gửi đi:** Dạ đơn đã gửi đi rồi nên không đổi được địa chỉ, số điện thoại hay người nhận nữa ạ, mong bạn
  thông cảm giúp shop nhé ạ.

## Nhóm 11 — Shopee chặn tin lặp (HIỆU LỰC NGAY, chốt 16/12/2026)

Khách hỏi lại câu cũ, Shopee hiện hộp "Phát hiện tin nhắn lặp lại" → **thêm dấu chấm / dấu phẩy, hoặc đổi cách viết mà giữ
nguyên ý**, rồi gửi. Không để trống. Chỉ áp dụng cho câu đã được duyệt; trước khi gửi vẫn kiểm đáy khung chat để chắc tin trước
chưa được gửi cho lần hỏi này.

## Nhóm 12 — Đặt 4 giao 2 / khách nhắn tiếng Anh (HIỆU LỰC NGAY, chốt 16/12/2026)

Case thật: `meo10222`, `jyancheng`, `pangenchyi`. **Ý chủ shop:** "gửi cho anh khách đó". → Không tự trả lời khách; ghi
`cskh-log` + **Telegram báo anh** (tên khách, sàn, mã đơn, nguyên văn tin; kiểm cờ chống báo trùng).
Khách báo giao thiếu rõ ràng 1 món thì vẫn theo luồng giao thiếu sẵn có.

## Nhóm 13 — Hỏi shop nhận hàng hoàn chưa / chưa thấy tiền hoàn

Case thật: `phamnhung208` (hỏi từ 24/11 đến 11/12 không ai trả lời), `minh_ngan_nguyen`, `minhnghidngthi` (ví 0đ).

**Ý chủ shop:** báo **để shop kiểm tra**. Chưa thấy tiền hoàn → bảo khách **vào phần ví của sàn**, hoặc **cách nhanh nhất: khi
thanh toán 1 đơn hàng mới, ở phần chọn phương thức thanh toán sẽ thấy số dư ví**.

**Câu đã duyệt (16/12/2026):**
- **N13.1 — hỏi shop nhận hàng hoàn chưa:** Dạ để shop kiểm tra rồi báo lại bạn ạ. → đẩy case lên Sổ Vận Hành `[chờ anh]`
  theo [tien-do-xu-ly.md](../../../shared/tien-do-xu-ly.md) (hậu mãi lên sổ, không Telegram).
- **N13.2 — chưa thấy tiền hoàn:** Dạ bạn kiểm tra giúp shop trong phần ví của sàn nhé ạ. Cách nhanh nhất là bạn thử đặt một
  đơn mới, tới bước chọn phương thức thanh toán là sẽ thấy số dư ví ạ.
- Khách đã xem ví mà vẫn 0đ dù sàn ghi đã hoàn (`minhnghidngthi`) → gửi N13.1 + đẩy Sổ Vận Hành `[chờ anh]`.

## Nhóm 14 — Bấm nhầm yêu cầu hoàn đơn

Case thật: `lihal0211`.

**Ý chủ shop:** nếu **đã đưa hàng cho shipper thì không huỷ được yêu cầu**; nếu **chưa** thì **bấm rút yêu cầu** là ok.

**Câu đã duyệt (16/12/2026):**
- **N14.1:** Dạ nếu bạn đã đưa hàng cho shipper rồi thì không huỷ được yêu cầu nữa ạ. Còn nếu chưa đưa hàng thì bạn bấm rút
  yêu cầu là được ạ.

## Nhóm 15 — Size muốn đổi đã hết hàng → CHỦ SHOP XỬ LÝ

Case thật: `huongg_bui`. **Chốt 16/12/2026 (thay ý "hỗ trợ hoàn tiền" cùng ngày):** "này bỏ đi, gửi anh xử lý, tránh trường hợp
hàng đó còn về tiếp". → Khách báo size/mẫu muốn đổi **đã hết hàng** thì KHÔNG tự nói hết hàng, KHÔNG hứa hoàn tiền; đẩy case lên
Sổ Vận Hành `[chờ anh]` (ghi rõ mẫu + size khách muốn). Luồng đổi size bình thường vẫn không kiểm tồn như cũ.

*Chưa có ý:* đơn mới đắt hơn đơn cũ mua sale; sợ sửa quần cắt vào túi; mất mã đơn và túi đựng; trả riêng 1 quần trong combo;
đổi size trong combo trước khi gửi; khách bực.

## Nhóm 16 — Hoàn tiền giữ hàng (`phuongduong6927`, `snlinhh`)

**Chủ shop 16/12/2026:** "cái đó anh làm, vì sản phẩm bị lỗi, anh bank hoàn tiền cho khách rồi". → 2 case này **đã xong**. Đây là
ngoại lệ do anh tự quyết, quy tắc 23/11 "không hoàn tiền giữ hàng" với task **vẫn giữ nguyên**; task không tự hứa hoàn tiền.

## Nhóm 17 — Giao thiếu, khách đã yêu cầu hoàn tiền mà vẫn chờ gửi bù

Case thật: `ngoctungdayne`. **Ý chủ shop (16/12/2026):** khách đã yêu cầu hoàn tiền thì **không gửi bù nữa**.

**Câu đã duyệt (16/12/2026):**
- **N17.1:** Dạ đơn này bạn đã yêu cầu hoàn tiền rồi nên shop không gửi bù nữa ạ.

*Chưa có ý:* giao nhầm lần 2 đòi hoàn cả 2 đơn (`4c4t9svf3g`); đơn bị sàn huỷ vì shop gửi trễ (`nga.kim2811`).

## Nhóm 18 — Khách không thấy chỗ sửa đánh giá

Case thật: `dtrongj_io`. **Ý chủ shop (16/12/2026):** vào chỗ đơn hàng, chọn phần đánh giá sản phẩm và sửa lại.

**Câu đã duyệt (16/12/2026):**
- **N18.1:** Dạ bạn vào phần đơn hàng, chọn đánh giá sản phẩm rồi sửa lại là được ạ.

## Nhóm 19, 20 — CHƯA CÓ Ý CHỦ SHOP

19: KOC hỏi bao lâu shop duyệt mẫu, kênh đủ yêu cầu không.
20: KOC xin hợp tác / booking, set giá live, xin shop chạy ads, xin kết bạn Zalo.
