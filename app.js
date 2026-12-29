/* ============================================================
   UI wiring: file uploads → computeAll() → render() into #results,
   plus history save/view via the Artifact "remember what people do
   with it" capability (claude.use('artifact')).
   ============================================================ */

// ---------- formatting helpers (Vietnamese locale, matches design language) ----------
function fmtInt(n){ return Math.round(n).toLocaleString('vi-VN'); }
function fmtVND(n){ return fmtInt(n) + ' đ'; }
function fmtCompact(n){
  const tr = n / 1e6;
  return tr.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + 'tr';
}
function fmtPct(x, decimals){
  decimals = decimals === undefined ? 1 : decimals;
  return (x * 100).toLocaleString('vi-VN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + '%';
}
function fmtRatio(x){ return x.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function esc(s){ return (s === null || s === undefined) ? '' : String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function fmtDateVN(d){
  if (!d) return '?';
  const dt = (d instanceof Date) ? d : new Date(d);
  if (isNaN(dt)) return '?';
  return String(dt.getDate()).padStart(2,'0') + '/' + String(dt.getMonth()+1).padStart(2,'0') + '/' + dt.getFullYear();
}
function fmtDMY(dateKey){
  // dateKey: "YYYY-MM-DD" -> "DD/MM/YYYY"
  return dateKey.slice(8,10) + '/' + dateKey.slice(5,7) + '/' + dateKey.slice(0,4);
}

// ---------- doanh thu theo ngày — line chart (Shopee/TikTok), khác với các
// chỉ số khác (vd. hoàn về kho) vốn chỉ cần xem theo tháng/kỳ đã lưu ----------
const DRC = { w: 700, h: 200, padTop: 10, padRight: 10, padBottom: 24, padLeft: 54 };

function drcScale(days){
  const plotW = DRC.w - DRC.padLeft - DRC.padRight;
  const plotH = DRC.h - DRC.padTop - DRC.padBottom;
  const maxVal = Math.max(1, ...days.flatMap(d => [d.shopee, d.tiktok]));
  const x = (i) => days.length > 1 ? DRC.padLeft + (i / (days.length - 1)) * plotW : DRC.padLeft + plotW / 2;
  const y = (v) => DRC.padTop + plotH - (v / maxVal) * plotH;
  return { plotW, plotH, maxVal, x, y };
}

function buildDailyRevenueChartHtml(res){
  const days = res.dailyRevenue || [];
  if (days.length < 2){
    return `<div class="chart-card" style="margin-bottom:14px;"><div class="ct-title">Doanh thu theo ngày</div><p style="font-size:12px;color:var(--ink-faint);">Cần ít nhất 2 ngày có dữ liệu trong kỳ để vẽ biểu đồ xu hướng.</p></div>`;
  }
  const { plotW, plotH, maxVal, x, y } = drcScale(days);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map(f => ({ v: maxVal * f, yy: DRC.padTop + plotH - f * plotH }));
  const gridlines = ticks.map(t => `<line x1="${DRC.padLeft}" y1="${t.yy.toFixed(1)}" x2="${DRC.w - DRC.padRight}" y2="${t.yy.toFixed(1)}" stroke="var(--line)" stroke-width="1"/>`).join('');
  const yTickLabels = ticks.map(t => `<text x="${DRC.padLeft - 8}" y="${(t.yy + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--ink-faint)">${fmtCompact(t.v)}</text>`).join('');
  const shopeePts = days.map((d, i) => `${x(i).toFixed(1)},${y(d.shopee).toFixed(1)}`).join(' ');
  const tiktokPts = days.map((d, i) => `${x(i).toFixed(1)},${y(d.tiktok).toFixed(1)}`).join(' ');
  const lastI = days.length - 1;
  const labelStep = Math.max(1, Math.round(days.length / 6));
  const xLabels = days.map((d, i) => (i === 0 || i === lastI || i % labelStep === 0)
    ? `<text x="${x(i).toFixed(1)}" y="${DRC.h - 6}" text-anchor="middle" font-size="9.5" fill="var(--ink-faint)">${esc(d.date.slice(8,10) + '/' + d.date.slice(5,7))}</text>`
    : '').join('');
  return `
  <div class="chart-card" style="margin-bottom:14px;">
    <div class="ct-title" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
      <span>Doanh thu theo ngày <span class="ct-note">(theo ngày đặt hàng)</span></span>
      <span class="legend" style="margin:0;"><span><i class="i-shopee"></i>Shopee</span><span><i class="i-tiktok"></i>TikTok</span></span>
    </div>
    <div class="drc-wrap" id="drc-wrap">
      <svg viewBox="0 0 ${DRC.w} ${DRC.h}" style="width:100%; height:auto; display:block; overflow:visible;">
        ${gridlines}
        ${yTickLabels}
        <polyline points="${shopeePts}" fill="none" stroke="var(--shopee)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        <polyline points="${tiktokPts}" fill="none" stroke="var(--tiktok)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${x(lastI).toFixed(1)}" cy="${y(days[lastI].shopee).toFixed(1)}" r="4" fill="var(--shopee)" stroke="var(--surface)" stroke-width="2"/>
        <circle cx="${x(lastI).toFixed(1)}" cy="${y(days[lastI].tiktok).toFixed(1)}" r="4" fill="var(--tiktok)" stroke="var(--surface)" stroke-width="2"/>
        ${xLabels}
        <line id="drc-crosshair" x1="0" y1="${DRC.padTop}" x2="0" y2="${DRC.padTop + plotH}" stroke="var(--ink-faint)" stroke-width="1" style="display:none;"/>
      </svg>
      <div class="drc-tooltip" id="drc-tooltip" style="display:none;"></div>
    </div>
    <div style="margin-top:8px;"><span class="up-manual-link" id="drc-toggle-btn">Xem dạng bảng</span></div>
    <div class="drc-table" id="drc-table" style="display:none; margin-top:8px; max-height:260px; overflow:auto;">
      <table class="dtable"><thead><tr><th>Ngày</th><th style="text-align:right">Shopee</th><th style="text-align:right">TikTok</th><th style="text-align:right">Tổng</th></tr></thead><tbody>
        ${days.slice().reverse().map(d => `<tr><td>${esc(fmtDMY(d.date))}</td><td class="num">${fmtVND(d.shopee)}</td><td class="num">${fmtVND(d.tiktok)}</td><td class="num">${fmtVND(d.shopee + d.tiktok)}</td></tr>`).join('')}
      </tbody></table>
    </div>
  </div>`;
}

function wireDailyRevenueChart(container, res){
  const days = res && res.dailyRevenue;
  const toggleBtn = container.querySelector('#drc-toggle-btn');
  const tableEl = container.querySelector('#drc-table');
  if (toggleBtn && tableEl){
    toggleBtn.addEventListener('click', () => {
      const show = tableEl.style.display === 'none';
      tableEl.style.display = show ? 'block' : 'none';
      toggleBtn.textContent = show ? 'Ẩn bảng' : 'Xem dạng bảng';
    });
  }
  const wrap = container.querySelector('#drc-wrap');
  if (!wrap || !days || days.length < 2) return;
  const svg = wrap.querySelector('svg');
  const tooltip = wrap.querySelector('#drc-tooltip');
  const crosshair = wrap.querySelector('#drc-crosshair');
  const { x } = drcScale(days);

  function showAt(idx){
    const d = days[idx];
    crosshair.setAttribute('x1', x(idx).toFixed(1));
    crosshair.setAttribute('x2', x(idx).toFixed(1));
    crosshair.style.display = '';
    tooltip.style.display = 'block';
    tooltip.innerHTML = '';
    const title = document.createElement('div');
    title.className = 'drc-tt-date';
    title.textContent = fmtDMY(d.date);
    tooltip.appendChild(title);
    [['Shopee', d.shopee, 'var(--shopee)'], ['TikTok', d.tiktok, 'var(--tiktok)']].forEach(([name, val, color]) => {
      const row = document.createElement('div');
      row.className = 'drc-tt-row';
      const key = document.createElement('span');
      key.className = 'drc-tt-key';
      key.style.background = color;
      const label = document.createElement('span');
      label.className = 'drc-tt-label';
      label.textContent = name;
      const value = document.createElement('span');
      value.className = 'drc-tt-value';
      value.textContent = fmtVND(val);
      row.appendChild(key); row.appendChild(label); row.appendChild(value);
      tooltip.appendChild(row);
    });
    const leftPct = (x(idx) / DRC.w) * 100;
    tooltip.style.left = leftPct + '%';
    tooltip.style.transform = leftPct > 65 ? 'translate(-100%, -8px)' : 'translate(8px, -8px)';
  }

  function nearestIdx(clientX){
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return 0;
    const svgX = ((clientX - rect.left) / rect.width) * DRC.w;
    let idx = 0, best = Infinity;
    for (let i = 0; i < days.length; i++){
      const dx = Math.abs(x(i) - svgX);
      if (dx < best){ best = dx; idx = i; }
    }
    return idx;
  }

  wrap.addEventListener('pointermove', (e) => showAt(nearestIdx(e.clientX)));
  wrap.addEventListener('pointerleave', () => {
    tooltip.style.display = 'none';
    crosshair.style.display = 'none';
  });
}

// ---------- Affiliate/KOL (TikTok) — 2 bảng tuỳ chọn, chỉ hiện khi có ít
// nhất 1 trong 2 file affiliateOrders/videoAnalysis (res.affiliateKoc khác
// null) — tái dùng đúng token màu (--p1/--p2/--p3/--accent/--good/--proc) và
// các class bảng/thanh ngang (.dtable, .bar-track) đang có sẵn trong app,
// không tạo màu/font riêng cho phần này. ----------
const AFF_SEGMENT_COLORS = ['var(--p1)', 'var(--p2)', 'var(--p3)', 'var(--accent)', 'var(--good)', 'var(--proc)'];

// Chốt 21/10/2026 (chủ shop: "phần koc gọn lại cho a 10koc hàng đầu thôi"):
// cắt top 10 ngay lúc VẼ chứ không phải lúc tính — các tháng đã lưu trong
// Supabase trước đó vẫn đang giữ 20 dòng, cắt ở calc.js không chạm tới được.
const KOC_TOP_N = 10;
function kocTop(rows){ return (rows || []).slice(0, KOC_TOP_N); }

function buildAffiliateTable1Html(rows){
  if (!rows) return '<p style="font-size:12px;color:var(--ink-faint);">Chưa tải file Affiliate Orders tháng này.</p>';
  if (!rows.length) return '<p style="font-size:12px;color:var(--ink-faint);">Không có đơn "Đã quyết toán" nào trong file Affiliate Orders.</p>';
  // Cột CTOR (từ file Creator List) là tuỳ chọn riêng — chỉ thêm cột khi có ít
  // nhất 1 dòng có giá trị, để bảng vẫn y hệt cũ lúc chưa tải file này.
  rows = kocTop(rows);
  const hasCtor = rows.some(r => r.ctor !== null && r.ctor !== undefined);
  return `<table class="dtable"><thead><tr><th>KOC</th><th style="text-align:right">Số đơn</th><th style="text-align:right">Doanh thu</th>${hasCtor ? '<th style="text-align:right">CTOR</th>' : ''}</tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.koc)}</td><td class="num">${fmtInt(r.soDon)}</td><td class="num">${fmtVND(r.doanhThu)}</td>${hasCtor ? `<td class="num">${r.ctor !== null && r.ctor !== undefined ? fmtPct(r.ctor, 2) : '—'}</td>` : ''}</tr>`).join('')}
  </tbody></table>`;
}

function buildAffContentCellHtml(row){
  if (!row.hasOrderThisMonth || !row.contentBreakdown || !row.contentBreakdown.length){
    return `<div class="bar-track aff-empty" title="Chưa có đơn Affiliate Orders tháng này — video có thể đã ra đơn ở tháng khác (Video Analysis là dữ liệu luỹ kế theo video, không theo tháng)."><span class="aff-empty-text">chưa có đơn tháng này</span></div>`;
  }
  const segs = row.contentBreakdown.map((seg, i) =>
    `<span class="aff-seg" style="width:${(seg.pct * 100).toFixed(2)}%;background:${AFF_SEGMENT_COLORS[i % AFF_SEGMENT_COLORS.length]}" title="${esc(seg.loai)}: ${fmtPct(seg.pct, 0)}"></span>`
  ).join('');
  const legend = row.contentBreakdown.map((seg, i) =>
    `<span class="aff-legend-item"><i style="background:${AFF_SEGMENT_COLORS[i % AFF_SEGMENT_COLORS.length]}"></i>${esc(seg.loai)} ${fmtPct(seg.pct, 0)}</span>`
  ).join('');
  return `<div class="bar-track stacked-h">${segs}</div><div class="aff-legend">${legend}</div>`;
}

function buildAffiliateTable2Html(rows){
  if (!rows) return '<p style="font-size:12px;color:var(--ink-faint);">Chưa tải file Video Analysis tháng này.</p>';
  if (!rows.length) return '<p style="font-size:12px;color:var(--ink-faint);">Không có dữ liệu video nào trong file Video Analysis.</p>';
  rows = kocTop(rows);
  return `<table class="dtable"><thead><tr><th>KOC</th><th>Doanh thu đến từ đâu</th><th style="text-align:right">Tỷ lệ xem hết TB</th><th style="text-align:right">CTR TB</th><th style="text-align:right">GPM</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.koc)}</td><td style="min-width:180px;">${buildAffContentCellHtml(r)}</td><td class="num">${fmtPct(r.completionAvg, 1)}</td><td class="num">${fmtPct(r.ctrAvg, 2)}</td><td class="num">${fmtVND(Math.round(r.gpm))}</td></tr>`).join('')}
  </tbody></table>`;
}

// Bảng 3 "Hiệu quả LIVE theo KOC" (Live List — Transaction Analysis) — tuỳ
// chọn, độc lập với Bảng 1/2; chỉ được gọi khi aff.liveTable khác null.
function buildAffiliateLiveTableHtml(rows){
  if (!rows.length) return '<p style="font-size:12px;color:var(--ink-faint);">Không có dữ liệu buổi LIVE nào trong file Live List.</p>';
  rows = kocTop(rows);
  return `<table class="dtable"><thead><tr><th>KOC</th><th style="text-align:right">Số buổi LIVE</th><th style="text-align:right">GMV từ LIVE</th><th style="text-align:right">CTR TB</th><th style="text-align:right">GPM hiển thị TB</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.koc)}</td><td class="num">${fmtInt(r.soBuoiLive)}</td><td class="num">${fmtVND(r.gmvLive)}</td><td class="num">${fmtPct(r.ctrAvg, 2)}</td><td class="num">${fmtVND(Math.round(r.gpmHienThiAvg))}</td></tr>`).join('')}
  </tbody></table>`;
}

// Bảng 4 "CTOR/CTR & hiệu quả lượt xem" (2026-09-22, theo yêu cầu chủ shop:
// "ctor và ctr và tính thêm 1 chỉ số lượt view trên doanh thu") — tuỳ chọn,
// độc lập với Bảng 1/2/3, chỉ cần đúng 1 file Creator List (Transaction
// Analysis); chỉ được gọi khi aff.ctorCtrTable khác null.
function buildAffiliateCtorCtrTableHtml(rows){
  if (!rows.length) return '<p style="font-size:12px;color:var(--ink-faint);">Không có dữ liệu nào trong file Creator List.</p>';
  rows = kocTop(rows);
  return `<table class="dtable"><thead><tr><th>KOC</th><th style="text-align:right">GMV</th><th style="text-align:right">CTOR</th><th style="text-align:right">CTR</th><th style="text-align:right">GMV/1.000 view</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.koc)}</td><td class="num">${fmtVND(r.gmv)}</td><td class="num">${fmtPct(r.ctor, 2)}</td><td class="num">${fmtPct(r.ctr, 2)}</td><td class="num">${r.gmvTren1000View === null ? '—' : fmtVND(r.gmvTren1000View)}</td></tr>`).join('')}
  </tbody></table>`;
}

// Hiệu suất theo SKU/size (2026-09-15, theo yêu cầu chủ shop) — gộp 2 sàn
// theo TÊN sản phẩm, chỉ tính đơn Hoàn thành, chỉ gồm mã đã có trong bảng tra
// cứu (calc.js đã lọc bỏ mã cũ/ngừng bán). Độc lập với Shop Stats.
// Thiết kế lại (2026-09-15, theo yêu cầu chủ shop "chỉ quan tâm 2 chỉ số SL
// bán TB/ngày và tỷ trọng size"): bỏ cột Tổng SL bán, hiện SL/ngày làm số to
// dễ nhìn + vẽ tỷ trọng size thành 1 thanh ngang xếp chồng theo màu đậm dần
// theo size (thay cho các "chip" rời rạc khó so sánh trước đây).
const SKU_SIZE_ORDER = ['S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL', '(không rõ size)'];
const SKU_SIZE_COLORS = ['#bfdbfe', '#93c5fd', '#60a5fa', '#3b82f6', '#2563eb', '#1d4ed8', '#1e3a8a', '#cbd5e1'];
function skuSizeColor(size){
  const i = SKU_SIZE_ORDER.indexOf(size);
  return SKU_SIZE_COLORS[i === -1 ? SKU_SIZE_COLORS.length - 1 : i];
}
// Kênh bán TikTok — KOC vs shop tự bán (11/12/2026). Xem ghi chú nguồn số ở
// computeKenhTikTok()/parseTiktokShopPerformance() trong calc.js.
function buildKenhTikTokHtml(res){
  const kt = res.kenhTikTok;
  const head = `<div class="zone"><span class="z-num">TT</span><span class="z-title">Kênh bán TikTok</span><span class="z-note">KOC (liên kết) vs shop tự bán · traffic</span></div>`;
  if (!kt || (!kt.donHang && !kt.dashboard)){
    return head + `<p style="font-size:12.5px;color:var(--ink-faint);margin:0 0 14px;">Chưa có dữ liệu kênh cho kỳ này — file đơn hàng TikTok của kỳ này chưa có cột "Order Channel"/"Creator Handle" (file cũ), và chưa tải file Shop Performance.</p>`;
  }
  const pct = (a, b) => b ? fmtPct(a / b) : '—';
  const dn = kt.donHang, db = kt.dashboard;
  let tilesHtml = '', donHtml = '', trafficHtml = '';

  if (dn){
    const s = dn.seg;
    const add = (...ks) => ks.reduce((o, k) => { for (const f of Object.keys(o)) o[f] += s[k][f]; return o; }, { soDon: 0, gmv: 0, soDonHoanThanh: 0, doanhThu: 0 });
    const koc = add('kocVideo', 'kocLive');
    const shop = add('shopLive', 'shopVideo', 'theSanPham');
    const tong = add('kocVideo', 'kocLive', 'shopLive', 'shopVideo', 'theSanPham', 'khongRo');
    const row = (ten, v, nhom, cls) => `<tr${cls ? ' style="background:rgba(0,0,0,.04)"' : ''}><td>${ten}</td><td style="text-align:right">${fmtInt(v.soDon)}</td><td style="text-align:right">${fmtCompact(v.gmv)}</td><td style="text-align:right">${pct(v.gmv, tong.gmv)}</td><td style="text-align:right">${nhom ? pct(v.gmv, nhom.gmv) : ''}</td><td style="text-align:right">${fmtInt(v.soDonHoanThanh)}</td><td style="text-align:right">${fmtCompact(v.doanhThu)}</td></tr>`;
    tilesHtml += `
      <div class="kpi-tile"><div class="k-label">KOC (liên kết)</div><div class="k-value">${fmtCompact(koc.gmv)}</div><div class="k-sub">${pct(koc.gmv, tong.gmv)} GMV · ${fmtInt(koc.soDon)} đơn · Video ${pct(s.kocVideo.gmv, koc.gmv)} / LIVE ${pct(s.kocLive.gmv, koc.gmv)}</div></div>
      <div class="kpi-tile"><div class="k-label">Shop tự bán</div><div class="k-value">${fmtCompact(shop.gmv)}</div><div class="k-sub">${pct(shop.gmv, tong.gmv)} GMV · ${fmtInt(shop.soDon)} đơn · LIVE ${pct(s.shopLive.gmv, shop.gmv)} / Video ${pct(s.shopVideo.gmv, shop.gmv)} / Thẻ SP ${pct(s.theSanPham.gmv, shop.gmv)}</div></div>`;
    donHtml = `
    <div class="sub-label">Số đơn &amp; doanh số theo kênh <span style="text-transform:none;font-weight:400;">— đơn đặt ở kênh nào tính cho kênh đó (file Tất cả đơn hàng)</span></div>
    <table class="dtable"><thead><tr><th>Kênh</th><th style="text-align:right">Số đơn</th><th style="text-align:right">GMV</th><th style="text-align:right">% tổng</th><th style="text-align:right">% trong nhóm</th><th style="text-align:right">Đơn hoàn thành</th><th style="text-align:right">Doanh thu hàng</th></tr></thead><tbody>
      ${row('<b>KOC (liên kết)</b>', koc, null, 'row-group')}
      ${row('&nbsp;&nbsp;Video KOC', s.kocVideo, koc)}
      ${row('&nbsp;&nbsp;LIVE KOC', s.kocLive, koc)}
      ${row('<b>Shop tự bán</b>', shop, null, 'row-group')}
      ${row('&nbsp;&nbsp;LIVE của shop', s.shopLive, shop)}
      ${row('&nbsp;&nbsp;Video của shop', s.shopVideo, shop)}
      ${row('&nbsp;&nbsp;Thẻ sản phẩm', s.theSanPham, shop)}
      ${s.khongRo.soDon ? row('Video/LIVE không rõ tài khoản', s.khongRo, null) : ''}
      ${row('<b>Tổng</b>', tong, null, 'row-group')}
    </tbody></table>
    <p style="font-size:11.5px;color:var(--ink-faint);margin:4px 0 12px;">Đơn hợp lệ = đã thanh toán hoặc COD, bỏ đơn 0đ (hàng mẫu KOC${dn.don0d ? ': ' + fmtInt(dn.don0d) + ' đơn' : ''}) — cùng cách đếm "Đơn hàng"/"GMV" của dashboard TikTok. GMV = tiền đơn khách đặt (kể cả đơn sau đó huỷ/hoàn). Doanh thu hàng = chỉ đơn hoàn thành, cùng định nghĩa P&amp;L của sổ.${dn.soKoc ? ' Có ' + fmtInt(dn.soKoc) + ' KOC ra đơn trong kỳ.' : ''}</p>`;
  }

  if (db){
    const k = db.kenh;
    const kocDb = (k.kocVideo || 0) + (k.kocLive || 0);
    const shopDb = (k.shopLive || 0) + (k.shopVideo || 0) + (k.theSanPham || 0);
    if (!dn){
      tilesHtml += `
      <div class="kpi-tile"><div class="k-label">KOC (liên kết)</div><div class="k-value">${fmtCompact(kocDb)}</div><div class="k-sub">${pct(kocDb, db.gmv)} GMV (dashboard)</div></div>
      <div class="kpi-tile"><div class="k-label">Shop tự bán</div><div class="k-value">${fmtCompact(shopDb)}</div><div class="k-sub">${pct(shopDb, db.gmv)} GMV (dashboard)</div></div>`;
    }
    // (17/12/2026) Bảng "GMV theo kênh như dashboard TikTok" đã bỏ theo yêu cầu chủ
    // shop — chỉ giữ bảng theo nơi đặt đơn ở trên. File Shop Performance vẫn dùng
    // cho traffic bên dưới và cho tile khi file đơn hàng cũ chưa có cột kênh.
    const ctr = db.luotHienThiSP ? db.luotNhapSP / db.luotHienThiSP : null;
    const t = (label, val, sub) => `<div class="kpi-tile"><div class="k-label">${label}</div><div class="k-value">${val}</div><div class="k-sub">${sub || ''}</div></div>`;
    trafficHtml = `
    <div class="sub-label">Traffic cửa hàng TikTok <span style="text-transform:none;font-weight:400;">— cả kỳ, nguồn Shop Performance</span></div>
    <div class="kpi-row">
      ${t('Khách truy cập', fmtInt(db.khachTruyCap || 0), fmtInt(db.luotXemTrang || 0) + ' lượt xem trang')}
      ${t('Tỷ lệ chuyển đổi', db.tyLeChuyenDoi !== null && db.tyLeChuyenDoi !== undefined ? fmtPct(db.tyLeChuyenDoi, 2) : '—', fmtInt(db.khachHang || 0) + ' khách mua / khách truy cập')}
      ${t('Hiển thị → nhấp SP', ctr !== null ? fmtPct(ctr, 2) : '—', fmtInt(db.luotHienThiSP || 0) + ' hiển thị · ' + fmtInt(db.luotNhapSP || 0) + ' nhấp')}
      ${t('AOV (dashboard)', db.aov ? fmtVND(db.aov) : '—', fmtInt(db.donHang || 0) + ' đơn · hoàn tiền ' + fmtCompact(db.hoanTien || 0))}
    </div>`;
  }

  return `${head}
  <div class="kpi-row">${tilesHtml}</div>
  ${donHtml}${trafficHtml}`;
}

function buildSkuPerformanceHtml(res){
  const sp = res.skuPerformance;
  if (!sp || !sp.items || !sp.items.length){
    return '<p style="font-size:12px;color:var(--ink-faint);">Chưa tính được — kiểm tra mục cảnh báo ở trên (cột SKU/số lượng chưa đọc được).</p>';
  }
  // Gọn lại 21/10 (yêu cầu chủ shop): mỗi mẫu đúng 1 DÒNG BẢNG thay cho 1 khối
  // 3 tầng — thanh tỷ trọng size nằm luôn trong ô, bỏ legend rời (đã có nhãn
  // trong lát + tooltip), thêm cột "size bán chạy" để nhìn là ra quyết định.
  const dayNote = sp.periodDays ? `SL bán trung bình/ngày (chia cho ${sp.periodDays} ngày của kỳ đang xem) và tỷ trọng theo size:` : 'SL bán trung bình/ngày và tỷ trọng theo size:';
  const qlItems = sp.items.filter(item => /chất lông/i.test(item.ten));
  if (!qlItems.length) return '<p style="font-size:12px;color:var(--ink-faint);">Không có mẫu quần lông trong kỳ này.</p>';
  const rowsHtml = qlItems.map(item => {
    const barHtml = item.sizes.map(s => {
      const showLabel = s.pct >= 0.12; // lát quá hẹp thì bỏ chữ, tránh đè lên nhau
      return `<div class="sku-size-seg" style="width:${(s.pct * 100).toFixed(2)}%; background:${skuSizeColor(s.size)};" title="${esc(s.size)}: ${fmtInt(s.sl)} sp (${fmtPct(s.pct, 0)})">${showLabel ? `<span>${esc(s.size)} ${fmtPct(s.pct, 0)}</span>` : ''}</div>`;
    }).join('');
    const top = item.sizes.slice().sort((a, b) => b.sl - a.sl)[0];
    return `<tr>
      <td>${esc(item.ten)}</td>
      <td class="num"><b>${item.slNgay === null ? '—' : item.slNgay.toFixed(1)}</b></td>
      <td class="sku-size-cell"><div class="sku-size-bar" style="margin:0;">${barHtml}</div></td>
      <td class="num">${top ? esc(top.size) + ' <span class="pnl-pct">' + fmtPct(top.pct, 0) + '</span>' : '—'}</td>
    </tr>`;
  }).join('');
  return `<div class="sku-perf-note">${esc(dayNote)}</div>
  <table class="dtable"><thead><tr><th>Mẫu</th><th style="text-align:right">sp/ngày</th><th>Tỷ trọng size</th><th style="text-align:right">Size bán chạy</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
}

/* ============================================================
   % TRẢ HÀNG THEO SẢN PHẨM / SKU (29/12/2026, chủ shop yêu cầu)
   Số gốc (SL bán + SL trả từng mẫu/size/sàn) do calc.js tính sẵn trong
   res.traHangSku — xem ghi chú công thức ở computeAllFromAOA(). Ở đây chỉ gộp
   và vẽ: cây 3 tầng Dòng sản phẩm → Mẫu → Size, mỗi dòng 3 cột Shopee / TikTok
   / Cả 2 sàn. Tick ô nào thì thẻ tổng phía trên gộp đúng các ô đó (tick cả dòng
   SP, 1 mẫu, hay lẻ từng size đều được); không tick gì = tính tất cả.
   Lựa chọn + trạng thái mở/đóng nhớ theo máy (localStorage).
   ============================================================ */
const TH_MIN_BAN = 20;        // dưới ngần này cái đã bán thì % in mờ (mẫu số nhỏ, dễ nhảy)
const TH_NHOM_CUOI = 'Khác';  // nhóm mã cũ/ngừng bán luôn xếp cuối, mặc định đóng
function thLsGet(k){ try { const v = localStorage.getItem(k); return v === null ? null : JSON.parse(v); } catch (e){ return null; } }
function thLsSet(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch (e){} }
function thZero(){ return { banSp: 0, traSp: 0, banTt: 0, traTt: 0 }; }
function thAdd(a, b){ a.banSp += b.banSp; a.traSp += b.traSp; a.banTt += b.banTt; a.traTt += b.traTt; return a; }
function thBanAll(t){ return t.banSp + t.banTt; }
function thTraAll(t){ return t.traSp + t.traTt; }
function thPctAll(t){ return thBanAll(t) ? thTraAll(t) / thBanAll(t) : null; }

function thBuildTree(th, sort){
  const gmap = {};
  for (const it of (th.items || [])){
    const nhom = it.nhom || TH_NHOM_CUOI;
    const g = gmap[nhom] || (gmap[nhom] = { key: 'g:' + nhom, ten: nhom, kids: [], t: thZero() });
    const m = { key: 'm:' + it.ten, ten: it.ten, ma: it.ma, kids: [], t: thZero() };
    for (const s of (it.sizes || [])){
      const leaf = { key: it.ten + '|' + s.size, ten: s.size, t: { banSp: Number(s.banSp) || 0, traSp: Number(s.traSp) || 0, banTt: Number(s.banTt) || 0, traTt: Number(s.traTt) || 0 } };
      m.kids.push(leaf); thAdd(m.t, leaf.t);
    }
    g.kids.push(m); thAdd(g.t, m.t);
  }
  // Xếp "% trả cao": dòng đủ mẫu số (≥ TH_MIN_BAN cái) lên trước, trong đó % cao
  // xuống thấp — không để 1/1 = 100% của mã bán lẻ tẻ chiếm đầu bảng.
  const cmp = sort === 'pct'
    ? (a, b) => ((thBanAll(b.t) >= TH_MIN_BAN) - (thBanAll(a.t) >= TH_MIN_BAN)) || ((thPctAll(b.t) || 0) - (thPctAll(a.t) || 0)) || (thBanAll(b.t) - thBanAll(a.t))
    : (a, b) => thBanAll(b.t) - thBanAll(a.t);
  const groups = Object.values(gmap).sort((a, b) => ((a.ten === TH_NHOM_CUOI) - (b.ten === TH_NHOM_CUOI)) || cmp(a, b));
  for (const g of groups) g.kids.sort(cmp);   // size giữ thứ tự S→3XL
  const leavesOf = {};                         // key nút bất kỳ -> danh sách key lá bên dưới
  const all = thZero();
  for (const g of groups){
    leavesOf[g.key] = [];
    for (const m of g.kids){
      leavesOf[m.key] = m.kids.map(l => l.key);
      for (const l of m.kids) leavesOf[l.key] = [l.key];
      leavesOf[g.key] = leavesOf[g.key].concat(leavesOf[m.key]);
    }
    thAdd(all, g.t);
  }
  return { groups, leavesOf, all };
}

function thState(tree){
  const validLeaf = new Set(Object.keys(tree.leavesOf).filter(k => !/^[gm]:/.test(k)));
  const sel = new Set((thLsGet('svh_trahang_sel') || []).filter(k => validLeaf.has(k)));
  const savedOpen = thLsGet('svh_trahang_open');
  // Lần đầu: mở sẵn các dòng SP (thấy ngay từng mẫu), riêng nhóm "Khác" để đóng.
  const open = new Set(savedOpen || tree.groups.filter(g => g.ten !== TH_NHOM_CUOI).map(g => g.key));
  const sort = thLsGet('svh_trahang_sort') === 'pct' ? 'pct' : 'ban';
  return { sel, open, sort };
}

function thCell(tra, ban, avg){
  if (!ban && !tra) return '<span class="th-nil">–</span>';
  if (!ban) return `<span class="th-nil" title="Có hàng trả về nhưng kỳ này không bán cái nào (trả của đơn đặt kỳ trước)">–</span><span class="th-frac">${fmtInt(tra)} trả / 0 bán</span>`;
  const p = tra / ban;
  const small = ban < TH_MIN_BAN;
  const hot = !small && tra >= 3 && avg !== null && avg > 0 && p >= avg * 1.5;
  const tip = small ? `Mới bán ${fmtInt(ban)} cái — mẫu số nhỏ, % chỉ để tham khảo`
    : (hot ? `Cao hơn hẳn mức chung của sàn (${fmtPct(avg, 1)})` : `${fmtInt(tra)} cái trả ÷ ${fmtInt(ban)} cái đã bán`);
  return `<b class="th-pct${small ? ' th-small' : ''}${hot ? ' th-hot' : ''}" title="${esc(tip)}">${fmtPct(p, 1)}</b><span class="th-frac">${fmtInt(tra)}/${fmtInt(ban)}</span>`;
}
function thCells(t, avg){
  return `<td class="th-c">${thCell(t.traSp, t.banSp, avg.sp)}</td>`
    + `<td class="th-c">${thCell(t.traTt, t.banTt, avg.tt)}</td>`
    + `<td class="th-c th-c-all">${thCell(thTraAll(t), thBanAll(t), avg.all)}</td>`;
}

/** Tên gọn của phần đang tick: gom lên mức cao nhất có thể (cả dòng SP → cả mẫu → mẫu + size). */
function thSelLabel(tree, sel){
  if (!sel.size) return 'Tất cả sản phẩm';
  const parts = [];
  for (const g of tree.groups){
    const gl = tree.leavesOf[g.key];
    const gn = gl.filter(k => sel.has(k)).length;
    if (!gn) continue;
    if (gn === gl.length){ parts.push(g.ten + ' (cả dòng)'); continue; }
    for (const m of g.kids){
      const picked = m.kids.filter(l => sel.has(l.key));
      if (!picked.length) continue;
      parts.push(picked.length === m.kids.length ? m.ten : m.ten + ' (' + picked.map(l => l.ten).join(', ') + ')');
    }
  }
  return parts.length > 3 ? parts.slice(0, 3).join(' + ') + ' + ' + (parts.length - 3) + ' mục khác' : parts.join(' + ');
}

function thInnerHtml(res){
  const th = res.traHangSku;
  if (!th || !th.items || !th.items.length){
    return `<div class="card th-card"><div class="th-title">% trả hàng theo sản phẩm / SKU</div>
      <p class="th-empty">Kỳ này lưu bằng công thức cũ nên chưa có % trả hàng theo sản phẩm/SKU — bấm "🔄 Cập nhật lại lịch sử" để tính lại.</p></div>`;
  }
  const tree = thBuildTree(th, (thLsGet('svh_trahang_sort') === 'pct') ? 'pct' : 'ban');
  const st = thState(tree);
  const A = tree.all;
  const avg = { sp: A.banSp ? A.traSp / A.banSp : null, tt: A.banTt ? A.traTt / A.banTt : null, all: thPctAll(A) };

  // Tổng của phần đang tick (không tick gì = tất cả)
  const S = thZero();
  for (const g of tree.groups) for (const m of g.kids) for (const l of m.kids){
    if (!st.sel.size || st.sel.has(l.key)) thAdd(S, l.t);
  }
  const tile = (cls, ten, tra, ban, sosanh) => `<div class="th-tile ${cls}">
      <div class="th-tile-lbl"><i></i>${ten}</div>
      <div class="th-tile-val">${ban ? fmtPct(tra / ban, 1) : '—'}</div>
      <div class="th-tile-sub">${fmtInt(tra)} cái trả / ${fmtInt(ban)} cái bán${sosanh}</div>
    </div>`;
  const ss = (p, a) => (st.sel.size && p !== null && a !== null) ? ` · cả shop ${fmtPct(a, 1)}` : '';
  const pS = { sp: S.banSp ? S.traSp / S.banSp : null, tt: S.banTt ? S.traTt / S.banTt : null, all: thPctAll(S) };

  const chk = (key) => {
    const leaves = tree.leavesOf[key] || [];
    const n = leaves.filter(k => st.sel.has(k)).length;
    const full = n > 0 && n === leaves.length;
    return `<input type="checkbox" class="th-chk" data-th-chk="${esc(key)}"${full ? ' checked' : ''}${(n > 0 && !full) ? ' data-ind="1"' : ''} aria-label="Chọn để gộp">`;
  };
  let rows = '';
  for (const g of tree.groups){
    const gOpen = st.open.has(g.key);
    rows += `<tr class="th-l0">
      <td class="th-name"><div class="th-nm">${chk(g.key)}<button type="button" class="th-tog" data-th-tog="${esc(g.key)}" aria-expanded="${gOpen}"><span class="th-caret">${gOpen ? '▾' : '▸'}</span>${esc(g.ten)}<span class="th-cnt">${g.kids.length} mẫu</span></button></div></td>
      ${thCells(g.t, avg)}</tr>`;
    if (!gOpen) continue;
    for (const m of g.kids){
      const mOpen = st.open.has(m.key);
      rows += `<tr class="th-l1">
        <td class="th-name"><div class="th-nm">${chk(m.key)}<button type="button" class="th-tog" data-th-tog="${esc(m.key)}" aria-expanded="${mOpen}"><span class="th-caret">${mOpen ? '▾' : '▸'}</span>${esc(m.ten)}${m.ma && m.ma !== m.ten ? `<span class="th-cnt">${esc(m.ma)}</span>` : ''}</button></div></td>
        ${thCells(m.t, avg)}</tr>`;
      if (!mOpen) continue;
      for (const l of m.kids){
        rows += `<tr class="th-l2">
          <td class="th-name"><div class="th-nm"><label class="th-leaf">${chk(l.key)}<span>Size ${esc(l.ten)}</span></label></div></td>
          ${thCells(l.t, avg)}</tr>`;
      }
    }
  }
  const gopNote = (res.isCombined && th.thangThieu)
    ? `<p class="th-warn">Có ${fmtInt(th.thangThieu)} tháng trong kỳ gộp lưu bằng công thức cũ nên CHƯA tính vào bảng này — bấm "🔄 Cập nhật lại lịch sử" rồi xem lại.</p>` : '';

  return `<div class="card th-card">
    <div class="th-head">
      <div>
        <div class="th-title">% trả hàng theo sản phẩm / SKU</div>
        <div class="th-sub">số cái khách gửi trả ÷ số cái đã bán · tách riêng từng sàn · tick để gộp theo ý</div>
      </div>
      <div class="th-tools">
        <div class="th-seg" role="group" aria-label="Sắp xếp">
          <button type="button" data-th-sort="ban" aria-pressed="${st.sort === 'ban'}">Bán nhiều</button>
          <button type="button" data-th-sort="pct" aria-pressed="${st.sort === 'pct'}">% trả cao</button>
        </div>
        <button type="button" class="th-mini" data-th-act="open">Mở hết</button>
        <button type="button" class="th-mini" data-th-act="close">Thu gọn</button>
      </div>
    </div>
    ${gopNote}
    <div class="th-sum">
      <div class="th-sum-head">
        <span class="th-sum-lbl">${st.sel.size ? 'Đang gộp' : 'Đang xem'}:</span>
        <span class="th-sum-name">${esc(thSelLabel(tree, st.sel))}</span>
        ${st.sel.size ? '<button type="button" class="th-mini" data-th-act="clear">Bỏ chọn</button>' : '<span class="th-sum-hint">tick ô ở bảng dưới để xem riêng 1 dòng SP, 1 mẫu hay vài size</span>'}
      </div>
      <div class="th-tiles">
        ${tile('th-sp', 'Shopee', S.traSp, S.banSp, ss(pS.sp, avg.sp))}
        ${tile('th-tt', 'TikTok', S.traTt, S.banTt, ss(pS.tt, avg.tt))}
        ${tile('th-all', 'Cả 2 sàn', thTraAll(S), thBanAll(S), ss(pS.all, avg.all))}
      </div>
    </div>
    <div class="th-scroll"><table class="dtable th-table">
      <thead><tr><th>Dòng sản phẩm › Mẫu › Size</th><th class="th-c"><i class="th-dot th-sp"></i>Shopee</th><th class="th-c"><i class="th-dot th-tt"></i>TikTok</th><th class="th-c">Cả 2 sàn</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="th-foot">
      <b>Cách đọc:</b> <span class="th-only-desktop">số to = % trả, số nhỏ = cái trả / cái đã bán.</span><span class="th-only-mobile">trên điện thoại bảng chỉ hiện % — tick dòng cần xem để thấy số cái ở thẻ phía trên.</span> <b>Trả</b> = hàng khách gửi trả thật (không tính hoàn tiền do giao thiếu, không tính đơn giao không thành công). <b>Đã bán</b> = hàng đã tới tay khách (đơn hoàn thành + đơn có trả hàng). Combo tách ra từng cái.<br>
      % <span class="th-hot">đỏ</span> = cao gấp rưỡi mức chung của sàn đó trở lên · % <span class="th-small">mờ</span> = bán dưới ${TH_MIN_BAN} cái, chỉ để tham khảo.
      Thẻ "% trả hàng thật" ở trên đếm theo <b>đơn</b>, bảng này đếm theo <b>cái</b> nên số tổng lệch nhau một chút.
    </div>
  </div>`;
}

function buildTraHangSkuHtml(res){
  return `<div id="th-wrap">${thInnerHtml(res)}</div>`;
}

function wireTraHangSku(container, res){
  const wrap = container.querySelector('#th-wrap');
  if (!wrap) return;
  const paint = () => {
    wrap.innerHTML = thInnerHtml(res);
    wrap.querySelectorAll('input[data-ind]').forEach(el => { el.indeterminate = true; });
  };
  wrap.querySelectorAll('input[data-ind]').forEach(el => { el.indeterminate = true; });
  if (!res.traHangSku || !res.traHangSku.items || !res.traHangSku.items.length) return;
  const ctx = () => { const tree = thBuildTree(res.traHangSku, 'ban'); return { tree, st: thState(tree) }; };

  wrap.addEventListener('change', (e) => {
    const box = e.target.closest('input[data-th-chk]');
    if (!box) return;
    const { tree, st } = ctx();
    const leaves = tree.leavesOf[box.getAttribute('data-th-chk')] || [];
    // Đang tick đủ cả nhánh thì bấm là bỏ; còn lại (chưa tick / tick dở) là tick đủ.
    const full = leaves.length > 0 && leaves.every(k => st.sel.has(k));
    for (const k of leaves){ if (full) st.sel.delete(k); else st.sel.add(k); }
    thLsSet('svh_trahang_sel', [...st.sel]);
    paint();
  });
  wrap.addEventListener('click', (e) => {
    const tog = e.target.closest('[data-th-tog]');
    const sortBtn = e.target.closest('[data-th-sort]');
    const act = e.target.closest('[data-th-act]');
    if (!tog && !sortBtn && !act) return;
    const { tree, st } = ctx();
    if (tog){
      const k = tog.getAttribute('data-th-tog');
      if (st.open.has(k)) st.open.delete(k); else st.open.add(k);
      thLsSet('svh_trahang_open', [...st.open]);
    } else if (sortBtn){
      thLsSet('svh_trahang_sort', sortBtn.getAttribute('data-th-sort'));
    } else {
      const a = act.getAttribute('data-th-act');
      if (a === 'clear') thLsSet('svh_trahang_sel', []);
      else if (a === 'open') thLsSet('svh_trahang_open', Object.keys(tree.leavesOf).filter(k => /^[gm]:/.test(k)));
      else if (a === 'close') thLsSet('svh_trahang_open', []);
    }
    paint();
  });
}

function buildAffiliateKocSectionHtml(res){
  const aff = res.affiliateKoc;
  if (!aff) return '';
  const liveSectionHtml = aff.liveTable ? `
  <div class="sub-label">Hiệu quả LIVE theo KOC</div>
  ${buildAffiliateLiveTableHtml(aff.liveTable)}` : '';
  const ctorCtrSectionHtml = aff.ctorCtrTable ? `
  <div class="sub-label">CTOR/CTR &amp; hiệu quả lượt xem theo KOC <span style="text-transform:none;font-weight:400;">— GMV tính cả đơn chưa trừ huỷ/hoàn (khác "Doanh thu" ở bảng trên); GMV/1.000 view = doanh thu chia lượt xem, nhân 1.000 — càng cao nghĩa là view chuyển đổi ra tiền càng tốt (cùng chiều với GPM ở bảng trên)</span></div>
  ${buildAffiliateCtorCtrTableHtml(aff.ctorCtrTable)}` : '';
  return `
  <!-- ZONE 7 -->
  <div class="zone"><span class="z-num">8</span><span class="z-title">📣 Affiliate / KOL</span><span class="z-note">TikTok Shop Affiliate — 10 KOC hàng đầu mỗi bảng${aff.gopKy ? ` · gộp ${aff.thangCo}/${aff.thangTong} tháng có dữ liệu KOC, cộng từ top 10 mỗi tháng (tỷ lệ là trung bình/trọng số)` : ''}</span></div>
  <div class="sub-label">Tổng hợp KOC theo đơn &amp; doanh thu</div>
  ${buildAffiliateTable1Html(aff.table1)}
  <div class="sub-label">Chất lượng nội dung theo KOC <span style="text-transform:none;font-weight:400;">— GPM = doanh thu video liên kết / 1.000 lượt xem</span></div>
  ${buildAffiliateTable2Html(aff.table2)}${liveSectionHtml}${ctorCtrSectionHtml}`;
}

// ---------- Bảng phí sàn tách từng loại (lỗi #4 doc Chuẩn hoá 10/2026) ----------
// Nguồn: file tài chính 2 sàn (res.shopee/tiktok.phiSanChiTiet). Tháng lưu
// bằng công thức cũ chưa có trường này → ẩn bảng, KPI phí sàn vẫn hiện số cũ.
function buildPhiSanChiTietHtml(res){
  const sp = res.shopee && res.shopee.phiSanChiTiet;
  const tt = res.tiktok && res.tiktok.phiSanChiTiet;
  if (!sp && !tt) return '';
  const col = (title, bd, cls) => {
    if (!bd) return `<div class="card"><div class="c-title">${title}</div><p style="font-size:12px;color:var(--ink-faint);">Chưa có — cần file tài chính của sàn này.</p></div>`;
    const rows = Object.entries(bd)
      .filter(([, v]) => v !== 0)
      .map(([k, v]) => {
        const ghiChu = k.includes('không tính vào phí sàn') || k.includes('không phải phí');
        return `<tr${ghiChu ? ' style="color:var(--ink-faint);"' : ''}><td>${esc(k)}</td><td class="num">${fmtVND(v)}</td></tr>`;
      }).join('');
    return `<div class="card"><div class="c-title"><span class="plat ${cls}"><i></i>${title}</span></div>
      <table class="dtable"><tbody>${rows}</tbody></table></div>`;
  };
  return `
  <div class="sub-label">Phí sàn tách từng loại <span style="text-transform:none;font-weight:400;">— từ file tài chính; dòng mờ là khoản hiện để biết, không cộng vào "Tổng chi phí sàn"</span></div>
  <div class="grid cols-2">
    ${col('Shopee', sp, 'shopee')}
    ${col('TikTok', tt, 'tiktok')}
  </div>`;
}

// ---------- ZONE Lãi lỗ (mục 4 doc Chuẩn hoá, 21/10/2026) ----------
// P&L tháng: Doanh thu hàng → Giá vốn hàng bán (từ cost-catalog.json, combo đã
// tách) → Lãi gộp → phí sàn thật + QC GMV Max → Lãi sau phí → chi phí vận hành
// NHẬP TAY (lương kho/lương live/vật tư/khác — lưu vào chính bản ghi tháng)
// → LÃI RÒNG; kèm biên, điểm hoà vốn và bảng lãi gộp từng SP.
const PNL_COST_FIELDS = [
  { key: 'luongKho', label: 'Lương nhân viên kho', hint: 'bấm ⟳ để web tự tính từ Sổ Kho', auto: true },
  { key: 'luongLive', label: 'Lương nhân viên live', hint: 'bấm ⟳ để web tự đọc sheet lương live', auto: true },
  { key: 'vatTu', label: 'Vật tư đóng gói', hint: 'túi + tem + hộp… cả tháng (chi phí biến đổi)' },
  { key: 'adsKhac', label: 'Quảng cáo Shopee', hint: 'tự điền khi có file "Dịch vụ Hiển thị"; quảng cáo TikTok (GMV Max) đã tự trừ ở trên' },
  { key: 'khac', label: 'Chi phí khác', hint: 'Sapo, điện nước, thuê kho… nếu có' },
];
function buildPnlHtml(res, opts){
  const p = res.pnl;
  if (!p) return `
  <div class="zone"><span class="z-num">3</span><span class="z-title">💰 Lãi lỗ</span><span class="z-note">P&amp;L tháng · lãi gộp theo SP · hoà vốn</span></div>
  <div class="card"><p style="font-size:12.5px;color:var(--ink-faint);margin:0;">Tháng này được lưu bằng công thức cũ nên chưa có số Lãi lỗ — bấm "🔄 Cập nhật lại lịch sử" để tính lại.</p></div>`;
  const cp = res.chiPhiVanHanh || {};
  const cpTong = PNL_COST_FIELDS.reduce((s, f) => s + (Number(cp[f.key]) || 0), 0);
  const coChiPhi = PNL_COST_FIELDS.some(f => cp[f.key] !== undefined && cp[f.key] !== null);
  // Theo bảng 4.1: vật tư đóng gói là chi phí BIẾN ĐỔI (trừ ra Lãi đóng góp);
  // lương + QC + khác là chi phí CỐ ĐỊNH tháng (mẫu số điểm hoà vốn).
  const cpVatTu = Number(cp.vatTu) || 0;
  const cpCoDinh = cpTong - cpVatTu;
  const laiDongGop = (p.laiSauPhiSan !== null) ? p.laiSauPhiSan - cpVatTu : null;
  const bienDongGop = (laiDongGop !== null && p.doanhThu) ? laiDongGop / p.doanhThu : null;
  const laiRong = (p.laiSauPhiSan !== null && coChiPhi) ? p.laiSauPhiSan - cpTong : null;
  const vnd = (v) => (v === null || v === undefined) ? '—' : fmtVND(v);
  const pct = (v, base) => (v === null || v === undefined || !base) ? '' : ` <span class="pnl-pct">${fmtPct(v / base, 1)}</span>`;

  const rows = [];
  const line = (label, value, cls, note) => rows.push(
    `<div class="pnl-row ${cls || ''}"><span class="pnl-label">${label}${note ? ` <span class="pnl-note">${note}</span>` : ''}</span><span class="pnl-value">${value}</span></div>`);
  line('Doanh thu hàng', fmtVND(p.doanhThu), 'head');
  // Rà soát 22/10: nói thẳng THIẾU BAO NHIÊU TIỀN, không chỉ đếm số sp — vì
  // phần giá vốn thiếu làm lãi hiện ra CAO hơn thật (T9/2025 lệch tới 4,8tr).
  const thieuConBan = Math.max(0, (p.thieuGiaVonSL || 0) - (p.thieuGiaVonNgungBanSL || 0));
  line('− Giá vốn hàng bán', vnd(p.giaVonHangBan), '',
    (thieuConBan || p.thieuGiaVonNgungBanSL)
      ? `(${thieuConBan ? `thiếu giá vốn ${fmtInt(thieuConBan)} sp${p.giaVonThieuUocTinh ? ' ≈ ' + fmtVND(p.giaVonThieuUocTinh) + ' → lãi dưới đây đang CAO hơn thật chừng đó' : ''}` : ''}${thieuConBan && p.thieuGiaVonNgungBanSL ? '; ' : ''}${p.thieuGiaVonNgungBanSL ? `${fmtInt(p.thieuGiaVonNgungBanSL)} sp mã ngừng bán không tính giá vốn` : ''})`
      : '');
  line('= LÃI GỘP', vnd(p.laiGop) + pct(p.laiGop, p.doanhThu), 'total');
  line('− Phí sàn (đủ khoản, từ file tài chính)', fmtVND(p.phiSan));
  if (p.quangCaoGmvMax) line('− Quảng cáo TikTok (GMV Max)', fmtVND(p.quangCaoGmvMax),
    '', (res.tiktok && res.tiktok.ads && res.tiktok.ads.nguon === 'gmvmax-mot-phan') ? '(có tháng chưa có file GMV Max, tháng đó lấy số cấn ví)' : (res.tiktok && res.tiktok.ads && res.tiktok.ads.nguon === 'gmvmax') ? ('(video + LIVE, từ file GMV Max' + (res.tiktok.ads.vat ? ', đã gồm VAT 10% = ' + fmtVND(res.tiktok.ads.vat) : '') + ')') : '(tạm lấy số cấn ví trong file tài chính — chưa có file GMV Max)');
  line('= Lãi sau phí sàn &amp; quảng cáo', vnd(p.laiSauPhiSan) + pct(p.laiSauPhiSan, p.doanhThu), 'total');
  if (cpVatTu) line('− Vật tư đóng gói <span class="pnl-note">(chi phí biến đổi)</span>', fmtVND(cpVatTu));
  line('= LÃI ĐÓNG GÓP', vnd(laiDongGop) + (bienDongGop !== null ? ' <span class="pnl-pct">biên ' + fmtPct(bienDongGop, 1) + '</span>' : ''), 'total');
  for (const f of PNL_COST_FIELDS){
    if (f.key === 'vatTu') continue; // đã trừ ở trên
    const v = cp[f.key];
    if (v !== undefined && v !== null && Number(v) !== 0) line('− ' + f.label + ' <span class="pnl-note">(cố định)</span>', fmtVND(Number(v)));
  }
  line('= <b>LÃI RÒNG</b>', (laiRong === null ? '— <span class="pnl-note">nhập chi phí bên dưới</span>' : '<b>' + fmtVND(laiRong) + '</b>' + pct(laiRong, p.doanhThu)), 'total grand');

  // Thuế (chốt 15/12/2026): sàn khấu trừ GTGT 1% + TNCN 0,5% = 1,5% ngay trên
  // quyết toán → "thuế đã nộp" lấy thẳng từ file tài chính 2 sàn, "doanh thu tính
  // thuế" suy ngược = thuế ÷ 1,5%. Chỉ hiện để biết, KHÔNG trừ thêm vào lãi.
  let thueHtml = '';
  if (p.thueDaNop !== null && p.thueDaNop !== undefined){
    const ts = p.thueTheoSan || {};
    const tyLe = p.tyLeThue || 0.015;
    const lech = (p.doanhThuTinhThue && p.doanhThu) ? (p.doanhThuTinhThue - p.doanhThu) / p.doanhThu : null;
    thueHtml = `
    <div class="card">
      <div class="c-title">Thuế qua sàn <span style="font-weight:400;color:var(--ink-faint)">(sàn khấu trừ ${fmtPct(tyLe, 1)} = GTGT 1% + TNCN 0,5%${p.thangThieuThue ? ` · ${p.thangThieuThue} tháng thiếu file tài chính` : ''})</span></div>
      <div class="c-row"><span><b>Thuế đã nộp</b> <span class="pnl-note">(sàn đã khấu trừ, không nằm trong phí sàn)</span></span><span class="val"><b>${fmtVND(p.thueDaNop)}</b></span></div>
      <div class="c-row"><span style="padding-left:12px;">TikTok</span><span class="val">${ts.TikTok === null || ts.TikTok === undefined ? '—' : fmtVND(ts.TikTok)}</span></div>
      <div class="c-row"><span style="padding-left:12px;">Shopee</span><span class="val">${ts.Shopee === null || ts.Shopee === undefined ? '—' : fmtVND(ts.Shopee)}</span></div>
      <div class="divider"></div>
      <div class="c-row"><span><b>Doanh thu tính thuế</b> <span class="pnl-note">(= thuế ÷ ${fmtPct(tyLe, 1)}, theo kỳ sàn quyết toán)</span></span><span class="val"><b>${fmtVND(p.doanhThuTinhThue)}</b>${lech !== null ? ` <span class="pnl-pct">${lech >= 0 ? '+' : ''}${fmtPct(lech, 1)} so doanh thu hàng</span>` : ''}</span></div>
    </div>`;
  }

  // Điểm hoà vốn theo đúng bảng 4.1: doanh thu hoà vốn = chi phí CỐ ĐỊNH tháng
  // ÷ biên đóng góp; chia AOV ra số đơn; chia số ngày kỳ ra đơn/ngày.
  const donHT = res.tong ? res.tong.hoanThanh : 0;
  const aov = res.tong ? res.tong.aov : 0;
  const soNgay = res.skuPerformance && res.skuPerformance.periodDays ? res.skuPerformance.periodDays : 30;
  let hoaVonHtml = '<p style="font-size:12px;color:var(--ink-faint);margin:0;">Cần giá vốn + chi phí vận hành (nhập bên dưới) để tính điểm hoà vốn.</p>';
  if (bienDongGop !== null && bienDongGop > 0 && coChiPhi){
    const dtHoaVon = cpCoDinh / bienDongGop;
    const donHoaVon = aov > 0 ? dtHoaVon / aov : null;
    hoaVonHtml = `<div class="c-row"><span>Biên đóng góp <span class="pnl-note">(lãi đóng góp ÷ doanh thu)</span></span><span class="val">${fmtPct(bienDongGop, 1)}</span></div>
      <div class="divider"></div>
      <div class="c-row"><span>Chi phí cố định tháng <span class="pnl-note">(lương + QC + khác, không gồm vật tư)</span></span><span class="val">${fmtVND(cpCoDinh)}</span></div>
      <div class="divider"></div>
      <div class="c-row"><span><b>Doanh thu hoà vốn</b></span><span class="val"><b>${fmtVND(dtHoaVon)}</b>/tháng</span></div>
      <div class="divider"></div>
      <div class="c-row"><span><b>Số đơn hoà vốn</b> <span class="pnl-note">(÷ AOV ${fmtVND(aov)})</span></span><span class="val">${donHoaVon === null ? '—' : '<b>' + fmtInt(Math.ceil(donHoaVon)) + ' đơn/tháng</b> ≈ ' + (donHoaVon / soNgay).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' đơn/ngày'}</span></div>
      <p class="pnl-note" style="margin:8px 0 0;">Tháng này: ${fmtVND(p.doanhThu)} doanh thu · ${fmtInt(donHT)} đơn hoàn thành${donHoaVon !== null ? (donHT >= donHoaVon ? ' — ĐÃ VƯỢT hoà vốn ✓' : ' — còn thiếu ' + fmtInt(Math.ceil(donHoaVon - donHT)) + ' đơn') : ''}.</p>`;
  }

  // form chi phí — lưu vào bản ghi tháng đang xem (hoặc gắn vào số vừa tính)
  const inputs = PNL_COST_FIELDS.map(f => `
    <label class="pnl-cost-field"><span>${f.label} <span class="pnl-note">${f.hint}</span></span>
      <span class="pnl-cost-input">
        <input type="text" id="pnl-cost-${f.key}" inputmode="numeric" placeholder="0" value="${cp[f.key] !== undefined && cp[f.key] !== null ? fmtInt(Number(cp[f.key])) : ''}">
        ${f.auto ? `<button type="button" class="pnl-auto" data-auto="${f.key}" title="Web tự lấy số cho tháng đang xem">⟳</button>` : ''}
      </span></label>`).join('');
  const canSaveNow = !!(opts && opts.recordId);
  const formHtml = `
  <div class="card" id="pnl-cost-card">
    <div class="c-title">Chi phí vận hành tháng <span style="font-weight:400;color:var(--ink-faint)">(nhập 1 lần/tháng — lưu ngay vào tháng này)</span></div>
    <div class="pnl-cost-grid">${inputs}</div>
    <div style="display:flex; align-items:center; gap:10px; margin-top:10px; flex-wrap:wrap;">
      <button class="btn-primary" id="pnl-cost-save">${canSaveNow ? 'Lưu chi phí vào tháng này' : 'Áp vào số liệu đang xem'}</button>
      <span style="font-size:12px;color:var(--ink-faint);" id="pnl-cost-status">${canSaveNow ? '' : 'Đang xem số CHƯA lưu — bấm nút này để áp tạm, chi phí sẽ được lưu cùng khi bấm "Lưu vào lịch sử".'}</span>
    </div>
  </div>`;

  // bảng lãi gộp theo SP
  const items = (res.skuPerformance && res.skuPerformance.items ? res.skuPerformance.items : [])
    .filter(x => x.doanhThu !== undefined)
    .slice().sort((a, b) => (b.laiGop === null ? -1 : b.laiGop) - (a.laiGop === null ? -1 : a.laiGop));
  const tongDtSp = items.reduce((s2, x) => s2 + (x.doanhThu || 0), 0);
  // Chủ shop chốt 21/10: bảng này chỉ cần doanh thu + lãi cuối cùng (lãi ròng
  // từng SP = lãi gộp − phí sàn phân bổ theo % doanh thu). Các cột trung gian
  // (giá vốn, lãi gộp, biên, phí sàn phân bổ) đã bỏ cho gọn.
  const spTableHtml = items.length ? `
  <div class="sub-label">Lãi theo sản phẩm <span style="text-transform:none;font-weight:400;">— lãi cuối = doanh thu − giá vốn − phí sàn phân bổ theo % doanh thu (xấp xỉ); combo đã tách về SKU con; chưa trừ chi phí hoàn và ads theo SP</span></div>
  <table class="dtable"><thead><tr><th>Sản phẩm</th><th style="text-align:right">SL</th><th style="text-align:right">Doanh thu</th><th style="text-align:right">Lãi cuối</th></tr></thead><tbody>
    ${items.map(x => {
      const phiPB = tongDtSp ? p.phiSan * ((x.doanhThu || 0) / tongDtSp) : 0;
      const laiSauPhi = x.laiGop === null ? null : x.laiGop - phiPB;
      const bien = (laiSauPhi !== null && x.doanhThu) ? ` <span class="pnl-pct">${fmtPct(laiSauPhi / x.doanhThu, 0)}</span>` : '';
      return `<tr><td>${esc(x.ten)}</td><td class="num">${fmtInt(x.tongSL)}</td><td class="num">${fmtVND(x.doanhThu)}</td><td class="num">${laiSauPhi === null ? '<span title="thiếu giá vốn ' + fmtInt(x.thieuGiaVon || 0) + ' sp">thiếu giá vốn</span>' : '<b>' + fmtVND(laiSauPhi) + '</b>' + bien}</td></tr>`;
    }).join('')}
  </tbody></table>` : '';

  // Rà soát 22/10 — cảnh báo LỆCH KỲ đặt ngay trong thẻ P&L, vì nếu chỉ để ở
  // khối cảnh báo đầu trang thì chủ shop nhìn số lãi trước rồi tin luôn.
  const lechKyHtml = (p.tyLeChuaHoanThanh !== null && p.tyLeChuaHoanThanh !== undefined && p.tyLeChuaHoanThanh > 0.10)
    ? `<div class="pnl-row" style="background:var(--warn-soft); border-radius:7px; padding:8px 10px; margin-top:8px;">
         <span class="pnl-label" style="color:var(--warn);"><b>⚠ Lãi tháng này đang THẤP GIẢ TẠO</b>
           <span class="pnl-note">${fmtPct(p.tyLeChuaHoanThanh, 1)} giá trị đơn (${fmtVND(p.doanhThuChuaHoanThanh)}) còn ở đơn CHƯA hoàn thành nên chưa tính vào doanh thu, trong khi phí sàn đã tính đủ. Tải lại file 2 sàn sau ngày 15 tháng kế tiếp rồi bấm "Cập nhật lại lịch sử".</span>
         </span></div>`
    : '';

  return `
  <!-- ZONE 2: LÃI LỖ -->
  <div class="zone"><span class="z-num">3</span><span class="z-title">💰 Lãi lỗ</span><span class="z-note">P&amp;L tháng · hoà vốn · lãi gộp theo SP</span></div>
  <div class="grid cols-2">
    <div class="card"><div class="c-title">P&amp;L tháng</div><div class="pnl-table">${rows.join('')}</div>${lechKyHtml}</div>
    <div><div class="card" style="margin-bottom:14px;"><div class="c-title">Điểm hoà vốn</div>${hoaVonHtml}</div>${thueHtml}</div>
  </div>
  ${formHtml}
  ${spTableHtml}`;
}

// ---------- ZONE Chi phí (chủ shop yêu cầu 23/10/2026) ----------
// Gom MỌI khoản tiền ra trong tháng về một chỗ, tách rõ từng sàn — trước đây
// phí sàn nằm ở Tổng quan, quảng cáo TikTok nằm lẫn trong P&L, quảng cáo Shopee
// thì bị nhét chung vào ô "chi phí khác" nên không ai biết thực sự tốn bao nhiêu.
function buildChiPhiHtml(res, opts){
  const s2 = res.shopee || {}, t2 = res.tiktok || {};
  const cp = res.chiPhiVanHanh || {};
  const dt = (res.tong && res.tong.doanhThu) || 0;
  const n = (v) => Number(v) || 0;

  const phiSp = n(s2.phiSan), phiTt = n(t2.phiSan);
  const adsSpFile = s2.ads ? n(s2.ads.chiPhi) : null;
  const adsSp = (adsSpFile !== null) ? adsSpFile : n(cp.adsKhac);
  const adsTt = t2.ads ? n(t2.ads.chiPhi) : n(res.pnl && res.pnl.quangCaoGmvMax);
  const luong = n(cp.luongKho) + n(cp.luongLive);
  const vatTu = n(cp.vatTu);
  const khac = n(cp.khac);

  const tongPhiSan = phiSp + phiTt;
  const tongAds = adsSp + adsTt;
  const tong = tongPhiSan + tongAds + luong + vatTu + khac;
  const pct = (v) => dt ? fmtPct(v / dt, 1) : '—';
  const pctCp = (v) => tong ? fmtPct(v / tong, 1) : '—';

  const roasSp = (s2.ads && s2.ads.roas) ? s2.ads.roas : null;
  const dsAdsSp = (s2.ads && s2.ads.doanhSo) ? n(s2.ads.doanhSo) : null;

  const tlThat = (x) => (x && x.phiSanTyLeThat) ? fmtPct(x.phiSanTyLeThat, 2) : null;
  const tlSp = tlThat(s2), tlTt = tlThat(t2);
  const ghiChuPhi = (x, tl) => tl
    ? `(từ file tài chính — đủ khoản · <b>sàn thu thật ${tl}</b> trên ${fmtVND(n(x.phiSanMauSo))} tiền hàng của chính các đơn trong file)`
    : '(từ file tài chính — đủ khoản)';

  const row = (ten, giaTri, ghiChu, dam) => `<tr${dam ? ' style="font-weight:700;"' : ''}>
    <td>${ten}${ghiChu ? ` <span class="pnl-note">${ghiChu}</span>` : ''}</td>
    <td class="num">${fmtVND(giaTri)}</td>
    <td class="num">${pct(giaTri)}</td>
    <td class="num">${pctCp(giaTri)}</td></tr>`;

  // --- Stacked bar helper ---
  const stackBar = (items, total, cls) => {
    if (!total) return '';
    const segs = items.filter(x => x.v > 0).map(x => {
      const p = x.v / total * 100;
      return `<div style="width:${p.toFixed(1)}%;background:${x.c};${p < 5 ? 'font-size:0;' : ''}" title="${esc(x.name)}: ${fmtPct(x.v / total, 1)}">${p >= 5 ? fmtPct(x.v / total, 0) : ''}</div>`;
    }).join('');
    const leg = items.filter(x => x.v > 0).map(x =>
      `<span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${x.c};vertical-align:middle;margin-right:3px;"></i>${esc(x.name)} ${fmtPct(x.v / total, 1)}</span>`
    ).join('');
    return `<div class="stacked-plat ${cls}"><div class="stacked-label"><span class="plat ${cls}"><i></i>${cls === 'shopee' ? 'Shopee' : 'TikTok'}</span> — ${fmtVND(total)}</div><div class="stacked-bar">${segs}</div><div class="stacked-legend">${leg}</div></div>`;
  };

  // --- ① Chi phí từng sàn ---
  const spChiTiet = s2.phiSanChiTiet || {};
  const spItems = [];
  for (const [k, v] of Object.entries(spChiTiet)){
    if (k.includes('không tính vào') || k.includes('không phải phí') || !v) continue;
    spItems.push({ name: k, v: Math.abs(v) });
  }
  if (adsSp > 0) spItems.push({ name: 'Quảng cáo', v: adsSp });
  const spColors = ['#ef4444','#f97316','#eab308','#84cc16','#06b6d4','#8b5cf6','#ec4899','#a3a3a3'];
  spItems.forEach((x, i) => { x.c = spColors[i % spColors.length]; });
  const spTotal = spItems.reduce((s, x) => s + x.v, 0);

  const ttChiTiet = t2.phiSanChiTiet || {};
  const ttItems = [];
  for (const [k, v] of Object.entries(ttChiTiet)){
    if (k.includes('không tính vào') || k.includes('không phải phí') || !v) continue;
    ttItems.push({ name: k, v: Math.abs(v) });
  }
  if (adsTt > 0) ttItems.push({ name: 'Quảng cáo GMV Max', v: adsTt });
  const ttColors = ['#3b82f6','#6366f1','#8b5cf6','#a78bfa','#06b6d4','#ec4899','#14b8a6','#a3a3a3'];
  ttItems.forEach((x, i) => { x.c = ttColors[i % ttColors.length]; });
  const ttTotal = ttItems.reduce((s, x) => s + x.v, 0);

  // --- ② Thanh DT → Chi phí ---
  const giaVon = n(res.pnl && res.pnl.giaVonHangBan);
  const conLai = Math.max(0, dt - tong - giaVon);
  const dtBarItems = [
    { name: 'Phí sàn Shopee', v: phiSp, c: 'var(--p1)' },
    { name: 'Phí sàn TikTok', v: phiTt, c: '#1a1a2e' },
    { name: 'QC', v: tongAds, c: 'var(--p2)' },
    { name: 'Lương', v: luong, c: 'var(--p3)' },
    { name: 'Vật tư', v: vatTu, c: 'var(--p4)' },
    { name: 'Khác', v: khac, c: 'var(--p6)' },
    { name: 'Giá vốn', v: giaVon, c: '#9ca3af' },
    { name: 'Còn lại', v: conLai, c: 'var(--good)' },
  ];
  let dtBarHtml = '';
  if (dt > 0){
    const segs = dtBarItems.filter(x => x.v > 0).map(x => {
      const p = x.v / dt * 100;
      const isConLai = x.name === 'Còn lại';
      const label = p >= 5 ? fmtPct(x.v / dt, 0) : (p >= 2 ? fmtPct(x.v / dt, 0) : '');
      return `<div style="width:${p.toFixed(1)}%;background:${x.c};${isConLai ? 'color:var(--ink);' : ''}${p < 2 ? 'font-size:0;' : (p < 5 ? 'font-size:8px;' : '')}" title="${esc(x.name)}: ${fmtPct(x.v / dt, 1)} = ${fmtCompact(x.v)}">${label}</div>`;
    }).join('');
    const leg = dtBarItems.filter(x => x.v > 0).map(x =>
      `<span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${x.c};vertical-align:middle;margin-right:3px;"></i>${esc(x.name)} ${fmtPct(x.v / dt, 1)}</span>`
    ).join('');
    dtBarHtml = `<div class="sub-label" style="margin-top:16px;">Doanh thu đi đâu? <span style="text-transform:none;font-weight:400;">— doanh thu hàng = 100%</span></div>
    <div class="stacked-bar dt-bar">${segs}</div>
    <div class="stacked-legend">${leg}</div>`;
  }

  // --- ② Donut: phân bổ chi phí (phí sàn gộp chung) ---
  let donutHtml = '';
  if (tong > 0) {
    const donutItems = [
      { name: 'Phí sàn', v: tongPhiSan, c: 'var(--p1)' },
      { name: 'Quảng cáo', v: tongAds, c: 'var(--p2)' },
      { name: 'Lương', v: luong, c: 'var(--p3)' },
      { name: 'Vật tư', v: vatTu, c: 'var(--p4)' },
      { name: 'Khác', v: khac, c: 'var(--p6)' },
    ].filter(x => x.v > 0);
    const R = 70, CX = 100, CY = 100, SW = 40;
    const CIRC = 2 * Math.PI * R;
    let cum = 0;
    const arcs = donutItems.map(x => {
      const segLen = (x.v / tong) * CIRC;
      const off = cum;
      cum += segLen;
      return `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="${x.c}" stroke-width="${SW}" stroke-dasharray="${segLen.toFixed(2)} ${(CIRC - segLen).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"/>`;
    }).join('');
    const donutLeg = donutItems.map(x =>
      `<div style="display:flex;align-items:center;gap:4px;"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${x.c};flex-shrink:0;"></i><span>${esc(x.name)} — ${fmtPct(x.v / tong, 0)}</span></div>`
    ).join('');
    donutHtml = `<div class="sub-label" style="margin-top:16px;">Phân bổ chi phí <span style="text-transform:none;font-weight:400;">— tổng chi phí = 100%</span></div>
    <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;justify-content:center;margin:8px 0;">
      <svg viewBox="0 0 200 200" width="170" height="170" style="flex-shrink:0;">
        <g transform="rotate(-90 ${CX} ${CY})">${arcs}</g>
        <text x="${CX}" y="${CY}" text-anchor="middle" dominant-baseline="central" style="font-size:18px;font-weight:700;fill:var(--ink);">${fmtCompact(tong)}</text>
      </svg>
      <div style="display:flex;flex-direction:column;gap:6px;font-size:12px;">${donutLeg}</div>
    </div>`;
  }

  // --- ③ So sánh chi phí 2 sàn (% trên DT riêng từng sàn) ---
  const dtSp = n(s2.doanhThu), dtTt = n(t2.doanhThu);
  let soSanh2SanHtml = '';
  if ((spTotal || ttTotal) && (dtSp || dtTt)) {
    const spCT = s2.phiSanChiTiet || {}, ttCT = t2.phiSanChiTiet || {};
    const affSp = n(spCT['Hoa hồng affiliate (tiếp thị liên kết)']);
    const affTt = n(ttCT['Hoa hồng affiliate (liên kết)']);
    const vcTraSp = n(spCT['Phí vận chuyển trả hàng']);
    const vcTraTt = n(ttCT['Phí vận chuyển trả hàng']);
    const phiNenSp = phiSp - affSp - vcTraSp;
    const phiNenTt = phiTt - affTt - vcTraTt;
    const pSan = (v, base) => base ? fmtPct(v / base, 1) : '—';
    const barW = (v, base) => base ? Math.min(100, Math.max(1, (v / base) * 100 / 0.30)).toFixed(1) : '0';
    const barLine = (tag, cls, v, base) => {
      const p = pSan(v, base);
      const w = barW(v, base);
      const showLabel = base && (v / base) >= 0.04;
      return `<div style="display:flex;align-items:center;gap:8px;height:26px;">
        <span style="font-size:11px;color:var(--ink-faint);min-width:52px;text-align:right;">${tag}</span>
        <div style="flex:1;height:22px;background:var(--bg-2);border-radius:4px;overflow:hidden;">
          <div class="cmp-bar ${cls}" style="width:${w}%;">${showLabel ? '<span>' + p + '</span>' : ''}</div>
        </div>
        <span class="cmp-pct ${cls}">${p}</span>
        <span style="font-size:11px;color:var(--ink-faint);">${fmtCompact(v)}</span>
      </div>`;
    };
    const group = (label, vSp, vTt) => `<div style="margin-bottom:16px;">
      <div style="font-size:13px;font-weight:500;margin:0 0 6px;">${label}</div>
      ${barLine('Shopee', 'cmp-sp', vSp, dtSp)}
      <div style="height:4px;"></div>
      ${barLine('TikTok', 'cmp-tt', vTt, dtTt)}
    </div>`;
    const tongSp = phiNenSp + affSp + adsSp + vcTraSp;
    const tongTt = phiNenTt + affTt + adsTt + vcTraTt;
    soSanh2SanHtml = `<div class="sub-label" style="margin-top:16px;">So sánh chi phí 2 sàn <span style="text-transform:none;font-weight:400;">— % trên doanh thu <b>riêng từng sàn</b></span></div>
    <div style="display:flex;gap:16px;margin:0 0 16px;font-size:12px;color:var(--ink-faint);">
      <span><i style="display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--p2);vertical-align:-1px;margin-right:5px;"></i>Shopee (DT ${fmtCompact(dtSp)})</span>
      <span><i style="display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--p5);vertical-align:-1px;margin-right:5px;"></i>TikTok (DT ${fmtCompact(dtTt)})</span>
    </div>
    ${group('Phí sàn (tất cả phí nền tảng)', phiNenSp, phiNenTt)}
    ${group('Hoa hồng affiliate', affSp, affTt)}
    ${group('Quảng cáo', adsSp, adsTt)}
    ${group('Phí vận chuyển trả hàng', vcTraSp, vcTraTt)}
    <div style="border-top:1.5px solid var(--line);padding:12px 0 0;">
      <div style="font-size:13px;font-weight:600;margin:0 0 8px;">Tổng 4 khoản / DT sàn đó</div>
      ${barLine('Shopee', 'cmp-sp', tongSp, dtSp)}
      <div style="height:4px;"></div>
      ${barLine('TikTok', 'cmp-tt', tongTt, dtTt)}
    </div>`;
  }

  const thieu = [];
  if (!luong) thieu.push('lương nhân viên');
  if (!vatTu) thieu.push('vật tư đóng gói');
  const canhBao = thieu.length
    ? `<p style="font-size:12px;color:var(--warn);margin:8px 0 0;">⚠ Kỳ này chưa điền <b>${thieu.join(' và ')}</b>, nên TỔNG CHI PHÍ còn thiếu và biểu đồ đang làm các khoản đã có trông <b>to hơn thật</b>.</p>`
    : '';

  const nguonAds = (adsSpFile !== null)
    ? 'tự đọc từ file Dịch vụ Hiển thị' + (s2.ads.vat ? ', đã gồm VAT 8% = ' + fmtVND(s2.ads.vat) : '') + (s2.ads.chiPhiNhapTay ? ` · gồm ${s2.ads.thangNhapTay} tháng không có file: ${fmtVND(s2.ads.chiPhiNhapTay)}; doanh thu QC và ROI chỉ tính các tháng có file` : '')
    : (n(cp.adsKhac) ? (cp.adsKhacTheoNap ? 'theo tiền nạp ví quảng cáo' + (n(cp.adsKhacVat) ? ', đã gồm VAT 8% = ' + fmtVND(n(cp.adsKhacVat)) : '') + ' — Shopee không còn giữ báo cáo tháng này' : 'nhập tay') : 'CHƯA CÓ');
  const adsBlockHtml = buildQuangCaoHtml(res, adsSp, adsTt, nguonAds);

  return `
  <!-- ZONE 2: CHI PHÍ -->
  <div class="zone"><span class="z-num">2</span><span class="z-title">💸 Chi phí</span><span class="z-note">mọi khoản tiền ra trong kỳ · tách theo sàn</span></div>
  <div class="kpi-row">
    <div class="kpi-tile"><div class="k-label">Phí sàn</div><div class="k-value">${fmtCompact(tongPhiSan)}</div><div class="k-sub">${(tlSp || tlTt) ? 'Sàn thu thật: Shopee ' + (tlSp || '—') + ' · TikTok ' + (tlTt || '—') : 'Shopee ' + fmtCompact(phiSp) + ' · TikTok ' + fmtCompact(phiTt)}</div></div>
    <div class="kpi-tile"><div class="k-label">Quảng cáo</div><div class="k-value">${fmtCompact(tongAds)}</div><div class="k-sub">Shopee ${fmtCompact(adsSp)} · TikTok ${fmtCompact(adsTt)}</div></div>
    <div class="kpi-tile"><div class="k-label">TỔNG CHI PHÍ</div><div class="k-value">${fmtCompact(tong)}</div><div class="k-sub">${pct(tong)} doanh thu hàng</div></div>
  </div>

  ${adsBlockHtml}

  ${dtBarHtml}

  ${donutHtml}

  ${soSanh2SanHtml}

  ${canhBao}

  <details style="margin-top:10px;"><summary style="font-size:12px;color:var(--ink-faint);cursor:pointer;">📊 Bảng số chi tiết (VNĐ)</summary>
  <div style="margin-top:8px;">
  ${buildPhiSanChiTietHtml(res)}

  <div class="sub-label" style="margin-top:12px;">Bảng tổng hợp</div>
  <table class="dtable"><thead><tr><th>Khoản chi</th><th style="text-align:right">Số tiền</th><th style="text-align:right">% doanh thu</th><th style="text-align:right">% tổng chi phí</th></tr></thead><tbody>
    ${row('Phí sàn Shopee', phiSp, ghiChuPhi(s2, tlSp))}
    ${row('Phí sàn TikTok', phiTt, ghiChuPhi(t2, tlTt))}
    ${row('Quảng cáo Shopee', adsSp, '(' + nguonAds + ')')}
    ${row('Quảng cáo TikTok (GMV Max)', adsTt, (t2.ads && t2.ads.nguon === 'gmvmax-mot-phan') ? '(có tháng lấy số cấn ví)' : (t2.ads && t2.ads.nguon === 'gmvmax') ? '(video + LIVE, từ file GMV Max)' : '(tạm: số cấn ví trong file tài chính)')}
    ${luong ? row('Lương nhân viên (kho + live)', luong, '') : ''}
    ${vatTu ? row('Vật tư đóng gói', vatTu, '(chi phí biến đổi)') : ''}
    ${khac ? row('Chi phí khác', khac, '') : ''}
    ${row('TỔNG', tong, '', true)}
  </tbody></table>
  ${(roasSp || adsTt) ? `<p style="font-size:12px;color:var(--ink-faint);margin:8px 0 0;">
    Hiệu quả quảng cáo: ${roasSp ? `<b>Shopee ROAS ${roasSp.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}</b> — tiêu ${fmtVND(s2.ads.vat ? (s2.ads.chiPhiFileChuaVat || s2.ads.chiPhiChuaVat) : (s2.ads.chiPhiFile || adsSp))}${s2.ads.vat ? ' (chưa VAT)' : ''} thu về ${fmtVND(dsAdsSp)} doanh số` : 'Shopee chưa có file QC nên chưa tính được ROAS'}.
    TikTok GMV Max ${adsTt ? fmtVND(adsTt) : '0đ'}${(t2.ads && t2.ads.roi) ? ` — ROI ${t2.ads.roi.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}` : ''}.</p>` : ''}
  </div>
  </details>`;
}


// ---------- Quảng cáo 2 sàn (chủ shop yêu cầu 15/12/2026) ----------
// TikTok tách: VIDEO (Product GMV Max) → video KOC/affiliate · video của shop · thẻ sản phẩm,
// và LIVE (LIVE GMV Max). Shopee = Dịch vụ Hiển thị. Cộng tổng 2 sàn. Nguồn số: xem
// .claude/shared/reference_ads_cost.md.
function buildQuangCaoHtml(res, adsSp, adsTt, nguonAdsSp){
  const s2 = res.shopee || {}, t2 = res.tiktok || {};
  const n = (v) => Number(v) || 0;
  const dtSp = n(s2.doanhThu), dtTt = n(t2.doanhThu), dt = dtSp + dtTt;
  const ta = t2.ads || null;
  const sa = s2.ads || null;
  const tong = adsSp + adsTt;
  const pctOf = (v, base) => base ? fmtPct(v / base, 1) : '—';
  const roiTxt = (r) => (r === null || r === undefined || !r) ? '—' : r.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  const vnd = (v) => (v === null || v === undefined) ? '—' : fmtVND(v);

  const rows = [];
  const row = (ten, chiPhi, base, doanhThu, roi, cls, ghiChu) => rows.push(`<tr class="${cls || ''}">
    <td>${ten}${ghiChu ? ` <span class="pnl-note">${ghiChu}</span>` : ''}</td>
    <td class="num">${vnd(chiPhi)}</td>
    <td class="num">${(chiPhi === null || chiPhi === undefined) ? '—' : pctOf(chiPhi, base)}</td>
    <td class="num">${(chiPhi === null || chiPhi === undefined) ? '—' : (tong ? fmtPct(chiPhi / tong, 0) : '—')}</td>
    <td class="num">${vnd(doanhThu)}</td>
    <td class="num">${roiTxt(roi)}</td></tr>`);

  let tiktokNote = '';
  // 'gmvmax-mot-phan' = kỳ gộp, có tháng chưa có file → vẫn hiện phần đã tách được
  const coTach = !!(ta && (ta.nguon === 'gmvmax' || ta.nguon === 'gmvmax-mot-phan'));
  if (coTach){
    const v = ta.video, l = ta.live, nd = ta.noiDung;
    row('<b>TikTok — tổng quảng cáo</b>', ta.chiPhi, dtTt, ta.doanhThu, ta.roi, 'ads-sum', ta.chiPhiThieuFile ? '(gồm cả tháng chưa có file)' : (ta.vat ? '(GMV Max, chi phí ròng ' + fmtVND(ta.chiPhiChuaVat) + ' + VAT 10% ' + fmtVND(ta.vat) + ')' : '(GMV Max, chi phí ròng)'));
    if (v){
      row('&nbsp;&nbsp;Quảng cáo VIDEO <span class="pnl-note">(Product GMV Max)</span>', v.chiPhiRong, dtTt, v.doanhThu, v.roi, '',
        v.soChienDichCoChi ? `${v.soChienDichCoChi} chiến dịch có chi` : '');
      if (nd && nd.nhom){
        const g = nd.nhom;
        const tyLe = (x) => (v.chiPhi ? x / v.chiPhi : 0);
        const sub = (ten, k) => g[k] && (g[k].chiPhi || g[k].soMau)
          ? row(`&nbsp;&nbsp;&nbsp;&nbsp;↳ ${ten}`, g[k].chiPhi, dtTt, g[k].doanhThu, g[k].roi, 'ads-sub',
              `${fmtInt(g[k].soMauCoChi)} mẫu có chi · ${fmtPct(tyLe(g[k].chiPhi), 0)} tiền video`)
          : null;
        sub('Video KOC / affiliate', 'videoAff');
        sub('Video của shop', 'videoShop');
        sub('Thẻ sản phẩm', 'theSP');
        sub('Khác (chưa phân loại)', 'khac');
      }
    }
    if (l) row('&nbsp;&nbsp;Quảng cáo LIVE <span class="pnl-note">(LIVE GMV Max)</span>', l.chiPhiRong, dtTt, l.doanhThu, l.roi, '',
      l.soChienDichCoChi ? `${l.soChienDichCoChi} chiến dịch có chi` : '');
    if (ta.chiPhiThieuFile) row('&nbsp;&nbsp;Chưa tách được', ta.chiPhiThieuFile, dtTt, null, null, '', `${ta.thangThieuFile} tháng chưa có file, lấy số cấn ví`);
    const lech = ta.chenhLechTuVi;
    tiktokNote = `TikTok: số lấy từ 3 file GMV Max (chi phí <b>ròng</b> sau ưu đãi${ta.chiPhiGop && Math.round(ta.chiPhiGop) !== Math.round(ta.chiPhi) ? `; chi phí gộp ${fmtVND(ta.chiPhiGop)}` : ''}). `
      + `File tài chính cùng kỳ cấn ví <b>${fmtVND(ta.tuVi)}</b>${(lech !== null && Math.abs(lech) > 1000) ? ` — lệch ${fmtVND(lech)} so với chi phí thật (ví bị trừ theo ngày quyết toán, không theo ngày chạy quảng cáo; bình thường vài triệu, lệch lớn thì soi)` : ' — khớp'}.`
      + (v && v.hoaHongLienKetUocTinh ? ` Cột "Chi phí (liên kết)" ${fmtVND(v.hoaHongLienKetUocTinh)} là hoa hồng KOC ước tính của đơn do quảng cáo mang về — đã nằm trong phí sàn, KHÔNG cộng thêm.` : '');
  } else {
    row('<b>TikTok — quảng cáo GMV Max</b>', adsTt, dtTt, null, null, 'ads-sum',
      adsTt ? '(tạm: tiền cấn ví trong file tài chính — tải 3 file GMV Max để tách video/LIVE/KOC)' : '(CHƯA CÓ — tải 3 file GMV Max)');
    tiktokNote = 'TikTok: chưa có file GMV Max của kỳ này nên chỉ biết tổng tiền ví bị cấn, chưa tách video / LIVE / KOC / shop. Máy tự tải 3 file này đêm ngày 1 và 15, lỗi thì các đêm sau tự thử lại.';
  }
  row('<b>Shopee — Dịch vụ Hiển thị</b>', adsSp, dtSp, sa ? sa.doanhSo : null, sa ? sa.roas : null, 'ads-sum', `(${nguonAdsSp}${sa && sa.thieuChienDichLe ? ' — file "Chiến dịch nhóm", THIẾU chiến dịch lẻ' : ''})`);
  // Doanh thu QC tổng chỉ hiện khi CẢ HAI sàn đều có số — tháng cũ (chưa có file GMV Max)
  // thì TikTok không có doanh thu QC, cộng một nửa rồi gọi là "tổng" là đánh lừa người đọc.
  const dtQcTt = (ta && Number.isFinite(ta.doanhThu)) ? ta.doanhThu : null;
  const dtQcSp = (sa && !sa.chiPhiNhapTay && Number.isFinite(sa.doanhSo)) ? sa.doanhSo : null;
  const dtQcTong = (dtQcTt !== null && dtQcSp !== null) ? dtQcTt + dtQcSp : null;
  row('<b>TỔNG 2 SÀN</b>', tong, dt, dtQcTong, (dtQcTong && tong) ? dtQcTong / tong : null, 'ads-total');

  // thanh tỷ trọng tiền quảng cáo
  const parts = [];
  if (coTach && ta.noiDung && ta.noiDung.nhom){
    const g = ta.noiDung.nhom;
    const khacVideo = Math.max(0, (ta.video ? ta.video.chiPhiRong : 0) - n(g.videoAff && g.videoAff.chiPhi) - n(g.videoShop && g.videoShop.chiPhi) - n(g.theSP && g.theSP.chiPhi) - n(g.khac && g.khac.chiPhi));
    parts.push({ name: 'TikTok video KOC', v: n(g.videoAff && g.videoAff.chiPhi), c: '#1a1a2e' });
    parts.push({ name: 'TikTok video shop', v: n(g.videoShop && g.videoShop.chiPhi), c: '#6366f1' });
    parts.push({ name: 'TikTok thẻ SP', v: n(g.theSP && g.theSP.chiPhi) + n(g.khac && g.khac.chiPhi) + khacVideo, c: '#a78bfa' });
    parts.push({ name: 'TikTok LIVE', v: ta.live ? n(ta.live.chiPhiRong) : 0, c: '#06b6d4' });
    parts.push({ name: 'TikTok chưa tách', v: n(ta.chiPhiThieuFile), c: '#94a3b8' });
  } else {
    parts.push({ name: 'TikTok', v: adsTt, c: '#1a1a2e' });
  }
  parts.push({ name: 'Shopee', v: adsSp, c: '#f97316' });
  let barHtml = '';
  if (tong > 0){
    const segs = parts.filter(x => x.v > 0).map(x => {
      const p = x.v / tong * 100;
      return `<div style="width:${p.toFixed(1)}%;background:${x.c};${p < 6 ? 'font-size:0;' : ''}" title="${esc(x.name)}: ${fmtPct(x.v / tong, 1)} = ${fmtCompact(x.v)}">${p >= 6 ? fmtPct(x.v / tong, 0) : ''}</div>`;
    }).join('');
    const leg = parts.filter(x => x.v > 0).map(x =>
      `<span><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${x.c};vertical-align:middle;margin-right:3px;"></i>${esc(x.name)} ${fmtCompact(x.v)} (${fmtPct(x.v / tong, 0)})</span>`).join('');
    barHtml = `<div class="stacked-bar" style="margin-top:6px;">${segs}</div><div class="stacked-legend">${leg}</div>`;
  }

  // top KOC đang được bơm quảng cáo
  let kocHtml = '';
  if (ta && ta.noiDung && ta.noiDung.topKoc && ta.noiDung.topKoc.length){
    const trs = ta.noiDung.topKoc.slice(0, 10).map(k => `<tr><td>${esc(k.ten)}</td><td class="num">${fmtInt(k.soVideo)}</td><td class="num">${fmtVND(k.chiPhi)}</td><td class="num">${fmtVND(k.doanhThu)}</td><td class="num">${roiTxt(k.doanhThu && k.chiPhi ? k.doanhThu / k.chiPhi : null)}</td></tr>`).join('');
    kocHtml = `<details style="margin-top:8px;"><summary style="font-size:12px;color:var(--ink-faint);cursor:pointer;">🎬 Top KOC được bơm quảng cáo nhiều nhất (tiền GMV Max rót vào video của họ)</summary>
    <table class="dtable" style="margin-top:6px;"><thead><tr><th>Tài khoản TikTok</th><th style="text-align:right">Video</th><th style="text-align:right">Tiền QC</th><th style="text-align:right">Doanh thu QC</th><th style="text-align:right">ROI</th></tr></thead><tbody>${trs}</tbody></table></details>`;
  }
  // Tình trạng 3 file nguồn của đúng tháng đang xem — nhìn là biết máy đã tải đủ chưa (17/12/2026)
  const fileHtml = (ta && ta.thangThieuFile === undefined) ? `<p style="font-size:12px;color:var(--ink-faint);margin:6px 0 0;">File quảng cáo TikTok của tháng: ${
    [['Creative data (KOC / shop)', ta.noiDung], ['Live campaign data (LIVE)', ta.live], ['Product campaign data (tổng)', ta.video]]
      .map(([ten, co]) => co ? `✓ ${ten}` : `<b style="color:var(--warn);">✗ thiếu ${ten}</b>`).join(' · ')}</p>` : '';
  const gopNote = (ta && ta.thangThieuFile) ? `<p style="font-size:12px;color:var(--warn);margin:6px 0 0;">⚠ ${ta.thangThieuFile} tháng trong kỳ gộp chưa có file GMV Max — phần TikTok của các tháng đó chỉ là số cấn ví, chưa tách video/LIVE.</p>` : '';

  return `
  <div class="card" style="margin-top:12px;">
    <div class="c-title">📣 Quảng cáo 2 sàn <span class="pnl-note">— tiền thật đã chi · TikTok tách video KOC / video shop / thẻ SP / LIVE</span></div>
    ${barHtml}
    <table class="dtable" style="margin-top:10px;"><thead><tr><th>Khoản quảng cáo</th><th style="text-align:right">Chi phí</th><th style="text-align:right">% DT sàn</th><th style="text-align:right">% tổng QC</th><th style="text-align:right">Doanh thu QC mang về</th><th style="text-align:right">ROI</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table>
    <p style="font-size:12px;color:var(--ink-faint);margin:8px 0 0;">${tiktokNote} Shopee: "Doanh thu QC" = Doanh số trong báo cáo Dịch vụ Hiển thị; ROI = ROAS.</p>
    ${fileHtml}
    ${gopNote}
    ${kocHtml}
  </div>`;
}

// ---------- ZONE Tồn kho & cần nhập (mục tuần 4 doc Chuẩn hoá, 21/10/2026) ----------
// Tồn = snapshot API Sapo (inventory-snapshot.json, chạy tools/sync_inventory.py
// để cập nhật); tốc độ bán = SL/ngày của KỲ ĐANG XEM (combo đã tách về SKU con).
// Ngày còn bán = tồn ÷ tốc độ → nhóm màu: HẾT HÀNG / <7 ngày (đỏ) / <14 (vàng)
// / đủ (xanh) / tồn đọng (có tồn nhưng kỳ này không bán được cái nào).
function buildInventoryHtml(res){
  const invData = (typeof window !== 'undefined' ? window.INVENTORY : globalThis.INVENTORY);
  const catalog = (typeof window !== 'undefined' ? window.SKU_CATALOG : globalThis.SKU_CATALOG);
  const costData = (typeof window !== 'undefined' ? window.COST_CATALOG : globalThis.COST_CATALOG);
  const zoneHead = `
  <!-- ZONE 3: TỒN KHO -->
  <div class="zone"><span class="z-num">4</span><span class="z-title">📦 Tồn kho &amp; đặt hàng</span><span class="z-note">tồn Sapo · điểm đặt hàng theo thời gian nhập</span></div>`;
  if (!invData || !invData.inventory || !catalog || !catalog.variants){
    return zoneHead + '<div class="card"><p style="font-size:12.5px;color:var(--ink-faint);margin:0;">Chưa tải được tồn kho (inventory-snapshot.json) hoặc danh mục SKU — kiểm tra 2 file này có được deploy cùng web không.</p></div>';
  }
  // Thời gian nhập hàng (đặt xưởng -> hàng về kho), chủ shop chỉnh được ngay
  // trên zone này (lưu theo máy). Buffer an toàn + số ngày muốn phủ sau khi
  // hàng về cũng vậy. Sheet DonHangSX hiện chỉ có ngày ĐẶT, chưa có ngày VỀ
  // nên chưa tự đo lead time từ dữ liệu được — khi sheet có đủ 2 cột thì nâng cấp.
  // Mặc định theo doc 4.1 + chốt với chủ shop 21/10: hàng về sau ~20 ngày,
  // đệm an toàn 7 ngày, mỗi lần đặt phủ thêm 30 ngày bán.
  let LEAD = 20, BUFFER = 7, COVER = 30;
  try {
    LEAD = Number(localStorage.getItem('svh_lead_time')) || 20;
    BUFFER = Number(localStorage.getItem('svh_lead_buffer')) || 7;
    COVER = Number(localStorage.getItem('svh_cover_days')) || 30;
  } catch (e){}

  const sp = res.skuPerformance;
  const periodDays = (sp && sp.periodDays) ? sp.periodDays : null;
  const normKey = (x) => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const costOf = (baseSku) => {
    if (!costData || !costData.cost) return null;
    const k = normKey(baseSku);
    for (const [kk, v] of Object.entries(costData.cost)) if (normKey(kk) === k) return Number(v);
    return null;
  };
  const variantsByNorm = {};
  for (const [sku, v] of Object.entries(catalog.variants)) variantsByNorm[normKey(sku)] = Object.assign({ sku }, v);
  // Tốc độ bán: ƯU TIÊN sales-velocity.json — SL bán 28 ngày gần nhất lấy thẳng
  // từ đơn trên Sapo (tools/sync_daily.py chạy mỗi sáng, combo đã tách, đã trừ
  // huỷ) — đúng công thức 4.1 và luôn mới; thiếu file thì rơi về tốc độ của kỳ
  // đang xem. Giá bán TB mỗi mẫu vẫn lấy từ kỳ đang xem (velocity không có tiền).
  const vel = (typeof window !== 'undefined' ? window.SALES_VELOCITY : globalThis.SALES_VELOCITY);
  const rate = {};          // 'tên|size' -> sl/ngày
  const giaTBMau = {};      // tên -> doanh thu TB / 1 cái
  if (sp && sp.items && periodDays){
    for (const it of sp.items){
      if (it.doanhThu !== undefined && it.tongSL) giaTBMau[it.ten] = it.doanhThu / it.tongSL;
    }
  }
  let rateSrc;
  if (vel && vel.sold && vel.days){
    for (const [sku, q] of Object.entries(vel.sold)){
      const v = variantsByNorm[normKey(sku)];
      const name = v ? v.name : sku;
      const size = (v && v.size) ? v.size : '(1 size)';
      const k = name + '|' + size;
      rate[k] = (rate[k] || 0) + q / vel.days;
    }
    rateSrc = 'bán ' + fmtInt(vel.days) + ' ngày gần nhất từ Sapo (cập nhật ' + esc(vel.generatedAt || '?') + ', ' + fmtInt(vel.orders || 0) + ' đơn, đã trừ huỷ)';
  } else if (sp && sp.items && periodDays){
    for (const it of sp.items){
      for (const s2 of (it.sizes || [])) rate[it.ten + '|' + s2.size] = s2.sl / periodDays;
    }
    rateSrc = 'kỳ đang xem (' + fmtInt(periodDays) + ' ngày) — chưa có sales-velocity.json';
  } else {
    rateSrc = 'chưa có dữ liệu tốc độ bán';
  }

  // Tổng tồn kho (tất cả sản phẩm) cho KPI chung
  let tongTon = 0, tongGiaTri = 0, giaTriThieu = 0;
  for (const [sku, tonRaw] of Object.entries(invData.inventory)){
    const ton = Math.max(0, tonRaw);
    tongTon += ton;
    const bk = sku.replace(/-(XXXL|3XL|2XL|XXL|XL|S|M|L)$/i, '');
    const uc = costOf(bk);
    if (uc !== null) tongGiaTri += ton * uc; else if (ton > 0) giaTriThieu += ton;
  }
  let cogsNgay = null;
  if (vel && vel.sold && vel.days){
    let cogs28 = 0;
    for (const [sku, q] of Object.entries(vel.sold)){
      const u = costOf(String(sku).replace(/-(XXXL|3XL|2XL|XXL|XL|S|M|L)$/i, ''));
      if (u !== null) cogs28 += u * q;
    }
    if (cogs28) cogsNgay = cogs28 / vel.days;
  }
  if (cogsNgay === null){
    const cogsKy = res.pnl && res.pnl.giaVonHangBan;
    cogsNgay = (cogsKy && periodDays) ? cogsKy / periodDays : null;
  }
  const ngayQuayHet = (cogsNgay && tongGiaTri) ? tongGiaTri / cogsNgay : null;

  // === QUẦN LÔNG: tính PER-SIZE (không gom theo mẫu) ===
  const _sizeOrd = { S: 1, M: 2, L: 3, XL: 4, XXL: 5, '2XL': 5, XXXL: 6, '3XL': 6 };
  const clMap = new Map();
  for (const [sku, tonRaw] of Object.entries(invData.inventory)){
    const bk = sku.replace(/-(XXXL|3XL|2XL|XXL|XL|S|M|L)$/i, '');
    if (!/^CL\d/i.test(bk)) continue;
    const nk = normKey(sku), v = variantsByNorm[nk];
    clMap.set(nk, { baseSku: bk, name: v ? v.name : sku, size: (v && v.size) || '?', ton: Math.max(0, tonRaw) });
  }
  if (vel && vel.sold) for (const sku of Object.keys(vel.sold)){
    const bk = sku.replace(/-(XXXL|3XL|2XL|XXL|XL|S|M|L)$/i, '');
    if (!/^CL\d/i.test(bk)) continue;
    const nk = normKey(sku);
    if (clMap.has(nk)) continue;
    const v = variantsByNorm[nk];
    clMap.set(nk, { baseSku: bk, name: v ? v.name : sku, size: (v && v.size) || '?', ton: 0 });
  }
  const clRows = [];
  let clMatNgay = 0;
  for (const d of clMap.values()){
    let r = rate[d.name + '|' + d.size] || 0;
    if (!r) r = rate[d.name + '|(1 size)'] || rate[d.name + '|(không rõ size)'] || 0;
    const ngayCon = r > 0 ? d.ton / r : null;
    const uc = costOf(d.baseSku);
    const giaTri = uc !== null ? d.ton * uc : null;
    const giaTB = giaTBMau[d.name] || null;
    const matNgay = (d.ton <= 0 && r > 0 && giaTB) ? r * giaTB : 0;
    clMatNgay += matNgay;
    const can = r > 0 ? Math.max(0, Math.ceil(r * (LEAD + BUFFER + COVER) - d.ton)) : 0;
    let nhom, nhomOrder;
    if (r <= 0 && d.ton > 0){ nhom = 'TỒN ĐỌNG'; nhomOrder = 4; }
    else if (r <= 0){ continue; }
    else if (ngayCon <= LEAD){ nhom = 'ĐẶT NGAY'; nhomOrder = 1; }
    else if (ngayCon <= LEAD + BUFFER + 7){ nhom = 'ĐẶT TUẦN NÀY'; nhomOrder = 2; }
    else { nhom = 'ỔN'; nhomOrder = 3; }
    const conNgay = ngayCon !== null ? ngayCon - LEAD : null;
    clRows.push({ ...d, banNgay: r, ngayCon, giaTri, matNgay, goiY: can, nhom, nhomOrder, conNgay });
  }
  clRows.sort((a, b) => (a.nhomOrder - b.nhomOrder)
    || (b.matNgay - a.matNgay)
    || ((a.ngayCon ?? 1e9) - (b.ngayCon ?? 1e9))
    || a.baseSku.localeCompare(b.baseSku)
    || ((_sizeOrd[a.size] || 9) - (_sizeOrd[b.size] || 9)));
  const clDatNgay = clRows.filter(r => r.nhomOrder === 1);
  const clDatTuan = clRows.filter(r => r.nhomOrder === 2);
  const clOn = clRows.filter(r => r.nhomOrder === 3);
  const clTonDong = clRows.filter(r => r.nhomOrder === 4);

  const nhomCls = { 'ĐẶT NGAY': 'inv-do', 'ĐẶT TUẦN NÀY': 'inv-vang', 'ỔN': 'inv-xanh', 'TỒN ĐỌNG': 'inv-xam' };
  const urgTxt = (r) => {
    if (r.nhom === 'ĐẶT NGAY') return r.conNgay !== null && r.conNgay < 0 ? ' (trễ ' + fmtInt(Math.abs(Math.ceil(r.conNgay))) + 'ng)' : '';
    if (r.nhom === 'ĐẶT TUẦN NÀY') return r.conNgay !== null ? ' (còn ' + fmtInt(Math.ceil(r.conNgay)) + 'ng)' : '';
    return '';
  };
  const clRowHtml = (r, i, arr) => {
    const showMa = i === 0 || arr[i - 1].baseSku !== r.baseSku;
    return `<tr class="${showMa && i > 0 ? 'inv-group-start' : ''}">
    <td>${showMa ? '<b>' + esc(r.baseSku) + '</b><br><span class="inv-mname">' + esc(r.name) + '</span>' : ''}</td>
    <td><b>${esc(r.size)}</b></td>
    <td class="num">${fmtInt(r.ton)}</td>
    <td class="num">${r.banNgay.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</td>
    <td class="num"><b>${r.ngayCon === null ? '—' : (r.ngayCon >= 365 ? '365+' : fmtInt(Math.floor(r.ngayCon)))}</b></td>
    <td class="num">${r.goiY > 0 ? '<b>' + fmtInt(r.goiY) + '</b>' : '—'}</td>
    <td><span class="inv-badge ${nhomCls[r.nhom]}">${r.nhom}${urgTxt(r)}</span></td></tr>`;
  };
  const clThead = '<thead><tr><th>Mã</th><th>Size</th><th style="text-align:right">Tồn</th><th style="text-align:right">Bán/ngày</th><th style="text-align:right">Còn (ngày)</th><th style="text-align:right">SL đặt</th><th>Trạng thái</th></tr></thead>';
  const clTbl = (list) => list.length ? `<table class="dtable">${clThead}<tbody>${list.map(clRowHtml).join('')}</tbody></table>` : '';

  return `${zoneHead}
  <div class="kpi-row">
    <div class="kpi-tile"><div class="k-label">Tồn kho hiện tại</div><div class="k-value">${fmtInt(tongTon)}</div><div class="k-sub">cái · ${fmtCompact(tongGiaTri)} giá vốn${giaTriThieu ? ' (+' + fmtInt(giaTriThieu) + ' cái chưa có giá vốn)' : ''} — Sapo lúc ${esc(invData.generatedAt || '?')}</div></div>
    <div class="kpi-tile"><div class="k-label">Vòng quay tồn kho</div><div class="k-value">${ngayQuayHet === null ? '—' : (30 / ngayQuayHet).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' vòng/tháng'}</div><div class="k-sub">${ngayQuayHet === null ? 'cần giá vốn + kỳ có bán hàng' : 'quay hết 1 vòng ≈ ' + fmtInt(ngayQuayHet) + ' ngày'}</div></div>
    <div class="kpi-tile"><div class="k-label">Mất vì hết hàng</div><div class="k-value">${clMatNgay ? '~' + fmtCompact(clMatNgay * 30) : '0'}</div><div class="k-sub">${clMatNgay ? fmtVND(Math.round(clMatNgay)) + '/ngày · size hết hàng nhưng vẫn có khách mua' : 'không size nào đang hết hàng'}</div></div>
    <div class="kpi-tile"><div class="k-label">Cần đặt (quần lông)</div><div class="k-value">${fmtInt(clDatNgay.length)} size</div><div class="k-sub">ĐẶT NGAY · +${fmtInt(clDatTuan.length)} size đặt tuần này · tổng ${fmtInt(clRows.length)} size</div></div>
  </div>
  <div class="card" style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
    <span style="font-size:12.5px; font-weight:600;">Thông số đặt hàng:</span>
    <label class="inv-cfg">Hàng về sau khi đặt <input type="number" id="inv-lead" min="1" max="120" value="${LEAD}"> ngày</label>
    <label class="inv-cfg">+ dự phòng <input type="number" id="inv-buffer" min="0" max="30" value="${BUFFER}"> ngày</label>
    <label class="inv-cfg">đặt đủ bán thêm <input type="number" id="inv-cover" min="7" max="120" value="${COVER}"> ngày</label>
    <button class="btn-primary" id="inv-apply" style="padding:7px 14px;">Áp dụng</button>
    <span style="font-size:11.5px;color:var(--ink-faint);">"ĐẶT NGAY" = tồn < ${fmtInt(LEAD)} ngày bán. Tốc độ: ${rateSrc}.</span>
  </div>
  ${clDatNgay.length || clDatTuan.length
    ? `<div class="sub-label">Cần đặt hàng <span style="text-transform:none;font-weight:400;">— ${fmtInt(clDatNgay.length + clDatTuan.length)} size quần lông</span></div>${clTbl([...clDatNgay, ...clDatTuan])}`
    : '<div class="card"><p style="margin:0;font-size:12.5px;color:var(--good);">✓ Không size quần lông nào tới điểm đặt hàng.</p></div>'}
  ${clOn.length ? `<details class="inv-details"><summary>Đủ hàng (${clOn.length} size quần lông)</summary>${clTbl(clOn)}</details>` : ''}
  ${clTonDong.length ? `<details class="inv-details"><summary>Tồn đọng — không bán được (${clTonDong.length} size, ${fmtVND(clTonDong.reduce((s2, r) => s2 + (r.giaTri || 0), 0))} vốn nằm im)</summary>${clTbl(clTonDong)}</details>` : ''}`;
}

// ---------- Card "Gói hoàn phí vận chuyển — nên đăng ký không?" ----------
// Dựng 21/10/2026, CHUẨN LẠI 24/12/2026 theo điều khoản thật của 2 gói (đọc trên
// Seller Center — xem .claude/shared/goi-hoan-phi-van-chuyen.md). Câu hỏi chủ shop
// cần trả lời: "có nên mua gói hay không". So 2 phương án trên CÙNG một kỳ:
//   không gói = shop tự chịu toàn bộ ship hoàn/huỷ (o.tuTra)
//   có gói    = phí gói + phần ship hoàn gói KHÔNG trả lại (o.coGoi)
// Phí gói của CẢ 2 sàn thu trên mọi đơn ĐÃ BÀN GIAO cho đơn vị vận chuyển (kể cả
// đơn sau đó hoàn/huỷ, không trả lại phí) — KHÔNG phải chỉ đơn hoàn thành như
// bản cũ → dùng số đơn QUYẾT TOÁN trong file tài chính (cùng tập đơn với tiền
// ship hoàn); tháng lưu bằng công thức cũ thì rơi về "đơn đã gửi đi"/hoàn thành.
//   Shopee PiShip: 2.700đ/đơn, hoàn TOÀN BỘ phí ship trả hàng (đơn trả hàng/hoàn
//     tiền + đơn giao không thành công).
//   TikTok "Hoàn phí vận chuyển": 2.952đ/đơn (giá gốc 3.690đ), hoàn ship chiều
//     đi + ship trả hàng nhưng TỐI ĐA 40.000đ/đơn.
// Kỳ nào file tài chính đã có phí gói thật (đang dùng gói) thì "có gói" là SỐ
// THẬT: ship hoàn + phí gói − tiền gói hoàn lại.
function packCardHtml(o){
  const chenh = o.tuTra - o.coGoi;          // >0 = dùng gói rẻ hơn
  const nen = chenh > 0;
  const deXuat = o.dangDungGoi
    ? (nen ? 'NÊN GIỮ — gói đang tiết kiệm ' + fmtVND(chenh) + ' kỳ này'
           : 'NÊN HUỶ — gói đang làm shop tốn thêm ' + fmtVND(-chenh) + ' kỳ này')
    : (nen ? 'NÊN ĐĂNG KÝ — tiết kiệm ~' + fmtVND(chenh) + ' kỳ này'
           : 'KHÔNG NÊN — tốn thêm ~' + fmtVND(-chenh) + ' kỳ này');
  return `
  <div class="card single"><div class="c-title"><span class="plat ${o.cls}"><i></i>${o.ten}</span> — ${o.tenGoi}</div>
    ${o.coDuLieu ? `
    <div class="pnl-row"><span class="pnl-label">1. KHÔNG dùng gói: shop tự trả ship hoàn/huỷ <span class="pnl-note">${o.ghiChu1}</span></span><span class="pnl-value">${fmtVND(o.tuTra)}</span></div>
    <div class="pnl-row"><span class="pnl-label">2. ${o.dangDungGoi ? 'CÓ gói (đang dùng kỳ này)' : 'CÓ gói (ước tính)'} <span class="pnl-note">${o.ghiChu2}</span></span><span class="pnl-value">${fmtVND(o.coGoi)}</span></div>
    <div class="pnl-row total"><span class="pnl-label">3. ĐỀ XUẤT</span><span class="pnl-value" style="color:${nen ? 'var(--good)' : 'var(--warn)'};white-space:normal;text-align:right;">${deXuat}</span></div>
    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:8px;">
      <label class="inv-cfg">Giá gói <input type="number" id="pack-gia-${o.key}" min="0" value="${o.giaGoi}"> đ/đơn</label>
      <button class="btn-secondary pack-apply" style="padding:5px 12px;">Áp dụng</button>
    </div>
    <div class="c-sub" style="margin-top:6px;">${o.giaNote}</div>`
    : '<p style="font-size:12px;color:var(--ink-faint);margin:0;">Tháng này lưu bằng công thức cũ — bấm "🔄 Cập nhật lại lịch sử" để có số phí vận chuyển hoàn/huỷ.</p>'}
  </div>`;
}

// Giá gói mặc định = giá đọc trên Seller Center 24/12/2026. TikTok dùng khoá lưu
// MỚI (svh_pack_tt_v2): khoá cũ có thể còn giữ 3.000đ — con số tạm thời trước khi
// có giá thật — nên không đọc lại nữa.
const PACK_GIA_SP_MAC_DINH = 2700, PACK_GIA_TT_MAC_DINH = 2952;
function buildShipRefundPackHtml(res){
  const s2 = res.shopee || {}, t2 = res.tiktok || {};
  let giaSp = PACK_GIA_SP_MAC_DINH, giaTt = PACK_GIA_TT_MAC_DINH;
  try {
    giaSp = Number(localStorage.getItem('svh_pack_sp')) || PACK_GIA_SP_MAC_DINH;
    giaTt = Number(localStorage.getItem('svh_pack_tt_v2')) || PACK_GIA_TT_MAC_DINH;
  } catch (e){}
  // Số đơn bị tính phí gói = đơn đã bàn giao cho đơn vị vận chuyển.
  const donTinhPhi = (p) => {
    if (p.shipHoan && Number(p.shipHoan.soDonQuyetToan) > 0) return { so: Number(p.shipHoan.soDonQuyetToan), ten: 'đơn sàn quyết toán trong kỳ' };
    if (p.daGui !== null && p.daGui !== undefined) return { so: Number(p.daGui) || 0, ten: 'đơn đã giao cho đơn vị vận chuyển' };
    return { so: Number(p.hoanThanh) || 0, ten: 'đơn hoàn thành (kỳ này chưa có số đơn đã gửi đi nên phí gói đang thấp hơn thật)' };
  };

  // --- Shopee: file Income tách sẵn 2 loại ship hoàn + chính phí gói PiShip.
  const sh = s2.shipHoan;
  const spDaTra = sh
    ? (Number(sh.traHang) || 0) + (Number(sh.giaoKhongTC) || 0)
    : (s2.phiSanChiTiet && Number(s2.phiSanChiTiet['Phí vận chuyển trả hàng'])) || 0;
  const spDungGoi = !!(sh && Number(sh.goiPhi) > 0);
  const spGoiPhi = spDungGoi ? Number(sh.goiPhi) || 0 : 0;
  const spGoiHoan = spDungGoi ? Number(sh.goiHoan) || 0 : 0;
  const spDon = donTinhPhi(s2);
  const spCard = packCardHtml({
    ten: 'Shopee', cls: 'shopee', key: 'sp', tenGoi: 'gói PiShip',
    coDuLieu: !!(sh || s2.phiSanChiTiet), dangDungGoi: spDungGoi,
    tuTra: spDaTra,
    coGoi: spDungGoi ? spDaTra + spGoiPhi - spGoiHoan : spDon.so * giaSp,
    giaGoi: giaSp,
    giaNote: 'Giá trên Kênh Người Bán 24/12/2026: 2.700đ/đơn đã giao cho đơn vị vận chuyển, hoàn toàn bộ ship trả hàng.',
    ghiChu1: sh
      ? `(đơn trả hàng/hoàn tiền ${fmtVND(Number(sh.traHang) || 0)} + đơn giao không thành công ${fmtVND(Number(sh.giaoKhongTC) || 0)})`
      : '(cột "Phí vận chuyển trả hàng" file Income)',
    ghiChu2: spDungGoi
      ? `(ship hoàn ${fmtVND(spDaTra)} + phí PiShip thật ${fmtVND(spGoiPhi)} − PiShip hoàn lại ${fmtVND(spGoiHoan)})`
      : `(phí gói: ${fmtInt(spDon.so)} ${spDon.ten} × ${fmtInt(giaSp)}đ; gói hoàn toàn bộ ship trả hàng nên shop chỉ còn trả phí gói)`,
  });

  // --- TikTok: ship hoàn/huỷ = ship của đơn CÓ HOÀN TIỀN (cột "Phí vận chuyển
  // của người bán" đã gồm ship trả hàng → KHÔNG cộng thêm traHang như bản cũ, cộng
  // là đếm 2 lần) + ship của đơn GIAO KHÔNG THÀNH CÔNG (bổ sung 24/12/2026).
  const th = t2.shipHoan;
  const ttKhongTC = th ? (Number(th.giaoKhongTC) || 0) : 0;
  const ttDaTra = th
    ? (Number(th.shipShopChiu) || 0) + ttKhongTC
    : (t2.phiSanChiTiet && Number(t2.phiSanChiTiet['Phí vận chuyển trả hàng'])) || 0;
  const ttCoSoMoi = !!(th && th.duocHoanToiDa !== undefined && th.duocHoanToiDa !== null);
  const ttDungGoi = !!(th && Number(th.goiPhi) > 0);
  const ttGoiPhi = ttDungGoi ? Number(th.goiPhi) || 0 : 0;
  const ttGoiHoan = ttDungGoi ? Number(th.goiHoan) || 0 : 0;
  // Tháng lưu bằng công thức cũ chưa có số "gói hoàn tối đa" → coi như hoàn hết.
  const ttHoanToiDa = ttCoSoMoi ? Math.min(ttDaTra, Number(th.duocHoanToiDa) || 0) : ttDaTra;
  const ttDon = donTinhPhi(t2);
  const ttPhiGoiUoc = ttDon.so * giaTt;
  const ttCard = packCardHtml({
    ten: 'TikTok', cls: 'tiktok', key: 'tt', tenGoi: 'gói Hoàn phí vận chuyển',
    coDuLieu: !!(th || t2.phiSanChiTiet), dangDungGoi: ttDungGoi,
    tuTra: ttDaTra,
    coGoi: ttDungGoi ? ttDaTra + ttGoiPhi - ttGoiHoan : ttPhiGoiUoc + (ttDaTra - ttHoanToiDa),
    giaGoi: giaTt,
    giaNote: 'Giá trên Seller Center 24/12/2026: 2.952đ/đơn đã giao cho đơn vị vận chuyển (giá gốc 3.690đ), hoàn tối đa 40.000đ/đơn.',
    ghiChu1: th
      ? `(đơn trả hàng/hoàn tiền ${fmtVND(Number(th.shipShopChiu) || 0)}, trong đó ship trả hàng ${fmtVND(Number(th.traHang) || 0)}`
        + (ttCoSoMoi ? ` + ${fmtInt(Number(th.soDonKhongTC) || 0)} đơn giao không thành công ${fmtVND(ttKhongTC)})`
                     : ') — tháng lưu bằng công thức cũ, CHƯA gồm ship của đơn giao không thành công; bấm "🔄 Cập nhật lại lịch sử"')
      : '(tháng cũ: chỉ có cột "Phí vận chuyển trả hàng thực tế")',
    ghiChu2: ttDungGoi
      ? `(ship hoàn ${fmtVND(ttDaTra)} + phí gói thật ${fmtVND(ttGoiPhi)} − gói hoàn lại ${fmtVND(ttGoiHoan)})`
      : `(phí gói: ${fmtInt(ttDon.so)} ${ttDon.ten} × ${fmtInt(giaTt)}đ = ${fmtVND(ttPhiGoiUoc)}; gói hoàn lại nhiều nhất ${fmtVND(ttHoanToiDa)}`
        + (ttDaTra - ttHoanToiDa >= 1 ? `, phần vượt trần 40.000đ/đơn shop vẫn chịu ${fmtVND(ttDaTra - ttHoanToiDa)})` : ')'),
  });
  return spCard + ttCard;
}

// ---------- Zone "Hiệu quả sàn": Slove / Tlove / Voucher extra (chuẩn lại 24/12/2026) ----------
// Chủ shop chốt 24/12/2026: Slove/Tlove = TỔNG tiền sàn chi ra cho khách của shop
// (mã giảm giá, trợ giá, trợ phí vận chuyển) ÷ TỔNG phí sàn shop trả cho sàn —
// đúng con số "Tổng chi phí sàn" ở các zone trên. Mốc xanh/đỏ giữ 1,0.
// prev = { label, nhanh4, voucherXtra } của tháng liền trước (init.js nạp khi
// xem 1 tháng đã lưu); chỉ so khi CẢ 2 tháng cùng công thức (nhanh4.v === 2).
function hqsSoSanhHtml(cur, n4, prev, key){
  if (!prev || !prev.nhanh4) return '';
  const pv = prev.nhanh4[key];
  if (pv === null || pv === undefined || cur === null || cur === undefined) return '';
  if (n4.v !== 2 || prev.nhanh4.v !== 2){
    return `<div class="c-sub" style="margin-top:6px;">Chưa so được với ${esc(prev.label)}: 2 tháng đang khác công thức — bấm "🔄 Cập nhật lại lịch sử".</div>`;
  }
  const d = cur - pv;
  const ngang = Math.abs(d) < 0.005;
  const mau = ngang ? 'var(--ink-faint)' : (d > 0 ? 'var(--good)' : 'var(--warn)');
  return `<div class="c-sub" style="margin-top:6px;"><b style="color:${mau};">${ngang ? '＝ ngang' : (d > 0 ? '▲ +' : '▼ ') + fmtRatio(d)}</b> so với ${esc(prev.label)} (${fmtRatio(pv)})</div>`;
}
function hqsDong(ten, v, cls){
  return `<div class="pnl-row${cls ? ' ' + cls : ''}"><span class="pnl-label">${ten}</span><span class="pnl-value">${fmtVND(v)}</span></div>`;
}
function hqsTyLeCardHtml(o){
  // Chỉ bóc từng khoản khi cả kỳ đã tính bằng công thức mới (kỳ gộp lẫn tháng cũ
  // thì sanChi chỉ có của vài tháng, đem hiện cạnh phí sàn cả kỳ là lệch).
  const p = o.plat || {}, sc = (o.v2 && p.sanChi) || null;
  const ok = o.ratio >= 1;
  let chiTiet;
  if (sc){
    chiTiet = o.dong(sc).filter(Boolean).join('')
      + hqsDong('Sàn chi ra', Number(sc.tong) || 0, 'total')
      + hqsDong('Phí sàn shop trả', Number(p.phiSan) || 0);
  } else {
    chiTiet = hqsDong('Sàn chi ra (theo công thức cũ)', Number(p.troGia) || 0)
      + hqsDong('Phí sàn shop trả', Number(p.phiSan) || 0)
      + '<div class="c-sub" style="margin-top:6px;">Kỳ này lưu bằng công thức cũ nên chưa bóc được từng khoản và chưa so được với tháng trước — bấm "🔄 Cập nhật lại lịch sử".</div>';
  }
  return `<div class="card single"><div class="c-title">${o.tieuDe}</div>
      <div class="c-row"><span class="val">${fmtRatio(o.ratio)}</span><span class="pill ${ok ? 'good' : 'warn'}"><span class="dot"></span>${ok ? 'sàn chi ≥ phí sàn thu' : 'sàn chi < phí sàn thu'}</span></div>
      <div class="c-sub" style="margin-bottom:6px;">Sàn chi ra cho khách của shop ÷ Phí sàn shop trả — sàn thu 1đ phí thì chi lại ${fmtRatio(o.ratio)}đ</div>
      ${chiTiet}
      ${sc ? (o.soSanh || '') : ''}</div>`;
}
function hqsVoucherCardHtml(res, n4, prev){
  const vx = res.voucherXtra || null;
  const phi = vx ? vx.phi : (res.raw ? res.raw.voucherXtraTotal : null);
  const sanChi = vx ? vx.sanChi : (res.raw ? res.raw.shopeeTroGia : null);
  const coSanChi = sanChi !== null && sanChi !== undefined;
  const tyLe = (vx && vx.giaHang > 0 && coSanChi) ? sanChi / vx.giaHang : null;
  const tieuDe = '<div class="c-title">Voucher extra — Shopee</div>';
  const dongVoucher = (ten) => coSanChi
    ? `<div class="pnl-row"><span class="pnl-label">${ten}${tyLe !== null ? ` <span class="pnl-note">(${fmtPct(tyLe)} giá hàng)</span>` : ''}</span><span class="pnl-value">${fmtVND(sanChi)}</span></div>` : '';
  if (phi !== null && phi !== undefined && !(phi > 0)){
    return `<div class="card single">${tieuDe}
      <div class="c-row"><span class="val">—</span><span class="pill proc"><span class="dot"></span>không đăng ký gói</span></div>
      <div class="c-sub" style="margin-bottom:6px;">Kỳ này shop không trả phí Voucher Xtra nên chưa có gì để chấm. Đăng ký lại là thẻ tự chạy: voucher Shopee chi ÷ phí gói.</div>
      ${dongVoucher('Không có gói, Shopee vẫn tự chi voucher')}
      ${coSanChi ? '<div class="c-sub" style="margin-top:6px;">Đây là mốc nền: sau khi đăng ký, voucher Shopee chi phải tăng thêm nhiều hơn phí gói thì gói mới có lời.</div>' : ''}</div>`;
  }
  if (n4.voucherExtra === null || n4.voucherExtra === undefined){
    return `<div class="card single">${tieuDe}<div class="c-row"><span class="val">—</span></div>
      <div class="c-sub">Chưa đủ dữ liệu — cần file Income và file "tất cả đơn hàng" của Shopee.</div></div>`;
  }
  const ok = n4.voucherExtra >= 1;
  return `<div class="card single">${tieuDe}
      <div class="c-row"><span class="val">${fmtRatio(n4.voucherExtra)}</span><span class="pill ${ok ? 'good' : 'warn'}"><span class="dot"></span>${ok ? 'voucher sàn chi ≥ phí gói' : 'voucher sàn chi < phí gói'}</span></div>
      <div class="c-sub" style="margin-bottom:6px;">Voucher Shopee chi cho khách của shop ÷ Phí gói Voucher Xtra — trả 1đ phí gói thì Shopee chi ${fmtRatio(n4.voucherExtra)}đ voucher</div>
      ${dongVoucher('Voucher Shopee chi')}
      ${hqsDong('Phí gói Voucher Xtra shop trả', Number(phi) || 0)}
      ${hqsSoSanhHtml(n4.voucherExtra, n4, prev, 'voucherExtra')}</div>`;
}
function buildHieuQuaSanHtml(res, opts){
  const n4 = res.nhanh4 || {}, s = res.shopee || {}, t = res.tiktok || {};
  const prev = (opts && opts.prev) || null;
  const slove = hqsTyLeCardHtml({
    tieuDe: 'Slove — Shopee', ratio: Number(n4.slove) || 0, plat: s, v2: n4.v === 2,
    dong: (sc) => [
      hqsDong(`Mã giảm giá của Shopee <span class="pnl-note">(khớp ${fmtInt(sc.donKhop || 0)}/${fmtInt(sc.donQuyetToan || 0)} đơn quyết toán${(sc.donKhop || 0) < (sc.donQuyetToan || 0) ? ', số đơn còn lại ước theo tỷ lệ' : ''})</span>`, Number(sc.voucher) || 0),
      hqsDong('Shopee trợ phí vận chuyển', Number(sc.ship) || 0),
      Number(sc.troGiaSP) > 0 ? hqsDong('Shopee trợ giá sản phẩm', Number(sc.troGiaSP)) : '',
    ],
    soSanh: hqsSoSanhHtml(n4.slove, n4, prev, 'slove'),
  });
  const tlove = hqsTyLeCardHtml({
    tieuDe: 'Tlove — TikTok', ratio: Number(n4.tlove) || 0, plat: t, v2: n4.v === 2,
    dong: (sc) => [
      hqsDong('Giảm giá của nền tảng <span class="pnl-note">(voucher, flash deal, trợ giá do TikTok trả)</span>', Number(sc.giamGia) || 0),
      hqsDong('TikTok trợ phí vận chuyển', Number(sc.ship) || 0),
      Number(sc.troCap) > 0 ? hqsDong('Trợ cấp giao không thành công / trợ giá vận chuyển', Number(sc.troCap)) : '',
    ],
    soSanh: hqsSoSanhHtml(n4.tlove, n4, prev, 'tlove'),
  });
  return `
  <div class="zone"><span class="z-num">6</span><span class="z-title">Hiệu quả sàn</span><span class="z-note">tính trên các đơn sàn đã quyết toán trong kỳ — số cố định cả kỳ</span></div>
  <div class="grid cols-3">
    ${slove}
    ${tlove}
    ${hqsVoucherCardHtml(res, n4, prev)}
  </div>
  <div class="sub-label" style="margin-top:14px;">Có nên mua gói hoàn phí vận chuyển? <span style="text-transform:none;font-weight:400;">— so tiền ship hoàn/huỷ shop đang tự trả với tiền phải trả nếu mua gói</span></div>
  <div class="grid cols-2">
    ${buildShipRefundPackHtml(res)}
  </div>`;
}

// ---------- render ----------
function render(res, opts){
  opts = opts || {};
  const label = opts.label || (fmtDateVN(res.minDate) + ' – ' + fmtDateVN(res.maxDate));
  const s = res.shopee, t = res.tiktok, g = res.tong, n4 = res.nhanh4;

  const pill = (ok, okText, warnText) => ok
    ? `<span class="pill good"><span class="dot"></span>${okText}</span>`
    : `<span class="pill warn"><span class="dot"></span>${warnText}</span>`;

  const _reasonVi = {
    'item too big or too small': 'Size không vừa',
    'change of mind': 'Đổi ý',
    "product doesn't match description": 'Khác với mô tả',
    'item not as described': 'Khác với mô tả',
    'wrong product sent': 'Gửi sai sản phẩm',
    'received wrong item': 'Gửi sai sản phẩm',
    'ordered wrong size': 'Đặt sai size',
    'refund only': 'Chỉ hoàn tiền',
    'item is defective': 'Hàng lỗi',
    'item broken on arrival': 'Hàng lỗi',
    'missing item': 'Thiếu hàng',
    'item damaged during delivery': 'Hỏng khi vận chuyển',
    'package damaged': 'Hỏng khi vận chuyển',
    'out of delivery area': 'Ngoài vùng giao hàng',
    'buyer no show': 'Không liên lạc được',
    'cash not prepared': 'Chưa chuẩn bị tiền',
    'request by seller': 'Shop yêu cầu huỷ',
    'seller requested': 'Shop yêu cầu huỷ',
    'no longer needed': 'Không còn nhu cầu',
    'found a better price': 'Có giá tốt hơn',
    'duplicate order': 'Đặt trùng đơn',
    'delivery too slow': 'Giao quá lâu',
    'wrong address': 'Sai địa chỉ',
    'payment issue': 'Lỗi thanh toán',
    'out of stock': 'Hết hàng',
    'failed delivery': 'Giao thất bại',
    'delivery failed': 'Giao thất bại',
    'incorrect color/size': 'Sai màu/size',
  };
  function _cleanReason(r){
    const lo = r.toLowerCase().trim();
    if (_reasonVi[lo]) return _reasonVi[lo];
    let c = r.replace(/^Hủy bởi người mua\s+lí do là:\s*/i, '');
    c = c.replace(/^Tự động hủy bởi hệ thống \S+\s+lí do là:\s*/i, '');
    c = c.replace(/^Hủy bởi hệ thống\s+lí do là:\s*/i, '');
    c = c.replace(/^Hủy bởi người bán\s+lí do là:\s*/i, '');
    c = c.trim();
    const lo2 = c.toLowerCase();
    if (_reasonVi[lo2]) return _reasonVi[lo2];
    return c;
  }
  function buildReasonBarsHtml(rows, excludePatterns){
    if (!rows || !rows.length) return '<div style="font-size:12px;color:var(--ink-faint);">Không có dữ liệu.</div>';
    let filtered = rows;
    if (excludePatterns) filtered = rows.filter(r => !excludePatterns.some(p => r.reason.toLowerCase().includes(p)));
    if (!filtered.length) return '<div style="font-size:12px;color:var(--ink-faint);">Không có dữ liệu.</div>';
    const merged = {};
    for (const r of filtered){
      const reason = _cleanReason(r.reason);
      const key = reason.toLowerCase();
      if (!merged[key]) merged[key] = { reason, sp: 0, tt: 0 };
      if (r.platform === 'Shopee') merged[key].sp += r.count;
      else merged[key].tt += r.count;
    }
    const items = Object.values(merged).map(m => ({ ...m, total: m.sp + m.tt })).sort((a,b) => b.total - a.total).slice(0, 12);
    const maxCount = Math.max(1, ...items.map(r => r.total));
    const total = items.reduce((s, r) => s + r.total, 0);
    return `<div class="reason-bars">${items.map(r => {
      const pct = Math.max(8, Math.round(r.total / maxCount * 100));
      const tipParts = [];
      if (r.sp) tipParts.push('Shopee ' + r.sp);
      if (r.tt) tipParts.push('TikTok ' + r.tt);
      const tip = r.reason + ': ' + r.total + ' (' + tipParts.join(', ') + ')';
      const spW = r.total ? (r.sp / r.total * 100) : 0;
      const barInner = (r.sp && r.tt)
        ? `<div class="rb-seg" style="width:${spW.toFixed(0)}%;background:var(--shopee);"></div><div class="rb-seg" style="width:${(100-spW).toFixed(0)}%;background:var(--tiktok);"></div>`
        : `<div class="rb-seg" style="width:100%;background:${r.sp ? 'var(--shopee)' : 'var(--tiktok)'};"></div>`;
      const pctOfTotal = total ? Math.round(r.total / total * 100) : 0;
      return `<div class="reason-row" title="${esc(tip)}"><span class="reason-name">${esc(r.reason)}</span><div class="reason-bar-wrap"><div class="rb-track" style="width:${pct}%;">${barInner}</div><span class="rb-count">${r.total}</span><span class="rb-pct">${pctOfTotal}%</span></div></div>`;
    }).join('')}</div>`;
  }

  // channel donut
  let channelHtml = '<p style="font-size:12px;color:var(--ink-faint);">Chưa tải file Shop Stats (file thứ 8) nên chưa có số liệu kênh.</p>';
  if (res.kenh){
    const k = res.kenh;
    const parts = [
      { name: 'Thẻ sản phẩm', v: k.theSanPham, c: 'var(--p1)' },
      { name: 'Video', v: k.video, c: 'var(--p2)' },
      { name: 'Tiếp thị liên kết', v: k.tiepThiLienKet, c: 'var(--p3)' },
      { name: 'Livestream', v: k.livestream, c: null },
    ];
    let acc = 0;
    const stops = [];
    for (const p of parts){
      if (!p.c || p.v <= 0) continue;
      const pct = k.total ? p.v / k.total * 100 : 0;
      stops.push(`${p.c} ${acc.toFixed(1)}% ${(acc+pct).toFixed(1)}%`);
      acc += pct;
    }
    const legendRows = parts.map(p => {
      const pct = k.total ? p.v / k.total : 0;
      const muted = (!p.c || p.v <= 0) ? ' muted' : '';
      const dotColor = p.c || 'var(--line-strong)';
      return `<div class="dl-row${muted}"><i style="background:${dotColor}"></i><span class="dl-name">${p.name}</span><span class="dl-pct">${fmtPct(pct, 1)}</span></div>`;
    }).join('');
    channelHtml = `<div class="donut-body">
      <div class="donut-ring" style="background:conic-gradient(${stops.join(', ')})">
        <div class="donut-center"><span class="d-val">${fmtCompact(k.total)}</span><span class="d-lbl">tổng doanh số</span></div>
      </div>
      <div class="donut-legend">${legendRows}</div>
    </div>`;
  }


  // Lãi ròng cho Zone 1
  let z1LaiRongHtml = '';
  if (res.pnl){
    const _cp = res.chiPhiVanHanh || {};
    const _cpKeys = ['luongKho','luongLive','vatTu','adsKhac','khac'];
    const _cpTong = _cpKeys.reduce((sum, k) => sum + (Number(_cp[k]) || 0), 0);
    const _coCP = _cpKeys.some(k => _cp[k] !== undefined && _cp[k] !== null);
    const _lr = (res.pnl.laiSauPhiSan !== null && _coCP) ? res.pnl.laiSauPhiSan - _cpTong : null;
    const _bien = (_lr !== null && g.doanhThu) ? _lr / g.doanhThu : null;
    const _cls = _lr !== null ? (_lr >= 0 ? ' kpi-good' : ' kpi-warn') : '';
    z1LaiRongHtml = `<div class="kpi-tile${_cls}"><div class="k-label">LÃI RÒNG</div><div class="k-value">${_lr !== null ? fmtCompact(_lr) : '—'}</div><div class="k-sub">${_bien !== null ? 'biên ' + fmtPct(_bien, 1) : 'nhập chi phí ở zone 💰 Lãi lỗ'}</div></div>`;
  }

  // 2 số thuế cho Zone 1 (chủ shop yêu cầu 17/12/2026: "doanh thu tính thuế" và
  // "thuế ước tính" phải thấy ngay ở Tổng quan, không chỉ ở thẻ khuất dưới Lãi lỗ).
  // Có file tài chính: thuế = số sàn đã khấu trừ thật (GTGT 1% + TNCN 0,5%), doanh
  // thu tính thuế = thuế ÷ 1,5% (theo kỳ sàn quyết toán, chốt 15/12/2026). Thiếu
  // file tài chính: ước tính tạm = doanh thu hàng × 1,5%, ghi rõ là tạm.
  let z1ThueHtml = '';
  {
    const p = res.pnl || {};
    const tyLe = p.tyLeThue || 0.015;
    const coFile = p.thueDaNop !== null && p.thueDaNop !== undefined;
    const dtThue = coFile ? p.doanhThuTinhThue : (g.doanhThu || 0);
    const thue = coFile ? p.thueDaNop : (g.doanhThu || 0) * tyLe;
    const ts = p.thueTheoSan || {};
    const lech = (coFile && dtThue && g.doanhThu) ? (dtThue - g.doanhThu) / g.doanhThu : null;
    const thieu = p.thangThieuThue ? ` · ${p.thangThieuThue} tháng thiếu file tài chính, chưa tính` : '';
    z1ThueHtml = `
  <div class="kpi-row" style="grid-template-columns:repeat(2,1fr);margin-top:14px;">
    <div class="kpi-tile"><div class="k-label">Doanh thu tính thuế</div><div class="k-value">${fmtCompact(dtThue)}</div><div class="k-sub">${coFile
      ? `= thuế sàn khấu trừ ÷ ${fmtPct(tyLe, 1)} · theo kỳ sàn quyết toán${lech !== null ? ` · ${lech >= 0 ? '+' : ''}${fmtPct(lech, 1)} so doanh thu hàng` : ''}${thieu}`
      : 'tạm lấy = doanh thu hàng (chưa có file tài chính 2 sàn)'}</div></div>
    <div class="kpi-tile"><div class="k-label">Thuế ước tính (${fmtPct(tyLe, 1)} = GTGT 1% + TNCN 0,5%)</div><div class="k-value">${fmtCompact(thue)}</div><div class="k-sub">${coFile
      ? `sàn đã khấu trừ thật: TikTok ${ts.TikTok === null || ts.TikTok === undefined ? '—' : fmtCompact(ts.TikTok)} · Shopee ${ts.Shopee === null || ts.Shopee === undefined ? '—' : fmtCompact(ts.Shopee)} · không nằm trong phí sàn, không trừ thêm vào lãi${thieu}`
      : `tạm = doanh thu hàng × ${fmtPct(tyLe, 1)} — có file tài chính sẽ lấy số sàn khấu trừ thật`}</div></div>
  </div>`;
  }

  const warningsHtml = (res.warnings && res.warnings.length) || res.ssWarning
    ? `<div class="card" style="border-color:var(--warn); margin-bottom:16px;">
        <div class="c-title" style="color:var(--warn)">⚠ Cần chủ shop xác nhận thêm</div>
        ${(res.warnings||[]).map(w => `<div style="font-size:12.5px;">${esc(w)}</div>`).join('')}
        ${res.ssWarning ? `<div style="font-size:12.5px;">${esc(res.ssWarning)}</div>` : ''}
      </div>`
    : '';

  return `
  ${warningsHtml}

  <!-- ZONE 1 -->
  <div class="zone"><span class="z-num">1</span><span class="z-title">Tổng quan</span><span class="z-note">doanh thu hàng · đơn hoàn thành · AOV · lãi ròng · thuế</span></div>
  ${res.daChotLai ? '<p style="font-size:12px;color:var(--good);margin:0 0 8px;">🔒 Kỳ này đã CHỐT LẠI — trả/hoàn đã gộp thêm dữ liệu của tháng sau.</p>' : ''}
  <div class="kpi-row">
    <div class="kpi-tile"><div class="k-label">${g.doanhThuCu === undefined ? 'Tổng doanh thu 2 sàn (công thức cũ)' : 'Doanh thu hàng 2 sàn'}</div><div class="k-value">${fmtCompact(g.doanhThu)}</div><div class="k-sub">Shopee ${fmtCompact(s.doanhThu)} · TikTok ${fmtCompact(t.doanhThu)}</div></div>
    <div class="kpi-tile"><div class="k-label">Đơn hoàn thành</div><div class="k-value">${fmtInt(g.hoanThanh)}</div><div class="k-sub">Shopee ${fmtInt(s.hoanThanh)} · TikTok ${fmtInt(t.hoanThanh)} · đặt ${fmtInt(g.tongDon)}</div></div>
    <div class="kpi-tile"><div class="k-label">AOV</div><div class="k-value">${fmtVND(g.doanhThu && g.hoanThanh ? Math.round(g.doanhThu / g.hoanThanh) : 0)}</div><div class="k-sub">Shopee ${fmtVND(s.aov)} · TikTok ${fmtVND(t.aov)}</div></div>
    ${z1LaiRongHtml}
  </div>
  ${z1ThueHtml}
  <details class="z1-extra" style="margin:4px 0 10px;"><summary style="font-size:11.5px;color:var(--ink-faint);cursor:pointer;">Thực nhận · Đơn đã gửi · ghi chú</summary>
  <div style="font-size:11.5px;color:var(--ink-faint);margin-top:4px;padding:6px 0;">
    <b>Thực nhận 2 sàn:</b> ${g.thucNhan === null || g.thucNhan === undefined ? '—' : fmtVND(g.thucNhan) + ' (Shopee ' + fmtCompact(s.thucNhan) + ' · TikTok ' + fmtCompact(t.thucNhan) + ')'}.
    <b>Đơn đã gửi:</b> ${g.daGui === null || g.daGui === undefined ? '—' : fmtInt(g.daGui) + ' (Shopee ' + fmtInt(s.daGui || 0) + ' · TikTok ' + fmtInt(t.daGui || 0) + ')'}.
    ${t.quangCaoGmvMax ? ' TikTok: quyết toán đơn ' + fmtCompact((t.thucNhan || 0) + t.quangCaoGmvMax) + ' − QC GMV Max ' + fmtCompact(t.quangCaoGmvMax) + ' = thực nhận ' + fmtCompact(t.thucNhan || 0) + '.' : ''}
    ${s.dieuChinh ? ' Shopee: DT đơn hàng ' + fmtCompact((s.thucNhan || 0) - s.dieuChinh) + ' ' + (s.dieuChinh < 0 ? '−' : '+') + ' điều chỉnh ' + fmtCompact(Math.abs(s.dieuChinh)) + ' = thực nhận ' + fmtCompact(s.thucNhan || 0) + '.' : ''}
    ${g.doanhThuCu !== null && g.doanhThuCu !== undefined ? '<br>Số cũ để đối chiếu: DT công thức cũ ' + fmtCompact(g.doanhThuCu) + ' (Shopee ' + fmtCompact(s.doanhThuCu || 0) + ' · TikTok ' + fmtCompact(t.doanhThuCu || 0) + ').' : ''}
  </div>
  </details>
  ${buildDailyRevenueChartHtml(res)}

  ${buildKenhTikTokHtml(res)}

  <!-- ZONE 5: Đơn huỷ hoàn trả — đẩy lên trước chi phí (chốt 30/10/2026) -->
  <div class="zone"><span class="z-num">5</span><span class="z-title">Đơn huỷ hoàn trả</span><span class="z-note">trả hàng · bom hàng · hoàn về kho · lý do</span></div>
  <div class="kpi-row">
    <div class="kpi-tile"><div class="k-label">% trả hàng thật</div><div class="k-value">${g.hoanThanh ? fmtPct(((s.tra||0)+(t.tra||0))/g.hoanThanh) : '—'}</div><div class="k-sub">Shopee ${s.hoanThanh ? fmtPct((s.tra||0)/s.hoanThanh) : '—'} · TikTok ${t.hoanThanh ? fmtPct((t.tra||0)/t.hoanThanh) : '—'}</div></div>
    <div class="kpi-tile"><div class="k-label">% bom hàng</div><div class="k-value">${g.hoanThanh ? fmtPct(((s.bomHang||0)+(t.bomHang||0))/g.hoanThanh) : '—'}</div><div class="k-sub">Shopee ${s.hoanThanh ? fmtPct((s.bomHang||0)/s.hoanThanh) : '—'} · TikTok ${t.hoanThanh ? fmtPct((t.bomHang||0)/t.hoanThanh) : '—'}</div></div>
    <div class="kpi-tile"><div class="k-label">Hoàn về kho</div><div class="k-value">${fmtInt(g.hoanVeKho)}</div><div class="k-sub">Shopee ${fmtInt(s.hoanVeKho)} · TikTok ${fmtInt(t.hoanVeKho)}</div></div>
    <div class="kpi-tile"><div class="k-label">Tỷ lệ huỷ hoàn trả</div><div class="k-value">${fmtPct(g.huyHoanTra/(g.tongDon||1))}</div><div class="k-sub">Shopee ${fmtPct(s.huyHoanTra/(s.tongDon||1))} · TikTok ${fmtPct(t.huyHoanTra/(t.tongDon||1))} (/ tổng đơn đặt)</div></div>
  </div>
  ${buildTraHangSkuHtml(res)}
  <div style="margin:8px 0 4px;">
    <div class="sub-label" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:2px;">
      <span>Lý do trả hàng <span style="text-transform:none;font-weight:400;">— theo sàn, không tính giao thất bại</span></span>
      <span class="legend" style="margin:0;"><span><i class="i-shopee"></i>Shopee</span><span><i class="i-tiktok"></i>TikTok</span></span>
    </div>
    ${buildReasonBarsHtml(res.returnReasonRows, ['giao không thành công','giao hàng thất bại','giao thất bại','delivery failed','failed delivery'])}
    <div class="sub-label" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin:10px 0 2px;">
      <span>Lý do huỷ đơn <span style="text-transform:none;font-weight:400;">— theo sàn</span></span>
    </div>
    ${buildReasonBarsHtml(res.cancelReasonRows)}
  </div>

  ${buildChiPhiHtml(res, opts)}

  ${buildPnlHtml(res, opts)}

  ${buildInventoryHtml(res)}

  ${buildHieuQuaSanHtml(res, opts)}

  <!-- ZONE 6 (chủ shop bỏ 2 chart CTR / tỷ lệ chuyển đổi và bảng Chi tiết sản
       phẩm của Shop Stats ngày 21/10/2026 — chỉ giữ doanh thu theo kênh) -->
  <div class="zone"><span class="z-num">7</span><span class="z-title">Hiệu suất sản phẩm &amp; kênh</span><span class="z-note">Shopee, nguồn Shop Stats</span></div>
  <div class="chart-card" style="margin-bottom:14px;"><div class="ct-title">Doanh thu theo kênh</div>${channelHtml}</div>

  <div class="sub-label">Hiệu suất theo SKU/size <span style="text-transform:none;font-weight:400;">— gộp 2 sàn, chỉ tính đơn Hoàn thành</span></div>
  ${buildSkuPerformanceHtml(res)}

  ${buildAffiliateKocSectionHtml(res)}

  <footer>
    <p><b>Nguồn dữ liệu:</b> tự tính từ các file Excel/CSV chủ shop tải lên ngay trên trình duyệt — không gửi lên máy chủ nào.</p>
    <p><b>Ghi chú:</b> Slove/Tlove/Voucher extra và 2 thẻ gói hoàn phí vận chuyển là số cố định cả kỳ báo cáo, tính trên các đơn sàn đã quyết toán trong kỳ (file tài chính chỉ xuất theo tháng, không tách được theo ngày lẻ).</p>
  </footer>`;
}
