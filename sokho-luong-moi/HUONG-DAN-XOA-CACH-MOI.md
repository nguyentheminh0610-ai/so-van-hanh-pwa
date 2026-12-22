# Lương cách mới — chốt 17/11/2026, chạy từ tháng 12/2026 (các tháng trước vẫn hiện cách cũ)

Thứ tự chạy SQL trong Supabase (chọn "Run without RLS"): 01 → 02 → 03. Sau đó kéo thả `index.html` lên GitHub.

## Muốn bỏ "cách mới" sau này, xóa đúng các phần có chữ "CÁCH MỚI" trong index.html
- Khối script `CÁCH MỚI (tạm thời): ĐÓNG CHUNG` và `CÁCH MỚI (tạm thời): LƯƠNG + TỈ LỆ`
- Khối HTML `copack-mgr`, `paynew`; hàm `staffChipTap` và đoạn "CÁCH MỚI" trong `renderStaffChips` (chọn 2 người đang trực)
- 2 dòng trong `loadPayroll` (`loadPayrollNew()` và `payNewSetOld(...)`), 1 dòng trong `submitReturn` (`returnsDupNote`),
  2 dòng nhỏ ở `submitOutbound` (`coStaff`) và chip "+ tên" ở `renderOutboundToday`, 1 dòng `copackRefreshUI` ở `setStaffName`
- SQL: drop bảng warehouse_copack_log, warehouse_outbound_bulk_log, warehouse_special_days, warehouse_special_days_log,
  warehouse_cutoff_daily, warehouse_return_dup_log; drop cột co_staff của warehouse_outbound_checks.
Mục 1 (lý do đơn chưa đóng) KHÔNG nằm trong "cách mới", giữ lại.

## Đã BỎ (chốt 18/11/2026, anh Minh: "bỏ hết 6 cái này, tập trung việc anh giao")
Nút Chốt lương, job tự chạy 19:00, kiểm tra Sapo, khiếu nại 24 giờ, nút "Hàng về kho", màn Đối chiếu hoàn.
Không làm nữa, trừ khi anh Minh nhắc lại. (Màn nhập/job tự chạy cho warehouse_cutoff_daily đã làm xong 17-18/11: job 20:00.)

## Chốt 18/11/2026: lương cách mới hiện từ tháng 11/2026 (PN_SHOW_MONTH), song song cách cũ; từ 12/2026 (PN_START_MONTH) cách cũ tự ẩn.

## Thêm 17/11/2026 (lần 2)
- Thẻ "Đơn trước 16h" ở tab Tổng quan đọc bảng warehouse_cutoff_daily + warehouse_cutoff_orders (chi tiết tự xoá sau 40 ngày).
- Job 20:00 trên PC (tools/sync_cutoff_daily.py, gọi từ scripts/run-don-chua-lay.ps1) ghi số liệu từ Sapo vào 2 bảng đó.
- Mọi con số của lương cách mới nằm ở đầu khối PAYNEW-CORE trong index.html (PN_FUND_HARD, PN_FUND_16H, PN_QUALITY_BONUS, PN_LOYALTY_BONUS).

## Thêm 25/11/2026: cảnh báo đơn trễ (KHÔNG thuộc "cách mới", giữ lại)
- Chạy thêm `04-canh-bao-don-tre.sql` trong Supabase, rồi kéo thả `index.html` lên GitHub. Chưa chạy SQL thì khối cảnh báo tự ẩn, không lỗi gì.
- Job 20:00 trên PC (tools/sync_late_orders.py) ghi bảng warehouse_late_orders. Chi tiết: .claude/shared/reference_sapo_api_don_chua_lay.md.

## Chốt 25/11/2026: thưởng đơn trước 16h tính CHUNG CẢ KHO, cả tháng (thay cho cách 17/11 "chia tử/mẫu cho các bạn có quét hôm đó")
- Tỷ lệ = tổng đơn trễ ÷ tổng đơn đến hạn của mọi ngày thường có số liệu. Dưới 10% thì mọi bạn nhận phần quỹ 500.000đ của mình (quỹ vẫn chia theo ngày trong kỳ như lương cứng), từ 10% thì không ai nhận. Áp dụng luôn từ tháng 11/2026.
- Lý do: anh Minh muốn một con số chung cho cả kho, các bạn dễ hiểu; tách theo người không quy được đơn chưa đóng về ai.
- Thẻ "Đơn trước 16h" ở tab Tổng quan: bỏ thẻ từng bạn và 2 nút danh sách dài; thay bằng 1 dòng tổng tháng + lưới ô theo ngày (chỉ ghi ngày và % trễ, từ 10% tô đỏ), bấm vào ngày mới hiện đơn trễ ngày đó.
- Đơn "Chưa xử lý" vẫn tính là trễ ở thưởng 16h (khác khối cảnh báo đơn trễ, chỉ tính đơn đã có mã vận đơn).
- Chốt thêm 25/11/2026 (sửa 2 ý ở trên): quỹ 500.000đ chia đều THEO THÁNG cho các bạn có lương tháng đó (không chia theo ngày trong kỳ nữa); thưởng 16h bắt đầu TÍNH TIỀN từ tháng 12/2026 (PN_16H_START), tháng 11/2026 chỉ hiện số xem thử, không cộng tiền.

## Chốt 25/11/2026: bỏ 3 khối đối chiếu ở tab Tổng quan
- Anh Minh bảo bỏ: nút "Đối chiếu với sàn", "Mã đơn shipper chưa trả", "Đơn kho đã nhận nhưng sàn chưa báo". Chỉ ẨN (khung `dash-recon-wrap` có `hidden` trong index.html), code còn nguyên; muốn hiện lại thì bỏ chữ `hidden`.

## Chốt 1/12/2026: vào làm đúng NGÀY 1 thì lương cứng tính từ ngày 1 (ăn đủ tháng)
- Luật 30/11/2026 "lương cứng tính từ ngày HÔM SAU ngày vào làm" **vẫn giữ cho người vào giữa
  tháng** (vào ngày 15 của tháng 30 ngày = 15 ngày lương). Chỉ thêm ngoại lệ: `joinDay === 1`
  thì `startDay = 1`.
- Lý do: bạn Vinh vào 1/12/2026, cùng tháng với bạn Giáp đang làm sẵn. Luật "hôm sau" khiến ngày
  1/12 chỉ có mình Giáp trong kỳ → ngày đó áp quỹ 1 bạn (3tr) và Giáp ăn trọn → Giáp 2.032.258đ
  vs Vinh 1.935.484đ, lệch ~96.774đ dù 2 bạn đi làm như nhau cả tháng. Anh Minh: "tháng này cả 2
  bạn đều vào làm cùng nhau từ đầu tháng" → phải bằng nhau.
- Sau khi sửa: tháng 12/2026 mỗi bạn 2.000.000đ, quỹ cả kho đúng 4.000.000đ. Tháng 11/2026 không
  đổi (Giáp một mình 3.000.000đ).
- Mốc "hôm sau" sinh ra để người mới vào giữa tháng không ăn cả ngày đầu còn đang học việc, không
  nhằm cắt ngày của người vào từ đầu tháng. Phần thưởng chất lượng + 16h vốn đã coi vào ngày 1 là
  đủ tháng (`payNewBonusFactor`), nay lương cứng khớp theo.
- Chỗ sửa trong `index.html`: `p.startDay = p.joinDay > 1 ? p.joinDay + 1 : 1;` và dòng chú thích
  kỳ làm (`kyNote`) đổi thành "vào làm 1/12, tính đủ tháng".

## ⚠️ 1/12/2026: repo này từng bị bỏ lại 4 ngày so với bản đang chạy thật
PC sửa `index.html` rồi upload thẳng lên repo `so-kho-pyjama` (GitHub Pages) mà **không commit về
`so-van-hanh-pwa`**. Ngày 1/12 phát hiện bản chạy thật là "30/11/2026 d" (285KB) còn bản trong repo
mới tới 26/11 (261KB) — thiếu hẳn mục Nhân sự, quỹ cứng theo số người, thưởng gắn bó tự tính.
**Trước khi sửa file này, luôn tải bản đang chạy về đối chiếu:**
```bash
curl -s https://nguyentheminh0610-ai.github.io/so-kho-pyjama/ | tr -d '\r' > /tmp/live.html
diff sokho-luong-moi/index.html /tmp/live.html
```
Sửa trên nền bản live, không sửa trên nền bản repo nếu 2 bản lệch.

Hệ quả đã thấy: bản 30/11 làm trên nền 25/11 nên **mất tweak 26/11** (khối "Hoàn về chưa nhận" có
thanh cuộn riêng, chỉ hiện ~4 dòng). Chưa khôi phục — chờ anh Minh quyết.

## Chốt 04/12/2026 (anh Minh)
- BỎ thẻ quản lý "Kiểm tra đóng chung theo ngày" (khối HTML `copack-mgr` + hàm `ccCompute/ccRender/ccFetch`). Đóng chung vẫn chạy như cũ.
- Danh sách đã tích: 3 tab theo thứ tự Đơn đi → Đơn hoàn → **Đã in nhưng chưa đóng được** (xem lại theo ngày, đánh dấu đã đi/chưa đi; quản lý Sửa lý do / Xoá — bạn kho lười tìm hàng mà tích "Hết hàng").
- Bảng đơn trễ: đơn chưa đóng mà bạn kho báo "Hết hàng" tách ra khu riêng; đơn hoả tốc bị job bỏ khỏi bảng.
- Thưởng 16h: điểm trễ (1 điểm ngày đầu, +10 mỗi tối tồn), bỏ hoả tốc + đơn báo hết hàng, ngưỡng dưới 5%. Chi tiết: `.claude/shared/reference_luong_nhan_vien_kho.md` mục 3.
- Không cần chạy SQL mới. Kéo thả `index.html` lên GitHub (repo so-kho-pyjama) như mọi lần.

## 04/12/2026: đã khôi phục khung cuộn "Hoàn về chưa nhận" (anh Minh hỏi "sao chưa thấy xong")
- Khối `.retalert-scroll` (max-height 150px, ~4 dòng, thanh cuộn riêng) bọc `retalert-list` + nút "Xem thêm" + `retalert-list-old`.
- Lần 26/11 chỉ commit vào `so-van-hanh-pwa`, KHÔNG đẩy lên repo `so-kho-pyjama` nên web thật chưa bao giờ có; rồi bản 30/11 đè mất luôn. Lần này đã đẩy lên cả 2 repo, nhãn bản "04/12/2026 b".
- Nhớ: sửa Sổ Kho xong phải đẩy `index.html` lên repo `so-kho-pyjama` (file ở gốc repo, xuống dòng CRLF) thì web thật mới đổi.

## Chốt 19/12/2026: số đơn trên sàn + quy trình đơn tồn
- Khối "ĐƠN TRÊN SÀN" đầu trang (`live-board`), bảng `warehouse_live_orders` (`07-don-tren-san.sql`, đã chạy 19/12), trang in `quy-trinh-kho.html`. Chi tiết: `.claude/shared/quy-trinh-don-ton-kho.md`.
- Phần "ĐƠN TÍCH TRÙNG" (còi + màn đỏ, làm 18/12) tới 22/12/2026 mới lên web thật (anh Minh gật). Trước đó chỉ nằm ở bản sao này.

## Chốt 22/12/2026: tỷ lệ lỗi đơn đóng chung
- Mỗi người 0,5 đơn, lỗi thì mỗi người 0,5 lỗi (bản sáng 22/12 tính trọn 1 lỗi là hiểu nhầm, đã sửa); áp cả thẻ "Lỗi kho vận" ở Tổng quan (`renderStaffErrorCards`) lẫn thưởng chất lượng (`payNewCompute`).
- Lỗi quên tích đơn: chia tay bằng `[Chia lỗi: Giáp 0,5; Vinh 0,5]` trong lý do (hàm `errShares`). Chi tiết: `.claude/shared/reference_luong_nhan_vien_kho.md` mục 3.
- Đã đẩy web thật, vẫn KHÔNG kèm phần "ĐƠN TÍCH TRÙNG" (chờ anh Minh gật).

## Chốt 22/12/2026: bố cục thẻ đầu tab Tổng quan (anh Minh duyệt demo 18/12, "làm thật đi" 22/12)
- Số đơn hoàn nền đỏ nhạt, số đơn đi nền xanh, bỏ chữ "(tháng này)"; dưới số là chấm đen TikTok, chấm cam Shopee.
- "Lỗi shop trong tháng" gộp tỷ lệ lỗi kho vận: trái là %, phải là tổng số lỗi + Kho vận/Sản phẩm (Khách quan chỉ hiện khi khác 0). Bỏ thanh ngang và dòng mức thưởng.
- Lỗi kho vận theo nhân viên gộp 1 thẻ, % là số chính (lý do: % mới quyết định thưởng), dưới là số đơn rồi số lỗi thiếu/nhầm. Đơn riêng/chung xem khi rê chuột vào số đơn. Cách tính không đổi.
- Khiếu nại và Lỗi chưa tra được người không quan trọng: thẻ nhỏ, xếp chồng, để cuối.
- Thêm thẻ "Cảnh báo vật tư" (`renderDashSup`): chỉ hiện loại còn từ 5 ngày trở xuống, dùng chung số với tab 7.

## Chốt 22/12/2026: lương từ 1/2027 theo 2 bản part-time / full-time
- Trước khi đưa web lên: chạy `08-luong-2027.sql` trong Supabase (cột `loai_hd` ở Nhân sự + bảng `warehouse_payroll_notes`).
- Công thức: hàm `pay27Compute` (khối PAY27-CORE), có 2 bản giống hệt ở `index.html` này và `init.js`; sửa một bên phải chép sang bên kia.
- Quản lý ghi ngày nghỉ, tăng ca, cộng trừ tay ở tab 6. Lương. Ngày lễ đánh dấu ở "Ngày đặc biệt" thì ngày đó mới được x2.
- Job 20:00 từ 1/1/2027 tính đơn trễ từ 1 ngày trở lên 2 điểm mỗi tối (thay cho +10), đơn gửi bù chưa tích đi 2 điểm mỗi tối tính ngay từ ngày đầu (chốt tối 22/12/2026). Tháng 12/2026 trở về trước không đổi.

## Cài đặt lương có mã PIN (23/12/2026)

Bỏ thì xoá: khối `CÀI ĐẶT LƯƠNG` trong script, khối HTML `.lcd` trong thẻ Nhân sự, CSS `.lcd*`. Bảng `warehouse_payroll_config`
phải GIỮ lại (lương các tháng từ 1/2027 tính theo bảng này). SQL: `10-cai-dat-luong.sql`.
