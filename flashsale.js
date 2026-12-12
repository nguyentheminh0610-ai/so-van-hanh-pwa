/* ============================================================================
   Tab "Xuất File Giá" — xuất file bulk-upload cho Flash Sale / Khuyến Mãi của
   Shop trên TikTok + Shopee, từ dữ liệu Giá FS (Google Sheet) + catalog SKU
   2 sàn, gộp sẵn vào price-export-data.json (sinh bởi
   tools/build_price_export_data.py, xem SKILL.md "tiktok-live-flashsale").

   4 khuôn file khác nhau (xác nhận với mẫu thật từ 2 sàn, 11/12/2026):
   - TikTok Flash Sale      : Product_id, SKU_id, Deal Price (giá tuyệt đối)
   - TikTok Khuyến Mãi      : Product_id, SKU_id, Discount (% dạng phân số,
                              vd 0.22 = giảm 22%)
   - Shopee Flash Sale      : Mã sản phẩm, Mã phân loại hàng, Giá đã giảm
                              (giá tuyệt đối, 3 cột)
   - Shopee Khuyến Mãi      : 9 cột (Mã SP, Tên SP, Số SKU SP, Mã phân loại,
                              Tên phân loại, Số SKU phân loại, Giá gốc,
                              Giá đã giảm, Giới hạn đặt hàng)

   Khớp logic với 4 script build_*.py trong skill (cùng 1 cách match SKU theo
   PREFIX DÀI NHẤT — một mã sản phẩm combo có thể có 2 token size, vd
   "CB-CL01CL06-L-L", nên không thể cắt theo "-SIZE" cuối cùng như trước).

   Shopee giới hạn CỨNG 10 sản phẩm/lượt xuất (chốt với chủ shop 10/12/2026:
   "riêng shopee k được chọn quá 10sp, a tự phải chia làm 2" — không tự động
   chia nhỏ, chặn hẳn không cho chọn quá 10).
============================================================================ */

let fsData = null;          // cache price-export-data.json
let fsState = {
  platform: 'tiktok',        // 'tiktok' | 'shopee'
  campaign: 'flashsale',     // 'flashsale' | 'khuyenmai'
  tier: 'norday',            // key trong fsData.tiers[prefix] hoặc 'custom'
  customPct: 20,             // % tuỳ chọn khi tier === 'custom'
  search: '',
  selected: new Set(),       // product_id đã chọn
};

const FS_TIER_LABELS = {
  listed: 'Giá trước giảm trên sàn',
  norday: 'Nor day (giá ngày thường)',
  normal: 'Nor FS + Live (2%)',
  mini: 'Mini FS + Live + KOC 80 (4%)',
  spike: 'Spike FS + Live + KOC 90 (5%)',
};
const FS_SHOPEE_CAP = 10;

/* Chốt với chủ shop 12/12/2026: cái giới hạn 10sp/lượt + phải tự tay chọn
   sản phẩm CHỈ áp dụng cho Flash Sale -- Flash Sale là chương trình có giờ,
   luôn chọn đúng vài sản phẩm nổi bật. "Khuyến Mãi của Shop" (giảm giá
   thường trực của shop) thì sàn không giới hạn số lượng, và mặc định phải là
   TOÀN BỘ sản phẩm đang có ở mức giá Nor day -- không phải chọn tay từng cái. */
function fsCap(){
  return (fsState.platform === 'shopee' && fsState.campaign === 'flashsale') ? FS_SHOPEE_CAP : null;
}
function fsSelectAllCurrent(){
  fsState.selected = new Set(fsProductList().map(p => p.product_id));
}

/* Đọc thẳng sheet "Giá FS" mỗi lần mở trang (chốt với chủ shop 11/12/2026:
   giá ít đổi, không cần đồng bộ định kỳ -- sheet đã để chế độ "Bất kỳ ai có
   link - chỉ xem" nên trang tĩnh (Vercel) đọc được thẳng qua URL xuất CSV
   công khai của Google Sheets, không cần giấu API key. Nếu đọc lỗi (sheet bị
   đổi lại quyền riêng tư, mất mạng…) thì rơi về bản tiers tĩnh trong
   price-export-data.json (cache từ lần tools/build_price_export_data.py chạy
   gần nhất) để trang vẫn dùng được, chỉ là giá có thể cũ hơn. */
const FS_SHEET_ID = '1EsaPLMfkAUpAcx-BMkR3ZP2fe34_NJYMxsOQF1MzpQw';
const FS_SHEET_GID = '1119522949';
const FS_SHEET_CSV_URL = `https://docs.google.com/spreadsheets/d/${FS_SHEET_ID}/gviz/tq?tqx=out:csv&gid=${FS_SHEET_GID}`;
const FS_CODE_RE = /^\s*([A-Za-z0-9][A-Za-z0-9-]*)\s*-\s*(.+?)\s*$/;
const FS_TIER_COLS = { listed: 2, norday: 3, normal: 4, mini: 5, spike: 6 };

function fsParseCsv(text){
  // Parser CSV đơn giản nhưng đúng chuẩn RFC4180 (xử lý "" trong ô có ngoặc kép) --
  // đủ dùng cho cấu trúc đơn giản của sheet này (không có xuống dòng trong 1 ô).
  const rows = [];
  for (const line of text.split(/\r?\n/)){
    if (line === '') { rows.push(['']); continue; }
    const cells = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++){
      const c = line[i];
      if (inQ){
        if (c === '"'){
          if (line[i + 1] === '"'){ cur += '"'; i++; } else inQ = false;
        } else cur += c;
      } else if (c === '"') inQ = true;
      else if (c === ','){ cells.push(cur); cur = ''; }
      else cur += c;
    }
    cells.push(cur);
    rows.push(cells);
  }
  return rows;
}

function fsParseTiersFromRows(rows){
  const tiers = {};
  let started = false;
  for (const row of rows){
    const m = row[1] ? FS_CODE_RE.exec(row[1]) : null;
    if (!m){
      if (started) continue; // đã qua khúc header, dòng này chỉ là trống/ghi chú giữa chừng
      continue; // chưa tới khúc dữ liệu -- bỏ qua mọi dòng tiêu đề/ghi chú phía trên
    }
    started = true;
    const prefix = m[1], name = m[2];
    const entry = { name };
    for (const [key, col] of Object.entries(FS_TIER_COLS)){
      const raw = row[col];
      entry[key] = raw ? fsToInt(raw) : null;
    }
    tiers[prefix] = entry;
  }
  return tiers;
}

function fsToInt(s){
  const t = String(s).trim().replace(/\./g, '').replace(/,/g, '').replace(/đ/gi, '');
  return /^-?\d+$/.test(t) ? parseInt(t, 10) : null;
}

async function fsFetchLiveTiers(){
  const r = await fetch(FS_SHEET_CSV_URL, { cache: 'no-cache' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const text = await r.text();
  const rows = fsParseCsv(text);
  const tiers = fsParseTiersFromRows(rows);
  if (!Object.keys(tiers).length) throw new Error('không đọc được dòng dữ liệu nào');
  return tiers;
}

function buildFlashSaleScreenHTML(){
  return `${fsStyle()}
  <div class="fs-top">
    <div>
      <h2 class="fs-h1">Xuất File Giá — Flash Sale &amp; Khuyến Mãi</h2>
      <div class="fs-sub">Nguồn: sheet "Giá FS" + catalog SKU 2 sàn, gộp sẵn mỗi lần đồng bộ</div>
    </div>
  </div>
  <div class="fs-status up-status" id="fs-status">Đang tải…</div>
  <div id="fs-body"></div>`;
}

async function refreshFlashSale(){
  const status = document.getElementById('fs-status');
  const body = document.getElementById('fs-body');
  if (fsData){ fsRender(); return; }
  try {
    const r = await fetch('price-export-data.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    fsData = await r.json();
  } catch (err){
    if (status) status.textContent = '';
    body.innerHTML = `<div class="card"><p class="fs-quiet">Chưa đọc được <code>price-export-data.json</code> (${esc(err.message)}).
      File này do <code>tools/build_price_export_data.py</code> sinh ra, chứa catalog SKU 2 sàn —
      kiểm tra đã chạy và đã đẩy lên chưa.</p></div>`;
    return;
  }
  // Mức giá đọc THẲNG từ sheet "Giá FS" mỗi lần mở trang (luôn mới, không cần
  // đồng bộ định kỳ) -- lỗi thì rơi về bản tiers tĩnh đã có sẵn trong
  // price-export-data.json, chỉ báo rõ cho chủ shop biết đang xem giá cũ.
  try {
    fsData.tiers = await fsFetchLiveTiers();
    fsData.tiersLive = true;
  } catch (err){
    fsData.tiersLive = false;
    fsData.tiersLiveError = err.message;
    console.warn('fsFetchLiveTiers:', err.message);
  }
  fsRender();
}

/* ---------- gộp catalog theo product_id (TikTok: product_id+sku_id, Shopee: product_id+model_id) ---------- */
function fsMatchPrefix(sku, knownPrefixes){
  for (const p of knownPrefixes){
    if (sku === p || sku.startsWith(p + '-')) return p;
  }
  return null;
}

function fsTierPrice(prefix, tier){
  const t = fsData.tiers[prefix];
  if (!t) return null;
  if (tier === 'custom') return null; // tính theo current_price lúc xuất, không phải từ sheet
  const v = t[tier];
  return (v === null || v === undefined) ? null : v;
}

/* Trả về danh sách sản phẩm (gộp theo product_id) có ÍT NHẤT 1 variant khớp
   được 1 mã trong sheet (mọi mức giá đều chấp nhận — lọc theo mức cụ thể chỉ
   áp dụng lúc xuất file, không ở bước chọn sản phẩm, để không phải đổi lại
   danh sách đã chọn mỗi khi đổi mức giá). */
function fsProductList(){
  const rows = fsState.platform === 'tiktok' ? fsData.tiktok : fsData.shopee;
  const knownPrefixes = Object.keys(fsData.tiers).sort((a, b) => b.length - a.length);
  const byProduct = new Map();
  for (const r of rows){
    const prefix = fsMatchPrefix(r.seller_sku, knownPrefixes);
    if (!prefix) continue;
    let p = byProduct.get(r.product_id);
    if (!p){
      p = { product_id: r.product_id, name: r.product_name || '(chưa có tên)', variants: [] };
      byProduct.set(r.product_id, p);
    }
    p.variants.push({ ...r, prefix });
  }
  return [...byProduct.values()].sort((a, b) => b.variants.length - a.variants.length);
}

function fsRender(){
  const body = document.getElementById('fs-body');
  const status = document.getElementById('fs-status');
  if (status) status.textContent = fsData.tiersLive
    ? 'Mức giá: đọc trực tiếp từ sheet "Giá FS" (luôn mới) · Catalog SKU: cập nhật ' + (fsData.generatedAt || '?')
    : '⚠ Không đọc được sheet trực tiếp (' + (fsData.tiersLiveError || '?') + ') — đang dùng mức giá cũ từ ' + (fsData.generatedAt || '?');

  const products = fsProductList();
  const q = fsState.search.trim().toLowerCase();
  const shown = q ? products.filter(p => p.name.toLowerCase().includes(q) || p.product_id.includes(q)) : products;

  const tierOptions = Object.entries(FS_TIER_LABELS).map(([k, label]) =>
    `<option value="${k}" ${fsState.tier === k ? 'selected' : ''}>${esc(label)}</option>`
  ).join('') + `<option value="custom" ${fsState.tier === 'custom' ? 'selected' : ''}>Tuỳ chọn % giảm</option>`;

  const selCount = fsState.selected.size;
  const cap = fsCap();
  const capWarn = cap && selCount >= cap
    ? `<div class="fs-cap-warn">⚠ Shopee tối đa ${cap} sản phẩm/lượt xuất — đã chọn đủ ${cap}. Muốn thêm thì bỏ bớt, hoặc xuất đợt này rồi làm đợt sau (Shopee không tự chia — chủ shop upload làm 2 lần).</div>`
    : '';

  body.innerHTML = `
  <div class="card fs-card">
    <div class="fs-row fs-row-top">
      <div class="fs-seg" id="fs-seg-platform" role="tablist">
        <button data-v="tiktok" aria-selected="${fsState.platform === 'tiktok'}">TikTok</button>
        <button data-v="shopee" aria-selected="${fsState.platform === 'shopee'}">Shopee</button>
      </div>
      <div class="fs-seg" id="fs-seg-campaign" role="tablist">
        <button data-v="flashsale" aria-selected="${fsState.campaign === 'flashsale'}">Flash Sale</button>
        <button data-v="khuyenmai" aria-selected="${fsState.campaign === 'khuyenmai'}">Khuyến Mãi của Shop</button>
      </div>
    </div>
    <div class="fs-row">
      <label class="fs-lbl">Mức giá
        <select id="fs-tier">${tierOptions}</select>
      </label>
      ${fsState.tier === 'custom' ? `<label class="fs-lbl">% giảm (so giá hiện tại trên sàn)
        <input type="number" id="fs-custom-pct" min="1" max="90" step="1" value="${fsState.customPct}">
      </label>` : ''}
    </div>
  </div>
  <div class="card fs-card">
    <div class="fs-row fs-row-top">
      <input type="search" id="fs-search" class="fs-search" placeholder="Tìm sản phẩm theo tên…" value="${esc(fsState.search)}">
      <div class="fs-actions">
        <button class="fs-mini" id="fs-sel-none">Bỏ chọn hết</button>
        <span class="fs-count" id="fs-count">${selCount} đã chọn / ${shown.length} hiện ra</span>
      </div>
    </div>
    <div id="fs-cap-warn-slot">${capWarn}</div>
    <div class="fs-list" id="fs-list">${shown.map(p => fsProductRowHtml(p)).join('') || '<p class="fs-quiet">Không có sản phẩm nào khớp dữ liệu sheet cho sàn này.</p>'}</div>
  </div>
  <div class="fs-export-bar">
    <button class="btn-primary" id="fs-export" ${selCount ? '' : 'disabled'}>Xuất file (${selCount} sản phẩm)</button>
    <span class="fs-export-note" id="fs-export-note"></span>
  </div>`;

  fsWireBody();
}

function fsProductRowHtml(p){
  const checked = fsState.selected.has(p.product_id);
  const cur = p.variants.map(v => v.current_price).filter(Boolean);
  const priceTxt = cur.length ? (Math.min(...cur) === Math.max(...cur)
    ? fsVnd(cur[0]) : fsVnd(Math.min(...cur)) + '–' + fsVnd(Math.max(...cur))) : '?';
  return `<label class="fs-prow ${checked ? 'is-on' : ''}">
    <input type="checkbox" data-pid="${esc(p.product_id)}" ${checked ? 'checked' : ''}>
    <span class="fs-prow-name">${esc(p.name)}</span>
    <span class="fs-prow-meta">${p.variants.length} SKU · ${priceTxt}</span>
  </label>`;
}

function fsVnd(n){ return Number(n).toLocaleString('vi-VN') + 'đ'; }

function fsWireBody(){
  document.getElementById('fs-seg-platform').addEventListener('click', e => {
    const btn = e.target.closest('button[data-v]'); if (!btn) return;
    fsState.platform = btn.dataset.v;
    // Catalog khác hẳn giữa 2 sàn — danh sách chọn cũ không còn nghĩa.
    // Khuyến Mãi của Shop luôn là TOÀN BỘ sản phẩm (chốt 12/12/2026), nên
    // chuyển sàn vẫn tự chọn lại hết cho sàn mới; Flash Sale thì chọn tay.
    fsState.campaign === 'khuyenmai' ? fsSelectAllCurrent() : fsState.selected.clear();
    fsRender();
  });
  document.getElementById('fs-seg-campaign').addEventListener('click', e => {
    const btn = e.target.closest('button[data-v]'); if (!btn) return;
    fsState.campaign = btn.dataset.v;
    if (fsState.campaign === 'khuyenmai'){
      // Mặc định giá Nor day + chọn hết sản phẩm hiện có (chốt 12/12/2026:
      // sàn không giới hạn số lượng cho Khuyến Mãi của Shop, không cần chọn tay).
      fsState.tier = 'norday';
      fsSelectAllCurrent();
    } else {
      fsState.selected.clear(); // Flash Sale: chọn tay vài sản phẩm nổi bật
    }
    fsRender();
  });
  document.getElementById('fs-tier').addEventListener('change', e => {
    fsState.tier = e.target.value;
    fsRender();
  });
  const pctInput = document.getElementById('fs-custom-pct');
  if (pctInput) pctInput.addEventListener('input', e => {
    fsState.customPct = Math.max(1, Math.min(90, Number(e.target.value) || 0));
  });
  document.getElementById('fs-search').addEventListener('input', e => {
    fsState.search = e.target.value;
    fsRender();
  });
  document.getElementById('fs-sel-none').addEventListener('click', () => {
    fsState.selected.clear();
    fsRender();
  });
  document.querySelectorAll('.fs-prow input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', () => {
      const pid = cb.dataset.pid;
      const cap = fsCap();
      if (cb.checked){
        if (cap && fsState.selected.size >= cap){
          cb.checked = false;
          return;
        }
        fsState.selected.add(pid);
      } else {
        fsState.selected.delete(pid);
      }
      // Cập nhật tại chỗ (không vẽ lại toàn bộ danh sách) để giữ nguyên vị trí
      // cuộn — vẽ lại cả danh sách sau mỗi lần tick làm mất vị trí cuộn, dễ
      // tick nhầm sản phẩm khác khi chọn liên tiếp nhiều sản phẩm (phát hiện
      // lúc test 11/12/2026).
      cb.closest('.fs-prow').classList.toggle('is-on', cb.checked);
      fsUpdateCountsAndCap();
    });
  });
  const exportBtn = document.getElementById('fs-export');
  if (exportBtn) exportBtn.addEventListener('click', fsDoExport);
  fsUpdateCountsAndCap();
}

function fsUpdateCountsAndCap(){
  const selCount = fsState.selected.size;
  const shownCount = document.querySelectorAll('#fs-list .fs-prow').length;
  const cap = fsCap();

  const countEl = document.getElementById('fs-count');
  if (countEl) countEl.textContent = `${selCount} đã chọn / ${shownCount} hiện ra`;

  const warnSlot = document.getElementById('fs-cap-warn-slot');
  if (warnSlot) warnSlot.innerHTML = cap && selCount >= cap
    ? `<div class="fs-cap-warn">⚠ Shopee tối đa ${cap} sản phẩm/lượt xuất — đã chọn đủ ${cap}. Muốn thêm thì bỏ bớt, hoặc xuất đợt này rồi làm đợt sau (Shopee không tự chia — chủ shop upload làm 2 lần).</div>`
    : '';

  // Khi đã đạt mốc, khoá (disable) các ô CHƯA tick để không phải chờ tick-rồi-bị-bật-lại.
  const atCap = cap && selCount >= cap;
  document.querySelectorAll('#fs-list .fs-prow input[type="checkbox"]').forEach(cb => {
    cb.disabled = atCap && !cb.checked;
    cb.closest('.fs-prow').classList.toggle('is-disabled', cb.disabled);
  });

  const exportBtn = document.getElementById('fs-export');
  if (exportBtn){
    exportBtn.disabled = selCount === 0;
    exportBtn.textContent = `Xuất file (${selCount} sản phẩm)`;
  }
}

/* ---------- Xuất file ---------- */
function fsDealPriceFor(variant){
  if (fsState.tier === 'custom'){
    if (!variant.current_price) return null;
    return Math.round(variant.current_price * (1 - fsState.customPct / 100));
  }
  return fsTierPrice(variant.prefix, fsState.tier);
}

function fsDoExport(){
  const note = document.getElementById('fs-export-note');
  if (typeof XLSX === 'undefined'){
    note.textContent = 'Thư viện đọc/ghi Excel chưa tải xong — thử lại sau vài giây.';
    return;
  }
  const products = fsProductList().filter(p => fsState.selected.has(p.product_id));
  const rows = [];
  const skippedNoPrice = [];
  for (const p of products){
    for (const v of p.variants){
      const deal = fsDealPriceFor(v);
      if (deal === null || (v.current_price && deal >= v.current_price)){
        skippedNoPrice.push(v.seller_sku);
        continue;
      }
      rows.push({ ...v, deal_price: deal, product_name: p.name });
    }
  }
  if (!rows.length){
    note.textContent = 'Không có dòng nào đủ điều kiện xuất (giá không thấp hơn giá hiện tại, hoặc mức giá này chưa có giá trong sheet).';
    return;
  }

  const aoa = fsBuildAoa(rows);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const fname = fsFileName();
  XLSX.writeFile(wb, fname);

  note.textContent = `Đã xuất ${rows.length} dòng → ${fname}` +
    (skippedNoPrice.length ? ` (bỏ ${skippedNoPrice.length} dòng không đủ điều kiện giá)` : '');
}

function fsBuildAoa(rows){
  const { platform, campaign } = fsState;
  if (platform === 'tiktok' && campaign === 'flashsale'){
    return [['Product_id', 'SKU_id', 'Deal Price'],
      ...rows.map(r => [r.product_id, r.sku_id, r.deal_price])];
  }
  if (platform === 'tiktok' && campaign === 'khuyenmai'){
    return [['Product_id (required)', 'SKU_id (required)', 'Discount (required)',
             'Total Purchase Limit (optional)', 'Buyer purchase limit（optional）'],
      ...rows.filter(r => r.current_price).map(r =>
        [r.product_id, r.sku_id, Math.round((r.current_price - r.deal_price) / r.current_price * 10000) / 10000, '', ''])];
  }
  if (platform === 'shopee' && campaign === 'flashsale'){
    return [['Mã sản phẩm', 'Mã phân loại hàng', 'Giá đã giảm'],
      ...rows.map(r => [Number(r.product_id), Number(r.model_id), r.deal_price])];
  }
  // shopee khuyenmai
  return [['Mã sản phẩm', 'Tên Sản phẩm (Tùy chọn)', 'Số SKU Sản phẩm (Tùy chọn)',
           'Mã phân loại hàng', 'Tên phân loại hàng (Tùy chọn)', 'Số SKU Phân loại hàng (Tùy chọn)',
           'Giá gốc (Tùy chọn)', 'Giá đã giảm', 'Giới hạn đặt hàng (Tùy chọn)'],
    ...rows.map(r => [Number(r.product_id), r.product_name, '', Number(r.model_id), r.seller_sku, '',
                       r.current_price || '', r.deal_price, ''])];
}

function fsFileName(){
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
  const tierTag = fsState.tier === 'custom' ? fsState.customPct + 'pct' : fsState.tier;
  return `${fsState.platform}-${fsState.campaign}-${tierTag}-${ymd}.xlsx`;
}

function wireFlashSale(){ /* wiring thật nằm trong fsWireBody(), gọi lại mỗi lần render */ }

/* ---------- CSS phạm vi trong tab ---------- */
function fsStyle(){ return `<style id="fs-style">
#screen-flashsale .fs-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:4px}
#screen-flashsale .fs-h1{font-size:18px;font-weight:700;margin:0;color:var(--ink)}
#screen-flashsale .fs-sub{font-size:12px;color:var(--ink-soft);margin-top:2px}
#screen-flashsale .fs-status{display:block;margin:8px 0 14px;font-size:11.5px;color:var(--ink-faint)}
#screen-flashsale .fs-card{margin-bottom:14px}
#screen-flashsale .fs-row{display:flex;gap:14px;flex-wrap:wrap;align-items:center}
#screen-flashsale .fs-row-top{justify-content:space-between}
#screen-flashsale .fs-seg{display:inline-flex;background:var(--surface-soft);border:1px solid var(--line);border-radius:10px;padding:3px;gap:2px}
#screen-flashsale .fs-seg button{font:inherit;font-size:12.5px;font-weight:600;border:0;background:transparent;color:var(--ink-soft);padding:7px 15px;border-radius:7px;cursor:pointer}
#screen-flashsale .fs-seg button[aria-selected="true"]{background:var(--accent);color:#fff}
#screen-flashsale .fs-lbl{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:var(--ink-soft);font-weight:600}
#screen-flashsale .fs-lbl select, #screen-flashsale .fs-lbl input{font:inherit;font-size:13px;padding:7px 10px;border-radius:8px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink)}
#screen-flashsale .fs-search{flex:1;min-width:200px;font:inherit;font-size:13px;padding:8px 12px;border-radius:8px;border:1px solid var(--line-strong);background:var(--surface);color:var(--ink)}
#screen-flashsale .fs-actions{display:flex;align-items:center;gap:10px}
#screen-flashsale .fs-mini{font:inherit;font-size:11.5px;padding:5px 11px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--ink-soft);cursor:pointer}
#screen-flashsale .fs-count{font-size:11.5px;color:var(--ink-faint);white-space:nowrap}
#screen-flashsale .fs-cap-warn{font-size:12px;color:#92400e;background:#fef3c7;border:1px solid #fcd34d;border-radius:8px;padding:8px 12px}
#screen-flashsale .fs-list{display:flex;flex-direction:column;gap:2px;max-height:460px;overflow-y:auto;border:1px solid var(--line);border-radius:8px;padding:4px}
#screen-flashsale .fs-prow{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:7px;cursor:pointer}
#screen-flashsale .fs-prow:hover{background:var(--surface-soft)}
#screen-flashsale .fs-prow.is-on{background:var(--accent-soft)}
#screen-flashsale .fs-prow.is-disabled{opacity:.45;cursor:not-allowed}
#screen-flashsale .fs-prow input{flex-shrink:0}
#screen-flashsale .fs-prow-name{flex:1;font-size:13px;color:var(--ink)}
#screen-flashsale .fs-prow-meta{font-size:11px;color:var(--ink-faint);white-space:nowrap}
#screen-flashsale .fs-export-bar{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-top:6px}
#screen-flashsale .fs-export-note{font-size:12px;color:var(--ink-soft)}
#screen-flashsale .fs-quiet{font-size:12.5px;color:var(--ink-soft);margin:10px 0;text-align:center}
#screen-flashsale .fs-quiet code{font-size:10px;background:var(--surface-soft);padding:1px 5px;border-radius:4px;border:1px solid var(--line)}
</style>`; }
