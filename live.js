/* ============================================================
   Tab "Live" — hiệu quả THUÊ NHÂN VIÊN LIVE (chốt 29/12/2026, chủ shop yêu cầu).

   Bối cảnh: shop thuê 1 bạn live từ T10/2026, trả 100.000đ mỗi ca 1 giờ (ca lẻ
   30' = nửa ca) + 1% GMV của phiên live đó. Bạn live TỰ ĐIỀN sheet lương
   (ngày, số ca, GMV Shopee/TikTok, ghi chú). Chủ shop hỏi 29/12/2026: "không
   biết hiệu quả thuê live ra sao, cần nhìn ROI của bạn đó" và "số giờ là do
   bạn đó ghi, phải xác minh đúng trên sàn".

   3 nguồn số, tab này ghép lại:
   1. payroll-live.json (tools/sync_daily.py tải sheet lương live mỗi sáng) →
      phần BẠN LIVE KHAI: ca 1h / ca 30', GMV, ghi chú từng ngày.
   2. File "Tất cả đơn hàng" TikTok của tháng (đã lưu trên Supabase Storage khi
      chốt tháng) → phần SÀN GHI: đơn đặt qua LIVE của tài khoản shop
      (Order Channel = LIVE, Creator Handle = sometime.official — cùng định
      nghĩa computeKenhTikTok trong calc.js, khớp 100% GMV LIVE shop của sổ)
      → GMV từng ngày + KHUNG GIỜ có đơn (đơn đầu → đơn cuối, tách phiên khi
      cách nhau > 60 phút). Tháng chưa chốt thì kéo file đơn hàng xuất tay vào.
      Khung giờ có đơn là CẬN DƯỚI của thời gian live (live mà không ai mua thì
      không thấy), nên chỉ dùng để soi, không dùng để trừ lương.
   3. File "Danh sách LIVE" của shop xuất từ Seller Center (nếu có) → THỜI LƯỢNG
      THẬT từng buổi. Kéo vào tab, sổ tự nhận cột theo từ khoá (thời lượng /
      bắt đầu / GMV / đơn / người xem), lưu lên Storage live-shop/<tháng>.json
      để lần sau khỏi kéo lại. Có file này thì cờ lệch giờ mới chắc.

   Công thức (theo lãi gộp sau giá vốn + phí sàn của chính tháng đó, lấy từ
   bản ghi tháng đã lưu; tháng chưa chốt thì mượn tháng gần nhất và ghi rõ):
     GMV tính      = GMV LIVE TikTok sàn ghi (không có thì lấy số khai) + Shopee khai
     Doanh thu thực = GMV tính × tỷ lệ hoàn thành TikTok (doanh thu ÷ GMV đặt của tháng)
     Lãi gộp ước    = Doanh thu thực × biên gộp TikTok ((DT − giá vốn − phí sàn) ÷ DT)
     Tiền thuê      = đơn giá ca × số ca quy đổi KHAI + % hoa hồng × GMV KHAI
                      (đúng cách sheet đang trả — trả theo số khai)
     Lãi sau thuê   = Lãi gộp ước − Tiền thuê
     ROI bạn live   = Lãi sau thuê ÷ Tiền thuê   (1đ thuê sinh thêm bao nhiêu đ lãi)
     GMV hoà vốn/giờ = đơn giá ca ÷ (tỷ lệ HT × biên gộp − hoa hồng)
     --- Bổ sung 29/12/2026 (chủ shop: "cộng cả tiền quảng cáo, 2 chỉ số chưa gồm QC và
     đã gồm QC") ---
     QC LIVE        = Chi phí ròng file "Live campaign data" (GMV Max LIVE) × (1 + VAT 10%)
                      — cùng quy ước tiền quảng cáo của sổ (computeTiktokAds, calc.js).
                      Nguồn: bản ghi tháng đã chốt → file kéo vào tab (lưu Storage
                      live-shop/<tháng>.ads.json) → số gõ tay ở Tham số. File QC chỉ có
                      TỔNG theo kỳ, không có theo ngày → theo ngày PHÂN BỔ theo GMV LIVE.
     ROI đã gồm QC  = (Lãi gộp ước − Tiền thuê − QC LIVE) ÷ (Tiền thuê + QC LIVE)
     GMV hoà vốn/giờ (gồm QC) = đơn giá ca ÷ (tỷ lệ HT × biên − hoa hồng − QC LIVE ÷ GMV LIVE)
   Lưu ý ghi ngay trên màn hình: ROI này gán TOÀN BỘ GMV phiên live cho bạn
   live (không tách phần khách vốn sẽ mua dù không live) — là CẬN TRÊN. Nhìn
   xu hướng GMV/giờ qua các tháng để đánh giá bạn ấy công bằng hơn.
   ============================================================ */

const LV_KEY = 'svh_live_v1';
const LV_GAP_PHUT = 60;          // 2 đơn LIVE cách nhau quá 60' → coi là 2 phiên khác nhau
const LV_LECH_GMV = 0.2;         // GMV khai lệch sàn > 20% (và > 300k) → cờ
const LV_LECH_GMV_MIN = 300000;
const LV_STORAGE_PREFIX = 'live-shop/';

const LV = {
  pay: null,        // payroll-live.json { byMonth, chiTiet: { 'YYYY-MM': { donGiaCa, hoaHong, tongLuongSheet, ngay:[...] } } }
  months: null,     // 'YYYY-MM' → { label, files, dt, gv, phi, gmvDat, ht, adsLive, segLive }
  thang: null,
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
  if (LV.thang) lvDamBaoSan(LV.thang);
}

function lvCacThang(){
  const ct = (LV.pay && LV.pay.chiTiet) || {};
  return Object.keys(ct).filter(k => (ct[k].ngay || []).some(x => x.ca1 || x.ca30 || x.tiktok || x.shopee) || ct[k].tongLuongSheet).sort();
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
        if (lvCacThang().includes(key) && key !== LV.thang){ LV.thang = key; lvSavePrefs(); }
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
        if (lvCacThang().includes(key)){ LV.thang = key; lvSavePrefs(); }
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
    if (lvCacThang().includes(key) && key !== LV.thang){ LV.thang = key; lvSavePrefs(); }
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
  ts.qcLiveRong = lvNum(o.qcLive) !== null ? Number(o.qcLive) : ts.tuDong.qcLiveRong;
  if (lvNum(o.qcLive) !== null) ts.nguonQc = 'nhap-tay';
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
  const rows = [];
  const tong = { caKhai: 0, gmvKhaiTT: 0, gmvKhaiSP: 0, gmvSan: 0, donSan: 0, gioSan: 0, gioCoDon: 0, ngayKhai: 0, ngayLech: 0 };
  for (let d = 1; d <= soNgay; d++){
    const k = khaiTheoNgay[d] || null;
    const s = san ? (san.theoNgay[d] || null) : null;
    const sanBiet = !!san && d >= (san.tuNgay || 1) && d <= (san.denNgay || soNgay); // file có phủ ngày này không
    const l = lf ? (lf.theoNgay[d] || null) : null;
    const ca = k ? (k.ca1 || 0) + 0.5 * (k.ca30 || 0) : 0;
    const gmvKhaiTT = k ? (k.tiktok || 0) : 0;
    const gmvKhaiSP = k ? (k.shopee || 0) : 0;
    const coKhai = !!k && (ca > 0 || gmvKhaiTT > 0 || gmvKhaiSP > 0);
    const coSan = !!s && s.soDon > 0;
    const coLive = !!l && l.soPhien > 0;
    if (!coKhai && !coSan && !coLive) continue;
    const gmvSanTT = s ? s.gmv : null;
    const gmvTinh = (sanBiet ? (gmvSanTT || 0) : gmvKhaiTT) + gmvKhaiSP;
    const chiPhi = ts.donGiaCa * ca + ts.hoaHong * (gmvKhaiTT + gmvKhaiSP);
    const laiGop = (ts.bien !== null && ts.tyLeHT !== null) ? gmvTinh * ts.tyLeHT * ts.bien : null;
    const laiSau = laiGop === null ? null : laiGop - chiPhi;
    const roi = (laiSau !== null && chiPhi > 0) ? laiSau / chiPhi : null;
    const gmvTinhTTNgay = gmvTinh - gmvKhaiSP; // để phân bổ QC theo GMV LIVE TikTok
    const gioSan = l ? l.gio : null;
    const co = []; // cờ
    if (coKhai && ca > 0 && sanBiet && !coSan) co.push({ loai: 'warn', text: 'Khai có live nhưng sàn không có đơn LIVE nào của shop trong ngày' });
    if (!coKhai && coSan && s.soDon >= 2) co.push({ loai: 'info', text: 'Sàn có đơn LIVE của shop nhưng không khai ca — có thể chủ shop/người khác live' });
    if (coKhai && sanBiet && coSan && gmvKhaiTT > 0){
      const lech = gmvKhaiTT - gmvSanTT;
      if (Math.abs(lech) > LV_LECH_GMV_MIN && Math.abs(lech) / Math.max(gmvKhaiTT, gmvSanTT) > LV_LECH_GMV)
        co.push({ loai: lech > 0 ? 'warn' : 'info', text: (lech > 0 ? 'Khai CAO hơn sàn ' : 'Khai thấp hơn sàn ') + fmtVND(Math.abs(lech)) + ' (' + fmtPct(Math.abs(lech) / Math.max(gmvKhaiTT, gmvSanTT), 0) + ')' });
    }
    if (coLive && ca > 0){
      if (gioSan < ca - 0.25) co.push({ loai: 'bad', text: 'Sàn ghi ' + lvGio(gioSan) + ' nhưng khai ' + lvGio(ca) + ' — THIẾU ' + lvGio(ca - gioSan) });
      else if (gioSan > ca + 0.5) co.push({ loai: 'info', text: 'Live ' + lvGio(gioSan) + ' trên sàn, chỉ khai ' + lvGio(ca) });
    } else if (coLive && ca === 0 && gioSan > 0.25) co.push({ loai: 'info', text: 'Sàn có buổi LIVE ' + lvGio(gioSan) + ' nhưng không khai ca' });
    if (!coLive && coSan && ca > 0 && s.gioCoDon > ca + 1) co.push({ loai: 'info', text: 'Đơn LIVE rải trong ' + lvGio(s.gioCoDon) + ' (khai ' + lvGio(ca) + ') — có thể người khác live thêm, cần file Danh sách LIVE để chắc' });
    if (k && k.caRaw && !/^1\s*h$/i.test(k.caRaw)) co.push({ loai: 'info', text: 'Ô ca ghi "' + k.caRaw + '" (sheet vẫn đếm 1 ca)' });
    if (co.some(c => c.loai !== 'info')) tong.ngayLech++;
    if (coKhai) tong.ngayKhai++;
    tong.caKhai += ca; tong.gmvKhaiTT += gmvKhaiTT; tong.gmvKhaiSP += gmvKhaiSP;
    if (s){ tong.gmvSan += s.gmv; tong.donSan += s.soDon; tong.gioCoDon += s.gioCoDon; }
    if (l) tong.gioSan += l.gio;
    rows.push({ d, thu: k ? k.thu : '', ca, k, s, sanBiet, l, gmvKhaiTT, gmvKhaiSP, gmvSanTT, gmvTinh, gmvTinhTTNgay, chiPhi, laiGop, laiSau, roi, gioSan, co });
  }
  // tổng tháng
  const gmvSanThang = san ? san.tong.gmv : (mo && mo.segLive && mo.segLive.gmv ? mo.segLive.gmv : null);
  const coSanThang = gmvSanThang !== null && (!san || san.denNgay >= soNgay); // file phủ cả tháng mới dùng tổng sàn thay số khai
  const gmvTinhTT = coSanThang ? gmvSanThang : (san ? rows.reduce((a, r) => a + (r.gmvTinh - r.gmvKhaiSP), 0) : tong.gmvKhaiTT);
  const gmvTinh = gmvTinhTT + tong.gmvKhaiSP;
  const gmvKhai = tong.gmvKhaiTT + tong.gmvKhaiSP;
  const chiPhi = ts.donGiaCa * tong.caKhai + ts.hoaHong * gmvKhai;
  const dtThuc = (ts.tyLeHT !== null) ? gmvTinh * ts.tyLeHT : null;
  const laiGop = (dtThuc !== null && ts.bien !== null) ? dtThuc * ts.bien : null;
  const laiSau = laiGop === null ? null : laiGop - chiPhi;
  const roi = (laiSau !== null && chiPhi > 0) ? laiSau / chiPhi : null;
  const gioDung = lf ? tong.gioSan : tong.caKhai;
  const gmvMoiGio = gioDung > 0 ? gmvTinh / gioDung : null;
  const hoaVonGio = (ts.bien !== null && ts.tyLeHT !== null && ts.tyLeHT * ts.bien > ts.hoaHong) ? ts.donGiaCa / (ts.tyLeHT * ts.bien - ts.hoaHong) : null;
  // --- đã gồm quảng cáo GMV Max LIVE (gồm VAT) ---
  const qcLive = ts.qcLive || 0;
  const chiPhiQc = chiPhi + qcLive;
  const laiSauQc = laiGop === null ? null : laiGop - chiPhiQc;
  const roiQc = (laiSauQc !== null && chiPhiQc > 0) ? laiSauQc / chiPhiQc : null;
  const qcTyLe = gmvTinhTT > 0 ? qcLive / gmvTinhTT : 0;           // QC ăn bao nhiêu % GMV LIVE
  const mauQc = (ts.bien !== null && ts.tyLeHT !== null) ? ts.tyLeHT * ts.bien - ts.hoaHong - qcTyLe : null;
  const hoaVonGioQc = (mauQc !== null && mauQc > 0) ? ts.donGiaCa / mauQc : null;
  // phân bổ QC theo ngày theo GMV LIVE TikTok của ngày (file QC chỉ có tổng kỳ)
  const tongGmvNgay = rows.reduce((a, r) => a + (r.gmvTinhTTNgay || 0), 0);
  for (const r of rows){
    r.qc = (qcLive && tongGmvNgay > 0) ? qcLive * (r.gmvTinhTTNgay || 0) / tongGmvNgay : 0;
    r.laiSauQc = r.laiGop === null ? null : r.laiGop - r.chiPhi - r.qc;
    r.roiQc = (r.laiSauQc !== null && (r.chiPhi + r.qc) > 0) ? r.laiSauQc / (r.chiPhi + r.qc) : null;
  }
  return { key, ts, rows, tong, san, lf, mo, gmvSanThang, coSanThang, gmvTinh, gmvTinhTT, gmvKhai, chiPhi, dtThuc, laiGop, laiSau, roi, gioDung, gmvMoiGio, hoaVonGio,
    qcLive, qcTyLe, chiPhiQc, laiSauQc, roiQc, hoaVonGioQc, tongLuongSheet: ct.tongLuongSheet || null };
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

function renderLive(){
  const root = document.getElementById('lv-root');
  if (!root) return;
  const keys = lvCacThang();
  const head = `<div class="lv-top"><div><h2 class="lv-h1">Hiệu quả thuê nhân viên live</h2>
    <div class="lv-sub">Trả ${LV.pay && LV.pay.chiTiet && LV.thang && LV.pay.chiTiet[LV.thang] ? fmtVND(LV.pay.chiTiet[LV.thang].donGiaCa) : '100.000 đ'}/ca 1 giờ + ${LV.pay && LV.pay.chiTiet && LV.thang && LV.pay.chiTiet[LV.thang] ? fmtPct(LV.pay.chiTiet[LV.thang].hoaHong, 0) : '1%'} GMV phiên live · số bạn live khai (sheet lương) đối chiếu với đơn LIVE sàn ghi</div></div>
    ${keys.length ? `<div class="lv-seg" role="tablist">${keys.map(k => `<button data-thang="${k}" aria-selected="${k === LV.thang}">${lvTenThang(k)}</button>`).join('')}</div>` : ''}
  </div>`;
  if (LV.err){ root.innerHTML = head + `<p class="lv-empty">Lỗi tải dữ liệu: ${esc(LV.err)}</p>`; return; }
  if (!LV.pay && LV.loading){ root.innerHTML = head + `<p class="lv-empty">Đang tải sheet lương live + các tháng đã lưu…</p>`; return; }
  if (!keys.length){ root.innerHTML = head + `<p class="lv-empty">Chưa có tháng nào trong payroll-live.json — chạy <code>python3 tools/sync_daily.py --chi-luong-live</code> (Mac tự chạy mỗi sáng) hoặc kiểm tra sheet lương live đã mở chia sẻ chưa.</p>`; return; }
  const key = LV.thang;
  const T = lvTinhThang(key);
  const ts = T.ts;
  const san = LV.san[key] || { status: 'none' };
  const lf = LV.liveFile[key] || { status: 'none' };

  // --- KPI: 2 cột chưa gồm QC / đã gồm QC ---
  const cls = (v) => v === null ? '' : (v >= 1 ? 'kpi-good' : (v < 0 ? 'kpi-warn' : ''));
  const coQc = !!T.qcLive;
  const kpi = `<div class="kpi-row lv-kpi">
    <div class="kpi-tile ${cls(T.roi)}"><div class="k-label">ROI bạn live · CHƯA gồm QC</div><div class="k-value">${lvLan(T.roi)}</div><div class="k-sub">${T.roi === null ? 'chưa có biên lãi (chưa chốt tháng nào có giá vốn)' : 'lãi gộp ' + lvTr(T.laiGop) + ' − thuê ' + lvTr(T.chiPhi) + ' = <b>' + lvTr(T.laiSau) + '</b> · ' + fmtPct(T.roi, 0)}</div></div>
    <div class="kpi-tile ${coQc ? cls(T.roiQc) : ''}"><div class="k-label">ROI · ĐÃ gồm QC GMV Max LIVE</div><div class="k-value">${coQc ? lvLan(T.roiQc) : '—'}</div><div class="k-sub">${coQc ? 'lãi gộp ' + lvTr(T.laiGop) + ' − thuê ' + lvTr(T.chiPhi) + ' − QC ' + lvTr(T.qcLive) + ' = <b>' + lvTr(T.laiSauQc) + '</b> · ' + fmtPct(T.roiQc, 0) : 'chưa có tiền QC LIVE tháng này — kéo file "Live campaign data" vào ô dưới hoặc gõ ở Tham số'}</div></div>
    <div class="kpi-tile"><div class="k-label">Chi phí: thuê${coQc ? ' + QC LIVE' : ''}</div><div class="k-value">${lvTr(coQc ? T.chiPhiQc : T.chiPhi)}</div><div class="k-sub">thuê ${lvTr(T.chiPhi)} = ${fmtVND(ts.donGiaCa)} × ${T.tong.caKhai.toLocaleString('vi-VN')} ca + ${fmtPct(ts.hoaHong, 0)} × ${lvTr(T.gmvKhai)} GMV khai${coQc ? ' · QC ' + lvTr(T.qcLive) + ' (= ' + lvTr(ts.qcLiveRong) + ' + VAT ' + fmtPct(ts.vat, 0) + ', ' + fmtPct(T.qcTyLe, 1) + ' GMV)' : ''}${T.tongLuongSheet && Math.abs(T.tongLuongSheet - T.chiPhi) > 1000 ? ' · <b class="lv-warn-t">sheet đang tính ' + fmtVND(T.tongLuongSheet) + '</b>' : ''}</div></div>
    <div class="kpi-tile"><div class="k-label">GMV mỗi giờ live</div><div class="k-value">${T.gmvMoiGio === null ? '—' : lvTr(T.gmvMoiGio)}</div><div class="k-sub">GMV ${lvTr(T.gmvTinh)} ${T.coSanThang ? '(sàn ghi)' : '(bạn live khai)'} ÷ ${T.lf ? lvGio(T.gioDung) + ' sàn ghi' : T.tong.caKhai.toLocaleString('vi-VN') + ' ca khai'}${T.hoaVonGio !== null ? ' · hoà vốn từ <b>' + lvTr(T.hoaVonGio) + '/giờ</b>' + (coQc ? (T.hoaVonGioQc !== null ? ' (gồm QC: <b>' + lvTr(T.hoaVonGioQc) + '/giờ</b>)' : ' (gồm QC: không hoà vốn được)') : '') : ''}</div></div>
  </div>`;

  // --- tham số ---
  const o = LV.override || {};
  const inp = (k, label, val, tuDong, donVi, note) => `<label class="lv-ts"><span>${label}</span><span class="lv-ts-in"><input type="number" step="any" data-ts="${k}" value="${val === null || val === undefined ? '' : val}" placeholder="${tuDong === null || tuDong === undefined ? '' : tuDong}"> ${donVi}</span><small>${note}</small></label>`;
  const thamSo = `<div class="card lv-card"><div class="lv-ct"><b>Tham số tính</b> <span class="lv-note">để trống = tự lấy · gõ số để thử kịch bản (lưu trên máy này)</span><button class="btn-secondary lv-btn-sm" id="lv-ts-reset">Đặt lại</button></div>
    <div class="lv-ts-grid">
      ${inp('donGiaCa', 'Đơn giá 1 ca (1 giờ)', o.donGiaCa, ts.tuDong.donGiaCa, 'đ', 'từ sheet lương live')}
      ${inp('hoaHong', 'Hoa hồng trên GMV', o.hoaHong, Math.round(ts.tuDong.hoaHong * 10000) / 100, '%', 'từ sheet lương live')}
      ${inp('bien', 'Biên lãi gộp TikTok', o.bien, ts.tuDong.bien === null ? '' : Math.round(ts.tuDong.bien * 1000) / 10, '%', ts.nguonBien ? '(DT − giá vốn − phí sàn) ÷ DT · tháng ' + lvTenThang(ts.nguonBien) + (ts.nguonBien !== key ? ' (tháng gần nhất đã chốt)' : '') : 'chưa có tháng nào chốt giá vốn')}
      ${inp('tyLeHT', 'Tỷ lệ đơn hoàn thành', o.tyLeHT, ts.tuDong.tyLeHT === null ? '' : Math.round(ts.tuDong.tyLeHT * 1000) / 10, '%', 'doanh thu ÷ GMV đặt TikTok · phần GMV live không về được tiền')}
      ${inp('qcLive', 'QC GMV Max LIVE tháng (chưa VAT)', o.qcLive, ts.tuDong.qcLiveRong === null ? '' : Math.round(ts.tuDong.qcLiveRong), 'đ', ts.nguonQc === 'nhap-tay' ? 'đang dùng số gõ tay · sổ tự cộng VAT ' + fmtPct(ts.vat, 0) : ts.nguonQc ? 'từ ' + (ts.nguonQc === 'thang' ? 'tháng đã chốt' : 'file Live campaign data đã kéo') + ' · sổ tự cộng VAT ' + fmtPct(ts.vat, 0) : 'chưa có — lấy "Chi phí ròng" ở Seller Center → Quảng cáo → LIVE GMV Max, kỳ 1 → hôm nay')}
    </div></div>`;

  // --- đối chiếu ---
  let sanTxt;
  if (san.status === 'ok') sanTxt = `<span class="lv-ok">✓ Sàn: file đơn hàng ${san.nguon === 'keo-tha' ? 'vừa kéo vào' : 'tháng đã lưu'} (${esc(san.tenFile || '')}) — ${fmtInt(san.tong.soDon)} đơn LIVE của shop, GMV ${lvTr(san.tong.gmv)}${san.denNgay && san.denNgay < lvSoNgay(key) ? ', file tới ngày ' + san.denNgay : ''}</span>`;
  else if (san.status === 'loading') sanTxt = '<span class="lv-faint">Đang tải file đơn hàng TikTok của tháng từ Storage…</span>';
  else if (san.status === 'err') sanTxt = `<span class="lv-warn-t">Không đọc được file đơn hàng tháng: ${esc(san.err)}</span>`;
  else sanTxt = `<span class="lv-warn-t">Tháng này chưa có file "Tất cả đơn hàng" TikTok trên sổ (chưa chốt tháng)</span> — xuất file đơn hàng từ Seller Center (Đơn hàng → Xuất, kỳ bất kỳ trong tháng) rồi kéo vào ô dưới để đối chiếu ngay.`;
  let lfTxt;
  if (lf.status === 'ok') lfTxt = `<span class="lv-ok">✓ Thời lượng: file Danh sách LIVE (${esc(lf.tenFile || '')}${lf.nguon === 'da-luu' ? ', đã lưu' : ''}) — ${lf.tong.soPhien} buổi, ${lvGio(lf.tong.gio)}, GMV ${lvTr(lf.tong.gmv)}</span>`;
  else lfTxt = `<span class="lv-faint">Chưa có file "Danh sách LIVE" của shop cho tháng này → cột giờ sàn chỉ là <b>khung giờ có đơn</b> (cận dưới). Muốn chắc số giờ: Seller Center → Dữ liệu → LIVE → xuất danh sách buổi LIVE theo kỳ → kéo vào ô dưới.</span>`;
  const a = LV.ads[key] || { status: 'none' };
  let qcTxt;
  if (ts.nguonQc === 'nhap-tay') qcTxt = `<span class="lv-ok">✓ QC LIVE: ${fmtVND(ts.qcLiveRong)} chưa VAT (gõ tay ở Tham số) → ${fmtVND(T.qcLive)} gồm VAT</span>`;
  else if (a.status === 'ok') qcTxt = `<span class="lv-ok">✓ QC LIVE: ${fmtVND(a.chiPhiRong)} chưa VAT → ${fmtVND(T.qcLive)} gồm VAT (${esc(a.tenFile || '')}${a.ky ? ', kỳ ' + a.ky : ''}${a.nguon === 'da-luu' ? ', đã lưu' : ''})${a.doanhThu ? ' · GMV Max tự nhận ' + lvTr(a.doanhThu) + ' doanh thu' + (T.gmvTinhTT && a.doanhThu > T.gmvTinhTT ? ' — CAO HƠN cả GMV LIVE thật, đừng tin số ROI của TikTok' : '') : ''}</span>`;
  else qcTxt = `<span class="lv-warn-t">Chưa có tiền QC GMV Max LIVE tháng này</span> — Seller Center → Quảng cáo → GMV Max → bấm "LIVE GMV Max" → chọn kỳ 1 → hôm nay → Xuất, kéo file "Live campaign data…" vào ô dưới (hoặc gõ "Chi phí ròng" ở Tham số).`;
  const bangNgay = T.rows.length ? `<div class="lv-scroll"><table class="dtable lv-table"><thead><tr>
      <th>Ngày</th><th style="text-align:right">Khai: ca</th><th style="text-align:right">Khai: GMV</th><th style="text-align:right">Sàn: GMV LIVE shop</th><th>Sàn: khung giờ có đơn LIVE</th><th style="text-align:right">Sàn: giờ LIVE</th><th style="text-align:right">Lãi · ROI<br><span class="lv-faint">chưa QC / đã QC*</span></th><th>Ghi chú & cờ</th>
    </tr></thead><tbody>${T.rows.map(r => `<tr class="${r.co.some(c => c.loai === 'bad') ? 'lv-r-bad' : r.co.some(c => c.loai === 'warn') ? 'lv-r-warn' : ''}">
      <td><b>${r.d}</b> <span class="lv-faint">${esc(r.thu)}</span></td>
      <td class="num">${r.ca ? r.ca.toLocaleString('vi-VN') : '<span class="lv-faint">—</span>'}${r.k && r.k.ca30 ? ' <span class="lv-faint">(1h+30\')</span>' : ''}</td>
      <td class="num">${r.gmvKhaiTT || r.gmvKhaiSP ? lvVnd(r.gmvKhaiTT) + (r.gmvKhaiSP ? '<br><span class="lv-faint">+ Shopee ' + lvVnd(r.gmvKhaiSP) + '</span>' : '') : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${!r.sanBiet ? '<span class="lv-faint">chưa có file</span>' : r.s ? lvVnd(r.s.gmv) + '<br><span class="lv-faint">' + r.s.soDon + ' đơn</span>' : '<span class="lv-faint">0 đơn</span>'}</td>
      <td>${r.sanBiet ? lvPhienHtml(r.s) : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${r.l ? lvGio(r.l.gio) + '<br><span class="lv-faint">' + r.l.soPhien + ' buổi</span>' : '<span class="lv-faint">—</span>'}</td>
      <td class="num">${r.laiSau === null ? '—' : '<span class="' + (r.laiSau >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(r.laiSau) + '</span> <span class="lv-faint">' + lvLan(r.roi) + '</span>' + (T.qcLive ? '<br><span class="' + (r.laiSauQc >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(r.laiSauQc) + '</span> <span class="lv-faint">' + lvLan(r.roiQc) + ' · QC ' + lvVnd(r.qc) + '</span>' : '')}</td>
      <td class="lv-td-note">${r.k && r.k.ghiChu ? '<div class="lv-ghichu">“' + esc(r.k.ghiChu) + '”</div>' : ''}${lvCoHtml(r.co)}</td>
    </tr>`).join('')}</tbody>
    <tfoot><tr><td><b>Tổng</b></td><td class="num"><b>${T.tong.caKhai.toLocaleString('vi-VN')}</b> ca</td><td class="num"><b>${lvVnd(T.tong.gmvKhaiTT)}</b>${T.tong.gmvKhaiSP ? '<br><span class="lv-faint">+ Shopee ' + lvVnd(T.tong.gmvKhaiSP) + '</span>' : ''}</td>
      <td class="num">${T.san ? '<b>' + lvVnd(T.tong.gmvSan) + '</b><br><span class="lv-faint">' + T.tong.donSan + ' đơn · lệch ' + (T.tong.gmvKhaiTT && T.tong.gmvSan ? fmtPct((T.tong.gmvKhaiTT - T.tong.gmvSan) / T.tong.gmvSan, 1) : '—') + '</span>' : '—'}</td>
      <td>${T.san ? '<span class="lv-faint">đơn rải trong ' + lvGio(T.tong.gioCoDon) + '</span>' : ''}</td>
      <td class="num">${T.lf ? '<b>' + lvGio(T.tong.gioSan) + '</b><br><span class="lv-faint">khai ' + lvGio(T.tong.caKhai) + '</span>' : '—'}</td>
      <td class="num">${T.laiSau === null ? '—' : '<b class="' + (T.laiSau >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(T.laiSau) + '</b> <span class="lv-faint">' + lvLan(T.roi) + '</span>' + (T.qcLive ? '<br><b class="' + (T.laiSauQc >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(T.laiSauQc) + '</b> <span class="lv-faint">' + lvLan(T.roiQc) + ' · QC ' + lvVnd(T.qcLive) + '</span>' : '')}</td>
      <td>${T.tong.ngayLech ? '<b class="lv-warn-t">' + T.tong.ngayLech + ' ngày có cờ cần xem</b>' : (T.san ? '<span class="lv-ok">không có ngày nào lệch đáng kể</span>' : '')}</td></tr></tfoot>
    </table></div>${T.qcLive ? '<p class="lv-foot">* File QC LIVE chỉ có tổng cả kỳ, không có theo ngày → tiền QC từng ngày là PHÂN BỔ theo GMV LIVE TikTok của ngày đó.</p>' : ''}` : '<p class="lv-empty">Tháng này chưa có ngày nào có số.</p>';
  const doiChieu = `<div class="zone"><span class="z-num">1</span><span class="z-title">🔎 Đối chiếu từng ngày: bạn live khai vs sàn ghi</span><span class="z-note">GMV khai lệch sàn > 20% → ⚠️ · giờ sàn ít hơn ca khai → 🔴 (chỉ khi có file Danh sách LIVE)</span></div>
    <div class="card lv-card">
      <div class="lv-src">${sanTxt}</div>
      <div class="lv-src">${lfTxt}</div>
      <div class="lv-src">${qcTxt}</div>
      <div class="up-dropzone lv-drop" id="lv-drop"><div class="up-dz-icon">📂</div><div class="up-dz-text"><b>Kéo file vào đây</b> (hoặc bấm chọn), sổ tự nhận loại: <b>"Tất cả đơn hàng" TikTok</b> (GMV + khung giờ), <b>"Danh sách LIVE"</b> của shop (thời lượng thật), <b>"Live campaign data"</b> (tiền QC GMV Max LIVE).<br><span class="lv-faint" id="lv-drop-status">${esc(LV.dropMsg || 'Chưa kéo file nào.')}</span></div><input type="file" id="lv-file" accept=".xlsx,.xls,.csv" hidden></div>
      ${bangNgay}
    </div>`;

  // --- so sánh các tháng ---
  const bangThang = `<div class="zone"><span class="z-num">2</span><span class="z-title">📈 Các tháng</span><span class="z-note">GMV/giờ là chỉ số công bằng nhất để đánh giá bạn live qua thời gian · 2 cột ROI: chưa gồm QC / đã gồm QC LIVE</span></div>
    <div class="card lv-card"><div class="lv-scroll"><table class="dtable lv-table"><thead><tr><th>Tháng</th><th style="text-align:right">Ca khai</th><th style="text-align:right">GMV live</th><th style="text-align:right">GMV/giờ</th><th style="text-align:right">Tiền thuê</th><th style="text-align:right">Lãi gộp ước</th><th style="text-align:right">Lãi sau thuê</th><th style="text-align:right">ROI chưa QC</th><th style="text-align:right">QC LIVE (gồm VAT)</th><th style="text-align:right">Lãi sau thuê + QC</th><th style="text-align:right">ROI đã gồm QC</th></tr></thead><tbody>
      ${keys.map(k => { const X = (k === key) ? T : lvTinhThang(k); return `<tr class="${k === key ? 'lv-r-cur' : ''}"><td><b>${lvTenThang(k)}</b>${X.coSanThang ? '' : ' <span class="lv-faint">(GMV khai)</span>'}</td><td class="num">${X.tong.caKhai.toLocaleString('vi-VN')}</td><td class="num">${lvVnd(X.gmvTinh)}</td><td class="num">${X.gmvMoiGio === null ? '—' : lvVnd(X.gmvMoiGio)}</td><td class="num">${lvVnd(X.chiPhi)}</td><td class="num">${lvVnd(X.laiGop)}</td><td class="num">${X.laiSau === null ? '—' : '<span class="' + (X.laiSau >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(X.laiSau) + '</span>'}</td><td class="num"><b>${lvLan(X.roi)}</b></td><td class="num">${X.qcLive ? lvVnd(X.qcLive) + '<br><span class="lv-faint">' + fmtPct(X.qcTyLe, 1) + ' GMV</span>' : '<span class="lv-faint">chưa có</span>'}</td><td class="num">${X.qcLive && X.laiSauQc !== null ? '<span class="' + (X.laiSauQc >= 0 ? 'lv-ok' : 'lv-warn-t') + '">' + lvVnd(X.laiSauQc) + '</span>' : '<span class="lv-faint">—</span>'}</td><td class="num">${X.qcLive ? '<b>' + lvLan(X.roiQc) + '</b>' : '<span class="lv-faint">—</span>'}</td></tr>`; }).join('')}
    </tbody></table></div></div>`;

  const giaiThich = `<details class="card lv-card lv-details"><summary><b>Cách tính & điều cần nhớ khi đọc số</b></summary>
    <ul class="lv-ul">
      <li><b>Tiền thuê</b> = đơn giá ca × số ca <u>bạn live khai</u> (ca 30' = nửa ca) + hoa hồng × GMV <u>khai</u> — đúng cách sheet lương đang trả.</li>
      <li><b>Lãi gộp ước</b> = GMV live (ưu tiên số sàn ghi) × tỷ lệ đơn hoàn thành × biên lãi gộp TikTok của tháng (doanh thu − giá vốn − phí sàn). Chưa trừ quảng cáo, lương kho, vật tư.</li>
      <li><b>ROI chưa gồm QC</b> = (lãi gộp ước − tiền thuê) ÷ tiền thuê — hiệu quả riêng của tiền thuê bạn live. <b>Đây là cận trên</b>: gán toàn bộ GMV phiên live cho bạn ấy, trong khi một phần khách có thể vẫn mua dù không live.</li>
      <li><b>ROI đã gồm QC</b> = (lãi gộp ước − tiền thuê − QC GMV Max LIVE) ÷ (tiền thuê + QC LIVE) — hiệu quả cả kênh LIVE của shop. <b>QC LIVE</b> = "Chi phí ròng" trong file Live campaign data × (1 + VAT ${fmtPct(ts.vat, 0)}), cùng quy ước tiền quảng cáo của sổ. Lấy từ tháng đã chốt; tháng chưa chốt thì kéo file (Seller Center → Quảng cáo → GMV Max → LIVE GMV Max → kỳ 1 → hôm nay → Xuất) hoặc gõ ở Tham số. File chỉ có tổng kỳ nên theo ngày là phân bổ theo GMV.</li>
      <li><b>GMV hoà vốn/giờ</b> = đơn giá ca ÷ (tỷ lệ HT × biên gộp − hoa hồng [− QC ÷ GMV LIVE nếu gồm QC]): mỗi giờ live phải bán được ít nhất từng này GMV thì mới không lỗ.</li>
      <li><b>Xác minh giờ:</b> sàn không có cột "giờ live" trong file đơn hàng, chỉ suy được <b>khung giờ có đơn LIVE</b> (đơn đầu → đơn cuối, tách phiên khi cách nhau quá 60 phút) — là cận dưới, live không ai mua thì không thấy. Số giờ chắc chắn chỉ có trong file <b>Danh sách LIVE</b> (Seller Center → Dữ liệu → LIVE); kéo file đó vào là cột "Sàn: giờ LIVE" có số và cờ 🔴 mới bật.</li>
      <li><b>GMV sàn</b> = đơn đặt qua kênh LIVE của tài khoản <code>${TIKTOK_SHOP_HANDLES.join(', ')}</code>, đã thanh toán hoặc COD, bỏ đơn 0đ — cùng định nghĩa với khối "Kênh bán TikTok" ở Dashboard. Đơn LIVE của KOC không tính vào đây. Shopee chỉ có số khai (file đơn Shopee không ghi kênh).</li>
    </ul></details>`;

  root.innerHTML = head + kpi + thamSo + doiChieu + bangThang + giaiThich;
}

function wireLive(){
  lvLoadPrefs();
  const scr = document.getElementById('screen-live');
  if (!scr) return;
  scr.addEventListener('click', (e) => {
    const b = e.target.closest('[data-thang]');
    if (b){ LV.thang = b.dataset.thang; lvSavePrefs(); renderLive(); lvDamBaoSan(LV.thang); return; }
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
#screen-live .lv-sub{font-size:12px;color:var(--ink-soft);margin-top:2px;max-width:640px;line-height:1.45}
#screen-live .lv-seg{display:inline-flex;background:var(--surface-soft);border:1px solid var(--line);border-radius:10px;padding:3px;gap:2px;flex-wrap:wrap}
#screen-live .lv-seg button{font:inherit;font-size:12.5px;font-weight:600;border:0;background:transparent;color:var(--ink-soft);padding:6px 12px;border-radius:7px;cursor:pointer}
#screen-live .lv-seg button[aria-selected="true"]{background:var(--accent);color:#fff}
#screen-live .lv-kpi{margin-bottom:14px}
#screen-live .lv-kpi .k-value{font-size:30px}
#screen-live .lv-card{margin-bottom:14px}
#screen-live .lv-ct{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13.5px}
#screen-live .lv-note{font-size:11.5px;color:var(--ink-faint);flex:1}
#screen-live .lv-btn-sm{padding:5px 10px;font-size:12px}
#screen-live .lv-ts-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
#screen-live .lv-ts{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--ink-soft)}
#screen-live .lv-ts>span:first-child{font-weight:600}
#screen-live .lv-ts-in{display:flex;align-items:center;gap:6px;color:var(--ink)}
#screen-live .lv-ts input{font:inherit;width:120px;padding:6px 8px;border:1px solid var(--line-strong);border-radius:7px;background:var(--surface);color:var(--ink)}
#screen-live .lv-ts small{font-size:11px;color:var(--ink-faint);line-height:1.35}
#screen-live .lv-src{font-size:12.5px;line-height:1.5}
#screen-live .lv-ok{color:var(--good)}
#screen-live .lv-warn-t{color:var(--warn)}
#screen-live .lv-faint{color:var(--ink-faint);font-weight:400}
#screen-live .lv-drop{margin:4px 0 6px;padding:12px 14px}
#screen-live .lv-drop .up-dz-text{font-size:12.5px;line-height:1.5}
#screen-live .lv-scroll{overflow-x:auto;max-width:100%}
#screen-live .lv-table{min-width:980px}
#screen-live .lv-table td{vertical-align:top;font-size:12.5px}
#screen-live .lv-table tfoot td{border-top:2px solid var(--line-strong);background:var(--surface-soft)}
#screen-live .lv-table tr.lv-r-bad td{background:var(--warn-soft)}
#screen-live .lv-table tr.lv-r-warn td{background:var(--proc-soft)}
#screen-live .lv-table tr.lv-r-cur td{background:var(--accent-soft)}
#screen-live .lv-td-note{max-width:320px;font-weight:400}
#screen-live .lv-ghichu{color:var(--ink-soft);font-style:italic;margin-bottom:2px}
#screen-live .lv-co{font-size:11.5px;line-height:1.4;margin-top:2px}
#screen-live .lv-co-bad{color:var(--warn);font-weight:600}
#screen-live .lv-co-warn{color:var(--proc);font-weight:600}
#screen-live .lv-co-info{color:var(--ink-soft)}
#screen-live .lv-phien{white-space:nowrap}
#screen-live .lv-phien i{color:var(--ink-faint);font-style:normal;font-size:11px}
#screen-live .lv-details summary{cursor:pointer;font-size:13.5px}
#screen-live .lv-ul{margin:8px 0 0;padding-left:18px;font-size:12.5px;line-height:1.55;color:var(--ink-soft)}
#screen-live .lv-ul li{margin-bottom:5px}
#screen-live .lv-empty{font-size:12.5px;color:var(--ink-faint);margin:8px 0}
#screen-live .lv-foot{font-size:11.5px;color:var(--ink-faint);margin:6px 0 0}
@media (max-width:620px){
  #screen-live .lv-kpi{grid-template-columns:1fr 1fr}
  #screen-live .lv-kpi .k-value{font-size:24px}
}
`;
