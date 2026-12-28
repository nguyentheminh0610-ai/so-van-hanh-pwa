/* ============================================================================
   Tab "Kho vận" — chỉ số kho vận LƯU THEO THÁNG (chủ shop yêu cầu 29/12/2026).

   Đưa các chỉ số ở thẻ Tổng quan của Sổ Kho (đơn đi, đơn hoàn, lỗi shop, lỗi kho vận
   theo nhân viên, khiếu nại, lỗi chưa tra được người) sang Sổ Vận Hành và giữ lại từng
   tháng để nhìn toàn cảnh kho vận vận hành ra sao; thêm chỉ số % lỗi sản phẩm
   (= số lỗi sản phẩm ÷ số đơn đi, cùng mẫu số với % lỗi kho vận).

   Trang CHỈ ĐỌC kho-van-thang.json — file do tools/sync_kho_van_thang.py tính từ dữ
   liệu Sổ Kho (cùng công thức với thẻ Tổng quan bên đó) và đẩy lên mỗi sáng trên PC
   trực. Không tính lại gì ở đây ngoài phép chia ra %, nên muốn đổi công thức thì sửa
   file Python đó (và Sổ Kho), không sửa ở đây.
   Thẻ "Cảnh báo vật tư" của Sổ Kho không đưa sang: đó là tồn vật tư lúc đang xem,
   không phải số của một tháng.

   Bố cục: (1) thẻ số của THÁNG ĐANG CHỌN, (2) 2 biểu đồ xu hướng + bảng mọi tháng,
   (3) bảng tỷ lệ lỗi từng nhân viên qua các tháng. Bấm 1 dòng trong bảng = chọn tháng đó.
============================================================================ */

const KV_SOKHO_URL = 'https://nguyentheminh0610-ai.github.io/so-kho-pyjama/';
const KV_CHART_MONTHS = 12;      // biểu đồ + bảng nhân viên hiện tối đa 12 tháng gần nhất; bảng tổng hợp hiện hết
let kvData = null;               // JSON đã tải
let kvSel = null;                // tháng đang chọn 'YYYY-MM'

function kvN(n){ return Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: 2 }); }
function kvRate(tu, mau){ return mau ? tu / mau : null; }
function kvPct(r){ return r === null ? '—' : (r * 100).toFixed(2).replace('.', ',') + '%'; }
function kvThang(ym){ return 'Tháng ' + (+ym.slice(5, 7)) + '/' + ym.slice(0, 4); }
function kvThangNgan(ym){ return 'T' + (+ym.slice(5, 7)); }
function kvDM(d){ return d ? d.slice(8, 10) + '/' + d.slice(5, 7) : ''; }
// màu tỷ lệ lỗi kho vận theo 2 mốc của tháng đó (giống errRateCls của Sổ Kho)
function kvCls(r, ng){
  if (r === null) return '';
  const p = r * 100, m = ng || [0.5, 1];
  return p < m[0] ? 'good' : (p <= m[1] ? 'proc' : 'warn');
}
const KV_NHAN = { good: 'tốt', proc: 'cần chú ý', warn: 'vượt mốc' };
function kvRateKV(t){ return kvRate(t.loi.khoVan, t.donDi.tong); }
function kvRateSP(t){ return kvRate(t.loi.sanPham, t.donDi.tong); }

function buildKhoVanScreenHTML(){
  return `${kvStyle()}
  <div class="kv-top">
    <div>
      <h2 class="kv-h1">Kho vận theo tháng</h2>
      <div class="kv-sub" id="kv-sub">Nguồn: Sổ Kho</div>
    </div>
    <div class="kv-nav" id="kv-nav" hidden>
      <button type="button" id="kv-prev" aria-label="Tháng trước">‹</button>
      <span class="kv-nav-label" id="kv-nav-label"></span>
      <button type="button" id="kv-next" aria-label="Tháng sau">›</button>
    </div>
  </div>
  <div id="kv-body"><p class="up-status">Đang tải…</p></div>`;
}

async function refreshKhoVan(){
  const body = document.getElementById('kv-body');
  if (!body) return;
  try {
    const r = await fetch('kho-van-thang.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (!j || !Array.isArray(j.months) || !j.months.length) throw new Error('file chưa có tháng nào');
    kvData = j;
  } catch (err){
    if (!kvData){        // chưa từng tải được -> báo; đã có bản cũ thì cứ hiện bản cũ
      body.innerHTML = `<div class="chart-card"><p class="kv-quiet">Chưa đọc được <code>kho-van-thang.json</code> (${esc(err.message)}).
        File này do <code>tools/sync_kho_van_thang.py</code> tính từ Sổ Kho và đẩy lên mỗi sáng trên PC trực
        (chạy chung task <b>Claude - Hieu suat SKU</b>).</p></div>`;
      return;
    }
  }
  const all = kvData.months;
  if (!kvSel || !all.some(t => t.thang === kvSel)) kvSel = all[all.length - 1].thang;
  kvRender();
}

function kvRender(again){
  const all = kvData.months;
  const i = Math.max(0, all.findIndex(t => t.thang === kvSel));
  const t = all[i], prev = i > 0 ? all[i - 1] : null;
  const g = String(kvData.generatedAt || '');
  document.getElementById('kv-sub').innerHTML = 'Nguồn: Sổ Kho · số tính lúc ' + esc(g.slice(11, 16) + ' ' + kvDM(g.slice(0, 10)) + '/' + g.slice(0, 4))
    + ' · tự cập nhật mỗi sáng · <a href="' + KV_SOKHO_URL + '" target="_blank" rel="noopener">số từng phút xem ở Sổ Kho ↗</a>';
  const nav = document.getElementById('kv-nav');
  nav.hidden = false;
  document.getElementById('kv-nav-label').innerHTML = esc(kvThang(t.thang)) + (t.dangChay ? ' <span class="kv-run">đang chạy</span>' : '');
  document.getElementById('kv-prev').disabled = i === 0;
  document.getElementById('kv-next').disabled = i === all.length - 1;

  const shown = all.slice(-KV_CHART_MONTHS);
  KVC.w = kvChartWidth();
  document.getElementById('kv-body').innerHTML =
    kvMonthNote(t, i) + kvTiles(t, prev) + kvStaffAndMinis(t) +
    `<div class="zone"><span class="z-title">Toàn cảnh các tháng</span><span class="z-note">${shown.length < all.length ? 'biểu đồ: ' + shown.length + ' tháng gần nhất · ' : ''}bấm một dòng trong bảng để xem tháng đó</span></div>` +
    `<div class="kv-charts">${kvRateChart(shown)}${kvVolumeChart(shown)}</div>` +
    kvSummaryTable(all) + kvStaffMatrix(shown) + kvFootnote();
  // vẽ xong trang dài ra, hiện thanh cuộn dọc làm thẻ hẹp đi vài px -> vẽ lại đúng 1 lần cho khớp
  if (!again && kvChartWidth() !== KVC.w) return kvRender(true);
  kvWireCharts(shown);
}

/* ---------- (1) tháng đang chọn ---------- */
function kvMonthNote(t, i){
  const bits = [];
  if (t.dangChay && t.ngayCuoi) bits.push('Tháng chưa kết thúc — số tính đến hết lượt quét ngày ' + kvDM(t.ngayCuoi) + '.');
  if (t.ngayDau && t.ngayDau.slice(8, 10) > '03' && i === 0) bits.push('Sổ Kho bắt đầu quét từ ' + kvDM(t.ngayDau) + ' nên tháng này không đủ cả tháng.');
  return bits.length ? `<p class="kv-note">${esc(bits.join(' '))}</p>` : '';
}

function kvPlat(o){
  return `<span class="kv-plat"><i class="i-tiktok"></i>TikTok <b>${kvN(o.tiktok)}</b></span>
    <span class="kv-plat"><i class="i-shopee"></i>Shopee <b>${kvN(o.shopee)}</b></span>` +
    (o.khac ? `<span class="kv-plat">Khác <b>${kvN(o.khac)}</b></span>` : '');
}
// chip so với tháng trước cho TỶ LỆ LỖI: giảm là tốt
function kvDelta(now, before){
  if (now === null || before === null) return '';
  const d = (now - before) * 100;
  if (Math.abs(d) < 0.005) return '<span class="kv-delta flat">không đổi</span>';
  const txt = Math.abs(d).toFixed(2).replace('.', ',');
  return d < 0 ? `<span class="kv-delta good">▼ giảm ${txt}</span>` : `<span class="kv-delta warn">▲ tăng ${txt}</span>`;
}
function kvTiles(t, prev){
  const rKV = kvRateKV(t), rSP = kvRateSP(t);
  const cls = kvCls(rKV, t.nguongLoi);
  const pv = prev ? kvThang(prev.thang) : '';
  const truoc = (txt) => prev ? `<div class="k-sub">${esc(pv)}: ${txt}</div>` : '';
  return `<div class="kpi-row kv-tiles">
    <div class="kpi-tile">
      <div class="k-label">Số đơn đi</div>
      <div class="k-value kv-ink">${kvN(t.donDi.tong)}</div>
      <div class="k-sub kv-plats">${kvPlat(t.donDi)}</div>
      ${truoc(kvN(prev && prev.donDi.tong) + ' đơn')}
    </div>
    <div class="kpi-tile">
      <div class="k-label">Số đơn hoàn</div>
      <div class="k-value kv-ink">${kvN(t.donHoan.tong)}</div>
      <div class="k-sub kv-plats">${kvPlat(t.donHoan)}</div>
      ${truoc(kvN(prev && prev.donHoan.tong) + ' đơn')}
    </div>
    <div class="kpi-tile">
      <div class="k-label">Tỷ lệ lỗi kho vận</div>
      <div class="k-value kv-ink">${kvPct(rKV)}${cls ? ` <span class="kv-pill ${cls}" title="Mốc của tháng: dưới ${kvN(t.nguongLoi[0])}% tốt · đến ${kvN(t.nguongLoi[1])}% cần chú ý · trên nữa là vượt mốc">${KV_NHAN[cls]}</span>` : ''}</div>
      <div class="k-sub"><b>${kvN(t.loi.khoVan)}</b> lỗi / ${kvN(t.donDi.tong)} đơn đi</div>
      ${truoc(kvPct(prev && kvRateKV(prev)) + ' ' + kvDelta(rKV, prev && kvRateKV(prev)))}
    </div>
    <div class="kpi-tile">
      <div class="k-label">Tỷ lệ lỗi sản phẩm</div>
      <div class="k-value kv-ink">${kvPct(rSP)}</div>
      <div class="k-sub"><b>${kvN(t.loi.sanPham)}</b> lỗi / ${kvN(t.donDi.tong)} đơn đi</div>
      ${truoc(kvPct(prev && kvRateSP(prev)) + ' ' + kvDelta(rSP, prev && kvRateSP(prev)))}
    </div>
  </div>`;
}

function kvStaffAndMinis(t){
  const staff = (t.nhanVien || []).map(n => {
    const r = kvRate(n.loi, n.don), cls = kvCls(r, t.nguongLoi);
    const loi = n.loi ? `${kvN(n.loi)} lỗi: thiếu <b>${kvN(n.thieu)}</b> · nhầm <b>${kvN(n.nham)}</b>` + (n.khac ? ` · khác <b>${kvN(n.khac)}</b>` : '') : '0 lỗi';
    return `<div class="kv-st">
      <div class="kv-st-name">${esc(n.ten)}</div>
      <div class="kv-st-top"><span class="kv-st-rate">${kvPct(r)}</span>${cls ? `<span class="kv-pill ${cls}">${KV_NHAN[cls]}</span>` : ''}</div>
      <div class="kv-st-den"${n.chung ? ` title="${kvN(n.rieng)} đơn riêng + ${kvN(n.chung)} đơn chung × 0,5"` : ''}>${kvN(n.don)} đơn</div>
      <div class="kv-st-err">${loi}</div>
    </div>`;
  }).join('');
  const k = t.khieuNai, tongLoi = t.loi.khoVan + t.loi.sanPham + (t.loi.khachQuan || 0);
  return `<div class="kv-row2">
    <div class="chart-card">
      <div class="ct-title">Lỗi kho vận theo nhân viên <span class="ct-note">đơn đóng chung: mỗi người 0,5 đơn và 0,5 lỗi</span></div>
      <div class="kv-staff">${staff || '<span class="kv-quiet">Tháng này chưa có đơn đi nào.</span>'}</div>
    </div>
    <div class="kv-minis">
      <div class="chart-card kv-mini">
        <div class="kv-mini-l">Số lỗi shop</div><div class="kv-mini-v">${kvN(tongLoi)}</div>
        <div class="kv-mini-s">Kho vận <b>${kvN(t.loi.khoVan)}</b> · Sản phẩm <b>${kvN(t.loi.sanPham)}</b>${t.loi.khachQuan ? ` · Khách quan <b>${kvN(t.loi.khachQuan)}</b>` : ''}</div>
      </div>
      <div class="chart-card kv-mini">
        <div class="kv-mini-l">Khiếu nại</div><div class="kv-mini-v">${kvN(k.tong)}</div>
        <div class="kv-mini-s">Chưa gửi ${kvN(k.chuaGui)} · Thành công ${kvN(k.thanhCong)} · Thất bại ${kvN(k.thatBai)} · Đang chờ ${kvN(k.dangCho)}</div>
      </div>
      <div class="chart-card kv-mini">
        <div class="kv-mini-l">Lỗi chưa tra được người</div><div class="kv-mini-v">${kvN(t.loi.chuaTraDuocNguoi)}</div>
        <div class="kv-mini-s">mã không có trong sổ đã quét</div>
      </div>
    </div>
  </div>`;
}

/* ---------- (2) biểu đồ xu hướng ---------- */
const KVC = { w: 520, h: 236, l: 46, r: 64, t: 18, b: 30 };
// Bề rộng vẽ = đúng bề rộng thật của thẻ biểu đồ, để chữ trong biểu đồ giữ nguyên cỡ trên điện thoại
// (vẽ cố định 520 rồi co lại thì chữ còn ~5px, không đọc được). Mốc 860px khớp @media bên dưới.
function kvChartWidth(){
  const body = document.getElementById('kv-body');
  const bw = body ? body.clientWidth : 0;
  if (!bw) return 520;
  const oneCol = window.matchMedia('(max-width:860px)').matches;
  return Math.round(Math.max(250, Math.min(640, (oneCol ? bw : (bw - 14) / 2) - 42)));
}
function kvAxis(maxVal, steps){
  // bước tròn nhỏ nhất mà trục có không quá 5 khoảng
  let step = steps[steps.length - 1];
  for (const s of steps){ if (Math.ceil(maxVal / s) <= 5){ step = s; break; } }
  const n = Math.max(1, Math.ceil(maxVal / step - 1e-9));
  return { max: n * step, ticks: Array.from({ length: n + 1 }, (_, k) => k * step) };
}
function kvCountSteps(maxVal){
  const out = [];
  for (let p = 1; p <= 1e7; p *= 10) out.push(p, 2 * p, 5 * p);
  return kvAxis(Math.max(1, maxVal), out);
}
function kvX(n){
  const pw = KVC.w - KVC.l - KVC.r;
  return (i) => n > 1 ? KVC.l + 22 + (i / (n - 1)) * (pw - 44) : KVC.l + pw / 2;
}
function kvXLabels(months, x){
  // các tháng sát nhau quá thì bỏ bớt nhãn (mỗi nhãn cần ~36px); luôn giữ tháng cuối
  const step = Math.max(1, Math.ceil(36 / (months.length > 1 ? x(1) - x(0) : 999)));
  return months.map((t, i) => {
    if ((months.length - 1 - i) % step) return '';
    const yr = (i === 0 || t.thang.slice(5, 7) === '01') ? '/' + t.thang.slice(2, 4) : '';
    const on = t.thang === kvSel;
    return `<text x="${x(i).toFixed(1)}" y="${KVC.h - 9}" text-anchor="middle" font-size="10.5" font-weight="${on ? 700 : 500}" fill="var(${on ? '--ink' : '--ink-soft'})">${kvThangNgan(t.thang)}${yr}</text>`;
  }).join('');
}
function kvGrid(ticks, y, fmt){
  return ticks.map(v => `<line x1="${KVC.l}" y1="${y(v).toFixed(1)}" x2="${KVC.w - KVC.r}" y2="${y(v).toFixed(1)}" stroke="var(--line)" stroke-width="1"/>
    <text x="${KVC.l - 8}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--ink-faint)" style="font-variant-numeric:tabular-nums">${fmt(v)}</text>`).join('');
}

function kvRateChart(months){
  const n = months.length, x = kvX(n), ph = KVC.h - KVC.t - KVC.b;
  const kv = months.map(t => (kvRateKV(t) || 0) * 100), sp = months.map(t => (kvRateSP(t) || 0) * 100);
  const ax = kvAxis(Math.max(0.1, ...kv, ...sp), [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20]);
  const y = (v) => KVC.t + ph - (v / ax.max) * ph;
  const pts = (arr) => arr.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const dots = (arr, color) => arr.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="var(${color})" stroke="var(--surface)" stroke-width="2"/>`).join('');
  // nhãn số ở đầu mút phải; 2 đường sát nhau quá thì bỏ nhãn, đã có chú giải + bảng bên dưới
  const last = n - 1, yk = y(kv[last]), ys = y(sp[last]);
  const endLbl = Math.abs(yk - ys) >= 14
    ? [[yk, kv[last]], [ys, sp[last]]].map(([yy, v]) => `<text x="${(x(last) + 9).toFixed(1)}" y="${(yy + 4).toFixed(1)}" font-size="11.5" font-weight="700" fill="var(--ink)">${v.toFixed(2).replace('.', ',')}%</text>`).join('')
    : '';
  const fmtTick = (v) => v.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + '%';
  return `<div class="chart-card">
    <div class="ct-title kv-ct">
      <span>Tỷ lệ lỗi theo tháng <span class="ct-note">lỗi ÷ số đơn đi</span></span>
      <span class="legend"><span><i style="background:var(--p1)"></i>Lỗi kho vận</span><span><i style="background:var(--p2)"></i>Lỗi sản phẩm</span></span>
    </div>
    <div class="drc-wrap kv-wrap" id="kv-chart-rate">
      <svg viewBox="0 0 ${KVC.w} ${KVC.h}" role="img" aria-label="Tỷ lệ lỗi kho vận và lỗi sản phẩm theo tháng — số chi tiết ở bảng bên dưới" style="width:100%; height:auto; display:block; overflow:visible;">
        ${kvGrid(ax.ticks, y, fmtTick)}
        <line class="kv-cross" x1="0" y1="${KVC.t}" x2="0" y2="${KVC.t + ph}" stroke="var(--ink-faint)" stroke-width="1" style="display:none;"/>
        ${n > 1 ? `<polyline points="${pts(kv)}" fill="none" stroke="var(--p1)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
        <polyline points="${pts(sp)}" fill="none" stroke="var(--p2)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
        ${dots(kv, '--p1')}${dots(sp, '--p2')}
        ${endLbl}
        ${kvXLabels(months, x)}
      </svg>
      <div class="drc-tooltip" style="display:none;"></div>
    </div>
  </div>`;
}

function kvVolumeChart(months){
  const n = months.length, x = kvX(n), ph = KVC.h - KVC.t - KVC.b, base = KVC.t + ph;
  const ax = kvCountSteps(Math.max(...months.map(t => t.donDi.tong)));
  const hOf = (v) => (v / ax.max) * ph;
  const slot = n > 1 ? x(1) - x(0) : 60;
  const bw = Math.max(6, Math.min(24, slot * 0.5));
  const bars = months.map((t, i) => {
    const x0 = x(i) - bw / 2;
    const segs = [['--tiktok', t.donDi.tiktok], ['--shopee', t.donDi.shopee], ['--ink-faint', t.donDi.khac || 0]].filter(s => s[1] > 0);
    let yy = base, out = '';
    segs.forEach(([color, v], k) => {
      const h = Math.max(1, hOf(v) - (k < segs.length - 1 ? 2 : 0));       // hở 2px giữa các khúc
      const top = yy - h;
      if (k === segs.length - 1){                                            // khúc trên cùng: bo 4px đầu cột
        const r = Math.min(4, bw / 2, h);
        out += `<path d="M${x0.toFixed(1)},${yy.toFixed(1)} V${(top + r).toFixed(1)} Q${x0.toFixed(1)},${top.toFixed(1)} ${(x0 + r).toFixed(1)},${top.toFixed(1)} H${(x0 + bw - r).toFixed(1)} Q${(x0 + bw).toFixed(1)},${top.toFixed(1)} ${(x0 + bw).toFixed(1)},${(top + r).toFixed(1)} V${yy.toFixed(1)} Z" fill="var(${color})"/>`;
      } else {
        out += `<rect x="${x0.toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" fill="var(${color})"/>`;
      }
      yy = top - (k < segs.length - 1 ? 2 : 0);
    });
    const cap = slot >= 40 ? `<text x="${x(i).toFixed(1)}" y="${(base - hOf(t.donDi.tong) - 6).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--ink)">${kvN(t.donDi.tong)}</text>` : '';
    return out + cap;
  }).join('');
  return `<div class="chart-card">
    <div class="ct-title kv-ct">
      <span>Số đơn đi theo tháng</span>
      <span class="legend"><span><i class="i-tiktok"></i>TikTok</span><span><i class="i-shopee"></i>Shopee</span></span>
    </div>
    <div class="drc-wrap kv-wrap" id="kv-chart-vol">
      <svg viewBox="0 0 ${KVC.w} ${KVC.h}" role="img" aria-label="Số đơn đi theo tháng, chia theo sàn — số chi tiết ở bảng bên dưới" style="width:100%; height:auto; display:block; overflow:visible;">
        ${kvGrid(ax.ticks, (v) => base - hOf(v), (v) => kvN(v))}
        <rect class="kv-cross" x="0" y="${KVC.t}" width="${(bw + 18).toFixed(1)}" height="${ph}" rx="4" fill="var(--ink)" opacity=".06" style="display:none;"/>
        ${bars}
        ${kvXLabels(months, x)}
      </svg>
      <div class="drc-tooltip" style="display:none;"></div>
    </div>
  </div>`;
}

function kvTipRow(color, label, value){
  return `<div class="drc-tt-row">${color ? `<span class="drc-tt-key" style="background:var(${color});height:8px;width:8px;border-radius:2px"></span>` : ''}<span class="drc-tt-label">${esc(label)}</span><span class="drc-tt-value">${value}</span></div>`;
}
function kvWireCharts(months){
  const x = kvX(months.length);
  function wire(id, place, html){
    const wrap = document.getElementById(id);
    if (!wrap) return;
    const svg = wrap.querySelector('svg'), tip = wrap.querySelector('.drc-tooltip'), cross = wrap.querySelector('.kv-cross');
    function show(ev){
      const rect = svg.getBoundingClientRect();
      const px = (ev.clientX - rect.left) / rect.width * KVC.w;
      let best = 0, bd = Infinity;
      months.forEach((t, i) => { const d = Math.abs(x(i) - px); if (d < bd){ bd = d; best = i; } });
      place(cross, x(best));
      cross.style.display = '';
      tip.innerHTML = `<div class="drc-tt-date">${esc(kvThang(months[best].thang))}${months[best].dangChay ? ' · đang chạy' : ''}</div>` + html(months[best]);
      tip.style.display = 'block';
      const cx = x(best) / KVC.w * rect.width, tw = tip.offsetWidth;
      let left = cx + 14;
      if (left + tw > rect.width) left = cx - tw - 14;
      tip.style.left = Math.max(0, left) + 'px';
    }
    function hide(){ cross.style.display = 'none'; tip.style.display = 'none'; }
    wrap.addEventListener('pointermove', show);
    wrap.addEventListener('pointerdown', show);
    wrap.addEventListener('pointerleave', hide);
  }
  wire('kv-chart-rate',
    (el, cx) => { el.setAttribute('x1', cx.toFixed(1)); el.setAttribute('x2', cx.toFixed(1)); },
    (t) => kvTipRow('--p1', 'Lỗi kho vận', `${kvPct(kvRateKV(t))} <span class="kv-tt-s">(${kvN(t.loi.khoVan)} lỗi)</span>`)
         + kvTipRow('--p2', 'Lỗi sản phẩm', `${kvPct(kvRateSP(t))} <span class="kv-tt-s">(${kvN(t.loi.sanPham)} lỗi)</span>`)
         + kvTipRow('', 'Đơn đi', kvN(t.donDi.tong)));
  wire('kv-chart-vol',
    (el, cx) => { el.setAttribute('x', (cx - el.getAttribute('width') / 2).toFixed(1)); },
    (t) => kvTipRow('', 'Đơn đi', kvN(t.donDi.tong))
         + kvTipRow('--tiktok', 'TikTok', kvN(t.donDi.tiktok))
         + kvTipRow('--shopee', 'Shopee', kvN(t.donDi.shopee))
         + (t.donDi.khac ? kvTipRow('--ink-faint', 'Khác', kvN(t.donDi.khac)) : '')
         + kvTipRow('', 'Đơn hoàn', kvN(t.donHoan.tong)));
}

/* ---------- bảng mọi tháng (cũng là bản "dạng bảng" của 2 biểu đồ) ---------- */
function kvDot(cls){ return cls ? `<i class="kv-dot ${cls}" title="${KV_NHAN[cls]}"></i>` : ''; }
function kvSummaryTable(all){
  const rows = all.slice().reverse().map(t => {
    const rKV = kvRateKV(t), rSP = kvRateSP(t);
    return `<tr class="kv-row${t.thang === kvSel ? ' is-sel' : ''}" data-thang="${t.thang}" tabindex="0" role="button" aria-pressed="${t.thang === kvSel}">
      <td class="kv-td-m">${esc(kvThang(t.thang))}${t.dangChay ? ' <span class="kv-run">đang chạy</span>' : ''}</td>
      <td class="num">${kvN(t.donDi.tong)}</td>
      <td class="num kv-soft">${kvN(t.donDi.tiktok)}</td>
      <td class="num kv-soft">${kvN(t.donDi.shopee)}</td>
      <td class="num">${kvN(t.donHoan.tong)}</td>
      <td class="num kv-soft">${kvN(t.loi.khoVan)}</td>
      <td class="num">${kvDot(kvCls(rKV, t.nguongLoi))}${kvPct(rKV)}</td>
      <td class="num kv-soft">${kvN(t.loi.sanPham)}</td>
      <td class="num">${kvPct(rSP)}</td>
      <td class="num kv-soft">${kvN(t.loi.chuaTraDuocNguoi)}</td>
      <td class="num kv-soft">${kvN(t.khieuNai.tong)}</td>
    </tr>`;
  }).join('');
  return `<div class="chart-card kv-tablecard">
    <div class="ct-title">Bảng tổng hợp theo tháng</div>
    <div class="kv-scroll"><table class="dtable kv-table" id="kv-table">
      <thead><tr>
        <th>Tháng</th><th class="kv-r">Đơn đi</th><th class="kv-r">TikTok</th><th class="kv-r">Shopee</th><th class="kv-r">Đơn hoàn</th>
        <th class="kv-r">Lỗi<br>kho vận</th><th class="kv-r">% lỗi<br>kho vận</th><th class="kv-r">Lỗi<br>sản phẩm</th><th class="kv-r">% lỗi<br>sản phẩm</th>
        <th class="kv-r">Chưa tra<br>được người</th><th class="kv-r">Khiếu nại</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </div>`;
}

/* ---------- (3) từng nhân viên qua các tháng ---------- */
function kvStaffMatrix(months){
  const people = {}, order = [];
  months.forEach(t => (t.nhanVien || []).forEach(n => {
    const k = n.ten.toLowerCase();
    if (!people[k]){ people[k] = { ten: n.ten, don: 0, by: {} }; order.push(k); }
    people[k].ten = n.ten;
    people[k].don += n.don;
    people[k].by[t.thang] = n;
  }));
  if (!order.length) return '';
  order.sort((a, b) => people[b].don - people[a].don);
  const head = months.map(t => `<th class="kv-r">${kvThangNgan(t.thang)}/${t.thang.slice(2, 4)}</th>`).join('');
  const rows = order.map(k => {
    const p = people[k];
    return `<tr><td class="kv-td-m">${esc(p.ten)}</td>` + months.map(t => {
      const n = p.by[t.thang];
      if (!n || (!n.don && !n.loi)) return '<td class="num kv-soft">–</td>';
      const r = kvRate(n.loi, n.don);
      return `<td class="num">${kvDot(kvCls(r, t.nguongLoi))}${kvPct(r)}<div class="kv-cell-s">${kvN(n.loi)} lỗi / ${kvN(n.don)} đơn</div></td>`;
    }).join('') + '</tr>';
  }).join('');
  return `<div class="chart-card kv-tablecard">
    <div class="ct-title">Tỷ lệ lỗi kho vận từng nhân viên <span class="ct-note">lỗi của người đó ÷ đơn đi người đó đóng</span></div>
    <div class="kv-scroll"><table class="dtable kv-table">
      <thead><tr><th>Nhân viên</th>${head}</tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <div class="kv-legend"><span><i class="kv-dot good"></i>tốt</span><span><i class="kv-dot proc"></i>cần chú ý</span><span><i class="kv-dot warn"></i>vượt mốc</span>
      <span class="kv-quiet">theo mốc thưởng chất lượng của từng tháng (tới hết 12/2026: dưới 0,5% · 0,5–1% · trên 1%)</span></div>
  </div>`;
}

function kvFootnote(){
  return `<details class="kv-foot"><summary>Các số này tính thế nào</summary>
    <ul>
      <li><b>Đơn đi, đơn hoàn</b>: số lượt kho quét ở Sổ Kho, tính theo ngày quét.</li>
      <li><b>Tỷ lệ lỗi kho vận</b> = số lỗi kho vận (giao thiếu, giao nhầm) ÷ số đơn đi. <b>Tỷ lệ lỗi sản phẩm</b> = số lỗi sản phẩm ÷ số đơn đi.</li>
      <li>Lỗi tính vào <b>tháng bạn kho tích đơn đó</b>, không phải tháng ghi lỗi. Vì lỗi có thể ghi muộn nên mỗi sáng hệ thống tính lại tháng này và 2 tháng liền trước; các tháng cũ hơn đã chốt, giữ nguyên.</li>
      <li>Đơn đóng chung: mỗi người tính 0,5 đơn, đơn đó lỗi thì mỗi người 0,5 lỗi. Lỗi không tra được người đóng thì không tính cho ai.</li>
      <li>Mọi tháng đều tính cùng một công thức đang dùng ở thẻ Tổng quan của Sổ Kho, nên so được tháng này với tháng khác.</li>
    </ul></details>`;
}

function wireKhoVan(){
  const screen = document.getElementById('screen-khovan');
  if (!screen) return;
  function pick(thang, scroll){
    if (!kvData || !thang || thang === kvSel) return;
    kvSel = thang;
    kvRender();
    if (scroll) screen.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function step(d){
    if (!kvData) return;
    const all = kvData.months, i = all.findIndex(t => t.thang === kvSel) + d;
    if (i >= 0 && i < all.length) pick(all[i].thang, false);
  }
  screen.addEventListener('click', (e) => {
    if (e.target.closest('#kv-prev')) return step(-1);
    if (e.target.closest('#kv-next')) return step(1);
    const row = e.target.closest('tr.kv-row');
    if (row) pick(row.dataset.thang, true);
  });
  screen.addEventListener('keydown', (e) => {
    const row = e.target.closest && e.target.closest('tr.kv-row');
    if (row && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); pick(row.dataset.thang, true); }
  });
  // xoay màn hình / đổi cỡ cửa sổ: vẽ lại biểu đồ theo bề rộng mới
  let timer = null;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (kvData && screen.classList.contains('active') && kvChartWidth() !== KVC.w) kvRender();
    }, 150);
  });
}

/* ---------- CSS phạm vi trong tab (dùng token chung của app) ---------- */
function kvStyle(){ return `<style id="kv-style">
#screen-khovan .kv-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px}
#screen-khovan .kv-h1{font-size:18px;font-weight:700;margin:0;color:var(--ink)}
#screen-khovan .kv-sub{font-size:12px;color:var(--ink-soft);margin-top:3px}
#screen-khovan .kv-sub a{color:var(--accent);text-decoration:none;font-weight:600}
#screen-khovan .kv-nav{display:inline-flex;align-items:center;gap:4px;background:var(--surface);border:1px solid var(--line-strong);border-radius:10px;padding:4px;box-shadow:var(--shadow)}
#screen-khovan .kv-nav button{font:inherit;font-size:18px;line-height:1;width:32px;height:32px;border:0;border-radius:7px;background:transparent;color:var(--ink);cursor:pointer}
#screen-khovan .kv-nav button:hover:not(:disabled){background:var(--surface-soft)}
#screen-khovan .kv-nav button:disabled{color:var(--ink-faint);cursor:default;opacity:.5}
#screen-khovan .kv-nav-label{font-size:15px;font-weight:700;color:var(--ink);padding:0 8px;min-width:150px;text-align:center;white-space:nowrap}
#screen-khovan .kv-run{font-size:10.5px;font-weight:700;color:var(--accent);background:var(--accent-soft);border-radius:99px;padding:2px 8px;vertical-align:1px;white-space:nowrap}
#screen-khovan .kv-note{font-size:12px;color:var(--ink-soft);margin:0 0 12px}
#screen-khovan .kv-quiet{font-size:12px;color:var(--ink-faint)}
#screen-khovan .kv-ink{color:var(--ink)}
#screen-khovan .kv-tiles .k-sub b{color:var(--ink);font-weight:700}
#screen-khovan .kv-tiles .k-sub{color:var(--ink-soft)}
#screen-khovan .kv-plats{display:flex;gap:12px;flex-wrap:wrap}
#screen-khovan .kv-plat{display:inline-flex;align-items:center;gap:5px}
#screen-khovan .kv-plat i{width:8px;height:8px;border-radius:99px;display:inline-block}
#screen-khovan .kv-plat .i-tiktok{background:var(--tiktok)}
#screen-khovan .kv-plat .i-shopee{background:var(--shopee)}
#screen-khovan .kv-pill{font-size:11px;font-weight:700;border-radius:99px;padding:2px 9px;vertical-align:5px;white-space:nowrap;letter-spacing:0}
#screen-khovan .kv-pill.good{color:var(--good);background:var(--good-soft)}
#screen-khovan .kv-pill.proc{color:var(--proc);background:var(--proc-soft)}
#screen-khovan .kv-pill.warn{color:var(--warn);background:var(--warn-soft)}
#screen-khovan .kv-delta{font-size:11px;font-weight:700;border-radius:5px;padding:1px 6px;white-space:nowrap}
#screen-khovan .kv-delta.good{color:var(--good);background:var(--good-soft)}
#screen-khovan .kv-delta.warn{color:var(--warn);background:var(--warn-soft)}
#screen-khovan .kv-delta.flat{color:var(--ink-soft);background:var(--surface-soft)}
#screen-khovan .kv-row2{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:14px;margin-top:14px}
#screen-khovan .kv-staff{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:0}
#screen-khovan .kv-st{padding:2px 16px;border-left:1px solid var(--line)}
#screen-khovan .kv-st:first-child{padding-left:0;border-left:0}
#screen-khovan .kv-st-top{display:flex;align-items:baseline;gap:8px;white-space:nowrap}
#screen-khovan .kv-st-name{font-size:13px;font-weight:700;color:var(--ink-soft)}
#screen-khovan .kv-st-rate{font-size:26px;font-weight:700;color:var(--ink);letter-spacing:-.01em}
#screen-khovan .kv-st-top .kv-pill{vertical-align:0;align-self:center}
#screen-khovan .kv-st-den{font-size:12px;color:var(--ink-soft);margin-top:2px}
#screen-khovan .kv-st-err{font-size:12.5px;color:var(--ink-soft);margin-top:8px}
#screen-khovan .kv-st-err b{color:var(--ink)}
#screen-khovan .kv-minis{display:flex;flex-direction:column;gap:10px}
#screen-khovan .kv-mini{padding:12px 16px;display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:2px 10px;flex:1}
#screen-khovan .kv-mini-l{font-size:12px;font-weight:600;color:var(--ink-soft)}
#screen-khovan .kv-mini-v{font-size:22px;font-weight:700;color:var(--ink);text-align:right}
#screen-khovan .kv-mini-s{grid-column:1 / -1;font-size:11.5px;color:var(--ink-faint)}
#screen-khovan .kv-mini-s b{color:var(--ink-soft)}
#screen-khovan .kv-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
#screen-khovan .kv-ct{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
#screen-khovan .kv-ct .legend{margin:0}
#screen-khovan .kv-wrap{cursor:default;touch-action:pan-y}
#screen-khovan .kv-tt-s{font-weight:500;color:var(--ink-soft)}
#screen-khovan .kv-tablecard{margin-top:14px}
#screen-khovan .kv-scroll{overflow-x:auto}
#screen-khovan .kv-table{min-width:780px}
#screen-khovan .kv-table th{white-space:nowrap;vertical-align:bottom;letter-spacing:0}
#screen-khovan .kv-table th,#screen-khovan .kv-table td{padding-left:7px;padding-right:7px}
#screen-khovan .kv-table th.kv-r{text-align:right}
#screen-khovan .kv-table td.num{font-variant-numeric:tabular-nums;white-space:nowrap}
#screen-khovan .kv-table td.kv-soft{font-weight:500;color:var(--ink-soft)}
#screen-khovan .kv-td-m{font-weight:700;white-space:nowrap}
#screen-khovan tr.kv-row{cursor:pointer}
#screen-khovan tr.kv-row:hover td{background:var(--surface-soft)}
#screen-khovan tr.kv-row.is-sel td{background:var(--accent-soft)}
#screen-khovan tr.kv-row:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
#screen-khovan .kv-cell-s{font-size:10.5px;font-weight:500;color:var(--ink-faint);margin-top:2px}
#screen-khovan .kv-dot{display:inline-block;width:7px;height:7px;border-radius:99px;margin-right:6px;vertical-align:1px}
#screen-khovan .kv-dot.good{background:var(--good)}
#screen-khovan .kv-dot.proc{background:var(--proc)}
#screen-khovan .kv-dot.warn{background:var(--warn)}
#screen-khovan .kv-legend{display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-top:12px;font-size:11.5px;color:var(--ink-soft)}
#screen-khovan .kv-legend .kv-dot{margin-right:5px}
#screen-khovan .kv-foot{margin-top:16px;font-size:12.5px;color:var(--ink-soft)}
#screen-khovan .kv-foot summary{cursor:pointer;font-weight:600;color:var(--ink-soft)}
#screen-khovan .kv-foot ul{margin:8px 0 0;padding-left:18px;line-height:1.6}
#screen-khovan .kv-foot b{color:var(--ink)}
@media (max-width:860px){
  #screen-khovan .kv-row2,#screen-khovan .kv-charts{grid-template-columns:1fr}
}
@media (max-width:560px){
  #screen-khovan .kv-st{padding:10px 0 0;border-left:0;border-top:1px solid var(--line);margin-top:10px}
  #screen-khovan .kv-st:first-child{padding-top:0;border-top:0;margin-top:0}
  #screen-khovan .kv-staff{grid-template-columns:1fr}
  #screen-khovan .kv-nav-label{min-width:0}
}
</style>`; }
