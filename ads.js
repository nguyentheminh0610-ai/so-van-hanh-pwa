/* ============================================================================
   Tab "Quảng cáo" (chủ shop duyệt bản xem thử 29/12/2026).

   Vì sao có tab này: khối "Quảng cáo 2 sàn" trong Dashboard chỉ liệt kê tiền, và ROI
   ở đó tháng nào cũng đẹp (GMV Max tự nhận 73–130% doanh thu TikTok) nên không quyết
   được gì. Tab này trả lời 4 việc: tăng/giảm tiền, LIVE có đáng chạy, KOC nào book
   tiếp, video nào làm thêm.

   Cách tính:
   - Lãi trước quảng cáo của 1 sàn = doanh thu − giá vốn − phí sàn (chưa trừ lương, vật tư).
     Mức trần: quảng cáo ăn < 25% lãi = xanh, 25–40% = vàng, > 40% = đỏ (QC_TRAN).
   - Tên trên web: "% ads/Lợi nhuận" (lãi ở trên) và "% ads/DT" (chủ shop đặt tên + thêm 30/12/2026).
   - KOC / video so bằng (tiền quảng cáo + hoa hồng affiliate ước tính) ÷ doanh thu, KHÔNG
     so bằng ROI: chỉ nhìn tiền quảng cáo thì sai (hoa hồng còn lớn hơn tiền quảng cáo).
   - Mọi tiền quảng cáo TikTok trong tab đã cộng VAT 10% (TT_ADS_VAT, chủ shop chốt 29/12/2026).
     Số lưu trong video/live/chiTietQc là số CHƯA VAT nên nhân ở đây; tháng lưu trước khi có VAT
     vẫn ra đúng vì tính lại từ video + live. Shopee: số lưu ở shopee.ads.chiPhi đã gồm VAT 8%
     (SP_ADS_VAT trong calc.js, chủ shop chốt 29/12/2026); tháng nhập tay giữ nguyên số đã nhập.
   - LIVE = tiền quảng cáo + lương live; video = tiền quảng cáo + hoa hồng KOC.

   Chế độ "Theo tuần" (chủ shop chốt 29/12/2026) đọc ads-tuan.json trong kho monthly-files, do
   tools/nap_ads_tuan.py nạp mỗi tuần (thứ 2 → chủ nhật, số CHƯA VAT). Sổ không có lãi thật theo tuần
   nên % ads/Lợi nhuận và % ads/DT của tuần là ƯỚC TÍNH (chủ shop chốt 30/12/2026, để kịp chỉnh trong
   tháng): doanh số đơn đặt trên Sapo trừ đơn huỷ × tỷ lệ lợi nhuận (doanh thu) trên đơn đặt của tháng
   đã chốt gần nhất. Thử lại T8–T11: TikTok lệch 1–9 điểm %, Shopee T11 dưới 1, tháng ít đơn tới 34.

   Chế độ tháng chỉ đọc monthly_reports. Chi tiết KOC/video nằm ở data.tiktok.ads.noiDung.chiTietQc,
   do parseTiktokAdsCreative() (calc.js) tạo từ file "Creative data".
============================================================================ */
const QC_TRAN = { vang: 0.25, do: 0.40 };
const QC_DON_TOI_THIEU = 20;   // ít hơn thì chưa đủ để kết luận
const QC_SAN = { tt: 'TikTok', sp: 'Shopee' };
const QC_LECH_TUAN = 0.15;     // tiền quảng cáo mỗi đơn đổi quá 15% so với tuần trước mới coi là đổi
let qcData = null, qcSel = null, qcLoc = 'all';
let qcDoanhSo = {};            // {tuan, thang}: tiền đơn đặt từ Sapo, để ước theo tuần
let qcTuan = null, qcTuanSel = null, qcKieu = 'thang';

const qcSo = (v, d) => (Number(v) || 0).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
const qcTr = (v) => qcSo((v || 0) / 1e6, Math.abs(v || 0) < 1e6 ? 2 : 1) + ' tr';
const qcPc = (v, d) => qcSo((v || 0) * 100, d || 0) + '%';
const qcDong = (v) => (Math.round((v || 0) / 100) * 100).toLocaleString('vi-VN') + 'đ';
const qcTag = (c, t) => `<span class="qc-tag qc-${c}"><i></i>${t}</span>`;
const qcFull = (e) => (e.qc + e.hh) / e.dt;
const qcTen = (s) => esc(String(s || '').normalize('NFKC').trim()); // tên KOC hay dùng chữ kiểu 𝓗𝓾𝔂
const qcThang = (ym) => (+ym.slice(5)) + '/' + ym.slice(0, 4);

// % ads/Lợi nhuận; sàn không có lãi mà vẫn chạy quảng cáo → coi như vượt trần
function qcAn(s){ return !s.qc ? 0 : (s.lai > 0 ? s.qc / s.lai : Infinity); }
function qcDen(s){
  if (!s.qc) return ['off', 'Không chạy'];
  const p = qcAn(s);
  return p < QC_TRAN.vang ? ['good', 'Xanh'] : p <= QC_TRAN.do ? ['mid', 'Vàng'] : ['bad', 'Đỏ'];
}
const qcAnChu = (s) => qcAn(s) === Infinity ? 'hơn 100%' : qcPc(qcAn(s));
const qcDt = (s) => s.dt > 0 ? s.qc / s.dt : 0;   // % ads/DT

function qcXep(e, tb){
  if (e.don < QC_DON_TOI_THIEU) return (e.qc + e.hh >= 5e5 && (!e.dt || qcFull(e) > tb + 0.02)) ? 'dat' : 'it';
  if (!e.dt) return 'it';
  const p = qcFull(e);
  return p <= tb - 0.01 ? 'tot' : p >= tb + 0.02 ? 'dat' : 'giu';
}
const QC_NHAN_KOC = { tot: ['good', 'Nên book thêm'], giu: ['off', 'Giữ như cũ'], dat: ['bad', 'Đang đắt'], it: ['off', 'Còn ít đơn'] };
const QC_NHAN_VID = { tot: ['good', 'Nên làm thêm'], giu: ['off', 'Bình thường'], dat: ['bad', 'Đang đắt'], it: ['off', 'Còn ít đơn'] };

function buildAdsScreenHTML(){
  return `${qcStyle()}<div class="qc">
  <div class="qc-top"><h2 class="qc-h1">Quảng cáo</h2><div class="qc-dk">
    <div class="qc-chips" role="group" aria-label="Kiểu xem"><button type="button" data-kieu="thang" aria-pressed="true">Theo tháng</button><button type="button" data-kieu="tuan" aria-pressed="false">Theo tuần</button></div>
    <label id="qc-chon" hidden><span id="qc-nhan">Tháng</span> <select id="qc-m"></select></label></div></div>
  <div id="qc-body"><p class="up-status">Đang tải…</p></div></div><div id="qc-tip" role="status"></div>`;
}

async function refreshAds(){
  const body = document.getElementById('qc-body');
  if (!body) return;
  if (qcKieu === 'tuan') return qcMoTuan();
  try {
    await qcTaiThang();
    if (!qcData){ body.innerHTML = '<p class="up-status">Chưa có tháng nào có file quảng cáo.</p>'; return; }
    if (qcKieu === 'thang') qcVe();
  } catch (err){
    console.error(err);
    body.innerHTML = '<p class="up-status">Không tải được số quảng cáo: ' + esc(err.message) + '</p>';
  }
}

async function qcTaiThang(){
  const rows = await sbFetch('monthly_reports?select=label'
    + ',ttDt:data->tiktok->doanhThu,ttGv:data->tiktok->giaVon,ttPs:data->tiktok->phiSan'
    + ',spDt:data->shopee->doanhThu,spGv:data->shopee->giaVon,spPs:data->shopee->phiSan'
    + ',ttQc:data->tiktok->ads->chiPhi,spQc:data->shopee->ads->chiPhi'
    + ',video:data->tiktok->ads->video,live:data->tiktok->ads->live,ct:data->tiktok->ads->noiDung->chiTietQc'
    + ',cp:data->chiPhiVanHanh,daChot:data->daChotLai') || [];
  const N = (v) => Number(v) || 0, d = {};
  for (const r of rows){
    const m = /^\d{2}\/(\d{2})\/(\d{4})/.exec(r.label || '');
    if (!m) continue;
    const cp = r.cp || {}, v = r.video || {}, l = r.live || {}, vat = 1 + TT_ADS_VAT;
    const ct = qcNhanVatCt(r.ct);
    const san = (dt, gv, ps, qc) => ({ dt: N(dt), lai: N(dt) - N(gv) - N(ps), qc: N(qc) });
    d[m[2] + '-' + m[1]] = {
      tt: san(r.ttDt, r.ttGv, r.ttPs, r.video ? (N(v.chiPhiRong) + N(l.chiPhiRong)) * vat : r.ttQc),
      // tháng không có file quảng cáo Shopee thì lấy số nhập tay
      sp: san(r.spDt, r.spGv, r.spPs, N(r.spQc) || N(cp.adsKhac)),
      video: { qc: N(v.chiPhiRong) * vat, dt: N(v.doanhThu), don: N(v.donSKU), phu: N(v.hoaHongLienKetUocTinh) },
      live: { qc: N(l.chiPhiRong) * vat, dt: N(l.doanhThu), don: N(l.donSKU), phu: N(cp.luongLive) },
      coFile: !!r.video, ct, xong: qcThangXong(m[2] + '-' + m[1], r.label, r.daChot),
    };
  }
  // bỏ các tháng đầu chưa có file quảng cáo (2025) — chưa đủ số để kết luận
  let ks = Object.keys(d).sort();
  const dau = ks.findIndex(k => d[k].coFile);
  ks = dau < 0 ? [] : ks.slice(dau);
  if (!ks.length){ qcData = null; return; }
  qcData = {}; ks.forEach(k => { qcData[k] = d[k]; });
  if (!qcData[qcSel]) qcSel = ks[ks.length - 1];
}

// Tháng dùng làm tỷ lệ chuẩn phải trọn tháng và đã chốt lại: lần chốt đầu tháng sau còn nhiều đơn
// chưa giao xong nên lãi trên đơn đặt bị thấp giả.
function qcThangXong(ym, label, daChot){
  const [y, m] = ym.split('-').map(Number), cuoi = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const kyDu = /^01\//.test(label) && new RegExp('\\b' + cuoi + '/' + ym.slice(5) + '/' + y).test(label);
  return kyDu && (!!daChot || Date.now() >= Date.UTC(y, m, 20));
}

async function qcMoTuan(){
  const body = document.getElementById('qc-body');
  try {
    [qcTuan] = await Promise.all([qcTaiTuan(), qcTaiThang()]);
    if (!qcTuan[qcTuanSel]) qcTuanSel = Object.keys(qcTuan).pop() || null;
    if (qcKieu === 'tuan') qcVeTuan();
  } catch (err){
    console.error(err);
    body.innerHTML = '<p class="up-status">Không tải được số tuần: ' + esc(err.message) + '</p>';
  }
}

function qcVe(){
  const o = qcData[qcSel], ct = o.ct, ks = Object.keys(qcData).slice(-12);
  qcDatChon(Object.keys(qcData), qcSel, 'Tháng', qcThang);
  const coQcVideo = o.video.qc > 0;

  // ----- kết luận từng việc -----
  const A = [];
  A.push(...qcKetLuan(o, 'Tháng'));
  const v = o.video, l = o.live;
  const vd = v.don ? (v.qc + v.phu) / v.don : 0, ld = l.qc > 0 && l.don ? (l.qc + l.phu) / l.don : 0;
  if (!ld) A.push(['qc-live', 'LIVE', qcTag(l.qc > 0 ? 'bad' : 'off', l.qc > 0 ? 'Chưa ra đơn' : 'Không chạy'), l.qc > 0 ? `Đã chi ${qcTr(l.qc)} mà chưa ra đơn nào.` : 'Tháng này không chạy quảng cáo LIVE.']);
  else if (!vd) A.push(['qc-live', 'LIVE', qcTag('off', 'Chưa so được'), `Mỗi đơn tốn ${qcDong(ld)}, chưa có số video để so.`]);
  else {
    const r = ld / vd;
    A.push(['qc-live', 'LIVE', r <= 1.1 ? qcTag('good', 'Đáng chạy tiếp') : r <= 1.4 ? qcTag('mid', 'Theo dõi thêm') : qcTag('bad', 'Đang đắt'), `Mỗi đơn tốn ${qcDong(ld)}, video tốn ${qcDong(vd)}.`]);
  }
  const cv = qcKocVideo(ct, 'Tháng', coQcVideo && !ct ? 'Tháng này chưa có chi tiết từng video. Cần file Creative data của TikTok.' : '');
  A.push(...cv.dong);

  // ----- LIVE so với video -----
  const mx = Math.max(vd, ld);
  const hang = (t, e, tenPhu, g) => {
    if (!g) return `<div class="qc-row"><div class="qc-rh"><b>${t}</b><span>${e.qc > 0 ? 'Chưa ra đơn' : 'Không chạy tháng này'}</span></div></div>`;
    const a = e.qc / e.don, b = e.phu / e.don, w = x => x / mx * 100;
    return `<div class="qc-row"><div class="qc-rh"><b>${t}: ${qcDong(g)} mỗi đơn</b><span>${e.don.toLocaleString('vi-VN')} đơn, chi phí bằng ${e.dt ? qcPc((e.qc + e.phu) / e.dt, 1) : '–'} doanh thu</span></div>
      <div class="qc-seg" role="img" aria-label="${t}: quảng cáo ${qcDong(a)}, ${tenPhu} ${qcDong(b)}"><div class="qc-s1" data-t="${t}: quảng cáo ${qcDong(a)} mỗi đơn" style="width:${w(a)}%">${w(a) > 22 ? qcDong(a) : ''}</div>${b ? `<div class="qc-s2" data-t="${t}: ${tenPhu} ${qcDong(b)} mỗi đơn" style="width:${w(b)}%">${w(b) > 22 ? qcDong(b) : ''}</div>` : ''}</div></div>`;
  };

  document.getElementById('qc-body').innerHTML = `
  <div class="qc-card qc-ans">${qcTraLoi(A)}</div>

  <h3 class="qc-h2" id="qc-tien">Tăng hay giảm tiền</h3>
  <p class="qc-note">Lợi nhuận ở đây là doanh thu trừ giá vốn, trừ phí sàn, chưa trừ quảng cáo, lương và vật tư. Màu chấm theo % ads/Lợi nhuận: dưới 25% là xanh, 25–40% là vàng, trên 40% là đỏ. Số chỉ có sau khi chốt tháng. Tiền quảng cáo đã gồm VAT: TikTok 10%, Shopee 8%.</p>
  <div class="qc-two">${['tt', 'sp'].map(k => qcTheSan(k, o[k])).join('')}</div>
  <div class="qc-two qc-trend">${['ln', 'dt'].map(l => ['tt', 'sp'].map(k => qcCot(k, ks, l, qcData, qcSel, m => 'T' + +m.slice(5), qcThang)).join('')).join('')}</div>
  <details><summary>Xem bảng số các tháng</summary><div class="qc-card qc-scroll"><table class="qc-tb"><thead><tr><th>Tháng</th>${['TikTok', 'Shopee'].map(t => `<th>${t}<br>doanh thu</th><th>${t}<br>lợi nhuận<br>trước ads</th><th>${t}<br>tiền ads</th><th>${t}<br>% ads/LN</th><th>${t}<br>% ads/DT</th>`).join('')}</tr></thead>
    <tbody>${Object.keys(qcData).map(m => `<tr><td>${qcThang(m)}</td>${['tt', 'sp'].map(k => { const s = qcData[m][k]; return `<td>${qcTr(s.dt)}</td><td>${qcTr(s.lai)}</td><td>${qcTr(s.qc)}</td><td>${qcAnChu(s)}</td><td>${qcPc(qcDt(s), 1)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div></details>

  <h3 class="qc-h2" id="qc-live">LIVE có đáng chạy quảng cáo</h3>
  <p class="qc-note">So bằng đủ chi phí cho mỗi đơn: video tốn tiền quảng cáo và hoa hồng KOC, LIVE tốn tiền quảng cáo và lương live. Hoa hồng là số TikTok ước tính.</p>
  <div class="qc-card qc-cmp">${vd || ld ? hang('Video', v, 'hoa hồng KOC', vd) + hang('LIVE', l, 'lương live', ld)
    + '<div class="qc-leg"><span><i class="qc-s1"></i>Tiền quảng cáo</span><span><i class="qc-s2"></i>Hoa hồng KOC (video) hoặc lương live (LIVE)</span></div>' : '<p>Tháng này không có đơn từ quảng cáo TikTok.</p>'}</div>

  ${cv.html}`;
  if (cv.K.length) qcVeKoc(cv.K);
}

// 2 dòng kết luận tăng/giảm tiền + thẻ từng sàn: dùng chung cho tháng (số chốt) và tuần (ước tính)
function qcKetLuan(o, ky){
  const A = [], uoc = ky === 'Tuần' ? 'khoảng ' : '';
  for (const k of ['tt', 'sp']){
    const s = o[k];
    if (!s){ A.push(['qc-tien', 'Tiền quảng cáo ' + QC_SAN[k], qcTag('off', 'Chưa có số'), ky + ' này máy chưa đủ số để ước tính.']); continue; }
    const c = qcDen(s)[0], tran = Math.max(0, s.lai * QC_TRAN.vang);
    const kl = { good: 'Giữ, còn chỗ tăng', mid: 'Đừng tăng thêm', bad: 'Nên giảm', off: 'Không chạy' }[c];
    A.push(['qc-tien', 'Tiền quảng cáo ' + QC_SAN[k], qcTag(c, kl), c === 'off' ? ky + ' này không chạy quảng cáo.'
      : `Ads/Lợi nhuận ${uoc}${qcAnChu(s)}, ads/DT ${qcPc(qcDt(s), 1)}. ` + (c === 'good'
        ? `Đang chi ${qcTr(s.qc)}, mức xanh tối đa là ${qcTr(tran)}.` : `Đang chi ${qcTr(s.qc)}, về ${qcTr(tran)} mới xanh.`)]);
  }
  return A;
}

function qcTheSan(k, s){
  if (!s) return `<div class="qc-card qc-san"><div class="qc-st"><b>${QC_SAN[k]}</b>${qcTag('off', 'Chưa có số')}</div></div>`;
  const [c, t] = qcDen(s), p = qcAn(s);
  return `<div class="qc-card qc-san qc-${c}"><div class="qc-st"><b>${QC_SAN[k]}</b>${qcTag(c, t)}</div>
    <div class="qc-doi"><p class="qc-big">${qcAnChu(s)} <small>ads/Lợi nhuận</small></p><p class="qc-big">${qcPc(qcDt(s), 1)} <small>ads/DT</small></p></div>
    <div class="qc-meter"><b style="width:${Math.min(100, p * 100)}%"></b><span style="left:25%"></span><span style="left:40%"></span><em style="left:25%">25%</em><em style="left:40%">40%</em></div>
    <dl><dt>Doanh thu</dt><dd>${qcTr(s.dt)}</dd><dt>Lợi nhuận trước quảng cáo</dt><dd>${qcTr(s.lai)}</dd><dt>Tiền quảng cáo</dt><dd>${qcTr(s.qc)}</dd><dt>Lợi nhuận còn lại</dt><dd>${qcTr(s.lai - s.qc)}</dd><dt>Chi ads tối đa để xanh</dt><dd>${qcTr(Math.max(0, s.lai * QC_TRAN.vang))}</dd></dl></div>`;
}

const qcTraLoi = (A) => A.map(a => `<button type="button" data-go="${a[0]}"><span class="qc-q">${a[1]}</span>${a[2]}<span class="qc-w">${a[3]}</span></button>`).join('');

function qcDatChon(ks, chon, nhan, chu){
  document.getElementById('qc-nhan').textContent = nhan;
  const el = document.getElementById('qc-m');
  el.innerHTML = ks.slice().reverse().map(k => `<option value="${k}">${chu(k)}</option>`).join('');
  el.value = chon;
  document.getElementById('qc-chon').hidden = !ks.length;
}

// 2 dòng kết luận + 2 bảng KOC, video: dùng chung cho xem tháng và xem tuần. ky = 'Tháng' | 'Tuần'
function qcKocVideo(ct, ky, thieuCt){
  const tb = ct && ct.tongKoc && ct.tongKoc.dt ? qcFull(ct.tongKoc) : 0, kyNay = ky.toLowerCase() + ' này';
  const K = tb ? ct.koc.map(e => ({ ...e, x: qcXep(e, tb) })) : [];
  const V = tb ? ct.video.filter(e => e.qc > 0).map(e => ({ ...e, x: qcXep(e, tb) })) : [];
  const dong = [];
  if (!tb){
    const chu = thieuCt || `${ky} này không có video nào chạy quảng cáo.`, t = qcTag('off', thieuCt ? 'Chưa có số' : 'Không chạy');
    dong.push(['qc-koc', 'KOC', t, chu], ['qc-vid', 'Video', t, chu]);
  } else {
    const kt = K.filter(e => e.x === 'tot').sort((a, b) => b.don - a.don), kd = K.filter(e => e.x === 'dat').length;
    dong.push(['qc-koc', 'KOC', kt.length ? qcTag('good', kt.length + ' người nên book thêm') : qcTag('off', 'Chưa đủ số'),
      (kt.length ? `Bán nhiều nhất trong nhóm này: ${kt.slice(0, 3).map(e => qcTen(e.ten)).join(', ')}.` : `Không ai vừa đủ ${QC_DON_TOI_THIEU} đơn vừa rẻ hơn trung bình.`) + (kd ? ` Có ${kd} người đang đắt.` : '')]);
    const v1 = V[0], sh = v1 ? v1.qc / ct.tongVideo : 0, vt = V.filter(e => e.x === 'tot' && e !== v1).length;
    dong.push(['qc-vid', 'Video', !v1 ? qcTag('off', 'Không chạy') : sh >= 0.25 ? qcTag('mid', 'Dồn vào 1 video') : vt ? qcTag('good', vt + ' video nên làm thêm') : qcTag('off', 'Chưa đủ số'),
      v1 ? `Video của ${qcTen(v1.tk)} một mình ăn ${qcPc(sh)} tiền quảng cáo video.` + (vt ? ` ${vt} video khác bán rẻ hơn trung bình.` : '') : `${ky} này không có video nào chạy quảng cáo.`]);
  }
  const html = `<h3 class="qc-h2" id="qc-koc">KOC nào nên book tiếp</h3>
  ${tb ? `<p class="qc-note">Chi phí gồm tiền quảng cáo và hoa hồng ước tính. Trung bình ${ct.soKoc} KOC có chạy quảng cáo ${kyNay} là ${qcPc(tb, 1)} doanh thu. Người có từ ${QC_DON_TOI_THIEU} đơn và rẻ hơn ít nhất 1 điểm thì nên book thêm, đắt hơn từ 2 điểm thì xem lại.</p>
  <div class="qc-chips" id="qc-chips"></div><div class="qc-card qc-scroll" id="qc-kocb"></div>` : `<div class="qc-card qc-empty">${thieuCt || `${ky} này không có KOC nào chạy quảng cáo.`}</div>`}

  <h3 class="qc-h2" id="qc-vid">Video nào nên làm thêm</h3>
  ${V.length ? `<p class="qc-note">${V.length} video tốn nhiều tiền nhất, chiếm ${qcPc(V.reduce((a, e) => a + e.qc, 0) / ct.tongVideo)} tiền quảng cáo video. Có ${ct.khongDon.so} video tiêu tiền mà chưa ra đơn, cộng lại ${qcTr(ct.khongDon.qc)}. Video của shop không mất hoa hồng, nhưng chưa tính công quay.</p>
  <div class="qc-card qc-scroll">${qcBang('Video', V, true)}</div>` : `<div class="qc-card qc-empty">${thieuCt || `${ky} này không có video nào chạy quảng cáo.`}</div>`}`;
  return { dong, html, K };
}

/* ===== Theo tuần ===== */
const qcNgayCong = (k, n) => new Date(Date.parse(k + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const qcDM = (k) => k.slice(8) + '/' + k.slice(5, 7);
const qcTenTuan = (k) => qcDM(k) + ' – ' + qcDM(qcNgayCong(k, 6)) + '/' + qcNgayCong(k, 6).slice(0, 4);
const QC_KHOAN = { video: 'Quảng cáo video', live: 'Quảng cáo LIVE', sp: 'Shopee' };

function qcNhanVatCt(ct){
  const x = (o) => ({ ...o, qc: (Number(o.qc) || 0) * (1 + TT_ADS_VAT) });
  return ct ? { ...ct, tongKoc: x(ct.tongKoc), khongDon: x(ct.khongDon), tongVideo: (Number(ct.tongVideo) || 0) * (1 + TT_ADS_VAT), koc: ct.koc.map(x), video: ct.video.map(x) } : null;
}

async function qcTaiTuan(){
  const res = await fetch(sbStoragePublicUrl('ads-tuan/ads-tuan.json') + '?t=' + Date.now(), { cache: 'no-store' });
  if (!res.ok){ if (res.status === 400 || res.status === 404) return {}; throw new Error('HTTP ' + res.status); }
  const j = await res.json(), raw = j.tuan || {}, d = {}, ks = Object.keys(raw).sort();
  const k = (o, vat) => o ? { qc: (Number(o.qc) || 0) * (1 + vat), don: Number(o.don) || 0, dt: Number(o.dt) || 0 } : null;
  qcDoanhSo = j.doanhSo || {};
  // tuần ở giữa mà máy không tải được vẫn hiện, ghi rõ là chưa có số
  for (let w = ks[0]; w && w <= ks[ks.length - 1]; w = qcNgayCong(w, 7)){
    const t = (raw[w] || {}).tt, s = (raw[w] || {}).sp;
    d[w] = { video: k(t && t.video, TT_ADS_VAT), live: k(t && t.live, TT_ADS_VAT), sp: k(s, SP_ADS_VAT), ct: qcNhanVatCt(t && t.ct) };
  }
  return d;
}

// tháng đã chốt gần nhất, không muộn hơn tháng của ngày chủ nhật tuần đó
function qcThangChuan(w){
  const ds = qcDoanhSo.thang || {}, den = qcNgayCong(w, 6).slice(0, 7);
  return Object.keys(qcData || {}).filter(m => m <= den && qcData[m].xong && ds[m] && ds[m].tt > 0 && ds[m].sp > 0).pop() || null;
}

// % ads của tuần (ước tính): đơn đặt trong tuần × tỷ lệ lợi nhuận, doanh thu trên đơn đặt của tháng chuẩn
function qcUocTuan(w){
  const o = qcTuan[w], dat = (qcDoanhSo.tuan || {})[w], m = qcThangChuan(w), kq = {};
  const qc = { tt: o.video && o.live ? o.video.qc + o.live.qc : null, sp: o.sp ? o.sp.qc : null };
  for (const k of ['tt', 'sp']){
    if (!m || !dat || !dat[k] || qc[k] === null){ kq[k] = null; continue; }
    const g = dat[k] / qcDoanhSo.thang[m][k];
    kq[k] = { dt: qcData[m][k].dt * g, lai: qcData[m][k].lai * g, qc: qc[k] };
  }
  return kq;
}

function qcVeTuan(){
  const ks = Object.keys(qcTuan), body = document.getElementById('qc-body');
  qcDatChon(ks, qcTuanSel, 'Tuần', qcTenTuan);
  if (!ks.length){ body.innerHTML = '<div class="qc-card qc-empty">Chưa có tuần nào. Máy tải số tuần trước vào sáng thứ 2.</div>'; return; }
  const o = qcTuan[qcTuanSel], tr = qcTuan[qcNgayCong(qcTuanSel, -7)] || {}, moi = (e) => e && e.don ? e.qc / e.don : 0;
  const A = Object.keys(QC_KHOAN).map(k => {
    const e = o[k], g = moi(e), g0 = moi(tr[k]);
    if (!e) return ['qc-gia', QC_KHOAN[k], qcTag('off', 'Chưa có số'), 'Tuần này máy chưa tải được file.'];
    if (!e.qc) return ['qc-gia', QC_KHOAN[k], qcTag('off', 'Không chạy'), 'Tuần này không chạy quảng cáo.'];
    if (!g) return ['qc-gia', QC_KHOAN[k], qcTag('bad', 'Chưa ra đơn'), `Đã chi ${qcTr(e.qc)} mà chưa ra đơn nào.`];
    const l = g0 ? g / g0 - 1 : 0, it = e.don < QC_DON_TOI_THIEU || (g0 && tr[k].don < QC_DON_TOI_THIEU);
    const t = !g0 ? qcTag('off', 'Chưa so được') : it ? qcTag('off', 'Còn ít đơn') : l > QC_LECH_TUAN ? qcTag('bad', 'Đắt lên ' + qcPc(l)) : l < -QC_LECH_TUAN ? qcTag('good', 'Rẻ đi ' + qcPc(-l)) : qcTag('good', 'Ổn định');
    return ['qc-gia', QC_KHOAN[k], t, `Chi ${qcTr(e.qc)}, ra ${e.don.toLocaleString('vi-VN')} đơn, mỗi đơn ${qcDong(g)}` + (g0 ? ` (tuần trước ${qcDong(g0)}).` : '.')];
  });
  const U = {}, uoc = qcUocTuan(qcTuanSel), chuan = qcThangChuan(qcTuanSel);
  const cv = qcKocVideo(o.ct, 'Tuần', o.ct ? '' : 'Tuần này máy chưa tải được file TikTok.');
  const cu = ks.slice(-12); ks.forEach(w => { U[w] = qcUocTuan(w); });
  const mx = Math.max(1, ...cu.flatMap(w => Object.keys(QC_KHOAN).map(k => moi(qcTuan[w][k]))));
  const buoc = [2000, 5000, 10000, 20000, 50000, 100000, 200000].find(b => b * 4 >= mx) || Math.ceil(mx / 4);
  const td = (e) => e ? `<td>${qcTr(e.qc)}</td><td>${e.don.toLocaleString('vi-VN')}</td><td>${e.don ? qcDong(e.qc / e.don) : '–'}</td>` : '<td colspan="3">Chưa có số</td>';
  body.innerHTML = `
  <div class="qc-card qc-ans">${qcTraLoi(qcKetLuan(uoc, 'Tuần').concat(A, cv.dong))}</div>
  <h3 class="qc-h2" id="qc-tien">Tăng hay giảm tiền (ước tính)</h3>
  <p class="qc-note">${chuan ? `Lấy tiền đơn đặt trong tuần trên Sapo, trừ đơn huỷ, nhân với tỷ lệ của tháng ${qcThang(chuan)}: cứ 100đ đơn đặt thì lợi nhuận trước quảng cáo còn ${['tt', 'sp'].map(k => `${Math.round(qcData[chuan][k].lai / qcDoanhSo.thang[chuan][k] * 100)}đ (${QC_SAN[k]})`).join(', ')}. Dùng để chỉnh sớm; TikTok có thể lệch vài điểm, Shopee lệch nhiều hơn khi ít đơn. Số chốt xem ở Theo tháng. Dưới 25% là xanh, 25–40% là vàng, trên 40% là đỏ. Tiền quảng cáo đã gồm VAT.` : 'Chưa có tháng đã chốt để ước tính.'}</p>
  <div class="qc-two">${['tt', 'sp'].map(k => qcTheSan(k, uoc[k])).join('')}</div>
  <div class="qc-two qc-trend">${['ln', 'dt'].map(l => ['tt', 'sp'].map(k => qcCot(k, cu, l, U, qcTuanSel, qcDM, w => 'tuần ' + qcTenTuan(w))).join('')).join('')}</div>
  <h3 class="qc-h2" id="qc-gia">Tiền quảng cáo mỗi đơn</h3>
  <p class="qc-note">Chỉ tính tiền quảng cáo, đã gồm VAT (TikTok 10%, Shopee 8%). Chưa gồm hoa hồng KOC và lương live, nên đừng so video với LIVE ở đây; muốn so thì xem theo tháng. Đơn là số sàn ghi cho quảng cáo, vài ngày sau còn có thể tăng thêm. Lệch quá 15% so với tuần trước mới tính là đắt lên hay rẻ đi.</p>
  <div class="qc-three">${Object.keys(QC_KHOAN).map(k => qcCotTuan(k, cu, buoc, moi)).join('')}</div>
  <details><summary>Xem bảng số các tuần</summary><div class="qc-card qc-scroll"><table class="qc-tb"><thead><tr><th>Tuần</th>${['TikTok', 'Shopee'].map(t => `<th>${t}<br>% ads/LN</th><th>${t}<br>% ads/DT</th>`).join('')}${Object.values(QC_KHOAN).map(t => `<th>${t}<br>tiền QC</th><th>${t}<br>đơn</th><th>${t}<br>mỗi đơn</th>`).join('')}</tr></thead>
    <tbody>${ks.slice().reverse().map(w => `<tr><td>${qcTenTuan(w)}</td>${['tt', 'sp'].map(k => U[w][k] ? `<td>${qcAnChu(U[w][k])}</td><td>${qcPc(qcDt(U[w][k]), 1)}</td>` : '<td>–</td><td>–</td>').join('')}${Object.keys(QC_KHOAN).map(k => td(qcTuan[w][k])).join('')}</tr>`).join('')}</tbody></table></div></details>
  ${cv.html}`;
  if (cv.K.length) qcVeKoc(cv.K);
}

function qcCotTuan(k, ks, buoc, moi){
  const W = 340, H = 200, x0 = 40, y0 = 164, h = 136, bw = (W - x0 - 6) / Math.max(4, ks.length), Y = v => y0 - v / (buoc * 4) * h;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${QC_KHOAN[k]}: tiền quảng cáo mỗi đơn theo tuần">`;
  for (let i = 0; i <= 4; i++) s += `<line x1="${x0}" x2="${W - 6}" y1="${Y(i * buoc)}" y2="${Y(i * buoc)}" stroke="var(--line)"/><text x="${x0 - 6}" y="${Y(i * buoc) + 4}" text-anchor="end">${(i * buoc / 1000).toLocaleString('vi-VN')}k</text>`;
  ks.forEach((w, i) => {
    const e = qcTuan[w][k], g = moi(e), x = x0 + i * bw + bw / 2, b = Math.min(24, bw - 6), t = Y(g), r = Math.min(4, y0 - t), ch = w === qcTuanSel;
    if (g) s += `<path d="M${x - b / 2} ${y0}V${t + r}q0 ${-r} ${r} ${-r}H${x + b / 2 - r}q${r} 0 ${r} ${r}V${y0}Z" fill="${ch ? 'var(--accent)' : 'var(--ink-faint)'}"/>`;
    if (ch) s += `<text class="qc-v" x="${x}" y="${t - 6}" text-anchor="middle">${g ? qcSo(g / 1000, 1) + 'k' : '–'}</text>`;
    if (ks.length <= 6 || ch || (ks.length - 1 - i) % 3 === 0) s += `<text x="${x}" y="${y0 + 18}" text-anchor="middle"${ch ? ' class="qc-v"' : ''}>${qcDM(w)}</text>`;
    s += `<rect class="qc-hit" data-m="${w}" data-t="${QC_KHOAN[k]} tuần ${qcTenTuan(w)}: ${e ? `${qcTr(e.qc)}, ${e.don} đơn` : 'chưa có số'}" x="${x0 + i * bw}" y="10" width="${bw}" height="${H - 12}"/>`;
  });
  return `<div class="qc-card qc-chart"><b>${QC_KHOAN[k]}</b>${s}</svg></div>`;
}

function qcVeKoc(K){
  const L = { all: 'Đủ đơn để xét', tot: 'Nên book thêm', giu: 'Giữ như cũ', dat: 'Đang đắt', it: 'Còn ít đơn' };
  const chon = (k) => K.filter(e => k === 'all' ? e.x !== 'it' : e.x === k);
  document.getElementById('qc-chips').innerHTML = Object.keys(L).map(k => `<button type="button" data-k="${k}" aria-pressed="${k === qcLoc}">${L[k]} (${chon(k).length})</button>`).join('');
  const ds = chon(qcLoc);
  document.getElementById('qc-kocb').innerHTML = ds.length ? qcBang('KOC', ds, false) : '<p class="qc-empty">Không có KOC nào trong nhóm này.</p>';
}

function qcBang(dau, ds, laVideo){
  const N = laVideo ? QC_NHAN_VID : QC_NHAN_KOC;
  const ten = (e) => {
    if (!laVideo) return `<b>${qcTen(e.ten)}</b><small>${e.soVideo} video có chạy quảng cáo</small>`;
    const chu = qcTen(e.tk) + (e.shop ? ' (video của shop)' : '');
    // TikTok tự chuyển về đúng tài khoản theo ID bài, không cần biết @ của KOC
    return (/^\d{10,}$/.test(e.id) ? `<a href="https://www.tiktok.com/@${e.shop ? 'sometime.official' : 'x'}/video/${e.id}" target="_blank" rel="noopener">${chu}</a>` : `<b>${chu}</b>`) + `<small>${qcTen(e.ten) || 'Không có chú thích'}</small>`;
  };
  const o = (l, v) => `<td data-l="${l}">${v}</td>`;
  return `<table class="qc-tb qc-gap"><thead><tr><th>${dau}</th>${laVideo ? '<th>Ngày đăng</th>' : ''}<th>Đơn</th>${laVideo ? '' : '<th>Doanh thu</th>'}<th>Quảng cáo</th><th>Hoa hồng</th><th>Chi phí mỗi đơn</th><th>Chi phí trên<br>doanh thu</th><th class="qc-l">Gợi ý</th></tr></thead><tbody>`
    + ds.map(e => `<tr><td class="qc-n">${ten(e)}</td>${laVideo ? o('Đăng', esc(e.ngay.split('-').reverse().join('/'))) : ''}${o('Đơn', e.don.toLocaleString('vi-VN'))}${laVideo ? '' : o('Doanh thu', qcTr(e.dt))}${o('Quảng cáo', qcTr(e.qc))}${o('Hoa hồng', e.hh ? qcTr(e.hh) : '–')}${o('Mỗi đơn', e.don ? qcDong((e.qc + e.hh) / e.don) : '–')}${o('Trên DT', e.dt ? qcPc(qcFull(e), 1) : '–')}<td class="qc-l">${qcTag(...N[e.x])}</td></tr>`).join('') + '</tbody></table>';
}

// loai: 'ln' = % ads/Lợi nhuận, 'dt' = % ads/DT. 2 sàn cùng loại dùng chung thang để so được bằng mắt
function qcCot(k, ks, loai, D, chon, nhan, tenKy){
  const ln = loai === 'ln', gia = s => !s ? 0 : ln ? qcAn(s) : qcDt(s), ten = `${QC_SAN[k]}: % ads/${ln ? 'Lợi nhuận' : 'DT'}`;
  const buoc = ln ? 0.2 : 0.05, mx = ln ? 1 : Math.max(2, Math.ceil(Math.max(...ks.flatMap(m => ['tt', 'sp'].map(x => D[m][x] ? qcDt(D[m][x]) : 0))) / buoc)) * buoc;
  const W = 480, H = 210, x0 = 40, y0 = 172, h = 144, bw = (W - x0 - 60) / Math.max(4, ks.length), Y = p => y0 - Math.min(p, mx) / mx * h;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${ten}">`;
  for (let g = 0; g < mx + 0.001; g += buoc) s += `<line x1="${x0}" x2="${W - 60}" y1="${Y(g)}" y2="${Y(g)}" stroke="var(--line)"/><text x="${x0 - 6}" y="${Y(g) + 4}" text-anchor="end">${qcPc(g)}</text>`;
  ks.forEach((m, i) => {
    const p = gia(D[m][k]), x = x0 + i * bw + bw / 2, b = Math.min(20, bw - 6), t = Y(p), r = Math.min(4, y0 - t), ch = m === chon;
    if (p > 0) s += `<path d="M${x - b / 2} ${y0}V${t + r}q0 ${-r} ${r} ${-r}H${x + b / 2 - r}q${r} 0 ${r} ${r}V${y0}Z" fill="${ch ? 'var(--accent)' : 'var(--ink-faint)'}"/>`;
    if (ch) s += `<text class="qc-v" x="${x}" y="${t - 6}" text-anchor="middle">${!D[m][k] ? '–' : p === Infinity ? 'hơn 100%' : qcPc(p, ln ? 0 : 1)}</text>`;
    if (nhan(m).length < 4 || ks.length <= 6 || ch || (ks.length - 1 - i) % 3 === 0) s += `<text x="${x}" y="${y0 + 18}" text-anchor="middle"${ch ? ' class="qc-v"' : ''}>${nhan(m)}</text>`;
  });
  if (ln) for (const [g, a, b] of [[QC_TRAN.vang, 'Vàng', '25%'], [QC_TRAN.do, 'Đỏ', '40%']]) s += `<line x1="${x0}" x2="${W - 60}" y1="${Y(g)}" y2="${Y(g)}" stroke="var(--ink-soft)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W - 56}" y="${Y(g) + 4}">${a} ${b}</text>`;
  ks.forEach((m, i) => { const q = D[m][k]; s += `<rect class="qc-hit" data-m="${m}" data-t="${QC_SAN[k]} ${tenKy(m)}: ${!q ? 'chưa có số' : `${ln ? qcAnChu(q) : qcPc(qcDt(q), 1)} = quảng cáo ${qcTr(q.qc)} ÷ ${ln ? 'lợi nhuận ' + qcTr(q.lai) : 'doanh thu ' + qcTr(q.dt)}`}" x="${x0 + i * bw}" y="10" width="${bw}" height="${H - 12}"/>`; });
  return `<div class="qc-card qc-chart"><b>${ten}</b>${s}</svg></div>`;
}

function wireAds(){
  const sc = document.getElementById('screen-ads'), tip = document.getElementById('qc-tip');
  const doi = (m) => {
    qcLoc = 'all'; tip.style.display = 'none';
    if (qcKieu === 'tuan'){ qcTuanSel = m; qcVeTuan(); } else { qcSel = m; qcVe(); }
  };
  sc.addEventListener('change', (e) => { if (e.target.id === 'qc-m') doi(e.target.value); });
  sc.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]'), cot = e.target.closest('[data-m]'), loc = e.target.closest('[data-k]'), kieu = e.target.closest('[data-kieu]');
    if (go) document.getElementById(go.dataset.go).scrollIntoView({ behavior: 'smooth' });
    else if (kieu){
      if (kieu.dataset.kieu === qcKieu) return;
      qcKieu = kieu.dataset.kieu; qcLoc = 'all';
      sc.querySelectorAll('[data-kieu]').forEach(b => b.setAttribute('aria-pressed', b === kieu));
      document.getElementById('qc-chon').hidden = true;
      document.getElementById('qc-body').innerHTML = '<p class="up-status">Đang tải…</p>';
      refreshAds();
    }
    else if (cot) doi(cot.dataset.m);
    else if (loc){
      qcLoc = loc.dataset.k;
      const ct = (qcKieu === 'tuan' ? qcTuan[qcTuanSel] : qcData[qcSel]).ct, tb = qcFull(ct.tongKoc);
      qcVeKoc(ct.koc.map(x => ({ ...x, x: qcXep(x, tb) })));
      sc.querySelector(`[data-k="${qcLoc}"]`).focus();
    }
  });
  const an = () => { tip.style.display = 'none'; };
  sc.addEventListener('pointerleave', an);
  sc.addEventListener('pointermove', (e) => {
    const t = e.target.closest('[data-t]');
    if (!t){ an(); return; }
    tip.textContent = t.dataset.t; tip.style.display = 'block';
    tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px';
    tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 12) + 'px';
  });
}

function qcStyle(){
  return `<style>
  .qc{--qc-a:#257de0;--qc-b:#f47230;font-size:14px;line-height:1.5}
  .qc p{margin:0}.qc-top{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin:4px 0 16px}
  .qc-h1{font-size:22px;margin:0}.qc-h2{font-size:18px;margin:40px 0 4px;scroll-margin-top:12px}
  .qc-note{color:var(--ink-soft);font-size:13px;max-width:72ch;margin-bottom:14px!important}
  .qc select,.qc-chips button{font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--line-strong);border-radius:8px;padding:9px 12px;min-height:40px;cursor:pointer}
  .qc select{font-weight:700;font-size:16px}.qc :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
  .qc-card{background:var(--surface);border:1px solid var(--line);border-radius:10px;min-width:0}
  .qc-ans{overflow:hidden}.qc-ans button{display:grid;grid-template-columns:180px 180px 1fr;gap:16px;width:100%;padding:14px 18px;font:inherit;color:inherit;text-align:left;background:none;border:0;border-top:1px solid var(--line);align-items:baseline;cursor:pointer}
  .qc-ans button:first-child{border-top:0}.qc-ans button:hover{background:var(--surface-soft)}.qc-q{color:var(--ink-soft)}
  .qc-tag{display:inline-flex;align-items:center;gap:7px;font-weight:600;white-space:nowrap}.qc-tag i{width:10px;height:10px;border-radius:50%;flex:none;background:var(--qc-c)}
  .qc-tag.qc-bad i{border-radius:2px}.qc-tag.qc-mid i{border-radius:2px;transform:rotate(45deg) scale(.85)}.qc-tag.qc-off i{background:none;border:2px solid var(--qc-c)}
  .qc-good{--qc-c:var(--good)}.qc-mid{--qc-c:var(--proc)}.qc-bad{--qc-c:var(--warn)}.qc-off{--qc-c:var(--ink-faint)}
  .qc-two{display:grid;grid-template-columns:1fr 1fr;gap:16px}.qc-trend{margin-top:16px}.qc-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.qc-dk{display:flex;gap:10px 16px;align-items:center;flex-wrap:wrap}.qc-dk .qc-chips{margin:0}
  .qc-san{padding:18px}.qc-st{display:flex;justify-content:space-between;gap:12px}
  .qc-big{font-size:32px;font-weight:700;line-height:1.2;margin-top:8px!important}.qc-big small{font-size:14px;font-weight:400;color:var(--ink-soft)}
  .qc-doi{display:flex;gap:4px 28px;flex-wrap:wrap}
  .qc-meter{position:relative;height:10px;border-radius:5px;background:var(--surface-soft);margin:12px 0 36px}.qc-meter b{display:block;height:100%;border-radius:5px;background:var(--qc-c)}
  .qc-meter span{position:absolute;top:-3px;height:16px;border-left:1.5px solid var(--ink-soft)}.qc-meter em{position:absolute;top:14px;font-style:normal;font-size:12px;color:var(--ink-soft);transform:translateX(-50%)}
  .qc dl{display:grid;grid-template-columns:1fr auto;gap:5px 12px;margin:0}.qc dt{color:var(--ink-soft)}.qc dd{margin:0;text-align:right;font-weight:600;font-variant-numeric:tabular-nums}
  .qc-chart{padding:16px 18px 10px}.qc-chart svg{display:block;width:100%;height:auto;margin-top:8px}.qc-chart text{font-size:12px;fill:var(--ink-soft)}.qc-chart .qc-v{fill:var(--ink);font-weight:700}.qc-hit{fill:transparent;cursor:pointer}
  .qc-cmp{padding:18px}.qc-row{margin-bottom:18px}.qc-rh{display:flex;justify-content:space-between;gap:4px 12px;margin-bottom:6px;flex-wrap:wrap}
  .qc-seg{display:flex;gap:2px;height:28px}.qc-seg div{border-radius:4px;color:#fff;padding-left:8px;line-height:28px;font-size:13px;font-weight:600;white-space:nowrap;min-width:0}
  .qc-s1{background:var(--qc-a)}.qc-s2{background:var(--qc-b)}.qc-seg .qc-s2{color:#0b0b0b}
  .qc-leg{display:flex;gap:6px 18px;flex-wrap:wrap;font-size:13px;color:var(--ink-soft)}.qc-leg span{display:flex;align-items:center;gap:7px}.qc-leg i{width:10px;height:10px;border-radius:3px;flex:none}
  .qc-chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.qc-chips button{padding:6px 12px}.qc-chips button[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent);font-weight:600}
  .qc-scroll{overflow-x:auto}.qc-tb{border-collapse:collapse;width:100%}.qc-tb th,.qc-tb td{padding:10px 12px;text-align:right;border-top:1px solid var(--line);font-variant-numeric:tabular-nums;white-space:nowrap}
  .qc-tb thead th{border-top:0;font-size:12.5px;font-weight:600;color:var(--ink-soft);vertical-align:bottom}.qc-tb th:first-child,.qc-tb td:first-child{text-align:left;padding-left:18px}.qc-tb th.qc-l,.qc-tb td.qc-l{text-align:left;padding-right:18px}
  .qc-tb td.qc-n{white-space:normal;min-width:190px;max-width:330px;overflow-wrap:anywhere}.qc-n a{color:var(--accent);font-weight:600}.qc-n small{display:block;color:var(--ink-soft);font-size:12.5px}
  .qc details{margin-top:12px}.qc summary{cursor:pointer;color:var(--accent);padding:8px 0}.qc-empty{padding:20px 18px!important;color:var(--ink-soft)}
  #qc-tip{position:fixed;pointer-events:none;background:var(--ink);color:var(--bg);border-radius:8px;padding:8px 11px;font-size:13px;display:none;z-index:99;max-width:240px}
  @media(max-width:760px){.qc-two,.qc-three{grid-template-columns:minmax(0,1fr)}.qc-ans button{grid-template-columns:1fr auto;gap:4px 12px;padding:13px 16px}.qc-w{grid-column:1/-1}
   .qc-gap thead{display:none}.qc-gap,.qc-gap tbody{display:block}.qc-gap tr{display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;padding:12px 16px;border-top:1px solid var(--line)}.qc-gap tr:first-child{border-top:0}
   .qc-gap td,.qc-gap td:first-child,.qc-gap td.qc-l{display:flex;justify-content:space-between;gap:8px;border:0;padding:0;font-weight:600}.qc-gap td::before{content:attr(data-l);color:var(--ink-soft);font-weight:400}
   .qc-gap td.qc-n{display:block;grid-column:1/-1;max-width:none}.qc-gap td.qc-n::before,.qc-gap td.qc-l::before{content:none}.qc-gap td.qc-l{grid-column:1/-1}.qc-n small{font-weight:400}}
  </style>`;
}
