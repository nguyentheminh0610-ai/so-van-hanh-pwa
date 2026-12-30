---
name: dang-clip-capcut
description: Dựng clip quần áo bằng CapCut trên PC rồi đăng lên TikTok (@sometime.official) và Shopee Video cho shop SOME.TIME -- dùng khi chủ shop nói "làm clip", "dựng clip", "edit clip IMG_xxxx", "đăng clip", "đăng tiktok", "đăng video shopee", "làm clip mẫu Shin 04", gửi tên file IMG_xxxx.MOV kèm tên mẫu, hoặc gửi link TikTok để ghép nhạc vào clip. Bao gồm chọn cảnh từ video gốc, tạo dự án CapCut để chủ shop sửa lại, xuất 2 bản (TikTok chỉ woosh, Shopee có nhạc), tải file GỐC không nén lên bản nháp, ghép nhạc từ Yêu thích, kiểm bản quyền, gắn sản phẩm, đăng và kiểm bài. KHÔNG dùng cho buổi LIVE hay flash sale.
---

# Dựng clip CapCut và đăng TikTok + Shopee Video

Chốt với chủ shop 16–17/12/2026 qua clip Shin 03 (làm thật trọn vòng). **Chỉ chạy trên PC
Windows** (`hostname` = `DESKTOP-N7T8LNP`): CapCut, video gốc và Chrome đăng nhập đều nằm ở đó.

## 4 điều bắt buộc

1. **Không nén lại hình.** Tải đúng file CapCut xuất bằng `scripts/tai_nhap.py`.
   *Sự cố 17/12/2026:* công cụ `file_upload` của Claude in Chrome giới hạn 10MB nên Claude đã nén
   h264 4,8 Mbps → lông vải bị bết, chủ shop nhìn ra ngay là "mờ" so với bài tự đăng.
2. **Chủ shop duyệt 2 lần:** (a) xem/sửa dự án trong CapCut TRƯỚC khi xuất; (b) nói rõ "đăng đi"
   sau khi đã xem clip, bìa, mô tả, sản phẩm, nhạc. Lời duyệt của clip trước không dùng cho clip sau.
   Trên PC **không xoá/sửa được bài TikTok đã gắn sản phẩm** ("Videos with commercial content can
   only be edited on the TikTok app") → đăng sai là chủ shop phải tự xoá trên điện thoại.
3. **Xoá bài phải hỏi riêng** (bài nào, giờ đăng, bao nhiêu view, không lấy lại được). Shopee Video xoá
   được trên PC (nút Xóa ở danh sách đã đăng).
4. **Không lách bản quyền nhạc** (đổi tốc độ, méo tiếng...): rủi ro cho tài khoản shop. Cách hợp lệ ở mục Nhạc.

## Quy trình

Script nằm ở `scripts/` của skill này, chạy bằng `python`. Thư mục tạm dùng scratchpad.

### 1. Chọn cảnh
- Video gốc: `%LOCALAPPDATA%\CapCut\User Data\Cloud files\IMG_xxxx.MOV` (chủ shop tải về từ đám mây CapCut).
- **Một mẫu có thể quay nhiều file, phải xem hết** (Shin 03: cảnh mở đầu đẹp nằm ở file khác). Nhận mẫu
  bằng ảnh trong `G:\My Drive\Sometime-Ảnh sản phẩm\`.
- `python xem_canh.py <ảnh.jpg> IMG_7710.MOV 2` → ảnh các khung có ghi giây. Soi kỹ lại quanh mốc định
  lấy bằng bước 0.5 và khoảng giây, tránh cảnh tay che, quần chưa vào khung, rung.
- 7 cảnh, tốc độ 1.0 (**chủ shop không thích tua nhanh**), tổng 14,4 giây:

| # | Nội dung | Dài |
|---|---|---|
| 1 | Toàn thân, quần giơ thẳng thấy **cả 2 ống** (cảnh mở đầu, chủ shop tự đổi sang kiểu này) | 2,77s |
| 2 | Gập quần | 2,0s |
| 3 | Kéo cạp chun | 2,0s |
| 4 | Tay trong túi | 2,33s |
| 5 | Cận chất lông | 1,47s |
| 6 | Gập quần | 1,93s |
| 7 | Lật 2 mặt | 1,9s |

- **Quần lông đợt quay 12/2026 (IMG_7704 → IMG_7713): xem [bản đồ video gốc](references/video-goc-quan-long.md) trước**
  — đã ghi file nào quay mẫu nào, giây nào là cảnh gì, kể cả 2 file combo (treo móc, gập đôi) và tên mẫu ↔ mã SKU.
- **Clip combo 2 quần** (chủ shop yêu cầu 29/12/2026, thay cho kiểu Claude làm thử cùng ngày là cả 7 cảnh quay 2 quần
  chung): vẫn 7 cảnh và độ dài của khuôn. **Cảnh 1–2 quay 2 quần chung** (treo móc, rồi 2 quần gập), **cảnh 3–7 lấy từ
  video review riêng của từng màu**, xen kẽ: 3 kéo cạp màu A · 4 túi màu B · 5 cận lông màu A · 6 gập/lật màu B ·
  7 lật mặt trong màu A. Lý do: quay chung cả 7 cảnh thì lặp, không thấy rõ từng quần, chữ nói về cạp/túi mà hình
  không có. Số cảnh chung và kiểu xen kẽ là Claude tự chọn, chủ shop chưa chốt chi tiết này.

### 2. Dựng dự án CapCut
```
python dung_clip.py hh-shin-04 "Shin 04" IMG_7709.MOV@9.33 IMG_7710.MOV@18.6 ... (đủ 7 cảnh)
```
- Chữ khác dòng quần lông: thêm `--thay "chữ cũ=chữ mới"`. Chữ trong mẫu: "Quần hoạt hình", "cạp chun
  co giãn, có túi", "Lông 2 mặt, chất \nbông mềm mịn". Không ghi đặc điểm sản phẩm không có.
- CapCut nên đang ở **Trang chủ** khi chạy; dự án mới hiện ở đó. Hộp "Liên kết tệp phương tiện" → Hủy.
- Script không ghi đè dự án đã có. Không sửa/xoá dự án của chủ shop (`hh-shin-sao chép`, `1216`, `hh-shin-03`...).
- Khuôn mẫu đóng băng ở `C:\sokho\clip-mau\mac-dinh` (từ bản chủ shop đã duyệt; không đưa vào git vì có
  mã thiết bị). Mất thì tạo lại: `python dung_clip.py --tao-mau hh-shin-03`. Chủ shop duyệt kiểu mới thì
  `--tao-mau <dự án> <tên>` rồi dựng với `--mau <tên>`.
- CapCut là tài khoản thường: dính font/hiệu ứng **Pro là bị chặn Xuất**. Không bấm dùng thử Pro.

- **Tên dài hoặc 2 dòng** (thêm 29/12/2026): `--co "chữ=cỡ"` đổi cỡ chữ, `--y "chữ=vị trí dọc"` dời chữ; cả hai tìm dòng chữ
  theo một đoạn chữ SAU khi đã thay. Tên vàng cỡ 33 của khuôn chỉ vừa khoảng 8 ký tự ("Shin 03", "Patrick"); rộng quá
  82% khung thì CapCut tự xuống dòng. Đã dùng: `--co "Caro Xanh=26"`; combo viết tên 2 dòng `"Shin 02\n+ Shin 03"` kèm
  `--thay "Quần hoạt hình=Combo 2 quần lông" --co "+ Shin 03=28" --y "+ Shin 03=0"` (y=0 để không đè dòng chữ nhỏ
  phía trên); tên dài như `"Caro Hồng\n+ Caro Xanh"` thì cỡ 22. Mẫu caro không phải hoạt hình → `--thay "Quần hoạt hình=Quần lông"`.
- Dự án đã hiện ở Trang chủ CapCut hay chưa: xem tên dự án có trong `all_draft_store` của `root_meta_info.json` (cùng
  thư mục các dự án). Không cần chụp màn hình (điều khiển màn hình làm Chrome bị thu nhỏ, ảnh hưởng task CSKH).
- **Xem trước không cần mở CapCut** (thêm 29/12/2026): `python xem_truoc.py <tên dự án> <file ra .mp4>` đọc thẳng dự án,
  ghép cảnh + khung hình + chữ + woosh thành clip 720p. Đã so với bản CapCut xuất thật của `hh-shin-03`: khung hình, vị
  trí và cỡ chữ khớp; màu hơi nhạt hơn, chữ không có hiệu ứng chạy vào. Dùng để tự soát (chạy `xem_canh.py` trên file
  ra với bước 0.6) và gửi chủ shop xem từ xa bằng SendUserFile. **Đây chỉ là bản xem trước: không bao giờ tải file này
  lên sàn** (điều bắt buộc 1), và nói rõ với chủ shop là bản 720p chưa nét.
- Ảnh ghép thu nhỏ dễ nhìn nhầm (29/12/2026: sàn gỗ dưới mép quần trông như quần caro hồng lọt vào khung) → nghi cảnh
  nào thì cắt riêng khung đó ra xem cỡ lớn rồi mới quyết định dựng lại.

**Dừng ở đây, mời chủ shop mở dự án xem và sửa.** Họ báo xong mới đi tiếp.

### 3. Xuất và tách 2 bản
- Nhờ chủ shop bấm **Xuất** (1080p, MP4, tốc độ bit chọn mức cao), hoặc xin điều khiển màn hình để bấm hộ:
  nút Xuất chỉ nhận chuột thật (`request_full_control`, xong phải `release_full_control`). Điều khiển màn hình làm
  Chrome bị thu nhỏ, chụp màn hình Chrome sẽ treo → mở lại cửa sổ rồi mới làm tiếp.
- `python tach_2_ban.py hh-shin-04 "Shin 04" "G:/My Drive/Clip SOME.TIME/<yyyy-mm-dd> Shin 04"`
  - **TikTok**: chỉ tiếng woosh, nhạc chọn lúc đăng.
  - **Shopee**: woosh + nhạc (mặc định nhạc trong khuôn mẫu, đổi bằng tham số thứ 4). Hình giữ nguyên.
- Gửi clip cho chủ shop xem (SendUserFile), hỏi luôn bài nhạc cho TikTok.

### 4. Tải lên bản nháp (file gốc)
```
python tai_nhap.py tiktok "<...-TikTok.mp4>" "<mô tả>"
python tai_nhap.py shopee "<...-Shopee.mp4>" "<tiêu đề, tối đa 150 ký tự>"
```
Script dùng Chrome riêng ([cách dùng](../../shared/reference_chrome_rieng_cho_script.md)), **chỉ lưu nháp, không
đăng**; nháp nằm trên tài khoản nên mở tiếp được bằng Chrome thường. Không chạy cùng lúc với script khác dùng
profile này. Báo chưa đăng nhập → chủ shop bấm đúp `scripts\dang-nhap-tai-file.bat`.

Mẫu chữ đã dùng:
- TikTok: `Quần lông 2 mặt Shin 03 mềm ấm cho mùa đông❄️ #sometimeofficial #quanlong #quandaihoathinh #shin`
- Shopee: `Quần lông 2 mặt Shin 03 mềm ấm cho mùa đông, cạp chun co giãn, có túi #quanlong #quandaihoathinh #shin`

### 5. Hoàn thiện nháp TikTok (Claude in Chrome, Chrome TikTok)
Chọn Chrome theo [bảng deviceId](../../shared/reference_chrome_browsers.md). `select_browser` gọi riêng, không gộp batch;
phiên CSKH chạy song song có thể đổi Chrome giữa chừng → gọi lại. Bấm bằng `ref` từ `find`, không dùng toạ độ cũ
(nút Post nằm cùng trang).

1. `https://www.tiktok.com/tiktokstudio/content?tab=draft` → bút chì ở đúng clip. Không đụng nháp khác của chủ shop.
2. **Bìa**: Edit cover, kéo tới **giây 1,5–2,5**. Ở giây 1,0 chữ còn đang chạy vào nên bìa bị cụt chữ (lỗi 17/12/2026).
3. **Sản phẩm**: Add link → Products → My shop. Quần lông gắn bản gộp "[Hàng Sẵn+Có Túi]Quần Lông…"; tên hiển
   thị tối đa 30 ký tự, không có dấu "+" (vd "Quần Lông Shin 2 Mặt Có Túi").
4. **Nhạc**: Sounds → Favorites → dấu "+" ở đúng bài → **Save**. Khung xem trước vẫn ghi "Original sound": bình
   thường, mở lại Sounds thấy dải nhạc dưới clip là đã lưu.
5. Bật **Music copyright check** và **Content check lite**, chờ "No issues found". Mở lại nháp thì 2 nút này tự tắt, phải
   bật lại. Có cảnh báo → dừng, báo chủ shop.
6. Chưa có lời duyệt thì **Save draft** (giữ đủ mô tả, bìa, sản phẩm, nhạc; nháp sống 60 ngày).
7. **Đặt lịch** (làm thật 30/12/2026, chủ shop yêu cầu "set lịch 12 tiếng/1 video"): When to post → Schedule (lần đầu
   có hộp "Allow your video to be saved for scheduled posting?" → Allow) → chọn ngày, giờ, phút → nút **Schedule**.
   Bài hiện ở thẻ Posts kèm nhãn giờ đăng; nháp biến mất sau khoảng 1 phút "Processing". Chủ shop không nêu giờ thì
   Claude chọn 08:00 và 20:00 (tránh nửa đêm), nói rõ trong báo cáo để chủ shop đổi.
   - Bộ chọn giờ: cuộn cột giờ là giá trị đổi theo luôn; bấm thẳng vào số cần chọn rồi chụp lại ô giờ để kiểm.
   - Bìa: clip Caro và clip combo đến giây 2 là **hết chữ tiêu đề** → kéo khung chọn tới khoảng giây 1,3 và nhìn
     khung xem trước có đủ chữ mới Save (không tin số giây trên nhãn).
   - Khi phiên CSKH chạy song song, Chrome bị đổi sau gần như mỗi lệnh → gọi `select_browser` trước **mỗi** batch;
     lệnh báo "Tab ... is not in Claude's tab group" là do đang ở Chrome khác, chọn lại rồi chạy lại, đừng tạo tab mới.

### 6. Hoàn thiện nháp Shopee (Chrome Shopee)
`https://banhang.shopee.vn/creator-center/video-upload/manage/draft` → "Thêm tiêu đề" mở form → Chỉnh sửa ảnh bìa
(giây 1,5–2,5) → Thêm sản phẩm (bản gộp quần lông) → Đăng ngay. Ô "chấp nhận Điều khoản Shopee Video" thường được tick sẵn:
nhắc chủ shop khi xin duyệt. Chưa duyệt thì Lưu bản nháp.

### 7. Xin duyệt → đăng → kiểm
- Hỏi 1 câu nêu đủ: clip nào, 2 sàn nào, nhạc gì, gắn sản phẩm gì.
- TikTok: Post → "Processing" khoảng 1 phút → Everyone. Shopee: Đăng → về danh sách "Video đã đăng".
- `python xem_tiktok.py <link bài mới>`: đúng nhạc, công khai, có gắn sản phẩm. Video trên web của Chrome TikTok ở PC
  hiện đen với mọi bài, không phải lỗi clip.
- Báo chủ shop: link, giờ đăng, và điều gì chưa kiểm được.

## Nhạc

- **Chủ shop gửi link TikTok** → `python xem_tiktok.py <link>` ra tên bài, tác giả, thời lượng. Rồi nhờ chủ shop lưu trên
  **điện thoại**, tài khoản **sometime.official**: mở link → bấm đĩa nhạc góc dưới phải → Thêm vào Yêu thích (dấu trang
  trên video chỉ lưu video, web không có nút lưu nhạc). Vài giây sau bài hiện đầu thẻ Favorites trên PC.
- Nhiều bài yêu thích: khớp tên + tác giả + thời lượng, không đoán theo thứ tự, không tự thay bài khác.
- Ô tìm của Sounds không ra "âm thanh gốc" do người dùng đăng.
- **Trên web không lưu được nhạc vào Yêu thích** (kiểm 30/12/2026: trang bài nhạc chỉ có "Add to music app" và "Report").
- Chủ shop báo đã lưu trên điện thoại mà thẻ Favorites trên PC vẫn chưa có (30/12/2026, 3 bài, đã tải lại trang): đừng
  chờ. Chủ shop chốt 30/12/2026: "nếu k được thì thử các bài nhạc đã lưu" → chọn ngẫu nhiên trong các bài đang có ở
  Favorites, mỗi clip 1 bài, và báo lại bài nào đã dùng.
- Mỗi clip 1 bài nhạc thường. Gắn sản phẩm rồi vẫn chọn được nhạc thường trên PC (trên điện thoại bị ép "Âm thanh thương mại").
- **Nói thật về rủi ro**: qua kiểm tra không bảo đảm sau này không bị tắt tiếng; TikTok quy định nội dung bán hàng phải
  dùng kho nhạc thương mại. Chắc ăn nhất: Sounds → nút lọc → **Commercial use** (chỉ duyệt được ở thẻ For You, danh sách đổi mỗi
  lần mở; ô tìm khi bật lọc không ra kết quả).
- Cờ `is_commerce_music` trong HTML bằng true với mọi bài, không dùng để phân biệt.
