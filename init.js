/* ============================================================
   Page wiring: upload dropzone, compute, lưu/xem lịch sử + thư viện file
   qua Supabase (thay cho cơ chế claude.use('artifact') của bản Artifact cũ).
   ROLE_META (sàn/loại/bắt buộc theo từng vai trò file) định nghĩa ở calc.js,
   dùng chung với detectFile() — xem calc.js để biết chi tiết nhận diện.
   ============================================================ */
let selectedFiles = {}; // role -> File, suy ra từ detectedFiles mỗi lần thay đổi
let currentResult = null;
let HISTORY = []; // [{id, label, period_start, period_end, created_at}] — chưa có "data" đầy đủ, tải khi chọn xem
let detectedFiles = []; // [{file, role, platform, typeLabel, monthKey, monthLabel, readError, error}]
let libraryRows = []; // bản ghi monthly_reports kèm cột files, tải khi mở tab thư viện
let restoreContext = null; // {label, recordId} — khi đang khôi phục file sau khi xoá 1 file sai

// ---------- Supabase config — cố định trong code ----------
// App chỉ phục vụ đúng 1 chủ shop, dùng chung 1 project Supabase duy nhất nên
// không cần bắt nhập tay URL/key mỗi lần mở trên trình duyệt/thiết bị mới.
// Đây là anon/publishable key — đúng loại key Supabase thiết kế để nhúng công
// khai vào code phía client (không phải secret key); ranh giới bảo mật thật sự
// nằm ở chính sách Row Level Security (RLS) cấu hình trên bảng/bucket, không
// phải ở việc giấu key này.
const SUPABASE_URL = 'https://dyvublxyrldmmnsrfvpz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5dnVibHh5cmxkbW1uc3JmdnB6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg1MzU4MzMsImV4cCI6MjEwNDExMTgzM30.jM3hD0hNMZ5osaZHDDe5PSm9rQ1Jr6IdWFF0VjT1edI';

function getConfig(){
  return { url: SUPABASE_URL, key: SUPABASE_ANON_KEY };
}

async function sbFetch(path, opts){
  const c = getConfig();
  if (!c.url || !c.key) throw new Error('Chưa cấu hình Supabase.');
  opts = opts || {};
  const headers = Object.assign({
    'apikey': c.key,
    'Authorization': 'Bearer ' + c.key,
    'Content-Type': 'application/json',
  }, opts.headers || {});
  const res = await fetch(c.url + '/rest/v1/' + path, Object.assign({}, opts, { headers }));
  if (!res.ok){
    let msg = res.status + ' ' + res.statusText;
    try { const j = await res.json(); if (j.message) msg += ' — ' + j.message; } catch (e){}
    throw new Error(msg);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// (29/12/2026) Supabase trả TỐI ĐA 1.000 dòng mỗi lần gọi, dù đường dẫn có ghi
// limit=5000 — phần còn lại bị cắt IM LẶNG (đã dính: tab KOC mất 196/1.196 dòng
// koc_channel_stats, mọi số tổng thấp hơn thật). Hàm này tải từng trang 1.000
// dòng cho tới hết. `path` KHÔNG được có limit/offset và PHẢI có order ổn định
// (kết thúc bằng 1 cột không trùng, vd id) kẻo trang sau lặp/sót dòng.
async function sbFetchAll(path){
  const PAGE = 1000, out = [];
  const sep = path.includes('?') ? '&' : '?';
  for (let off = 0; off < 100000; off += PAGE){
    const rows = await sbFetch(path + sep + 'limit=' + PAGE + '&offset=' + off) || [];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

// ---------- Storage: lưu file Excel gốc kèm mỗi lần lưu lịch sử ----------
const STORAGE_BUCKET = 'monthly-files';

function slugifyForPath(label){
  const s = String(label)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-+|-+$)/g, '');
  return s || ('bao-cao-' + Date.now());
}

async function sbStorageUpload(path, file){
  const c = getConfig();
  if (!c.url || !c.key) throw new Error('Chưa cấu hình Supabase.');
  const res = await fetch(c.url + '/storage/v1/object/' + STORAGE_BUCKET + '/' + path.split('/').map(encodeURIComponent).join('/'), {
    method: 'POST',
    headers: {
      'apikey': c.key,
      'Authorization': 'Bearer ' + c.key,
      'Content-Type': file.type || 'application/octet-stream',
      'x-upsert': 'true',
    },
    body: file,
  });
  if (!res.ok){
    let msg = res.status + ' ' + res.statusText;
    try { const j = await res.json(); if (j.message) msg += ' — ' + j.message; } catch (e){}
    throw new Error(msg);
  }
}

function sbStoragePublicUrl(path){
  const c = getConfig();
  return c.url + '/storage/v1/object/public/' + STORAGE_BUCKET + '/' + path.split('/').map(encodeURIComponent).join('/');
}

async function sbStorageDelete(path){
  const c = getConfig();
  if (!c.url || !c.key) throw new Error('Chưa cấu hình Supabase.');
  const res = await fetch(c.url + '/storage/v1/object/' + STORAGE_BUCKET + '/' + path.split('/').map(encodeURIComponent).join('/'), {
    method: 'DELETE',
    headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + c.key },
  });
  if (!res.ok){
    let msg = res.status + ' ' + res.statusText;
    try { const j = await res.json(); if (j.message) msg += ' — ' + j.message; } catch (e){}
    throw new Error(msg);
  }
}

function safeStorageFilename(name){
  const idx = name.lastIndexOf('.');
  const base = idx > 0 ? name.slice(0, idx) : name;
  const ext = idx > 0 ? name.slice(idx) : '';
  const safeBase = base
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/(^-+|-+$)/g, '') || 'file';
  return safeBase + ext;
}

async function uploadOriginalFiles(labelSlug){
  const uploaded = [];
  for (const key of Object.keys(selectedFiles)){
    const file = selectedFiles[key];
    const path = labelSlug + '/' + key + '__' + safeStorageFilename(file.name);
    try {
      await sbStorageUpload(path, file);
      uploaded.push({ key, name: file.name, path }); // name giữ nguyên gốc để hiển thị
    } catch (err){
      console.error('Tải file gốc lên thất bại (' + key + '):', err);
    }
  }
  return uploaded;
}

function buildFilesSectionHtml(files){
  if (!files || !files.length) return '';
  return `<div class="files-card" id="files-card">
    <div class="files-title">📎 File gốc đã lưu tháng này (${files.length} file)</div>
    <div class="files-list">
      ${files.map(f => `<a class="files-item" href="${sbStoragePublicUrl(f.path)}" target="_blank" rel="noopener">⬇ ${esc(f.name)}</a>`).join('')}
    </div>
  </div>`;
}

function renderFilesSection(files){
  const el = document.getElementById('files-section');
  if (el) el.innerHTML = buildFilesSectionHtml(files);
}

// ---------- Install-to-homescreen hint ----------
let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const el = document.getElementById('install-hint');
  if (el) el.style.display = 'flex';
});
function buildInstallHintHTML(){
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) return '';
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (isIOS){
    return `<div class="install-hint" id="install-hint">📱 Trên iPhone: bấm nút <b>Chia sẻ</b> (hình vuông mũi tên) → <b>Thêm vào Màn hình chính</b> để mở như app. <button class="ih-close" onclick="this.parentElement.style.display='none'">Ẩn</button></div>`;
  }
  return `<div class="install-hint" id="install-hint" style="display:none;">📱 Cài trang này vào điện thoại để mở nhanh như app. <button id="btn-install">Cài đặt</button><button class="ih-close" onclick="this.parentElement.style.display='none'">Ẩn</button></div>`;
}
function wireInstallHint(){
  const btn = document.getElementById('btn-install');
  if (btn) btn.addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    document.getElementById('install-hint').style.display = 'none';
  });
}

// ---------- Tabs ----------
function buildTabsHTML(){
  return `<div class="tabs" id="tabs">
    <button class="tab-btn active" data-tab="dashboard">Dashboard</button>
    <button class="tab-btn" data-tab="xuhuong">Xu hướng</button>
    <button class="tab-btn" data-tab="live">Live</button>
    <button class="tab-btn" data-tab="library">Tải file &amp; lịch sử</button>
    <button class="tab-btn" data-tab="cskh">Hậu mãi</button>
    <button class="tab-btn" data-tab="cskhstats">Thống kê</button>
    <button class="tab-btn" data-tab="ads">Quảng cáo</button>
    <button class="tab-btn" data-tab="khovan">Kho vận</button>
    <button class="tab-btn" data-tab="koc">Chấm điểm KOC</button>
    <button class="tab-btn" data-tab="skuperf">Hiệu suất SKU</button>
    <button class="tab-btn" data-tab="flashsale">Xuất File Giá</button>
    <button class="tab-btn" data-tab="lailo">Tính lãi lỗ</button>
  </div>`;
}

function switchToTab(tab){
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.getElementById('screen-dashboard').classList.toggle('active', tab === 'dashboard');
  document.getElementById('screen-xuhuong').classList.toggle('active', tab === 'xuhuong');
  if (tab === 'xuhuong') refreshXuHuong(); // đọc lại các tháng đã lưu mỗi lần mở tab (xuhuong.js)
  document.getElementById('screen-live').classList.toggle('active', tab === 'live');
  if (tab === 'live') refreshLive(); // hiệu quả thuê nhân viên live + đối chiếu sàn (live.js, 29/12/2026)
  document.getElementById('screen-library').classList.toggle('active', tab === 'library');
  document.getElementById('screen-cskh').classList.toggle('active', tab === 'cskh');
  document.getElementById('screen-cskhstats').classList.toggle('active', tab === 'cskhstats');
  document.getElementById('screen-ads').classList.toggle('active', tab === 'ads');
  document.getElementById('screen-khovan').classList.toggle('active', tab === 'khovan');
  document.getElementById('screen-koc').classList.toggle('active', tab === 'koc');
  document.getElementById('screen-skuperf').classList.toggle('active', tab === 'skuperf');
  document.getElementById('screen-flashsale').classList.toggle('active', tab === 'flashsale');
  document.getElementById('screen-lailo').classList.toggle('active', tab === 'lailo');
  if (tab === 'library') refreshLibrary();
  if (tab === 'cskh') refreshCskh(); // luôn tải lại khi mở tab (có nút duyệt, nhạy thời gian)
  if (tab === 'cskhstats') refreshCskhStats(); // dùng lại dữ liệu đã tải nếu có
  if (tab === 'ads') refreshAds(); // đọc số tháng đã lưu trong monthly_reports
  if (tab === 'khovan') refreshKhoVan(); // đọc kho-van-thang.json (job PC tính mỗi sáng)
  if (tab === 'koc') refreshKoc();
  if (tab === 'skuperf') refreshSkuPerf(); // tải lười: chỉ fetch JSON khi mở tab
  if (tab === 'flashsale') refreshFlashSale();
  if (tab === 'lailo') refreshLaiLo(); // đọc giá vốn/giá bán từ Google Sheet khi mở tab
}

function refreshDashboardEmptyState(){
  const emptyEl = document.getElementById('dashboard-empty');
  if (!emptyEl) return;
  const hasResults = document.getElementById('results').classList.contains('show');
  emptyEl.style.display = hasResults ? 'none' : '';
}

function wireTabs(){
  document.getElementById('tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (btn) switchToTab(btn.dataset.tab);
  });
}

// ---------- Dashboard (tab 1) — chỉ hiển thị kết quả ----------
// "Xem kỳ" đã gộp thẳng vào widget "Kỳ báo cáo" (to hơn, làm nút chính để
// chọn/xem lại kỳ) theo yêu cầu chủ shop 2026-09-15 — không còn tách riêng
// dòng "Xem kỳ:" + hộp chọn nhỏ như trước.
function buildDashboardHTML(){
  return `
  <div class="topbar">
    <div class="range-card range-card-lg" id="range-card">
      <div class="rc-head">
        <span class="rc-title">Kỳ báo cáo</span>
        <button type="button" class="rc-multi-toggle" id="rc-multi-toggle" style="display:none;">Gộp nhiều tháng</button>
      </div>
      <div class="rc-dropdown" id="rc-dropdown">
        <button type="button" class="rc-select-btn" id="rc-select-btn" aria-haspopup="listbox" aria-expanded="false">
          <span id="rc-select-label">Số liệu vừa tính (chưa lưu)</span>
          <span class="rc-chev">⌄</span>
        </button>
        <div class="rc-panel" id="rc-panel" role="listbox" hidden></div>
      </div>
      <select id="history-select" class="rc-select-native" aria-hidden="true" tabindex="-1"></select>
      <div class="rc-dates-live" id="rc-dates-live"></div>
      <div class="rc-multi-actions" id="rc-multi-actions" hidden>
        <span id="rc-multi-count">Đã chọn 0 tháng</span>
        <button type="button" class="btn-secondary" id="rc-multi-apply" disabled>Xem gộp</button>
        <span class="up-manual-link" id="rc-multi-cancel">Huỷ</span>
      </div>
    </div>
    <button class="btn-secondary" id="btn-refresh-all-history" style="display:none;">🔄 Cập nhật lại lịch sử</button>
    <button class="btn-secondary" id="btn-chot-thang" style="display:none;" title="Tính lại tháng đang xem, gộp thêm file Trả/hoàn của tháng sau — đơn trả rơi sang tháng sau không bị bỏ sót nữa">🔒 Chốt lại tháng</button>
    <div class="legend"><span><i class="i-shopee"></i>Shopee</span><span><i class="i-tiktok"></i>TikTok Shop</span></div>
  </div>
  <div id="files-section"></div>
  <p class="up-status" id="dashboard-empty">Chưa có số liệu — sang tab "Tải file &amp; lịch sử" để tải file lên.</p>
  <div id="results"></div>`;
}

// ---------- Upload UI (tab 2) — dropzone + nhận diện file + tính toán + lịch sử ----------
function buildUploadFlowHTML(){
  return `
  <div class="upload-card">
    <h2>Tải số liệu tháng này</h2>
    <p class="up-sub">Kéo-thả hoặc bấm chọn nhiều file cùng lúc từ Shopee Seller Center &amp; TikTok Shop Partner Center — hệ thống tự đọc tên file và nội dung bên trong để nhận diện đúng sàn, loại báo cáo và tháng, không cần chọn tay từng ô như trước. Chỗ nào chưa đúng thì sửa lại ngay tại dòng tương ứng bên dưới. Mọi tính toán chạy ngay trên trình duyệt của anh, không gửi file lên đâu cả — chỉ khi anh bấm "Lưu vào lịch sử" thì kết quả và các file gốc mới được lưu lên server để xem/tải lại sau này.</p>
    <div class="up-dropzone" id="up-dropzone">
      <input type="file" id="up-multi-input" accept=".xlsx,.xls,.csv" multiple style="display:none;">
      <div class="up-dz-icon">📂</div>
      <div class="up-dz-text"><b>Bấm để chọn file, hoặc kéo-thả cả loạt file vào đây</b><br>Không giới hạn số file, không cần đúng thứ tự</div>
    </div>
    <div class="dl-list" id="dl-list"></div>
    <div class="dl-summary" id="dl-summary" style="display:none;"></div>
    <div class="dl-suggest" id="dl-suggest" style="display:none;"></div>
    <div class="up-actions">
      <button class="btn-primary" id="btn-compute" disabled>Tính toán</button>
      <span class="up-status" id="up-status"></span>
    </div>
  </div>
  <div class="history-bar" id="history-bar" style="display:none;">
    <button class="btn-secondary" id="btn-save-history" disabled>Lưu vào lịch sử</button>
    <span class="hb-note" id="history-note"></span>
  </div>`;
}

// ---------- nhận diện theo tên file — nguồn nhận diện CHÍNH cho mọi loại file
// (tên file các sàn xuất ra khá rõ ràng/đáng tin cậy); detectFile() (calc.js)
// chỉ còn đọc nội dung để xác nhận thêm cho đúng 1 trường hợp: phân biệt
// Income (Shopee) với Tài chính (TikTok) khi 2 file trùng tên gần giống hệt
// nhau (dạng income_...(UTC+7).xlsx không có chữ nào cho biết là sàn nào). ----------
function stripDiacritics(str){
  return String(str || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[_\-.]+/g, ' ');
}

function classifyFileName(filename){
  const n = stripDiacritics(filename);
  const hasTiktok = n.includes('tiktok');
  const hasShopee = n.includes('shopee');
  if (n.includes('cancelled')) return null; // Order.cancelled — dư thừa, đã có trong Order.all
  if (n.includes('return refund')) return 'shopeeReturnRefund';
  if (n.includes('failed delivery')) return 'shopeeFailedDelivery';
  if (n.includes('affiliate') && n.includes('order')) return 'tiktokAffiliateOrders';
  if (n.includes('video analysis') || (n.includes('video') && n.includes('list') && n.includes('analysis'))) return 'tiktokVideoAnalysis';
  if (n.includes('creator list')) return 'tiktokCreatorList';
  if (n.includes('live list')) return 'tiktokLiveList';
  if (n.includes('shop performance')) return 'tiktokShopPerformance';
  // (15/12/2026) 3 file quảng cáo GMV Max TikTok + file quảng cáo Shopee (CSV "Dữ liệu Dịch vụ Hiển thị")
  if (n.includes('creative data')) return 'tiktokAdsCreative';
  if (n.includes('live campaign data')) return 'tiktokAdsLive';
  if (n.includes('product campaign data')) return 'tiktokAdsProduct';
  if (n.includes('dich vu hien thi')) return 'shopeeAds';
  if (hasTiktok && n.includes('tra hang')) return 'tiktokReturns';
  if (hasTiktok && (n.includes('tai chinh') || n.includes('finance'))) return 'tiktokFinance';
  if (n.includes('income')) return 'income';
  if (n.includes('shop stats') || n.includes('shopstats')) return 'shopStats';
  if (hasTiktok && (n.includes('don hang') || n.includes('order'))) return 'tiktokOrders';
  if (n.includes('order all')) return 'shopeeOrders'; // tên file gốc Shopee "Order.all...", không có chữ "shopee"
  if (hasShopee && (n.includes('don hang') || n.includes('order'))) return 'shopeeOrders';
  return null;
}

// ---------- danh sách file đã nhận diện (validation UI) ----------
function roleOptionsHtml(selectedRole){
  const opts = ['<option value="">— Chưa xác định —</option>'];
  Object.entries(ROLE_META).forEach(([key, meta]) => {
    opts.push(`<option value="${key}" ${selectedRole === key ? 'selected' : ''}>${esc(meta.platform + ' — ' + meta.label)}</option>`);
  });
  return opts.join('');
}

function renderDetectedList(){
  const listEl = document.getElementById('dl-list');
  const roleCounts = {};
  detectedFiles.forEach(e => { if (e.role) roleCounts[e.role] = (roleCounts[e.role] || 0) + 1; });
  detectedFiles.forEach(e => {
    if (e.readError) e.error = e.readError;
    else if (!e.role) e.error = 'Chưa nhận diện được — chọn tay loại file ở dòng này, hoặc bấm ✕ nếu không cần dùng.';
    else if (roleCounts[e.role] > 1) e.error = 'Trùng vai trò với 1 file khác (' + ROLE_META[e.role].platform + ' — ' + ROLE_META[e.role].label + ') — chỉ giữ lại đúng 1 file, xoá hoặc đổi loại ở dòng kia.';
    else e.error = null;
  });
  listEl.innerHTML = detectedFiles.map((e, i) => `
    <div class="dl-row ${e.error ? 'is-warn' : 'is-ok'}">
      <span class="dl-badge ${e.platform === 'Shopee' ? 'shopee' : e.platform === 'TikTok' ? 'tiktok' : ''}">${esc(e.platform || '?')}</span>
      <select class="dl-role-select" data-idx="${i}">${roleOptionsHtml(e.role)}</select>
      <span class="dl-fname" title="${esc(e.file.name)}">${esc(e.file.name)}</span>
      <span class="dl-month">${esc(e.monthLabel || 'Chưa rõ tháng')}</span>
      <span class="dl-status">${e.error ? '⚠' : '✓'}</span>
      <button class="dl-remove" data-idx="${i}" title="Bỏ file này">✕</button>
    </div>
    ${e.error ? `<div class="dl-row-error">⚠ ${esc(e.error)}</div>` : ''}
  `).join('');
  listEl.querySelectorAll('.dl-role-select').forEach(sel => {
    sel.addEventListener('change', (ev) => {
      const idx = parseInt(ev.target.dataset.idx, 10);
      const entry = detectedFiles[idx];
      const newRole = ev.target.value || null;
      entry.role = newRole;
      const meta = newRole ? ROLE_META[newRole] : null;
      entry.platform = meta ? meta.platform : null;
      entry.typeLabel = meta ? meta.label : null;
      entry.monthKey = null;
      entry.monthLabel = null; // cột ngày dùng để suy tháng khác nhau theo vai trò — tháng cũ (nếu có) không còn đúng nữa
      renderDetectedList();
    });
  });
  listEl.querySelectorAll('.dl-remove').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      const idx = parseInt(ev.target.dataset.idx, 10);
      detectedFiles.splice(idx, 1);
      renderDetectedList();
    });
  });
  updateValidityAndButton();
}

function updateValidityAndButton(){
  const roleCounts = {};
  detectedFiles.forEach(e => { if (e.role) roleCounts[e.role] = (roleCounts[e.role] || 0) + 1; });
  // SVH_CHO_PHEP_THIEU_INCOME: CHỈ script tự động (tools/up_so_van_hanh.py) bật cờ này khi
  // lên SỐ TẠM thiếu Income Shopee (chủ shop chốt 30/11/2026). Người bấm tay vẫn bị chặn.
  // Thiếu cờ này thì sổ khoá nút Tính → lượt tự động T11/2026 hỏng ngày 12/12/2026.
  const choThieuIncome = window.SVH_CHO_PHEP_THIEU_INCOME === true;
  const missing = Object.entries(ROLE_META)
    .filter(([k, m]) => m.required && (roleCounts[k] || 0) !== 1
      && !(k === 'income' && choThieuIncome && !roleCounts[k]))
    .map(([, m]) => m.platform + ' — ' + m.label);
  const hasRowErrors = detectedFiles.some(e => e.error);
  const ready = !hasRowErrors && missing.length === 0;
  const btn = document.getElementById('btn-compute');
  if (btn) btn.disabled = !ready;

  const summaryEl = document.getElementById('dl-summary');
  if (summaryEl){
    if (missing.length){
      summaryEl.style.display = 'block';
      summaryEl.className = 'dl-summary is-warn';
      summaryEl.textContent = '⚠ Còn thiếu file bắt buộc: ' + missing.join(', ') + '.';
    } else if (hasRowErrors){
      summaryEl.style.display = 'block';
      summaryEl.className = 'dl-summary is-warn';
      summaryEl.textContent = '⚠ Còn ' + detectedFiles.filter(e => e.error).length + ' dòng cần sửa ở trên trước khi tính toán.';
    } else {
      // (17/12/2026) Lưu là ghi đè cả tháng → thiếu file quảng cáo thì phần tách KOC/shop mất theo.
      const thieuQC = ['tiktokAdsProduct', 'tiktokAdsLive', 'tiktokAdsCreative'].filter(k => !roleCounts[k]);
      if (thieuQC.length && detectedFiles.length){
        summaryEl.style.display = 'block';
        summaryEl.className = 'dl-summary is-warn';
        summaryEl.textContent = 'Vẫn tính được, nhưng thiếu ' + thieuQC.length + '/3 file quảng cáo TikTok ('
          + thieuQC.map(k => TEN_FILE_QC_TIKTOK[k]).join(', ') + ') nên không tách đủ tiền quảng cáo KOC / shop.';
      } else {
        summaryEl.style.display = 'none';
      }
    }
  }

  selectedFiles = {};
  detectedFiles.forEach(e => { if (e.role && roleCounts[e.role] === 1) selectedFiles[e.role] = e.file; });

  maybeSuggestMonthMatch(missing.length > 0);
}

// ---------- Gợi ý tự động gắn vào tháng đã lưu (2026-09-22, theo yêu cầu chủ
// shop: "khi a thêm file mới thì chỉ cần tải thêm file đó thôi chứ") ----------
// Khi chủ shop chỉ kéo-thả 1 file TUỲ CHỌN (Creator/Live/Affiliate/Video) mà
// hệ thống đọc được đúng tháng của file đó (xem calc.js), tự tìm xem tháng
// đó đã lưu trên server chưa — nếu khớp đúng 1 tháng, hiện ngay tại khu thả
// file 1 nút để tự điền các file còn lại, khỏi phải qua tab Thư viện.
let suggestRunId = 0;

async function ensureLibraryRowsLoaded(forceRefresh){
  if (!forceRefresh && libraryRows && libraryRows.length) return libraryRows;
  try {
    libraryRows = await sbFetch('monthly_reports?select=id,label,period_start,period_end,files') || [];
  } catch (err){
    console.error('ensureLibraryRowsLoaded', err);
    libraryRows = [];
  }
  return libraryRows;
}

function renderDlSuggest(html){
  const el = document.getElementById('dl-suggest');
  if (!el) return;
  if (!html){ el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = 'block';
  el.innerHTML = html;
  const btn = el.querySelector('.dl-suggest-apply');
  if (btn) btn.addEventListener('click', () => mergeMissingFilesFromRecord(btn.dataset.id));
}

async function maybeSuggestMonthMatch(hasMissingRequired){
  const runId = ++suggestRunId;
  if (!hasMissingRequired || restoreContext){ renderDlSuggest(null); return; }
  // Chỉ gợi ý khi CHỈ có đúng 1 file tuỳ chọn nhận diện được tháng trong khu
  // thả file (đúng kịch bản "vừa kéo thêm 1 file mới") — tránh lấy nhầm 1
  // dòng còn sót lại từ thao tác trước đó nếu chưa refresh trang.
  // (17/12/2026) Cho phép NHIỀU file tuỳ chọn miễn là cùng 1 tháng: quảng cáo TikTok luôn đi
  // bộ 3 file (Product/Live/Creative), trước đây thả cả 3 thì không hiện gợi ý.
  const optionalWithMonth = detectedFiles.filter(e => e.role && e.monthKey && !e.error && ROLE_META[e.role] && !ROLE_META[e.role].required);
  if (!optionalWithMonth.length || optionalWithMonth.length !== detectedFiles.length
    || new Set(optionalWithMonth.map(e => e.monthKey)).size !== 1){ renderDlSuggest(null); return; }
  const candidate = optionalWithMonth[0];
  // Luôn tải lại mới nhất từ server (không dùng cache) — tránh khớp nhầm nếu
  // danh sách tháng đã lưu vừa thay đổi (thêm/sửa) sau lần tải trước đó.
  const rows = await ensureLibraryRowsLoaded(true);
  if (runId !== suggestRunId) return; // đã có thay đổi khác trong lúc chờ tải
  // period_start các tháng cũ lệch sớm 1 ngày (T7/2026 lưu 2026-06-30) → so thẳng 7 ký tự đầu là
  // gợi ý NHẦM sang tháng kế tiếp. Dùng monthOfPeriodStart (cộng 15 ngày) mới đúng.
  const matches = (rows || []).filter(r => {
    if (!r.period_start) return false;
    const p = monthOfPeriodStart(r.period_start);
    return p.y + '-' + String(p.m + 1).padStart(2, '0') === candidate.monthKey;
  });
  if (matches.length !== 1){ renderDlSuggest(null); return; }
  const record = matches[0];
  const tenFile = optionalWithMonth.length === 1 ? `File "${esc(candidate.file.name)}"` : `${optionalWithMonth.length} file vừa thả`;
  renderDlSuggest(`⚡ ${tenFile} thuộc <b>${esc(candidate.monthLabel)}</b> — trùng với tháng đã lưu <b>"${esc(record.label)}"</b>. Đúng tháng thì bấm:
    <button type="button" class="dl-suggest-apply" data-id="${esc(record.id)}">Tự động điền các file còn lại của tháng này</button>`);
}

async function mergeMissingFilesFromRecord(recordId){
  const rows = await ensureLibraryRowsLoaded();
  const record = rows.find(r => r.id === recordId);
  if (!record) return;
  renderDlSuggest(null);
  const statusEl = document.getElementById('up-status');
  statusEl.classList.remove('err');
  const toFetch = (record.files || []).filter(f => !detectedFiles.some(e => e.role === f.key));
  statusEl.textContent = 'Đang tự điền ' + toFetch.length + ' file còn lại của "' + record.label + '"…';
  let failCount = 0;
  for (const f of toFetch){
    try {
      const resp = await fetch(sbStoragePublicUrl(f.path));
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const blob = await resp.blob();
      const file = new File([blob], f.name, { type: blob.type || 'application/octet-stream' });
      const meta = ROLE_META[f.key] || null;
      detectedFiles.push({
        file, role: f.key, platform: meta ? meta.platform : null, typeLabel: meta ? meta.label : null,
        monthKey: null, monthLabel: record.label, readError: null,
      });
    } catch (err){
      console.error('Không tải lại được file ' + f.name, err);
      failCount++;
    }
  }
  restoreContext = { label: record.label, recordId: record.id };
  renderDetectedList();
  statusEl.textContent = 'Đã tự điền xong file của "' + record.label + '"'
    + (failCount ? ' (' + failCount + ' file tải lại thất bại, anh chọn tay lại giúp)' : '')
    + ' — bấm "Tính toán" rồi "Lưu vào lịch sử" để ghi đè đúng tháng này.';
}

async function handleIncomingFiles(fileList){
  const files = Array.from(fileList || []);
  if (!files.length) return;
  const statusEl = document.getElementById('up-status');
  statusEl.classList.remove('err');
  statusEl.textContent = 'Đang nhận diện ' + files.length + ' file…';
  const xlsxOk = window.__xlsxReady ? await window.__xlsxReady : (typeof XLSX !== 'undefined');
  if (!xlsxOk || typeof XLSX === 'undefined'){
    statusEl.classList.add('err');
    statusEl.textContent = 'Không tải được thư viện đọc file Excel (mạng chặn CDN, VPN, hoặc trình chặn quảng cáo) — không thể tự nhận diện file. Thử tắt VPN/ad-blocker, đổi mạng rồi thả file lại.';
    return;
  }
  for (const file of files){
    try {
      detectedFiles.push(await detectFile(file));
    } catch (err){
      detectedFiles.push({ file, role: null, platform: null, typeLabel: null, monthKey: null, monthLabel: null, readError: 'Lỗi nhận diện: ' + err.message });
    }
  }
  statusEl.textContent = '';
  renderDetectedList();
}

function wireUpload(){
  const dz = document.getElementById('up-dropzone');
  const multiInput = document.getElementById('up-multi-input');
  dz.addEventListener('click', () => multiInput.click());
  multiInput.addEventListener('change', (e) => {
    handleIncomingFiles(e.target.files);
    multiInput.value = '';
  });
  ['dragover', 'dragenter'].forEach(evt => dz.addEventListener(evt, (e) => {
    e.preventDefault(); dz.classList.add('dragover');
  }));
  ['dragleave', 'drop'].forEach(evt => dz.addEventListener(evt, (e) => {
    e.preventDefault(); dz.classList.remove('dragover');
  }));
  dz.addEventListener('drop', (e) => {
    if (e.dataTransfer && e.dataTransfer.files) handleIncomingFiles(e.dataTransfer.files);
  });

  document.getElementById('btn-compute').addEventListener('click', onCompute);
}

function renderResults(el, res, opts){
  el.innerHTML = render(res, opts);
  el.classList.add('show');
  wireDailyRevenueChart(el, res);
  wireTraHangSku(el, res);
  wirePnlCostForm(el, res, opts);
  wireZoneControls(el, res, opts);
  refreshDashboardEmptyState();
  // Widget "Kỳ báo cáo" (gộp chung với "Xem kỳ") nằm ngoài #results, cập
  // nhật riêng khoảng ngày của kỳ đang xem tại đây.
  const datesLive = document.getElementById('rc-dates-live');
  if (datesLive) datesLive.textContent = fmtDateVN(res.minDate) + ' – ' + fmtDateVN(res.maxDate);
}

// ---------- Danh mục SKU từ Sapo (sku-catalog.json, sinh bởi tools/build_sku_catalog.py)
// — tải 1 lần trước khi tính; thiếu file thì calc.js tự rơi về bảng dự phòng
// (có cảnh báo trên dashboard, combo sẽ không được tách).
let __skuCatalogPromise = null;
function ensureSkuCatalog(){
  if (!__skuCatalogPromise){
    __skuCatalogPromise = fetch('sku-catalog.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (j && j.variants) window.SKU_CATALOG = j; return j; })
      .catch(() => null);
  }
  return __skuCatalogPromise;
}
// Bảng giá vốn (cost-catalog.json, sinh từ sheet GiaCong của chủ shop) — cần
// cho P&L; thiếu thì calc.js tự cảnh báo và để trống phần giá vốn.
let __costCatalogPromise = null;
function ensureCostCatalog(){
  if (!__costCatalogPromise){
    __costCatalogPromise = fetch('cost-catalog.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (j && j.cost) window.COST_CATALOG = j; return j; })
      .catch(() => null);
  }
  return __costCatalogPromise;
}

// Snapshot tồn kho từ Sapo (inventory-snapshot.json, tools/sync_inventory.py)
// — cần cho Zone Tồn kho; thiếu thì zone tự hiện ghi chú.
let __inventoryPromise = null;
function ensureInventory(){
  if (!__inventoryPromise){
    __inventoryPromise = fetch('inventory-snapshot.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (j && j.inventory) window.INVENTORY = j; return j; })
      .catch(() => null);
  }
  return __inventoryPromise;
}

// Tốc độ bán 28 ngày gần nhất (sales-velocity.json, tools/sync_daily.py chạy
// mỗi sáng bằng launchd — script thuần, không tốn token AI).
let __velocityPromise = null;
function ensureVelocity(){
  if (!__velocityPromise){
    __velocityPromise = fetch('sales-velocity.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .then(j => { if (j && j.sold) window.SALES_VELOCITY = j; return j; })
      .catch(() => null);
  }
  return __velocityPromise;
}

// ---------- nút Áp dụng của Zone Tồn kho + card Gói hoàn phí VC (21/10/2026) ----------
// Lưu thông số vào localStorage rồi vẽ lại — buildInventoryHtml/buildShipRefundPackHtml
// tự đọc localStorage khi render.
function wireZoneControls(container, res, opts){
  const invBtn = container.querySelector('#inv-apply');
  if (invBtn) invBtn.addEventListener('click', () => {
    try {
      localStorage.setItem('svh_lead_time', String(num(container.querySelector('#inv-lead').value) || 20));
      localStorage.setItem('svh_lead_buffer', String(num(container.querySelector('#inv-buffer').value) || 7));
      localStorage.setItem('svh_cover_days', String(num(container.querySelector('#inv-cover').value) || 30));
    } catch (e){}
    renderResults(container, res, opts);
  });
  // 2 thẻ gói ship (Shopee / TikTok) mỗi thẻ 1 nút Áp dụng riêng — nút nào cũng
  // lưu cả 2 ô (ô nào thiếu thì giữ mặc định) rồi vẽ lại zone.
  container.querySelectorAll('.pack-apply').forEach(btn => btn.addEventListener('click', () => {
    const giaSp = container.querySelector('#pack-gia-sp');
    const giaTt = container.querySelector('#pack-gia-tt');
    try {
      if (giaSp) localStorage.setItem('svh_pack_sp', String(num(giaSp.value) || PACK_GIA_SP_MAC_DINH));
      // khoá _v2: giá thật 2.952đ đọc trên Seller Center 24/12/2026 (khoá cũ giữ số tạm 3.000đ)
      if (giaTt) localStorage.setItem('svh_pack_tt_v2', String(num(giaTt.value) || PACK_GIA_TT_MAC_DINH));
    } catch (e){}
    renderResults(container, res, opts);
  }));
}

// ---------- lương nhân viên kho — web tự tính từ Supabase Sổ Kho (21/10/2026) ----------
// Từ tháng 12/2026 quy chế đổi hẳn (xem tinhLuongKhoThangMoi bên dưới + file
// .claude/shared/reference_luong_nhan_vien_kho.md). Hàm cũ giữ nguyên để các tháng
// 11/2026 trở về trước vẫn ra đúng con số đã trả thật.
// Quy chế CŨ (tới hết tháng 11/2026): MAX(lương sàn theo mùa; đơn người đó quét × 500đ)
// + kiện khách trả (doi_tra) × 2.000đ + thưởng chất lượng theo tỷ lệ lỗi chung
// (chuyên cần/gắn bó chủ shop tự quyết nên không tự cộng). Quản lý không tính.
const PAYROLL_MANAGERS = ['minh', 'minh nguyễn thế'];
const PAYROLL_NEW_FROM = '2026-12';   // tháng đầu tiên trả theo quy chế mới
async function tinhLuongKhoThang(y, m){ // m: 1-12
  const ym = `${y}-${String(m).padStart(2, '0')}`;
  if (ym >= PAYROLL_NEW_FROM) return tinhLuongKhoThangMoi(y, m);
  return tinhLuongKhoThangCu(y, m);
}
async function tinhLuongKhoThangCu(y, m){ // m: 1-12
  const start = `${y}-${String(m).padStart(2, '0')}-01`;
  const endDate = new Date(y, m, 0);
  const end = `${y}-${String(m).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
  async function all(path){
    let out = [], off = 0;
    while (true){
      const rows = await sbFetch(path + `&order=id.asc&limit=1000&offset=${off}`) || [];
      out = out.concat(rows);
      if (rows.length < 1000) break;
      off += 1000;
    }
    return out;
  }
  const [outb, rets, errs] = await Promise.all([
    all(`warehouse_outbound_checks?select=staff,scan_date&scan_date=gte.${start}&scan_date=lte.${end}`),
    all(`warehouse_return_checks?select=staff,return_type&scan_date=gte.${start}&scan_date=lte.${end}`),
    all(`warehouse_error_log?select=error_type&created_at=gte.${start}T00:00:00&created_at=lte.${end}T23:59:59`),
  ]);
  const isManager = (st) => PAYROLL_MANAGERS.includes(String(st || '').trim().toLowerCase());
  const looksCode = (st) => /^(SPX|VTP|GHN|GHTK|JT|VNP)/i.test(String(st || '').replace(/\s+/g, '')) || /^[0-9]{8,}$/.test(String(st || ''));
  const base = (m >= 9 || m <= 2) ? 3000000 : 1500000; // cao điểm 1/9–hết 2
  const errKhoVan = errs.filter(e => e.error_type === 'kho_van').length;
  const denom = outb.length + rets.length;
  const rate = denom ? errKhoVan / denom : null;
  const qualityBonus = rate === null ? 0 : (rate < 0.005 ? 500000 : (rate <= 0.01 ? 250000 : 0));
  const per = {};
  for (const r of outb){
    const st = String(r.staff || '').trim();
    if (!st || isManager(st) || looksCode(st)) continue;
    per[st] = per[st] || { don: 0, hoan: 0 };
    per[st].don++;
  }
  for (const r of rets){
    const st = String(r.staff || '').trim();
    if (!st || isManager(st) || looksCode(st)) continue;
    per[st] = per[st] || { don: 0, hoan: 0 };
    if (r.return_type !== 'boom') per[st].hoan++; // kiện huỷ = 0đ (chốt 20/10)
  }
  let tong = 0;
  const chiTiet = [];
  for (const [st, d] of Object.entries(per)){
    const luong = Math.max(base, d.don * 500) + d.hoan * 2000 + qualityBonus;
    tong += luong;
    chiTiet.push(`${st}: ${luong.toLocaleString('vi-VN')}đ (${d.don} đơn, ${d.hoan} kiện hoàn, thưởng CL ${qualityBonus.toLocaleString('vi-VN')}đ)`);
  }
  return { tong, chiTiet };
}

/* ---------- lương nhân viên kho theo QUY CHẾ MỚI (chạy từ tháng 12/2026) ----------
   Chốt 17/11 + 25/11 + 30/11/2026. Bản đầy đủ nằm trong Sổ Kho (repo so-kho-pyjama,
   khối PAYNEW-CORE), file này tính LẠI cùng công thức để P&L có số tổng mà không phải
   mở Sổ Kho. Tài liệu quy chế: .claude/shared/reference_luong_nhan_vien_kho.md
   - Lương cứng: quỹ cả kho tuỳ số người đang làm hôm đó (cao điểm 1 bạn 3tr / từ 2 bạn 4tr;
     thấp điểm 1,5tr / 2tr), mỗi ngày = quỹ ÷ số ngày tháng ÷ số bạn trong kỳ.
     Kỳ làm lấy từ bảng warehouse_staff (ngày vào làm / nghỉ việc); lương cứng tính từ
     NGÀY HÔM SAU ngày vào làm (vào đúng ngày 1 thì tính đủ tháng). Ai chưa khai thì đoán theo ngày quét đầu tiên.
   - Tiền đơn: 300đ/đơn riêng, 150đ/đơn chung mỗi người. Hoàn: 2.000đ mọi kiện đã quét.
   - Thưởng chất lượng: tỷ lệ lỗi kho vận riêng từng người (<0,5% = 500k; 0,5–1% = 250k; >1% = 0).
     Người mới vào giữa tháng: tháng đầu không thưởng. Nghỉ việc giữa tháng: chia 2.
   - Thưởng 16h: quỹ 500k, ĐIỂM trễ chung cả kho dưới 5% thì chia đều cho người đủ điều kiện
     (chốt 04/12/2026, thay ngưỡng 10%; tu_so do job 20:00 ghi đã gồm phạt +10 điểm/ngày tồn,
     đã bỏ đơn hoả tốc và đơn báo hết hàng);
     thiếu dữ liệu ngày nào thì chưa trả (giống Sổ Kho).
   - Thưởng gắn bó: 1tr mỗi 6 tháng làm liên tục, tính từ ngày vào làm.
   KHÁC Sổ Kho một điểm nhỏ: lỗi ghi bằMÃ ĐƠN HÀNG (không phải mã vận đơn) thì ở đây không
   bắc cầu qua Sapo để tra người đóng, nên coi là "không tra được người" — theo quy chế thì
   lỗi không tra được người không trừ thưởng của ai, nên chỉ lệch khi lỗi kiểu đó xuất hiện. */
const PAY_FUND_HIGH = 4000000, PAY_FUND_HIGH_SOLO = 3000000;
const PAY_FUND_LOW = 2000000, PAY_FUND_LOW_SOLO = 1500000;
const PAY_FUND_16H = 500000, PAY_QUALITY_MAX = 500000, PAY_LOYALTY = 1000000;
function payFund(high, n){
  if (n <= 1) return high ? PAY_FUND_HIGH_SOLO : PAY_FUND_LOW_SOLO;
  return high ? PAY_FUND_HIGH : PAY_FUND_LOW;
}
function payQualityAmount(loi2, don2){
  if (!don2) return 0;
  if (200 * loi2 < don2) return PAY_QUALITY_MAX;
  if (100 * loi2 <= don2) return PAY_QUALITY_MAX / 2;
  return 0;
}
// số tháng làm tròn kể từ ngày vào làm tới hết tháng đang tính -> mốc gắn bó 6/12/18…
function payLoyaltyThisMonth(ngayVao, y, m){
  if (!ngayVao) return 0;
  const d = new Date(ngayVao);
  if (isNaN(d)) return 0;
  let months = (y - d.getFullYear()) * 12 + (m - 1 - d.getMonth());
  if (d.getDate() > new Date(y, m, 0).getDate()) months -= 1;   // vào ngày 31, tháng này chỉ có 30 ngày
  return (months > 0 && months % 6 === 0) ? PAY_LOYALTY : 0;
}
// bản sao errShares của Sổ Kho (sokho-luong-moi/index.html): phần lỗi chia tay ghi trong lý do
function errShares(reason){
  const m = /\[Chia lỗi:([^\]]+)\]/i.exec(String(reason || '').normalize('NFC'));
  if (!m) return null;
  const out = m[1].split(';').map(t => /^\s*(.+?)\s+(\d+(?:[.,]\d+)?)\s*$/.exec(t)).filter(Boolean)
    .map(x => ({ name: x[1], w: +x[2].replace(',', '.') }));
  return out.length ? out : null;
}
/* PAY27-CORE-START — LƯƠNG KHO TỪ 1/2027 (chủ shop chốt 22/12/2026). Hàm thuần, có 2 BẢN GIỐNG HỆT:
   sokho-luong-moi/index.html và init.js (Sổ Vận Hành). Sửa bản này thì chép sang bản kia.
   Quy chế: .claude/shared/reference_luong_nhan_vien_kho.md + luong-kho-ban-du-phong-part-full.md */
var PAY27_FROM = "2027-01";
var PAY27 = {
  part: { ten: "Part-time", cung: 2500000, ngay: 83000, thuViec: 41500, ganBo: 150000, loi1: 400000, loi2: 300000, phatLoi: 20000, tre: 200000, chuyenCan: 200000, canAnh: false },
  full: { ten: "Full-time", cung: 5000000, ngay: 167000, thuViec: 83000, ganBo: 200000, loi1: 500000, loi2: 300000, phatLoi: 30000, tre: 300000, chuyenCan: 300000, canAnh: true }
};
/* Số GỐC theo quy chế 1/2027. Từ 23/12/2026 chủ shop tự sửa ở Nhân sự > Cài đặt lương (bảng warehouse_payroll_config);
   các mốc loiA/B/C, treA/B là %. Khoá nào không có trong bảng thì lấy số gốc ở đây. */
var PAY27_CHUNG = { don: 100, hoan: 1000, tangCa: 25000, phatTre: 5000, phep: 3, loiA: 0.1, loiB: 0.3, loiC: 0.5, treA: 1, treB: 3,
                    gioChot: 16, diem1: 1, diemTon: 2, diemBu: 2 };
/* Bộ số dùng cho tháng ym: dòng có tu_thang lớn nhất mà <= ym; cùng tu_thang thì dòng lưu sau cùng. tools/cau_hinh_luong.py làm y hệt. */
function pay27Cfg(rows, ym){
  var best = null, C = { part: {}, full: {} };
  (rows || []).forEach(function(r){
    if(r.tu_thang > ym) return;
    if(!best || r.tu_thang > best.tu_thang || (r.tu_thang === best.tu_thang && +r.id > +best.id)) best = r;
  });
  var v = best && best.cfg || {};
  function lay(goc, moi, ra){ Object.keys(goc).forEach(function(k){ ra[k] = typeof goc[k] === "number" && typeof (moi || {})[k] === "number" ? moi[k] : goc[k]; }); }
  lay(PAY27.part, v.part, C.part); lay(PAY27.full, v.full, C.full); lay(PAY27_CHUNG, v, C);
  C.dongId = best ? best.id : null;
  return C;
}
// "thuong" (dưới mốc 1) · "giua" · "phat" (trên mốc 2) · "" khi chưa có số liệu
function pay27TreLoai(co, tu, mau, C){
  if(!co) return "";
  if(mau === 0 || 100000 * tu < Math.round(C.treA * 1000) * mau) return "thuong";
  return 100000 * tu <= Math.round(C.treB * 1000) * mau ? "giua" : "phat";
}
function pay27Pct(x){ return String(x).replace(".", ",") + "%"; }
/* c = { ym, D, chuaHet (tháng chưa kết thúc), tu, mau, du16 (có số liệu trễ), le:{ngày:true}, coGhi (đọc được bảng ghi nghỉ/tăng ca),
         ghi:[{ngay,ten,loai,so,ghi_chu}], cfg: bộ số của tháng (pay27Cfg) }
   P = [{ key (tên chữ thường), loaiHD, ngayVao, joinDay, startDay, endDay, days:{ngày:true}, rieng, chung, hoan, don2, loi2 }]
   Ghi kết quả vào p.p27 và p.total. */
function pay27Compute(P, c){
  var y = +c.ym.slice(0, 4), mon = +c.ym.slice(5, 7), D = c.D, C = c.cfg || pay27Cfg([], c.ym);
  // mốc % đổi ra phần 100.000 để so bằng số nguyên, tránh sai số lẻ
  var lA = Math.round(C.loiA * 1000), lB = Math.round(C.loiB * 1000), lC = Math.round(C.loiC * 1000), tB = Math.round(C.treB * 1000);
  function iso(d){ return c.ym + "-" + (d < 10 ? "0" : "") + d; }
  function dayNo(s){ return Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 86400000; }
  P.forEach(function(p){
    var f = (!p.joinDay || p.joinDay <= 1) ? 1 : 0;          // vào giữa tháng: tháng đầu chưa thưởng, chưa phạt
    p.heSo = f && p.endDay < D ? 0.5 : f;                    // nghỉ việc giữa tháng: thưởng chia 2
  });
  var nChia = P.filter(function(p){ return p.heSo > 0; }).length;
  // trễ: tính chung cả kho, chia đều cho các bạn đủ điều kiện
  var vuotTre = Math.max(0, Math.floor(c.tu - tB / 100000 * c.mau + 1e-9));
  P.forEach(function(p){
    var L = C[p.loaiHD === "full" ? "full" : "part"], r = { L: L, nChia: nChia }, d;
    // lương cứng: đủ tháng thì đúng mức tháng; thử việc 3 ngày đầu tính riêng; vào/nghỉ giữa tháng tính theo ngày
    var from = p.joinDay || p.startDay || 1, thu = 0, thuong = 0;
    for(d = from; d <= p.endDay; d++){
      if(p.ngayVao && dayNo(iso(d)) - dayNo(p.ngayVao) < 3) thu++; else thuong++;
    }
    r.ngayThu = thu; r.ngayThuong = thuong;
    r.cung = L.cung * thuong / D + L.thuViec * thu;
    // phần quản lý ghi tay
    var nghi = {}, anh = {}; r.gio = 0; r.cong = 0; r.tru = 0;
    (c.ghi || []).forEach(function(g){
      if(String(g.ten || "").trim().toLowerCase() !== p.key) return;
      var so = +g.so || 0;
      if(g.loai === "nghi") nghi[g.ngay] = true;
      else if(g.loai === "thieu_anh") anh[g.ngay] = true;
      else if(g.loai === "tang_ca") r.gio += so;
      else if(g.loai === "cong") r.cong += so;
      else if(g.loai === "tru") r.tru += so;
    });
    r.nghi = Object.keys(nghi).sort(); r.thieuAnh = Object.keys(anh).sort();
    r.truNghi = Math.min(r.cung, Math.max(0, r.nghi.length - C.phep) * L.ngay);
    // ngày lễ có quét đơn: cộng thêm 1 ngày lương cứng (thành x2)
    r.le = Object.keys(c.le || {}).filter(function(ds){
      var dd = +ds.slice(8); return ds.slice(0, 7) === c.ym && dd >= from && dd <= p.endDay && p.days[ds] && !nghi[ds];
    }).sort();
    r.tienLe = r.le.length * L.ngay;
    r.tienDon = C.don * p.don2 / 2;                      // đơn chung = 0,5 đơn mỗi bạn
    r.tienHoan = C.hoan * p.hoan;
    r.tangCa = Math.round(r.gio * C.tangCa);
    // lỗi kho vận: loi2 / don2 so với 3 mốc loiA · loiB · loiC (gốc 0,1% · 0,3% · 0,5%)
    r.vuotLoi = 0; r.loi = 0; r.loiMuc = "chưa có đơn nào";
    if(p.don2 > 0){
      if(100000 * p.loi2 < lA * p.don2){ r.loi = L.loi1 * p.heSo; r.loiMuc = "dưới " + pay27Pct(C.loiA); }
    else if(100000 * p.loi2 < lB * p.don2){ r.loi = L.loi2 * p.heSo; r.loiMuc = "từ " + pay27Pct(C.loiA) + " đến dưới " + pay27Pct(C.loiB); }
    else if(100000 * p.loi2 <= lC * p.don2){ r.loiMuc = "từ " + pay27Pct(C.loiB) + " đến " + pay27Pct(C.loiC); }
    else {
      r.vuotLoi = Math.floor((p.loi2 - lC / 100000 * p.don2) / 2 + 1e-9);
      r.loi = p.heSo > 0 ? 0 - L.phatLoi * r.vuotLoi : 0; r.loiMuc = "trên " + pay27Pct(C.loiC);
    }
  }
  // trễ và chuyên cần chỉ chốt khi hết tháng
    r.tre = 0; r.vuotTre = vuotTre;
    r.treLoai = pay27TreLoai(c.du16, c.tu, c.mau, C);
  r.treMuc = { "": "", thuong: "dưới " + pay27Pct(C.treA), giua: "từ " + pay27Pct(C.treA) + " đến " + pay27Pct(C.treB), phat: "trên " + pay27Pct(C.treB) }[r.treLoai];
  r.treDuKien = 0;
  if(c.du16 && p.heSo > 0){
    if(r.treLoai === "thuong") r.treDuKien = L.tre * p.heSo / nChia;
    else if(r.treLoai === "phat") r.treDuKien = 0 - C.phatTre * vuotTre / nChia;
  }
  if(!c.chuaHet) r.tre = r.treDuKien;
    r.ccDat = p.heSo === 1 && c.coGhi && r.nghi.length === 0 && (!L.canAnh || r.thieuAnh.length === 0);
    r.chuyenCan = r.ccDat && !c.chuaHet ? L.chuyenCan : 0;
    // gắn bó: cộng dồn từng tháng làm đủ trong quý (từ 1/2027), trả cùng lương tháng cuối quý
    var cuoiQuy = Math.ceil(mon / 3) * 3; r.gbThang = 0; r.cuoiQuy = cuoiQuy;
    if(p.ngayVao && p.endDay >= D){
      for(d = cuoiQuy - 2; d <= mon; d++){
        if(p.ngayVao <= y + "-" + (d < 10 ? "0" : "") + d + "-01") r.gbThang++;
      }
    }
    r.gbDon = r.gbThang * L.ganBo;
    r.ganBo = mon === cuoiQuy && !c.chuaHet ? r.gbDon : 0;
    p.p27 = r;
    p.total = Math.round(r.cung - r.truNghi + r.tienLe + r.tienDon + r.tienHoan + r.tangCa + r.loi + r.tre + r.chuyenCan + r.ganBo + r.cong - r.tru);
  });
  return P;
}
/* PAY27-CORE-END */
async function tinhLuongKhoThangMoi(y, m){
  const D = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  const start = `${y}-${mm}-01`, end = `${y}-${mm}-${String(D).padStart(2, '0')}`;
  const high = (m >= 9 || m <= 2);
  async function all(path){
    let out = [], off = 0;
    while (true){
      const rows = await sbFetch(path + `&order=id.asc&limit=1000&offset=${off}`) || [];
      out = out.concat(rows);
      if (rows.length < 1000) break;
      off += 1000;
    }
    return out;
  }
  const safe = (p) => sbFetch(p).then(r => r || []).catch(() => null);
  const co27 = `${y}-${mm}` >= PAY27_FROM;
  const [outb, rets, errs, nhanSu, cutoff, special, ghi27, cfg27] = await Promise.all([
    all(`warehouse_outbound_checks?select=code,staff,co_staff,scan_date&scan_date=gte.${start}&scan_date=lte.${end}`),
    all(`warehouse_return_checks?select=staff,scan_date&scan_date=gte.${start}&scan_date=lte.${end}`),
    // Lỗi thuộc tháng TÍCH đơn, không phải tháng ghi lỗi (chốt 04/12/2026): lấy mọi lỗi ghi từ đầu
    // tháng trở đi; bên dưới chỉ lỗi nào khớp mã với đơn đi TRONG tháng (byCode) mới được tính.
    all(`warehouse_error_log?select=code,error_type,reason,created_at&created_at=gte.${start}T00:00:00`),
    safe(`warehouse_staff?select=*`),
    safe(`warehouse_cutoff_daily?select=ngay,san,mau_so,tu_so,trang_thai&ngay=gte.${start}&ngay=lte.${end}`),
    safe(`warehouse_special_days?select=ngay,loai&ngay=gte.${start}&ngay=lte.${end}`),
    co27 ? safe(`warehouse_payroll_notes?select=*&ngay=gte.${start}&ngay=lte.${end}`) : null,
    co27 ? safe(`warehouse_payroll_config?select=id,tu_thang,cfg&order=id.asc`) : null,
  ]);
  const K = (st) => String(st || '').trim().toLowerCase();
  const looksCode = (st) => /^(SPX|VTP|GHN|GHTK|JT|VNP)/i.test(String(st || '').replace(/\s+/g, '')) || /^[0-9]{8,}$/.test(String(st || ''));
  const dirByKey = {};
  (nhanSu || []).forEach(r => { if (K(r.ten)) dirByKey[K(r.ten)] = r; });
  const isManager = (st) => {
    const r = dirByKey[K(st)];
    if (r) return r.chuc_vu !== 'dong_don';
    return PAYROLL_MANAGERS.includes(K(st));
  };
  // ngày quét đầu tiên của từng người (dùng cho ai chưa khai nhân sự)
  const firstScan = {}, people = {}, days27 = {};
  function touch(st, date){
    const k = K(st);
    if (!k || looksCode(st) || isManager(st)) return null;
    if (!people[k]) people[k] = { name: String(st).trim(), rieng: 0, chung: 0, hoan: 0, loi2: 0 };
    if (date) (days27[k] = days27[k] || {})[date] = true;
    if (date && (!firstScan[k] || date < firstScan[k])) firstScan[k] = date;
    return people[k];
  }
  outb.forEach(r => {
    const a = touch(r.staff, r.scan_date), b = r.co_staff ? touch(r.co_staff, r.scan_date) : null;
    // có người đóng cùng là đơn CHUNG, kể cả đóng cùng quản lý (22/12/2026: khớp Sổ Kho — trước đó
    // đơn đóng cùng quản lý bị tính thành đơn riêng 300đ)
    const f = r.co_staff ? 'chung' : 'rieng';
    if (a) a[f]++;
    if (b) b[f]++;
  });
  rets.forEach(r => { const p = touch(r.staff, r.scan_date); if (p) p.hoan++; });
  // người đã khai nhân sự nhưng tháng này không quét đơn nào VẪN có lương cứng
  (nhanSu || []).forEach(r => {
    if (r.chuc_vu !== 'dong_don') return;
    if (!r.ngay_vao_lam || r.ngay_vao_lam > end) return;
    if (r.ngay_nghi_viec && r.ngay_nghi_viec < start) return;
    const k = K(r.ten);
    if (k && !people[k]) people[k] = { name: String(r.ten).trim(), rieng: 0, chung: 0, hoan: 0, loi2: 0 };
  });
  // lỗi kho vận -> người đóng (khớp mã vận đơn trong chính tháng đó)
  const byCode = {};
  outb.forEach(r => { const c = K(r.code); if (c) byCode[c] = r; });
  (errs || []).filter(e => e.error_type === 'kho_van').forEach(e => {
    const shares = errShares(e.reason);               // chia tay "[Chia lỗi: Giáp 0,5; Vinh 0,5]" (quên tích đơn)
    if (shares){
      // không tra được ngày tích nên tính theo tháng GHI lỗi, giống Sổ Kho
      const d = byCode[K(e.code)] ? start : String(e.created_at || '').slice(0, 10);
      if (d <= end) shares.forEach(x => { const p = people[K(x.name)]; if (p) p.loi2 += 2 * x.w; });
      return;
    }
    const r = byCode[K(e.code)];
    if (!r) return;                                   // không tra được người -> không trừ thưởng của ai
    const a = people[K(r.staff)], b = r.co_staff ? people[K(r.co_staff)] : null;
    const w2 = r.co_staff ? 1 : 2;                    // loi2 = lỗi × 2; đơn chung (kể cả với quản lý): mỗi người
    if (a) a.loi2 += w2;                              // 0,5 lỗi, phần của quản lý bỏ (chủ shop chốt lại 22/12/2026)
    if (b) b.loi2 += w2;
  });
  // kỳ làm từng người
  const list = Object.keys(people).map(k => {
    const p = people[k], r = dirByKey[k];
    if (r && r.ngay_vao_lam){
      const joinDay = r.ngay_vao_lam >= start ? +r.ngay_vao_lam.slice(8, 10) : 0;
      p.joinDay = joinDay;
      p.startDay = joinDay > 1 ? joinDay + 1 : 1;     // vào đúng ngày 1 thì tính đủ tháng (chốt 1/12/2026)
      p.endDay = (r.ngay_nghi_viec && r.ngay_nghi_viec <= end) ? +r.ngay_nghi_viec.slice(8, 10) : D;
      p.ngayVao = r.ngay_vao_lam;
      p.khai = true;
    } else {
      const f = firstScan[k] ? +firstScan[k].slice(8, 10) : 1;
      p.joinDay = f > 1 ? f : 0;
      p.startDay = f;
      p.endDay = D;
      p.khai = false;
    }
    p.don2 = 2 * p.rieng + p.chung;
    p.key = k; p.days = days27[k] || {}; p.loaiHD = r && r.loai_hd;   // dùng cho quy chế từ 1/2027
    return p;
  });
  // lương cứng: chia theo số người trong kỳ từng ngày
  const nd = [0];
  for (let d = 1; d <= D; d++) nd.push(list.filter(p => p.startDay <= d && d <= p.endDay).length);
  list.forEach(p => {
    p.cung = 0;
    for (let d = p.startDay; d <= p.endDay; d++) p.cung += payFund(high, nd[d]) / D / nd[d];
    p.tienDon = 300 * p.rieng + 150 * p.chung;
    p.congHoan = 2000 * p.hoan;
    p.factor = (!p.joinDay || p.joinDay <= 1) ? 1 : 0;        // vào giữa tháng: tháng đầu không thưởng
    if (p.factor > 0 && p.endDay < D) p.factor = 0.5;          // nghỉ việc giữa tháng: chia 2
    p.quality = payQualityAmount(p.loi2, p.don2) * p.factor;
    p.loyalty = p.khai ? payLoyaltyThisMonth(p.ngayVao, y, m) : 0;
  });
  // thưởng 16h: cần đủ dữ liệu mọi ngày thường (ngày đặc biệt bỏ ra)
  const specialSet = new Set((special || []).map(r => r.ngay));
  const cutByDay = {};
  (cutoff || []).forEach(r => {
    if (r.trang_thai === 'dac_biet'){ specialSet.add(r.ngay); return; }
    const b = cutByDay[r.ngay] || (cutByDay[r.ngay] = { n: 0, ok: 0, tu: 0, mau: 0 });
    b.n++;
    if (r.trang_thai === 'ok'){ b.ok++; b.tu += +r.tu_so || 0; b.mau += +r.mau_so || 0; }
  });
  let tu16 = 0, mau16 = 0, thieuNgay = 0, soNgayThuong = 0;
  for (let d = 1; d <= D; d++){
    const ds = `${y}-${mm}-${String(d).padStart(2, '0')}`;
    if (specialSet.has(ds)) continue;
    if (ds >= '2026-12-04' && new Date(ds + 'T00:00:00').getDay() === 0) continue;   // Chủ nhật nghỉ (chốt 04/12/2026)
    soNgayThuong++;
    const b = cutByDay[ds];
    if (!b || b.ok !== b.n){ thieuNgay++; continue; }
    tu16 += b.tu; mau16 += b.mau;
  }
  // Thiếu dữ liệu ngày nào thì bỏ ngày đó khỏi tử/mẫu, vẫn thưởng theo các ngày có dữ
  // liệu (anh Minh chốt 30/11/2026, phương án b). Chỉ khi KHÔNG có ngày nào thì mới chưa tính.
  const du16 = cutoff !== null && soNgayThuong > 0 && thieuNgay < soNgayThuong;
  const pass16 = du16 && (mau16 === 0 || 100 * tu16 < 5 * mau16);   // dưới 5% (chốt 04/12/2026)
  if (co27) return ketQua27();
  function ketQua27(){
    const nay = new Date(), chuaHet = `${y}-${mm}` >= `${nay.getFullYear()}-${String(nay.getMonth() + 1).padStart(2, '0')}`;
    const le = {};
    (special || []).forEach(r => { if (r.loai === 'le') le[r.ngay] = true; });
    pay27Compute(list, { ym: `${y}-${mm}`, D, chuaHet, tu: tu16, mau: mau16, du16: du16 && mau16 > 0, le, coGhi: ghi27 !== null, ghi: ghi27 || [], cfg: pay27Cfg(cfg27, `${y}-${mm}`) });
    const n = v => Math.round(v).toLocaleString('vi-VN');
    const ct = list.map(p => {
      const r = p.p27;
      return `${p.name} (${r.L.ten.toLowerCase()}): ${n(p.total)}đ (cứng ${n(r.cung - r.truNghi)}, đơn ${n(r.tienDon)}, hoàn ${n(r.tienHoan)}`
        + `, đóng sai ${n(r.loi)}, trễ ${n(r.tre)}, chuyên cần ${n(r.chuyenCan)}`
        + [['lễ', r.tienLe], ['tăng ca', r.tangCa], ['gắn bó', r.ganBo], ['cộng', r.cong], ['trừ', -r.tru]].filter(x => x[1]).map(x => `, ${x[0]} ${n(x[1])}`).join('')
        + (p.khai ? '' : ', CHƯA khai nhân sự') + ')';
    });
    if (chuaHet) ct.push('tháng chưa hết: chưa cộng thưởng/phạt trễ, chuyên cần, gắn bó');
    if (cfg27 === null) ct.push('⚠️ không đọc được Cài đặt lương của Sổ Kho, đang tính theo số gốc của quy chế');
    if (ghi27 === null) ct.push('⚠️ chưa có bảng warehouse_payroll_notes nên chưa trừ ngày nghỉ, chưa tính chuyên cần và tăng ca');
    ct.push(mau16 ? `trễ cả kho ${tu16}/${mau16} = ${(100 * tu16 / mau16).toFixed(2)}%` + (thieuNgay ? ` (bỏ qua ${thieuNgay}/${soNgayThuong} ngày thiếu dữ liệu)` : '') : '⚠️ chưa có số liệu đơn trễ');
    return { tong: list.reduce((a, p) => a + p.total, 0), chiTiet: ct };
  }
  const nElig = list.filter(p => p.factor > 0).length;
  list.forEach(p => { p.bonus16 = (pass16 && p.factor > 0 && nElig) ? PAY_FUND_16H / nElig : 0; });
  let tong = 0;
  const chiTiet = [];
  list.forEach(p => {
    p.total = Math.round(p.cung + p.tienDon + p.congHoan + p.quality + p.bonus16 + p.loyalty);
    tong += p.total;
    chiTiet.push(`${p.name}: ${p.total.toLocaleString('vi-VN')}đ (cứng ${Math.round(p.cung).toLocaleString('vi-VN')}`
      + `, ${p.rieng} đơn riêng + ${p.chung} chung + ${p.hoan} hoàn = ${(p.tienDon + p.congHoan).toLocaleString('vi-VN')}`
      + `, thưởng CL ${p.quality.toLocaleString('vi-VN')}`
      + (p.bonus16 ? `, 16h ${Math.round(p.bonus16).toLocaleString('vi-VN')}` : '')
      + (p.loyalty ? `, gắn bó ${p.loyalty.toLocaleString('vi-VN')}` : '')
      + (p.khai ? '' : ', CHƯA khai nhân sự nên đoán kỳ làm theo ngày quét đầu') + ')');
  });
  if (nhanSu === null) chiTiet.push('⚠️ chưa có bảng warehouse_staff — kỳ làm của tất cả đang phải đoán theo ngày quét đầu tiên');
  if (!du16) chiTiet.push(cutoff === null
    ? '⚠️ chưa có bảng warehouse_cutoff_daily — chưa tính được thưởng 16h'
    : `⚠️ cả tháng không có ngày nào có dữ liệu đơn trước 16h — chưa trả thưởng 16h (quỹ ${PAY_FUND_16H.toLocaleString('vi-VN')}đ)`);
  else chiTiet.push(`điểm trễ 16h cả kho ${tu16}/${mau16} đơn = ${(mau16 ? 100 * tu16 / mau16 : 0).toFixed(2)}% — ${pass16 ? 'ĐẠT' : 'KHÔNG đạt'} thưởng`
    + (thieuNgay ? ` (bỏ qua ${thieuNgay}/${soNgayThuong} ngày thiếu dữ liệu)` : ''));
  return { tong: Math.round(tong), chiTiet };
}

// ---------- lương nhân viên live (21/10/2026) ----------
// Web tĩnh KHÔNG fetch thẳng Google Sheets được (CORS), nên tools/sync_daily.py
// tải hộ mỗi sáng và ghi ra payroll-live.json { byMonth: { "2026-10": 1953952 } }.
let __payrollLivePromise = null;
function ensurePayrollLive(){
  if (!__payrollLivePromise){
    __payrollLivePromise = fetch('payroll-live.json', { cache: 'no-cache' })
      .then(r => r.ok ? r.json() : null)
      .catch(() => null);
  }
  return __payrollLivePromise;
}
async function layLuongLiveThang(y, m){
  const j = await ensurePayrollLive();
  if (!j || !j.byMonth) return null;
  const v = j.byMonth[`${y}-${String(m).padStart(2, '0')}`];
  return (v === undefined || v === null) ? null : Number(v);
}

// ---------- form "Chi phí vận hành tháng" trong Zone Lãi lỗ (21/10/2026) ----------
// Chi phí nhập tay (lương kho/live, vật tư, QC khác, khác) lưu vào CHÍNH bản
// ghi tháng (data.chiPhiVanHanh) — không có bảng riêng. Đang xem tháng ĐÃ LƯU
// (opts.recordId) thì PATCH lên server ngay; đang xem số vừa tính thì chỉ gắn
// vào currentResult, sẽ được lưu cùng khi bấm "Lưu vào lịch sử".
function wirePnlCostForm(container, res, opts){
  const btn = container.querySelector('#pnl-cost-save');
  if (!btn) return;
  const statusEl = container.querySelector('#pnl-cost-status');

  // nút ⟳ tự lấy lương: xác định tháng đang xem từ minDate của kỳ
  container.querySelectorAll('[data-auto]').forEach(b => b.addEventListener('click', async () => {
    const key = b.getAttribute('data-auto');
    const input = container.querySelector('#pnl-cost-' + key);
    const d = res.minDate ? new Date(res.minDate) : null;
    if (!d || isNaN(d)){ if (statusEl) statusEl.textContent = 'Không xác định được tháng của kỳ đang xem.'; return; }
    const y = d.getFullYear(), m = d.getMonth() + 1;
    const old = b.textContent; b.textContent = '…'; b.disabled = true;
    try {
      if (key === 'luongKho'){
        const r = await tinhLuongKhoThang(y, m);
        input.value = fmtInt(r.tong);
        if (statusEl) statusEl.textContent = r.chiTiet.length
          ? `Lương kho tháng ${m}/${y}: ${r.chiTiet.join(' · ')} — bấm "Lưu" để ghi vào tháng này.`
          : `Tháng ${m}/${y} chưa có nhân viên kho nào quét đơn (ngoài quản lý) → 0đ.`;
      } else if (key === 'luongLive'){
        const v = await layLuongLiveThang(y, m);
        if (v === null){
          if (statusEl) statusEl.textContent = `Chưa có số lương live cho tháng ${m}/${y} trong sheet (hoặc tab tháng đó chưa được khai báo) — nhập tay cũng được.`;
        } else {
          input.value = fmtInt(v);
          if (statusEl) statusEl.textContent = `Lương live tháng ${m}/${y}: ${fmtVND(v)} (đọc từ sheet) — bấm "Lưu" để ghi.`;
        }
      }
    } catch (err){
      console.error(err);
      if (statusEl) statusEl.textContent = 'Không lấy được: ' + err.message;
    } finally { b.textContent = old; b.disabled = false; }
  }));
  btn.addEventListener('click', async () => {
    const cp = {};
    for (const f of PNL_COST_FIELDS){
      const el2 = container.querySelector('#pnl-cost-' + f.key);
      cp[f.key] = el2 ? num(el2.value) : 0;
    }
    res.chiPhiVanHanh = cp;
    const recordId = opts && opts.recordId;
    if (recordId){
      btn.disabled = true;
      if (statusEl) statusEl.textContent = 'Đang lưu…';
      try {
        await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(recordId), {
          method: 'PATCH',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({ data: res, updated_at: new Date().toISOString() }),
        });
      } catch (err){
        console.error(err);
        if (statusEl) statusEl.textContent = 'Lưu thất bại: ' + err.message;
        btn.disabled = false;
        return;
      }
    }
    // vẽ lại để P&L ăn ngay chi phí mới (lãi ròng, hoà vốn)
    renderResults(container, res, opts);
    const statusNew = container.querySelector('#pnl-cost-status');
    if (statusNew) statusNew.textContent = recordId
      ? 'Đã lưu chi phí vào tháng này (' + new Date().toLocaleTimeString('vi-VN') + ').'
      : 'Đã áp vào số đang xem — bấm "Lưu vào lịch sử" để lưu hẳn.';
  });
}

async function onCompute(){
  const statusEl = document.getElementById('up-status');
  const btn = document.getElementById('btn-compute');
  btn.disabled = true;
  statusEl.classList.remove('err');
  statusEl.textContent = 'Đang tải thư viện đọc Excel…';
  try {
    const xlsxOk = window.__xlsxReady ? await window.__xlsxReady : (typeof XLSX !== 'undefined');
    if (!xlsxOk || typeof XLSX === 'undefined'){
      throw new Error('Không tải được thư viện đọc file Excel (mạng chặn CDN, VPN, hoặc trình chặn quảng cáo). Thử tắt VPN/ad-blocker, đổi sang wifi/4G khác rồi bấm lại "Tính toán".');
    }
    await ensureSkuCatalog(); await ensureCostCatalog(); await ensureInventory(); await ensureVelocity();
    statusEl.textContent = 'Đang đọc và tính toán…';
    const result = await computeAll(selectedFiles);
    // (23/10/2026) Có file quảng cáo Shopee thì tự điền luôn vào ô chi phí —
    // Shopee không đưa tiền quảng cáo vào file Income nên trước đây phải gõ tay.
    if (result.shopee && result.shopee.ads && result.shopee.ads.chiPhi){
      result.chiPhiVanHanh = Object.assign({}, result.chiPhiVanHanh, { adsKhac: Math.round(result.shopee.ads.chiPhi) });
    }
    currentResult = result;
    const resultsEl = document.getElementById('results');
    renderResults(resultsEl, result);
    renderFilesSection(null);
    statusEl.textContent = 'Xong — số liệu ' + fmtDateVN(result.minDate) + ' – ' + fmtDateVN(result.maxDate) + '.';
    document.getElementById('btn-save-history').disabled = false;
    document.getElementById('history-bar').style.display = 'flex';
    // Không tự chuyển sang tab Dashboard / cuộn trang nữa (theo yêu cầu chủ
    // shop 2026-09-15) — ở lại tab "Tải file & lịch sử" để bấm luôn "Lưu vào
    // lịch sử" ngay tại đây, không phải chuyển qua chuyển lại giữa 2 tab.
    // Widget "Kỳ báo cáo" quay lại hiện "Số liệu vừa tính (chưa lưu)" vì
    // dashboard vừa đổi sang số MỚI tính (chưa lưu), tránh hiện nhầm tên 1
    // kỳ cũ đã xem trước đó trong khi số liệu trên trang đã là số mới.
    const histSel = document.getElementById('history-select');
    if (histSel){ histSel.value = 'current'; renderRcDropdown(); }
  } catch (err){
    console.error(err);
    statusEl.classList.add('err');
    statusEl.textContent = 'Lỗi khi đọc file: ' + err.message + ' — kiểm tra lại đúng file/đúng sheet rồi thử lại.';
  } finally {
    updateValidityAndButton();
  }
}

// ---------- Thư viện file đã lưu (nằm dưới phần tải file/lịch sử, cùng tab) ----------
function buildLibraryScreenHTML(){
  return `<div class="library-card">
    <h2>Các file đã tải lên</h2>
    <p class="up-sub">Toàn bộ file gốc đã lưu qua các tháng, chia theo sàn. Đổi tên hiển thị của từng tháng, tải lại, hoặc xoá để thay đúng file rồi tính lại.</p>
    <div id="library-body"></div>
  </div>`;
}

function buildLibraryHTML(rows){
  const withFiles = rows.filter(r => r.files && r.files.length);
  if (!withFiles.length) return '<p class="up-status">Chưa có file nào được lưu — tải file lên và tính toán ở phía trên để bắt đầu.</p>';
  const col = (platform) => {
    const groups = withFiles.map(r => {
      const files = (r.files || []).filter(f => ROLE_META[f.key] && ROLE_META[f.key].platform === platform);
      if (!files.length) return '';
      return `<div class="month-group">
        <div class="month-head">
          <span>📁 ${esc(r.label)}</span>
          <span class="month-head-actions">
            <span class="lib-addfile" data-id="${esc(r.id)}" title="Thêm/thay 1 file cho đúng tháng này, không cần tải lại các file khác">➕ thêm file</span>
            <span class="lib-rename" data-id="${esc(r.id)}" data-label="${esc(r.label)}" title="Đổi tên hiển thị">✎ đổi tên</span>
          </span>
        </div>
        <div class="month-files">
          ${files.map(f => `<div class="file-row">
            <span class="ftype">${esc((ROLE_META[f.key] || {}).label || f.key)}</span>
            <span class="fn" title="${esc(f.name)}">${esc(f.name)}</span>
            <a class="icon-btn" href="${sbStoragePublicUrl(f.path)}" target="_blank" rel="noopener" title="Tải về">⬇</a>
            <button class="icon-btn del" data-record="${esc(r.id)}" data-path="${esc(f.path)}" title="Xoá file này">🗑</button>
          </div>`).join('')}
        </div>
      </div>`;
    }).filter(Boolean).join('');
    return groups || '<p class="up-status">Chưa có file nào.</p>';
  };
  return `<div class="lib-cols">
    <div><div class="lib-col-head"><span class="dl-dot shopee"></span>Shopee</div>${col('Shopee')}</div>
    <div><div class="lib-col-head"><span class="dl-dot tiktok"></span>TikTok Shop</div>${col('TikTok')}</div>
  </div>`;
}

function wireLibraryEvents(el){
  el.querySelectorAll('.lib-rename').forEach(btn => {
    btn.addEventListener('click', () => renameLibraryRecord(btn.dataset.id, btn.dataset.label));
  });
  el.querySelectorAll('.icon-btn.del').forEach(btn => {
    btn.addEventListener('click', () => deleteLibraryFile(btn.dataset.record, btn.dataset.path));
  });
  el.querySelectorAll('.lib-addfile').forEach(btn => {
    btn.addEventListener('click', () => addFileToLibraryRecord(btn.dataset.id));
  });
}

// "➕ thêm file" — theo yêu cầu chủ shop (2026-09-22: "khi a thêm file mới
// thì chỉ cần tải thêm file đó thôi chứ") — trước đây chỉ có cách này khi
// XOÁ 1 file bị sai (deleteLibraryFile → restoreRemainingFilesToUploadTab);
// giờ cho phép làm y hệt luồng đó NHƯNG không cần xoá gì trước: tự tải lại
// tất cả file gốc đã lưu của đúng tháng đó vào khu upload, chủ shop chỉ cần
// kéo-thả thêm 1 file mới (ví dụ Creator List) vào, bấm "Tính toán" rồi
// "Lưu vào lịch sử" để ghi đè đúng tháng này (giữ nguyên các file cũ).
async function addFileToLibraryRecord(recordId){
  const record = libraryRows.find(r => r.id === recordId);
  if (!record) return;
  switchToTab('dashboard');
  await restoreRemainingFilesToUploadTab(record);
}

async function refreshLibrary(){
  const el = document.getElementById('library-body');
  if (!el) return;
  el.innerHTML = '<p class="up-status">Đang tải…</p>';
  try {
    libraryRows = await sbFetch('monthly_reports?select=id,label,period_start,files&order=period_start.desc.nullslast,created_at.desc') || [];
    el.innerHTML = buildLibraryHTML(libraryRows);
    wireLibraryEvents(el);
  } catch (err){
    el.innerHTML = '<p class="up-status err">Không tải được: ' + esc(err.message) + '</p>';
  }
}

async function renameLibraryRecord(recordId, currentLabel){
  const newLabel = prompt('Đổi tên hiển thị cho tháng này (không ảnh hưởng tới kỳ dữ liệu dùng để tính toán):', currentLabel);
  if (!newLabel || newLabel === currentLabel) return;
  try {
    await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(recordId), {
      method: 'PATCH',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ label: newLabel }),
    });
    await refreshHistoryFromServer();
    await refreshLibrary();
  } catch (err){
    alert('Đổi tên thất bại: ' + err.message + ' (có thể tên này đã dùng cho tháng khác — chọn tên khác).');
  }
}

async function restoreRemainingFilesToUploadTab(record){
  detectedFiles = [];
  restoreContext = { label: record.label, recordId: record.id };
  const statusEl = document.getElementById('up-status');
  statusEl.classList.remove('err');
  const total = (record.files || []).length;
  statusEl.textContent = 'Đang tải lại ' + total + ' file còn lại của "' + record.label + '"…';
  let failCount = 0;
  for (const f of (record.files || [])){
    try {
      const resp = await fetch(sbStoragePublicUrl(f.path));
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const blob = await resp.blob();
      const file = new File([blob], f.name, { type: blob.type || 'application/octet-stream' });
      const meta = ROLE_META[f.key] || null;
      detectedFiles.push({
        file, role: f.key, platform: meta ? meta.platform : null, typeLabel: meta ? meta.label : null,
        monthKey: null, monthLabel: record.label, readError: null,
      });
    } catch (err){
      console.error('Không tải lại được file ' + f.name, err);
      failCount++;
    }
  }
  renderDetectedList();
  statusEl.textContent = 'Đã tự điền lại ' + detectedFiles.length + '/' + total + ' file của "' + record.label + '"'
    + (failCount ? ' (' + failCount + ' file tải lại thất bại, anh chọn tay lại giúp)' : '')
    + ' — chọn file thay thế cho vai trò còn thiếu rồi bấm "Tính toán", sau đó "Lưu vào lịch sử" để ghi đè đúng tháng này.';
}

async function deleteLibraryFile(recordId, filePath){
  if (!confirm('Xoá file này khỏi server? Không thể hoàn tác.')) return;
  try {
    await sbStorageDelete(filePath);
    const record = libraryRows.find(r => r.id === recordId);
    const newFiles = (record.files || []).filter(f => f.path !== filePath);
    await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(recordId), {
      method: 'PATCH',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ files: newFiles }),
    });
    record.files = newFiles;
    await refreshHistoryFromServer();
    switchToTab('library');
    currentResult = null;
    const resultsEl = document.getElementById('results');
    resultsEl.innerHTML = '';
    resultsEl.classList.remove('show');
    refreshDashboardEmptyState();
    document.getElementById('btn-save-history').disabled = true;
    renderFilesSection(null);
    await restoreRemainingFilesToUploadTab(record);
  } catch (err){
    console.error(err);
    alert('Xoá thất bại: ' + err.message);
  }
}

// ---------- history (Supabase) ----------
// BUG đã tìm ra (2026-09-22, phát hiện khi gợi ý tự động gắn tháng bị lệch
// tháng): trước đây dùng dt.toISOString() để lấy ngày — hàm này LUÔN quy đổi
// sang giờ UTC trước khi cắt chuỗi. Việt Nam là UTC+7, nên 1 ngày lúc 00:00
// giờ Việt Nam (mốc đầu tháng) bị lùi về 17:00 NGÀY HÔM TRƯỚC theo UTC — kết
// quả period_start của các tháng đã lưu trước đây có thể bị lệch sớm 1 ngày
// (ví dụ ngày 01/08 bị lưu thành 2026-07-31), khiến các phép so khớp CHÍNH
// XÁC theo tháng (như gợi ý tự động gắn file mới vào đúng tháng) bị lệch
// sang tháng trước dù nhãn hiển thị vẫn đúng. Sửa lại: lấy NGÀY THEO GIỜ ĐỊA
// PHƯƠNG của trình duyệt (getFullYear/getMonth/getDate), không quy đổi UTC.
// Các tháng ĐÃ lưu trước bản sửa này vẫn giữ period_start cũ (lệch) trong
// database — chỉ tự sửa đúng khi tháng đó được tính lại và "Lưu vào lịch sử"
// lần nữa (ghi đè theo đúng label).
function isoDate(d){
  if (!d) return null;
  const dt = (d instanceof Date) ? d : new Date(d);
  if (isNaN(dt)) return null;
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, '0');
  const day = String(dt.getDate()).padStart(2, '0');
  return y + '-' + mo + '-' + day;
}

async function refreshHistoryFromServer(){
  const noteEl = document.getElementById('history-note');
  try {
    const rows = await sbFetch('monthly_reports?select=id,label,period_start,period_end,created_at') || [];
    // Sắp xếp theo THÁNG THẬT của kỳ báo cáo (period_start), mới nhất lên
    // đầu — không sắp theo created_at/thứ tự lưu nữa (chủ shop phản ánh
    // 2026-09-15: lưu lại 1 tháng cũ sau sẽ đẩy nó lên đầu danh sách, làm
    // danh sách "Xem kỳ" bị lộn xộn không theo trình tự tháng).
    HISTORY = rows.slice().sort((a, b) => {
      const da = a.period_start ? new Date(a.period_start) : null;
      const db = b.period_start ? new Date(b.period_start) : null;
      if (da && db) return db - da;
      if (da) return -1;
      if (db) return 1;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    refreshHistorySelect();
  } catch (err){
    console.error(err);
    if (noteEl) noteEl.textContent = 'Không tải được lịch sử: ' + err.message;
  }
}

function refreshHistorySelect(){
  const sel = document.getElementById('history-select');
  const prevValue = sel.value || 'current';
  const opts = ['<option value="current">Số liệu vừa tính (chưa lưu)</option>']
    .concat(HISTORY.map((h) => `<option value="${esc(h.id)}">${esc(h.label)}</option>`));
  sel.innerHTML = opts.join('');
  // Giữ nguyên lựa chọn đang xem nếu vẫn còn trong danh sách mới (trước đây
  // luôn reset về "current" mỗi lần refresh, kể cả sau khi vừa chọn xem 1
  // kỳ đã lưu — khiến nút hiện sai tên kỳ đang xem) — chỉ về "current" khi
  // giá trị cũ không còn tồn tại nữa.
  sel.value = [...sel.options].some(o => o.value === prevValue) ? prevValue : 'current';
  document.getElementById('history-note').textContent = HISTORY.length
    ? `Đã lưu ${HISTORY.length} tháng trên server.`
    : 'Chưa lưu tháng nào.';
  const refreshBtn = document.getElementById('btn-refresh-all-history');
  if (refreshBtn) refreshBtn.style.display = HISTORY.length > 0 ? '' : 'none';
  const chotBtn = document.getElementById('btn-chot-thang');
  if (chotBtn) chotBtn.style.display = HISTORY.length > 0 ? '' : 'none';
  const multiToggle = document.getElementById('rc-multi-toggle');
  if (multiToggle) multiToggle.style.display = HISTORY.length >= 2 ? '' : 'none';
  if (HISTORY.length < 2) setMultiMode(false);
  renderRcDropdown();
}

// ---------- "Kỳ báo cáo" — dropdown tự vẽ (2026-09-15) ----------
// Trình duyệt vẽ popup của <select> gốc theo giao diện hệ điều hành, không
// theo được CSS của trang (chủ shop phản ánh nhìn xấu/khó đọc) — nên giữ
// <select id="history-select"> ẩn đi làm "nguồn sự thật" (vẫn phát event
// change để mọi chỗ khác dùng nguyên, không phải sửa lại), còn phần hiển thị
// cho chủ shop bấm là nút + danh sách tự vẽ (rc-select-btn/rc-panel) dưới đây.
//
// Chế độ "Gộp nhiều tháng" (2026-09-15) — dùng chung panel này: bật lên thì
// mỗi kỳ ĐÃ LƯU (trừ "Số liệu vừa tính (chưa lưu)") hiện thành 1 dòng có ô
// tick thay vì bấm-là-chọn-luôn — chủ shop tick nhiều tháng rồi bấm "Xem gộp".
// Chỉ gộp được các tháng LIỀN KỀ (đã chốt với chủ shop) — kiểm tra tính liền kề
// ở thời điểm bấm "Xem gộp" (applyMultiSelect), không chặn lúc tick để đơn giản.
let multiMode = false;
let multiSelectedIds = [];

function setMultiMode(on){
  multiMode = on;
  multiSelectedIds = [];
  const toggle = document.getElementById('rc-multi-toggle');
  const actions = document.getElementById('rc-multi-actions');
  if (toggle) toggle.textContent = on ? 'Thôi gộp' : 'Gộp nhiều tháng';
  if (actions) actions.hidden = !on;
  updateMultiCount();
  renderRcDropdown();
}

function updateMultiCount(){
  const countEl = document.getElementById('rc-multi-count');
  const applyBtn = document.getElementById('rc-multi-apply');
  if (countEl) countEl.textContent = `Đã chọn ${multiSelectedIds.length} tháng`;
  if (applyBtn) applyBtn.disabled = multiSelectedIds.length < 2;
}

function renderRcDropdown(){
  const sel = document.getElementById('history-select');
  const panel = document.getElementById('rc-panel');
  const labelEl = document.getElementById('rc-select-label');
  if (!sel || !panel || !labelEl) return;
  const options = [...sel.options];
  const current = sel.value;
  if (multiMode){
    labelEl.textContent = 'Chọn các tháng cần gộp bên dưới';
    panel.innerHTML = options.filter(o => o.value !== 'current').map(o => {
      const checked = multiSelectedIds.includes(o.value);
      return `
      <label class="rc-item rc-item-check-mode${checked ? ' is-selected' : ''}">
        <input type="checkbox" class="rc-item-checkbox" data-value="${esc(o.value)}" ${checked ? 'checked' : ''}>
        <span class="rc-item-label">${esc(o.textContent)}</span>
      </label>`;
    }).join('') || '<div style="padding:10px;font-size:13px;color:var(--ink-faint);">Chưa có tháng nào đã lưu để gộp.</div>';
    return;
  }
  const selectedOpt = options.find(o => o.value === current);
  labelEl.textContent = selectedOpt ? selectedOpt.textContent : 'Chọn kỳ';
  panel.innerHTML = options.map(o => `
    <div class="rc-item${o.value === current ? ' is-selected' : ''}" data-value="${esc(o.value)}" role="option" aria-selected="${o.value === current}">
      <span class="rc-item-check">${o.value === current ? '✓' : ''}</span>
      <span class="rc-item-label">${esc(o.textContent)}</span>
    </div>`).join('');
}

// Bấm "Xem gộp": kiểm tra các tháng đã tick có LIỀN KỀ nhau trong danh sách
// (đã sắp theo đúng thứ tự thời gian bởi refreshHistoryFromServer) hay không —
// nếu bỏ cách quãng (vd chọn tháng 6 và tháng 8, bỏ qua tháng 7) thì báo lỗi và
// không cho gộp, đúng quyết định đã chốt với chủ shop.
async function applyMultiSelect(){
  if (multiSelectedIds.length < 2) return;
  const orderedIds = HISTORY.map(h => h.id); // đã sắp theo period_start, mới nhất trước
  const indices = multiSelectedIds.map(id => orderedIds.indexOf(id)).sort((a, b) => a - b);
  const isContiguous = indices.every((idx, i) => i === 0 || idx === indices[i - 1] + 1);
  if (!isContiguous){
    alert('Chỉ gộp được các tháng LIỀN KỀ nhau (không bỏ cách quãng). Chọn lại cho đúng các tháng liên tiếp nhé.');
    return;
  }
  const noteEl = document.getElementById('history-note');
  if (noteEl) noteEl.textContent = 'Đang tải dữ liệu các tháng đã chọn…';
  try {
    const idsParam = multiSelectedIds.map(id => encodeURIComponent(id)).join(',');
    const rows = await sbFetch(`monthly_reports?id=in.(${idsParam})&select=id,label,period_start,data`) || [];
    const byId = {}; rows.forEach(r => { byId[r.id] = r; });
    // sắp theo đúng thứ tự thời gian tăng dần (period_start) trước khi gộp
    const entries = [...multiSelectedIds]
      .map(id => byId[id])
      .filter(Boolean)
      .sort((a, b) => new Date(a.period_start || 0) - new Date(b.period_start || 0))
      .map(r => ({ label: r.label, data: r.data }));
    if (entries.length < 2) throw new Error('Không tải đủ dữ liệu các tháng đã chọn.');
    const combined = combineMonthlyResults(entries);
    const resultsEl = document.getElementById('results');
    renderResults(resultsEl, combined, { label: 'Gộp: ' + entries.map(e => e.label).join(' + ') });
    renderFilesSection(null);
    switchToTab('dashboard');
    if (noteEl) noteEl.textContent = HISTORY.length ? `Đã lưu ${HISTORY.length} tháng trên server.` : 'Chưa lưu tháng nào.';
    setMultiMode(false);
  } catch (err){
    console.error(err);
    if (noteEl) noteEl.textContent = 'Gộp thất bại: ' + err.message;
  }
}

function wireRcDropdown(){
  const btn = document.getElementById('rc-select-btn');
  const panel = document.getElementById('rc-panel');
  const sel = document.getElementById('history-select');
  const multiToggle = document.getElementById('rc-multi-toggle');
  const multiCancel = document.getElementById('rc-multi-cancel');
  const multiApply = document.getElementById('rc-multi-apply');
  if (!btn || !panel || !sel) return;
  const closePanel = () => { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  const openPanel = () => { panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.hidden) openPanel(); else closePanel();
  });
  panel.addEventListener('change', (e) => {
    const cb = e.target.closest('.rc-item-checkbox');
    if (!cb) return;
    const value = cb.dataset.value;
    if (cb.checked){ if (!multiSelectedIds.includes(value)) multiSelectedIds.push(value); }
    else multiSelectedIds = multiSelectedIds.filter(v => v !== value);
    updateMultiCount();
    renderRcDropdown();
  });
  panel.addEventListener('click', (e) => {
    if (multiMode) return; // chế độ gộp: chọn qua ô tick (event 'change' ở trên), không đóng panel khi bấm dòng
    const item = e.target.closest('.rc-item');
    if (!item) return;
    const value = item.dataset.value;
    if (value !== sel.value){
      sel.value = value;
      sel.dispatchEvent(new Event('change'));
    }
    closePanel();
  });
  if (multiToggle) multiToggle.addEventListener('click', () => { setMultiMode(!multiMode); openPanel(); });
  if (multiCancel) multiCancel.addEventListener('click', () => setMultiMode(false));
  if (multiApply) multiApply.addEventListener('click', () => applyMultiSelect());
  document.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !(multiToggle && multiToggle.contains(e.target))) closePanel();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
}

async function onHistorySelectChange(){
  const sel = document.getElementById('history-select');
  const v = sel.value;
  const resultsEl = document.getElementById('results');
  if (v === 'current'){
    if (currentResult){ renderResults(resultsEl, currentResult); switchToTab('dashboard'); }
    renderFilesSection(null);
    return;
  }
  const entry = HISTORY.find(h => h.id === v);
  if (!entry) return;
  const noteEl = document.getElementById('history-note');
  noteEl.textContent = 'Đang tải…';
  try {
    await Promise.all([ensureSkuCatalog(), ensureCostCatalog(), ensureInventory(), ensureVelocity()]); // Zone Lãi lỗ + Tồn kho cần
    const rows = await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(v) + '&select=data,label,files');
    if (rows && rows[0]){
      // (24/12/2026) Zone "Hiệu quả sàn" so Slove/Tlove/Voucher extra với kỳ liền
      // trước: HISTORY đã sắp mới nhất → cũ nhất nên kỳ trước là phần tử kế tiếp.
      // Chỉ lấy đúng 2 khối nhỏ (không kéo cả bản ghi); lỗi thì bỏ qua phần so sánh.
      let prev = null;
      const prevEntry = HISTORY[HISTORY.findIndex(h => h.id === v) + 1];
      if (prevEntry){
        try {
          const pr = await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(prevEntry.id) + '&select=label,nhanh4:data->nhanh4,voucherXtra:data->voucherXtra');
          if (pr && pr[0] && pr[0].nhanh4) prev = pr[0];
        } catch (e){ console.warn('Không tải được kỳ trước để so sánh', e); }
      }
      // recordId để form Chi phí vận hành (Zone Lãi lỗ) lưu thẳng vào tháng này
      renderResults(resultsEl, rows[0].data, { label: rows[0].label, recordId: v, prev });
      renderFilesSection(rows[0].files);
      switchToTab('dashboard');
    }
    refreshHistorySelect();
  } catch (err){
    noteEl.textContent = 'Không tải được: ' + err.message;
  }
}

async function onSaveHistory(){
  if (!currentResult) return;
  let label;
  if (restoreContext){
    label = restoreContext.label;
  } else {
    const defaultLabel = fmtDateVN(currentResult.minDate) + ' – ' + fmtDateVN(currentResult.maxDate);
    label = prompt('Đặt tên cho kỳ báo cáo này (ví dụ: Tháng 7/2026):', defaultLabel);
    if (!label) return;
  }

  const statusEl = document.getElementById('history-note');
  // (23/10/2026) BẢO TOÀN chi phí vận hành đã nhập: lưu đè ghi lại toàn bộ cột
  // `data` bằng currentResult, mà currentResult vừa tính lại thì KHÔNG kèm
  // chiPhiVanHanh → mỗi lần tính lại là chủ shop mất sạch số đã nhập (đã dính
  // thật 23/10). Giờ đọc lại bản ghi cũ cùng nhãn và gộp vào trước khi ghi.
  // (17/12/2026) Gộp TỪNG Ô, không phải "trống hết mới lấy": có file QC Shopee thì
  // onCompute điền sẵn adsKhac → hết trống → lương kho/live/vật tư đã nhập bị xoá sạch.
  // Không đọc được bản cũ thì DỪNG, đừng ghi đè mù.
  try {
    const cu = await sbFetch('monthly_reports?select=chiPhi:data->chiPhiVanHanh&label=eq.' + encodeURIComponent(label));
    const cpCu = cu && cu[0] && cu[0].chiPhi;
    if (cpCu){
      const cp = Object.assign({}, cpCu, currentResult.chiPhiVanHanh || {});
      if (currentResult.shopee && currentResult.shopee.ads) delete cp.adsKhacTheoNap;
      currentResult.chiPhiVanHanh = cp;
    }
  } catch (err){
    console.error(err);
    statusEl.textContent = 'Lưu lịch sử thất bại: không đọc được chi phí đã nhập của kỳ này nên chưa ghi đè. Thử lại sau ít phút.';
    return;
  }
  statusEl.textContent = 'Đang tải file gốc lên…';
  const files = await uploadOriginalFiles(slugifyForPath(label));

  statusEl.textContent = 'Đang lưu…';
  try {
    await sbFetch('monthly_reports?on_conflict=label', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{
        label,
        period_start: isoDate(currentResult.minDate),
        period_end: isoDate(currentResult.maxDate),
        data: currentResult,
        files,
        updated_at: new Date().toISOString(),
      }]),
    });
    restoreContext = null;
    await refreshHistoryFromServer();
    renderFilesSection(files);
    // Không tự chuyển sang tab Dashboard nữa sau khi lưu (theo yêu cầu chủ
    // shop 2026-09-15) — ở lại tab hiện tại, chủ shop tự bấm "Dashboard" khi
    // muốn xem, tránh bị nhảy tab liên tục sau mỗi thao tác Tính toán/Lưu.
    const filesNote = files.length < Object.keys(selectedFiles).length
      ? ` (lưu ý: ${Object.keys(selectedFiles).length - files.length} file gốc tải lên chưa thành công — thử lưu lại nếu cần)`
      : '';
    statusEl.textContent = `Đã lưu "${label}" lên server${filesNote} — mở lại link này bất kỳ lúc nào (điện thoại/máy tính) đều thấy đủ lịch sử.`;
  } catch (err){
    console.error(err);
    statusEl.textContent = 'Lưu lịch sử thất bại: ' + err.message;
  }
}

// Tính lại toàn bộ các tháng đã lưu bằng công thức mới nhất của computeAll():
// tải lại file gốc từng tháng từ Storage (như restoreRemainingFilesToUploadTab
// nhưng đưa thẳng vào computeAll, KHÔNG đụng biến global selectedFiles), rồi
// ghi đè riêng cột `data` — giữ nguyên label/period_start/period_end/files.
//
// (29/12/2026) THÁNG ĐÃ "CHỐT LẠI" phải được giữ nguyên trạng thái chốt. Trước
// bản này nút chỉ tính bằng file của CHÍNH tháng đó nên tháng nào đã chốt (đã
// gộp yêu cầu trả hàng phát sinh ở tháng sau) bị quay về số CHƯA chốt mà không
// báo gì — chủ shop phải bấm "Chốt lại tháng" lại từng tháng. Giờ: tháng nào đang
// lưu daChotLai = true thì tải thêm file Trả/hoàn Shopee + Trả hàng TikTok của
// bản ghi THÁNG SAU (y như onChotLaiThang) rồi mới tính. Không tìm thấy file
// tháng sau → KHÔNG ghi đè tháng đó (giữ bản đã chốt đang lưu) và báo rõ ở dòng
// kết quả, vì ghi đè bằng số chưa chốt là mất việc chủ shop đã làm.
async function onRefreshAllHistory(){
  if (!HISTORY.length) return;
  if (!confirm('Tính lại toàn bộ ' + HISTORY.length + ' tháng đã lưu bằng công thức mới nhất? Việc này sẽ tải lại file gốc của từng tháng và ghi đè số liệu cũ (không đổi file gốc, không đổi tên tháng). Có thể mất vài phút. Tiếp tục?')) return;

  const btn = document.getElementById('btn-refresh-all-history');
  const noteEl = document.getElementById('history-note');
  btn.disabled = true;

  let records;
  try {
    // chiPhi: giữ lại "Chi phí vận hành" đã nhập tay khi tính lại (data bị thay
    // nguyên khối — không giữ là mất phần nhập tay của chủ shop)
    // daChot + period_start: để tính lại tháng ĐÃ CHỐT kèm file trả/hoàn tháng sau
    records = await sbFetch('monthly_reports?select=id,label,period_start,files,chiPhi:data->chiPhiVanHanh,daChot:data->daChotLai') || [];
  } catch (err){
    noteEl.textContent = 'Không lấy được danh sách: ' + err.message;
    btn.disabled = false;
    return;
  }

  let okCount = 0;
  const failed = [];
  const giuChot = [];  // tháng đã chốt, tính lại ĐỦ kèm file tháng sau
  const giuNguyen = []; // tháng đã chốt nhưng không có file tháng sau → không ghi đè
  await ensureSkuCatalog(); await ensureCostCatalog(); await ensureInventory(); await ensureVelocity(); // tính lại cũng cần danh mục SKU để tách combo

  async function fetchStored(f){
    const resp = await fetch(sbStoragePublicUrl(f.path));
    if (!resp.ok) throw new Error(`Tải file "${f.name}" thất bại (HTTP ${resp.status})`);
    const blob = await resp.blob();
    return new File([blob], f.name, { type: blob.type || 'application/octet-stream' });
  }

  for (let i = 0; i < records.length; i++){
    const record = records[i];
    noteEl.textContent = `Đang cập nhật ${i + 1}/${records.length}: "${record.label}"…`;
    try {
      let nextRr = null, nextTr = null;
      if (record.daChot){
        const next = nextMonthRecordOf(records, record);
        nextRr = next ? (next.files || []).find(f => f.key === 'shopeeReturnRefund') : null;
        nextTr = next ? (next.files || []).find(f => f.key === 'tiktokReturns') : null;
        if (!nextRr && !nextTr){
          giuNguyen.push(record.label);
          continue;
        }
      }

      const localFiles = {};
      for (const f of (record.files || [])) localFiles[f.key] = await fetchStored(f);
      if (nextRr) localFiles.nextShopeeReturnRefund = await fetchStored(nextRr);
      if (nextTr) localFiles.nextTiktokReturns = await fetchStored(nextTr);

      const freshResult = await computeAll(localFiles);
      // Giữ chi phí nhập tay — đọc lại NGAY TRƯỚC khi ghi, không dùng bản đọc từ
      // đầu lượt (29/12/2026): cả lượt chạy vài phút, trong lúc đó chủ shop hoặc
      // phiên khác có thể vừa sửa chi phí (đã gặp thật: quảng cáo cộng VAT 8% cho
      // 15 tháng được ghi ngay giữa lúc nút đang chạy) → ghi bản cũ là mất phần sửa.
      const nowRows = await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(record.id) + '&select=chiPhi:data->chiPhiVanHanh');
      const chiPhi = (nowRows && nowRows.length) ? nowRows[0].chiPhi : record.chiPhi;
      if (chiPhi) freshResult.chiPhiVanHanh = chiPhi;

      await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(record.id), {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({ data: freshResult, updated_at: new Date().toISOString() }),
      });
      okCount++;
      if (record.daChot) giuChot.push(record.label);
    } catch (err){
      console.error('Cập nhật lại thất bại cho "' + record.label + '":', err);
      failed.push(record.label + ' (' + err.message + ')');
    }
  }

  btn.disabled = false;
  await refreshHistoryFromServer();
  let note = failed.length
    ? `Đã cập nhật ${okCount}/${records.length} tháng. Lỗi: ${failed.join('; ')}`
    : (giuNguyen.length
      ? `Đã cập nhật lại ${okCount}/${records.length} tháng theo công thức mới nhất.`
      : `Đã cập nhật lại toàn bộ ${okCount} tháng theo công thức mới nhất.`);
  if (giuChot.length) note += ` ${giuChot.length} tháng đã chốt vẫn giữ trạng thái chốt (đã gộp lại trả/hoàn của tháng sau).`;
  if (giuNguyen.length) note += ` ⚠ CHƯA tính lại ${giuNguyen.length} tháng đã chốt vì không tìm thấy file Trả/hoàn của tháng sau (số đã chốt vẫn giữ nguyên): ${giuNguyen.join('; ')}.`;
  noteEl.textContent = note;
}

// Bản ghi THÁNG SAU của `entry` trong `list` — dùng chung cho "Chốt lại tháng"
// và "Cập nhật lại lịch sử" để 2 nút luôn hiểu "tháng sau" giống nhau.
function nextMonthRecordOf(list, entry){
  if (!entry || !entry.period_start) return null;
  const cur = monthOfPeriodStart(entry.period_start);
  return list.find(h => {
    if (!h.period_start || h.id === entry.id) return false;
    const p = monthOfPeriodStart(h.period_start);
    return (p.y === cur.y && p.m === cur.m + 1) || (p.y === cur.y + 1 && cur.m === 11 && p.m === 0);
  }) || null;
}

// ---------- "Chốt lại tháng" (lỗi #5 doc Chuẩn hoá 10/2026) ----------
// Số trả/hoàn của tháng N chỉ chuẩn khi gộp thêm yêu cầu trả phát sinh ở
// tháng N+1 cho đơn đặt tháng N (file tải lúc đầu tháng N+1 chưa có chúng).
// Nút này: tải lại file gốc của THÁNG ĐANG XEM + file Trả/hoàn Shopee & Trả
// hàng TikTok của bản ghi THÁNG SAU đã lưu → tính lại → hỏi xác nhận trước
// khi ghi đè số liệu tháng đang xem (file gốc & tên tháng giữ nguyên).
function monthOfPeriodStart(periodStart){
  // period_start các tháng lưu cũ có thể lệch sớm 1 ngày (bug UTC cũ, vd.
  // Tháng 7 lưu 2026-06-30) — cộng 15 ngày rồi lấy tháng là luôn đúng.
  const probe = new Date(new Date(periodStart).getTime() + 15 * 86400000);
  return { y: probe.getFullYear(), m: probe.getMonth() };
}
async function onChotLaiThang(){
  const sel = document.getElementById('history-select');
  if (!sel || sel.value === 'current'){
    alert('Chọn 1 tháng ĐÃ LƯU trong ô "Kỳ báo cáo" trước, rồi bấm "Chốt lại tháng".');
    return;
  }
  const entry = HISTORY.find(h => h.id === sel.value);
  if (!entry || !entry.period_start){
    alert('Tháng đang xem không có kỳ dữ liệu (period_start) — không xác định được tháng sau.');
    return;
  }
  const next = nextMonthRecordOf(HISTORY, entry);
  if (!next){
    alert('Chưa có bản ghi THÁNG SAU của "' + entry.label + '" trong lịch sử — cần lưu tháng sau (có file Trả/hoàn 2 sàn) trước rồi mới chốt được tháng này.');
    return;
  }
  if (!confirm('Chốt lại "' + entry.label + '"?\n\nSẽ tải lại file gốc của tháng này + file Trả/hoàn của "' + next.label + '", tính lại trả/hoàn đầy đủ, rồi hỏi lần nữa trước khi ghi đè số liệu.')) return;

  const noteEl = document.getElementById('history-note');
  const setNote = (t) => { if (noteEl) noteEl.textContent = t; };
  try {
    const xlsxOk = window.__xlsxReady ? await window.__xlsxReady : (typeof XLSX !== 'undefined');
    if (!xlsxOk || typeof XLSX === 'undefined') throw new Error('Không tải được thư viện đọc Excel.');
    await ensureSkuCatalog(); await ensureCostCatalog(); await ensureInventory(); await ensureVelocity();
    setNote('Đang tải dữ liệu 2 tháng…');
    const rows = await sbFetch('monthly_reports?id=in.(' + encodeURIComponent(entry.id) + ',' + encodeURIComponent(next.id) + ')&select=id,label,files,chiPhi:data->chiPhiVanHanh') || [];
    const recCur = rows.find(r => r.id === entry.id), recNext = rows.find(r => r.id === next.id);
    if (!recCur || !recNext) throw new Error('Không tải được bản ghi 2 tháng.');

    async function fetchStored(f){
      const resp = await fetch(sbStoragePublicUrl(f.path));
      if (!resp.ok) throw new Error('Tải file "' + f.name + '" thất bại (HTTP ' + resp.status + ')');
      const blob = await resp.blob();
      return new File([blob], f.name, { type: blob.type || 'application/octet-stream' });
    }
    const localFiles = {};
    for (const f of (recCur.files || [])){
      setNote('Đang tải lại file tháng này: ' + f.name + '…');
      localFiles[f.key] = await fetchStored(f);
    }
    const nextRr = (recNext.files || []).find(f => f.key === 'shopeeReturnRefund');
    const nextTr = (recNext.files || []).find(f => f.key === 'tiktokReturns');
    if (!nextRr && !nextTr) throw new Error('Bản ghi "' + next.label + '" không có file Trả/hoàn Shopee lẫn Trả hàng TikTok — không có gì để gộp.');
    const thieu = [];
    if (nextRr){ setNote('Đang tải file Trả/hoàn Shopee của tháng sau…'); localFiles.nextShopeeReturnRefund = await fetchStored(nextRr); } else thieu.push('Trả/hoàn Shopee');
    if (nextTr){ setNote('Đang tải file Trả hàng TikTok của tháng sau…'); localFiles.nextTiktokReturns = await fetchStored(nextTr); } else thieu.push('Trả hàng TikTok');
    if (thieu.length && !confirm('Tháng sau THIẾU file: ' + thieu.join(', ') + ' — vẫn chốt với phần còn lại?')) { setNote(''); return; }

    setNote('Đang tính lại "' + entry.label + '" (đã gộp trả/hoàn tháng sau)…');
    const fresh = await computeAll(localFiles);
    if (recCur.chiPhi) fresh.chiPhiVanHanh = recCur.chiPhi; // giữ chi phí nhập tay khi chốt lại
    renderResults(document.getElementById('results'), fresh, { label: entry.label + ' (đã chốt)', recordId: entry.id });
    switchToTab('dashboard');

    if (!confirm('Số mới đã hiện trên Dashboard.\n\nGHI ĐÈ số liệu đã lưu của "' + entry.label + '" bằng bản đã chốt này? (file gốc và tên tháng giữ nguyên — không hoàn tác được)')){
      setNote('Đã tính lại nhưng CHƯA lưu — số trên dashboard chỉ là xem thử.');
      return;
    }
    await sbFetch('monthly_reports?id=eq.' + encodeURIComponent(entry.id), {
      method: 'PATCH',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ data: fresh, updated_at: new Date().toISOString() }),
    });
    await refreshHistoryFromServer();
    const selEl = document.getElementById('history-select');
    if (selEl){ selEl.value = entry.id; renderRcDropdown(); }
    setNote('Đã chốt lại "' + entry.label + '" và lưu lên server.');
  } catch (err){
    console.error(err);
    setNote('Chốt lại tháng thất bại: ' + err.message);
  }
}

function init(){
  document.getElementById('app-root').innerHTML = buildInstallHintHTML() + buildTabsHTML() +
    `<div class="screen active" id="screen-dashboard">${buildDashboardHTML()}</div>` +
    `<div class="screen" id="screen-xuhuong">${buildXuHuongScreenHTML()}</div>` +
    `<div class="screen" id="screen-live">${buildLiveScreenHTML()}</div>` +
    `<div class="screen" id="screen-library">${buildUploadFlowHTML()}${buildLibraryScreenHTML()}</div>` +
    `<div class="screen" id="screen-cskh">${buildCskhScreenHTML()}</div>` +
    `<div class="screen" id="screen-cskhstats">${buildCskhStatsScreenHTML()}</div>` +
    `<div class="screen" id="screen-ads">${buildAdsScreenHTML()}</div>` +
    `<div class="screen" id="screen-khovan">${buildKhoVanScreenHTML()}</div>` +
    `<div class="screen" id="screen-koc">${buildKocScreenHTML()}</div>` +
    `<div class="screen" id="screen-skuperf">${buildSkuPerfScreenHTML()}</div>` +
    `<div class="screen" id="screen-flashsale">${buildFlashSaleScreenHTML()}</div>` +
    `<div class="screen" id="screen-lailo">${buildLaiLoScreenHTML()}</div>`;
  wireInstallHint();
  wireUpload();
  wireTabs();
  wireSkuPerf();
  wireAds();
  wireKhoVan();
  wireCskh();
  wireKoc();
  wireFlashSale();
  wireLaiLo();
  wireXuHuong();
  wireLive();
  document.getElementById('history-select').addEventListener('change', onHistorySelectChange);
  wireRcDropdown();
  document.getElementById('btn-save-history').addEventListener('click', onSaveHistory);
  document.getElementById('btn-refresh-all-history').addEventListener('click', onRefreshAllHistory);
  document.getElementById('btn-chot-thang').addEventListener('click', onChotLaiThang);
  ensureSkuCatalog();
  ensureCostCatalog();
  ensureInventory();
  ensureVelocity();
  document.getElementById('history-bar').style.display = 'flex';
  refreshDashboardEmptyState();
  refreshHistoryFromServer();
  if ('serviceWorker' in navigator){
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

/* ============================================================================
   Banner "Hoàn về chưa nhận" — đối chiếu bảng platform_returns_feed (job đồng bộ
   từ Sapo ghi vào, xem scripts/sync_returns_feed.py) với lượt quét đơn hoàn của
   Sổ Kho (warehouse_return_checks). Chỉ hiện khi có kiện sàn báo ĐÃ TRẢ VỀ quá
   3 ngày mà kho chưa quét nhận. Chi tiết từng kiện xem ở web Sổ Kho.
============================================================================ */
(async function returnAlertBadge(){
  const GRACE_DAYS = 3;
  const SOKHO_URL = 'https://nguyentheminh0610-ai.github.io/so-kho-pyjama/';
  // chuẩn hoá mã vận đơn giống normalizeScanCode bên Sổ Kho (đảo lỗi bộ gõ Telex)
  function normCode(raw){
    let s = String(raw || '').trim().toUpperCase(), out = '';
    for (const ch of s){
      if (ch === 'Đ'){ out += 'DD'; continue; }
      const nfd = ch.normalize('NFD');
      const base = nfd[0], marks = nfd.slice(1);
      let seq = base;
      if (marks.includes('̂')) seq += base;
      if (marks.includes('̆')) seq += 'W';
      if (marks.includes('̛')) seq += 'W';
      if (marks.includes('́')) seq += 'S';
      if (marks.includes('̀')) seq += 'F';
      if (marks.includes('̉')) seq += 'R';
      if (marks.includes('̃')) seq += 'X';
      if (marks.includes('̣')) seq += 'J';
      out += seq;
    }
    return out.replace(/\s+/g, '');
  }
  async function fetchAll(path){
    const rows = [];
    for (let off = 0; ; off += 1000){
      const sep = path.includes('?') ? '&' : '?';
      let chunk;
      try { chunk = await sbFetch(path + sep + 'limit=1000&offset=' + off); }
      catch (e){ if (off === 0) throw e; break; }
      rows.push(...(chunk || []));
      if (!chunk || chunk.length < 1000) break;
    }
    return rows;
  }
  try {
    const [feed, scans] = await Promise.all([
      fetchAll('platform_returns_feed?select=return_tracking,outbound_tracking,shipment_status,returned_on,created_on,resolved_at'),
      fetchAll('warehouse_return_checks?select=code'),
    ]);
    const scanned = new Set(scans.map(r => normCode(r.code)).filter(Boolean));
    const today = new Date(new Date().toDateString()).getTime();
    let overdue = 0;
    for (const row of feed){
      if (row.resolved_at) continue; // đã bấm "Đã xử lý — ẩn" bên Sổ Kho
      if (row.shipment_status !== 'returned') continue;
      const cands = [row.return_tracking || '', ...String(row.outbound_tracking || '').split('+')];
      if (cands.some(c => c && scanned.has(normCode(c)))) continue;
      const ref = row.returned_on || row.created_on;
      const days = ref ? Math.floor((today - new Date(ref + 'T00:00:00').getTime()) / 86400000) : 0;
      if (days >= GRACE_DAYS) overdue++;
    }
    if (!overdue) return;
    const wrap = document.querySelector('.wrap') || document.body;
    const div = document.createElement('div');
    div.id = 'return-alert-badge';
    div.style.cssText = 'background:#fff2f2;border:1px solid #e5484d;border-radius:10px;padding:10px 14px;margin:0 0 12px;font-size:13.5px;color:#7d2225;display:flex;gap:8px;align-items:center;flex-wrap:wrap;';
    div.innerHTML = '🔴 <b>' + overdue + ' kiện hoàn</b> sàn báo đã trả về kho quá ' + GRACE_DAYS +
      ' ngày nhưng chưa được tích nhận — <a href="' + SOKHO_URL + '" target="_blank" rel="noopener" style="color:#c62a2f;font-weight:600;">mở Sổ Kho xem danh sách</a>';
    wrap.insertBefore(div, wrap.firstChild);
  } catch (e){
    console.warn('return alert badge:', e.message); // bảng chưa tạo / lỗi mạng — im lặng bỏ qua
  }
})();
