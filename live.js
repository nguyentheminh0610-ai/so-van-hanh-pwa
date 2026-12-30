/* ============================================================
   Tab "Live" — hiệu quả THUÊ NHÂN VIÊN LIVE (chốt 29/12/2026, sửa lại bố cục 30/12/2026
   theo yêu cầu chủ shop).

   Bối cảnh: shop thuê 1 bạn live từ T10/2026, trả 100.000đ mỗi giờ live + 1% GMV của
   phiên live (GMV bạn ấy chụp màn hình lúc kết thúc live). Bạn live TỰ ĐIỀN sheet lương
   (ngày, số ca, GMV, ghi chú). Chủ shop: "cần nhìn ROI của bạn đó", "số giờ là do bạn đó
   ghi, phải xác minh trên sàn", rồi chốt 30/12/2026:
   - **SÀN LÀM GỐC**: giờ live và GMV lấy từ file sàn; tiền thuê = giờ sàn × 100k + 1% × GMV
     sàn. Số bạn ấy khai trên sheet CHỈ để xác minh (ghi nhỏ: khai thừa/thiếu bao nhiêu).
   - Mọi buổi LIVE trên tài khoản sometime.official từ T10/2026 đều do bạn ấy live.
   - Số tổng TOÀN THỜI GIAN thuê ở trên cùng: ROI tổng (2 số nhỏ: chưa gồm QC / đã gồm QC),
     GMV tổng, chi phí tổng (2 số nhỏ: tiền thuê / tiền QC). Dưới: chi tiết từng tháng +
     biểu đồ thay đổi THEO THÁNG (chủ shop chọn tháng thay vì tuần "cho chắc").
   - Cộng cả quảng cáo GMV Max LIVE (chốt 29/12): QC = Chi phí ròng × (1 + VAT 10%).

   Nguồn số từng tháng (ghi rõ nguồn ở cột "Nguồn"):
   1. GIỜ LIVE  ← file "Danh sách LIVE" của shop (Seller Center → Dữ liệu → LIVE), kéo vào
      tab, lưu Storage monthly-files/live-shop/<tháng>.json. Chưa có file → TẠM dùng giờ khai
      của sheet, đánh dấu "tạm theo khai".
   2. GMV LIVE  ← file "Tất cả đơn hàng" TikTok của tháng (có sẵn khi chốt tháng): đơn có
      Order Channel = LIVE + Creator Handle = sometime.official, đã thanh toán/COD, > 0đ
      (cùng luật computeKenhTikTok, khớp 100% ô "LIVE của shop" ở Dashboard). Tháng chưa chốt
      → kéo file đơn hàng xuất tay vào; chưa có gì → tạm dùng GMV khai. Shopee không có cột
      kênh → luôn lấy số khai (rất nhỏ).
   3. QC LIVE   ← data.tiktok.ads.live của tháng đã chốt, hoặc file "Live campaign data" kéo
      vào (lưu live-shop/<tháng>.ads.json), hoặc gõ tay ở Tham số.
   4. KHAI      ← payroll-live.json (tools/sync_daily.py tải sheet lương live mỗi sáng).

   Công thức (biên lãi gộp + tỷ lệ hoàn thành TikTok lấy từ bản ghi tháng đã chốt; tháng
   chưa chốt mượn tháng gần nhất):
     Tiền thuê      = đơn giá giờ × giờ live (sàn) + % hoa hồng × GMV live (sàn)
     Lãi gộp ước    = GMV live × tỷ lệ hoàn thành × biên gộp ((DT − giá vốn − phí sàn) ÷ DT)
     ROI chưa QC    = (Lãi gộp ước − Tiền thuê) ÷ Tiền thuê
     ROI đã QC      = (Lãi gộp ước − Tiền thuê − QC LIVE) ÷ (Tiền thuê + QC LIVE)  ← "ROI tổng"
     Tổng nhiều tháng = Σ lãi ÷ Σ chi phí (không lấy trung bình các ROI tháng)
     GMV hoà vốn/giờ = đơn giá ÷ (tỷ lệ HT × biên − hoa hồng [− QC ÷ GMV])
   ROI này gán toàn bộ GMV phiên live cho bạn live (cận trên) — ghi ngay trên màn hình.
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
  ads: {},          // 'YYYY-MM' → { status:'ok'|'none', chiPhiRong, doanhThu, donSKU, nguon:'thang'|'keo-tha'|'da-luu', tenFile, ky }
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
  } catch (e){ /* máy chặn localStorage */ }
}
function lvSavePrefs(){
  try { localStorage.setItem(LV_KEY, JSON.stringify({ override: LV.override, thang: LV.thang })); } catch (e){}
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
      sbFetch('monthly_reports?select=id,label,period_start,files,dt:data->tiktok->doanhThu,gv:data->tiktok->giaVon,phi:data->tiktok->phiSan,gmvDat:data->tiktok->gmvDat,ht:data->tiktok->hoanThanh,adsLive:data->tiktok->ads->live,segLive:data->kenhTikTok->donHang->seg->shopLive&order=period_start'),
    ]);
    LV.pay = pay;
    const months = {};
    for (const r of (raw || [])){
      const key = lvMonthKey(r);
      if (!key) continue;
      months[key] = { key, id: r.id, label: r.label, files: r.files || [], dt: lvNum(r.dt), gv: lvNum(r.gv), phi: lvNum(r.phi), gmvDat: lvNum(r.gmvDat), ht: lvNum(r.ht), adsLive: r.adsLive || null, segLive: r.segLive || null };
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
      LV.san[key] = { status: 'none' };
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
      if (res.ok){ const j = await res.json(); a = Object.assign({ status: 'ok', nguon: 'da-luu' }, j); }
    } catch (e){ /* chưa có */ }
    if (!a){
      const mo = LV.months && LV.months[key];
      if (mo && mo.adsLive && lvNum(mo.adsLive.chiPhiRong) !== null)
        a = { status: 'ok', nguon: 'thang', chiPhiRong: Number(mo.adsLive.chiPhiRong), doanhThu: lvNum(mo.adsLive.doanhThu), donSKU: lvNum(mo.adsLive.donSKU), tenFile: 'file Live campaign data của tháng đã chốt' };
    }
    LV.ads[key] = a || { status: 'none' };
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
    const x = theoNgay[t.d] || (theoNgay[t.d] = { soDon: 0, gmv: 0, phut: [] });
    x.soDon++; x.gmv += amt;
    if (t.phut !== null) x.phut.push(t.phut);
  }
  // khung giờ có đơn: tách phiên khi 2 đơn cách nhau > LV_GAP_PHUT
  let tongDon = 0, tongGmv = 0;
  for (const d of Object.keys(theoNgay)){
    const x = theoNgay[d];
    tongDon += x.soDon; tongGmv += x.gmv;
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
  return { theoNgay, tong: { soDon: tongDon, gmv: tongGmv }, tuNgay, denNgay, tongDonFile, thangKhac, soNgayCoDon: ngayCo.length };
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
        // kỳ của file: lấy từ tên file "Live campaign data 2026-12-01 - 2026-12-28" / "...-2026-12-01---2026-12-28"
        const mk = file.name.match(/(\d{4})-(\d{2})-(\d{2})\D+(\d{4})-(\d{2})-(\d{2})/);
        const key = mk ? (mk[1] + '-' + mk[2]) : LV.thang;
        const rec = { chiPhiRong: qc.chiPhiRong, chiPhiGop: qc.chiPhi, doanhThu: qc.doanhThu, donSKU: qc.donSKU, soChienDich: qc.soChienDich,
          ky: mk ? (mk[3] + '/' + mk[2] + ' → ' + mk[6] + '/' + mk[5]) : null, tenFile: file.name, luuLuc: new Date().toISOString() };
        LV.ads[key] = Object.assign({ status: 'ok', nguon: 'keo-tha' }, rec);
        renderLive();
        say(`Đã đọc QC LIVE ${lvTenThang(key)}: chi phí ròng ${fmtVND(qc.chiPhiRong)} (${qc.soChienDich} chiến dịch${rec.ky ? ', kỳ ' + rec.ky : ''}) → ${fmtVND(qc.chiPhiRong * (1 + TT_ADS_VAT))} gồm VAT. Đang lưu…`);
        try {
          await sbStorageUpload(LV_STORAGE_PREFIX + key + '.ads.json', new Blob([JSON.stringify(rec)], { type: 'application/json' }));
          LV.ads[key].nguon = 'da-luu';
          say(`Đã đọc và lưu QC LIVE ${lvTenThang(key)}: ${fmtVND(qc.chiPhiRong)} chưa VAT → ${fmtVND(qc.chiPhiRong * (1 + TT_ADS_VAT))} gồm VAT${rec.ky ? ' (kỳ ' + rec.ky + ')' : ''}.`);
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

// ---------- tham số + tính toán ----------
function lvThamSo(key){
  const ct = (LV.pay && LV.pay.chiTiet && LV.pay.chiTiet[key]) || {};
  const o = LV.override || {};
  const ts = {
    donGiaCa: lvNum(o.donGiaCa) !== null ? Number(o.donGiaCa) : (ct.donGiaCa || 100000),
    hoaHong: lvNum(o.hoaHong) !== null ? Number(o.hoaHong) / 100 : (ct.hoaHong !== undefined ? ct.hoaHong : 0.01),
    bien: null, tyLeHT: null, nguonBien: null, tuDong: { donGiaCa: ct.donGiaCa || 100000, hoaHong: ct.hoaHong !== undefined ? ct.hoaHong : 0.01, bien: null, tyLeHT: null, qcLiveRong: null },
    qcLiveRong: null, qcLive: 0, nguonQc: null, vat: (typeof TT_ADS_VAT !== 'undefined') ? TT_ADS_VAT : 0.1,
  };
  // QC GMV Max LIVE (chưa VAT): file đã lưu / tháng đã chốt / gõ tay
  const a = LV.ads[key];
  if (a && a.status === 'ok' && lvNum(a.chiPhiRong) !== null){ ts.tuDong.qcLiveRong = Number(a.chiPhiRong); ts.nguonQc = a.nguon; }
  // số QC gõ tay chỉ áp cho THÁNG HIỆN TẠI (tháng chưa chốt), các tháng cũ đã có file
  const goTay = lvNum(o.qcLive) !== null && key === LV.thang;
  ts.qcLiveRong = goTay ? Number(o.qcLive) : ts.tuDong.qcLiveRong;
  if (goTay) ts.nguonQc = 'nhap-tay';
  ts.qcLive = ts.qcLiveRong ? ts.qcLiveRong * (1 + ts.vat) : 0;
  // biên gộp + tỷ lệ hoàn thành: tháng đang xem, không có thì tháng gần nhất trước đó có số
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

function lvTinhThang(key){
  const ct = (LV.pay && LV.pay.chiTiet && LV.pay.chiTiet[key]) || { ngay: [] };
  const ts = lvThamSo(key);
  const san = LV.san[key] && LV.san[key].status === 'ok' ? LV.san[key] : null;
  const lf = LV.liveFile[key] && LV.liveFile[key].status === 'ok' ? LV.liveFile[key] : null;
  const mo = LV.months && LV.months[key];
  const soNgay = lvSoNgay(key);
  const khaiTheoNgay = {};
  for (const x of (ct.ngay || [])) khaiTheoNgay[x.d] = x;
  // ngày cuối file đơn hàng phủ tới (file tháng đã chốt = cả tháng)
  const sanDen = san ? (san.denNgay || soNgay) : 0;
  const rows = [];
  const tong = { caKhai: 0, gmvKhaiTT: 0, gmvKhaiSP: 0, gmvSan: 0, donSan: 0, gioSan: 0, gioCoDon: 0, ngayKhai: 0, ngayCoLive: 0 };
  for (let d = 1; d <= soNgay; d++){
    const k = khaiTheoNgay[d] || null;
    const s = san ? (san.theoNgay[d] || null) : null;
    const sanBiet = !!san && d >= (san.tuNgay || 1) && d <= sanDen;
    const l = lf ? (lf.theoNgay[d] || null) : null;
    const ca = k ? (k.ca1 || 0) + 0.5 * (k.ca30 || 0) : 0;
    const gmvKhaiTT = k ? (k.tiktok || 0) : 0;
    const gmvKhaiSP = k ? (k.shopee || 0) : 0;
    const coKhai = !!k && (ca > 0 || gmvKhaiTT > 0 || gmvKhaiSP > 0);
    const coSan = !!s && s.soDon > 0;
    const coLive = !!l && l.soPhien > 0;
    if (!coKhai && !coSan && !coLive) continue;
    // số dùng để tính (sàn gốc, thiếu thì khai)
    const gioDung = lf ? (l ? l.gio : 0) : ca;
    const gmvTT = sanBiet ? (s ? s.gmv : 0) : gmvKhaiTT;
    const gmvTinh = gmvTT + gmvKhaiSP;
    const chiPhi = ts.donGiaCa * gioDung + ts.hoaHong * gmvTinh;
    const laiGop = (ts.bien !== null && ts.tyLeHT !== null) ? gmvTinh * ts.tyLeHT * ts.bien : null;
    const laiSau = laiGop === null ? null : laiGop - chiPhi;
    const roi = (laiSau !== null && chiPhi > 0) ? laiSau / chiPhi : null;
    // chênh khai vs sàn (dương = khai nhiều hơn sàn)
    const chenhGio = lf ? ca - (l ? l.gio : 0) : null;
    const chenhGmv = sanBiet ? gmvKhaiTT - (s ? s.gmv : 0) : null;
    const co = [];
    if (coKhai && ca > 0 && sanBiet && !coSan) co.push({ loai: 'warn', text: 'Khai có live, sàn không có đơn LIVE nào trong ngày' });
    if (!coKhai && (coSan || coLive)) co.push({ loai: 'info', text: 'Sàn có live nhưng sheet không khai' });
    if (chenhGio !== null && Math.abs(chenhGio) >= 0.25) co.push({ loai: chenhGio > 0 ? 'bad' : 'info', text: chenhGio > 0 ? 'Khai THỪA ' + lvGio(chenhGio) : 'Khai thiếu ' + lvGio(-chenhGio) });
    if (chenhGmv !== null && Math.abs(chenhGmv) > LV_LECH_GMV_MIN && Math.abs(chenhGmv) / Math.max(gmvKhaiTT, gmvTT, 1) > LV_LECH_GMV) co.push({ loai: chenhGmv > 0 ? 'warn' : 'info', text: (chenhGmv > 0 ? 'GMV khai cao hơn sàn ' : 'GMV khai thấp hơn sàn ') + fmtVND(Math.abs(chenhGmv)) });
    if (!lf && coSan && ca > 0 && s.gioCoDon > ca + 1) co.push({ loai: 'info', text: 'Đơn LIVE rải ' + lvGio(s.gioCoDon) + ', khai ' + lvGio(ca) + ' — cần file Danh sách LIVE để chắc' });
    if (k && k.caRaw && !/^1\s*h$/i.test(k.caRaw)) co.push({ loai: 'info', text: 'Ô ca ghi "' + k.caRaw + '" (đếm 1 ca)' });
    if (coKhai) tong.ngayKhai++;
    if (coSan || coLive) tong.ngayCoLive++;
    tong.caKhai += ca; tong.gmvKhaiTT += gmvKhaiTT; tong.gmvKhaiSP += gmvKhaiSP;
    if (s){ tong.gmvSan += s.gmv; tong.donSan += s.soDon; tong.gioCoDon += s.gioCoDon; }
    if (l) tong.gioSan += l.gio;
    rows.push({ d, thu: k ? k.thu : '', ca, k, s, sanBiet, l, gioDung, gmvKhaiTT, gmvKhaiSP, gmvTT, gmvTinh, chiPhi, laiGop, laiSau, roi, chenhGio, chenhGmv, co });
  }
  // ---- tổng tháng (sàn gốc) ----
  const coGioSan = !!lf;
  const gio = coGioSan ? tong.gioSan : tong.caKhai;
  // GMV TikTok: file phủ cả tháng → tổng file; bản ghi tháng đã chốt (segLive) → số đó; file dở → sàn tới ngày có file + khai phần sau
  let gmvTT, nguonGmv;
  if (san && sanDen >= soNgay){ gmvTT = san.tong.gmv; nguonGmv = 'san'; }
  else if (!san && mo && mo.segLive && lvNum(mo.segLive.gmv) !== null && mo.segLive.gmv > 0){ gmvTT = mo.segLive.gmv; nguonGmv = 'san'; }
  else if (san){ gmvTT = rows.reduce((a, r) => a + r.gmvTT, 0); nguonGmv = 'san-mot-phan'; }
  else { gmvTT = tong.gmvKhaiTT; nguonGmv = 'khai'; }
  const gmvTinh = gmvTT + tong.gmvKhaiSP;
  const chiPhi = ts.donGiaCa * gio + ts.hoaHong * gmvTinh;
  const dtThuc = (ts.tyLeHT !== null) ? gmvTinh * ts.tyLeHT : null;
  const laiGop = (dtThuc !== null && ts.bien !== null) ? dtThuc * ts.bien : null;
  const laiSau = laiGop === null ? null : laiGop - chiPhi;
  const roi = (laiSau !== null && chiPhi > 0) ? laiSau / chiPhi : null;
  const gmvMoiGio = gio > 0 ? gmvTinh / gio : null;
  const hoaVonGio = (ts.bien !== null && ts.tyLeHT !== null && ts.tyLeHT * ts.bien > ts.hoaHong) ? ts.donGiaCa / (ts.tyLeHT * ts.bien - ts.hoaHong) : null;
  const qcLive = ts.qcLive || 0;
  const coQc = !!qcLive;
  const chiPhiQc = chiPhi + qcLive;
  const laiSauQc = laiGop === null ? null : laiGop - chiPhiQc;
  const roiQc = (laiSauQc !== null && chiPhiQc > 0) ? laiSauQc / chiPhiQc : null;
  const qcTyLe = gmvTT > 0 ? qcLive / gmvTT : 0;
  const mauQc = (ts.bien !== null && ts.tyLeHT !== null) ? ts.tyLeHT * ts.bien - ts.hoaHong - qcTyLe : null;
  const hoaVonGioQc = (mauQc !== null && mauQc > 0) ? ts.donGiaCa / mauQc : null;
  const tongGmvNgay = rows.reduce((a, r) => a + (r.gmvTT || 0), 0);
  for (const r of rows){
    r.qc = (qcLive && tongGmvNgay > 0) ? qcLive * (r.gmvTT || 0) / tongGmvNgay : 0;
    r.laiSauQc = r.laiGop === null ? null : r.laiGop - r.chiPhi - r.qc;
    r.roiQc = (r.laiSauQc !== null && (r.chiPhi + r.qc) > 0) ? r.laiSauQc / (r.chiPhi + r.qc) : null;
  }
  // ---- xác minh: khai vs sàn ----
  const xacMinh = {
    gioKhai: tong.caKhai, gioSan: coGioSan ? tong.gioSan : null,
    chenhGio: coGioSan ? tong.caKhai - tong.gioSan : null,
    gmvKhai: tong.gmvKhaiTT, gmvSan: nguonGmv === 'khai' ? null : gmvTT,
    chenhGmv: nguonGmv === 'khai' ? null : tong.gmvKhaiTT - gmvTT,
    traTheoSheet: ct.tongLuongSheet || null,
    chenhTien: ct.tongLuongSheet ? ct.tongLuongSheet - chiPhi : null,
  };
  const coSo = gio > 0 || gmvTinh > 0;
  // kỳ số liệu của tháng: ngày cuối có số (file sàn phủ tới đâu / sheet ghi tới đâu)
  const ngayCuoiKhai = (ct.ngay || []).filter(x => x.ca1 || x.ca30 || x.tiktok || x.shopee).reduce((m, x) => Math.max(m, x.d), 0);
  const denNgay = (nguonGmv === 'san') ? soNgay : Math.max(ngayCuoiKhai, san ? sanDen : 0);
  return { key, ts, rows, tong, san, lf, mo, coSo, denNgay, soNgay, gio, coGioSan, gmvTT, nguonGmv, gmvTinh, chiPhi, dtThuc, laiGop, laiSau, roi, gmvMoiGio, hoaVonGio,
    qcLive, coQc, qcTyLe, chiPhiQc, laiSauQc, roiQc, hoaVonGioQc, xacMinh, tongLuongSheet: ct.tongLuongSheet || null };
}

// Tổng toàn thời gian thuê = Σ lãi ÷ Σ chi phí
function lvTinhTong(list){
  const L = list.filter(T => T.coSo);
  const S = (arr, f) => arr.reduce((a, T) => a + (f(T) || 0), 0);
  const gio = S(L, T => T.gio), gmv = S(L, T => T.gmvTinh), chiPhi = S(L, T => T.chiPhi);
  const coLai = L.length && L.every(T => T.laiGop !== null);
  const laiGop = coLai ? S(L, T => T.laiGop) : null;
  const laiSau = coLai ? laiGop - chiPhi : null;
  // Đã gồm QC: CHỈ các tháng có tiền QC, để GMV/thuê/QC cùng kỳ (chủ shop nhắc 30/12/2026:
  // "2 cái đó phải khớp kỳ tính chứ") — trước đó cộng GMV 3 tháng với QC 2 tháng, ROI bị lệch.
  const LQ = L.filter(T => T.coQc);
  const qc = S(LQ, T => T.qcLive), chiPhiQcKy = S(LQ, T => T.chiPhi), gmvQcKy = S(LQ, T => T.gmvTinh);
  const laiGopQcKy = (LQ.length && LQ.every(T => T.laiGop !== null)) ? S(LQ, T => T.laiGop) : null;
  const laiSauQc = laiGopQcKy === null ? null : laiGopQcKy - chiPhiQcKy - qc;
  const kyCua = (arr) => {
    if (!arr.length) return null;
    const a = arr[0], b = arr[arr.length - 1];
    return { tu: '01/' + a.key.slice(5, 7) + '/' + a.key.slice(0, 4), den: String(b.denNgay).padStart(2, '0') + '/' + b.key.slice(5, 7) + '/' + b.key.slice(0, 4), tronThang: b.denNgay >= b.soNgay };
  };
  return {
    soThang: L.length, gio, gmv, gmvTT: S(L, T => T.gmvTT), gmvSP: S(L, T => T.tong.gmvKhaiSP), chiPhi, qc, chiPhiTong: chiPhi + qc, laiGop, laiSau, laiSauQc,
    roi: (laiSau !== null && chiPhi > 0) ? laiSau / chiPhi : null,
    roiQc: (laiSauQc !== null && (chiPhiQcKy + qc) > 0) ? laiSauQc / (chiPhiQcKy + qc) : null,
    ky: kyCua(L), kyQc: kyCua(LQ), soThangQc: LQ.length, gmvQcKy, chiPhiQcKy, laiGopQcKy,
    gmvMoiGio: gio > 0 ? gmv / gio : null,
    thangThieuQc: L.filter(T => !T.coQc).map(T => lvTenThang(T.key)),
    thangGioKhai: L.filter(T => !T.coGioSan).map(T => lvTenThang(T.key)),
    thangGmvKhai: L.filter(T => T.nguonGmv === 'khai').map(T => lvTenThang(T.key)),
  };
}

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

function lvChenh(v, fmt, nhanThua){
  // dương = khai NHIỀU hơn sàn
  if (v === null || v === undefined) return '<span class="lv-faint">chưa có số sàn</span>';
  if (Math.abs(v) < 1e-9) return '<span class="lv-ok">khớp</span>';
  return v > 0 ? `<span class="lv-warn-t">khai thừa ${fmt(v)}</span>` : `<span class="lv-ok">khai thiếu ${fmt(-v)}</span>`;
}

// Biểu đồ cột đơn giản theo tháng (SVG), có nhãn giá trị
function lvBarSvg(items, fmt, opts){
  opts = opts || {};
  const W = 300, H = 130, padL = 6, padR = 6, padT = 18, padB = 22;
  const vals = items.map(x => x.v === null || x.v === undefined ? null : x.v);
  const nums = vals.filter(v => v !== null);
  if (!nums.length) return `<div class="lv-empty">chưa có số</div>`;
  const max = Math.max(0, ...nums), min = Math.min(0, ...nums);
  const span = (max - min) || 1;
  const innerW = W - padL - padR, innerH = H - padT - padB;
  const n = items.length, slot = innerW / n, bw = Math.min(46, slot * 0.6);
  const y = (v) => padT + (max - v) / span * innerH;
  const y0 = y(0);
  let out = `<svg viewBox="0 0 ${W} ${H}" class="lv-svg" preserveAspectRatio="none" aria-hidden="true">`;
  out += `<line x1="${padL}" x2="${W - padR}" y1="${y0}" y2="${y0}" stroke="var(--line-strong)" stroke-width="1"/>`;
  items.forEach((it, i) => {
    const cx = padL + slot * i + slot / 2;
    if (it.v === null || it.v === undefined){
      out += `<text x="${cx}" y="${y0 - 6}" text-anchor="middle" font-size="10" fill="var(--ink-faint)">—</text>`;
    } else {
      const top = Math.min(y(it.v), y0), h = Math.max(1.5, Math.abs(y(it.v) - y0));
      const fill = it.v < 0 ? 'var(--warn)' : (it.nhat ? 'var(--ink-faint)' : (opts.mau || 'var(--accent)'));
      out += `<rect x="${cx - bw / 2}" y="${top}" width="${bw}" height="${h}" rx="4" fill="${fill}" opacity="${it.nhat ? .6 : .9}"/>`;
      out += `<text x="${cx}" y="${it.v < 0 ? y(it.v) + 12 : top - 5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">${esc(fmt(it.v))}</text>`;
    }
    out += `<text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="10.5" fill="var(--ink-soft)">${esc(it.label)}</text>`;
  });
  return out + '</svg>';
}

function lvBangNgayHtml(T){
  if (!T.rows.length) return '<p class="lv-empty">Chưa có ngày nào có số.</p>';
  return `<div class="lv-scroll"><table class="dtable lv-table lv-table-ngay"><thead><tr>
      <th>Ngày</th><th style="text-align:right">Sàn: giờ LIVE</th><th style="text-align:right">Sàn: GMV LIVE</th><th>Sàn: khung giờ có đơn</th><th style="text-align:right">Khai: ca</th><th style="text-align:right">Khai: GMV</th><th style="text-align:right">Tiền thuê (sàn)</th><th style="text-align:right">Lãi · ROI<br><span class="lv-faint">chưa QC / đã QC*</span></th><th>Xác minh & ghi chú</th>
    </tr></thead><tbody>${T.rows.map(r => `<tr class="${r.co.some(c => c.loai === 'bad') ? 'lv-r-bad' : r.co.some(c => c.loai === 'warn') ? 'lv-r-warn' : ''}">
      <td><b>${r.d}</b> <span class="lv-faint">${esc(r.thu)}</span></td>
      <td class="num">${r.l ? lvGio(r.l.gio) + '<br><span class="lv-faint">' + r.l.soPhien + ' buổi</span>' : (T.lf ? '<span class="lv-faint">0</span>' : '<span class="lv-faint">chưa có file</span>')}</td>
      <td class="num">${!r.sanBiet ? '<span class="lv-faint">chưa có file</span>' : r.s ? lvVnd(r.s.gmv) + '<br><span class="lv-faint">' + r.s.soDon + ' đơn</span>' : '<span class="lv-faint">0 đơn</span>'}</td>
      <td>${r.sanBiet ? lvPhienHtml(r.s) : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${r.ca ? r.ca.toLocaleString('vi-VN') : '<span class="lv-faint">—</span>'}${r.k && r.k.ca30 ? ' <span class="lv-faint">(1h+30\')</span>' : ''}</td>
      <td class="num">${r.gmvKhaiTT || r.gmvKhaiSP ? lvVnd(r.gmvKhaiTT) + (r.gmvKhaiSP ? '<br><span class="lv-faint">+ Shopee ' + lvVnd(r.gmvKhaiSP) + '</span>' : '') : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${lvVnd(r.chiPhi)}<br><span class="lv-faint">${lvGio(r.gioDung)}${T.lf ? '' : ' (khai)'}</span></td>
      <td class="num">${r.laiSau === null ? '—' : '<span class="' + (r.laiSau >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(r.laiSau) + '</span> <span class="lv-faint">' + lvLan(r.roi) + '</span>' + (T.qcLive ? '<br><span class="' + (r.laiSauQc >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(r.laiSauQc) + '</span> <span class="lv-faint">' + lvLan(r.roiQc) + ' · QC ' + lvVnd(r.qc) + '</span>' : '')}</td>
      <td class="lv-td-note">${r.k && r.k.ghiChu ? '<div class="lv-ghichu">“' + esc(r.k.ghiChu) + '”</div>' : ''}${lvCoHtml(r.co)}</td>
    </tr>`).join('')}</tbody></table></div>${T.qcLive ? '<p class="lv-foot">* File QC LIVE chỉ có tổng cả kỳ → tiền QC từng ngày là PHÂN BỔ theo GMV LIVE của ngày.</p>' : ''}`;
}

function renderLive(){
  const root = document.getElementById('lv-root');
  if (!root) return;
  const keys = lvCacThang();
  LV.thang = keys[keys.length - 1];
  const head = `<div class="lv-top"><div><h2 class="lv-h1">Hiệu quả thuê nhân viên live</h2>
    <div class="lv-sub">Từ ${lvTenThang(LV_BAT_DAU)} · trả 100.000đ/giờ live + 1% GMV phiên live · <b>số sàn làm gốc</b> (giờ: file Danh sách LIVE · GMV: đơn kênh LIVE của shop trong file đơn hàng) · sheet bạn live khai chỉ để xác minh</div></div></div>`;
  if (LV.err){ root.innerHTML = head + `<p class="lv-empty">Lỗi tải dữ liệu: ${esc(LV.err)}</p>`; return; }
  if (!LV.pay && LV.loading){ root.innerHTML = head + `<p class="lv-empty">Đang tải sheet lương live + các tháng đã lưu…</p>`; return; }
  const list = keys.map(lvTinhThang);
  const G = lvTinhTong(list);
  const dangTai = keys.some(k => (LV.san[k] && LV.san[k].status === 'loading') || !LV.san[k]);
  const cls = (v) => v === null ? '' : (v >= 1 ? 'kpi-good' : (v < 0 ? 'kpi-warn' : ''));
  const ghiChuThieu = [];
  if (G.thangGioKhai.length) ghiChuThieu.push('giờ ' + G.thangGioKhai.join(', ') + ' tạm theo khai (chưa có file Danh sách LIVE)');
  if (G.thangGmvKhai.length) ghiChuThieu.push('GMV ' + G.thangGmvKhai.join(', ') + ' tạm theo khai (chưa có file đơn hàng)');
  if (G.thangThieuQc.length) ghiChuThieu.push('QC ' + G.thangThieuQc.join(', ') + ' chưa có → ROI đã QC đang thiếu phần đó');

  // ---- 1. Tổng toàn thời gian ----
  const kyTxt = G.ky ? `${G.ky.tu} → ${G.ky.den}` : '';
  const kyQcTxt = G.kyQc ? `${G.kyQc.tu} → ${G.kyQc.den}` : '';
  const lechKy = G.kyQc && G.ky && G.kyQc.den !== G.ky.den;
  const tong = `<div class="zone"><span class="z-num">1</span><span class="z-title">Σ Toàn thời gian thuê · kỳ ${kyTxt} (${G.soThang} tháng${dangTai ? ' · đang tải file sàn…' : ''})</span><span class="z-note">${ghiChuThieu.length ? '⚠ ' + ghiChuThieu.join(' · ') : 'đủ số sàn cho mọi tháng'}</span></div>
  <div class="kpi-row lv-kpi">
    <div class="kpi-tile ${cls(G.roiQc)}"><div class="k-label">ROI tổng <span class="lv-faint">(lãi gộp − thuê − QC) ÷ (thuê + QC) · kỳ ${kyQcTxt || '—'}</span></div><div class="k-value">${lvLan(G.roiQc)}</div>
      <div class="lv-split"><div><span>chưa gồm QC · tới ${G.ky ? G.ky.den : '—'}</span><b class="${G.roi !== null && G.roi < 0 ? 'lv-warn-t' : ''}">${lvLan(G.roi)}</b></div><div><span>đã gồm QC · tới ${G.kyQc ? G.kyQc.den : '—'}</span><b class="${G.roiQc !== null && G.roiQc < 0 ? 'lv-warn-t' : ''}">${lvLan(G.roiQc)}</b></div></div>
      <div class="k-sub">${G.laiGop === null ? 'chưa có biên lãi (chưa chốt tháng nào có giá vốn)' : 'lãi gộp ước ' + lvTr(G.laiGop) + ' → còn <b>' + lvTr(G.laiSau) + '</b> sau tiền thuê (kỳ ' + kyTxt + ')' + (G.kyQc ? ' · kỳ có QC ' + kyQcTxt + ': lãi gộp ' + lvTr(G.laiGopQcKy) + ' − thuê ' + lvTr(G.chiPhiQcKy) + ' − QC ' + lvTr(G.qc) + ' = <b>' + lvTr(G.laiSauQc) + '</b>' : '')}${lechKy ? ' · <span class="lv-warn-t">2 ROI khác kỳ vì ' + G.thangThieuQc.join(', ') + ' chưa có tiền QC</span>' : ''}</div></div>
    <div class="kpi-tile"><div class="k-label">GMV tổng toàn thời gian live <span class="lv-faint">· kỳ ${kyTxt}</span></div><div class="k-value">${lvTr(G.gmv)}</div>
      <div class="lv-split"><div><span>giờ live</span><b>${lvGio(G.gio)}</b></div><div><span>GMV / giờ</span><b>${G.gmvMoiGio === null ? '—' : lvTr(G.gmvMoiGio)}</b></div></div>
      <div class="k-sub">TikTok ${lvTr(G.gmvTT)} (sàn)${G.gmvSP ? ' + Shopee ' + lvTr(G.gmvSP) + ' (khai, sàn không có cột kênh)' : ''}${G.ky && !G.ky.tronThang ? ' · tháng cuối mới tới ngày ' + G.ky.den.slice(0, 2) : ''}</div></div>
    <div class="kpi-tile"><div class="k-label">Chi phí tổng <span class="lv-faint">· thuê kỳ ${kyTxt}${lechKy ? ' · QC kỳ ' + kyQcTxt : ''}</span></div><div class="k-value">${lvTr(G.chiPhiTong)}</div>
      <div class="lv-split"><div><span>tiền thuê · tới ${G.ky ? G.ky.den : '—'}</span><b>${lvTr(G.chiPhi)}</b></div><div><span>tiền QC LIVE · tới ${G.kyQc ? G.kyQc.den : '—'}</span><b>${lvTr(G.qc)}</b></div></div>
      <div class="k-sub">thuê = giờ sàn × đơn giá + hoa hồng × GMV sàn · QC gồm VAT${G.thangThieuQc.length ? ' · <span class="lv-warn-t">chưa có QC ' + G.thangThieuQc.join(', ') + '</span> → kéo file Live campaign data kỳ 1 → hôm nay vào để 2 bên cùng kỳ' : ''}</div></div>
  </div>`;

  // ---- 2. tham số ----
  const ts0 = lvThamSo(LV.thang);
  const o = LV.override || {};
  const inp = (k, label, val, tuDong, donVi, note) => `<label class="lv-ts"><span>${label}</span><span class="lv-ts-in"><input type="number" step="any" data-ts="${k}" value="${val === null || val === undefined ? '' : val}" placeholder="${tuDong === null || tuDong === undefined ? '' : tuDong}"> ${donVi}</span><small>${note}</small></label>`;
  const thamSo = `<details class="card lv-card lv-details"><summary><b>Tham số tính</b> <span class="lv-note">đơn giá giờ, hoa hồng, biên lãi, tỷ lệ hoàn thành, QC tháng này · để trống = tự lấy · gõ số để thử kịch bản (lưu trên máy này)</span></summary>
    <div class="lv-ts-grid">
      ${inp('donGiaCa', 'Đơn giá 1 giờ live', o.donGiaCa, ts0.tuDong.donGiaCa, 'đ', 'từ sheet lương live')}
      ${inp('hoaHong', 'Hoa hồng trên GMV', o.hoaHong, Math.round(ts0.tuDong.hoaHong * 10000) / 100, '%', 'từ sheet lương live')}
      ${inp('bien', 'Biên lãi gộp TikTok', o.bien, ts0.tuDong.bien === null ? '' : Math.round(ts0.tuDong.bien * 1000) / 10, '%', 'tự lấy theo từng tháng đã chốt; gõ số thì áp cho mọi tháng')}
      ${inp('tyLeHT', 'Tỷ lệ đơn hoàn thành', o.tyLeHT, ts0.tuDong.tyLeHT === null ? '' : Math.round(ts0.tuDong.tyLeHT * 1000) / 10, '%', 'doanh thu ÷ GMV đặt TikTok, theo từng tháng')}
      ${inp('qcLive', 'QC GMV Max LIVE ' + lvTenThang(LV.thang) + ' (chưa VAT)', o.qcLive, ts0.tuDong.qcLiveRong === null ? '' : Math.round(ts0.tuDong.qcLiveRong), 'đ', 'chỉ áp cho tháng hiện tại · lấy "Chi phí ròng" ở Quảng cáo → LIVE GMV Max, kỳ 1 → hôm nay · sổ tự cộng VAT')}
    </div><div class="lv-ts-foot"><button class="btn-secondary lv-btn-sm" id="lv-ts-reset">Đặt lại tham số</button></div></details>`;

  // ---- 3. chi tiết từng tháng ----
  const nguon = (T) => {
    const a = [];
    a.push(T.coGioSan ? '<span class="lv-ok">giờ: sàn</span>' : '<span class="lv-warn-t">giờ: tạm theo khai</span>');
    a.push(T.nguonGmv === 'san' ? '<span class="lv-ok">GMV: sàn</span>' : T.nguonGmv === 'san-mot-phan' ? '<span class="lv-proc">GMV: sàn tới ngày ' + (T.san.denNgay) + '</span>' : '<span class="lv-warn-t">GMV: tạm theo khai</span>');
    a.push(T.coQc ? '<span class="lv-ok">QC: có</span>' : '<span class="lv-warn-t">QC: chưa</span>');
    return a.join('<br>');
  };
  const rowsThang = list.map(T => {
    const k = T.key, X = T.xacMinh;
    if (!T.coSo) return `<tr><td><b>${lvTenThang(k)}</b></td><td colspan="10" class="lv-faint">chưa có số (sheet chưa ghi, chưa có file sàn)</td></tr>`;
    const xm = `<div class="lv-xm"><b>Xác minh khai vs sàn:</b>
        giờ — khai ${lvGio(X.gioKhai)}${X.gioSan !== null ? ', sàn ' + lvGio(X.gioSan) + ' → ' + lvChenh(X.chenhGio, lvGio) : ' → <span class="lv-faint">chưa có file Danh sách LIVE</span>'} ·
        GMV TikTok — khai ${lvVnd(X.gmvKhai)}${X.gmvSan !== null ? ', sàn ' + lvVnd(X.gmvSan) + ' → ' + lvChenh(X.chenhGmv, fmtVND) : ' → <span class="lv-faint">chưa có file đơn hàng</span>'} ·
        tiền — sheet đang trả ${X.traTheoSheet ? lvVnd(X.traTheoSheet) : '—'}, tính theo sàn ${lvVnd(T.chiPhi)}${X.chenhTien !== null ? ' → ' + lvChenh(X.chenhTien, fmtVND).replace('khai thừa', 'sheet trả thừa').replace('khai thiếu', 'sheet trả thiếu') : ''}
        <button class="lv-lnk" data-mo-ngay="${k}">${LV.moNgay[k] ? 'Ẩn từng ngày' : 'Xem từng ngày'}</button></div>`;
    return `<tr class="lv-r-thang"><td><b>${lvTenThang(k)}</b>${T.denNgay < T.soNgay ? '<br><span class="lv-faint">tới ' + T.denNgay + '/' + parseInt(k.slice(5), 10) + '</span>' : ''}</td>
      <td class="num">${lvGio(T.gio)}</td><td class="num">${lvVnd(T.gmvTinh)}</td><td class="num">${T.gmvMoiGio === null ? '—' : lvVnd(T.gmvMoiGio)}</td>
      <td class="num">${lvVnd(T.chiPhi)}</td><td class="num">${T.coQc ? lvVnd(T.qcLive) + '<br><span class="lv-faint">' + fmtPct(T.qcTyLe, 1) + ' GMV</span>' : '<span class="lv-faint">chưa có</span>'}</td>
      <td class="num">${lvVnd(T.laiGop)}</td>
      <td class="num">${T.laiSau === null ? '—' : '<span class="' + (T.laiSau >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(T.laiSau) + '</span>'}<br><span class="lv-faint">ROI ${lvLan(T.roi)}</span></td>
      <td class="num">${T.coQc && T.laiSauQc !== null ? '<span class="' + (T.laiSauQc >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(T.laiSauQc) + '</span><br><span class="lv-faint">ROI ' + lvLan(T.roiQc) + '</span>' : '<span class="lv-faint">—</span>'}</td>
      <td class="lv-nguon">${nguon(T)}</td></tr>
      <tr class="lv-r-xm"><td colspan="10">${xm}${LV.moNgay[k] ? lvBangNgayHtml(T) : ''}</td></tr>`;
  }).join('');
  const chiTiet = `<div class="zone"><span class="z-num">2</span><span class="z-title">📅 Chi tiết từng tháng</span><span class="z-note">tiền thuê theo sàn · dòng nhỏ dưới mỗi tháng là xác minh số bạn live khai</span></div>
    <div class="card lv-card">
      <div class="up-dropzone lv-drop" id="lv-drop"><div class="up-dz-icon">📂</div><div class="up-dz-text"><b>Kéo file sàn vào đây</b> (hoặc bấm chọn), sổ tự nhận loại: <b>"Danh sách LIVE"</b> của shop (giờ live thật — Seller Center → Dữ liệu → LIVE → xuất theo tháng), <b>"Tất cả đơn hàng"</b> TikTok (GMV tháng chưa chốt), <b>"Live campaign data"</b> (tiền QC GMV Max LIVE).<br><span class="lv-faint" id="lv-drop-status">${esc(LV.dropMsg || 'Chưa kéo file nào.')}</span></div><input type="file" id="lv-file" accept=".xlsx,.xls,.csv" hidden></div>
      <div class="lv-scroll"><table class="dtable lv-table lv-table-thang"><thead><tr><th>Tháng</th><th style="text-align:right">Giờ live</th><th style="text-align:right">GMV live</th><th style="text-align:right">GMV/giờ</th><th style="text-align:right">Tiền thuê</th><th style="text-align:right">QC LIVE</th><th style="text-align:right">Lãi gộp ước</th><th style="text-align:right">Sau thuê · ROI chưa QC</th><th style="text-align:right">Sau thuê+QC · ROI đã QC</th><th>Nguồn</th></tr></thead>
      <tbody>${rowsThang}</tbody>
      <tfoot><tr><td><b>Σ</b></td><td class="num"><b>${lvGio(G.gio)}</b></td><td class="num"><b>${lvVnd(G.gmv)}</b></td><td class="num">${G.gmvMoiGio === null ? '—' : lvVnd(G.gmvMoiGio)}</td><td class="num"><b>${lvVnd(G.chiPhi)}</b></td><td class="num"><b>${lvVnd(G.qc)}</b></td><td class="num">${lvVnd(G.laiGop)}</td><td class="num"><b>${lvVnd(G.laiSau)}</b><br><span class="lv-faint">ROI ${lvLan(G.roi)}</span></td><td class="num"><b>${lvVnd(G.laiSauQc)}</b><br><span class="lv-faint">ROI ${lvLan(G.roiQc)}${lechKy ? ' · chỉ ' + G.soThangQc + ' tháng có QC' : ''}</span></td><td></td></tr></tfoot></table></div>
    </div>`;

  // ---- 4. biểu đồ theo tháng ----
  const co = list.filter(T => T.coSo);
  const lab = (T) => lvTenThang(T.key).replace('/20', '/');
  const chart = (ten, note, items, fmt, mau) => `<div class="card lv-chart"><div class="lv-ten">${ten}</div><div class="lv-note">${note}</div>${lvBarSvg(items, fmt, { mau })}</div>`;
  const bieuDo = `<div class="zone"><span class="z-num">3</span><span class="z-title">📈 Thay đổi theo tháng</span><span class="z-note">cột xám nhạt = tháng còn thiếu số sàn (tạm theo khai)</span></div>
    <div class="lv-grid">
      ${chart('GMV live', 'triệu đồng', co.map(T => ({ label: lab(T), v: T.gmvTinh, nhat: T.nguonGmv === 'khai' })), v => lvTr(v))}
      ${chart('Giờ live', 'giờ · theo file Danh sách LIVE', co.map(T => ({ label: lab(T), v: T.gio, nhat: !T.coGioSan })), v => v.toLocaleString('vi-VN', { maximumFractionDigits: 1 }))}
      ${chart('GMV mỗi giờ live', 'chỉ số công bằng nhất để đánh giá bạn live', co.map(T => ({ label: lab(T), v: T.gmvMoiGio, nhat: !T.coGioSan || T.nguonGmv === 'khai' })), v => lvTr(v))}
      ${chart('Chi phí: thuê + QC', 'triệu đồng', co.map(T => ({ label: lab(T), v: T.chiPhiQc, nhat: !T.coQc })), v => lvTr(v), 'var(--proc)')}
      ${chart('ROI chưa gồm QC', '(lãi gộp − thuê) ÷ thuê', co.map(T => ({ label: lab(T), v: T.roi })), v => lvLan(v), 'var(--good)')}
      ${chart('ROI đã gồm QC', '(lãi gộp − thuê − QC) ÷ (thuê + QC)', co.map(T => ({ label: lab(T), v: T.coQc ? T.roiQc : null })), v => lvLan(v), 'var(--good)')}
    </div>`;

  const giaiThich = `<details class="card lv-card lv-details"><summary><b>Cách tính & điều cần nhớ khi đọc số</b></summary>
    <ul class="lv-ul">
      <li><b>Sàn làm gốc.</b> Giờ live lấy từ file "Danh sách LIVE" của shop; GMV lấy từ đơn đặt qua kênh LIVE của tài khoản <code>${TIKTOK_SHOP_HANDLES.join(', ')}</code> trong file "Tất cả đơn hàng" (đã thanh toán hoặc COD, bỏ đơn 0đ — cùng định nghĩa khối "Kênh bán TikTok" ở Dashboard). Tháng chưa có file thì tạm dùng số khai và đánh dấu rõ.</li>
      <li><b>Tiền thuê</b> = ${fmtVND(ts0.donGiaCa)} × giờ live sàn + ${fmtPct(ts0.hoaHong, 0)} × GMV live sàn. Số sheet đang trả chỉ để so: dòng "Xác minh" ghi khai thừa/thiếu bao nhiêu giờ, bao nhiêu GMV, bao nhiêu tiền.</li>
      <li><b>Lãi gộp ước</b> = GMV live × tỷ lệ đơn hoàn thành × biên lãi gộp TikTok của tháng (doanh thu − giá vốn − phí sàn). Chưa trừ lương kho, vật tư, quảng cáo khác.</li>
      <li><b>ROI chưa gồm QC</b> = (lãi gộp ước − tiền thuê) ÷ tiền thuê. <b>ROI đã gồm QC = ROI tổng</b> = (lãi gộp ước − tiền thuê − QC LIVE) ÷ (tiền thuê + QC LIVE). QC LIVE = "Chi phí ròng" file Live campaign data × (1 + VAT ${fmtPct(ts0.vat, 0)}). Tổng nhiều tháng = Σ lãi ÷ Σ chi phí, và <b>phải cùng kỳ</b>: ROI chưa QC tính tới ngày có số mới nhất; ROI đã gồm QC chỉ tính trên các tháng đã có tiền QC (tháng chưa có QC bị loại khỏi cả tử lẫn mẫu, ô số ghi rõ kỳ). Đây là cận trên vì gán hết GMV phiên live cho bạn live.</li>
      <li><b>Khung giờ có đơn</b> (bảng từng ngày) chỉ là đơn đầu → đơn cuối, dùng để soi khi chưa có file Danh sách LIVE, không dùng để tính tiền.</li>
    </ul></details>`;

  root.innerHTML = head + tong + thamSo + chiTiet + bieuDo + giaiThich;
}

function wireLive(){
  lvLoadPrefs();
  const scr = document.getElementById('screen-live');
  if (!scr) return;
  scr.addEventListener('click', (e) => {
    const mn = e.target.closest('[data-mo-ngay]');
    if (mn){ const k = mn.dataset.moNgay; LV.moNgay[k] = !LV.moNgay[k]; renderLive(); return; }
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
#screen-live .lv-sub{font-size:12px;color:var(--ink-soft);margin-top:2px;max-width:760px;line-height:1.45}
#screen-live .lv-kpi{grid-template-columns:repeat(3,1fr);margin-bottom:14px}
#screen-live .lv-kpi .k-value{font-size:34px}
#screen-live .lv-split{display:flex;gap:18px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}
#screen-live .lv-split>div{display:flex;flex-direction:column;gap:1px}
#screen-live .lv-split span{font-size:11px;color:var(--ink-faint)}
#screen-live .lv-split b{font-size:16px;color:var(--ink);font-variant-numeric:tabular-nums}
#screen-live .lv-card{margin-bottom:14px}
#screen-live .lv-note{font-size:11.5px;color:var(--ink-faint)}
#screen-live .lv-btn-sm{padding:5px 10px;font-size:12px}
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
#screen-live .lv-table{min-width:980px}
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
#screen-live .lv-table-ngay{min-width:1080px;margin-top:6px}
#screen-live .lv-table-ngay th{font-size:10.5px}
#screen-live .lv-td-note{max-width:320px;font-weight:400}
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
@media (max-width:760px){
  #screen-live .lv-kpi{grid-template-columns:1fr}
  #screen-live .lv-kpi .k-value{font-size:28px}
  #screen-live .lv-grid{grid-template-columns:1fr}
}
`;
