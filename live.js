/* ============================================================
   Tab "Live" — hiệu quả THUÊ NHÂN VIÊN LIVE. Chốt 29/12/2026, sửa 30/12/2026 (2 lần) theo
   chủ shop. Bản này = THEO TUẦN, chỉ số ROAS, có % huỷ/bom/trả.

   Bối cảnh: thuê 1 bạn live từ T10/2026, trả 100.000đ/giờ live + 1% GMV phiên live (GMV bạn
   ấy chụp màn hình lúc kết thúc live). Bạn live tự điền sheet lương. Chủ shop chốt:
   - 29/12: cần nhìn hiệu quả bạn live; số giờ bạn ấy tự ghi → phải xác minh trên sàn; cộng
     cả tiền QC GMV Max LIVE, hiện 2 chỉ số chưa gồm / đã gồm QC.
   - 30/12 (sáng): SÀN LÀM GỐC (giờ + GMV lấy từ file sàn, sheet chỉ để xác minh, ghi nhỏ thừa/
     thiếu); mọi buổi LIVE trên sometime.official từ T10 đều do bạn ấy live; số tổng toàn thời
     gian ở trên; số tổng phải CÙNG KỲ.
   - 30/12 (chiều): "muốn biết hiệu quả bạn live sớm nhất là 1 TUẦN để góp ý/thay đổi" → làm
     THEO TUẦN (không được thì tháng); thêm % trả hàng + bom hàng của đơn LIVE để đổi cách tư
     vấn; chỉ số chính = "1 đồng chi phí (QC + tiền live) thu về bao nhiêu doanh thu" như
     TikTok/Shopee đang hiện (ROAS), thay cho ROI theo lãi; tính luôn ROI TikTok tối thiểu khi
     xem ads hằng ngày; kiểm GMV file đơn hàng có khớp số LIVE của sàn không.

   MÔ HÌNH: mọi thứ quy về TỪNG NGÀY rồi gộp lên tuần (T2→CN) và tháng.
   Mỗi ngày:
     sàn (file "Tất cả đơn hàng" TikTok, đơn Order Channel = LIVE + Creator Handle của shop, đã
       thanh toán/COD, > 0đ — cùng luật computeKenhTikTok): số đơn, GMV, số huỷ trước giao, bom
       (huỷ sau khi đã gửi), trả/hoàn (Cancelation/Return Type = Return/Refund), khung giờ có đơn.
     giờ (file "Danh sách LIVE" của shop kéo vào tab, lưu Storage live-shop/<tháng>.json):
       thời lượng thật từng buổi. Chưa có → tạm dùng ca khai của sheet, đánh dấu.
     khai (payroll-live.json ← sheet lương live): ca, GMV, ghi chú — CHỈ để xác minh.
     QC (file "Live campaign data" theo kỳ bất kỳ — tuần cũng được — lưu live-shop/<tháng>.ads.json
       dạng danh sách kỳ; hoặc data.tiktok.ads.live của tháng đã chốt): Chi phí ròng × (1 + VAT
       10%), chia về từng ngày trong kỳ của file theo GMV LIVE ngày đó (file kỳ tháng → "phân bổ").
   Gộp (tuần/tháng/toàn kỳ):
     GMV          = Σ GMV sàn (ngày chưa có file sàn → GMV khai, đánh dấu)
     Giờ live     = Σ giờ sàn (tháng chưa có file LIVE → ca khai, đánh dấu)
     Tiền thuê    = đơn giá × giờ + hoa hồng × GMV
     QC           = Σ QC ngày
     ROAS chưa QC = GMV ÷ tiền thuê           ("1đ tiền live → bao nhiêu đ doanh thu")
     ROAS tổng    = GMV ÷ (tiền thuê + QC)    ← chỉ số chính, chỉ tính trên ngày CÓ số QC
     % huỷ+trả    = (huỷ + bom + trả) ÷ số đơn LIVE; tách nhỏ huỷ trước giao / bom / trả-hoàn
     Lãi gộp ước  = GMV × tỷ lệ hoàn thành × biên gộp TikTok của tháng (phụ, để biết ROAS hoà vốn)
     ROAS hoà vốn = 1 ÷ (tỷ lệ HT × biên − hoa hồng): ROAS tổng dưới mức này là lỗ.
   ROI TikTok tối thiểu khi xem ads hằng ngày (TikTok gọi "ROI" nhưng = doanh thu gộp ÷ chi phí
   ròng, chính là ROAS): (1 + VAT) ÷ (HT × biên − hoa hồng); nhân thêm hệ số GMV Max tự nhận cao
   hơn GMV LIVE thật (T11/2026: 86,9tr / 81,0tr = 1,07) để ra ngưỡng trên MÀN HÌNH TikTok.
   Mọi ROAS/ROI ở đây gán toàn bộ GMV phiên live cho bạn live (cận trên).
   ============================================================ */

const LV_KEY = 'svh_live_v1';
const LV_GAP_PHUT = 60;          // 2 đơn LIVE cách nhau quá 60' → coi là 2 phiên khác nhau
const LV_LECH_GMV = 0.2;         // GMV khai lệch sàn > 20% (và > 300k) → cờ
const LV_LECH_GMV_MIN = 300000;
const LV_STORAGE_PREFIX = 'live-shop/';

const LV_BAT_DAU = '2026-10'; // tháng bắt đầu thuê
const LV = {
  pay: null,        // payroll-live.json { byMonth, chiTiet: { 'YYYY-MM': { donGiaCa, hoaHong, tongLuongSheet, ngay:[...] } } }
  months: null,     // 'YYYY-MM' → { label, files, dt, gv, phi, gmvDat, ht, adsLive, segLive }
  thang: null,      // tháng gần nhất (dùng làm mặc định khi file kéo vào không tự biết tháng)
  moNgay: {},       // 'YYYY-MM' → đang mở bảng từng ngày
  san: {},          // 'YYYY-MM' → { status, nguon, theoNgay, tong, tuNgay, denNgay, err, tenFile }
  liveFile: {},     // 'YYYY-MM' → { status, sessions, theoNgay, err, tenFile, headers }
  ads: {},          // 'YYYY-MM' → { status:'ok'|'none', files:[{tu:'YYYY-MM-DD', den, chiPhiRong, doanhThu, donSKU, tenFile, nguon}] }
  kieu: 'tuan',     // biểu đồ: 'tuan' | 'thang'
  override: {},     // { donGiaCa, hoaHong, bien, tyLeHT, qcLive(đ chưa VAT) } — null/undefined = tự
  dropMsg: '',      // câu trạng thái của ô kéo file (giữ qua các lần vẽ lại)
  loading: false, err: null,
};

function lvLoadPrefs(){
  try {
    const p = JSON.parse(localStorage.getItem(LV_KEY) || 'null');
    if (!p) return;
    if (p.override && typeof p.override === 'object') LV.override = p.override;
    if (typeof p.thang === 'string') LV.thang = p.thang;
    if (p.kieu === 'thang' || p.kieu === 'tuan') LV.kieu = p.kieu;
  } catch (e){ /* máy chặn localStorage */ }
}
function lvSavePrefs(){
  try { localStorage.setItem(LV_KEY, JSON.stringify({ override: LV.override, thang: LV.thang, kieu: LV.kieu })); } catch (e){}
}

// ---------- tiện ích ----------
function lvNum(v){ return (v === null || v === undefined || v === '' || isNaN(Number(v))) ? null : Number(v); }
function lvMonthKey(row){
  const m = /(\d{1,2})\s*\/\s*(\d{4})/.exec(String(row.label || ''));
  if (m) return m[2] + '-' + String(m[1]).padStart(2, '0');
  if (row.period_start){
    const d = new Date(new Date(row.period_start).getTime() + 3 * 86400000);
    if (!isNaN(d)) return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  }
  return null;
}
function lvTenThang(key){ return 'T' + parseInt(key.slice(5), 10) + '/' + key.slice(0, 4); }
function lvSoNgay(key){ return new Date(+key.slice(0, 4), +key.slice(5, 7), 0).getDate(); }
function lvGio(h){ return (h === null || h === undefined) ? '—' : h.toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 1 }) + ' giờ'; }
function lvLan(x){ return (x === null || x === undefined || !isFinite(x)) ? '—' : x.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '×'; }
function lvHHMM(min){ return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(Math.round(min % 60)).padStart(2, '0'); }
// Tiền trong file sàn: "1,500,000 đ" / "1.500.000 ₫" / 1500000 / "1500000.5". parseVndCurrency
// của calc.js coi dấu phẩy là thập phân (hợp file tài chính) nên KHÔNG dùng cho GMV ở đây.
function lvTien(v){
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return v;
  let s = String(v).replace(/[^\d.,-]/g, '');
  if (!s) return 0;
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(s)) return Number(s.replace(/[.,]/g, ''));      // nhóm nghìn
  if (/^-?\d+[.,]\d{1,2}$/.test(s)) return Number(s.replace(',', '.'));                 // thập phân 1-2 số
  const lastSep = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  if (lastSep > 0 && (s.length - lastSep - 1) !== 3) return Number(s.slice(0, lastSep).replace(/[.,]/g, '') + '.' + s.slice(lastSep + 1)) || 0;
  return Number(s.replace(/[.,]/g, '')) || 0;
}
function lvVnd(v){ return (v === null || v === undefined) ? '—' : fmtVND(v); }
function lvTr(v){ return (v === null || v === undefined) ? '—' : fmtCompact(v); }

// "DD/MM/YYYY HH:MM:SS" (TikTok) hoặc "YYYY-MM-DD HH:MM" → { key, d, phut }
function lvParseThoiGian(v){
  if (!v) return null;
  if (v instanceof Date && !isNaN(v)) return { key: v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0'), d: v.getDate(), phut: v.getHours() * 60 + v.getMinutes() };
  // Ô ngày thật trong Excel → SheetJS (cellDates:false) trả số serial (ngày kể từ 30/12/1899)
  if (typeof v === 'number' && v > 20000 && v < 80000){
    const ms = Math.round((v - 25569) * 86400000); // 25569 = 01/01/1970
    const d = new Date(ms);
    return { key: d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'), d: d.getUTCDate(), phut: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) return { key: m[3] + '-' + m[2].padStart(2, '0'), d: +m[1], phut: m[4] ? (+m[4]) * 60 + (+m[5]) : null };
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return { key: m[1] + '-' + m[2], d: +m[3], phut: m[4] ? (+m[4]) * 60 + (+m[5]) : null };
  return null;
}

// ---------- tải dữ liệu ----------
async function refreshLive(){
  if (LV.loading) return;
  LV.loading = true; LV.err = null;
  renderLive();
  try {
    const [pay, raw] = await Promise.all([
      fetch('payroll-live.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null),
      sbFetch('monthly_reports?select=id,label,period_start,files,dt:data->tiktok->doanhThu,gv:data->tiktok->giaVon,phi:data->tiktok->phiSan,gmvDat:data->tiktok->gmvDat,ht:data->tiktok->hoanThanh,adsLive:data->tiktok->ads->live,segLive:data->kenhTikTok->donHang->seg->shopLive,trucTiep:data->kenhTikTok->dashboard->trucTiep,huy:data->tiktok->huy,tra:data->tiktok->tra,tongDon:data->tiktok->tongDon&order=period_start'),
    ]);
    LV.pay = pay;
    const months = {};
    for (const r of (raw || [])){
      const key = lvMonthKey(r);
      if (!key) continue;
      months[key] = { key, id: r.id, label: r.label, files: r.files || [], dt: lvNum(r.dt), gv: lvNum(r.gv), phi: lvNum(r.phi), gmvDat: lvNum(r.gmvDat), ht: lvNum(r.ht), adsLive: r.adsLive || null, segLive: r.segLive || null, trucTiep: r.trucTiep || null, huy: lvNum(r.huy), tra: lvNum(r.tra), tongDon: lvNum(r.tongDon) };
    }
    LV.months = months;
    const keys = lvCacThang();
    if (!LV.thang || !keys.includes(LV.thang)) LV.thang = keys[keys.length - 1] || null;
  } catch (err){
    console.error(err);
    LV.err = err.message || String(err);
  }
  LV.loading = false;
  renderLive();
  for (const k of lvCacThang()) await lvDamBaoSan(k); // tuần tự, mỗi tháng xong vẽ lại 1 lần
}

function lvCacThang(){
  const now = new Date();
  const cuoi = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  const out = [];
  let y = +LV_BAT_DAU.slice(0, 4), m = +LV_BAT_DAU.slice(5, 7);
  for (let i = 0; i < 60; i++){
    const k = y + '-' + String(m).padStart(2, '0');
    out.push(k);
    if (k >= cuoi) break;
    m++; if (m > 12){ m = 1; y++; }
  }
  return out;
}

// Tải file đơn hàng TikTok của tháng từ Storage + file LIVE (nếu đã lưu) — mỗi tháng 1 lần
async function lvDamBaoSan(key){
  if (!LV.san[key]){
    const mo = LV.months && LV.months[key];
    const f = mo && mo.files.find(x => x.key === 'tiktokOrders');
    if (!f){
      // tháng chưa chốt → ghép các file đơn hàng TUẦN mà PC đẩy lên Storage
      // (tools/day_don_hang_live_tuan.py, chạy sau lượt tải tuần, 0 token)
      LV.san[key] = { status: 'loading', nguon: 'tuan' };
      renderLive();
      try { LV.san[key] = await lvTaiDonHangTuan(key); }
      catch (err){ console.error(err); LV.san[key] = { status: 'err', err: err.message || String(err), nguon: 'tuan' }; }
    } else {
      LV.san[key] = { status: 'loading', nguon: 'file-thang', tenFile: f.name };
      renderLive();
      try {
        const ok = await window.__xlsxReady;
        if (!ok) throw new Error('Không tải được thư viện đọc Excel (SheetJS).');
        const res = await fetch(sbStoragePublicUrl(f.path));
        if (!res.ok) throw new Error('Tải file đơn hàng thất bại: ' + res.status);
        const buf = await res.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array', cellDates: false });
        LV.san[key] = Object.assign({ status: 'ok', nguon: 'file-thang', tenFile: f.name }, lvTinhTheoNgayTuWb(wb, key));
      } catch (err){
        console.error(err);
        LV.san[key] = { status: 'err', err: err.message || String(err), nguon: 'file-thang', tenFile: f.name };
      }
    }
  }
  if (!LV.ads[key]){
    LV.ads[key] = { status: 'loading' };
    let a = null;
    try {
      const res = await fetch(sbStoragePublicUrl(LV_STORAGE_PREFIX + key + '.ads.json'), { cache: 'no-cache' });
      if (res.ok){
        const j = await res.json();
        // bản cũ (29/12) lưu 1 object; bản mới lưu { files: [...] }
        const files = Array.isArray(j.files) ? j.files : (lvNum(j.chiPhiRong) !== null ? [lvAdsEntryTuObj(j, key)] : []);
        if (files.length) a = { status: 'ok', files, nguon: 'da-luu' };
      }
    } catch (e){ /* chưa có */ }
    if (!a){
      const mo = LV.months && LV.months[key];
      if (mo && mo.adsLive && lvNum(mo.adsLive.chiPhiRong) !== null)
        a = { status: 'ok', nguon: 'thang', files: [{ tu: key + '-01', den: key + '-' + String(lvSoNgay(key)).padStart(2, '0'), chiPhiRong: Number(mo.adsLive.chiPhiRong), doanhThu: lvNum(mo.adsLive.doanhThu), donSKU: lvNum(mo.adsLive.donSKU), tenFile: 'file Live campaign data của tháng đã chốt', nguon: 'thang' }] };
    }
    LV.ads[key] = a || { status: 'none', files: [] };
  }
  if (!LV.liveFile[key]){
    LV.liveFile[key] = { status: 'loading' };
    try {
      const res = await fetch(sbStoragePublicUrl(LV_STORAGE_PREFIX + key + '.json'), { cache: 'no-cache' });
      if (res.ok){
        const j = await res.json();
        LV.liveFile[key] = Object.assign({ status: 'ok', nguon: 'da-luu' }, lvGomLiveTheoNgay(j.sessions || [], key), { tenFile: j.tenFile, luuLuc: j.luuLuc });
      } else LV.liveFile[key] = { status: 'none' };
    } catch (e){ LV.liveFile[key] = { status: 'none' }; }
  }
  renderLive();
}

/** Ghép các file đơn hàng tuần (chỉ mục live-shop/don-hang/<tháng>.json) thành số sàn của tháng. */
async function lvTaiDonHangTuan(key){
  const res = await fetch(sbStoragePublicUrl(LV_STORAGE_PREFIX + 'don-hang/' + key + '.json'), { cache: 'no-cache' });
  if (!res.ok) return { status: 'none' };
  const j = await res.json();
  const files = (j.files || []).filter(x => x.path).sort((a, b) => String(a.tu).localeCompare(String(b.tu)));
  if (!files.length) return { status: 'none' };
  const ok = await window.__xlsxReady;
  if (!ok) throw new Error('Không tải được thư viện đọc Excel (SheetJS).');
  const theoNgay = {}; const tong = { soDon: 0, gmv: 0, huy: 0, bom: 0, tra: 0 };
  let tuNgay = 99, denNgay = 0, tongDonFile = 0; const ten = [];
  for (const f of files){
    const r = await fetch(sbStoragePublicUrl(f.path));
    if (!r.ok) continue;
    const wb = XLSX.read(await r.arrayBuffer(), { type: 'array', cellDates: false });
    const kq = lvTinhTheoNgayTuWb(wb, key);
    for (const [d, x] of Object.entries(kq.theoNgay)) theoNgay[d] = x; // tuần không chồng ngày nhau
    for (const k2 of Object.keys(tong)) tong[k2] += kq.tong[k2] || 0;
    tongDonFile += kq.tongDonFile;
    // tuần phủ tới đâu tính theo KỲ của file (không theo ngày có đơn), cắt trong tháng
    const tu = Math.max(1, f.tu && f.tu.slice(0, 7) === key ? +f.tu.slice(8) : 1);
    const den = f.den && f.den.slice(0, 7) === key ? +f.den.slice(8) : lvSoNgay(key);
    if (tu < tuNgay) tuNgay = tu; if (den > denNgay) denNgay = den;
    ten.push(f.ky || f.tenFile);
  }
  if (!ten.length) return { status: 'none' };
  return { status: 'ok', nguon: 'tuan', tenFile: ten.length + ' file tuần (' + ten.join(', ') + ')', theoNgay, tong, tuNgay: tuNgay === 99 ? 1 : tuNgay, denNgay, tongDonFile, thangKhac: {}, soNgayCoDon: Object.keys(theoNgay).length };
}

function lvAdsEntryTuObj(j, key){
  const mk = /(\d{2})\/(\d{2}) → (\d{2})\/(\d{2})/.exec(j.ky || '');
  const y = key.slice(0, 4);
  return { tu: mk ? y + '-' + mk[2] + '-' + mk[1] : key + '-01', den: mk ? y + '-' + mk[4] + '-' + mk[3] : key + '-' + String(lvSoNgay(key)).padStart(2, '0'),
    chiPhiRong: Number(j.chiPhiRong), doanhThu: lvNum(j.doanhThu), donSKU: lvNum(j.donSKU), tenFile: j.tenFile || '', nguon: 'da-luu' };
}

// Đơn LIVE của tài khoản shop theo từng ngày — cùng luật computeKenhTikTok (calc.js)
function lvTinhTheoNgayTuWb(wb, keyMuon){
  const ws = getSheet(wb, 'OrderSKUList');
  if (!ws) throw new Error('File không có sheet OrderSKUList — đây không phải file "Tất cả đơn hàng" TikTok.');
  const aoa = sheetToAOA(ws);
  const rows = rowsAsDicts(aoa, 0, 2);
  const hdr = rows.length ? Object.keys(rows[0]) : [];
  const C_CH = findColKey(hdr, [/^order\s*channel$/i]);
  const C_CR = findColKey(hdr, [/^creator\s*handle$/i]);
  if (!C_CH || !C_CR) throw new Error('File đơn hàng này chưa có cột Order Channel / Creator Handle (file xuất kiểu cũ) — không chia được kênh LIVE.');
  const C_AMT = findColKey(hdr, [/^order\s*amount$/i]);
  const C_PAID = findColKey(hdr, [/^paid\s*time$/i]);
  const C_PM = findColKey(hdr, [/^payment\s*method$/i]);
  const C_CT = findColKey(hdr, [/^created\s*time$/i]);
  const C_ST = findColKey(hdr, [/^order\s*status$/i]);
  const C_SHIP = findColKey(hdr, [/^shipped\s*time$/i]);
  const C_CRT = findColKey(hdr, [/^cancel+ation\/return\s*type$/i, /return\s*type/i]);
  const shopSet = new Set(TIKTOK_SHOP_HANDLES.map(h => h.toLowerCase()));
  const seen = new Set();
  const theoNgay = {};
  const thangKhac = {};
  let tongDonFile = 0;
  for (const r of rows){
    const oid = r['Order ID'];
    if (oid === undefined || oid === null || !/^\d{6,}$/.test(String(oid).trim())) continue;
    if (seen.has(oid)) continue;
    seen.add(oid);
    tongDonFile++;
    const amt = C_AMT ? num(r[C_AMT]) : 0;
    const daTra = (C_PAID && r[C_PAID]) || (C_PM && /khi giao h|cash on delivery|\bcod\b/i.test(nfc(String(r[C_PM] || ''))));
    if (!daTra || amt <= 0) continue;
    const ch = nfc(String(r[C_CH] || '')).toLowerCase();
    const cr = String(r[C_CR] || '').trim().toLowerCase();
    if (!/live/.test(ch) || !shopSet.has(cr)) continue;
    const t = lvParseThoiGian(C_CT ? r[C_CT] : null);
    if (!t) continue;
    if (t.key !== keyMuon){ thangKhac[t.key] = (thangKhac[t.key] || 0) + 1; continue; }
    const x = theoNgay[t.d] || (theoNgay[t.d] = { soDon: 0, gmv: 0, huy: 0, bom: 0, tra: 0, gmvHuyTra: 0, phut: [] });
    x.soDon++; x.gmv += amt;
    // huỷ / bom / trả — cùng cách sổ đang đếm: huỷ theo Order Status (ttStatusNorm), bom = huỷ
    // sau khi đã gửi (có Shipped Time), trả-hoàn theo cột Cancelation/Return Type
    const st = (C_ST && typeof ttStatusNorm === 'function') ? ttStatusNorm(r[C_ST]) : (C_ST && /h[uủ]y/i.test(String(r[C_ST] || '')) ? 'huy' : '');
    const crt = C_CRT ? String(r[C_CRT] || '') : '';
    if (st === 'huy'){ if (C_SHIP && r[C_SHIP]) x.bom++; else x.huy++; x.gmvHuyTra += amt; }
    else if (/return|refund|tr[aả]|ho[aà]n/i.test(crt)){ x.tra++; x.gmvHuyTra += amt; }
    if (t.phut !== null) x.phut.push(t.phut);
  }
  // khung giờ có đơn: tách phiên khi 2 đơn cách nhau > LV_GAP_PHUT
  let tongDon = 0, tongGmv = 0, tongHuy = 0, tongBom = 0, tongTra = 0;
  for (const d of Object.keys(theoNgay)){
    const x = theoNgay[d];
    tongDon += x.soDon; tongGmv += x.gmv; tongHuy += x.huy; tongBom += x.bom; tongTra += x.tra;
    x.phut.sort((a, b) => a - b);
    const phien = [];
    for (const p of x.phut){
      const last = phien[phien.length - 1];
      if (last && p - last.den <= LV_GAP_PHUT){ last.den = p; last.soDon++; }
      else phien.push({ tu: p, den: p, soDon: 1 });
    }
    x.phien = phien.map(p => ({ tu: p.tu, den: p.den, soDon: p.soDon, gio: (p.den - p.tu) / 60 }));
    x.gioCoDon = x.phien.reduce((s, p) => s + p.gio, 0);
    delete x.phut;
  }
  // tháng của file: ngày đầu/cuối có đơn LIVE (để biết file xuất tới ngày nào)
  const ngayCo = Object.keys(theoNgay).map(Number);
  // ngày cuối cùng có BẤT KỲ đơn nào trong file (mọi kênh) — biết file phủ tới đâu
  let denNgay = 0, tuNgay = 99;
  for (const r of rows){
    const t = lvParseThoiGian(C_CT ? r[C_CT] : null);
    if (t && t.key === keyMuon){ if (t.d > denNgay) denNgay = t.d; if (t.d < tuNgay) tuNgay = t.d; }
  }
  if (tuNgay === 99) tuNgay = 0;
  return { theoNgay, tong: { soDon: tongDon, gmv: tongGmv, huy: tongHuy, bom: tongBom, tra: tongTra }, tuNgay, denNgay, tongDonFile, thangKhac, soNgayCoDon: ngayCo.length };
}

// ---------- file "Danh sách LIVE" của shop (thời lượng thật) ----------
function lvParseThoiLuong(v){
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number'){
    if (v > 0 && v < 2) return v * 24;          // Excel lưu thời lượng dạng phần của ngày
    return v > 1440 ? v / 3600 : v / 60;         // số to → giây, số nhỏ → phút
  }
  const s = String(v).trim().toLowerCase();
  let m = s.match(/^(\d{1,3}):(\d{2})(?::(\d{2}))?$/);
  if (m) return (+m[1]) + (+m[2]) / 60 + (m[3] ? (+m[3]) / 3600 : 0);
  let h = 0, co = false;
  m = s.match(/(\d+(?:[.,]\d+)?)\s*(?:h|giờ|gio|hr|hour)/); if (m){ h += parseFloat(m[1].replace(',', '.')); co = true; }
  m = s.match(/(\d+)\s*(?:m(?!s)|phút|phut|min)/); if (m){ h += (+m[1]) / 60; co = true; }
  m = s.match(/(\d+)\s*(?:s|giây|giay|sec)/); if (m){ h += (+m[1]) / 3600; co = true; }
  if (co) return h;
  const n = parseFloat(s.replace(/\./g, '').replace(',', '.'));
  if (!isNaN(n)) return n > 1440 ? n / 3600 : n / 60;
  return null;
}

async function lvDocFileLive(file){
  const ok = await window.__xlsxReady;
  if (!ok) throw new Error('Không tải được thư viện đọc Excel (SheetJS).');
  let wb;
  if (/\.csv$/i.test(file.name)){
    const txt = await file.text();
    // raw:true — không thì SheetJS tự đổi "02/01/2026 13:05" thành ngày KIỂU MỸ (1/2) sai tháng
    wb = XLSX.read(txt, { type: 'string', raw: true });
  } else wb = await readWorkbook(file);
  const RE_TL = /thời lượng|thoi luong|duration|độ dài|do dai/i;
  const RE_BD = /bắt đầu|bat dau|start|thời gian phát|thoi gian phat|^thời gian$|^time$|ngày|date/i;
  const RE_GMV = /^gmv|gmv|doanh thu|doanh số|doanh so|revenue|sales/i;
  const RE_DON = /đơn|don hang|orders?$|sku đã bán|items? sold|sản phẩm đã bán/i;
  const RE_XEM = /người xem|nguoi xem|viewers|lượt xem|luot xem|views/i;
  const RE_TEN = /tiêu đề|tieu de|title|tên buổi|ten buoi|buổi live|live name/i;
  let best = null;
  for (const sn of wb.SheetNames){
    const aoa = sheetToAOA(wb.Sheets[sn]);
    for (let i = 0; i < Math.min(aoa.length, 15); i++){
      const row = (aoa[i] || []).map(c => nfc(String(c === null || c === undefined ? '' : c)).trim());
      const iTL = row.findIndex(c => RE_TL.test(c));
      const iGMV = row.findIndex(c => RE_GMV.test(c));
      if (iTL >= 0 && iGMV >= 0){
        best = { sn, aoa, hdrIdx: i, hdr: row, iTL, iGMV,
          iBD: row.findIndex((c, j) => j !== iTL && RE_BD.test(c)),
          iDON: row.findIndex((c, j) => j !== iTL && j !== iGMV && RE_DON.test(c)),
          iXEM: row.findIndex(c => RE_XEM.test(c)),
          iTEN: row.findIndex(c => RE_TEN.test(c)) };
        break;
      }
    }
    if (best) break;
  }
  if (!best){
    const hdrs = [];
    for (const sn of wb.SheetNames){ const aoa = sheetToAOA(wb.Sheets[sn]); for (let i = 0; i < Math.min(aoa.length, 5); i++) hdrs.push((aoa[i] || []).filter(c => c !== null && c !== '').slice(0, 12).join(' | ')); }
    throw new Error('Không nhận ra cột "Thời lượng" + "GMV" trong file. Các dòng đầu đọc được: ' + hdrs.filter(Boolean).slice(0, 4).join(' ‖ ') + ' — gửi tên cột này cho Claude để bổ sung.');
  }
  const sessions = [];
  for (let r = best.hdrIdx + 1; r < best.aoa.length; r++){
    const row = best.aoa[r] || [];
    const gio = lvParseThoiLuong(row[best.iTL]);
    const t = best.iBD >= 0 ? lvParseThoiGian(row[best.iBD]) : null;
    if (gio === null || !t) continue;
    const gmvRaw = row[best.iGMV];
    const gmv = lvTien(gmvRaw);
    sessions.push({ key: t.key, d: t.d, phut: t.phut, gio, gmv: gmv || 0,
      don: best.iDON >= 0 ? (lvTien(row[best.iDON]) || 0) : null,
      xem: best.iXEM >= 0 ? (lvTien(row[best.iXEM]) || 0) : null,
      ten: best.iTEN >= 0 ? String(row[best.iTEN] || '').slice(0, 60) : '',
      thoiLuongRaw: String(row[best.iTL]) });
  }
  if (!sessions.length) throw new Error('Nhận ra cột nhưng không đọc được dòng buổi LIVE nào (thiếu ngày bắt đầu hoặc thời lượng).');
  return { sessions, headers: best.hdr.filter(Boolean) };
}

function lvGomLiveTheoNgay(sessions, key){
  const theoNgay = {};
  let tongGio = 0, tongGmv = 0, soPhien = 0;
  for (const s of sessions){
    if (s.key !== key) continue;
    const x = theoNgay[s.d] || (theoNgay[s.d] = { gio: 0, gmv: 0, soPhien: 0, phien: [] });
    x.gio += s.gio; x.gmv += s.gmv; x.soPhien++; x.phien.push(s);
    tongGio += s.gio; tongGmv += s.gmv; soPhien++;
  }
  return { sessions, theoNgay, tong: { gio: tongGio, gmv: tongGmv, soPhien } };
}

async function lvNhanFileKeoTha(file){
  // renderLive() vẽ lại cả ô kéo file → phải lưu câu trạng thái vào LV.dropMsg và tìm lại phần tử mỗi lần
  const say = (t) => { LV.dropMsg = t; const st = document.getElementById('lv-drop-status'); if (st) st.textContent = t; };
  say('Đang đọc "' + file.name + '"…');
  try {
    const ok = await window.__xlsxReady;
    if (!ok) throw new Error('Không tải được thư viện đọc Excel (SheetJS).');
    // Nhận biết: file đơn hàng TikTok (sheet OrderSKUList) hay file Danh sách LIVE
    let wb = null;
    if (!/\.csv$/i.test(file.name)) wb = await readWorkbook(file);
    // File "Live campaign data" (QC GMV Max LIVE): dòng 1 có "ID chiến dịch" + "Số lượt xem phiên LIVE" (cùng luật detectFile của calc.js)
    if (wb){
      const aoa0 = sheetToAOA(getSheet(wb));
      const h0 = new Set((aoa0[0] || []).map(c => nfc(String(c === null || c === undefined ? '' : c)).trim()));
      if (h0.has('ID chiến dịch')){
        if (!h0.has('Số lượt xem phiên LIVE')) throw new Error('Đây là file quảng cáo GMV Max nhưng KHÔNG phải bản LIVE (thiếu cột "Số lượt xem phiên LIVE") — xuất lại ở tab LIVE GMV Max.');
        const warns = [];
        const qc = parseTiktokAdsCampaign(aoa0, 'LIVE', warns);
        if (!qc) throw new Error(warns.join(' ') || 'Không đọc được file quảng cáo LIVE.');
        // kỳ của file lấy từ tên file "Live campaign data 2026-12-01 - 2026-12-07" (xuất kỳ TUẦN cũng được)
        const mk = file.name.match(/(\d{4})-(\d{2})-(\d{2})\D+(\d{4})-(\d{2})-(\d{2})/);
        if (!mk) throw new Error('Tên file không có kỳ "YYYY-MM-DD - YYYY-MM-DD" nên sổ không biết tiền QC này thuộc ngày nào — giữ nguyên tên file TikTok xuất ra rồi kéo lại.');
        const tu = `${mk[1]}-${mk[2]}-${mk[3]}`, den = `${mk[4]}-${mk[5]}-${mk[6]}`;
        const key = tu.slice(0, 7);
        const entry = { tu, den, chiPhiRong: qc.chiPhiRong, doanhThu: qc.doanhThu, donSKU: qc.donSKU, soChienDich: qc.soChienDich, tenFile: file.name, luuLuc: new Date().toISOString(), nguon: 'keo-tha' };
        const cur = (LV.ads[key] && LV.ads[key].status === 'ok' && LV.ads[key].nguon !== 'thang') ? LV.ads[key].files.slice() : [];
        // cùng kỳ → thay; kỳ chồng lấn → thay luôn kỳ cũ bị chồng (file mới là đúng nhất)
        const files = cur.filter(f => !(f.tu <= den && f.den >= tu)).concat([entry]).sort((a, b) => a.tu.localeCompare(b.tu));
        LV.ads[key] = { status: 'ok', nguon: 'keo-tha', files };
        renderLive();
        say(`Đã đọc QC LIVE kỳ ${tu.slice(8)}/${tu.slice(5, 7)} → ${den.slice(8)}/${den.slice(5, 7)}: chi phí ròng ${fmtVND(qc.chiPhiRong)} → ${fmtVND(qc.chiPhiRong * (1 + TT_ADS_VAT))} gồm VAT. Đang lưu…`);
        try {
          await sbStorageUpload(LV_STORAGE_PREFIX + key + '.ads.json', new Blob([JSON.stringify({ files })], { type: 'application/json' }));
          LV.ads[key].nguon = 'da-luu';
          say(`Đã lưu QC LIVE kỳ ${tu.slice(8)}/${tu.slice(5, 7)} → ${den.slice(8)}/${den.slice(5, 7)}: ${fmtVND(qc.chiPhiRong)} chưa VAT (${lvTenThang(key)} hiện có ${files.length} kỳ).`);
        } catch (e){ say(`Đã đọc QC LIVE nhưng KHÔNG lưu được lên Storage (${e.message}) — chỉ dùng trên máy này.`); }
        renderLive();
        return;
      }
    }
    if (wb && wb.SheetNames.some(sn => nfc(sn) === 'OrderSKUList')){
      // file đơn hàng → đối chiếu theo tháng đang xem (hoặc tháng có nhiều đơn nhất trong file)
      let key = LV.thang;
      let kq;
      try { kq = lvTinhTheoNgayTuWb(wb, key); } catch (e){ throw e; }
      if (!kq.soNgayCoDon && Object.keys(kq.thangKhac).length){
        key = Object.entries(kq.thangKhac).sort((a, b) => b[1] - a[1])[0][0];
        kq = lvTinhTheoNgayTuWb(wb, key);
      }
      LV.san[key] = Object.assign({ status: 'ok', nguon: 'keo-tha', tenFile: file.name }, kq);
      say(`Đã đối chiếu ${lvTenThang(key)} bằng file đơn hàng vừa kéo (${fmtInt(kq.tong.soDon)} đơn LIVE của shop, ${fmtInt(kq.tongDonFile)} đơn trong file, tới ngày ${kq.denNgay}). Chỉ dùng trên máy này, không lưu.`);
      renderLive();
      return;
    }
    const r = await lvDocFileLive(file);
    // tháng của file = tháng có nhiều buổi nhất
    const dem = {};
    for (const s of r.sessions) dem[s.key] = (dem[s.key] || 0) + 1;
    const key = Object.entries(dem).sort((a, b) => b[1] - a[1])[0][0];
    const gom = lvGomLiveTheoNgay(r.sessions, key);
    LV.liveFile[key] = Object.assign({ status: 'ok', nguon: 'keo-tha', tenFile: file.name, headers: r.headers }, gom);
    LV.moNgay[key] = LV.moNgay[key] || false;
    renderLive();
    say(`Đã đọc ${gom.tong.soPhien} buổi LIVE ${lvTenThang(key)} (tổng ${lvGio(gom.tong.gio)}). Đang lưu lên Storage để lần sau khỏi kéo lại…`);
    try {
      const body = JSON.stringify({ tenFile: file.name, luuLuc: new Date().toISOString(), headers: r.headers, sessions: r.sessions.filter(s => s.key === key) });
      await sbStorageUpload(LV_STORAGE_PREFIX + key + '.json', new Blob([body], { type: 'application/json' }));
      LV.liveFile[key].nguon = 'da-luu';
      say(`Đã đọc ${gom.tong.soPhien} buổi LIVE ${lvTenThang(key)} (tổng ${lvGio(gom.tong.gio)}) và lưu lên Storage.`);
    } catch (e){
      say(`Đã đọc ${gom.tong.soPhien} buổi LIVE nhưng KHÔNG lưu được lên Storage (${e.message}) — chỉ dùng trên máy này.`);
    }
    renderLive();
  } catch (err){
    console.error(err);
    say('Không đọc được file: ' + (err.message || err));
  }
}

// ---------- tham số ----------
function lvThamSo(key){
  const ct = (LV.pay && LV.pay.chiTiet && LV.pay.chiTiet[key]) || {};
  const o = LV.override || {};
  const ts = {
    donGiaCa: lvNum(o.donGiaCa) !== null ? Number(o.donGiaCa) : (ct.donGiaCa || 100000),
    hoaHong: lvNum(o.hoaHong) !== null ? Number(o.hoaHong) / 100 : (ct.hoaHong !== undefined ? ct.hoaHong : 0.01),
    bien: null, tyLeHT: null, nguonBien: null, vat: (typeof TT_ADS_VAT !== 'undefined') ? TT_ADS_VAT : 0.1,
    tuDong: { donGiaCa: ct.donGiaCa || 100000, hoaHong: ct.hoaHong !== undefined ? ct.hoaHong : 0.01, bien: null, tyLeHT: null },
  };
  const keys = Object.keys(LV.months || {}).sort();
  let src = null;
  for (let i = keys.length - 1; i >= 0; i--){
    const m = LV.months[keys[i]];
    if (keys[i] > key) continue;
    if (m.dt && m.gv !== null && m.phi !== null && m.dt > 0){ src = m; break; }
  }
  if (src){
    ts.tuDong.bien = (src.dt - src.gv - src.phi) / src.dt;
    ts.tuDong.tyLeHT = src.gmvDat ? Math.min(1, src.dt / src.gmvDat) : 1;
    ts.nguonBien = src.key;
  }
  ts.bien = lvNum(o.bien) !== null ? Number(o.bien) / 100 : ts.tuDong.bien;
  ts.tyLeHT = lvNum(o.tyLeHT) !== null ? Number(o.tyLeHT) / 100 : ts.tuDong.tyLeHT;
  return ts;
}

// ---------- mô hình TỪNG NGÀY ----------
function lvISO(y, m, d){ return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
function lvHomNay(){ const n = new Date(); return lvISO(n.getFullYear(), n.getMonth() + 1, n.getDate()); }
function lvDateOf(iso){ return new Date(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)); }
function lvFmtNgay(iso){ return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
function lvFmtNgayDu(iso){ return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }

/** Danh sách ngày từ đầu kỳ thuê tới hôm nay, mỗi ngày gom đủ sàn / giờ / khai / QC. */
function lvNgayList(){
  const thangs = lvCacThang();
  const homNay = lvHomNay();
  const days = [];
  const tsThang = {};
  for (const key of thangs){
    tsThang[key] = lvThamSo(key);
    const ct = (LV.pay && LV.pay.chiTiet && LV.pay.chiTiet[key]) || { ngay: [] };
    const khai = {}; for (const x of (ct.ngay || [])) khai[x.d] = x;
    const san = LV.san[key] && LV.san[key].status === 'ok' ? LV.san[key] : null;
    const lf = LV.liveFile[key] && LV.liveFile[key].status === 'ok' ? LV.liveFile[key] : null;
    const soNgay = lvSoNgay(key);
    const sanDen = san ? (san.denNgay || soNgay) : 0;
    for (let d = 1; d <= soNgay; d++){
      const iso = key + '-' + String(d).padStart(2, '0');
      if (iso > homNay) break;
      const k = khai[d] || null, s = san ? (san.theoNgay[d] || null) : null, l = lf ? (lf.theoNgay[d] || null) : null;
      const sanBiet = !!san && d >= (san.tuNgay || 1) && d <= sanDen;
      const ca = k ? (k.ca1 || 0) + 0.5 * (k.ca30 || 0) : 0;
      const gmvKhaiTT = k ? (k.tiktok || 0) : 0, gmvKhaiSP = k ? (k.shopee || 0) : 0;
      days.push({
        iso, key, d, thu: k ? k.thu : '', ts: tsThang[key],
        coGioSan: !!lf, gioSan: l ? l.gio : 0, soPhien: l ? l.soPhien : 0, gmvLiveFile: l ? l.gmv : 0,
        sanBiet, s, soDon: s ? s.soDon : 0, gmvSan: s ? s.gmv : 0, huy: s ? s.huy : 0, bom: s ? s.bom : 0, tra: s ? s.tra : 0, gioCoDon: s ? s.gioCoDon : 0,
        ca, gmvKhaiTT, gmvKhaiSP, ghiChu: k ? k.ghiChu : '', caRaw: k ? k.caRaw : '',
        // số DÙNG để tính (sàn gốc, thiếu thì khai)
        gio: lf ? (l ? l.gio : 0) : ca,
        gmvTT: sanBiet ? (s ? s.gmv : 0) : gmvKhaiTT,
        gmvSP: gmvKhaiSP,
        qc: 0, qcBiet: false, qcPhanBo: false,
      });
    }
  }
  // ---- chia tiền QC về từng ngày theo GMV LIVE trong kỳ của từng file ----
  const byIso = {}; for (const x of days) byIso[x.iso] = x;
  for (const key of thangs){
    const a = LV.ads[key];
    if (!a || a.status !== 'ok') continue;
    for (const f of a.files){
      const tien = (Number(f.chiPhiRong) || 0) * (1 + tsThang[key].vat);
      const trong = days.filter(x => x.iso >= f.tu && x.iso <= f.den);
      if (!trong.length) continue;
      const tongGmv = trong.reduce((t, x) => t + x.gmvTT, 0);
      const dai = trong.length > 7; // kỳ dài hơn 1 tuần → số tuần là phân bổ
      for (const x of trong){
        x.qc += tongGmv > 0 ? tien * x.gmvTT / tongGmv : tien / trong.length;
        x.qcBiet = true; if (dai) x.qcPhanBo = true; if (!x.qcDen || f.den > x.qcDen) x.qcDen = f.den;
      }
    }
  }
  // override QC gõ tay cho tháng hiện tại (chưa có file): coi là 1 kỳ từ 01 tới hôm nay
  const o = LV.override || {};
  const cur = thangs[thangs.length - 1];
  if (lvNum(o.qcLive) !== null && !(LV.ads[cur] && LV.ads[cur].status === 'ok' && LV.ads[cur].files.length)){
    const trong = days.filter(x => x.key === cur);
    const tien = Number(o.qcLive) * (1 + tsThang[cur].vat);
    const tongGmv = trong.reduce((t, x) => t + x.gmvTT, 0);
    for (const x of trong){ x.qc = tongGmv > 0 ? tien * x.gmvTT / tongGmv : tien / Math.max(1, trong.length); x.qcBiet = true; x.qcPhanBo = true; x.qcGoTay = true; x.qcDen = lvHomNay(); }
  }
  return days;
}

function lvNgayCoSo(x){ return x.gio > 0 || x.gmvTT > 0 || x.gmvSP > 0 || x.soDon > 0 || x.ca > 0; }

/** Gộp 1 nhóm ngày thành bộ chỉ số. */
function lvGop(days, info){
  const D = days.filter(lvNgayCoSo);
  const S = (f) => D.reduce((t, x) => t + (f(x) || 0), 0);
  const g = Object.assign({}, info, { soNgay: D.length, coSo: D.length > 0 });
  g.gio = S(x => x.gio); g.gmvTT = S(x => x.gmvTT); g.gmvSP = S(x => x.gmvSP); g.gmv = g.gmvTT + g.gmvSP;
  g.soDon = S(x => x.soDon); g.huy = S(x => x.huy); g.bom = S(x => x.bom); g.tra = S(x => x.tra);
  g.soDonSan = D.filter(x => x.sanBiet).reduce((t, x) => t + x.soDon, 0);
  g.tyLeHuy = g.soDonSan ? g.huy / g.soDonSan : null; g.tyLeBom = g.soDonSan ? g.bom / g.soDonSan : null; g.tyLeTra = g.soDonSan ? g.tra / g.soDonSan : null;
  // chủ shop chốt 30/12/2026 tối: chỉ xem BOM + TRẢ (huỷ trước giao không tính — khách đổi ý trước khi gửi, không tốn gì)
  g.tyLeBomTra = g.soDonSan ? (g.bom + g.tra) / g.soDonSan : null;
  g.tyLeHuyTra = g.tyLeBomTra;
  g.chiPhi = S(x => x.ts.donGiaCa * x.gio + x.ts.hoaHong * (x.gmvTT + x.gmvSP));
  g.laiGop = D.every(x => x.ts.bien !== null && x.ts.tyLeHT !== null) ? S(x => (x.gmvTT + x.gmvSP) * x.ts.tyLeHT * x.ts.bien) : null;
  g.laiSau = g.laiGop === null ? null : g.laiGop - g.chiPhi;
  g.roasThue = g.chiPhi > 0 ? g.gmv / g.chiPhi : null;
  // đã gồm QC: chỉ trên ngày có số QC (cùng kỳ)
  const Q = D.filter(x => x.qcBiet);
  g.coQc = Q.length > 0; g.duQc = Q.length === D.length;
  g.qc = Q.reduce((t, x) => t + x.qc, 0);
  g.gmvQ = Q.reduce((t, x) => t + x.gmvTT + x.gmvSP, 0);
  g.chiPhiQ = Q.reduce((t, x) => t + x.ts.donGiaCa * x.gio + x.ts.hoaHong * (x.gmvTT + x.gmvSP), 0);
  g.laiGopQ = Q.length && Q.every(x => x.ts.bien !== null) ? Q.reduce((t, x) => t + (x.gmvTT + x.gmvSP) * x.ts.tyLeHT * x.ts.bien, 0) : null;
  g.laiSauQc = g.laiGopQ === null ? null : g.laiGopQ - g.chiPhiQ - g.qc;
  g.roasTong = (g.coQc && (g.chiPhiQ + g.qc) > 0) ? g.gmvQ / (g.chiPhiQ + g.qc) : null;
  g.qcPhanBo = Q.some(x => x.qcPhanBo); g.qcGoTay = Q.some(x => x.qcGoTay);
  g.gmvMoiGio = g.gio > 0 ? g.gmv / g.gio : null;
  // nguồn
  g.gioKhai = D.some(x => !x.coGioSan && x.gio > 0); g.gioSanDu = D.every(x => x.coGioSan);
  g.gmvKhai = D.some(x => !x.sanBiet && x.gmvTT > 0); g.gmvSanDu = D.every(x => x.sanBiet);
  g.tu = D.length ? D[0].iso : null; g.den = D.length ? D[D.length - 1].iso : null;
  // kỳ có QC kết thúc ở ngày cuối của file QC (không phải ngày cuối có đơn), nhưng không quá ngày cuối có số
  g.denQ = Q.length ? (Q.reduce((m, x) => (x.qcDen && x.qcDen > m) ? x.qcDen : m, Q[Q.length - 1].iso) > g.den ? g.den : Q.reduce((m, x) => (x.qcDen && x.qcDen > m) ? x.qcDen : m, Q[Q.length - 1].iso)) : null;
  // xác minh khai
  g.caKhai = S(x => x.ca); g.gmvKhaiTT = S(x => x.gmvKhaiTT); g.gioSan = S(x => x.gioSan); g.gmvSan = D.filter(x => x.sanBiet).reduce((t, x) => t + x.gmvSan, 0);
  g.gmvLiveFile = S(x => x.gmvLiveFile);
  g.days = D;
  return g;
}

function lvTuanList(days){
  const map = {};
  for (const x of days){
    const dt = lvDateOf(x.iso);
    const dow = (dt.getDay() + 6) % 7; // T2 = 0
    const mon = new Date(dt); mon.setDate(dt.getDate() - dow);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    const kMon = lvISO(mon.getFullYear(), mon.getMonth() + 1, mon.getDate());
    const kSun = lvISO(sun.getFullYear(), sun.getMonth() + 1, sun.getDate());
    if (!map[kMon]){
      // số tuần ISO
      const t = new Date(Date.UTC(mon.getFullYear(), mon.getMonth(), mon.getDate()));
      const dayNum = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dayNum);
      const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
      const wk = Math.ceil((((t - y0) / 86400000) + 1) / 7);
      map[kMon] = { kMon, kSun, wk, days: [] };
    }
    map[kMon].days.push(x);
  }
  return Object.values(map).sort((a, b) => a.kMon.localeCompare(b.kMon)).map(w => lvGop(w.days, { loai: 'tuan', key: w.kMon, label: 'T' + w.wk + ' · ' + lvFmtNgay(w.kMon) + '–' + lvFmtNgay(w.kSun), short: 'T' + w.wk, kMon: w.kMon, kSun: w.kSun }));
}
function lvThangList(days){
  return lvCacThang().map(key => lvGop(days.filter(x => x.key === key), { loai: 'thang', key, label: lvTenThang(key), short: lvTenThang(key).replace('/20', '/') }));
}

// Ngưỡng ROI TikTok tối thiểu khi xem ads hằng ngày
function lvNguongRoi(){
  const cur = lvCacThang().slice(-1)[0];
  const ts = lvThamSo(cur);
  if (ts.bien === null || ts.tyLeHT === null) return null;
  const mau = ts.tyLeHT * ts.bien - ts.hoaHong;
  if (mau <= 0) return null;
  const that = (1 + ts.vat) / mau;
  // hệ số GMV Max tự nhận ÷ GMV LIVE sàn — tháng gần nhất có cả 2
  let heSo = null, thangHeSo = null;
  for (const key of lvCacThang().slice().reverse()){
    const mo = LV.months && LV.months[key];
    const a = LV.ads[key];
    const dtAds = a && a.status === 'ok' ? a.files.reduce((t, f) => t + (Number(f.doanhThu) || 0), 0) : 0;
    const gmv = mo && mo.segLive ? Number(mo.segLive.gmv) : 0;
    if (dtAds > 0 && gmv > 0){ heSo = dtAds / gmv; thangHeSo = key; break; }
  }
  return { that, manHinh: heSo ? that * heSo : that, heSo, thangHeSo, mau, ts, nguonBien: ts.nguonBien };
}

// ---------- vẽ ----------
function buildLiveScreenHTML(){
  return `<style>${LV_CSS}</style><div id="lv-root"></div>`;
}
function lvCoHtml(co){
  if (!co.length) return '';
  return co.map(c => `<div class="lv-co lv-co-${c.loai}">${c.loai === 'bad' ? '🔴' : c.loai === 'warn' ? '⚠️' : 'ℹ️'} ${esc(c.text)}</div>`).join('');
}
function lvPhienHtml(s){
  if (!s || !s.phien || !s.phien.length) return '<span class="lv-faint">—</span>';
  return s.phien.map(p => p.soDon === 1
    ? `<span class="lv-phien">${lvHHMM(p.tu)} <i>(1 đơn)</i></span>`
    : `<span class="lv-phien">${lvHHMM(p.tu)}–${lvHHMM(p.den)} <i>(${p.soDon} đơn, ${lvGio(p.gio)})</i></span>`).join('<br>');
}
function lvChenh(v, fmt){
  if (v === null || v === undefined) return '<span class="lv-faint">chưa có số sàn</span>';
  if (Math.abs(v) < 1e-9) return '<span class="lv-ok">khớp</span>';
  return v > 0 ? `<span class="lv-warn-t">khai thừa ${fmt(v)}</span>` : `<span class="lv-ok">khai thiếu ${fmt(-v)}</span>`;
}
function lvPct(v, d){ return (v === null || v === undefined) ? '—' : fmtPct(v, d === undefined ? 1 : d); }
function lvRoasCls(v, hoaVon){ return v === null ? '' : (hoaVon && v < hoaVon ? 'lv-warn-t' : 'lv-ok'); }

function lvBarSvg(items, fmt, opts){
  opts = opts || {};
  const W = 320, H = 130, padL = 6, padR = 6, padT = 18, padB = 22;
  const vals = items.map(x => x.v === null || x.v === undefined ? null : x.v);
  const nums = vals.filter(v => v !== null);
  if (!nums.length) return `<div class="lv-empty">chưa có số</div>`;
  const max = Math.max(0, ...nums, opts.duong || 0), min = Math.min(0, ...nums);
  const span = (max - min) || 1;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const n = items.length, slot = innerW / n, bw = Math.min(40, slot * 0.62);
  const y = (v) => padT + (max - v) / span * innerH;
  const y0 = y(0);
  let out = `<svg viewBox="0 0 ${W} ${H}" class="lv-svg" preserveAspectRatio="none" aria-hidden="true">`;
  out += `<line x1="${padL}" x2="${W - padR}" y1="${y0}" y2="${y0}" stroke="var(--line-strong)" stroke-width="1"/>`;
  if (opts.duong){ const yd = y(opts.duong); out += `<line x1="${padL}" x2="${W - padR}" y1="${yd}" y2="${yd}" stroke="var(--warn)" stroke-width="1" stroke-dasharray="4 3"/><text x="${W - padR}" y="${yd - 3}" text-anchor="end" font-size="9.5" fill="var(--warn)">${esc(opts.duongTen || '')}</text>`; }
  const nhieu = n > 8;
  items.forEach((it, i) => {
    const cx = padL + slot * i + slot / 2;
    if (it.v === null || it.v === undefined){
      out += `<text x="${cx}" y="${y0 - 6}" text-anchor="middle" font-size="9" fill="var(--ink-faint)">—</text>`;
    } else {
      const top = Math.min(y(it.v), y0), h = Math.max(1.5, Math.abs(y(it.v) - y0));
      const fill = it.v < 0 ? 'var(--warn)' : (it.nhat ? 'var(--ink-faint)' : (opts.mau || 'var(--accent)'));
      out += `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${h}" rx="3" fill="${fill}" opacity="${it.nhat ? .55 : .9}"/>`;
      if (!nhieu || i % 2 === (n - 1) % 2) out += `<text x="${cx}" y="${it.v < 0 ? y(it.v) + 11 : top - 4}" text-anchor="middle" font-size="${nhieu ? 9 : 10.5}" font-weight="700" fill="var(--ink)">${esc(fmt(it.v))}</text>`;
    }
    if (!nhieu || i % 2 === (n - 1) % 2) out += `<text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="${nhieu ? 9 : 10.5}" fill="var(--ink-soft)">${esc(it.label)}</text>`;
  });
  return out + '</svg>';
}

function lvBangNgayHtml(T){
  const D = T.days;
  if (!D.length) return '<p class="lv-empty">Chưa có ngày nào có số.</p>';
  return `<div class="lv-scroll"><table class="dtable lv-table lv-table-ngay"><thead><tr>
      <th>Ngày</th><th style="text-align:right">Sàn: giờ LIVE</th><th style="text-align:right">Sàn: GMV LIVE</th><th style="text-align:right">Bom · trả <span class="lv-faint">(huỷ)</span></th><th>Sàn: khung giờ có đơn</th><th style="text-align:right">Khai: ca</th><th style="text-align:right">Khai: GMV</th><th style="text-align:right">Tiền thuê</th><th style="text-align:right">QC</th><th>Xác minh & ghi chú</th>
    </tr></thead><tbody>${D.map(x => {
      const co = [];
      if (x.ca > 0 && x.sanBiet && !x.soDon) co.push({ loai: 'warn', text: 'Khai có live, sàn không có đơn LIVE nào' });
      if (!x.ca && (x.soDon >= 2 || x.soPhien)) co.push({ loai: 'info', text: 'Sàn có live nhưng sheet không khai' });
      if (x.coGioSan && Math.abs(x.ca - x.gioSan) >= 0.25) co.push({ loai: x.ca > x.gioSan ? 'bad' : 'info', text: x.ca > x.gioSan ? 'Khai THỪA ' + lvGio(x.ca - x.gioSan) : 'Khai thiếu ' + lvGio(x.gioSan - x.ca) });
      const lechG = x.sanBiet ? x.gmvKhaiTT - x.gmvSan : null;
      if (lechG !== null && Math.abs(lechG) > LV_LECH_GMV_MIN && Math.abs(lechG) / Math.max(x.gmvKhaiTT, x.gmvSan, 1) > LV_LECH_GMV) co.push({ loai: lechG > 0 ? 'warn' : 'info', text: (lechG > 0 ? 'GMV khai cao hơn sàn ' : 'GMV khai thấp hơn sàn ') + fmtVND(Math.abs(lechG)) });
      if (!x.coGioSan && x.soDon && x.ca > 0 && x.gioCoDon > x.ca + 1) co.push({ loai: 'info', text: 'Đơn LIVE rải ' + lvGio(x.gioCoDon) + ', khai ' + lvGio(x.ca) + ' — cần file Danh sách LIVE để chắc' });
      if (x.caRaw && !/^1\s*h$/i.test(x.caRaw)) co.push({ loai: 'info', text: 'Ô ca ghi "' + x.caRaw + '" (đếm 1 ca)' });
      const chiPhi = x.ts.donGiaCa * x.gio + x.ts.hoaHong * (x.gmvTT + x.gmvSP);
      return `<tr class="${co.some(c => c.loai === 'bad') ? 'lv-r-bad' : co.some(c => c.loai === 'warn') ? 'lv-r-warn' : ''}">
      <td><b>${x.d}</b> <span class="lv-faint">${esc(x.thu)}</span></td>
      <td class="num">${x.coGioSan ? lvGio(x.gioSan) + (x.soPhien ? '<br><span class="lv-faint">' + x.soPhien + ' buổi</span>' : '') : '<span class="lv-faint">chưa có file</span>'}</td>
      <td class="num">${!x.sanBiet ? '<span class="lv-faint">chưa có file</span>' : x.soDon ? lvVnd(x.gmvSan) + '<br><span class="lv-faint">' + x.soDon + ' đơn</span>' : '<span class="lv-faint">0 đơn</span>'}</td>
      <td class="num">${x.sanBiet && x.soDon ? `${x.bom} · ${x.tra} <span class="lv-faint">(${x.huy})</span><br><span class="lv-faint">${lvPct((x.bom + x.tra) / x.soDon, 0)}</span>` : '<span class="lv-faint">—</span>'}</td>
      <td>${x.sanBiet ? lvPhienHtml(x.s) : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${x.ca ? x.ca.toLocaleString('vi-VN') : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${x.gmvKhaiTT || x.gmvKhaiSP ? lvVnd(x.gmvKhaiTT) + (x.gmvKhaiSP ? '<br><span class="lv-faint">+ Shopee ' + lvVnd(x.gmvKhaiSP) + '</span>' : '') : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${lvVnd(chiPhi)}<br><span class="lv-faint">${lvGio(x.gio)}${x.coGioSan ? '' : ' (khai)'}</span></td>
      <td class="num">${x.qcBiet ? lvVnd(x.qc) + (x.qcPhanBo ? '<br><span class="lv-faint">phân bổ</span>' : '') : '<span class="lv-faint">—</span>'}</td>
      <td class="lv-td-note">${x.ghiChu ? '<div class="lv-ghichu">“' + esc(x.ghiChu) + '”</div>' : ''}${lvCoHtml(co)}</td>
    </tr>`; }).join('')}</tbody></table></div>`;
}

function lvNguonHtml(g){
  const a = [];
  a.push(g.gioSanDu ? '<span class="lv-ok">giờ: sàn</span>' : g.gioKhai ? '<span class="lv-warn-t">giờ: tạm theo khai</span>' : '<span class="lv-faint">giờ: —</span>');
  a.push(g.gmvSanDu ? '<span class="lv-ok">GMV: sàn</span>' : g.gmvKhai ? '<span class="lv-warn-t">GMV: tạm theo khai</span>' : '<span class="lv-proc">GMV: sàn 1 phần</span>');
  a.push(!g.coQc ? '<span class="lv-warn-t">QC: chưa</span>' : g.qcGoTay ? '<span class="lv-proc">QC: gõ tay</span>' : g.qcPhanBo ? '<span class="lv-proc">QC: phân bổ từ kỳ dài</span>' : '<span class="lv-ok">QC: đúng kỳ</span>');
  return a.join('<br>');
}

function renderLive(){
  const root = document.getElementById('lv-root');
  if (!root) return;
  const keys = lvCacThang();
  LV.thang = keys[keys.length - 1];
  const head = `<div class="lv-top"><div><h2 class="lv-h1">Hiệu quả thuê nhân viên live</h2>
    <div class="lv-sub">Từ ${lvTenThang(LV_BAT_DAU)} · trả 100.000đ/giờ live + 1% GMV phiên live · <b>số sàn làm gốc</b> (GMV + bom/trả: đơn kênh LIVE của shop trong file đơn hàng · giờ: file Danh sách LIVE) · sheet bạn live khai chỉ để xác minh · chỉ số chính = <b>ROAS</b>: 1đ chi phí (tiền live + QC) thu về bao nhiêu đ doanh thu</div></div></div>`;
  if (LV.err){ root.innerHTML = head + `<p class="lv-empty">Lỗi tải dữ liệu: ${esc(LV.err)}</p>`; return; }
  if (!LV.pay && LV.loading){ root.innerHTML = head + `<p class="lv-empty">Đang tải sheet lương live + các tháng đã lưu…</p>`; return; }
  const days = lvNgayList();
  const G = lvGop(days, { loai: 'tong' });
  const tuan = lvTuanList(days).filter(w => w.coSo);
  const thang = lvThangList(days);
  const dangTai = keys.some(k => !LV.san[k] || LV.san[k].status === 'loading');
  const tsCur = lvThamSo(LV.thang);
  const hoaVon = (tsCur.bien !== null && tsCur.tyLeHT !== null && tsCur.tyLeHT * tsCur.bien > tsCur.hoaHong) ? 1 / (tsCur.tyLeHT * tsCur.bien - tsCur.hoaHong) : null;
  const nguong = lvNguongRoi();
  const kyTxt = G.tu ? `${lvFmtNgayDu(G.tu)} → ${lvFmtNgayDu(G.den)}` : '—';
  const kyQTxt = G.denQ ? `${lvFmtNgayDu(G.tu)} → ${lvFmtNgayDu(G.denQ)}` : '—';
  const lechKy = G.denQ && G.denQ !== G.den;
  const thieu = [];
  if (G.gioKhai) thieu.push('giờ ' + thang.filter(t => t.gioKhai).map(t => t.label).join(', ') + ' tạm theo khai (chưa có file Danh sách LIVE)');
  if (G.gmvKhai) thieu.push('GMV ' + thang.filter(t => t.gmvKhai).map(t => t.label).join(', ') + ' tạm theo khai (chưa có file đơn hàng)');
  if (!G.duQc) thieu.push('QC chưa có từ ' + (G.denQ ? lvFmtNgay(G.denQ) : 'đầu kỳ') + ' trở đi');

  // ---- 1. tổng toàn kỳ ----
  const tong = `<div class="zone"><span class="z-num">1</span><span class="z-title">Σ Toàn thời gian thuê · ${kyTxt}${dangTai ? ' · đang tải file sàn…' : ''}</span><span class="z-note">${thieu.length ? '⚠ ' + thieu.join(' · ') : 'đủ số sàn cho mọi ngày'}</span></div>
  <div class="kpi-row lv-kpi">
    <div class="kpi-tile ${G.roasTong === null ? '' : (hoaVon && G.roasTong < hoaVon ? 'kpi-warn' : 'kpi-good')}"><div class="k-label">ROAS tổng <span class="lv-faint">= GMV ÷ (tiền live + QC) · kỳ có QC ${kyQTxt}</span></div><div class="k-value">${lvLan(G.roasTong)}</div>
      <div class="lv-split"><div><span>chưa gồm QC · tới ${G.den ? lvFmtNgay(G.den) : '—'}</span><b>${lvLan(G.roasThue)}</b></div><div><span>đã gồm QC · tới ${G.denQ ? lvFmtNgay(G.denQ) : '—'}</span><b>${lvLan(G.roasTong)}</b></div>${hoaVon ? `<div><span>hoà vốn khi ROAS ≥</span><b class="lv-warn-t">${lvLan(hoaVon)}</b></div>` : ''}</div>
      <div class="k-sub">1đ chi phí thu về ${G.roasTong === null ? '—' : G.roasTong.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'đ'} doanh thu. ${hoaVon ? 'Dưới ' + lvLan(hoaVon) + ' là lỗ (vì mỗi 1đ doanh thu chỉ còn ' + fmtPct(tsCur.tyLeHT * tsCur.bien - tsCur.hoaHong, 0) + ' sau huỷ hoàn, giá vốn, phí sàn, hoa hồng). ' : ''}${G.laiSauQc !== null ? 'Kỳ có QC: lãi gộp ' + lvTr(G.laiGopQ) + ' − live ' + lvTr(G.chiPhiQ) + ' − QC ' + lvTr(G.qc) + ' = <b>' + lvTr(G.laiSauQc) + '</b>.' : ''}${lechKy ? ' <span class="lv-warn-t">2 ROAS khác kỳ vì chưa có QC sau ' + lvFmtNgay(G.denQ) + '.</span>' : ''}</div></div>
    <div class="kpi-tile"><div class="k-label">GMV tổng toàn thời gian live <span class="lv-faint">· ${kyTxt}</span></div><div class="k-value">${lvTr(G.gmv)}</div>
      <div class="lv-split"><div><span>giờ live</span><b>${lvGio(G.gio)}</b></div><div><span>GMV / giờ</span><b>${G.gmvMoiGio === null ? '—' : lvTr(G.gmvMoiGio)}</b></div><div><span>đơn LIVE</span><b>${fmtInt(G.soDon)}</b></div></div>
      <div class="k-sub">TikTok ${lvTr(G.gmvTT)} (sàn)${G.gmvSP ? ' + Shopee ' + lvTr(G.gmvSP) + ' (khai, sàn không có cột kênh)' : ''}</div></div>
    <div class="kpi-tile"><div class="k-label">Chi phí tổng <span class="lv-faint">· live tới ${G.den ? lvFmtNgay(G.den) : '—'}${lechKy ? ' · QC tới ' + lvFmtNgay(G.denQ) : ''}</span></div><div class="k-value">${lvTr(G.chiPhi + G.qc)}</div>
      <div class="lv-split"><div><span>tiền live</span><b>${lvTr(G.chiPhi)}</b></div><div><span>tiền QC LIVE</span><b>${lvTr(G.qc)}</b></div><div><span>QC ÷ GMV</span><b>${G.gmvQ ? fmtPct(G.qc / G.gmvQ, 1) : '—'}</b></div></div>
      <div class="k-sub">live = giờ sàn × ${fmtVND(tsCur.donGiaCa)} + ${fmtPct(tsCur.hoaHong, 0)} × GMV sàn · QC = chi phí ròng + VAT ${fmtPct(tsCur.vat, 0)}</div></div>
    <div class="kpi-tile ${G.tyLeBomTra !== null && G.tyLeBomTra > 0.1 ? 'kpi-warn' : ''}"><div class="k-label">% bom + trả của đơn LIVE <span class="lv-faint">· theo số đơn sàn</span></div><div class="k-value">${lvPct(G.tyLeBomTra, 1)}</div>
      <div class="lv-split"><div><span>bom (huỷ sau khi gửi)</span><b>${lvPct(G.tyLeBom, 1)}</b></div><div><span>trả / hoàn</span><b>${lvPct(G.tyLeTra, 1)}</b></div><div><span>huỷ trước giao (tham khảo)</span><b class="lv-faint">${lvPct(G.tyLeHuy, 1)}</b></div></div>
      <div class="k-sub">${G.soDonSan ? fmtInt(G.bom + G.tra) + ' / ' + fmtInt(G.soDonSan) + ' đơn LIVE có file sàn (bom ' + fmtInt(G.bom) + ', trả ' + fmtInt(G.tra) + ')' : 'chưa có file đơn hàng'}${(() => { const m = keys.map(k => LV.months && LV.months[k]).filter(m => m && m.tongDon); if (!m.length) return ''; const td = m.reduce((t, x) => t + (x.tongDon || 0), 0), tr = m.reduce((t, x) => t + (x.tra || 0), 0); return td ? ' · cả shop TikTok cùng kỳ trả ' + fmtPct(tr / td, 1) + ' trên tổng đơn' : ''; })()}</div></div>
  </div>`;

  // ---- ngưỡng ROI ads hằng ngày ----
  const nguongHtml = nguong ? `<div class="card lv-card lv-nguong"><div><b>Xem ads TikTok hằng ngày: "ROI" LIVE GMV Max phải ≥ <span class="lv-big">${nguong.manHinh.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</span> mới hoà vốn tiền quảng cáo</b>
      <div class="lv-note">TikTok gọi là ROI nhưng = doanh thu gộp ÷ chi phí ròng (chính là ROAS, chưa trừ giá vốn). Hoà vốn thật: (1 + VAT ${fmtPct(nguong.ts.vat, 0)}) ÷ (HT ${fmtPct(nguong.ts.tyLeHT, 0)} × biên ${fmtPct(nguong.ts.bien, 1)} − hoa hồng ${fmtPct(nguong.ts.hoaHong, 0)}) = <b>${nguong.that.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}</b>${nguong.heSo ? '; GMV Max tự nhận doanh thu cao hơn GMV LIVE thật ×' + nguong.heSo.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' (' + lvTenThang(nguong.thangHeSo) + ') nên trên màn hình TikTok cần ≥ <b>' + nguong.manHinh.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '</b>' : ''}. Muốn mỗi 1đ QC lãi thêm 0,5đ thì cần ≥ ${(nguong.manHinh * 1.5).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}; lãi 1đ thì ≥ ${(nguong.manHinh * 2).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}. Ngưỡng này chỉ nói tiền QC có đáng không — tiền live tính riêng ở ROAS chưa gồm QC.</div></div></div>` : '';

  // ---- tham số ----
  const o = LV.override || {};
  const inp = (k, label, val, tuDong, donVi, note) => `<label class="lv-ts"><span>${label}</span><span class="lv-ts-in"><input type="number" step="any" data-ts="${k}" value="${val === null || val === undefined ? '' : val}" placeholder="${tuDong === null || tuDong === undefined ? '' : tuDong}"> ${donVi}</span><small>${note}</small></label>`;
  const thamSo = `<details class="card lv-card lv-details"><summary><b>Tham số tính</b> <span class="lv-note">đơn giá giờ, hoa hồng, biên lãi, tỷ lệ hoàn thành, QC tháng này · để trống = tự lấy · gõ số để thử kịch bản (lưu trên máy này)</span></summary>
    <div class="lv-ts-grid">
      ${inp('donGiaCa', 'Đơn giá 1 giờ live', o.donGiaCa, tsCur.tuDong.donGiaCa, 'đ', 'từ sheet lương live')}
      ${inp('hoaHong', 'Hoa hồng trên GMV', o.hoaHong, Math.round(tsCur.tuDong.hoaHong * 10000) / 100, '%', 'từ sheet lương live')}
      ${inp('bien', 'Biên lãi gộp TikTok', o.bien, tsCur.tuDong.bien === null ? '' : Math.round(tsCur.tuDong.bien * 1000) / 10, '%', 'tự lấy theo từng tháng đã chốt (DT − giá vốn − phí sàn) ÷ DT; gõ số thì áp mọi tháng')}
      ${inp('tyLeHT', 'Tỷ lệ đơn hoàn thành', o.tyLeHT, tsCur.tuDong.tyLeHT === null ? '' : Math.round(tsCur.tuDong.tyLeHT * 1000) / 10, '%', 'doanh thu ÷ GMV đặt TikTok, theo từng tháng')}
      ${inp('qcLive', 'QC GMV Max LIVE ' + lvTenThang(LV.thang) + ' từ 01 → hôm nay (chưa VAT)', o.qcLive, '', 'đ', 'chỉ dùng khi tháng này chưa kéo file Live campaign data · sổ tự cộng VAT và chia về từng ngày theo GMV')}
    </div><div class="lv-ts-foot"><button class="btn-secondary lv-btn-sm" id="lv-ts-reset">Đặt lại tham số</button></div></details>`;

  // ---- 2. theo tuần ----
  const rowTuan = (w) => `<tr><td><b>${esc(w.label)}</b></td>
      <td class="num">${lvGio(w.gio)}</td><td class="num">${lvVnd(w.gmv)}</td><td class="num">${w.gmvMoiGio === null ? '—' : lvVnd(w.gmvMoiGio)}</td>
      <td class="num">${w.soDonSan ? fmtInt(w.soDonSan) : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${w.tyLeBomTra === null ? '<span class="lv-faint">—</span>' : '<b class="' + (w.tyLeBomTra > 0.1 ? 'lv-warn-t' : '') + '">' + lvPct(w.tyLeBomTra, 0) + '</b><br><span class="lv-faint">bom ' + w.bom + ' · trả ' + w.tra + '</span>'}</td>
      <td class="num">${lvVnd(w.chiPhi)}</td><td class="num">${w.coQc ? lvVnd(w.qc) + (w.qcPhanBo ? '<br><span class="lv-faint">phân bổ</span>' : '') : '<span class="lv-faint">chưa có</span>'}</td>
      <td class="num"><b>${lvLan(w.roasThue)}</b></td>
      <td class="num">${w.roasTong === null ? '<span class="lv-faint">—</span>' : '<b class="' + lvRoasCls(w.roasTong, hoaVon) + '">' + lvLan(w.roasTong) + '</b>' + (!w.duQc ? '<br><span class="lv-faint">1 phần tuần</span>' : '')}</td>
      <td class="lv-nguon">${lvNguonHtml(w)}</td></tr>`;
  const bangTuan = `<div class="zone"><span class="z-num">2</span><span class="z-title">📆 Theo tuần (T2 → CN)</span><span class="z-note">để góp ý bạn live sớm · % bom + trả theo số đơn LIVE · ROAS tổng đỏ = dưới hoà vốn ${hoaVon ? lvLan(hoaVon) : ''}</span></div>
    <div class="card lv-card"><div class="lv-scroll"><table class="dtable lv-table lv-table-tuan"><thead><tr><th>Tuần</th><th style="text-align:right">Giờ live</th><th style="text-align:right">GMV live</th><th style="text-align:right">GMV/giờ</th><th style="text-align:right">Đơn</th><th style="text-align:right">% bom+trả</th><th style="text-align:right">Tiền live</th><th style="text-align:right">QC LIVE</th><th style="text-align:right">ROAS chưa QC</th><th style="text-align:right">ROAS tổng</th><th>Nguồn</th></tr></thead>
      <tbody>${tuan.slice().reverse().map(rowTuan).join('')}</tbody></table></div>
      <p class="lv-foot">QC theo tuần đúng kỳ khi file "Live campaign data" được xuất theo tuần (kỳ ghi trong tên file); file xuất cả tháng thì tuần nhận phần <i>phân bổ</i> theo GMV. Tuần hiện tại chưa có file đơn hàng → GMV tạm theo khai.</p>
    </div>`;

  // ---- 3. theo tháng ----
  const rowsThang = thang.map(T => {
    const k = T.key;
    if (!T.coSo) return `<tr><td><b>${T.label}</b></td><td colspan="10" class="lv-faint">chưa có số</td></tr>`;
    const mo = LV.months && LV.months[k];
    const dashLive = mo && mo.trucTiep && lvNum(mo.trucTiep.shopLive) !== null ? Number(mo.trucTiep.shopLive) : null;
    const xm = `<div class="lv-xm"><b>Xác minh:</b>
        giờ — khai ${lvGio(T.caKhai)}${T.gioSanDu ? ', sàn ' + lvGio(T.gioSan) + ' → ' + lvChenh(T.caKhai - T.gioSan, lvGio) : ' → <span class="lv-faint">chưa có file Danh sách LIVE</span>'} ·
        GMV TikTok — khai ${lvVnd(T.gmvKhaiTT)}${T.gmvSanDu || T.gmvSan ? ', sàn ' + lvVnd(T.gmvSan) + ' → ' + lvChenh(T.gmvKhaiTT - T.gmvSan, fmtVND) : ' → <span class="lv-faint">chưa có file đơn hàng</span>'}
        ${dashLive !== null && T.gmvSan ? ' · <b>file đơn hàng vs dashboard LIVE sàn:</b> ' + lvVnd(T.gmvSan) + ' vs ' + lvVnd(dashLive) + ' (' + (T.gmvSan >= dashLive ? '+' : '') + fmtPct((T.gmvSan - dashLive) / dashLive, 1) + ', ' + (Math.abs(T.gmvSan - dashLive) / dashLive < 0.03 ? '<span class="lv-ok">khớp</span>' : '<span class="lv-warn-t">lệch, cần xem</span>') + ')' : ''}
        ${T.gmvLiveFile && T.gmvSan ? ' · file Danh sách LIVE ghi GMV ' + lvVnd(T.gmvLiveFile) + ' (' + (T.gmvLiveFile >= T.gmvSan ? '+' : '') + fmtPct((T.gmvLiveFile - T.gmvSan) / T.gmvSan, 1) + ' so với file đơn hàng)' : ''}
        · tiền — sheet đang trả ${(LV.pay && LV.pay.chiTiet && LV.pay.chiTiet[k] && LV.pay.chiTiet[k].tongLuongSheet) ? lvVnd(LV.pay.chiTiet[k].tongLuongSheet) : '—'}, tính theo sàn ${lvVnd(T.chiPhi)}
        <button class="lv-lnk" data-mo-ngay="${k}">${LV.moNgay[k] ? 'Ẩn từng ngày' : 'Xem từng ngày'}</button></div>`;
    return `<tr class="lv-r-thang"><td><b>${T.label}</b>${T.den && T.den.slice(8) !== String(lvSoNgay(k)) ? '<br><span class="lv-faint">tới ' + lvFmtNgay(T.den) + '</span>' : ''}</td>
      <td class="num">${lvGio(T.gio)}</td><td class="num">${lvVnd(T.gmv)}</td><td class="num">${T.gmvMoiGio === null ? '—' : lvVnd(T.gmvMoiGio)}</td>
      <td class="num">${T.soDonSan ? fmtInt(T.soDonSan) : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${T.tyLeBomTra === null ? '<span class="lv-faint">—</span>' : '<b>' + lvPct(T.tyLeBomTra, 1) + '</b><br><span class="lv-faint">bom ' + lvPct(T.tyLeBom, 1) + ' · trả ' + lvPct(T.tyLeTra, 1) + '</span>'}</td>
      <td class="num">${lvVnd(T.chiPhi)}</td><td class="num">${T.coQc ? lvVnd(T.qc) + '<br><span class="lv-faint">' + (T.gmvQ ? fmtPct(T.qc / T.gmvQ, 1) : '') + ' GMV</span>' : '<span class="lv-faint">chưa có</span>'}</td>
      <td class="num"><b>${lvLan(T.roasThue)}</b></td>
      <td class="num">${T.roasTong === null ? '<span class="lv-faint">—</span>' : '<b class="' + lvRoasCls(T.roasTong, hoaVon) + '">' + lvLan(T.roasTong) + '</b>' + (T.laiSauQc !== null ? '<br><span class="lv-faint">lãi ' + lvTr(T.laiSauQc) + '</span>' : '')}</td>
      <td class="lv-nguon">${lvNguonHtml(T)}</td></tr>
      <tr class="lv-r-xm"><td colspan="11">${xm}${LV.moNgay[k] ? lvBangNgayHtml(T) : ''}</td></tr>`;
  }).join('');
  const bangThang = `<div class="zone"><span class="z-num">3</span><span class="z-title">📅 Theo tháng</span><span class="z-note">dòng nhỏ dưới mỗi tháng: xác minh số bạn live khai + file đơn hàng có khớp dashboard LIVE của sàn không</span></div>
    <div class="card lv-card">
      <div class="up-dropzone lv-drop" id="lv-drop"><div class="up-dz-icon">📂</div><div class="up-dz-text"><b>Kéo file sàn vào đây</b> (hoặc bấm chọn), sổ tự nhận loại: <b>"Danh sách LIVE"</b> của shop (giờ live thật — Seller Center → Dữ liệu → LIVE), <b>"Tất cả đơn hàng"</b> TikTok (GMV + huỷ/trả tháng chưa chốt), <b>"Live campaign data"</b> (tiền QC — xuất theo <b>tuần</b> để ROAS tuần đúng kỳ).<br><span class="lv-faint" id="lv-drop-status">${esc(LV.dropMsg || 'Chưa kéo file nào.')}</span></div><input type="file" id="lv-file" accept=".xlsx,.xls,.csv" hidden></div>
      <div class="lv-scroll"><table class="dtable lv-table lv-table-thang"><thead><tr><th>Tháng</th><th style="text-align:right">Giờ live</th><th style="text-align:right">GMV live</th><th style="text-align:right">GMV/giờ</th><th style="text-align:right">Đơn</th><th style="text-align:right">% bom+trả</th><th style="text-align:right">Tiền live</th><th style="text-align:right">QC LIVE</th><th style="text-align:right">ROAS chưa QC</th><th style="text-align:right">ROAS tổng</th><th>Nguồn</th></tr></thead>
      <tbody>${rowsThang}</tbody>
      <tfoot><tr><td><b>Σ</b></td><td class="num"><b>${lvGio(G.gio)}</b></td><td class="num"><b>${lvVnd(G.gmv)}</b></td><td class="num">${G.gmvMoiGio === null ? '—' : lvVnd(G.gmvMoiGio)}</td><td class="num">${fmtInt(G.soDonSan)}</td><td class="num"><b>${lvPct(G.tyLeBomTra, 1)}</b></td><td class="num"><b>${lvVnd(G.chiPhi)}</b></td><td class="num"><b>${lvVnd(G.qc)}</b></td><td class="num"><b>${lvLan(G.roasThue)}</b></td><td class="num"><b>${lvLan(G.roasTong)}</b>${lechKy ? '<br><span class="lv-faint">kỳ có QC</span>' : ''}</td><td></td></tr></tfoot></table></div>
    </div>`;

  // ---- 4. biểu đồ ----
  const src = LV.kieu === 'thang' ? thang.filter(t => t.coSo) : tuan;
  const chart = (ten, note, items, fmt, opts) => `<div class="card lv-chart"><div class="lv-ten">${ten}</div><div class="lv-note">${note}</div>${lvBarSvg(items, fmt, opts)}</div>`;
  const bieuDo = `<div class="zone"><span class="z-num">4</span><span class="z-title">📈 Thay đổi theo ${LV.kieu === 'thang' ? 'tháng' : 'tuần'}</span><span class="z-note">cột xám nhạt = còn thiếu số sàn (tạm theo khai)</span>
      <span class="lv-seg lv-seg-sm"><button data-kieu="tuan" aria-selected="${LV.kieu !== 'thang'}">Tuần</button><button data-kieu="thang" aria-selected="${LV.kieu === 'thang'}">Tháng</button></span></div>
    <div class="lv-grid">
      ${chart('GMV live', 'triệu đồng', src.map(w => ({ label: w.short, v: w.gmv, nhat: w.gmvKhai })), v => lvTr(v))}
      ${chart('Giờ live', 'theo file Danh sách LIVE', src.map(w => ({ label: w.short, v: w.gio, nhat: w.gioKhai })), v => v.toLocaleString('vi-VN', { maximumFractionDigits: 1 }))}
      ${chart('GMV mỗi giờ live', 'chỉ số công bằng nhất cho bạn live', src.map(w => ({ label: w.short, v: w.gmvMoiGio, nhat: w.gioKhai || w.gmvKhai })), v => lvTr(v))}
      ${chart('% bom + trả đơn LIVE', 'bom = huỷ sau khi đã gửi · trả/hoàn · để đổi cách tư vấn khi live', src.map(w => ({ label: w.short, v: w.tyLeBomTra === null ? null : w.tyLeBomTra * 100 })), v => v.toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%', { mau: 'var(--proc)' })}
      ${chart('Chi phí: tiền live + QC', 'triệu đồng', src.map(w => ({ label: w.short, v: w.chiPhi + w.qc, nhat: !w.duQc })), v => lvTr(v), { mau: 'var(--proc)' })}
      ${chart('ROAS chưa gồm QC', 'GMV ÷ tiền live', src.map(w => ({ label: w.short, v: w.roasThue })), v => lvLan(v), { mau: 'var(--good)' })}
      ${chart('ROAS tổng (đã gồm QC)', 'GMV ÷ (tiền live + QC) · vạch đỏ = hoà vốn', src.map(w => ({ label: w.short, v: w.roasTong, nhat: !w.duQc })), v => lvLan(v), { mau: 'var(--good)', duong: hoaVon, duongTen: hoaVon ? 'hoà vốn ' + lvLan(hoaVon) : '' })}
    </div>`;

  const giaiThich = `<details class="card lv-card lv-details"><summary><b>Cách tính · ROAS khác ROI thế nào · điều cần nhớ</b></summary>
    <ul class="lv-ul">
      <li><b>ROAS</b> (Shopee gọi ROAS, TikTok GMV Max gọi "ROI") = doanh thu ÷ chi phí: bỏ 1đ thu về bao nhiêu đ doanh thu, <b>chưa trừ giá vốn, phí sàn, huỷ hoàn</b>. Hai sàn cùng công thức, chỉ khác tên và cách gán đơn cho quảng cáo (TikTok tính "doanh thu gộp" theo đơn đặt, Shopee tính "doanh số" trong cửa sổ 7 ngày sau khi bấm). Số ROI sổ dùng trước đây là (lãi − chi phí) ÷ chi phí, nên luôn nhỏ hơn ROAS khoảng 1 ÷ (HT × biên) lần — hôm nay chủ shop chốt đổi sang ROAS cho cùng ngôn ngữ với 2 sàn.</li>
      <li><b>ROAS tổng</b> = GMV live ÷ (tiền live + QC LIVE), chỉ tính trên các ngày đã có số QC để cùng kỳ. <b>ROAS chưa gồm QC</b> = GMV live ÷ tiền live. <b>Hoà vốn</b> khi ROAS tổng ≥ 1 ÷ (tỷ lệ hoàn thành × biên gộp − hoa hồng) ≈ ${hoaVon ? lvLan(hoaVon) : '—'}: dưới mức đó kênh LIVE lỗ dù doanh thu to.</li>
      <li><b>Sàn làm gốc.</b> GMV, số đơn, huỷ/bom/trả lấy từ đơn kênh LIVE của tài khoản <code>${TIKTOK_SHOP_HANDLES.join(', ')}</code> trong file "Tất cả đơn hàng" (đã thanh toán hoặc COD, bỏ đơn 0đ — cùng khối "Kênh bán TikTok" ở Dashboard, và khớp dashboard LIVE của sàn trong khoảng ±2%). Giờ live lấy từ file "Danh sách LIVE". Tháng/ngày chưa có file thì tạm theo khai, đánh dấu xám.</li>
      <li><b>% bom + trả</b> (chủ shop chốt chỉ xem 2 loại này): <b>bom</b> = Order Status "Đã hủy" sau khi đã gửi (có Shipped Time); <b>trả/hoàn</b> = cột Cancelation/Return Type = Return/Refund. Huỷ trước giao chỉ hiện tham khảo. Tính theo số đơn, trên đơn LIVE có file sàn.</li>
      <li><b>Tiền live</b> = ${fmtVND(tsCur.donGiaCa)} × giờ sàn + ${fmtPct(tsCur.hoaHong, 0)} × GMV sàn. <b>QC</b> = "Chi phí ròng" file Live campaign data × (1 + VAT ${fmtPct(tsCur.vat, 0)}), chia về từng ngày trong kỳ của file theo GMV ngày; file kỳ tháng → tuần là phân bổ; xuất file theo tuần thì tuần đúng kỳ.</li>
      <li>Mọi ROAS ở đây gán hết GMV phiên live cho bạn live (cận trên). Để đánh giá bạn ấy công bằng, nhìn <b>GMV/giờ</b> và <b>% huỷ+trả</b> theo tuần.</li>
    </ul></details>`;

  root.innerHTML = head + tong + nguongHtml + thamSo + bangTuan + bangThang + bieuDo + giaiThich;
}

function wireLive(){
  lvLoadPrefs();
  const scr = document.getElementById('screen-live');
  if (!scr) return;
  scr.addEventListener('click', (e) => {
    const mn = e.target.closest('[data-mo-ngay]');
    if (mn){ const k = mn.dataset.moNgay; LV.moNgay[k] = !LV.moNgay[k]; renderLive(); return; }
    const kb = e.target.closest('[data-kieu]');
    if (kb){ LV.kieu = kb.dataset.kieu; lvSavePrefs(); renderLive(); return; }
    if (e.target.closest('#lv-ts-reset')){ LV.override = {}; lvSavePrefs(); renderLive(); return; }
    const dz = e.target.closest('#lv-drop');
    if (dz && !e.target.closest('input')){ const inp = document.getElementById('lv-file'); if (inp) inp.click(); }
  });
  scr.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.id === 'lv-file' && t.files && t.files[0]){ lvNhanFileKeoTha(t.files[0]); t.value = ''; return; }
    if (t && t.dataset && t.dataset.ts){
      const v = t.value.trim();
      if (v === '') delete LV.override[t.dataset.ts]; else LV.override[t.dataset.ts] = Number(v);
      lvSavePrefs(); renderLive();
      const d = scr.querySelector('details.lv-details'); if (d) d.open = true;
    }
  });
  scr.addEventListener('dragover', (e) => { const dz = e.target.closest('#lv-drop'); if (dz){ e.preventDefault(); dz.classList.add('dragover'); } });
  scr.addEventListener('dragleave', (e) => { const dz = e.target.closest('#lv-drop'); if (dz) dz.classList.remove('dragover'); });
  scr.addEventListener('drop', (e) => {
    const dz = e.target.closest('#lv-drop');
    if (!dz) return;
    e.preventDefault(); dz.classList.remove('dragover');
    const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) lvNhanFileKeoTha(f);
  });
}

const LV_CSS = `
#screen-live .lv-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}
#screen-live .lv-h1{font-size:18px;font-weight:700;margin:0;color:var(--ink)}
#screen-live .lv-sub{font-size:12px;color:var(--ink-soft);margin-top:2px;max-width:860px;line-height:1.45}
#screen-live .lv-kpi{grid-template-columns:repeat(4,1fr);margin-bottom:14px}
#screen-live .lv-kpi .k-value{font-size:32px}
#screen-live .lv-split{display:flex;gap:16px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line);flex-wrap:wrap}
#screen-live .lv-split>div{display:flex;flex-direction:column;gap:1px}
#screen-live .lv-split span{font-size:10.5px;color:var(--ink-faint)}
#screen-live .lv-split b{font-size:15px;color:var(--ink);font-variant-numeric:tabular-nums}
#screen-live .lv-card{margin-bottom:14px}
#screen-live .lv-nguong{gap:4px;border-left:4px solid var(--proc)}
#screen-live .lv-nguong .lv-big{font-size:20px;color:var(--proc)}
#screen-live .lv-nguong .lv-note{margin-top:4px;line-height:1.5}
#screen-live .lv-note{font-size:11.5px;color:var(--ink-faint)}
#screen-live .lv-btn-sm{padding:5px 10px;font-size:12px}
#screen-live .lv-seg{display:inline-flex;background:var(--surface-soft);border:1px solid var(--line);border-radius:10px;padding:3px;gap:2px}
#screen-live .lv-seg button{font:inherit;font-size:12px;font-weight:600;border:0;background:transparent;color:var(--ink-soft);padding:4px 10px;border-radius:7px;cursor:pointer}
#screen-live .lv-seg button[aria-selected="true"]{background:var(--accent);color:#fff}
#screen-live .lv-seg-sm{margin-left:10px;vertical-align:middle}
#screen-live .lv-ts-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-top:10px}
#screen-live .lv-ts{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--ink-soft)}
#screen-live .lv-ts>span:first-child{font-weight:600}
#screen-live .lv-ts-in{display:flex;align-items:center;gap:6px;color:var(--ink)}
#screen-live .lv-ts input{font:inherit;width:120px;padding:6px 8px;border:1px solid var(--line-strong);border-radius:7px;background:var(--surface);color:var(--ink)}
#screen-live .lv-ts small{font-size:11px;color:var(--ink-faint);line-height:1.35}
#screen-live .lv-ts-foot{margin-top:8px}
#screen-live .lv-ok{color:var(--good)}
#screen-live .lv-warn-t{color:var(--warn)}
#screen-live .lv-proc{color:var(--proc)}
#screen-live .lv-faint{color:var(--ink-faint);font-weight:400}
#screen-live .lv-drop{margin:0 0 8px;padding:12px 14px}
#screen-live .lv-drop .up-dz-text{font-size:12.5px;line-height:1.5}
#screen-live .lv-scroll{overflow-x:auto;max-width:100%}
#screen-live .lv-table{min-width:1040px}
#screen-live .lv-table td{vertical-align:top;font-size:12.5px}
#screen-live .lv-table tfoot td{border-top:2px solid var(--line-strong);background:var(--surface-soft)}
#screen-live .lv-table tr.lv-r-bad td{background:var(--warn-soft)}
#screen-live .lv-table tr.lv-r-warn td{background:var(--proc-soft)}
#screen-live .lv-table-thang tr.lv-r-thang td{border-bottom:none;padding-bottom:4px;font-size:13px}
#screen-live .lv-table-thang tr.lv-r-xm td{padding-top:0;font-weight:400}
#screen-live .lv-xm{font-size:11.5px;color:var(--ink-soft);line-height:1.6;padding:4px 8px 8px;border-left:3px solid var(--line);margin:0 0 4px}
#screen-live .lv-xm b{color:var(--ink)}
#screen-live .lv-lnk{font:inherit;font-size:11.5px;font-weight:600;color:var(--accent);background:none;border:0;padding:0 0 0 8px;cursor:pointer;text-decoration:underline}
#screen-live .lv-nguon{font-size:11px;line-height:1.5;white-space:nowrap}
#screen-live .lv-table-ngay{min-width:1180px;margin-top:6px}
#screen-live .lv-table-ngay th{font-size:10.5px}
#screen-live .lv-td-note{max-width:300px;font-weight:400}
#screen-live .lv-ghichu{color:var(--ink-soft);font-style:italic;margin-bottom:2px}
#screen-live .lv-co{font-size:11.5px;line-height:1.4;margin-top:2px}
#screen-live .lv-co-bad{color:var(--warn);font-weight:600}
#screen-live .lv-co-warn{color:var(--proc);font-weight:600}
#screen-live .lv-co-info{color:var(--ink-soft)}
#screen-live .lv-phien{white-space:nowrap}
#screen-live .lv-phien i{color:var(--ink-faint);font-style:normal;font-size:11px}
#screen-live .lv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;margin-bottom:14px}
#screen-live .lv-chart{padding:12px 14px;gap:2px}
#screen-live .lv-ten{font-size:13.5px;font-weight:700;color:var(--ink)}
#screen-live .lv-svg{width:100%;height:130px;display:block;margin-top:6px}
#screen-live .lv-details summary{cursor:pointer;font-size:13.5px}
#screen-live .lv-ul{margin:8px 0 0;padding-left:18px;font-size:12.5px;line-height:1.55;color:var(--ink-soft)}
#screen-live .lv-ul li{margin-bottom:5px}
#screen-live .lv-empty{font-size:12.5px;color:var(--ink-faint);margin:8px 0}
#screen-live .lv-foot{font-size:11.5px;color:var(--ink-faint);margin:6px 0 0}
@media (max-width:980px){ #screen-live .lv-kpi{grid-template-columns:1fr 1fr} }
@media (max-width:620px){
  #screen-live .lv-kpi{grid-template-columns:1fr}
  #screen-live .lv-kpi .k-value{font-size:28px}
  #screen-live .lv-grid{grid-template-columns:1fr}
}
`;
