/* ============================================================================
   Tab "Hậu mãi" + tab "Thống kê hậu mãi" (viết lại 19/11/2026, thay cho 2 tab cũ
   "Đánh giá & Trả hàng" và "Gửi bù").

   VÌ SAO VIẾT LẠI: 3 nguồn (đánh giá, trả hàng, chat) + gửi bù từng nằm ở 2 tab,
   4 khối riêng; cùng 1 đơn nhiều sản phẩm sinh 4–5 thẻ; giao thiếu từ chat nằm ở
   cả bảng chat lẫn bảng gửi bù. Giờ:
   - MỖI ĐƠN = 1 THẺ (gộp theo sàn + mã đơn), ghi rõ gồm những nguồn nào.
   - MỖI THẺ CHỈ CÓ 1 VIỆC CHO ANH, quyết bằng 1 nút → thẻ rời danh sách:
       1. Ghi lỗi Sổ Kho   (lỗi kho: giao nhầm · lỗi sản phẩm)   [Ghi Sổ Kho] [Không phải lỗi shop]
       2. Duyệt gửi bù     (giao thiếu — task tự tạo đơn SPX, anh duyệt 1 lần)  [Duyệt / Sửa / Dừng ...]
       3. Xử lý với khách  (đánh giá xấu, tranh chấp, trả hàng ảnh hưởng shop) [Đã xử lý]
       4. Chỉ cần xem      (đánh giá tốt có nhắc vấn đề, trả hàng nói về SP/kho) [Đã xem]
   - Hết việc = cả 4 nhóm về 0. Làm nhầm thì "Mở lại" ở mục Đã xong.
   - Giao thiếu từ MỌI nguồn chỉ hiện 1 lần, ở nhóm "Duyệt gửi bù" (thẻ gửi bù).
   - Trang chỉ ghi đúng: acked_at / errlog_status (+ 1 dòng warehouse_error_log khi
     anh bấm Ghi Sổ Kho) / status của resend_cases. Không đổi schema.
   - Cách CSKH đánh giá mức lỗi, nhắn khách... KHÔNG thuộc trang này.
   SỬA 16/12/2026 (chủ shop duyệt): đánh giá xấu theo dõi đủ 2 BƯỚC CHĂM SÓC, Ghi Sổ Kho không làm mất thẻ khi
   chăm chưa xong; Trả hàng chỉ hiện lỗi kho / lỗi sản phẩm; trùng đơn xếp Chat → Đánh giá → Trả hàng; khu riêng
   "Em chưa xử lý được" ở đầu trang. Bảng luật: .claude/shared/hau-mai-so-van-hanh.md mục "CHỐT 16/12/2026".
============================================================================ */

const CSKH_LOOKBACK_DAYS = 45; // đủ cho kỳ "tháng này", tải 1 lần rồi lọc tại chỗ
let cskhRows = null;           // {reviews: [], returns: [], chats: []} — cache sau lần tải đầu

const CSKH_ORDER_URL = {
  tiktok: (o) => 'https://seller-vn.tiktok.com/order/detail?order_no=' + encodeURIComponent(o),
  // Shopee không mở được đơn theo mã chữ (/portal/sale/order/<mã> trả 404 — kiểm 17/11/2026):
  // chi tiết trả hàng cần id số do skill lưu ở cột detail_ref; không có thì mở trang
  // Trả hàng/Hoàn tiền/Hủy (mã đơn vẫn hiện trên thẻ để anh tìm).
  shopee: (o, row) => row && row.detail_ref
    ? 'https://banhang.shopee.vn/portal/sale/return/' + encodeURIComponent(row.detail_ref)
    : 'https://banhang.shopee.vn/portal/sale/returnrefundcancel',
};
const CSKH_REVIEW_URL = {
  tiktok: 'https://seller-vn.tiktok.com/product/rating?shop_region=VN',
  shopee: 'https://banhang.shopee.vn/portal/shop/rating',
};

function cskhPlatName(p){ return p === 'shopee' ? 'Shopee' : 'TikTok'; }

// "Hôm nay" / "Hôm qua" đọc nhanh hơn ngày tháng, phần còn lại giữ dd/mm/yyyy
function cskhWhen(dateStr){
  if (!dateStr) return '';
  const today = cskhToday();
  const yest = new Date(today); yest.setDate(yest.getDate() - 1);
  if (dateStr === cskhDateKey(today)) return 'Hôm nay';
  if (dateStr === cskhDateKey(yest)) return 'Hôm qua';
  return fmtDMY(dateStr) || dateStr;
}

function cskhToday(){
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function cskhDateKey(d){
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Khoảng ngày của từng kỳ, trả về [from, to] dạng 'YYYY-MM-DD' (bao gồm cả 2 đầu)
function cskhRange(period){
  const today = cskhToday();
  if (period === 'day') return [cskhDateKey(today), cskhDateKey(today)];
  if (period === 'yesterday'){
    const y = new Date(today); y.setDate(y.getDate() - 1);
    return [cskhDateKey(y), cskhDateKey(y)];
  }
  if (period === 'week'){
    const from = new Date(today); from.setDate(from.getDate() - 6);
    return [cskhDateKey(from), cskhDateKey(today)];
  }
  const from = new Date(today.getFullYear(), today.getMonth(), 1);
  return [cskhDateKey(from), cskhDateKey(today)];
}

function cskhInRange(dateStr, range){
  return dateStr && dateStr >= range[0] && dateStr <= range[1];
}


// ------------------------------------------------------------------ tải ------
// Tab Hậu mãi nhạy thời gian (có nút duyệt gửi bù) → LUÔN tải lại khi mở tab.
async function cskhLoadRows(){
  const from = new Date(cskhToday()); from.setDate(from.getDate() - CSKH_LOOKBACK_DAYS);
  const since = cskhDateKey(from);
  // Nguồn chat: bảng chưa tạo thì coi như rỗng.
  const chatsP = sbFetch('cskh_chat_errors?select=*&chat_date=gte.' + since + '&order=chat_date.desc&limit=2000').catch(() => []);
  const resendP = resendLoadRows().catch(() => []);
  // Danh sách GỌN của MỌI phiếu gửi bù (không giới hạn ngày) chỉ để biết đơn giao thiếu nào đã có phiếu.
  // Sửa 04/12/2026: resendLoadRows chỉ tải phiếu đang mở + phiếu tạo trong 14 ngày, nên phiếu đã gửi bù
  // xong từ lâu (vlbd_aivri #5, _ciara07_ #7) và phiếu đã huỷ vì sàn hoàn tiền (obe9hvmo5o #8,
  // shun.lai2910 #21) bị coi là "chưa có phiếu" → thẻ đỏ "Giao thiếu nhưng chưa có phiếu gửi bù" treo
  // mãi dù case đã xử lý xong, chủ shop tưởng máy chưa làm.
  // (29/12/2026) lấy thêm created_at để tab Thống kê đếm "Lỗi kho · giao thiếu" trên MỌI phiếu
  // trong kỳ (trước đây đếm trên danh sách 14 ngày nên kỳ "Tháng này" thiếu và tự tụt dần).
  const resendAllP = sbFetchAll('resend_cases?select=id,platform,orig_order_code,status,created_at&order=id.asc').catch(() => []);
  // Mã vận đơn ĐÃ có dòng lỗi trong Sổ Kho (luồng gửi bù tự ghi khi xong, hoặc anh/nhân viên ghi tay).
  // Thẻ nào trùng mã thì coi như đã ghi (dup), không bắt anh bấm lại (sửa 04/12/2026, case _ciara07_ #56).
  const errCodesP = sbFetchAll('warehouse_error_log?select=code&order=id.asc').catch(() => []);
  const [reviews, returns] = await Promise.all([
    sbFetch('cskh_reviews?select=*&review_date=gte.' + since + '&order=review_date.desc&limit=2000'),
    sbFetch('cskh_returns?select=*&request_date=gte.' + since + '&order=request_date.desc&limit=2000'),
  ]);
  const chatsAll = (await chatsP) || [];
  // chatsAll (29/12/2026): MỌI dòng chat, kể cả đổi size thường + góp ý — chỉ khối Insight của tab Thống kê dùng.
  cskhRows = { reviews: reviews || [], returns: returns || [], chats: chatsAll.filter(cskhChatDangHien), chatsAll, resend: (await resendP) || [], resendAll: (await resendAllP) || [],
    errCodes: new Set(((await errCodesP) || []).map(r => String(r.code || '')).filter(Boolean)) };
  return cskhRows;
}

// --------------------------------------------------------- gom theo ĐƠN ------
const CSKH_ERRKIND = {
  giao_nham:    { etype: 'kho_van',  dreason: 'giao_nham',    label: 'giao nhầm' },
  san_pham_loi: { etype: 'san_pham', dreason: 'san_pham_loi', label: 'lỗi sản phẩm' },
  // giao thiếu: bình thường luồng gửi bù tự ghi khi xong; nút trên PHIẾU gửi bù dùng cho case lạ không gửi bù được (17/12/2026)
  giao_thieu:   { etype: 'kho_van',  dreason: 'giao_thieu',   label: 'giao thiếu' },
};
// Nhãn danh mục → loại lỗi Sổ Kho: thẻ chỉ hiện 1 NÚT ghi sổ là loại web cho là đúng nhất (chủ shop chốt 17/12/2026, lần 3:
// "ghi sổ kho thì hiển thị riêng cái em cho là đúng nhất thôi"), kèm "khác…" nhỏ để đổi loại khi đoán sai.
const CSKH_CAT_TO_ERR = { kho_thieu: 'giao_thieu', kho_nham: 'giao_nham', kho_goi: 'giao_nham', sp_rach: 'san_pham_loi', sp_ban: 'san_pham_loi', sp_phukien: 'san_pham_loi', sp_khac: 'san_pham_loi' };
function cskhBestKind(c){
  if (c.suggest && CSKH_ERRKIND[c.suggest.row.shop_error_kind]) return c.suggest.row.shop_error_kind;
  for (const k of cskhCatKeys(c)) if (CSKH_CAT_TO_ERR[k]) return CSKH_CAT_TO_ERR[k];
  return '';
}
function cskhAskKind(){
  const a = window.prompt('Loại lỗi ghi Sổ Kho?\n1 = giao thiếu · 2 = giao nhầm · 3 = lỗi sản phẩm', '');
  return { 1: 'giao_thieu', 2: 'giao_nham', 3: 'san_pham_loi' }[String(a || '').trim()] || '';
}
// (29/12/2026, chủ shop chốt) Đổi size THÔNG THƯỜNG (task đã hướng dẫn khách đổi xong, không cần chủ shop)
// KHÔNG phải lỗi → không hiện ở tab Hậu mãi và không đếm vào ô "Lỗi báo qua chat" của tab Thống kê.
// Chỉ đẩy lên case đổi size ĐẶC BIỆT có vấn đề = task đã gắn cờ needs_action. Trước đó T12 đếm 107, lỗi thật 44.
// (29/12/2026) case_type 'gop_y' = khách chỉ góp ý về sản phẩm/dịch vụ, không đòi gì → KHÔNG phải case hậu mãi,
// chỉ nuôi khối Insight (xem .claude/shared/insight-khach-hang.md).
// (30/12/2026) 'hoi_truoc_mua' = câu khách HỎI TRƯỚC KHI MUA cho thấy nhu cầu / nỗi lo ("có hình Doraemon không",
// "nam mặc được không") — cũng chỉ nuôi khối Insight.
function cskhChatDangHien(r){ return !(r && (r.case_type === 'gop_y' || r.case_type === 'hoi_truoc_mua' || (r.case_type === 'doi_size' && !r.needs_action))); }
const CSKH_TBL_LIST = { cskh_returns: 'returns', cskh_reviews: 'reviews', cskh_chat_errors: 'chats' };
const CSKH_SRC_LABEL = { cskh_returns: 'trả hàng', cskh_reviews: 'đánh giá', cskh_chat_errors: 'chat' };

// Tên loại việc hiện trên thẻ (ưu tiên loại lỗi, rồi action_type do CSKH gắn)
const CSKH_TYPE_LABEL = {
  giao_nham: 'Lỗi kho · giao nhầm', giao_thieu: 'Lỗi kho · giao thiếu', san_pham_loi: 'Lỗi sản phẩm',
  danh_gia_xau: 'Đánh giá 1–3★', danh_gia_van_de: 'Đánh giá 4–5★ có nhắc vấn đề',
  tra_hang_anh_huong_shop: 'Trả hàng ảnh hưởng shop', tra_hang_noi_dung_sp_kho: 'Trả hàng nói về SP / kho',
  lien_he_khach: 'Anh tự nhắn khách', tranh_chap: 'Tranh chấp / khiếu nại',
  // case_type của dòng chat (cột mới 22/11/2026) — loại hậu mãi không phải lỗi shop
  doi_size: 'Đổi size / đổi mẫu', tra_hang_hoan_tien: 'Trả hàng hoàn tiền', hoan_tien_giu_hang: 'Đòi hoàn tiền giữ hàng',
  khac: 'Hậu mãi khác',
};
// action_type chỉ cần "xem" (không có việc gì phải làm với khách)
const CSKH_VIEW_ONLY = new Set(['danh_gia_van_de', 'tra_hang_noi_dung_sp_kho']);
const CSKH_ERR_FINAL = new Set(['written', 'dismissed', 'dup']);

function cskhCaseKey(plat, order, tbl, id){
  return order ? (plat + '|' + order) : (plat + '|~' + tbl + id);
}

// ---- VÒNG ĐỜI 1 CASE (chốt 22/11/2026 — chủ shop: "case xong thì 3 ngày sau biến mất, có nút Xong
//      bấm là biến mất luôn; phải chạy ổn định") ------------------------------------------------------
// Web TỰ TÍNH lúc mở trang, không cần task nào chạy để "dọn" → không có job dọn thì không có gì để kẹt.
//   ĐANG MỞ   → hiện ở 1 trong các nhóm việc.
//   XONG      → vào "Vừa xong" CSKH_HIDE_DAYS ngày rồi tự ẩn. Xong khi 1 trong 3:
//               (a) anh bấm Xong / Ghi Sổ Kho / Không phải lỗi shop   (acked_at, errlog_status)
//               (b) task ghi bước cuối [xong]                          (dòng ▸ cuối)
//               (c) im lặng CSKH_HIDE_DAYS ngày mà KHÔNG phải đang chờ anh (khách không phản hồi, thẻ chỉ xem)
//   KHÔNG BAO GIỜ TỰ ẨN (chỉ anh đóng được): đề xuất ghi lỗi Sổ Kho, giao thiếu chưa có phiếu gửi bù,
//               tranh chấp, "anh tự nhắn khách", bước cuối [chờ anh]; phiếu gửi bù chưa done (quy tắc 21/11).
//   TỰ MỞ LẠI: sau khi đã đóng mà task ghi thêm bước mới (khách nhắn lại) → thẻ quay lại danh sách.
// Bảng tiêu chí đầy đủ: .claude/shared/hau-mai-so-van-hanh.md
const CSKH_HIDE_DAYS = 3;
const CSKH_DAY_MS = 86400000;
const CSKH_STUCK_H = { 'đang làm': 1, 'chờ khách': 24 };       // quá mốc này thì thẻ nhảy lên nhóm "cần anh"
const CSKH_OWNER_ONLY = new Set(['tranh_chap', 'lien_he_khach']); // action_type chỉ anh đóng được

// ---- 2 BƯỚC CHĂM SÓC ĐÁNH GIÁ XẤU (chốt 16/12/2026) ------------------------------------------------
// Bước 1: nhắn hỏi lý do trong chat của sàn. Bước 2 (chỉ TikTok): khách im > 24h thì nhắn TikTok cá nhân
// (skill review-followup-tiktok-dm, lượt 08h/20h). Shopee không có bước 2. Tính theo ĐƠN vì 1 đơn nhiều sản phẩm
// có nhiều dòng đánh giá mà task chỉ ghi tiến độ ở 1 dòng. Web tự suy từ message_note/messaged_at, không cần cột mới.
const CSKH_CARE_WAIT_H = 24;      // khách im quá mốc này sau bước cuối → coi như chăm xong phần của shop
const CSKH_STEP2_LATE_H = 40;     // 24h + tối đa 12h tới lượt 08h/20h + 4h dư; quá mốc mà chưa nhắn = sót
function cskhIsBadReview(r){
  if (r.action_type === 'danh_gia_van_de') return false;             // 4–5★ có nhắc vấn đề: không nhắn khách
  return (r.stars != null && r.stars <= 3) || ['danh_gia_xau', 'khieu_nai_cho_bang_chung'].includes(r.action_type);
}
function cskhCare(rows){
  const bad = rows.filter(cskhIsBadReview);
  if (!bad.length) return null;
  const note = bad.map(r => r.message_note || '').join('\n');
  const ev = bad.reduce((a, r) => a.concat(cskhProgressParse(r.message_note)), []).sort((a, b) => a.at - b.at);
  const last = ev.length ? ev[ev.length - 1] : null;
  const now = Date.now(), H = 3600000;
  const replied = /khách\s+đã\s+(phản hồi|trả lời)/i.test(note);
  // bước 1
  const sent = bad.map(r => r.messaged_at).filter(Boolean).map(t => new Date(t).getTime()).sort((a, b) => a - b)[0] || 0;
  const s1 = sent ? { st: 'ok', at: sent }
    : /đã nhắn (mẫu|tin 3)/i.test(note) && !/không nhắn mẫu/i.test(note) ? { st: 'ok', at: ev.length ? ev[0].at.getTime() : 0 }
    : /không nhắn|trong chat|thread đã/i.test(note) ? { st: 'skip', at: 0, why: 'shop đã trao đổi với khách từ trước' }
    : { st: 'miss', at: 0 };
  // bước 2
  let s2 = null;
  if (bad[0].platform === 'tiktok'){
    const dm = ev.filter(e => /TikTok cá nhân/i.test(e.text));
    const ok = dm.find(e => /^đã nhắn TikTok cá nhân/i.test(e.text));
    if (ok) s2 = { st: 'ok', at: ok.at.getTime(), id: (/@(\S+)/.exec(ok.text) || [])[1] || '' };
    else if (dm.length) s2 = { st: 'fail', at: dm[dm.length - 1].at.getTime(), why: dm[dm.length - 1].text };
    else if (replied || s1.st === 'skip') s2 = { st: 'skip', at: 0, why: replied ? 'khách đã trả lời ở bước 1' : s1.why };
    else s2 = { st: 'wait', at: 0, due: s1.at ? s1.at + CSKH_CARE_WAIT_H * H : 0, late: !!s1.at && now - s1.at > CSKH_STEP2_LATE_H * H };
  }
  const stepsOk = s1.st !== 'miss' && !(s2 && s2.st === 'wait');
  const lastAt = Math.max(s1.at, s2 ? s2.at : 0, last ? last.at.getTime() : 0);
  const fixed = !!last && last.state === 'xong';
  const silent = stepsOk && !replied && !fixed && now - lastAt >= CSKH_CARE_WAIT_H * H;
  const talking = replied && !fixed;                                  // khách đã trả lời, việc chưa khép
  const done = fixed || silent;
  return { ev, last, s1, s2, stepsOk, replied, fixed, silent, talking, done, lastAt, doneAt: silent ? lastAt + CSKH_CARE_WAIT_H * H : lastAt };
}

// TRẢ HÀNG chỉ hiện case liên quan lỗi kho / lỗi sản phẩm (chốt 16/12/2026). Đổi ý, đặt sai size, đổi địa chỉ, chưa nhận
// được hàng... không lên khu này (kể cả đang tranh chấp); số liệu tab Thống kê vẫn đếm đủ. Lý do khách CHỌN hay sai
// (chọn "Đổi ý" mà ghi "quần bị rách") nên soi cả lời khách ghi và nhãn task đã gắn.
const CSKH_RET_FAULT_RE = /gửi sai|sai sản phẩm|sai hàng|thiếu|rách|có lỗ|bẩn|vết ố|hư hỏng|bị lỗi|hàng lỗi|không hoạt động|trầy|xước|nứt|chất lượng kém|khác với mô tả|không khớp với mô tả/i;
const CSKH_RET_NOTE_RE = /(giao|gửi|ship|đóng)( cho)?( em| e| mình| m| tôi)? (nhầm|sai|lộn|thiếu)|bị thiếu|thiếu hàng|không đúng mẫu|không đúng màu|rách|thủng|lủng|(bung|tuột|sứt|đứt|bục) chỉ|bong chỉ|hàng lỗi|bị lỗi|lỗi (may|vải|đường may)|bẩn|vết ố|bị ố|phai màu|ra màu|hỏng/i;
function cskhReturnIsFault(r){
  if (r.shop_error_kind || ['suggest', 'written', 'dup', 'owned_resend'].includes(r.errlog_status)) return true;
  if (r.action_type === 'tra_hang_noi_dung_sp_kho') return true;
  return CSKH_RET_FAULT_RE.test(r.reason || '') || CSKH_RET_NOTE_RE.test(r.customer_note || '');
}

// Biến 1 dòng (đánh giá/trả hàng/chat) thành bản ghi trạng thái chung
// ctx = { resendOrders, care: Map(đơn → cskhCare), written: Set(đơn đã ghi Sổ Kho) }
function cskhRowInfo(tbl, row, ctx){
  const resendOrders = ctx.resendOrders;
  const oKey = cskhCaseKey(row.platform, row.order_code, tbl, row.id);
  const kind = tbl === 'cskh_reviews' ? 'review' : tbl === 'cskh_returns' ? 'return' : 'chat';
  const date = kind === 'review' ? row.review_date : kind === 'return' ? row.request_date : row.chat_date;
  const now = Date.now();
  // Bảng chat chỉ có acked_at / progress_note / needs_action sau khi chạy phần "22/11/2026" của
  // scripts/cskh-tables.sql. Chưa chạy thì các cột này undefined → chat chạy đúng như cũ.
  const hasAckCol = 'acked_at' in row;
  const note = kind === 'chat' ? row.progress_note : row.message_note;
  const ev = cskhProgressParse(note);
  const last = ev.length ? ev[ev.length - 1] : null;
  const ackedRaw = hasAckCol && !!row.acked_at;
  const ackedAt = ackedRaw ? new Date(row.acked_at).getTime() : 0;
  // đã đóng mà task ghi bước mới sau đó (khách nhắn lại) → tự mở lại
  const reopened = ackedRaw && !!last && last.state !== 'xong' && last.at.getTime() > ackedAt + 60000;
  const acked = ackedRaw && !reopened;
  const st0 = row.errlog_status || 'none';
  const inSoKho = !!row.errlog_code && !!cskhRows.errCodes && cskhRows.errCodes.has(String(row.errlog_code));
  const st = inSoKho && (st0 === 'suggest' || st0 === 'owned_resend') ? 'dup' : st0;
  const isMissing = row.shop_error_kind === 'giao_thieu' || st === 'owned_resend';
  const resendOwns = isMissing && !!row.order_code && resendOrders.has(row.platform + '|' + row.order_code);
  const xongLine = !!last && last.state === 'xong' && kind !== 'review';   // đánh giá: [xong] của task không đóng thẻ
  // chờ anh quyết ghi lỗi Sổ Kho (chat không có acked_at → chỉ dựa errlog_status)
  const pendErr = st === 'suggest' && !acked && !resendOwns;
  const pendErrOk = pendErr && !!CSKH_ERRKIND[row.shop_error_kind] && !!row.errlog_code;
  // chờ anh bấm Xong ([xong] do task ghi thì coi như xong, kể cả khi task quên tắt needs_action)
  const pendAck = !!row.needs_action && !acked && !resendOwns && !xongLine;
  // giao thiếu nhưng CHƯA có phiếu gửi bù (không để bị bỏ lửng)
  const pendOrphan = st === 'owned_resend' && !resendOwns && !acked;
  // task đang xử lý / chờ khách / chờ anh — có dòng tiến độ, chưa tới [xong]
  const track = !!last && !xongLine && last.state !== 'xong' && !acked && !resendOwns;
  // đánh giá task đã báo [xong] nhưng anh chưa bấm → vẫn là thẻ mở (chỉ xem)
  const reviewKeep = kind === 'review' && !!last && last.state === 'xong' && !acked && !resendOwns;
  // đánh giá xấu: chưa chăm xong 2 bước thì vẫn là thẻ mở, kể cả khi đã Ghi Sổ Kho; đã ghi rồi VÀ chăm xong → rời (16/12/2026)
  const care = kind === 'review' && cskhIsBadReview(row) ? ctx.care.get(oKey) || null : null;
  const careOpen = !!care && !care.done && !acked && !resendOwns;
  const ledgerDone = kind === 'review' && ctx.written.has(oKey) && (!care || care.done);
  const hrs = last ? (now - last.at.getTime()) / 3600000 : 0;
  const stuck = care ? !acked && ((!!care.s2 && !!care.s2.late) || care.s1.st === 'miss' || (care.talking && hrs >= 24))
    : track && !!CSKH_STUCK_H[last.state] && hrs >= CSKH_STUCK_H[last.state];
  // Chủ shop chốt 22/11/2026 (tối): (1) ĐÁNH GIÁ chỉ ẩn khi anh bấm Xong — không tự ẩn, kể cả task ghi [xong];
  // (2) TRẢ HÀNG cần xử lý với khách thì phải NHẮN KHÁCH XONG mới bắt đầu tính 3 ngày.
  const messaged = !!row.messaged_at || /^\s*đã nhắn/i.test(row.message_note || '');
  const ownerOnly = kind === 'review';
  const needMsg = kind === 'return' && pendAck && !CSKH_VIEW_ONLY.has(row.action_type) && !messaged;
  const waitsOwner = pendErr || pendOrphan || (pendAck && CSKH_OWNER_ONLY.has(row.action_type))
    || (track && last.state === 'chờ anh') || ownerOnly || needMsg;
  // lần cuối có gì đó xảy ra với dòng này
  const dayEnd = date ? Math.min(now, new Date(date + 'T23:59:59').getTime()) : 0;
  const lastAct = Math.max(dayEnd, row.messaged_at ? new Date(row.messaged_at).getTime() : 0,
    row.created_at ? new Date(row.created_at).getTime() : 0, last ? last.at.getTime() : 0, reopened ? 0 : ackedAt,
    ...cskhReqParse(note).map(q => q.moAt));   // khách mở yêu cầu mới trên sàn = có chuyện mới
  // yêu cầu trả hàng / hoàn tiền trên sàn (dòng ⚑, 17/12/2026): có "Chỉ hoàn tiền" thì luôn thành thẻ để vào khu riêng
  // (cskhReqMerge: cùng 1 yêu cầu ghi 2 lần mở → đóng thì chỉ tính dòng đóng; q.auto = không phải khách giữ hàng đòi tiền, 24/12/2026)
  const reqs = cskhReqMerge([note]);
  const refundOnly = reqs.some(q => q.yc === 'chi_hoan_tien' && !q.auto);
  const reqOpen = cskhReqOpen(reqs);
  const refundLive = refundOnly && !acked && cskhRefundZone(reqs);
  const isFault = kind !== 'return' || cskhReturnIsFault(row) || refundOnly;      // trả hàng không do lỗi kho/SP → không thành thẻ
  const live = isFault && !ledgerDone && (pendErr || pendAck || pendOrphan || track || reviewKeep || careOpen || refundLive);
  // (c); thẻ Chỉ hoàn tiền đã đóng ở lại đủ 7 ngày như khu của nó hứa, đang mở thì không tự ẩn
  const autoHide = live && !waitsOwner && !(refundOnly && reqOpen) && (now - lastAct) >= (refundLive ? CSKH_REFUND_ZONE_DAYS : CSKH_HIDE_DAYS) * CSKH_DAY_MS;
  const open = live && !autoHide;
  const final = isFault && (CSKH_ERR_FINAL.has(st) || acked || xongLine || autoHide || ledgerDone);
  // việc task KHÔNG tự xử lý được (bước cuối [chờ anh], tranh chấp, anh phải tự nhắn) → khu riêng đầu trang (16/12/2026).
  // Riêng "không nhắn được TikTok cá nhân" không tính: khách chưa hỏi gì, thẻ ở lại khu Đánh giá.
  const blocked = open && ((track && last.state === 'chờ anh' && !(care && care.s2 && care.s2.st === 'fail' && !care.replied))
    || (pendAck && CSKH_OWNER_ONLY.has(row.action_type)));
  let doneAt = 0, doneWhy = '';
  if (!open && final){
    if (acked){ doneAt = ackedAt; doneWhy = 'anh bấm Xong'; }
    else if (ledgerDone){ doneAt = care ? care.doneAt : lastAct; doneWhy = 'đã ghi Sổ Kho + chăm khách xong'; }
    else if (autoHide){ doneAt = lastAct; doneWhy = 'tự ẩn: ' + CSKH_HIDE_DAYS + ' ngày không có gì mới'; }
    else if (xongLine){ doneAt = last.at.getTime(); doneWhy = 'task báo xong'; }
    else { doneAt = lastAct; doneWhy = ''; }
  }
  return { tbl, row, kind, date, st, acked, ackedRaw, resendOwns, ev, last, hasAckCol, care, isFault, blocked, reqs,
    pendErr, pendErrOk, pendAck, pendOrphan, track, stuck, waitsOwner, needMsg, ownerOnly, lastAct, open, final, doneAt, doneWhy };
}

function cskhBuildCases(){
  const rs = cskhRows.resend || [];
  // Đơn giao thiếu ĐÃ CÓ phiếu gửi bù ở bất kỳ trạng thái nào (đang mở / đã gửi xong / đã huỷ vì sàn hoàn
  // tiền) → việc nằm ở phiếu, không dựng thêm thẻ "chưa có phiếu gửi bù" (sửa 04/12/2026, xem cskhLoadRows).
  const resendOrders = new Set([...rs, ...(cskhRows.resendAll || [])].map(r => r.platform + '|' + r.orig_order_code));
  const ctx = { resendOrders, care: new Map(), written: new Set() };
  const byOrder = new Map();
  cskhRows.reviews.forEach(r => { const k = cskhCaseKey(r.platform, r.order_code, 'cskh_reviews', r.id); if (!byOrder.has(k)) byOrder.set(k, []); byOrder.get(k).push(r); });
  byOrder.forEach((rows, k) => ctx.care.set(k, cskhCare(rows)));
  Object.entries(CSKH_TBL_LIST).forEach(([tbl, list]) => cskhRows[list].forEach(r => {
    if (['written', 'dup'].includes(r.errlog_status)) ctx.written.add(cskhCaseKey(r.platform, r.order_code, tbl, r.id));
  }));
  const infos = [];
  cskhRows.reviews.forEach(r => infos.push(cskhRowInfo('cskh_reviews', r, ctx)));
  cskhRows.returns.forEach(r => infos.push(cskhRowInfo('cskh_returns', r, ctx)));
  cskhRows.chats.forEach(r => infos.push(cskhRowInfo('cskh_chat_errors', r, ctx)));
  // đơn đang có phiếu gửi bù mở → thẻ của đơn gộp vào phiếu đó, không ra thẻ thứ 2 (16/12/2026)
  const rg = resendGroups(rs);
  const tickets = new Set([...rg.need, ...rg.running].map(r => r.platform + '|' + r.orig_order_code));
  const map = new Map();
  infos.forEach(i => {
    if (i.resendOwns) return; // giao thiếu đã có phiếu gửi bù → chỉ hiện ở nhóm "Duyệt gửi bù"
    // dòng không cần ai làm gì (đã nhắn xong, không cờ) thì không thành thẻ
    if (!i.open && !i.final) return;
    const key = cskhCaseKey(i.row.platform, i.row.order_code, i.tbl, i.row.id);
    if (!map.has(key)) map.set(key, { key, platform: i.row.platform, order: i.row.order_code || '', customer: '', infos: [] });
    map.get(key).infos.push(i);
  });
  const cases = [...map.values()];
  cases.forEach(c => {
    c.customer = (c.infos.find(i => i.row.customer) || { row: {} }).row.customer || '';
    c.dates = c.infos.map(i => i.date).filter(Boolean).sort();
    c.firstDate = c.dates[0] || '';
    c.lastDate = c.dates[c.dates.length - 1] || '';
    const open = c.infos.filter(i => i.open);
    c.open = open.length > 0;
    const ghi = open.some(i => i.pendErrOk);
    const needClient = open.some(i => i.blocked || (i.care ? i.stuck || i.care.done : i.pendAck && !CSKH_VIEW_ONLY.has(i.row.action_type)) || i.pendOrphan
      || (i.pendErr && !i.pendErrOk) || (i.track && (i.last.state === 'chờ anh' || i.stuck)));
    const tracking = open.some(i => i.track || (i.care && !i.care.done));
    c.section = !c.open ? 'done' : ghi ? 'ghi' : needClient ? 'xu_ly' : tracking ? 'theo_doi' : 'xem';
    // KHU VỰC theo nguồn: 1 đơn chỉ nằm ở 1 khu, ưu tiên Chat → Đánh giá → Trả hàng (chốt 16/12/2026, thay cho thứ tự
    // Chat → Trả hàng → Đánh giá ngày 22/11). Thẻ vẫn ghi đủ "1 trả hàng + 1 chat". Việc task không tự xử lý được → khu 'need'.
    const src = open.length ? open : c.infos;
    c.reqs = cskhReqMerge(c.infos.map(i => i.kind === 'chat' ? i.row.progress_note : i.row.message_note));
    c.area = open.some(i => i.blocked) ? 'need' : cskhRefundZone(c.reqs) ? 'refund'
      : src.some(i => i.kind === 'chat') ? 'chat' : src.some(i => i.kind === 'review') ? 'review' : 'return';
    c.inTicket = c.open && tickets.has(c.key);
    c.care = (open.find(i => i.care) || {}).care || null;
    c.needMsg = open.some(i => i.needMsg);
    c.ownerOnly = open.length > 0 && open.every(i => i.ownerOnly && !i.pendErr && !(i.track && i.last.state === 'chờ anh'));
    c.suggest = open.find(i => i.pendErr && CSKH_ERRKIND[i.row.shop_error_kind]) || null;
    c.stuck = open.some(i => i.stuck);
    c.waitsOwner = open.some(i => i.waitsOwner);
    // còn mấy ngày nữa thì tự ẩn (chỉ tính khi không có dòng nào đang chờ anh)
    c.lastAct = Math.max(0, ...c.infos.map(i => i.lastAct));
    if (!c.open){
      c.doneAt = Math.max(0, ...c.infos.map(i => i.doneAt));
      c.doneWhy = (c.infos.slice().sort((a, b) => b.doneAt - a.doneAt)[0] || {}).doneWhy || '';
      c.hidden = (Date.now() - c.doneAt) >= CSKH_HIDE_DAYS * CSKH_DAY_MS;
    }
  });
  return cases;
}

// ------------------------------------------------------------- thẻ 1 đơn -----
function cskhCaseTypes(c){
  const out = [];
  c.infos.forEach(i => {
    const k = i.row.shop_error_kind, a = i.row.action_type, ct = i.row.case_type;
    const t = (k && CSKH_TYPE_LABEL[k]) || (ct && CSKH_TYPE_LABEL[ct]) || (a && CSKH_TYPE_LABEL[a])
      || (i.kind === 'review' && i.track ? 'Đánh giá 1–3★' : i.pendAck ? 'Cần xem' : '');
    if (t && !out.includes(t)) out.push(t);
  });
  return out;
}

function cskhCaseSources(c){
  const n = { review: 0, return: 0, chat: 0 };
  c.infos.forEach(i => { n[i.kind]++; });
  return [n.review ? n.review + ' đánh giá' : '', n.return ? n.return + ' trả hàng' : '', n.chat ? n.chat + ' chat' : '']
    .filter(Boolean).join(' + ');
}

function cskhCaseSnippet(c){
  for (const i of c.infos){ if (i.kind === 'chat' && i.row.evidence) return 'Khách nói: ' + i.row.evidence + (i.row.has_photo ? ' · 📷 đã có ảnh' : ' · chưa có ảnh'); }
  for (const i of c.infos){ if (i.kind === 'return'){ const t = i.row.customer_note || i.row.action_note || i.row.reason; if (t) return (i.row.customer_note ? 'Khách ghi: “' + t + '”' : t); } }
  for (const i of c.infos){ if (i.kind === 'review'){ const t = i.row.content || i.row.action_note; if (t) return t; } }
  for (const i of c.infos){ if (i.row.errlog_reason) return i.row.errlog_reason; }
  return '';
}

function cskhCaseLinks(c){
  let h = '';
  const withDetail = c.infos.find(i => i.row.detail_ref) || c.infos[0];
  if (c.order && CSKH_ORDER_URL[c.platform])
    h += `<a class="lnk" href="${CSKH_ORDER_URL[c.platform](c.order, withDetail && withDetail.row)}" target="_blank" rel="noopener">↗ Mở đơn</a>`;
  if (c.infos.some(i => i.kind === 'review'))
    h += `<a class="lnk" href="${CSKH_REVIEW_URL[c.platform] || CSKH_REVIEW_URL.tiktok}" target="_blank" rel="noopener">↗ Đánh giá</a>`;
  const chat = c.infos.find(i => i.kind === 'chat' && i.row.chat_url);
  if (chat) h += `<a class="lnk" href="${esc(chat.row.chat_url)}" target="_blank" rel="noopener">↗ Mở chat</a>`;
  return h;
}

function cskhAgeHtml(c){
  if (!c.firstDate) return '';
  const days = Math.round((cskhToday() - new Date(c.firstDate + 'T00:00:00')) / 86400000);
  const age = days <= 0 ? '<span class="when">Hôm nay</span>'
    : '<span class="when' + (days >= 2 ? ' hm-old' : '') + '">' + (days === 1 ? 'Hôm qua' : 'tồn ' + days + ' ngày') + '</span>';
  return age + cskhHideHintHtml(c);
}

// Nói rõ thẻ này sẽ tự ẩn khi nào, hay phải chờ anh — để không ai phải đoán vì sao thẻ còn/mất
function cskhHideHintHtml(c){
  if (!c.open) return '';
  if (c.needMsg) return '<span class="hm-hint stay" title="Trả hàng ảnh hưởng shop: nhắn khách xong mới tính 3 ngày">chưa nhắn khách · không tự ẩn</span>';
  if (c.care && !c.care.done && cskhIsDecided(c)) return '<span class="hm-hint stay" title="Đã ghi lỗi vào Sổ Kho, nhưng chưa chăm khách xong nên thẻ ở lại">ở lại tới khi chăm khách xong</span>';
  if (c.ownerOnly) return '<span class="hm-hint stay" title="Đánh giá chỉ ẩn khi anh bấm Xong">chỉ ẩn khi anh bấm Xong</span>';
  if (c.waitsOwner) return '<span class="hm-hint stay" title="Việc này chỉ anh quyết được nên không tự ẩn">chờ anh · không tự ẩn</span>';
  if (c.area === 'refund' && cskhReqOpen(c.reqs)) return '<span class="hm-hint stay" title="Yêu cầu trên sàn còn mở thì thẻ ở lại">sàn đang mở · không tự ẩn</span>';
  const left = Math.max(1, Math.ceil((c.area === 'refund' ? CSKH_REFUND_ZONE_DAYS : CSKH_HIDE_DAYS) - (Date.now() - c.lastAct) / CSKH_DAY_MS));
  return '<span class="hm-hint" title="Không có gì mới thì thẻ tự ẩn; khách nhắn lại thì thẻ tự quay lại">tự ẩn sau ' + left + ' ngày</span>';
}

// ---- TIẾN ĐỘ XỬ LÝ (chốt 21/11/2026) -------------------------------------------------------------
// Task ghi mỗi bước thành 1 dòng bắt đầu bằng "▸ " vào cột text SẴN CÓ (resend_cases.owner_note,
// cskh_reviews.message_note) — không cần đổi schema DB. Định dạng 1 dòng:
//   ▸ 21/11 10:34 · [chờ khách] Đã gửi tin xác minh — chờ khách xác nhận
// Nhãn trạng thái: [đang làm] (task đang xử lý) · [chờ khách] · [chờ anh] · [xong].
// Dòng CUỐI = bước hiện tại. Quá mốc (chờ khách ≥ 4h, đang làm ≥ 1h) thì web hiện ⚠ "đứng ở bước này N giờ".
// Chi tiết cách ghi: .claude/shared/tien-do-xu-ly.md
const CSKH_PROG_RE = /^▸\s*(\d{1,2})\/(\d{1,2})\s+(\d{1,2}):(\d{2})\s*·\s*\[([^\]]+)\]\s*(.*)$/;
function cskhProgressParse(text){
  const out = [];
  String(text || '').split('\n').forEach(l => {
    const m = CSKH_PROG_RE.exec(l.trim());
    if (!m) return;
    const now = new Date(); let y = now.getFullYear();
    let d = new Date(y, +m[2] - 1, +m[1], +m[3], +m[4]);
    if (d.getTime() - now.getTime() > 86400000) d = new Date(y - 1, +m[2] - 1, +m[1], +m[3], +m[4]);
    out.push({ at: d, label: m[1] + '/' + m[2] + ' ' + m[3].padStart(2, '0') + ':' + m[4], state: m[5].trim().toLowerCase(), text: m[6] });
  });
  out.sort((a, b) => a.at - b.at);   // task có lúc chèn dòng mới lên đầu → luôn xếp theo giờ, dòng cuối = bước hiện tại
  return out;
}
function cskhProgressStripped(text){
  return String(text || '').split('\n').filter(l => !/^\s*[▸☑⚑✎✚]/.test(l)).join(' ').trim();
}

// ---- YÊU CẦU TRẢ HÀNG / HOÀN TIỀN TRÊN SÀN = dòng ⚑ (chốt 17/12/2026, case an.le2k7 #30 + thaiung000 #27) ----------
// Chủ shop: "cần lưu ý trạng thái trả hàng đang đóng hay mở, nếu đã từng có thì hiển thị đã mở và đóng khi nào, hiện tại ra sao".
// Task ghi 1 dòng cho MỖI yêu cầu khách bấm trên sàn, vào cột text sẵn có (resend_cases.owner_note, cskh_returns.message_note):
//   ⚑ hoantien=1 yc=chi_hoan_tien tt=mo mo=15/12 21:33 dong= tien=297160 sl=2 thieu=1 han=18/12 08:00 huong=tra_hang ghi=...
//   yc: chi_hoan_tien | tra_hang_hoan_tien · tt: mo (đang mở) | dong (đã đóng / khách rút / bị từ chối) | hoan_xong (sàn đã hoàn tiền)
//   tien = số tiền yêu cầu · sl = số SP trong yêu cầu · thieu = số SP thực thiếu → sl≠thieu là "số tiền yêu cầu SAI với thực tế"
//   han = giờ sàn tự duyệt nếu shop không phản hồi · huong=tra_hang = khách muốn trả cả đơn, KHÔNG tư vấn đổi nữa
// Dòng `⚑ hoantien=1` kiểu cũ (không có yc=) vẫn hiểu là "có 1 yêu cầu đang mở, chưa rõ loại". Cùng 1 yêu cầu ghi nhiều lần
// (lúc mở, lúc đóng) → dòng có trạng thái muộn hơn thắng. Bảng luật: .claude/shared/hau-mai-so-van-hanh.md mục 17/12/2026.
const CSKH_REQ_LABEL = { chi_hoan_tien: 'Chỉ hoàn tiền', tra_hang_hoan_tien: 'Trả hàng và hoàn tiền' };
// "CHỈ HOÀN TIỀN" GIẢ (chủ shop báo 24/12/2026, đã mở Seller Center đối chiếu từng đơn): sàn cũng xếp vào "chỉ hoàn tiền" 2 loại không
// có khách nào giữ hàng đòi tiền → không thành thẻ, không vào khu "Chỉ hoàn tiền", không chặn gửi bù, không đếm ở Thống kê:
//   koc = hàng mẫu KOC đủ tiêu chí, TikTok tự hoàn (ghi=hang-mau-KOC)
//   huy = Shopee "Hoàn tiền ngay" số tiền ₫0: khách huỷ khi kiện chưa giao tới, kiện quay về shop (ghi=huy-giao, hoặc tien=0,
//         hoặc ghi chú cũ "đơn hủy trước giao"). Hoàn tiền ngay có số tiền thật (> 0) vẫn là chỉ hoàn tiền.
const CSKH_REQ_AUTO = { koc: 'Hàng mẫu KOC đủ tiêu chí, sàn tự hoàn tiền', huy: 'Khách huỷ trước khi nhận hàng, kiện quay về shop' };
function cskhReqAuto(kv, text){
  if (kv.yc !== 'chi_hoan_tien') return '';
  if (/hang-?mau/i.test(kv.ghi || '')) return 'koc';
  const tien = String(kv.tien || '').replace(/\D/g, '');
  if (/huy-?(truoc-?)?giao/i.test(kv.ghi || '') || (tien && +tien === 0)) return 'huy';
  return !tien && /đơn (hủy|huỷ) trước (khi )?giao/i.test(text) ? 'huy' : '';
}
const CSKH_REQ_STATE = { mo: 'ĐANG MỞ', dong: 'đã đóng', hoan_xong: 'đã hoàn tiền xong' };
function cskhReqTime(s){
  const m = /^(\d{1,2})\/(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(String(s || '').trim());
  if (!m) return 0;
  const now = new Date(); let d = new Date(now.getFullYear(), +m[2] - 1, +m[1], +(m[3] || 0), +(m[4] || 0));
  if (d.getTime() - now.getTime() > 86400000) d = new Date(now.getFullYear() - 1, +m[2] - 1, +m[1], +(m[3] || 0), +(m[4] || 0));
  return d.getTime();
}
function cskhReqParse(text){
  const out = [];
  String(text || '').split('\n').forEach(l => {
    if (!/^\s*⚑/.test(l)) return;
    const kv = {};
    const re = /(\w+)=((?:(?!\s+\w+=).)*)/g; let m;   // giá trị có thể chứa khoảng trắng (mo=15/12 21:33) → bắt tới trước " key=" kế tiếp
    while ((m = re.exec(l))) kv[m[1]] = m[2].trim();
    if (!kv.yc){ if (kv.hoantien === '1') out.push({ yc: '', tt: 'mo', legacy: true, moAt: 0, mo: '', dong: '', raw: l.trim() }); return; }
    out.push({ yc: kv.yc, tt: kv.tt || 'mo', mo: kv.mo || '', dong: kv.dong || '', tien: +String(kv.tien || '').replace(/\D/g, '') || 0,
      sl: +kv.sl || 0, thieu: kv.thieu ? +kv.thieu : null, han: kv.han || '', huong: kv.huong || '', ghi: kv.ghi || '', auto: cskhReqAuto(kv, String(text || '')), moAt: cskhReqTime(kv.mo), raw: l.trim() });
  });
  // đã có dòng ghi rõ loại (yc=) thì bỏ dòng `⚑ hoantien=1` kiểu cũ của cùng ghi chú — kẻo 1 yêu cầu đã đóng vẫn bị coi là mở
  const typed = out.some(q => q.yc);
  return out.filter(q => !typed || !q.legacy).sort((a, b) => a.moAt - b.moAt);
}
function cskhReqMerge(texts){
  const seen = new Map();
  texts.forEach(t => cskhReqParse(t).forEach(q => {
    const k = q.yc + '|' + q.mo, o = seen.get(k);
    if (!o || (o.tt === 'mo' && q.tt !== 'mo')) seen.set(k, q);
  }));
  const all = [...seen.values()], typed = all.some(q => q.yc);
  return all.filter(q => !typed || !q.legacy).sort((a, b) => a.moAt - b.moAt);
}
function cskhReqOpen(reqs){ return reqs.some(q => q.tt === 'mo' && !q.auto); }
// KHU "CHỈ HOÀN TIỀN" (chủ shop yêu cầu 17/12/2026: "lấy toàn bộ các case chỉ hoàn tiền để ra 1 khu riêng"): yêu cầu MỚI NHẤT của
// đơn là Chỉ hoàn tiền và đang mở, hoặc mới đóng / hoàn xong trong 7 ngày. Đơn có yêu cầu Trả hàng và hoàn tiền mới hơn
// (thaiung000: Chỉ hoàn tiền đã đóng, rồi mở Trả hàng và hoàn tiền) thì vẫn xếp Chat → Đánh giá → Trả hàng như thường.
const CSKH_REFUND_ZONE_DAYS = 7;
function cskhRefundZone(reqs){
  const last = reqs.filter(q => q.yc && !q.auto).slice(-1)[0];
  if (!last || last.yc !== 'chi_hoan_tien') return false;
  if (last.tt === 'mo') return true;
  const t = cskhReqTime(last.dong) || last.moAt;
  return !!t && Date.now() - t < CSKH_REFUND_ZONE_DAYS * CSKH_DAY_MS;
}
function cskhFmtVnd(n){ return n ? n.toLocaleString('vi-VN') + 'đ' : ''; }
// Dòng trạng thái từng yêu cầu: loại · mở/đóng khi nào · hiện tại ra sao · số tiền có khớp thực tế không · hạn sàn tự duyệt
function cskhReqHtml(reqs){
  if (!reqs || !reqs.length) return '';
  const rows = reqs.slice().reverse().map(q => {
    if (q.legacy) return '<div class="hm-req open">🟠 <b>Có yêu cầu hoàn tiền / trả hàng trên sàn</b> (dòng cũ, task chưa ghi loại + trạng thái) — kiểm trên sàn trước khi duyệt gửi bù</div>';
    if (q.auto) return '<div class="hm-req">⚪ <b>' + esc(CSKH_REQ_AUTO[q.auto]) + '</b>' + (q.mo ? ' · ' + esc(q.mo) : '') + (q.tien ? ' · ' + cskhFmtVnd(q.tien) : '') + '</div>';
    const open = q.tt === 'mo', hanAt = cskhReqTime(q.han);
    let s = (open ? '🟠 ' : q.tt === 'hoan_xong' ? '🟢 ' : '⚪ ') + '<b>' + esc(CSKH_REQ_LABEL[q.yc] || q.yc) + ' · ' + esc(CSKH_REQ_STATE[q.tt] || q.tt) + '</b>';
    if (q.mo) s += ' · mở ' + esc(q.mo);
    if (q.dong) s += ' · đóng ' + esc(q.dong);
    if (q.tien) s += ' · ' + cskhFmtVnd(q.tien) + (q.sl ? ' cho ' + q.sl + ' SP' : '');
    if (q.ghi) s += ' · ' + esc(q.ghi.replace(/-/g, ' '));
    // chỉ so khi khách báo THIẾU hàng (thieu ≥ 1); thieu=0 = đơn không phải giao thiếu, không có gì để so (sửa 24/12/2026)
    if (q.sl && q.thieu > 0 && q.sl !== q.thieu) s += ' · <span class="rs-bad">⚠ SAI VỚI THỰC TẾ: yêu cầu ' + q.sl + ' SP, thực thiếu ' + q.thieu + '</span>';
    if (open && hanAt) s += hanAt < Date.now() ? ' · <span class="rs-bad">⚠ quá hạn ' + esc(q.han) + ' — sàn có thể đã tự duyệt</span>'
      : ' · <span class="rs-bad">sàn tự duyệt lúc ' + esc(q.han) + '</span>';
    if (q.huong === 'tra_hang') s += ' · <span class="tag why">→ tư vấn TRẢ cả đơn, không đổi · hàng về kho sẽ thiếu'
      + (q.sl && q.thieu > 0 ? ' (lệnh ' + q.sl + ' SP, về ' + (q.sl - q.thieu) + ')' : '') + '</span>';
    return '<div class="hm-req' + (open ? ' open' : '') + '">' + s + '</div>';
  });
  return '<div class="hm-reqs">' + rows.join('') + '</div>';
}

// ---- DANH MỤC VẤN ĐỀ HẬU MÃI (đề xuất 17/12/2026, CHỜ CHỦ SHOP DUYỆT) ------------------------------------------------
// Chủ shop: "thêm danh mục các vấn đề chia theo các mục trong hậu mãi, để anh nhìn là rõ case này thuộc gì". 1 thẻ nhiều nhãn.
// Bảng gốc + lý do: .claude/shared/hau-mai-danh-muc-van-de.md — anh sửa tên/nhóm thì sửa cả 2 chỗ.
const CSKH_CATALOG = {
  kho_thieu: ['kho', 'Lỗi kho · Giao thiếu'], kho_nham: ['kho', 'Lỗi kho · Giao nhầm'], kho_goi: ['kho', 'Lỗi kho · Đóng gói hỏng'], kho_cham: ['kho', 'Vận chuyển · Giao chậm / thất lạc'],
  sp_rach: ['sp', 'Lỗi SP · Rách / tuột chỉ'], sp_ban: ['sp', 'Lỗi SP · Bẩn / ố / phai màu'], sp_phukien: ['sp', 'Lỗi SP · Thiếu dây rút / tag'], sp_khac: ['sp', 'Lỗi SP · Khác mô tả / chất lượng kém'],
  khach_size: ['khach', 'Khách đổi · Đổi size'], khach_mau: ['khach', 'Khách đổi · Đổi mẫu / màu'], khach_doiy: ['khach', 'Khách đổi · Đổi ý / đặt nhầm'], khach_tracadon: ['khach', 'Khách đổi · Trả cả đơn để đặt lại'],
  san_chihoan: ['san', 'Yêu cầu sàn · Chỉ hoàn tiền'], san_trahang: ['san', 'Yêu cầu sàn · Trả hàng và hoàn tiền'], san_doihoan: ['san', 'Yêu cầu sàn · Đòi hoàn tiền giữ hàng'], san_tranhchap: ['san', 'Yêu cầu sàn · Tranh chấp / khiếu nại'],
  dg_xau: ['dg', 'Đánh giá · 1–3★'], dg_vande: ['dg', 'Đánh giá · 4–5★ có vấn đề'],
  khac: ['khac', 'Khác · Chưa phân loại'],
};
// Đoán nhãn từ lý do sàn / lời khách (thứ tự = ưu tiên; chỉ lấy nhãn đầu tiên khớp cho mỗi đoạn chữ)
const CSKH_CAT_REASON = [
  [/dây rút|thiếu tag|thiếu mác/i, 'sp_phukien'], [/thiếu/i, 'kho_thieu'], [/gửi sai|sai sản phẩm|sai hàng|không đúng (mẫu|màu)|giao nhầm|gửi nhầm/i, 'kho_nham'],
  [/rách|có lỗ|thủng|lủng|(bung|tuột|sứt|đứt|bục|bong) chỉ|trầy|xước|nứt/i, 'sp_rach'], [/bẩn|vết ố|bị ố|phai màu|ra màu/i, 'sp_ban'],
  [/hư hỏng|bị lỗi|hàng lỗi|không hoạt động|chất lượng kém|khác với mô tả|không khớp với mô tả/i, 'sp_khac'],
  [/móp|ướt|bẹp|vỡ hộp/i, 'kho_goi'], [/chưa nhận được|không nhận được|không giao đúng hạn|giao chậm/i, 'kho_cham'],
  [/đặt sai kích cỡ|kích thước|đổi size|sai size/i, 'khach_size'], [/màu sắc|đổi mẫu|đổi màu/i, 'khach_mau'], [/đổi ý|không còn nhu cầu|đặt nhầm|đặt sai/i, 'khach_doiy'],
];
function cskhCatFromText(t){ for (const [re, k] of CSKH_CAT_REASON) if (re.test(t || '')) return k; return ''; }
// c: thẻ đơn (có thể null khi chỉ có phiếu gửi bù) · ticket: true nếu đơn có phiếu gửi bù (= giao thiếu)
// Nhãn của MỘT dòng nguồn (1 kênh): ưu tiên mã task đã gắn, rồi mới đoán từ lý do sàn / lời khách
function cskhCatKeysRow(i){
  const ks = new Set(), r = i.row;
  const K = { giao_thieu: 'kho_thieu', giao_nham: 'kho_nham' };
  const T = { doi_size: 'khach_size', tra_hang_hoan_tien: 'san_trahang', hoan_tien_giu_hang: 'san_doihoan' };
  if (K[r.shop_error_kind]) ks.add(K[r.shop_error_kind]);
  if (r.shop_error_kind === 'san_pham_loi'){ const k = cskhCatFromText([r.errlog_reason, r.evidence, r.customer_note, r.content].join(' ')); ks.add(k && k.startsWith('sp_') ? k : 'sp_khac'); }
  if (T[r.case_type]) ks.add(T[r.case_type]);
  if (r.action_type === 'tranh_chap') ks.add('san_tranhchap');
  if (r.action_type === 'danh_gia_van_de') ks.add('dg_vande');
  if (i.kind === 'review' && cskhIsBadReview(r)) ks.add('dg_xau');
  if (i.kind === 'return'){ const a = cskhCatFromText(r.reason), b = cskhCatFromText(r.customer_note); if (a) ks.add(a); if (b) ks.add(b); }
  if (i.kind === 'chat' && !r.shop_error_kind && !r.case_type){ const a = cskhCatFromText(r.evidence); if (a) ks.add(a); }
  if (i.kind === 'review' && !ks.size){ const a = cskhCatFromText(r.content); if (a) ks.add(a); }
  (i.reqs || []).forEach(q => { if (q.yc === 'chi_hoan_tien' && !q.auto) ks.add('san_chihoan'); if (q.yc === 'tra_hang_hoan_tien') ks.add('san_trahang'); if (q.huong === 'tra_hang') ks.add('khach_tracadon'); });
  if (ks.has('sp_khac') && [...ks].some(k => k.startsWith('sp_') && k !== 'sp_khac')) ks.delete('sp_khac');
  if (!ks.size) ks.add('khac');
  return [...ks];
}
// Lý do chi tiết theo đúng lời khách báo trên kênh đó (chủ shop chốt 17/12/2026: "ghi cụ thể lý do dựa trên tin nhắn thực tế")
function cskhIssueDetail(i){
  const r = i.row, cut = (t) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > 220 ? t.slice(0, 217) + '…' : t; };
  if (i.kind === 'chat') return cut(r.evidence ? 'Khách nói: ' + r.evidence.replace(/^khách (nói|nhắn|báo)\s*:?\s*/i, '') : r.errlog_reason || '');
  if (i.kind === 'return') return cut((r.customer_note ? 'Khách ghi: “' + r.customer_note + '”' : '') + (r.reason ? (r.customer_note ? ' · lý do sàn: ' : 'Lý do sàn: ') + r.reason : '') + (r.action_note && !r.customer_note ? ' · ' + r.action_note : ''));
  return cut((r.stars != null ? r.stars + '★ ' : '') + (r.content ? '“' + r.content + '”' : r.action_note || ''));
}
// KHỐI "VẤN ĐỀ THEO KÊNH" trong thẻ (chủ shop chốt 17/12/2026: danh mục nằm trong thẻ của 3 kênh Chat / Đánh giá / Trả hàng,
// mỗi kênh ghi mục + lý do chi tiết theo tin khách). ticketRow: phiếu gửi bù của đơn (nếu có) → thêm dòng kênh "Gửi bù".
function cskhIssuesHtml(c, ticketRow){
  const NAME = { chat: 'Chat', review: 'Đánh giá', return: 'Trả hàng' };
  const seen = new Set(), rows = [];   // ticketRow: không thêm dòng riêng nữa (17/12 lần 3) — chip "Giao thiếu" nằm trên dòng "Thiếu: …" của phiếu
  (c ? c.infos.slice().sort((a, b) => ({ chat: 0, review: 1, return: 2 }[a.kind]) - ({ chat: 0, review: 1, return: 2 }[b.kind]) || String(b.date || '').localeCompare(String(a.date || ''))) : []).forEach(i => {
    const ii = Object.assign({}, i, { reqs: cskhReqMerge([i.kind === 'chat' ? i.row.progress_note : i.row.message_note]) });
    const keys = cskhCatKeysRow(ii), detail = cskhIssueDetail(i);
    const sig = i.kind + '|' + keys.join() + '|' + detail;
    if (seen.has(sig)) return; seen.add(sig);
    rows.push('<div class="hm-issue' + (i.open ? '' : ' hm-issue-done') + '"><span class="hm-src">' + NAME[i.kind] + (i.date ? ' ' + esc(cskhWhen(i.date)) : '') + '</span>'
      + cskhCatChips(keys, ii.reqs) + (detail ? '<span class="hm-issue-txt">' + esc(detail) + '</span>' : '') + '</div>');
  });
  return rows.length ? '<div class="hm-issues">' + rows.join('') + '</div>' : '';
}
function cskhCatKeys(c, ticket){
  const ks = new Set();
  if (ticket) ks.add('kho_thieu');
  (c ? c.infos : []).forEach(i => cskhCatKeysRow(i).forEach(k => { if (k !== 'khac') ks.add(k); }));
  ((c && c.reqs) || []).forEach(q => {
    if (q.yc === 'chi_hoan_tien' && !q.auto) ks.add('san_chihoan');
    if (q.yc === 'tra_hang_hoan_tien') ks.add('san_trahang');
    if (q.huong === 'tra_hang') ks.add('khach_tracadon');
  });
  if (ks.has('sp_khac') && [...ks].some(k => k.startsWith('sp_') && k !== 'sp_khac')) ks.delete('sp_khac');
  if (!ks.size) ks.add('khac');
  return [...ks];
}
function cskhCatText(keys){ return keys.map(k => (CSKH_CATALOG[k] || CSKH_CATALOG.khac)[1]).join(' · '); }
function cskhCatChips(keys, reqs){
  const st = (k) => {   // yêu cầu sàn: ghi luôn đang mở / đã đóng lên nhãn
    const yc = k === 'san_chihoan' ? 'chi_hoan_tien' : k === 'san_trahang' ? 'tra_hang_hoan_tien' : '';
    const q = yc ? (reqs || []).filter(x => x.yc === yc).slice(-1)[0] : null;
    return q ? ' (' + (CSKH_REQ_STATE[q.tt] || q.tt).toLowerCase() + ')' : '';
  };
  return keys.map(k => { const d = CSKH_CATALOG[k] || CSKH_CATALOG.khac;
    return '<span class="tag cat cat-' + d[0] + '" title="Danh mục vấn đề hậu mãi (đề xuất 17/12/2026, chờ anh duyệt)">' + esc(d[1] + st(k)) + '</span>'; }).join('');
}
function cskhHistoryHtml(ev){
  return '';   // 17/12/2026: chủ shop bỏ phần "Lịch sử N bước" cho thẻ gọn — bước hiện tại là đủ
  // eslint-disable-next-line no-unreachable
  const seen = new Set();
  const l = ev.filter(e => { const k = e.label + e.state + e.text; return !seen.has(k) && seen.add(k); });
  return l.length > 1 ? '<details class="hm-fold"><summary>Lịch sử ' + l.length + ' bước</summary><div class="rs-sub">'
    + l.reverse().map(e => esc(e.label) + ' · [' + esc(e.state) + '] ' + esc(e.text)).join('<br>') + '</div></details>' : '';
}

// 2 bước chăm sóc đánh giá xấu: nhìn là biết bước nào đã nhắn, bước nào chưa, vì sao (16/12/2026)
function cskhStamp(t){
  const d = new Date(t), p = n => String(n).padStart(2, '0');
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function cskhCareHtml(care, plat){
  const step = (n, name, cls, txt) => '<div class="hm-step ' + cls + '"><b>Bước ' + n + ' · ' + name + '</b> ' + txt + '</div>';
  const a = care.s1, b = care.s2;
  let h = a.st === 'ok' ? step(1, plat === 'shopee' ? 'Chat Shopee' : 'TikTok Shop', 'ok', '✓ đã nhắn' + (a.at ? ' ' + cskhStamp(a.at) : ''))
    : a.st === 'skip' ? step(1, plat === 'shopee' ? 'Chat Shopee' : 'TikTok Shop', 'skip', '– ' + esc(a.why))
    : step(1, plat === 'shopee' ? 'Chat Shopee' : 'TikTok Shop', 'bad', '⚠ chưa nhắn khách');
  if (b) h += b.st === 'ok' ? step(2, 'TikTok cá nhân', 'ok', '✓ đã nhắn ' + cskhStamp(b.at) + (b.id ? ' @' + esc(b.id) : ''))
    : b.st === 'fail' ? step(2, 'TikTok cá nhân', 'bad', '✗ ' + esc(b.why))
    : b.st === 'skip' ? step(2, 'TikTok cá nhân', 'skip', '– không cần, ' + esc(b.why))
    : b.late ? step(2, 'TikTok cá nhân', 'bad', '⚠ chưa nhắn, quá hạn — lượt 08h/20h kế tiếp sẽ nhắn')
    : step(2, 'TikTok cá nhân', 'wait', '⏳ chưa nhắn' + (b.due ? ' — khách im tới ' + cskhStamp(b.due) + ' thì nhắn ở lượt 08h/20h kế tiếp' : ''));
  const days = Math.floor((Date.now() - care.lastAt) / CSKH_DAY_MS);
  const ago = days >= 1 ? days + ' ngày' : Math.max(0, Math.floor((Date.now() - care.lastAt) / 3600000)) + ' giờ';
  let now = '';
  if (care.fixed) now = '<div class="rs-sub"><b>✓ ' + esc(care.last.text) + '</b></div>';
  else if (care.talking) now = '<div class="rs-sub' + (days >= 1 ? ' rs-bad' : '') + '"><b>💬 Khách đã trả lời:</b> ' + esc(care.last ? care.last.text : '')
    + ' <span class="rs-faint">(' + cskhStamp(care.lastAt) + ')</span>' + (days >= 1 ? ' · <b>⚠ đứng ' + ago + '</b>' : '') + '</div>';
  else if (care.silent) now = '<div class="rs-sub"><b>👉 Đã làm đủ bước, khách im ' + ago + '</b> — chờ anh: ghi lỗi Sổ Kho hoặc bấm Xong.</div>';
  else if (care.stepsOk) now = '<div class="rs-sub">⏳ Vừa nhắn ' + ago + ' trước, đang chờ khách trả lời.</div>';
  return '<div class="hm-steps">' + h + '</div>' + now + cskhHistoryHtml(care.ev);
}

function cskhProgressHtml(text, closed){
  const ev = cskhProgressParse(text);
  if (!ev.length) return '<div class="rs-sub rs-faint">Tiến độ: chưa có cập nhật (task chưa ghi bước nào).</div>';
  const last = ev[ev.length - 1];
  const hrs = (Date.now() - last.at.getTime()) / 3600000;
  const limit = last.state === 'chờ khách' ? 4 : last.state === 'đang làm' ? 1 : 0;
  const stuck = !closed && limit && hrs >= limit;
  const icon = { 'đang làm': '⚙', 'chờ khách': '⏳', 'chờ anh': '👉', 'xong': '✓' }[last.state] || '•';
  const head = '<div class="rs-sub' + (stuck ? ' rs-bad' : '') + '"><b>Tiến độ:</b> ' + icon + ' ' + esc(last.text)
    + ' <span class="rs-faint">(' + esc(last.label) + ', ' + esc(last.state) + ')</span>'
    + (stuck ? ' · <b>⚠ đứng ở bước này ' + Math.floor(hrs) + ' giờ — anh vào xử lý</b>' : '') + '</div>';
  return head + cskhHistoryHtml(ev);
}

// Đánh giá xấu (1–3★) đã nhắn khách: hiện tình trạng "khách chưa phản hồi sau Nh" (chốt 21/11/2026,
// mốc 4h). Task CSKH inbox thêm chữ "khách đã phản hồi" vào message_note khi khách trả lời.
const CSKH_REPLY_WAIT_H = 4;
function cskhReplyHtml(c){
  if (c.care){
    // chat / trả hàng cùng đơn còn việc đang chạy thì hiện thêm bước của nó phía trên
    const other = c.infos.filter(i => i.open && i.kind !== 'review' && i.ev.length).sort((a, b) => b.last.at - a.last.at)[0];
    return (other ? cskhProgressHtml(other.kind === 'chat' ? other.row.progress_note : other.row.message_note, false) : '') + cskhCareHtml(c.care, c.platform);
  }
  // dòng nào có nhật ký ▸ thì hiện bước hiện tại + lịch sử (ưu tiên dòng đang mở, mới nhất)
  const pg = c.infos.filter(i => i.ev.length).sort((a, b) => (b.open - a.open) || (b.last.at - a.last.at))[0];
  if (pg) return cskhProgressHtml(pg.kind === 'chat' ? pg.row.progress_note : pg.row.message_note, !pg.open);
  const rv =c.infos.find(i => i.kind === 'review' && i.row.action_type === 'danh_gia_xau' && i.row.messaged_at);
  if (!rv) return '';
  const at = new Date(rv.row.messaged_at);
  const hh = at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + at.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  if (cskhProgressParse(rv.row.message_note).length) return cskhProgressHtml(rv.row.message_note, false);
  if (/khách đã phản hồi/i.test(rv.row.message_note || ''))
    return '<div class="rs-sub">Đã nhắn khách ' + hh + ' · <b>khách đã phản hồi</b> — anh mở chat xem.</div>';
  const hrs = (Date.now() - at.getTime()) / 3600000;
  return hrs >= CSKH_REPLY_WAIT_H
    ? '<div class="rs-sub rs-bad">⚠ Đã nhắn khách ' + hh + ', <b>khách chưa phản hồi</b> sau ' + Math.floor(hrs) + ' giờ — anh vào xử lý.</div>'
    : '<div class="rs-sub">Đã nhắn khách ' + hh + ' · đang chờ khách phản hồi (mốc ' + CSKH_REPLY_WAIT_H + ' giờ).</div>';
}

function cskhIsDecided(c){ return c.infos.some(i => CSKH_ERR_FINAL.has(i.st) && i.st !== 'dismissed'); }

// asExtra=true: đơn này đang có phiếu gửi bù mở → chỉ trả phần ruột + nút để nhét vào thẻ phiếu (1 đơn 1 thẻ)
function cskhCaseCardHtml(c, asExtra){
  const plat = cskhPlatName(c.platform);
  const types = '';   // 17/12/2026: nhãn danh mục không còn ở đầu thẻ — nằm trong khối vấn đề theo kênh (cskhIssuesHtml)
  const snip = cskhCaseSnippet(c);
  const reqHtml = cskhReqHtml(c.reqs);
  const issues = cskhIssuesHtml(c, null);
  const orphan = c.infos.some(i => i.pendOrphan)
    ? '<div class="rs-sub rs-bad">Giao thiếu nhưng chưa có phiếu gửi bù — để task gửi bù thu thập thông tin, hoặc anh tự xử lý rồi bấm Xong.</div>' : '';
  // NÚT (chốt 22/11/2026 tối): mọi thẻ đều có 2 nút Ghi Sổ Kho để ANH tự chọn loại lỗi sau khi tự xác minh —
  // lý do sàn kiểu "Chất lượng kém" không ảnh, không chi tiết thì không ai tự quy lỗi được. Task có đề xuất thì
  // chỉ tô đậm nút đó, quyết vẫn là anh. Xong = đóng thẻ, KHÔNG ghi lỗi.
  const k = esc(c.key);
  const sugKind = c.suggest ? c.suggest.row.shop_error_kind : '';
  const sugLine = c.suggest
    ? '<div class="rs-sub"><b>Đề xuất:</b> ' + esc(CSKH_ERRKIND[sugKind].label) + (c.suggest.row.errlog_reason ? ' — ' + esc(String(c.suggest.row.errlog_reason).slice(0, 160)) : '') + '</div>' : '';
  const decided = cskhIsDecided(c);
  // 17/12/2026 (lần 3): chỉ 1 nút ghi sổ = loại web cho là đúng nhất (task đề xuất > nhãn danh mục), "khác…" để đổi loại
  const best = cskhBestKind(c);
  const wbtn = (kind) => `<button class="${sugKind === kind ? 'btn-errlog' : 'btn-errskip'}" data-hm="write" data-kind="${kind}" data-case="${k}">Sổ Kho: ${esc(CSKH_ERRKIND[kind].label)}</button>`;
  const btns = (decided ? '<span class="rs-faint">✓ Sổ Kho</span>' : (best ? wbtn(best) : '') + `<button class="btn-errskip hm-other" data-hm="writeask" data-case="${k}">${best ? 'khác…' : 'Sổ Kho…'}</button>`)
    + `<button class="btn-ack" data-hm="ack" data-case="${k}">Xong</button>`;
  const noCode = '';
  const code = (c.infos.find(i => i.row.errlog_code) || { row: {} }).row.errlog_code;
  if (asExtra) return `<div class="hm-extra"><div class="rs-sub"><b>Cùng đơn này còn ${esc(cskhCaseSources(c))}:</b></div>${issues}${sugLine}${cskhReplyHtml(c)}<div class="err-foot">${btns}${cskhCaseLinks(c)}</div></div>`;
  return `<div class="fi compact${c.suggest ? ' err' : ''}">
    <div class="fi-line1"><span class="tag ${c.platform === 'shopee' ? 'shopee' : 'tiktok'}">${plat}</span>${types}
      ${c.customer ? '<span class="cust">Khách <b>' + esc(c.customer) + '</b></span>' : ''}
      ${c.order ? '<span class="code">' + esc(c.order) + '</span>' : ''}
      ${code ? '<span class="code" title="mã vận đơn">VĐ ' + esc(code) + '</span>' : ''}${cskhAgeHtml(c)}</div>
    ${issues || '<div class="fi-line2"><span class="hm-src">' + esc(cskhCaseSources(c)) + '</span><span class="snippet">' + esc(snip) + '</span></div>'}
    ${reqHtml}${orphan}${noCode}${sugLine}${cskhReplyHtml(c)}
    <div class="err-foot">${btns}${cskhCaseLinks(c)}</div>
  </div>`;
}

function cskhDoneRowHtml(c){
  const written = c.infos.find(i => i.st === 'written');
  const dismissed = c.infos.find(i => i.st === 'dismissed');
  const dup = c.infos.find(i => i.st === 'dup');
  const ackedAt = c.infos.map(i => i.row.acked_at).filter(Boolean).sort().pop();
  const result = written ? '✓ đã ghi Sổ Kho' + (written.row.errlog_id ? ' #' + written.row.errlog_id : '')
    : dup ? 'Sổ Kho đã có dòng cho mã này'
    : dismissed ? 'không phải lỗi shop'
    : (c.doneWhy || 'đã xử lý') + (ackedAt ? ' ' + new Date(ackedAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : '');
  const canReopen = c.infos.some(i => i.acked);
  const left = Math.ceil(CSKH_HIDE_DAYS - (Date.now() - c.doneAt) / CSKH_DAY_MS);
  const when = c.hidden ? 'xong ' + new Date(c.doneAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
    : 'ẩn sau ' + Math.max(1, left) + ' ngày';
  return `<tr><td class="rs-faint">${esc(when)}</td><td><span class="tag ${c.platform === 'shopee' ? 'shopee' : 'tiktok'}">${cskhPlatName(c.platform)}</span></td>
    <td>${esc(c.customer || '')}<div class="code">${esc(c.order)}</div></td>
    <td>${esc(cskhCatText(cskhCatKeys(c)))}<div class="rs-faint">${esc(cskhCaseSources(c))}</div></td>
    <td>${esc(result)}</td>
    <td>${canReopen ? `<button class="btn-ack" data-hm="reopen" data-case="${esc(c.key)}">Mở lại</button>` : ''}</td></tr>`;
}

// ------------------------------------------------------------- nhóm việc -----
// 3 KHU VỰC theo nguồn (chốt 22/11/2026 tối, thay cho 4 nhóm "ghi / gửi bù / xử lý / xem"): chủ shop không muốn
// 2 khu trùng mục đích, nên KHÔNG còn khu "Ghi lỗi Sổ Kho" riêng — nút ghi lỗi nằm ngay trên từng thẻ.
// Khu 'need' thêm 16/12/2026 (chủ shop: "cần tách 1 số case em chưa xử lý được ra", vd Shopee 2611246P4UX9N2 — khách báo ví
// chưa có tiền hoàn, chưa có mẫu trả lời): mọi thẻ có bước cuối [chờ anh]. Đứng đầu trang, không lẫn vào 3 khu kia.
const CSKH_AREAS = [
  { id: 'need',   title: 'Em chưa xử lý được, cần anh', note: 'khách đang chờ mà em chưa có cách trả lời / không đủ quyền — xử lý xong bấm Xong' },
  // Khu "Chỉ hoàn tiền" (chủ shop yêu cầu 17/12/2026): khách giữ hàng, đòi tiền trên sàn. Còn yêu cầu đang mở thì KHÔNG duyệt gửi bù.
  { id: 'refund', title: 'Chỉ hoàn tiền', note: 'khách giữ hàng, đòi tiền trên sàn — đang mở hoặc vừa đóng trong 7 ngày; không tính mẫu KOC sàn tự hoàn và đơn khách huỷ trước khi nhận' },
  { id: 'chat',   title: 'Chat', note: 'giao thiếu (gửi bù) · giao nhầm · hàng lỗi · đổi size · trả hàng hoàn tiền — task CSKH inbox' },
  { id: 'review', title: 'Đánh giá', note: 'nhắn TikTok Shop → khách im 24h thì nhắn TikTok cá nhân — ghi Sổ Kho rồi vẫn ở lại tới khi chăm khách xong' },
  { id: 'return', title: 'Trả hàng', note: 'chỉ case liên quan lỗi kho / lỗi sản phẩm — nhắn khách xong, 3 ngày không có gì mới thì tự ẩn' },
];
// thứ tự trong 1 khu: việc của anh → task đang theo dõi → chỉ xem; cùng loại thì cũ nhất lên trên
const CSKH_ORDER = { ghi: 0, xu_ly: 1, theo_doi: 2, xem: 3 };

function cskhGroupHtml(title, note, n, inner, empty){
  return '<div class="act-group"><div class="act-head"><b>' + esc(title) + '</b>'
    + (n ? '<span class="act-n">' + fmtInt(n) + '</span>' : '')
    + (note ? '<span class="act-note">' + esc(note) + '</span>' : '') + '</div>'
    + (n ? inner : '<p class="cskh-quiet">' + esc(empty) + '</p>') + '</div>';
}

function cskhRenderMain(){
  const bodyEl = document.getElementById('cskh-body');
  if (!bodyEl || !cskhRows) return;
  const cases = cskhBuildCases();
  const byArea = (id) => cases.filter(c => c.open && !c.inTicket && c.area === id)
    .sort((a, b) => (CSKH_ORDER[a.section] - CSKH_ORDER[b.section]) || (a.firstDate || '').localeCompare(b.firstDate || ''));
  const rg = resendGroups(cskhRows.resend || []);
  rg.need.sort((a, b) => ({ wait_approve_2: 0, wait_approve_1: 1 }[a.status] ?? 2) - ({ wait_approve_2: 0, wait_approve_1: 1 }[b.status] ?? 2));
  // phiếu gửi bù task không tự đi tiếp được (bước cuối [chờ anh] / báo lỗi) cũng vào khu 'need'; phiếu chờ anh duyệt ở lại Chat
  const rsBlocked = (r) => {
    if (['wait_approve_1', 'wait_approve_2'].includes(r.status)) return false;
    const last = resendLastEv(r);
    return !!r.last_error || (!!last && last.state === 'chờ anh');
  };
  // phiếu gửi bù mà yêu cầu mới nhất trên sàn là "Chỉ hoàn tiền" (đang mở / vừa đóng) → khu Chỉ hoàn tiền (17/12/2026, case an.le2k7 #30)
  const rsRefundZone = (r) => cskhRefundZone(cskhReqMerge([r.owner_note]));
  const rsNeed = rg.need.filter(rsBlocked), rsRefund = rg.need.filter(r => !rsBlocked(r) && rsRefundZone(r)), rsChat = rg.need.filter(r => !rsBlocked(r) && !rsRefundZone(r));
  const runRefund = rg.running.filter(rsRefundZone), runChat = rg.running.filter(r => !rsRefundZone(r));
  const ticketCard = (r) => { const c = cases.find(x => x.inTicket && x.key === r.platform + '|' + r.orig_order_code); const ev = cskhProgressParse(r.owner_note);
    const reqs = cskhReqMerge([r.owner_note].concat(c ? c.infos.map(i => i.kind === 'chat' ? i.row.progress_note : i.row.message_note) : []));
    const issues = cskhIssuesHtml(c || null, r);
    return resendCardHtml(r, c ? cskhCaseCardHtml(c, true) : '', rsBlocked(r) ? (r.last_error || ev[ev.length - 1].text) : '', { issues, reqs }); };
  const open = cases.filter(c => c.open && !c.inTicket);
  const mine = open.filter(c => c.section !== 'theo_doi');           // việc CỦA ANH (task đang theo dõi không tính)
  const nArea = (id) => mine.filter(c => c.area === id).length + (id === 'chat' ? rsChat.length : id === 'need' ? rsNeed.length : id === 'refund' ? rsRefund.length : 0);
  const total = mine.length + rg.need.length;
  const nWatch = open.length - mine.length + rg.running.length;
  const nSuggest = open.filter(c => c.suggest).length;
  const lateResend = rg.need.some(r => resendDeadline(r).late);
  const nStuck = open.filter(c => c.stuck).length;

  const parts = CSKH_AREAS.map(a => nArea(a.id) ? a.title + ' ' + nArea(a.id) : '').filter(Boolean);
  const tail = (nSuggest ? ' · <b>' + nSuggest + ' đơn task đề xuất ghi lỗi Sổ Kho</b>' : '')
    + (nWatch ? ' · <span class="rs-faint">' + nWatch + ' case task đang theo dõi</span>' : '')
    + (nStuck ? ' · <b>⚠ ' + nStuck + ' case kẹt quá mốc</b>' : '')
    + (lateResend ? ' · <b>⚠ có phiếu gửi bù sắp quá giờ</b>' : '');
  // Máy quét kẹt = case mới KHÔNG lên sổ → phải to và đỏ, không để chìm ở dòng chữ nhỏ (xem cskhRunStatus)
  const health = cskhHealth.bad
    ? `<div class="hm-banner bad"><b>⚠ Máy quét đang kẹt</b> — case mới có thể CHƯA lên sổ, danh sách dưới đây có thể thiếu. ${esc(cskhHealth.bad)}</div>` : '';
  const banner = health + (total
    ? `<div class="hm-banner warn"><b>Còn ${fmtInt(total)} việc của anh</b> · ${esc(parts.join(' · '))}${tail}</div>`
    : `<div class="hm-banner ok"><b>Không còn việc nào của anh.</b>${tail}</div>`);

  const areaHtml = (a) => {
    const l = byArea(a.id);
    // phiếu gửi bù (giao thiếu từ mọi nguồn) nằm trong khu Chat: cần anh duyệt lên đầu, đang chạy tự động xuống cuối
    const top = a.id === 'chat' ? rsChat : a.id === 'need' ? rsNeed : a.id === 'refund' ? rsRefund : [];
    const post = a.id === 'chat' ? runChat : a.id === 'refund' ? runRefund : [];
    const n = l.length + top.length + post.length;
    if (a.id === 'need' && !n) return '';
    return cskhGroupHtml(a.title, a.note, n, '<div class="feed">' + top.map(ticketCard).join('') + l.map(c => cskhCaseCardHtml(c)).join('') + post.map(ticketCard).join('') + '</div>', 'Không có case nào đang mở.');
  };

  // XONG: 3 ngày đầu nằm ở "Vừa xong" (còn thấy, còn Mở lại được), sau đó xuống "Đã ẩn" (30 ngày, để tra lại)
  const doneAll = cases.filter(c => c.section === 'done').sort((a, b) => b.doneAt - a.doneAt);
  const fresh = doneAll.filter(c => !c.hidden);
  // (29/12/2026) bỏ .slice(0, 60): tiêu đề in số đơn của danh sách ĐÃ CẮT nên ghi "60 đơn" trong khi
  // thật 143, và 83 đơn xong trước đó không tra lại được dù còn trong 30 ngày.
  const hidden = doneAll.filter(c => c.hidden && (Date.now() - c.doneAt) < 30 * CSKH_DAY_MS);
  const rsFresh = rg.closed.filter(r => (Date.now() - new Date(r.updated_at || r.created_at).getTime()) < CSKH_HIDE_DAYS * CSKH_DAY_MS);
  const rsOld = rg.closed.filter(r => !rsFresh.includes(r));
  const doneTable = (list) => '<div class="card"><table class="dtable"><thead><tr><th></th><th></th><th>Khách / mã đơn</th><th>Loại</th><th>Kết quả</th><th></th></tr></thead><tbody>' + list.map(cskhDoneRowHtml).join('') + '</tbody></table></div>';
  const rsTable = (list) => '<div class="sub-label">Gửi bù đã xong / dừng</div><div class="card"><table class="dtable"><thead><tr><th>Khách</th><th>Món</th><th>Mã vận đơn</th><th>Trạng thái</th><th></th></tr></thead><tbody>' + list.map(resendDoneRowHtml).join('') + '</tbody></table></div>';
  const fold = (title, list, rs, empty) => `<details class="hm-fold"><summary>${esc(title)} · ${fmtInt(list.length)} đơn · ${fmtInt(rs.length)} phiếu gửi bù</summary>`
    + (list.length ? doneTable(list) : '<p class="cskh-quiet">' + esc(empty) + '</p>') + (rs.length ? rsTable(rs) : '') + '</details>';
  const doneHtml = fold('Vừa xong — tự ẩn sau ' + CSKH_HIDE_DAYS + ' ngày', fresh, rsFresh, 'Chưa có case nào vừa xong.')
    + fold('Đã ẩn (30 ngày gần đây, để tra lại)', hidden, rsOld, 'Chưa có.');
  bodyEl.innerHTML = banner + CSKH_AREAS.map(areaHtml).join('') + doneHtml;
}

// ---------------------------------------------------- hành động trên thẻ -----
function cskhFindCase(key){ return cskhBuildCases().find(c => c.key === key); }

async function cskhPatchRow(i, body){
  await sbFetch(i.tbl + '?id=eq.' + encodeURIComponent(i.row.id),
    { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
  Object.assign(i.row, body); // cập nhật cache để render lại ngay
}

// Xong: đóng mọi dòng đang mở của đơn này, KHÔNG ghi lỗi (đề xuất của task → 'dismissed').
// keepTrack=true (sau khi Ghi Sổ Kho): dòng task CÒN đang xử lý với khách thì để nguyên — quyết xong lỗi kho
// chưa phải là xong với khách.
async function cskhActAck(c, keepTrack){
  const now = new Date().toISOString();
  for (const i of c.infos){
    if (!i.open) continue;
    // sau khi Ghi Sổ Kho: đánh giá xấu chỉ đóng khi đã chăm xong 2 bước; nguồn khác thì chờ task làm xong với khách
    if (keepTrack && (i.care ? !i.care.done : i.track)) continue;
    const body = {};
    if (i.hasAckCol) body.acked_at = now;
    if (i.pendErr || !i.hasAckCol) body.errlog_status = 'dismissed'; // bảng chat chưa có cột acked_at thì chỉ có cách này
    await cskhPatchRow(i, body);
  }
}

// Mã vận đơn của đơn: lấy từ dòng đã có → bảng hàng hoàn (platform_returns_feed) → hỏi anh.
async function cskhResolveCode(c){
  const have = c.infos.find(i => i.row.errlog_code);
  if (have) return have.row.errlog_code;
  if (c.order){
    try {
      const f = await sbFetch('platform_returns_feed?select=outbound_tracking&order_name=eq.' + encodeURIComponent(c.order) + '&outbound_tracking=not.is.null&limit=1');
      if (f && f[0] && f[0].outbound_tracking) return f[0].outbound_tracking;
    } catch (e){ /* không có bảng / không có dòng → hỏi tay */ }
  }
  const typed = window.prompt('Chưa có mã vận đơn của đơn ' + (c.order || '') + '.\nDán mã vận đơn gốc:', '');
  return typed ? typed.trim() : '';
}

// Ghi Sổ Kho (chốt 22/11/2026 tối): ANH chọn loại lỗi — kindKey = 'giao_nham' (lỗi kho) | 'san_pham_loi' (lỗi sản phẩm).
// 1 dòng warehouse_error_log cho mã vận đơn, dò trùng ngay lúc bấm. Trả về false nếu anh huỷ giữa chừng.
async function cskhActWrite(c, kindKey){
  const kind = CSKH_ERRKIND[kindKey];
  if (!kind) throw new Error('không rõ loại lỗi');
  const open = c.infos.filter(i => i.open);
  // dòng nhận kết quả: ưu tiên dòng task đã đề xuất, rồi trả hàng, đánh giá, chat
  const src = open.find(i => i.pendErr) || open.find(i => i.kind === 'return') || open.find(i => i.kind === 'review') || open[0] || c.infos[0];
  const code = await cskhResolveCode(c);
  if (!code) return false;
  const guess = src.row.errlog_reason || src.row.customer_note || src.row.content || src.row.evidence || src.row.reason || '';
  const reason = window.prompt('Sổ Kho · ' + kind.label + ' · VĐ ' + code + '\nMô tả ngắn:', String(guess).slice(0, 120));
  if (reason === null) return false;
  const dup = await sbFetch('warehouse_error_log?select=id&code=eq.' + encodeURIComponent(code) + '&limit=1');
  let errId, status = 'written';
  if (dup && dup.length){ errId = dup[0].id; status = 'dup'; }
  else {
    const ins = await sbFetch('warehouse_error_log', { method: 'POST', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ code, error_type: kind.etype, detail_reason: kind.dreason, reason: reason.trim() || kind.label }) });
    errId = ins && ins[0] && ins[0].id;
  }
  const now = new Date().toISOString();
  for (const i of c.infos){
    if (i !== src && !(i.open && i.pendErr)) continue;
    const body = { errlog_status: status, errlog_id: errId || null, errlog_code: code, shop_error_kind: kindKey };
    if (reason.trim()) body.errlog_reason = reason.trim();
    // quyết lỗi xong = xử lý xong, TRỪ KHI còn đang làm với khách (đánh giá xấu: chưa đủ 2 bước chăm sóc — sửa 16/12/2026,
    // đơn 587252901909529851 ghi lỗi xong là mất thẻ dù mới nhắn bước 1)
    if (i.hasAckCol && (i.care ? i.care.done : !i.track)) body.acked_at = now;
    await cskhPatchRow(i, body);
  }
  // các dòng còn lại của đơn (vd đánh giá 3★ cùng đơn) cũng coi là xong
  await cskhActAck(cskhFindCase(c.key) || { infos: [] }, true);
  if (status === 'dup') alert('Sổ Kho đã có dòng cho VĐ ' + code + ' (#' + errId + ') — không ghi thêm.');
  return true;
}

async function cskhActReopen(c){
  for (const i of c.infos){
    if (i.acked) await cskhPatchRow(i, { acked_at: null });
  }
}

// Ghi Sổ Kho từ PHIẾU GỬI BÙ (chủ shop yêu cầu 17/12/2026): case lạ không gửi bù được (khách trả cả đơn, khách chuyển sang đòi
// hoàn tiền trên sàn...) vẫn phải tính lỗi. Mã = mã vận đơn gốc của phiếu; không có thì tra platform_returns_feed rồi hỏi anh.
// Chống trùng theo mã. Kết quả ghi thành dòng `✎ sokho=<loại> id=<id> luc=DD/MM HH:MM` vào owner_note (không đổi schema).
async function cskhTicketWrite(row, kindKey){
  const kind = CSKH_ERRKIND[kindKey];
  if (!kind) throw new Error('không rõ loại lỗi');
  const code = await cskhResolveCode({ infos: [{ row: { errlog_code: row.orig_tracking || '' } }], order: row.orig_order_code });
  if (!code) return false;
  const guess = (kindKey === 'giao_thieu' ? 'Giao thiếu ' + (row.item_summary || '') : kind.label) + ' — khách ' + (row.handle || '');
  const reason = window.prompt('Sổ Kho · ' + kind.label + ' · VĐ ' + code + '\nMô tả ngắn:', guess.slice(0, 120));
  if (reason === null) return false;
  const dup = await sbFetch('warehouse_error_log?select=id&code=eq.' + encodeURIComponent(code) + '&limit=1');
  let errId, status = 'written';
  if (dup && dup.length){ errId = dup[0].id; status = 'dup'; }
  else {
    const ins = await sbFetch('warehouse_error_log', { method: 'POST', headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ code, error_type: kind.etype, detail_reason: kind.dreason, reason: reason.trim() || kind.label }) });
    errId = ins && ins[0] && ins[0].id;
  }
  const line = '✎ sokho=' + kindKey + (errId ? ' id=' + errId : '') + ' luc=' + cskhStamp(Date.now()) + (status === 'dup' ? ' (Sổ Kho đã có dòng cho mã này)' : '');
  const note = ((row.owner_note || '') + '\n' + line).trim();
  await sbFetch('resend_cases?id=eq.' + encodeURIComponent(row.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ owner_note: note }) });
  row.owner_note = note;
  if (cskhRows && cskhRows.errCodes) cskhRows.errCodes.add(String(code));
  if (status === 'dup') alert('Sổ Kho đã có dòng cho VĐ ' + code + ' (#' + errId + ') — không ghi thêm.');
  return true;
}

async function cskhHandleHm(btn){
  if (btn.dataset.hm === 'tkwrite' || btn.dataset.hm === 'tkwriteask'){
    const row = (cskhRows.resend || []).find(r => String(r.id) === String(btn.dataset.rid));
    if (!row){ alert('Phiếu này vừa đổi. Em tải lại danh sách.'); return refreshCskh(); }
    const kind = btn.dataset.hm === 'tkwriteask' ? cskhAskKind() : btn.dataset.kind;
    if (!kind) return;
    btn.disabled = true; const old0 = btn.textContent; btn.textContent = 'Đang lưu…';
    try { if (await cskhTicketWrite(row, kind)) cskhRenderMain(); else { btn.disabled = false; btn.textContent = old0; } }
    catch (err){ btn.disabled = false; btn.textContent = old0; alert('Chưa lưu được: ' + err.message); }
    return;
  }
  const c = cskhFindCase(btn.dataset.case);
  if (!c){ alert('Đơn này vừa đổi. Em tải lại danh sách.'); return refreshCskh(); }
  const act = btn.dataset.hm;
  if (act === 'ack' && c.suggest && !confirm('Đóng mà KHÔNG ghi Sổ Kho? (đề xuất: ' + CSKH_ERRKIND[c.suggest.row.shop_error_kind].label + ')')) return;
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Đang lưu…';
  try {
    if (act === 'ack') await cskhActAck(c);
    else if (act === 'write' || act === 'writeask'){
      const kind = act === 'writeask' ? cskhAskKind() : btn.dataset.kind;
      if (!kind || !(await cskhActWrite(c, kind))){ btn.disabled = false; btn.textContent = old; return; }
    }
    else if (act === 'reopen') await cskhActReopen(c);
    cskhRenderMain();
  } catch (err){
    btn.disabled = false; btn.textContent = old;
    alert('Chưa lưu được: ' + err.message);
  }
}

// ------------------------------------------------------------- màn hình ------
function buildCskhScreenHTML(){
  return `
  <div class="topbar">
    <button class="btn-rs edit" id="cskh-reload">Tải lại</button>
    <span class="up-status" id="cskh-updated">Đang tải…</span>
  </div>
  <div id="cskh-body"></div>
  <footer>
    <p><b>Cách dùng:</b> mỗi đơn là 1 thẻ, nằm ở đúng 1 khu (trùng nhiều nguồn thì xếp Chat → Đánh giá → Trả hàng); việc em chưa xử lý được nằm riêng ở đầu trang. Khu <b>Chỉ hoàn tiền</b> gom mọi đơn khách bấm "Chỉ hoàn tiền" trên sàn (đang mở hoặc vừa đóng 7 ngày), trừ hàng mẫu KOC sàn tự hoàn và đơn khách huỷ trước khi nhận hàng; mỗi thẻ ghi rõ yêu cầu mở / đóng khi nào, số tiền có khớp thực tế không — <b>còn yêu cầu đang mở thì không duyệt gửi bù</b>, task nhờ khách rút trước. Nhãn màu trên thẻ là <b>danh mục vấn đề</b> (lỗi kho / lỗi SP / khách đổi / yêu cầu sàn / đánh giá — bản đề xuất 17/12, anh duyệt thì chốt). Phiếu gửi bù cũng có nút <b>Sổ Kho: giao thiếu</b> cho case lạ không gửi bù được. Muốn dừng / sửa món một phiếu thì nhắn em (nút Sửa món / Dừng đã bỏ 17/12 vì gần như không dùng). Bấm <b>Xong</b> là thẻ rời danh sách ngay (không ghi lỗi). Xác minh thấy lỗi của shop thì bấm nút <b>Sổ Kho: …</b> (web đã chọn sẵn loại lỗi hợp nhất; sai thì bấm <b>khác…</b>). Thẻ Chat và Trả hàng tự ẩn sau 3 ngày không có gì mới (trả hàng: tính từ lúc đã nhắn khách); thẻ Đánh giá chỉ ẩn khi anh bấm Xong, hoặc đã ghi Sổ Kho và chăm khách đủ bước. Trả hàng chỉ hiện case liên quan lỗi kho / lỗi sản phẩm. Khách nhắn lại thì thẻ tự quay lại. Bấm nhầm thì mở "Vừa xong" → <b>Mở lại</b>.</p>
    <p><b>Nguồn:</b> skill <code>review-return-check</code> (08:00 &amp; 20:00: đánh giá + trả hàng), task CSKH inbox (chat: lỗi kho / lỗi SP / giao thiếu → gửi bù) chạy trên PC trực. Trang không tự vào sàn; nút "Ghi Sổ Kho" ghi 1 dòng vào <code>warehouse_error_log</code>, chống trùng theo mã vận đơn.</p>
    <p><b>Giao thiếu</b> từ chat / đánh giá / trả hàng đều quy về 1 phiếu gửi bù: đủ thông tin là em tự tạo đơn SPX, anh xem PDF + kết quả đối chiếu rồi duyệt <b>1 lần</b>, bấm xong đơn vào Sổ Kho luôn. Bảng gửi bù không lưu SĐT/địa chỉ đầy đủ — bản đầy đủ ở tin Telegram.</p>
  </footer>`;
}

// Giờ quét gần nhất + cảnh báo nếu quá lâu (lịch 08:00/20:00 → tối đa 12h giữa 2 lượt)
const cskhHealth = { bad: '' };   // khác rỗng = lượt quét gần nhất bị chặn / quá 14 giờ chưa quét
async function cskhRunStatus(){
  let last = null, blocked = '';
  try {
    const run = await sbFetch('cskh_run_log?select=ran_at,status,note&order=ran_at.desc&limit=1');
    if (run && run[0]){ last = new Date(run[0].ran_at); if (run[0].status !== 'ok') blocked = run[0].note || 'lượt gần nhất bị chặn'; }
  } catch (e){ /* chưa có bảng */ }
  if (!last) return 'Chưa có dữ liệu lượt quét · skill tự chạy 08:00 & 20:00 trên PC trực';
  const hours = (Date.now() - last.getTime()) / 3600000;
  cskhHealth.bad = hours > 14 ? 'Đã ' + Math.floor(hours) + ' giờ chưa quét đánh giá/trả hàng — kiểm tra PC trực.'
    : blocked ? 'Lượt quét gần nhất bị chặn: ' + (blocked.length > 160 ? blocked.slice(0, 160) + '…' : blocked) : '';
  return 'Quét đánh giá/trả hàng lúc ' + last.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
    + (hours > 14 ? ' · ⚠ đã ' + Math.floor(hours) + ' giờ chưa quét — kiểm tra PC trực' : '')
    + (blocked ? ' · ⚠ ' + (blocked.length > 110 ? blocked.slice(0, 110) + '…' : blocked) : '');
}

async function refreshCskh(){
  const statusEl = document.getElementById('cskh-updated');
  const bodyEl = document.getElementById('cskh-body');
  if (!bodyEl) return;
  try {
    await cskhLoadRows();
    statusEl.textContent = 'Tải lúc ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' · ' + await cskhRunStatus();
    cskhRenderMain();
  } catch (err){
    statusEl.textContent = '';
    bodyEl.innerHTML = '<p class="cskh-quiet">Chưa đọc được dữ liệu: ' + esc(err.message) +
      '. Nếu là lỗi bảng chưa tồn tại thì chạy <code>scripts/cskh-tables.sql</code> / <code>scripts/resend-tables.sql</code> trên Supabase trước.</p>';
  }
}

function wireCskh(){
  const reload = document.getElementById('cskh-reload');
  if (reload) reload.addEventListener('click', refreshCskh);
  const body = document.getElementById('cskh-body');
  if (body) body.addEventListener('click', (e) => {
    const hm = e.target.closest('[data-hm]');
    if (hm){ cskhHandleHm(hm); return; }
    const rs = e.target.closest('.btn-rs');
    if (rs) resendAct(rs);
  });
  const sel = document.getElementById('cskh-period');
  if (sel) sel.addEventListener('change', (e) => cskhRenderStats(e.target.value));
}

// ======================================================= TAB THỐNG KÊ =========
// Chỉ ĐỌC, không có nút. Dùng để hiểu khách / cải thiện, không phải việc phải làm.
const CSKH_PERIOD_LABEL = { day: 'hôm nay', yesterday: 'hôm qua', week: '7 ngày', month: 'tháng này' };

// Đếm SỐ ĐƠN (không phải số dòng) theo loại — cùng 1 đơn nhiều dòng chỉ tính 1
function cskhTypeCountHtml(reviews, returns, chats, resend, range){
  const sets = { 'Lỗi kho · giao nhầm': new Set(), 'Lỗi kho · giao thiếu': new Set(), 'Lỗi sản phẩm': new Set(),
    'Đánh giá 1–3★': new Set(), 'Trả hàng': new Set(), 'Chỉ hoàn tiền (sàn)': new Set() };
  const key = (r, t, id) => cskhCaseKey(r.platform, r.order_code, t, id);
  const add = (r, t) => {
    const k = r.shop_error_kind, kk = key(r, t, r.id);
    if (k === 'giao_nham') sets['Lỗi kho · giao nhầm'].add(kk);
    if (k === 'giao_thieu') sets['Lỗi kho · giao thiếu'].add(kk);
    if (k === 'san_pham_loi') sets['Lỗi sản phẩm'].add(kk);
  };
  reviews.forEach(r => { add(r, 'cskh_reviews'); if ((r.stars || 5) <= 3) sets['Đánh giá 1–3★'].add(key(r, 'cskh_reviews', r.id)); });
  returns.forEach(r => { add(r, 'cskh_returns'); sets['Trả hàng'].add(key(r, 'cskh_returns', r.id));
    if (cskhReqParse(r.message_note).some(q => q.yc === 'chi_hoan_tien' && !q.auto)) sets['Chỉ hoàn tiền (sàn)'].add(key(r, 'cskh_returns', r.id)); });
  chats.forEach(r => add(r, 'cskh_chat_errors'));
  resend.filter(r => cskhInRange(cskhDateKey(new Date(r.created_at)), range))
    .forEach(r => sets['Lỗi kho · giao thiếu'].add(r.platform + '|' + r.orig_order_code));
  const rows = Object.entries(sets).map(([lb, s]) => [lb, s.size]);
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="card"><div class="c-title">Số đơn theo loại <span style="font-weight:400;color:var(--ink-faint)">— 1 đơn tính 1 lần</span></div><table class="dtable"><tbody>${
    rows.map(([lb, n]) => `<tr><td>${esc(lb)}</td><td style="width:45%"><div class="bar-track"><div style="height:100%;width:${Math.round(n / max * 100)}%;background:var(--p2)"></div></div></td><td class="num">${fmtInt(n)}</td></tr>`).join('')
  }</tbody></table></div>`;
}

function cskhRenderStats(period){
  const bodyEl = document.getElementById('cskhstats-body');
  if (!bodyEl || !cskhRows) return;
  const range = cskhRange(period);
  const reviews = cskhRows.reviews.filter(r => cskhInRange(r.review_date, range));
  const returns = cskhRows.returns.filter(r => cskhInRange(r.request_date, range));
  const chats = cskhRows.chats.filter(r => cskhInRange(r.chat_date, range));
  const bad = reviews.filter(r => (r.stars || 5) <= 2).length;
  const byPlat = (rows) => 'TikTok ' + rows.filter(r => r.platform === 'tiktok').length + ' · Shopee ' + rows.filter(r => r.platform === 'shopee').length;
  const tiles = [['Đánh giá mới', reviews.length, byPlat(reviews) + (bad ? ' · ' + bad + ' cái 1–2★' : '')], ['Case trả hàng mới', returns.length, byPlat(returns)], ['Lỗi báo qua chat', chats.length, byPlat(chats)]];
  bodyEl.innerHTML = '<div class="kpi-row cskh-kpi">' + tiles.map(([l, v, s]) =>
      `<div class="kpi-tile"><div class="k-label">${esc(l)}</div><div class="k-value">${fmtInt(v)}</div><div class="k-sub">${esc(s)}</div></div>`).join('') + '</div>'
    + '<div class="zone"><span class="z-num">1</span><span class="z-title">Insight để cải thiện</span><span class="z-note">khách nói gì qua chat · đánh giá · trả hàng — gom theo nhóm, đếm số khách</span></div>'
    + cskhInsightHtml(reviews, returns, (cskhRows.chatsAll || []).filter(r => cskhInRange(r.chat_date, range)))
    + '<div class="zone"><span class="z-num">2</span><span class="z-title">Số liệu kỳ</span><span class="z-note">loại việc · xu hướng · lý do trả hàng</span></div>'
    + `<div class="grid cols-2">${cskhTypeCountHtml(reviews, returns, chats, (cskhRows.resendAll && cskhRows.resendAll.length) ? cskhRows.resendAll : (cskhRows.resend || []), range)}${cskhReasonsHtml(returns)}</div>`
    + `<div class="grid cols-2" style="margin-top:14px">${cskhSparkHtml(reviews, range, period)}</div>`;
}

function buildCskhStatsScreenHTML(){
  return `
  <div class="topbar">
    <div class="period">
      <select id="cskh-period">
        <option value="day">Hôm nay</option>
        <option value="yesterday">Hôm qua</option>
        <option value="week">7 ngày qua</option>
        <option value="month">Tháng này</option>
      </select>
    </div>
    <span class="up-status" id="cskhstats-updated"></span>
  </div>
  <div id="cskhstats-body"></div>
  <footer><p>Trang chỉ đọc. Việc cần làm nằm ở tab <b>Hậu mãi</b>.</p></footer>`;
}

async function refreshCskhStats(){
  const bodyEl = document.getElementById('cskhstats-body');
  if (!bodyEl) return;
  try {
    if (!cskhRows) await cskhLoadRows();
    cskhRenderStats(document.getElementById('cskh-period').value);
  } catch (err){
    bodyEl.innerHTML = '<p class="cskh-quiet">Chưa đọc được dữ liệu: ' + esc(err.message) + '</p>';
  }
}
// ---------------------------------------------------------- khối insight ---
// (29/12/2026, chủ shop chốt) MỘT khối insight cho cả 3 nguồn chat + đánh giá + trả hàng, gom theo NHÓM CỐ ĐỊNH.
// Trước đó khối này chỉ đọc đánh giá + trả hàng và gom theo insight_tag tự do: 105 dòng chia thành 65 nhãn lẻ
// ("chỉ thừa" có 5 cách đặt tên) nên không thấy cái gì lặp lại. Chủ shop: "phải là thông tin có tính lặp lại,
// thứ lạ về sản phẩm / ngành hàng; không cần mã đơn, chỉ cần ý chính ngắn gọn".
// Danh mục + cách task ghi: .claude/shared/insight-khach-hang.md — sửa nhóm/chủ đề thì sửa CẢ 2 chỗ.
const CSKH_INS_GROUPS = [
  ['may',    'Đường may · rách'],
  ['vai',    'Chất vải · lông'],
  ['size',   'Size · form'],
  ['kho',    'Kho · đóng gói'],
  ['kyvong', 'Mô tả · kỳ vọng · giá'],
  ['don',    'Đơn · vận chuyển'],
];
// (30/12/2026, chủ shop chốt) Lớp TRƯỚC KHI MUA: câu khách hỏi = nhu cầu (muốn cái shop chưa có / chưa nói rõ)
// hoặc nỗi lo (điều làm khách ngại chốt đơn). Chủ đề 'hoi/hinh-<tên>' không cần khai ở dưới: web hiện ý chính task ghi.
const CSKH_INS_GROUPS_PRE = [
  ['hoi', 'Khách hỏi tìm mẫu · tính năng'],
  ['lo',  'Khách lo trước khi mua'],
];
// Nỗi lo trước mua ↔ điều khách chê sau mua: kỳ nào có cả 2 thì đánh dấu, đó là điểm đáng sửa nhất.
const CSKH_INS_LINK = { 'lo/rung-long': 'vai/rung-long', 'lo/phai-mau': 'vai/phai-mau', 'lo/co-rut': 'size/coc',
  'lo/nong': 'vai/nong', 'lo/mong': 'vai/mong', 'lo/giong-anh': 'kyvong/mo-ta' };
const CSKH_INS_TOPICS = {
  'may/rach': 'Rách / thủng lỗ khi mới nhận', 'may/tui': 'Túi quần rách, lệch, nông', 'may/chi': 'Chỉ thừa, bung chỉ, đường may ẩu',
  'vai/rung-long': 'Rụng lông, xù, dính người', 'vai/mong': 'Vải mỏng hơn mong đợi', 'vai/nong': 'Vải nóng',
  'vai/phai-mau': 'Loang / phai màu, nhạt hơn ảnh', 'vai/xau': 'Chê chất vải, khác lô trước',
  'size/doi-size': 'Đổi size sau khi nhận', 'size/dat-sai': 'Khách tự đặt sai size', 'size/rong': 'Mặc rộng hơn mong đợi',
  'size/chat': 'Mặc chật, bé hơn tưởng', 'size/coc': 'Quần cộc / co ngắn', 'size/dai': 'Quần dài quá',
  'kho/giao-nham': 'Giao nhầm mẫu / màu / size', 'kho/giao-thieu': 'Giao thiếu hàng', 'kho/ban': 'Hàng bẩn, có vết ố',
  'kyvong/mo-ta': 'Khác mô tả / khác khách tưởng', 'kyvong/mau': 'Chê màu, hoạ tiết', 'kyvong/gia': 'Chê giá',
  'don/sua-don': 'Huỷ đơn để sửa địa chỉ / mã giảm giá', 'don/giao-that-bai': 'Giao không thành công',
  'hoi/co-tui': 'Hỏi quần có túi không', 'hoi/day-rut': 'Hỏi có dây rút / chun không', 'hoi/chat-lieu': 'Hỏi chất vải, dày hay mỏng',
  'lo/nam-mac': 'Nam mặc được không, có giống đồ nữ không', 'lo/de-ban': 'Có dễ bẩn không', 'lo/rung-long': 'Giặt có rụng lông không',
  'lo/phai-mau': 'Giặt có phai / ra màu không', 'lo/co-rut': 'Giặt có co không', 'lo/nong': 'Mặc có nóng, bí không',
  'lo/mong': 'Vải có mỏng không', 'lo/giong-anh': 'Hàng có giống ảnh không',
};
// Dữ liệu CŨ (nhãn tự do) → chủ đề chuẩn: [chủ đề, regex trên chữ CÓ DẤU, regex trên nhãn + chữ KHÔNG dấu]. Thứ tự có nghĩa.
const CSKH_INS_RULES = [
  ['kho/giao-thieu', /giao thiếu|thiếu hàng/, /giao-thieu|giao thieu/],
  ['kho/giao-nham', /giao nhầm|đóng nhầm|sai mẫu|không đúng màu|sai sản phẩm|không làm theo/, /giao-nham|dong-nham|nhan-sai|khong-lam-theo-note|giao nham/],
  ['may/tui', /túi/, /\btui-|tui quan/],
  ['may/chi', /chỉ thừa|bung chỉ|tuột chỉ|đường may|lỗi may/, /chi-thua|tuot-chi|bong-chi|duong-may|chi thua/],
  ['may/rach', /rách|thủng/, /\brach\b|\bthung\b/],
  ['vai/rung-long', /rụng lông|rớt lông|tuột lông|lông bung|dính người|xù/, /rung-long|rot long/],
  ['vai/mong', /mỏng/, /-mong\b|\bmong-/],
  ['vai/nong', /nóng/, /-nong\b/],
  ['vai/phai-mau', /loang|phai màu|nhạt hơn/, /phai-mau/],
  ['vai/xau', /chất vải|vải xấu|chê vải|chất lông|chất nó/, /vai-xau|chat-vai|long-khong-deu/],
  ['size/dat-sai', /đặt sai/, /dat-sai-kich-co/],
  ['size/rong', /rộng/, /\brong\b/],
  ['size/chat', /chật|bé hơn|ống quần nhỏ/, /-chat\b|size-be/],
  ['size/coc', /cộc|ngắn hơn/, /-coc\b|co-ngan/],
  ['size/dai', /dài quá|hơi dài|bị dài/, /hoi-dai/],
  ['kho/ban', /bẩn|vết ố/, /hang-ban|vet ban|bi ban/],
  ['kyvong/mo-ta', /tưởng|quảng cáo|khác mô tả|in thiếu/, /\bmo-ta/],
  ['kyvong/mau', /màu sắc|quê/, /mau-khong-dep/],
  ['kyvong/gia', /giá cao|đắt/, /gia-cao/],
  ['don/sua-don', /hủy đơn|huỷ đơn/, /huy-don/],
  ['don/giao-that-bai', /giao hàng không thành công/, /giao-hang-khong/],
];
const CSKH_INS_TAG_RE = /^[a-z]+\/[a-z0-9-]+$/;
function cskhInsGuess(tag, text){
  const raw = String(text || '').toLowerCase();
  const asc = String(tag || '') + ' ' + raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  for (const [t, a, b] of CSKH_INS_RULES) if (a.test(raw) || b.test(asc)) return t;
  return '';
}
// 1 dòng dữ liệu → { topic: 'nhom/chu-de', gist: ý chính } hoặc null (dòng không mang insight)
function cskhInsOf(row, kind){
  if (kind === 'chat'){
    // dòng chat: task ghi nhãn ở đầu evidence "[nhom/chu-de] ý chính" (bảng chat không có cột insight_tag)
    const m = /^\s*\[([a-z]+\/[a-z0-9-]+)\]\s*([\s\S]*)$/.exec(row.evidence || '');
    if (m) return { topic: m[1], gist: m[2].trim() };
    const ct = row.case_type, k = row.shop_error_kind;
    if (ct === 'gop_y' || ct === 'hoi_truoc_mua') return { topic: cskhInsGuess('', row.evidence) || 'la/khac', gist: row.evidence || '' };
    if (ct === 'doi_size') return { topic: 'size/doi-size', gist: '' };
    if (k === 'giao_nham' || ct === 'giao_nham') return { topic: 'kho/giao-nham', gist: '' };
    if (k === 'giao_thieu' || ct === 'giao_thieu') return { topic: 'kho/giao-thieu', gist: '' };
    if (k === 'san_pham_loi' || ct === 'san_pham_loi' || ct === 'hang_loi'){
      const t = cskhInsGuess('', row.evidence);
      return t ? { topic: t, gist: '' } : null;   // lời ghi cũ không rõ lỗi gì thì bỏ, không đoán
    }
    return null;
  }
  if (!row.insight_tag) return null;
  const gist = String(row.insight_note || '').trim();
  if (CSKH_INS_TAG_RE.test(row.insight_tag)) return { topic: row.insight_tag, gist };
  return { topic: cskhInsGuess(row.insight_tag, gist) || 'la/' + row.insight_tag, gist: gist || row.insight_tag };
}
function cskhInsightHtml(reviews, returns, chats){
  const SRC = { chat: 'chat', review: 'đánh giá', return: 'trả hàng' };
  const topics = new Map();   // topic → { keys:Set (1 khách/đơn tính 1 lần), src:{}, gist, last }
  const add = (row, kind, tbl, d) => {
    const ins = cskhInsOf(row, kind);
    if (!ins) return;
    if (!topics.has(ins.topic)) topics.set(ins.topic, { keys: new Set(), src: {}, gist: '', last: '' });
    const t = topics.get(ins.topic);
    const k = cskhCaseKey(row.platform, row.order_code, tbl, row.id);
    if (!t.keys.has(k)){ t.keys.add(k); t.src[kind] = (t.src[kind] || 0) + 1; }
    if (ins.gist && (d || '') >= t.last){ t.gist = ins.gist; t.last = d || ''; }
  };
  chats.forEach(r => add(r, 'chat', 'cskh_chat_errors', r.chat_date));
  reviews.forEach(r => add(r, 'review', 'cskh_reviews', r.review_date));
  returns.forEach(r => add(r, 'return', 'cskh_returns', r.request_date));
  if (!topics.size) return '<p class="cskh-quiet">Kỳ này chưa ghi nhận ý nào của khách về sản phẩm / dịch vụ.</p>';
  const srcTxt = (t) => Object.keys(SRC).filter(k => t.src[k]).map(k => t.src[k] + ' ' + SRC[k]).join(' · ');
  const faint = 'font-weight:400;color:var(--ink-faint)';
  // chủ đề có CẢ nỗi lo trước mua lẫn lời chê sau mua trong kỳ
  const both = new Set();
  Object.entries(CSKH_INS_LINK).forEach(([a, b]) => { if (topics.has(a) && topics.has(b)){ both.add(a); both.add(b); } });
  const flag = (k) => !both.has(k) ? '' : ` <span style="font-size:11px;font-weight:600;color:var(--p2);white-space:nowrap">⚑ ${k.startsWith('lo/') || k.startsWith('hoi/') ? 'mua rồi cũng chê' : 'trước mua cũng hỏi'}</span>`;
  const section = (groups) => {
    const gset = new Set(groups.map(g => g[0]));
    const max = Math.max(1, ...[...topics.entries()].filter(([k]) => gset.has(k.split('/')[0])).map(([, t]) => t.keys.size));
    return groups.map(([gk, gname]) => {
      const rows = [...topics.entries()].filter(([k]) => k.startsWith(gk + '/')).sort((a, b) => b[1].keys.size - a[1].keys.size);
      if (!rows.length) return null;
      const total = rows.reduce((s, [, t]) => s + t.keys.size, 0);
      return { total, html: `<div class="card"><div class="c-title">${esc(gname)} <span style="${faint}">— ${fmtInt(total)} khách</span></div><table class="dtable"><tbody>${
        rows.map(([k, t]) => `<tr><td>${esc(CSKH_INS_TOPICS[k] || t.gist || k)}${flag(k)}<div style="font-size:12px;color:var(--ink-faint)">${esc(srcTxt(t))}</div></td>`
          + `<td style="width:30%"><div class="bar-track"><div style="height:100%;width:${Math.round(t.keys.size / max * 100)}%;background:var(--p2)"></div></div></td>`
          + `<td class="num">${fmtInt(t.keys.size)}</td></tr>`).join('')
      }</tbody></table></div>` };
    }).filter(Boolean).sort((a, b) => b.total - a.total).map(c => c.html);
  };
  const pre = section(CSKH_INS_GROUPS_PRE);
  const cards = section(CSKH_INS_GROUPS);
  // Nhóm LẠ: nhãn "la/..." hoặc nhóm chưa có trong danh mục — mỗi ý 1 dòng, không đếm thanh
  const known = new Set(CSKH_INS_GROUPS.concat(CSKH_INS_GROUPS_PRE).map(g => g[0]));
  const odd = [...topics.entries()].filter(([k]) => !known.has(k.split('/')[0])).sort((a, b) => (b[1].last || '').localeCompare(a[1].last || ''));
  if (odd.length) cards.push(`<div class="card"><div class="c-title">Lạ · mới gặp <span style="${faint}">— chưa thuộc nhóm nào, đáng để ý</span></div><table class="dtable"><tbody>${
    odd.map(([k, t]) => `<tr><td>${esc(t.gist || k.slice(k.indexOf('/') + 1))}<div style="font-size:12px;color:var(--ink-faint)">${esc(srcTxt(t))}${t.last ? ' · ' + esc(fmtDMY(t.last) || t.last) : ''}</div></td>`
      + `<td class="num">${t.keys.size > 1 ? fmtInt(t.keys.size) : ''}</td></tr>`).join('')
  }</tbody></table></div>`);
  const head = (t, n) => `<div style="margin:14px 0 8px;font-weight:600">${t} <span style="${faint}">— ${n}</span></div>`;
  return head('Trước khi mua: khách hỏi gì', 'nhu cầu và nỗi lo, lấy từ chat')
    + (pre.length ? `<div class="grid cols-2">${pre.join('')}</div>` : '<p class="cskh-quiet">Kỳ này chưa ghi câu hỏi nào (bắt đầu ghi từ 30/12/2026).</p>')
    + head('Sau khi mua: khách chê gì', 'chat · đánh giá · trả hàng')
    + (cards.length ? `<div class="grid cols-2">${cards.join('')}</div>` : '<p class="cskh-quiet">Kỳ này chưa có.</p>');
}

// ------------------------------------------------------- khối số liệu kỳ ---
function cskhSparkHtml(reviews, range, period){
  // một cột mỗi ngày (kỳ ngày/tuần) hoặc mỗi tuần (kỳ tháng); phần đỏ = 1–2★
  const buckets = [];
  const from = new Date(range[0] + 'T00:00:00'), to = new Date(range[1] + 'T00:00:00');
  if (period === 'month'){
    for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 7)){
      const end = new Date(d); end.setDate(end.getDate() + 6);
      buckets.push({ label: fmtDMY(cskhDateKey(d)) || '', from: cskhDateKey(d), to: cskhDateKey(end > to ? to : end) });
    }
  } else {
    const DOW = ['CN','T2','T3','T4','T5','T6','T7'];
    for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)){
      const k = cskhDateKey(d);
      buckets.push({ label: DOW[d.getDay()], from: k, to: k });
    }
  }
  const data = buckets.map(b => {
    const rows = reviews.filter(r => r.review_date >= b.from && r.review_date <= b.to);
    return { label: b.label, bad: rows.filter(r => (r.stars || 5) <= 2).length, ok: rows.filter(r => (r.stars || 5) > 2).length };
  });
  const max = Math.max(1, ...data.map(x => x.ok + x.bad));
  const cols = data.map(x => {
    const h = (n) => Math.round(n / max * 72);
    return `<div class="sc"><div class="sb"><div class="s-bad" style="height:${h(x.bad)}px"></div><div class="s-ok" style="height:${h(x.ok)}px"></div></div><span class="sl">${esc(x.label)}</span></div>`;
  }).join('');
  return `<div class="card"><div class="c-title">Đánh giá theo ${period === 'month' ? 'tuần' : 'ngày'} <span style="font-weight:400;color:var(--ink-faint)">— phần đỏ là 1–2★</span></div>
    <div class="spark">${cols}</div></div>`;
}

function cskhReasonsHtml(returns){
  const counts = new Map();
  returns.forEach(r => {
    const key = r.reason || 'Không ghi lý do';
    counts.set(key, (counts.get(key) || 0) + 1);
  });
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (!rows.length) return '<div class="card"><div class="c-title">Lý do trả hàng</div><p class="cskh-quiet">Chưa có case nào trong kỳ.</p></div>';
  const max = Math.max(...rows.map(r => r[1]));
  return `<div class="card"><div class="c-title">Lý do trả hàng</div><table class="dtable"><tbody>${
    rows.map(([lb, n]) => `<tr><td>${esc(lb)}</td>
      <td style="width:45%"><div class="bar-track"><div style="height:100%;width:${Math.round(n/max*100)}%;background:var(--p2)"></div></div></td>
      <td class="num">${fmtInt(n)}</td></tr>`).join('')
  }</tbody></table></div>`;
}
