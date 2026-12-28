/* ============================================================================
   Dữ liệu + thẻ + hành động của luồng "Gửi bù" (bảng resend_cases, schema ở
   scripts/resend-tables.sql). Từ 19/11/2026 KHÔNG còn tab riêng: hiển thị nằm ở
   cskh.js (tab "Hậu mãi", nhóm "Duyệt gửi bù"). Luồng + mẫu tin:
   .claude/skills/resend-missing-item/references/resend-flow-batch-2026-11-17.md

   CÒN 1 LẦN DUYỆT (chủ shop chốt 24/12/2026, thay "duyệt 2 lần" 17/11): đủ thông tin là task tự
   tạo đơn SPX; anh chỉ duyệt khi đã có PDF + kết quả đối chiếu. Bấm Duyệt là trang ghi luôn
   đơn vào Sổ Kho (resendPushSoKho), lượt CSKH kế tiếp nhắn khách mã vận đơn.

   Ngoài việc đó, trang chỉ đổi status khi anh bấm nút. Mọi lần đổi
   đều CÓ ĐIỀU KIỆN (PATCH ...&status=eq.<cũ>) nên bấm 2 lần / 2 máy cùng bấm
   không làm hỏng trạng thái. Không có SĐT/địa chỉ đầy đủ trong bảng.
============================================================================ */
const RESEND_RUN_HOUR = 15;      // mốc kho: PDF vào Sổ Kho trước 15h30 (chốt 18/11/2026)
const RESEND_CHECK2_MIN = 10;    // duyệt trước 15h10 để kịp 15h30 (kho đóng hàng muộn nhất 16h)
// (29/12/2026) 14 → 30 ngày cho khớp mục "Đã ẩn (30 ngày gần đây, để tra lại)" của tab Hậu mãi:
// trước đây phiếu xong 15–30 ngày không được tải nên mục đó ghi thiếu phiếu (10 thay vì 20).
const RESEND_LOOKBACK_DAYS = 30; // case đã xong hiện trong 30 ngày
let resendRows = null;

const RESEND_STATUS = {
  collecting:     'Đang hỏi thông tin khách',
  verifying:      'Chờ khách xác nhận thông tin',
  wait_approve_1: 'Đủ thông tin nhưng em chưa tự tạo được đơn',
  approved:       'Đủ thông tin — lượt CSKH kế tiếp tạo đơn SPX',
  creating:       'Đang tạo đơn SPX',
  wait_approve_2: 'Đã tạo đơn SPX — chờ anh duyệt',
  finalizing:     'Anh đã duyệt — đang ghi Sổ Kho + nhắn khách',
  done:           'Xong',
  stalled:        'Treo / thiếu thông tin',
  blocked:        'Anh đã chặn',
  cancelled:      'Đã dừng',
};

const RESEND_CONF = {
  high:   { label: 'chắc',     cls: 'ok'   },
  medium: { label: 'khá chắc', cls: 'mid'  },
  low:    { label: 'chưa chắc — anh kiểm lại món', cls: 'low' },
};

// Phiếu đang hỏi khách mà còn thiếu thông tin (task ghi "Thiếu: ảnh + SĐT" vào stall_reason)
// Bỏ dấu để nhận cả khi task ghi không dấu ("Thieu: ..." — phiếu #9 21/11/2026 bị lọt khỏi nhóm cần anh vì lỗi này)
function resendNorm(t){ return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase(); }
function resendMissing(r){
  return r.status === 'collecting' && /^\s*thieu/.test(resendNorm(r.stall_reason));
}
// Khách đã bấm hoàn tiền / trả hàng vì thiếu (chốt 21/11/2026, phiếu #8): dòng `⚑ hoantien=1` do task ghi, hoặc suy từ chữ trong lý do / bước cuối.
function resendRefundFlag(r){
  if (['done', 'cancelled'].includes(r.status)) return false;
  // Từ 17/12/2026 task ghi từng yêu cầu thành dòng ⚑ có yc=/tt= (cskhReqParse) → còn yêu cầu nào đang mở là cờ đỏ
  const reqs = cskhReqMerge([r.owner_note]);
  if (reqs.length) return cskhReqOpen(reqs);
  const lines = String(r.owner_note || '').split('\n');
  const f = lines.filter(l => /^\s*⚑/.test(l)).pop();
  if (f) return /hoantien\s*=\s*1/.test(f);
  const ev = cskhProgressParse(r.owner_note);
  const last = ev.length ? ev[ev.length - 1].text : '';
  return /hoan tien|tra hang va hoan|yeu cau hoan/.test(resendNorm(r.stall_reason + ' ' + last));
}
// Đã ghi Sổ Kho từ phiếu (nút trên thẻ, 17/12/2026): dòng `✎ sokho=<loại> id=<id> luc=...` — dòng cuối thắng
function resendSoKho(r){
  const l = String(r.owner_note || '').split('\n').filter(x => /^\s*✎/.test(x)).pop();
  if (!l) return null;
  const m = /sokho=(\w+)(?:\s+id=(\d+))?/.exec(l);
  return m ? { kind: m[1], id: m[2] || '' } : null;
}
function resendInLedger(r){
  return !!resendSoKho(r) || (!!r.orig_tracking && typeof cskhRows !== 'undefined' && !!cskhRows && !!cskhRows.errCodes && cskhRows.errCodes.has(String(r.orig_tracking)));
}
// Nút Ghi Sổ Kho trên phiếu gửi bù (chủ shop yêu cầu 17/12/2026: "case lạ không xử lý gửi bù được thì anh vẫn ghi lỗi được")
// 17/12 (lần 3): chỉ 1 nút "Sổ Kho: giao thiếu" (phiếu gửi bù = giao thiếu) + "khác…" nhỏ để đổi loại
function resendErrBtns(r){
  if (resendInLedger(r)){ const s = resendSoKho(r); return '<span class="rs-faint">✓ Sổ Kho' + (s && s.id ? ' #' + s.id : '') + '</span>'; }
  if (r.status === 'done') return '';   // xong bình thường thì luồng tự ghi lúc kết thúc
  const id = esc(String(r.id));
  return '<button class="btn-errskip" data-hm="tkwrite" data-kind="giao_thieu" data-rid="' + id + '">Sổ Kho: giao thiếu</button>'
    + '<button class="btn-errskip hm-other" data-hm="tkwriteask" data-rid="' + id + '">khác…</button>';
}
// Bước cuối của phiếu. Anh bấm duyệt SAU dòng [chờ anh] thì dòng đó hết hiệu lực: tính là task đang làm từ lúc anh bấm
// (24/12/2026: duyệt xong thẻ vẫn báo "Em vướng: Đã tạo đơn — chờ anh duyệt" cho tới lượt CSKH sau).
function resendLastEv(r){
  const ev = cskhProgressParse(r.owner_note), last = ev.length ? ev[ev.length - 1] : null;
  const okAt = r.status === 'finalizing' ? r.approved2_at : ['approved', 'creating'].includes(r.status) ? r.approved_at : null;
  if (last && last.state === 'chờ anh' && okAt && new Date(okAt) >= last.at)
    return Object.assign({}, last, { state: 'đang làm', at: new Date(okAt), label: cskhStamp(new Date(okAt).getTime()) });
  return last;
}
// Phiếu `collecting` mà bước cuối task ghi là [chờ anh], hoặc stall_reason báo tranh chấp → cần anh, không được chìm vào nhóm "tự động"
function resendOwnerWait(r){
  // Phiếu chưa xong mà CÓ VẤN ĐỀ phải luôn nằm ở nhóm "cần anh" (chốt 21/11/2026, phiếu #9 dừng ở approved vì thiếu giá/phường
  // nhưng bị chìm vào khung "tự động"): bước cuối [chờ anh], có lỗi gần nhất, hoặc đứng quá mốc (đang làm ≥ 1h, chờ khách ≥ 4h).
  if (!['collecting', 'approved', 'creating', 'finalizing'].includes(r.status)) return false;
  if (r.last_error) return true;
  const last = resendLastEv(r);
  if (last){
    const hrs = (Date.now() - last.at.getTime()) / 3600000;
    if (last.state === 'chờ anh') return true;
    if (last.state === 'đang làm' && hrs >= 1) return true;
    if (last.state === 'chờ khách' && hrs >= 4) return true;
  }
  return r.status === 'collecting' && /^\s*tranh chap/.test(resendNorm(r.stall_reason));
}
// Chủ shop chỉ được "duyệt dù thiếu" khi thiếu MỖI ẢNH (chốt 21/11/2026). Thiếu SĐT/địa chỉ thì không có gì để tạo đơn.
function resendOverrideOk(r){
  const why = resendNorm(r.stall_reason);
  return !(/^\s*thieu/.test(why) && /sdt|so dien thoai|dia chi/.test(why));
}
function resendOverrideBtn(r){
  if (!resendOverrideOk(r)) return '';
  const photo = /^\s*thieu:\s*anh/.test(resendNorm(r.stall_reason));
  return resendBtn(photo ? 'Duyệt dù thiếu ảnh' : 'Duyệt dù khách chưa xác nhận', 'edit', 'override', r);
}
// Khách chưa phản hồi sau 4h kể từ lần task hỏi/cập nhật gần nhất (hoặc đã nhắc mà vẫn chưa đủ)
function resendSilentHtml(r){
  if (!resendMissing(r)) return '';
  if (cskhProgressParse(r.owner_note).length) return '';   // đã có dòng tiến độ → không hiện dòng suy đoán cũ
  const hrs = (Date.now() - new Date(r.updated_at).getTime()) / 3600000;
  if (r.msg_remind_at) return '<div class="rs-sub rs-bad">⚠ Đã hỏi và nhắc khách 1 lần, khách vẫn chưa gửi đủ — anh vào xử lý (' + (resendOverrideOk(r) ? 'duyệt dù thiếu ảnh hoặc dừng' : 'chưa duyệt được vì thiếu SĐT/địa chỉ — hỏi lại khách hoặc dừng') + ').</div>';
  return hrs >= 4
    ? '<div class="rs-sub rs-bad">⚠ Đã hỏi khách, <b>chưa phản hồi</b> sau ' + Math.floor(hrs) + ' giờ.</div>'
    : '<div class="rs-sub">Đã hỏi khách, đang chờ khách gửi (mốc 4 giờ).</div>';
}

function resendMinText(m){
  if (m < 60) return m + ' phút';
  const h = Math.floor(m / 60), r = m % 60;
  return h + 'h' + (r ? String(r).padStart(2, '0') : '');
}

// Hạn hành động của anh cho 1 case — dựa vào run_date (ngày phiên tạo đơn xử lý
// case này; task ghi lúc khách xác nhận: trước 14h = hôm nay, sau 14h = ngày mai).
function resendDeadline(row){
  const now = new Date();
  if (row.status === 'approved') return { text: '', late: false };
  if (row.status === 'wait_approve_2'){
    const lim = new Date(now.getFullYear(), now.getMonth(), now.getDate(), RESEND_RUN_HOUR, RESEND_CHECK2_MIN);
    const mins = Math.round((lim - now) / 60000);
    if (mins > 0) return { text: 'Duyệt trước ' + RESEND_RUN_HOUR + 'h' + RESEND_CHECK2_MIN + ' để kho kịp in 16h (còn ' + resendMinText(mins) + ')', late: mins <= 15 };
    return { text: 'Đã quá ' + RESEND_RUN_HOUR + 'h' + RESEND_CHECK2_MIN + ' — kho có thể không kịp in 16h', late: true };
  }
  return { text: '', late: false };
}

async function resendLoadRows(){
  const from = new Date(cskhToday()); from.setDate(from.getDate() - RESEND_LOOKBACK_DAYS);
  const since = cskhDateKey(from);
  const [live, recent] = await Promise.all([
    sbFetch('resend_cases?select=*&status=not.in.(done,cancelled)&order=created_at.desc&limit=500'),
    sbFetch('resend_cases?select=*&created_at=gte.' + since + 'T00:00:00&order=created_at.desc&limit=500'),
  ]);
  const byId = new Map();
  [...(live || []), ...(recent || [])].forEach(r => byId.set(r.id, r));
  resendRows = [...byId.values()].sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  return resendRows;
}

// ------------------------------------------------------------------ thẻ -----
function resendPdfUrl(row){
  if (!row.label_pdf) return '';
  const c = getConfig();
  return c.url + '/storage/v1/object/public/notices-pdf/' + encodeURIComponent(row.label_pdf);
}

function resendCheckHtml(text){
  if (!text) return '';
  return '<div class="rs-check">' + String(text).split('\n').filter(Boolean).map(l => {
    const bad = /^\s*(✗|x\b|sai|lỗi)/i.test(l);
    return '<div class="' + (bad ? 'rs-bad' : 'rs-good') + '">' + esc(l) + '</div>';
  }).join('') + '</div>';
}

function resendBtn(label, cls, action, row, extra){
  return '<button class="btn-rs ' + cls + '" data-act="' + action + '" data-id="' + esc(String(row.id)) + '"' + (extra || '') + '>' + esc(label) + '</button>';
}

// 3 dấu ✓/✗ thay cho các dòng chú thích nhỏ (chốt 21/11/2026): SĐT / địa chỉ / ảnh bằng chứng.
// Không có cột riêng → suy từ recipient_masked + stall_reason ("Thiếu: ảnh + SĐT..." do task ghi).
function resendChecklist(r){
  // Ưu tiên dòng task ghi vào owner_note: "☑ sdt=1 diachi=0 anh=1" (dòng cuối thắng)
  const m = String(r.owner_note || '').split('\n').filter(l => /^\s*☑/.test(l)).pop();
  if (m){
    const v = k => { const x = new RegExp(k + '\\s*=\\s*([01])').exec(m); return !!x && x[1] === '1'; };
    return [{ label: 'SĐT', ok: v('sdt') }, { label: 'Địa chỉ', ok: v('diachi') }, { label: 'Ảnh', ok: v('anh') }];
  }
  // Lỗi cũ 21/11/2026 (phiếu #9): chỉ nhìn recipient_masked (task không ghi) nên khách ĐÃ gửi đủ vẫn hiện ✗ ✗ ✗.
  // Giờ đọc "bằng chứng" trong lý do + các dòng tiến độ (mới → cũ): câu nào nhắc tới mục đó, có chữ "đã gửi/đã có/đủ" → ✓,
  // có "thiếu/chưa/hỏi" → ✗. Không có bằng chứng nào mới dùng recipient_masked; phiếu đã qua bước hỏi (verifying…) coi là đủ.
  const KEYS = {
    sdt:  /sđt|sdt|số điện thoại|so dien thoai/,
    addr: /địa chỉ|dia chi/,
    photo:/ảnh|anh vo don|anh tui|anh bang chung/,
  };
  const NEG = /thiếu|thieu|chưa|chua|hỏi|hoi\b|xin\b/;
  const POS = /đã gửi|da gui|đã có|da co|đã đủ|da du|\bđủ\b|\bdu\b/;
  const lines = [];
  if (r.stall_reason) lines.push(r.stall_reason);
  cskhProgressParse(r.owner_note).slice().reverse().forEach(e => lines.push(e.text));
  const segs = [];
  lines.forEach(t => String(t).toLowerCase().split(/[.;\n,—]| - | nhưng | nhung | còn | con | mà | ma /).forEach(s => segs.push(s)));
  const judge = (re) => {
    for (const s of segs){
      if (!re.test(s)) continue;
      if (NEG.test(s)) return false;
      if (POS.test(s)) return true;
    }
    return null;
  };
  const masked = r.recipient_masked || '';
  const parts = masked.split('·').map(x => x.trim()).filter(Boolean);
  const fallback = {
    sdt: /\d[\d*\s]{6,}\d/.test(masked),
    addr: !!parts.find(x => /\/|,/.test(x) && !/\d[\d*]{6,}/.test(x)),
    photo: false,
  };
  const past = r.status !== 'collecting' ? true : null;   // đã qua bước hỏi khách (verifying, chờ duyệt…)
  const pick = (k) => { const j = judge(KEYS[k]); return j !== null ? j : (fallback[k] || past === true); };
  return [
    { label: 'SĐT',     ok: pick('sdt') },
    { label: 'Địa chỉ', ok: pick('addr') },
    { label: 'Ảnh',     ok: pick('photo') },
  ];
}
function resendChecklistHtml(r){
  return '<div class="rs-checks">' + resendChecklist(r).map(c =>
    '<span class="rs-chk ' + (c.ok ? 'y' : 'n') + '">' + (c.ok ? '✓' : '✗') + ' ' + c.label + '</span>').join('') + '</div>';
}

// ---- THANH TIẾN ĐỘ 5 BƯỚC (chốt 21/11/2026; 24/12/2026 bỏ duyệt lần 1) -----------------------------
// Bước hiện tại suy từ status + cột có sẵn, KHÔNG phụ thuộc câu chữ task ghi → không sai khi task đổi cách viết.
const RESEND_STEPS = ['Hỏi thông tin', 'Xác minh + tạo đơn SPX', 'Anh duyệt', 'Ghi sổ + nhắn khách', 'Xong'];
function resendStepIndex(r){
  switch (r.status){
    case 'collecting': return 0;
    case 'verifying': case 'wait_approve_1': case 'approved': case 'creating': return 1;
    case 'wait_approve_2': case 'blocked': return 2;
    case 'finalizing': return 3;
    case 'done': return 4;
    default: return r.spx_tracking ? 2 : (r.msg_verify_at ? 1 : 0);   // stalled / cancelled: dừng ở bước đã tới
  }
}
function resendHolder(r){
  if (['done', 'cancelled'].includes(r.status)) return '';
  if (r.status === 'wait_approve_1') return 'anh bấm cho tạo đơn';
  if (r.status === 'verifying') return 'chờ khách';
  if (r.status === 'wait_approve_2') return 'anh duyệt';
  if (r.status === 'stalled' || r.status === 'blocked') return 'anh xử lý';
  const last = resendLastEv(r), st = last ? last.state : '';
  return st === 'chờ khách' ? 'chờ khách' : st === 'chờ anh' ? 'anh xử lý' : 'hệ thống đang làm';
}
function resendStepperHtml(r){
  const cur = resendStepIndex(r);
  const stopped = ['stalled', 'blocked', 'cancelled'].includes(r.status);
  return '<div class="rs-steps">' + RESEND_STEPS.map((name, i) => {
    const cls = i < cur || (i === cur && r.status === 'done') ? 'done' : i === cur ? (stopped ? 'stop' : 'cur') : 'todo';
    const mark = cls === 'done' ? '✓' : cls === 'stop' ? '✗' : cls === 'cur' ? '●' : '○';
    return '<span class="rs-step ' + cls + '">' + mark + ' ' + esc(name) + '</span>';
  }).join('<span class="rs-sep">›</span>') + '</div>';
}
// Dòng ngắn "đang ở đâu / ai cầm / kẹt bao lâu" + lịch sử gập (câu chữ dài của task nằm trong lịch sử)
function resendProgressHtml(r){
  const closed = ['done', 'cancelled', 'blocked'].includes(r.status);
  const who = resendHolder(r);
  let head = '';
  if (!closed){
    const last = resendLastEv(r);
    const hrs = last ? (Date.now() - last.at.getTime()) / 3600000 : 0;
    const limit = last ? (last.state === 'chờ khách' ? 4 : last.state === 'đang làm' ? 1 : 0) : 0;
    const stuck = !!limit && hrs >= limit;
    head = '<div class="rs-sub' + (stuck ? ' rs-bad' : '') + '">' + (who ? '<b>' + esc(who.charAt(0).toUpperCase() + who.slice(1)) + '</b>' : '')
      + (last ? ' <span class="rs-faint">· cập nhật ' + esc(last.label) + '</span>' : '')
      + (stuck ? ' · <b>⚠ đứng ở bước này ' + Math.floor(hrs) + ' giờ — anh vào xử lý</b>' : '') + '</div>';
  }
  return resendStepperHtml(r) + head;   // 17/12 (lần 3): bỏ "Chi tiết N bước" — thẻ gọn, lịch sử vẫn nằm trong owner_note
}

// extraHtml: phần đánh giá / trả hàng / chat CÙNG ĐƠN, gộp vào phiếu để 1 đơn chỉ 1 thẻ (16/12/2026)
// why: lý do task không tự đi tiếp được (khu "Em chưa xử lý được")
// opts.issues: khối "vấn đề theo kênh" (cskhIssuesHtml, gồm cả dòng Gửi bù) · opts.reqs: yêu cầu trả/hoàn trên sàn đã gộp (cskhReqMerge)
function resendCardHtml(row, extraHtml, why, opts){
  opts = opts || {};
  const plat = cskhPlatName(row.platform);
  const reqs = opts.reqs || cskhReqMerge([row.owner_note]);
  const reqOpen = cskhReqOpen(reqs);
  const dl = resendDeadline(row);
  const conf = RESEND_CONF[row.item_confidence];
  const orderLink = CSKH_ORDER_URL[row.platform]
    ? '<a class="lnk" href="' + CSKH_ORDER_URL[row.platform](row.orig_order_code) + '" target="_blank" rel="noopener">↗ Mở đơn gốc</a>' : '';
  const line1 = '<span class="tag ' + (row.platform === 'shopee' ? 'shopee' : 'tiktok') + '">' + plat + '</span>'
    + '<span class="cust">Khách <b>' + esc(row.handle) + '</b></span>'
    + '<span class="code">' + esc(row.orig_order_code) + '</span>'
    + (resendRefundFlag(row) ? '<span class="tag why rs-refund" title="Còn yêu cầu hoàn tiền / trả hàng đang mở trên sàn — không duyệt gửi bù, task nhờ khách rút trước">⚠ còn yêu cầu mở trên sàn</span>' : '')
    + (row.confirm_slot === 'tomorrow' ? '<span class="tag why">đi ngày mai</span>' : '')
    + (row.approved_override ? '<span class="tag why">duyệt dù khách chưa xác nhận</span>' : '')
    // Trước chỉ hiện khi status==='stalled' nên lúc đang 'collecting' (khách đã gửi 1 phần,
    // ví dụ địa chỉ thiếu phường/xã) thẻ chỉ có ✗ trơn, dễ hiểu nhầm là khách chưa gửi gì
    // (chốt 21/11/2026, case _ciara07_ #7 — chủ shop tưởng khách đã gửi đủ địa chỉ).
    ;   // 17/12 (lần 3): bỏ tag "⚠ Thiếu: SĐT + địa chỉ" — 3 dấu ✓/✗ bên dưới đã nói đủ
  const body = [
    '<div class="rs-item">' + cskhCatChips(['kho_thieu'], []) + ' Thiếu: <b>' + esc(row.item_summary) + '</b>'
      + (conf ? ' <span class="rs-conf ' + conf.cls + '">' + esc(conf.label) + '</span>' : '') + '</div>',
    opts.issues || '',
    resendChecklistHtml(row),
    cskhReqHtml(reqs),
  ].join('');

  let extra = '', btns = '';
  if (row.status === 'wait_approve_1'){
    // Từ 24/12/2026 chỉ còn là đường dự phòng: phiếu cũ, hoặc lượt chạy tự động bị chặn không tạo được đơn.
    // Chốt 17/12/2026 (case an.le2k7 #30): còn yêu cầu hoàn tiền / trả hàng đang mở trên sàn thì KHÔNG tạo đơn / KHÔNG duyệt —
    // task nhờ khách rút yêu cầu, khách rút xong task ghi tt=dong thì nút Duyệt hiện lại.
    // 17/12 (lần 3): bỏ nút Sửa món / Dừng (gần như không dùng) — cần thì chủ shop nhắn task
    btns = reqOpen ? '<span class="rs-bad">⛔ chờ khách rút yêu cầu trên sàn rồi mới tạo đơn</span>' : resendBtn('Cho tạo đơn', 'ok', 'approve1', row);
  } else if (row.status === 'wait_approve_2'){
    const url = resendPdfUrl(row);
    // Lần duyệt duy nhất: anh kiểm cả 2 việc ở đây — có thiếu thật không (ảnh khách gửi) và đơn tạo đúng không.
    extra = (row.item_evidence ? '<div class="rs-sub">Bằng chứng: ' + esc(row.item_evidence) + '</div>' : '')
      + '<div class="rs-sub">' + (row.customer_confirmed_at ? '✓ Khách đã xác nhận thông tin' : 'Khách chưa trả lời tin xác minh') + '</div>'
      + '<div class="rs-sub">Mã vận đơn mới: <b class="code">' + esc(row.spx_tracking || '—') + '</b>'
      + (url ? ' <a class="lnk" href="' + esc(url) + '" target="_blank" rel="noopener">Xem PDF</a>' : ' <span class="rs-bad">(chưa có PDF)</span>') + '</div>'
      + resendCheckHtml(row.check_result)
      + (row.check_ok === false ? '<div class="rs-bad">Tự đối chiếu phát hiện chỗ KHÔNG khớp — xem kỹ trước khi duyệt</div>' : '');
    btns = (reqOpen ? '<span class="rs-bad">⛔ chờ khách rút yêu cầu trên sàn rồi mới duyệt</span>' : resendBtn('Duyệt → vào Sổ Kho', 'ok', 'approve2', row))
      + resendBtn('Chưa ổn', 'stop', 'block', row);
  } else if (row.status === 'verifying' || row.status === 'stalled'){
    btns = resendOverrideBtn(row);
  } else if (row.status === 'collecting' || row.status === 'approved'){
    btns = resendMissing(row) ? resendOverrideBtn(row) : '';
  }
  const stateLine = '<span class="rs-state">' + esc(RESEND_STATUS[row.status] || row.status) + '</span>'
    + (row.stall_reason && row.status === 'stalled' ? ' · <b>' + esc(row.stall_reason) + '</b>' : '')
    + (cskhProgressStripped(row.owner_note) ? ' · <span title="' + esc(cskhProgressStripped(row.owner_note)) + '">ghi chú: ' + esc(cskhProgressStripped(row.owner_note).slice(0, 120)) + (cskhProgressStripped(row.owner_note).length > 120 ? '…' : '') + '</span>' : '')
    + (row.last_error && row.status !== 'done' ? ' · <span class="rs-bad">lỗi gần nhất: ' + esc(row.last_error) + '</span>' : '');
  return '<div class="fi compact rs-card' + (dl.late ? ' rs-late' : '') + '" data-id="' + esc(String(row.id)) + '">'
    + '<div class="fi-line1">' + line1 + '<span class="when">' + esc(fmtDMY(cskhDateKey(new Date(row.created_at))) || '') + '</span></div>'
    + '<div class="rs-body">' + (why ? '<div class="rs-sub" title="' + esc(why) + '"><b>👉 Em vướng:</b> ' + esc(why.length > 260 ? why.slice(0, 257) + '…' : why) + '</div>' : '') + body + extra + resendProgressHtml(row) + resendSilentHtml(row) + '</div>'
    + '<div class="rs-state-line">' + stateLine + (dl.text ? ' · <span class="rs-dl' + (dl.late ? ' late' : '') + '">' + esc(dl.text) + '</span>' : '') + '</div>'
    + '<div class="err-foot">' + btns + resendErrBtns(row) + orderLink + '</div>' + (extraHtml || '') + '</div>';
}

function resendDoneRowHtml(row){
  const url = resendPdfUrl(row);
  return '<tr><td>' + esc(row.handle) + '</td><td>' + esc(row.item_summary) + '</td>'
    + '<td class="code">' + esc(row.spx_tracking || '—') + '</td>'
    + '<td>' + esc(RESEND_STATUS[row.status] || row.status) + '</td>'
    + '<td>' + (url ? '<a class="lnk" href="' + esc(url) + '" target="_blank" rel="noopener">PDF</a>' : '') + '<div class="err-foot">' + resendErrBtns(row) + '</div></td></tr>';
}

// -------------------------------------------------------------- phân nhóm ---
// Hiển thị nằm ở cskh.js (tab "Hậu mãi", 19/11/2026) — file này giữ dữ liệu, thẻ và hành động.
function resendGroups(rows){
  return {
    // cần anh làm: 1 lần duyệt (sau khi có đơn SPX) + case treo (duyệt dù khách chưa xác nhận / dừng)
    // collecting mà đang THIẾU thông tin (stall_reason bắt đầu bằng "Thiếu") cũng hiện ở đây để anh thấy ngay thiếu gì
    need: rows.filter(r => ['wait_approve_1', 'wait_approve_2', 'verifying', 'stalled'].includes(r.status) || resendMissing(r) || resendOwnerWait(r)),
    running: rows.filter(r => ['collecting', 'approved', 'creating', 'finalizing'].includes(r.status) && !resendMissing(r) && !resendOwnerWait(r)),
    closed: rows.filter(r => ['done', 'blocked', 'cancelled'].includes(r.status)).slice(0, 100),
  };
}

// ----------------------------------------------------------- hành động ------
// Mỗi hành động: [các trạng thái cũ hợp lệ, hàm tạo payload]. PATCH kèm điều kiện
// status=in.(...) và Prefer: return=representation — nếu không có dòng nào trả về
// nghĩa là trạng thái đã đổi (task vừa chạy, hoặc máy khác đã bấm) → báo và tải lại.
const RESEND_ACTIONS = {
  approve1: { from: ['wait_approve_1'], body: () => ({ status: 'approved', approved_at: new Date().toISOString() }) },
  override: { from: ['collecting', 'verifying', 'stalled'], confirm: 'Duyệt dù khách CHƯA xác nhận thông tin? Em sẽ tạo đơn theo dữ liệu đang có, nếu thông tin sai đơn sẽ giao sai.',
              body: () => ({ status: 'approved', approved_override: true, approved_at: new Date().toISOString() }) },
  stop:     { from: ['collecting', 'verifying', 'wait_approve_1', 'approved', 'stalled'], ask: 'Lý do dừng case này (ghi chú, có thể bỏ trống):',
              body: (note) => ({ status: 'cancelled', owner_note: note || null }) },
  edit:     { from: ['wait_approve_1'], ask: 'Món thiếu đúng là gì? (vd: Chất Lông-Shin 02 - size M - SL 1). Em sẽ gửi lại tin xác minh cho khách với món mới.', required: true,
              body: (note) => ({ status: 'collecting', item_summary: note, item_confidence: 'high', owner_note: 'Anh sửa món → gửi lại tin xác minh', data_hash: null,
                                 customer_confirmed_at: null, confirm_slot: null, run_date: null, msg_verify_at: null, msg_ack_at: null }) },
  approve2: { from: ['wait_approve_2'], body: () => ({ status: 'finalizing', approved2_at: new Date().toISOString() }) },
  block:    { from: ['wait_approve_2'], ask: 'Chỗ nào chưa ổn? (em sẽ không ghi Sổ Kho / không nhắn khách; đơn SPX đã tạo thì cần huỷ trên spx.vn)', required: true,
              body: (note) => ({ status: 'blocked', owner_note: note }) },
};

// Bấm Duyệt là đơn vào Sổ Kho ngay, không chờ lượt CSKH (chủ shop chốt 24/12/2026: "duyệt là đẩy đơn vào sổ kho luôn").
// Nội dung dòng do task soạn sẵn lúc tạo đơn, ghi trong owner_note: `✚ viec=<mã đơn gốc> - 1 Quần Chất Lông-Shin 03 L`
// (chuẩn tên ở .claude/shared/notice_naming.md). Thiếu dòng này / thiếu PDF → trả về false, lượt CSKH ghi như cũ (pha B).
function resendNoticeText(r){
  const l = String(r.owner_note || '').split('\n').filter(x => /^\s*✚\s*viec=/.test(x)).pop();
  return l ? l.replace(/^\s*✚\s*viec=/, '').trim() : '';
}
async function resendPushSoKho(r){
  const content = resendNoticeText(r);
  if (r.sokho_notice_id) return true;
  if (!content || !r.spx_tracking || !r.label_pdf) return false;
  const had = await sbFetch('warehouse_notices?select=id&order_code=eq.' + encodeURIComponent(r.spx_tracking) + '&limit=1');
  const rows = had && had.length ? had : await sbFetch('warehouse_notices', { method: 'POST', headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ category: 'gui_don_bu', order_code: r.spx_tracking, content: content, pdf_path: r.label_pdf, done: false }) });
  await sbFetch('resend_cases?id=eq.' + encodeURIComponent(r.id), { method: 'PATCH', body: JSON.stringify({ sokho_notice_id: rows[0].id }) });
  return true;
}

async function resendAct(btn){
  const def = RESEND_ACTIONS[btn.dataset.act];
  if (!def) return;
  if (def.confirm && !window.confirm(def.confirm)) return;
  let note = null;
  if (def.ask){
    note = window.prompt(def.ask, '');
    if (note === null) return;          // anh bấm Hủy
    note = note.trim();
    if (def.required && !note) return;
  }
  const id = btn.dataset.id;
  const cur = (resendRows || []).find(x => String(x.id) === String(id));
  if (['approve1', 'approve2'].includes(btn.dataset.act) && cur && cskhReqOpen(cskhReqMerge([cur.owner_note]))){
    alert('Chưa duyệt được: khách còn yêu cầu hoàn tiền / trả hàng đang mở trên sàn (chốt 17/12/2026). Chờ khách rút yêu cầu rồi mới duyệt.');
    return;
  }
  if (btn.dataset.act === 'approve2' && cur && cur.check_ok === false && !window.confirm('Kết quả đối chiếu có dòng KHÔNG khớp (✗). Vẫn duyệt và đẩy vào Sổ Kho?')) return;
  btn.disabled = true; const old = btn.textContent; btn.textContent = 'Đang lưu…';
  try {
    const res = await sbFetch('resend_cases?id=eq.' + encodeURIComponent(id) + '&status=in.(' + def.from.join(',') + ')',
      { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify(def.body(note, (resendRows || []).find(x => String(x.id) === String(id)))) });
    if (!res || !res.length){
      alert('Case này vừa đổi trạng thái (task hoặc máy khác đã xử lý). Em tải lại danh sách.');
    } else if (btn.dataset.act === 'approve2'){
      let pushed = false;
      try { pushed = await resendPushSoKho(res[0]); } catch (e){ console.warn('[resend] chưa ghi được Sổ Kho', e); }
      if (!pushed) alert('Đã duyệt. Trang chưa tự ghi được vào Sổ Kho, lượt CSKH kế tiếp sẽ ghi.');
    }
    await refreshCskh();
  } catch (err){
    btn.disabled = false; btn.textContent = old;
    alert('Chưa lưu được: ' + err.message);
  }
}
