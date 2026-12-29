/* ============================================================
   Tab "Xu hướng" (chốt 29/12/2026, theo yêu cầu chủ shop): xem 1 số chỉ số
   thay đổi ra sao QUA TỪNG THÁNG, thay vì chỉ xem 1 tháng / nhiều tháng gộp
   như Dashboard.

   Chủ shop chốt:
   - Lưới biểu đồ: mỗi chỉ số 1 biểu đồ nhỏ (máy tính nhiều cột, điện thoại 1 cột).
   - Mặc định 3 tháng gần nhất; đổi được 6 / 12 / tất cả / tự tick từng tháng.
   - 3 đường trên cùng biểu đồ: Shopee, TikTok, cả 2 sàn.
   - 11 chỉ số: doanh thu, AOV, % lãi ròng, % tổng phí sàn, % quảng cáo,
     % trả hàng thật (THEO SỐ ĐƠN), % bom hàng, khách truy cập, tỷ lệ chuyển
     đổi, % GMV KOC, % GMV shop tự bán.
   - Khách truy cập / chuyển đổi / KOC-shop tự bán: bản đầu CHỈ TikTok (app
     chưa lưu số này của Shopee).

   Nguồn số: bảng monthly_reports (mỗi tháng đã "Lưu vào lịch sử" = 1 dòng),
   chỉ đọc lại — không tính lại từ file. Công thức từng chỉ số bám đúng cách
   Dashboard đang tính (app.js) để 2 nơi không lệch nhau.
   Tháng thiếu dữ liệu cho 1 chỉ số → để TRỐNG điểm đó (không vẽ số 0, kẻo
   nhìn như bị tụt).
   ============================================================ */

const XH_KEY = 'svh_xuhuong_v1';
const XH_SERIES = {
  sp:   { ten: 'Shopee',    mau: 'var(--shopee)' },
  tt:   { ten: 'TikTok',    mau: 'var(--tiktok)' },
  tong: { ten: 'Cả 2 sàn',  mau: 'var(--accent)' },
};
// kieu: tien (triệu đồng) | dong (đồng, cỡ trăm nghìn) | pct | so
// huong: 1 = càng cao càng tốt, -1 = càng thấp càng tốt, 0 = không tô màu tốt/xấu
const XH_ALL = ['sp', 'tt', 'tong'];
const XH_METRICS = [
  { key: 'doanhThu',  ten: 'Doanh thu',          note: 'doanh thu hàng của đơn hoàn thành', kieu: 'tien', huong: 1, series: XH_ALL },
  { key: 'aov',       ten: 'AOV',                note: 'doanh thu ÷ số đơn hoàn thành', kieu: 'dong', huong: 1, series: XH_ALL },
  { key: 'laiRong',   ten: '% lãi ròng',         note: 'lãi ròng ÷ doanh thu · chi phí vận hành là chung nên chỉ có số cả 2 sàn', kieu: 'pct', huong: 1, series: ['tong'] },
  { key: 'phiSan',    ten: '% tổng phí sàn',     note: 'phí sàn ÷ doanh thu', kieu: 'pct', huong: -1, series: XH_ALL },
  { key: 'quangCao',  ten: '% quảng cáo',        note: 'chi phí quảng cáo ÷ doanh thu', kieu: 'pct', huong: -1, series: XH_ALL },
  { key: 'traHang',   ten: '% trả hàng thật',    note: 'đơn có trả hàng ÷ đơn hoàn thành', kieu: 'pct', huong: -1, series: XH_ALL },
  { key: 'bomHang',   ten: '% bom hàng',         note: 'đơn bom ÷ đơn hoàn thành', kieu: 'pct', huong: -1, series: XH_ALL },
  { key: 'truyCap',   ten: 'Khách truy cập',     note: 'chỉ TikTok · file Shop Performance', kieu: 'so', huong: 1, series: ['tt'] },
  { key: 'chuyenDoi', ten: 'Tỷ lệ chuyển đổi',   note: 'chỉ TikTok · khách mua ÷ khách truy cập', kieu: 'pct', soLe: 2, huong: 1, series: ['tt'] },
  { key: 'gmvKoc',    ten: '% GMV từ KOC',       note: 'chỉ TikTok · GMV đơn đặt qua KOC ÷ tổng GMV', kieu: 'pct', huong: 0, series: ['tt'] },
  { key: 'gmvShop',   ten: '% GMV shop tự bán',  note: 'chỉ TikTok · LIVE + video + thẻ sản phẩm của shop ÷ tổng GMV', kieu: 'pct', huong: 0, series: ['tt'] },
];

const XH = {
  rows: null,        // [{key:'2026-10', short:'T10/26', label, vals:{metric:{sp,tt,tong}}, chuaChotLai}] cũ → mới
  loading: false, err: null,
  range: '3',        // '3' | '6' | '12' | 'all' | 'chon'
  months: [],        // các key tháng đang tick khi range = 'chon'
  metrics: XH_METRICS.map(m => m.key),
  bang: {},          // metric key → đang mở bảng
};
const XH_VIEW = {};  // metric key → { m, months } của lần vẽ gần nhất (cho tooltip)

function xhLoadPrefs(){
  try {
    const p = JSON.parse(localStorage.getItem(XH_KEY) || 'null');
    if (!p) return;
    if (['3', '6', '12', 'all', 'chon'].includes(p.range)) XH.range = p.range;
    if (Array.isArray(p.months)) XH.months = p.months.filter(x => typeof x === 'string');
    if (Array.isArray(p.metrics)){
      const ok = p.metrics.filter(k => XH_METRICS.some(m => m.key === k));
      if (ok.length) XH.metrics = ok;
    }
  } catch (e){ /* máy chặn localStorage — dùng mặc định */ }
}
function xhSavePrefs(){
  try { localStorage.setItem(XH_KEY, JSON.stringify({ range: XH.range, months: XH.months, metrics: XH.metrics })); } catch (e){}
}

// ---------- lấy số từng tháng ----------
function xhNum(v){ return (v === null || v === undefined || v === '' || isNaN(Number(v))) ? null : Number(v); }
function xhDiv(a, b){ return (a === null || a === undefined || !b || b <= 0) ? null : a / b; }

function xhMonthKey(row){
  const m = /(\d{1,2})\s*\/\s*(\d{4})/.exec(String(row.label || ''));
  if (m) return m[2] + '-' + String(m[1]).padStart(2, '0');
  if (row.period_start){
    // period_start các tháng lưu cũ có thể lệch sớm 1 ngày (xem ghi chú isoDate ở
    // init.js) → cộng 3 ngày rồi mới lấy tháng.
    const d = new Date(new Date(row.period_start).getTime() + 3 * 86400000);
    if (!isNaN(d)) return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
  }
  return null;
}

function xhTinh(row){
  const sp = row.sp || {}, tt = row.tt || {}, pnl = row.pnl || null, cp = row.cp || {}, kt = row.kt || null;
  const dtSp = xhNum(sp.doanhThu), dtTt = xhNum(tt.doanhThu);
  const dtTong = (dtSp === null && dtTt === null) ? null : (dtSp || 0) + (dtTt || 0);
  const htSp = xhNum(sp.hoanThanh), htTt = xhNum(tt.hoanThanh);
  const htTong = (htSp === null && htTt === null) ? null : (htSp || 0) + (htTt || 0);
  const cong = (a, b) => (a === null && b === null) ? null : (a || 0) + (b || 0);
  const v = {};

  v.doanhThu = { sp: dtSp, tt: dtTt, tong: dtTong };
  v.aov = { sp: xhDiv(dtSp, htSp), tt: xhDiv(dtTt, htTt), tong: xhDiv(dtTong, htTong) };

  // Lãi ròng = lãi sau phí sàn & quảng cáo − chi phí vận hành nhập tay (giống
  // buildPnlHtml). Chưa nhập chi phí vận hành hoặc chưa có giá vốn → trống.
  let laiRong = null;
  if (pnl && xhNum(pnl.laiSauPhiSan) !== null){
    const fields = (typeof PNL_COST_FIELDS !== 'undefined') ? PNL_COST_FIELDS.map(f => f.key) : ['luongKho', 'luongLive', 'vatTu', 'adsKhac', 'khac'];
    const coChiPhi = fields.some(k => cp[k] !== undefined && cp[k] !== null);
    if (coChiPhi) laiRong = pnl.laiSauPhiSan - fields.reduce((s, k) => s + (Number(cp[k]) || 0), 0);
  }
  v.laiRong = { tong: xhDiv(laiRong, pnl ? xhNum(pnl.doanhThu) : null) };

  const phiSp = xhNum(sp.phiSan), phiTt = xhNum(tt.phiSan);
  v.phiSan = { sp: xhDiv(phiSp, dtSp), tt: xhDiv(phiTt, dtTt), tong: xhDiv(cong(phiSp, phiTt), dtTong) };

  // Quảng cáo: Shopee lấy từ file "Dịch vụ Hiển thị", tháng không có file thì lấy
  // số nhập tay (chiPhiVanHanh.adsKhac). TikTok lấy GMV Max, tháng lưu cũ chưa có
  // "ads" thì lấy dòng cấn ví.
  const qcSp = (sp.ads && xhNum(sp.ads.chiPhi) !== null) ? xhNum(sp.ads.chiPhi) : xhNum(cp.adsKhac);
  const qcTt = (tt.ads && xhNum(tt.ads.chiPhi) !== null) ? xhNum(tt.ads.chiPhi) : xhNum(tt.quangCaoGmvMax);
  v.quangCao = { sp: xhDiv(qcSp, dtSp), tt: xhDiv(qcTt, dtTt), tong: xhDiv(cong(qcSp, qcTt), dtTong) };

  const traSp = xhNum(sp.tra), traTt = xhNum(tt.tra);
  v.traHang = { sp: xhDiv(traSp, htSp), tt: xhDiv(traTt, htTt), tong: xhDiv(cong(traSp, traTt), htTong) };
  const bomSp = xhNum(sp.bomHang), bomTt = xhNum(tt.bomHang);
  v.bomHang = { sp: xhDiv(bomSp, htSp), tt: xhDiv(bomTt, htTt), tong: xhDiv(cong(bomSp, bomTt), htTong) };

  const db = kt && kt.dashboard, dn = kt && kt.donHang;
  v.truyCap = { tt: db ? (xhNum(db.khachTruyCap) || null) : null };
  v.chuyenDoi = { tt: db ? xhNum(db.tyLeChuyenDoi) : null };
  // KOC / shop tự bán: ưu tiên theo nơi đặt đơn (file đơn hàng), giống tile ở
  // Dashboard; tháng file đơn cũ chưa có cột kênh thì lấy số dashboard TikTok.
  let koc = null, shop = null, tongGmv = null;
  if (dn && dn.seg){
    const g = (k) => (dn.seg[k] && Number(dn.seg[k].gmv)) || 0;
    koc = g('kocVideo') + g('kocLive');
    shop = g('shopLive') + g('shopVideo') + g('theSanPham');
    tongGmv = koc + shop + g('khongRo');
  } else if (db && db.kenh){
    const k = db.kenh;
    koc = (k.kocVideo || 0) + (k.kocLive || 0);
    shop = (k.shopLive || 0) + (k.shopVideo || 0) + (k.theSanPham || 0);
    tongGmv = xhNum(db.gmv);
  }
  v.gmvKoc = { tt: xhDiv(koc, tongGmv) };
  v.gmvShop = { tt: xhDiv(shop, tongGmv) };
  return v;
}

async function refreshXuHuong(){
  if (XH.loading) return;
  XH.loading = true; XH.err = null;
  renderXuHuong();
  try {
    const raw = await sbFetch('monthly_reports?select=id,label,period_start,sp:data->shopee,tt:data->tiktok,pnl:data->pnl,cp:data->chiPhiVanHanh,kt:data->kenhTikTok,dcl:data->daChotLai') || [];
    const byKey = {};
    for (const r of raw){
      const key = xhMonthKey(r);
      if (!key || (!r.sp && !r.tt)) continue;
      byKey[key] = {
        key, label: 'Tháng ' + parseInt(key.slice(5), 10) + '/' + key.slice(0, 4),
        short: 'T' + parseInt(key.slice(5), 10) + '/' + key.slice(2, 4),
        vals: xhTinh(r), chuaChotLai: !r.dcl,
      };
    }
    XH.rows = Object.values(byKey).sort((a, b) => a.key.localeCompare(b.key));
  } catch (err){
    console.error(err);
    XH.err = err.message || String(err);
  }
  XH.loading = false;
  renderXuHuong();
}

function xhSelectedMonths(){
  const rows = XH.rows || [];
  if (XH.range === 'all') return rows;
  if (XH.range === 'chon'){
    const pick = rows.filter(r => XH.months.includes(r.key));
    return pick.length ? pick : rows.slice(-3);
  }
  return rows.slice(-Number(XH.range));
}

// ---------- định dạng ----------
function xhFmt(m, v, truc){
  if (v === null || v === undefined) return '—';
  if (m.kieu === 'pct'){
    const le = m.soLe || 1;
    return (v * 100).toLocaleString('vi-VN', { minimumFractionDigits: truc ? 0 : le, maximumFractionDigits: le }) + '%';
  }
  if (m.kieu === 'tien') return (v / 1e6).toLocaleString('vi-VN', { minimumFractionDigits: truc ? 0 : 1, maximumFractionDigits: 1 }) + 'tr';
  if (m.kieu === 'dong') return truc ? Math.round(v / 1000).toLocaleString('vi-VN') + 'k' : Math.round(v).toLocaleString('vi-VN') + ' đ';
  if (truc && Math.abs(v) >= 10000) return (v / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'k';
  return Math.round(v).toLocaleString('vi-VN');
}
// So tháng cuối với tháng liền trước trong các tháng đang xem.
function xhDelta(m, cur, prev){
  if (cur === null || cur === undefined || prev === null || prev === undefined) return '';
  let d, txt;
  if (m.kieu === 'pct'){
    d = (cur - prev) * 100;
    txt = Math.abs(d).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: m.soLe || 1 }) + ' điểm';
  } else {
    if (!prev) return '';
    d = (cur - prev) / Math.abs(prev) * 100;
    txt = Math.abs(d).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
  }
  if (Math.abs(d) < 0.05) return `<span class="xh-d">= không đổi</span>`;
  const tot = m.huong === 0 ? '' : ((d > 0) === (m.huong > 0) ? ' good' : ' bad');
  return `<span class="xh-d${tot}">${d > 0 ? '▲' : '▼'} ${txt}</span>`;
}

// ---------- biểu đồ ----------
const XHC = { w: 360, h: 180, pl: 52, pr: 16, pt: 12, pb: 26 };

function xhScale(m, months){
  const all = [];
  for (const r of months) for (const s of m.series){ const v = r.vals[m.key][s]; if (v !== null && v !== undefined) all.push(v); }
  let lo = Math.min(...all), hi = Math.max(...all);
  if (lo >= 0 && lo < hi * 0.35) lo = 0;              // gần 0 thì neo về 0 cho dễ so
  if (hi === lo){ hi = lo + Math.abs(lo || 1) * 0.1; lo = lo - Math.abs(lo || 1) * 0.1; if (lo < 0 && all[0] >= 0) lo = 0; }
  else { const pad = (hi - lo) * 0.08; hi += pad; if (lo !== 0) lo -= pad; }
  const plotW = XHC.w - XHC.pl - XHC.pr, plotH = XHC.h - XHC.pt - XHC.pb, n = months.length;
  const x = (i) => n > 1 ? XHC.pl + (i / (n - 1)) * plotW : XHC.pl + plotW / 2;
  const y = (v) => XHC.pt + plotH - ((v - lo) / (hi - lo)) * plotH;
  return { lo, hi, plotW, plotH, x, y, n };
}

function xhChartSvg(m, months){
  const sc = xhScale(m, months);
  const ticks = [0, 1 / 3, 2 / 3, 1].map(f => ({ v: sc.lo + (sc.hi - sc.lo) * f, yy: XHC.pt + sc.plotH - f * sc.plotH }));
  let out = ticks.map(t => `<line x1="${XHC.pl}" y1="${t.yy.toFixed(1)}" x2="${XHC.w - XHC.pr}" y2="${t.yy.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`
    + `<text x="${XHC.pl - 6}" y="${(t.yy + 3).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--ink-faint)">${esc(xhFmt(m, t.v, true))}</text>`).join('');
  if (sc.lo < 0 && sc.hi > 0) out += `<line x1="${XHC.pl}" y1="${sc.y(0).toFixed(1)}" x2="${XHC.w - XHC.pr}" y2="${sc.y(0).toFixed(1)}" stroke="var(--ink-faint)" stroke-width="1" stroke-dasharray="3 3"/>`;
  const step = Math.max(1, Math.ceil(sc.n / 7));
  out += months.map((r, i) => ((sc.n - 1 - i) % step === 0)
    ? `<text x="${sc.x(i).toFixed(1)}" y="${XHC.h - 7}" text-anchor="middle" font-size="11" fill="var(--ink-faint)">${esc(r.short)}</text>` : '').join('');
  // Vẽ "cả 2 sàn" sau cùng để nằm trên.
  const order = m.series.slice().sort((a, b) => (a === 'tong') - (b === 'tong'));
  for (const s of order){
    const mau = XH_SERIES[s].mau, w = s === 'tong' ? 2.6 : 1.8;
    let seg = [];
    const flush = () => { if (seg.length > 1) out += `<polyline points="${seg.join(' ')}" fill="none" stroke="${mau}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`; seg = []; };
    months.forEach((r, i) => {
      const v = r.vals[m.key][s];
      if (v === null || v === undefined){ flush(); return; } // tháng thiếu số → đứt đường, không nối qua
      seg.push(sc.x(i).toFixed(1) + ',' + sc.y(v).toFixed(1));
    });
    flush();
    months.forEach((r, i) => {
      const v = r.vals[m.key][s];
      if (v === null || v === undefined) return;
      const tam = m.key === 'traHang' && r.tamTinh; // tháng chưa chốt lại: chấm rỗng
      out += `<circle cx="${sc.x(i).toFixed(1)}" cy="${sc.y(v).toFixed(1)}" r="${s === 'tong' ? 3.6 : 3}" fill="${tam ? 'var(--surface)' : mau}" stroke="${tam ? mau : 'var(--surface)'}" stroke-width="1.6"/>`;
    });
  }
  out += `<line class="xh-cross" x1="0" y1="${XHC.pt}" x2="0" y2="${XHC.pt + sc.plotH}" stroke="var(--ink-faint)" stroke-width="1" style="display:none;"/>`;
  return `<svg viewBox="0 0 ${XHC.w} ${XHC.h}" style="width:100%;height:auto;display:block;overflow:visible;">${out}</svg>`;
}

function xhCardHtml(m, months){
  const coSo = months.some(r => m.series.some(s => r.vals[m.key][s] !== null && r.vals[m.key][s] !== undefined));
  const head = `<div class="xh-ct"><span class="xh-ten">${esc(m.ten)}</span><span class="xh-note">${esc(m.note)}</span></div>`;
  if (!coSo){
    return `<div class="chart-card xh-card">${head}<p class="xh-empty">Các tháng đang chọn chưa có số cho chỉ số này${m.key === 'laiRong' ? ' — cần nhập chi phí vận hành ở mục Lãi lỗ của từng tháng' : (m.series.length === 1 && m.series[0] === 'tt') ? ' — cần file Shop Performance / file đơn hàng TikTok có cột kênh' : ''}.</p></div>`;
  }
  XH_VIEW[m.key] = { m, months };
  const last = months[months.length - 1], prev = months.length > 1 ? months[months.length - 2] : null;
  const chinh = m.series.includes('tong') ? 'tong' : m.series[0];
  const vChinh = last.vals[m.key][chinh];
  const thieu = months.filter(r => m.series.every(s => r.vals[m.key][s] === null || r.vals[m.key][s] === undefined)).map(r => r.short);
  const legend = m.series.map(s => {
    const v = last.vals[m.key][s];
    return `<div class="xh-lg"><i style="background:${XH_SERIES[s].mau}"></i><span class="xh-lg-ten">${XH_SERIES[s].ten}</span><b>${xhFmt(m, v)}</b>${prev ? xhDelta(m, v, prev.vals[m.key][s]) : ''}</div>`;
  }).join('');
  const notes = [];
  if (thieu.length) notes.push(`Chưa có số: ${thieu.join(', ')} — để trống, không tính là 0.`);
  if (m.key === 'traHang' && months.some(r => r.tamTinh)) notes.push(`${months.filter(r => r.tamTinh).map(r => r.short).join(', ')} là số tạm tính (chấm rỗng): chưa chốt lại nên % trả hàng còn có thể tăng.`);
  const bang = XH.bang[m.key];
  const table = bang ? `<div class="xh-table"><table class="dtable"><thead><tr><th>Tháng</th>${m.series.map(s => `<th style="text-align:right">${XH_SERIES[s].ten}</th>`).join('')}</tr></thead><tbody>
      ${months.slice().reverse().map(r => `<tr><td>${esc(r.short)}</td>${m.series.map(s => `<td class="num">${xhFmt(m, r.vals[m.key][s])}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>` : '';
  return `<div class="chart-card xh-card">
    ${head}
    <div class="xh-big"><b>${xhFmt(m, vChinh)}</b><span>${esc(last.short)}${m.series.length > 1 ? ' · ' + XH_SERIES[chinh].ten.toLowerCase() : ''}</span></div>
    <div class="xh-plot" data-xh-plot="${m.key}">${xhChartSvg(m, months)}<div class="drc-tooltip xh-tip" style="display:none;"></div></div>
    <div class="xh-lgs">${legend}</div>
    ${prev ? `<div class="xh-sub">▲▼ so với ${esc(prev.short)}</div>` : ''}
    ${notes.map(n => `<p class="xh-warn">${esc(n)}</p>`).join('')}
    <div style="margin-top:6px;"><span class="up-manual-link" data-xh-bang="${m.key}">${bang ? 'Ẩn bảng' : 'Xem dạng bảng'}</span></div>
    ${table}
  </div>`;
}

// ---------- màn hình ----------
function buildXuHuongScreenHTML(){
  xhLoadPrefs();
  return `<style>${XH_CSS}</style><div id="xh-root"><p class="xh-empty">Đang tải…</p></div>`;
}

function renderXuHuong(){
  const root = document.getElementById('xh-root');
  if (!root) return;
  for (const k of Object.keys(XH_VIEW)) delete XH_VIEW[k];
  const rows = XH.rows || [];
  const head = `<div class="xh-top">
    <div><h2 class="xh-h1">Xu hướng theo tháng</h2><div class="xh-sub">Mỗi chỉ số một biểu đồ, lấy từ các tháng đã lưu vào lịch sử${rows.length ? ` (${rows.length} tháng)` : ''}.</div></div>
    <button class="btn-secondary" data-xh-reload="1"${XH.loading ? ' disabled' : ''}>${XH.loading ? 'Đang tải…' : '🔄 Tải lại'}</button>
  </div>`;
  if (XH.err && !rows.length){ root.innerHTML = head + `<p class="xh-warn">Không tải được lịch sử: ${esc(XH.err)}</p>`; return; }
  if (!rows.length){ root.innerHTML = head + `<p class="xh-empty">${XH.loading ? 'Đang tải số liệu các tháng…' : 'Chưa có tháng nào được lưu vào lịch sử — tải file và bấm "Lưu vào lịch sử" ở tab Tải file & lịch sử trước.'}</p>`; return; }

  // Tháng mới nhất TRONG LỊCH SỬ mà chưa chốt lại → % trả hàng là số tạm tính.
  const newest = rows[rows.length - 1];
  const months = xhSelectedMonths().map(r => Object.assign({}, r, { tamTinh: r.key === newest.key && r.chuaChotLai }));
  const picked = new Set(months.map(r => r.key));
  const rangeBtn = (v, ten) => `<button data-xh-range="${v}" aria-selected="${XH.range === v}">${ten}</button>`;
  const controls = `<div class="card xh-ctrl">
    <div class="xh-row"><span class="xh-lbl">Khoảng tháng</span>
      <div class="xh-seg">${rangeBtn('3', '3 tháng')}${rangeBtn('6', '6 tháng')}${rangeBtn('12', '12 tháng')}${rangeBtn('all', 'Tất cả')}${rangeBtn('chon', 'Tự chọn')}</div>
      <span class="xh-sub">Đang xem: ${months.length > 1 ? esc(months[0].short) + ' → ' + esc(months[months.length - 1].short) : esc(months[0].short)}${XH.range === 'chon' ? ` (${months.length} tháng)` : ''}</span>
    </div>
    ${XH.range === 'chon' ? `<div class="xh-row"><span class="xh-lbl">Tick tháng</span><div class="xh-chips">${rows.slice().reverse().map(r => `<button class="xh-chip" data-xh-month="${r.key}" aria-pressed="${picked.has(r.key)}">${esc(r.short)}</button>`).join('')}</div></div>` : ''}
    <div class="xh-row"><span class="xh-lbl">Chỉ số</span><div class="xh-chips">${XH_METRICS.map(m => `<button class="xh-chip" data-xh-metric="${m.key}" aria-pressed="${XH.metrics.includes(m.key)}">${esc(m.ten)}</button>`).join('')}</div></div>
  </div>`;
  const shown = XH_METRICS.filter(m => XH.metrics.includes(m.key));
  const grid = shown.length
    ? `<div class="xh-grid">${shown.map(m => xhCardHtml(m, months)).join('')}</div>`
    : `<p class="xh-empty">Chưa chọn chỉ số nào — bấm vào tên chỉ số ở trên để bật.</p>`;
  root.innerHTML = head
    + (XH.err ? `<p class="xh-warn">Không tải lại được (${esc(XH.err)}) — đang hiện số của lần tải trước.</p>` : '')
    + controls
    + (months.length < 2 ? `<p class="xh-warn">Mới có 1 tháng đang chọn — cần ít nhất 2 tháng để thấy xu hướng.</p>` : '')
    + grid;
}

function xhTipShow(plot, clientX){
  const view = XH_VIEW[plot.dataset.xhPlot];
  if (!view) return;
  const { m, months } = view;
  const svg = plot.querySelector('svg'), tip = plot.querySelector('.xh-tip'), cross = plot.querySelector('.xh-cross');
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const sc = xhScale(m, months);
  const px = (clientX - rect.left) / rect.width * XHC.w;
  const idx = sc.n > 1 ? Math.max(0, Math.min(sc.n - 1, Math.round((px - XHC.pl) / sc.plotW * (sc.n - 1)))) : 0;
  const r = months[idx];
  cross.setAttribute('x1', sc.x(idx).toFixed(1)); cross.setAttribute('x2', sc.x(idx).toFixed(1));
  cross.style.display = '';
  tip.innerHTML = `<div style="font-weight:700;margin-bottom:3px;">${esc(r.label)}</div>`
    + m.series.map(s => `<div><i style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px;background:${XH_SERIES[s].mau}"></i>${XH_SERIES[s].ten}: <b>${xhFmt(m, r.vals[m.key][s])}</b></div>`).join('');
  tip.style.display = 'block';
  const xPx = sc.x(idx) / XHC.w * rect.width;
  const tw = tip.offsetWidth;
  tip.style.left = Math.max(0, Math.min(rect.width - tw, xPx > rect.width / 2 ? xPx - tw - 10 : xPx + 10)) + 'px';
}
function xhTipHide(plot){
  const tip = plot.querySelector('.xh-tip'), cross = plot.querySelector('.xh-cross');
  if (tip) tip.style.display = 'none';
  if (cross) cross.style.display = 'none';
}

function wireXuHuong(){
  const scr = document.getElementById('screen-xuhuong');
  if (!scr) return;
  scr.addEventListener('click', (e) => {
    const t = e.target.closest('[data-xh-range],[data-xh-month],[data-xh-metric],[data-xh-bang],[data-xh-reload]');
    if (!t) return;
    if (t.dataset.xhReload){ refreshXuHuong(); return; }
    if (t.dataset.xhRange){
      // Chuyển sang "Tự chọn": khởi đầu bằng đúng các tháng đang xem.
      if (t.dataset.xhRange === 'chon' && XH.range !== 'chon') XH.months = xhSelectedMonths().map(r => r.key);
      XH.range = t.dataset.xhRange;
    } else if (t.dataset.xhMonth){
      const k = t.dataset.xhMonth;
      const cur = xhSelectedMonths().map(r => r.key);
      XH.months = cur.includes(k) ? cur.filter(x => x !== k) : cur.concat(k);
      if (!XH.months.length) XH.months = [k]; // luôn giữ ít nhất 1 tháng
    } else if (t.dataset.xhMetric){
      const k = t.dataset.xhMetric;
      XH.metrics = XH.metrics.includes(k) ? XH.metrics.filter(x => x !== k) : XH.metrics.concat(k);
    } else if (t.dataset.xhBang){
      XH.bang[t.dataset.xhBang] = !XH.bang[t.dataset.xhBang];
    }
    xhSavePrefs();
    renderXuHuong();
  });
  // Rê chuột (máy tính) hoặc chạm (điện thoại) vào biểu đồ để xem số từng tháng.
  const onMove = (e) => {
    const plot = e.target.closest ? e.target.closest('.xh-plot') : null;
    scr.querySelectorAll('.xh-plot').forEach(p => { if (p !== plot) xhTipHide(p); });
    if (plot) xhTipShow(plot, e.clientX);
  };
  scr.addEventListener('pointermove', onMove);
  scr.addEventListener('pointerdown', onMove);
  scr.addEventListener('pointerleave', () => scr.querySelectorAll('.xh-plot').forEach(xhTipHide));
}

const XH_CSS = `
#screen-xuhuong .xh-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
#screen-xuhuong .xh-h1{font-size:18px;font-weight:700;margin:0;color:var(--ink)}
#screen-xuhuong .xh-sub{font-size:12px;color:var(--ink-soft);margin-top:2px}
#screen-xuhuong .xh-ctrl{margin-bottom:14px;display:flex;flex-direction:column;gap:10px}
#screen-xuhuong .xh-row{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap}
#screen-xuhuong .xh-lbl{font-size:11px;font-weight:600;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.04em;min-width:92px}
#screen-xuhuong .xh-seg{display:inline-flex;background:var(--surface-soft);border:1px solid var(--line);border-radius:10px;padding:3px;gap:2px;flex-wrap:wrap}
#screen-xuhuong .xh-seg button{font:inherit;font-size:12.5px;font-weight:600;border:0;background:transparent;color:var(--ink-soft);padding:6px 12px;border-radius:7px;cursor:pointer}
#screen-xuhuong .xh-seg button[aria-selected="true"]{background:var(--accent);color:#fff}
#screen-xuhuong .xh-chips{display:flex;flex-wrap:wrap;gap:6px;flex:1;min-width:0}
#screen-xuhuong .xh-chip{font:inherit;font-size:12px;font-weight:600;padding:5px 11px;border-radius:999px;border:1px solid var(--line-strong);background:transparent;color:var(--ink-faint);cursor:pointer}
#screen-xuhuong .xh-chip[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
#screen-xuhuong .xh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px}
#screen-xuhuong .xh-card{padding:14px 16px;min-width:0}
#screen-xuhuong .xh-ct{display:flex;flex-direction:column;gap:1px;margin-bottom:6px}
#screen-xuhuong .xh-ten{font-size:14px;font-weight:700;color:var(--ink)}
#screen-xuhuong .xh-note{font-size:11px;color:var(--ink-faint);line-height:1.4}
#screen-xuhuong .xh-big{display:flex;align-items:baseline;gap:8px;margin-bottom:4px}
#screen-xuhuong .xh-big b{font-size:22px;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums}
#screen-xuhuong .xh-big span{font-size:11.5px;color:var(--ink-soft)}
#screen-xuhuong .xh-plot{position:relative;touch-action:pan-y;cursor:crosshair}
#screen-xuhuong .xh-lgs{display:flex;flex-direction:column;gap:3px;margin-top:6px}
#screen-xuhuong .xh-lg{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--ink-soft)}
#screen-xuhuong .xh-lg i{width:9px;height:9px;border-radius:3px;flex:none}
#screen-xuhuong .xh-lg-ten{min-width:62px}
#screen-xuhuong .xh-lg b{color:var(--ink);font-variant-numeric:tabular-nums}
#screen-xuhuong .xh-d{font-size:11px;font-weight:600;color:var(--ink-soft);margin-left:auto;white-space:nowrap}
#screen-xuhuong .xh-d.good{color:var(--good)}
#screen-xuhuong .xh-d.bad{color:var(--warn)}
#screen-xuhuong .xh-warn{font-size:11.5px;color:var(--proc);margin:6px 0 0;line-height:1.45}
#screen-xuhuong .xh-empty{font-size:12.5px;color:var(--ink-faint);margin:8px 0}
#screen-xuhuong .xh-table{margin-top:8px;max-height:240px;overflow:auto}
@media (max-width:620px){
  #screen-xuhuong .xh-grid{grid-template-columns:1fr}
  #screen-xuhuong .xh-lbl{min-width:0;width:100%}
  #screen-xuhuong .xh-big b{font-size:24px}
  #screen-xuhuong .xh-lg{font-size:13px}
}
`;
