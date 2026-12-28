/* ============================================================================
   Tab "Tính lãi lỗ" — dự tính lãi/lỗ 1 sản phẩm trên TikTok Shop + Shopee.
   Chủ shop yêu cầu 24/12/2026, duyệt xây 29/12/2026: "xây theo hướng linh hoạt,
   để sau này chính sách sàn thay đổi a có thể sửa ngay trên đó".

   Nguyên tắc:
   - KHÔNG có mức phí nào nằm cứng trong công thức. Mọi khoản (phí theo ngành,
     phí giao dịch, phí theo đơn, thuế, hoa hồng liên kết, mã đồng tài trợ,
     PiShip, Voucher Xtra, quảng cáo, đóng gói...) là 1 DÒNG trong bảng "Biểu
     phí", sửa được / bật tắt được / thêm dòng mới được ngay trên màn hình.
     Số sửa tay lưu ở localStorage của máy đang mở (khoá svh_lailo_v1).
   - Mức mặc định + lịch đổi phí đã biết (Shopee 01/01/2027) nằm ở LL_MAC_DINH
     bên dưới; nguồn và cách đo: .claude/shared/cong-thuc-phi-san.md.
   - Giá vốn + giá bán đọc thẳng Google Sheet "Chi phí & Lợi nhuận theo SKU"
     (sheet TikTok, Shopee — cột A:C) mỗi lần mở tab; đọc lỗi thì dùng bản chụp
     LL_SP_DU_PHONG. Sheet vẫn là nơi nhập giá vốn.

   Công thức 1 sản phẩm (đã kiểm trên đơn thật T11/2026):
     P = giá bán sau giảm giá của shop;  V = phần mã giảm giá shop phải chịu
     N = P − V
     phí sàn  = Σ dòng nhóm "sàn" (theo % của N, hoặc đ/đơn ÷ số sp mỗi đơn)
     tiền về  = N − phí sàn
     lãi      = tiền về − giá vốn − Σ dòng nhóm "shop" (đóng gói, quảng cáo...)
   3 kịch bản: đơn đẹp (không KOC, không mã), bình quân (nhân theo tỷ lệ đơn),
   đơn xấu (có KOC + mã lớn nhất).
============================================================================ */

const LL_SHEET_ID = '1UNp0gw-zOlhtuV2e48UXFV5dWkjlItW3CqmhjvJWX9k';
const LL_SHEET_GID = { tiktok: '1040216178', shopee: '986839979' };
const LL_KEY = 'svh_lailo_v1';
const LL_SAN = { tiktok: 'TikTok Shop', shopee: 'Shopee' };
const LL_KB = [['tot', 'Đơn đẹp'], ['bq', 'Bình quân'], ['xau', 'Đơn xấu']];
const LL_MUC_GIA = { sheet: 'Giá trong Google Sheet', norday: 'Nor day', normal: 'Nor FS', mini: 'Mini FS', spike: 'Spike FS' };

/* Mức mặc định. Mỗi dòng: kieu 'pct' (% của N; coSo 'P' = % của giá bán),
   'don' (đ mỗi đơn), 'sp' (đ mỗi sản phẩm). tyLe = phần đơn có khoản này (dùng
   cho kịch bản bình quân). lich = mức mới theo ngày hiệu lực. xau:false = không
   cộng vào đơn xấu. tran = trần đ mỗi sản phẩm. */
const LL_MAC_DINH = {
  tiktok: {
    spMoiDon: 1.115,
    nganh: [
      { id: 'nu', ten: 'Ngành Nữ (quần nữ, bộ ngủ nữ, dép nữ)', v: 0.15 },
      { id: 'nam', ten: 'Ngành Nam (quần dài nam, bộ ngủ nam, dép nam)', v: 0.14 },
    ],
    ma: { bq: 0, max: 0, shopChiu: 0, tran: 0 },
    dong: [
      { id: 'gd', nhom: 'san', ten: 'Phí giao dịch', kieu: 'pct', v: 0.053, coShip: true,
        ghiChu: 'Niêm yết 6%. Sàn giảm theo tỷ lệ chi quảng cáo 30 ngày — chọn bậc hoặc gõ số.',
        bac: [['Chi QC dưới 4%', 0.06], ['Chi QC 4–7%', 0.055], ['Chi QC 7–10%', 0.053], ['Chi QC 10–15%', 0.05], ['Chi QC 15–20%', 0.048], ['Chi QC từ 20%', 0.045]] },
      { id: 'thue', nhom: 'san', ten: 'Thuế sàn khấu trừ (GTGT 1% + TNCN 0,5%)', kieu: 'pct', v: 0.015 },
      { id: 'don', nhom: 'san', ten: 'Phí xử lý đơn hàng', kieu: 'don', v: 3000 },
      { id: 'sfr', nhom: 'san', ten: 'Gói hoàn phí vận chuyển (SFR)', kieu: 'don', v: 4087, bat: false, ghiChu: 'Phí cố định mỗi đơn khi shop đăng ký gói.' },
      { id: 'xtra', nhom: 'san', ten: 'Voucher Extra (VXP+)', kieu: 'pct', v: 0.05, bat: false, ghiChu: 'Mức cơ bản 5%; bậc 1–5 là 1,5–4%.' },
      { id: 'koc', nhom: 'san', ten: 'Hoa hồng KOC / liên kết', kieu: 'pct', v: 0.0894, tyLe: 0.748, ghiChu: 'T11/2026: 74,8% doanh thu đi qua KOC, mức bình quân 8,94%.' },
      { id: 'qclk', nhom: 'san', ten: 'Hoa hồng quảng cáo cửa hàng (liên kết)', kieu: 'pct', v: 0.03, tyLe: 0.112, xau: false, ghiChu: 'T11/2026: 11,2% doanh thu. Không đi cùng KOC nên không cộng vào đơn xấu.' },
      { id: 'goi', nhom: 'shop', ten: 'Đóng gói', kieu: 'sp', v: 1500 },
      { id: 'qc', nhom: 'shop', ten: 'Quảng cáo', kieu: 'pct', coSo: 'P', v: 0.049, ghiChu: 'Mặc định = thực tế T11/2026 (Google Sheet cũ để 15%).' },
      { id: 'hoan', nhom: 'shop', ten: 'Dự phòng hoàn huỷ', kieu: 'pct', coSo: 'P', v: 0.02 },
    ],
  },
  shopee: {
    spMoiDon: 1.419,
    nganh: [
      { id: 'nu', ten: 'Ngành Nữ (Thời Trang Nữ: đồ ngủ, quần, sets)', v: 0.165, lich: [['2027-01-01', 0.1681]] },
      { id: 'nam', ten: 'Ngành Nam (Thời Trang Nam: đồ ngủ, quần dài, sets)', v: 0.155, lich: [['2027-01-01', 0.1579]] },
    ],
    // Mã đồng tài trợ của sàn: shop chịu 40% giá trị mã, trần 50.000đ/sản phẩm.
    // bq = phần shop chịu bình quân tính trên giá bán (T11/2026: 66,3% đơn có mã,
    // mã 18,0% giá, shop chịu 35,8% của mã => 4,27%). max = mã lớn nhất từng gặp.
    ma: { bq: 0.0427, max: 0.25, shopChiu: 0.40, tran: 50000 },
    dong: [
      { id: 'gd', nhom: 'san', ten: 'Phí xử lý giao dịch (thanh toán)', kieu: 'pct', v: 0.06, coShip: true, lich: [['2027-01-01', 0.0611]] },
      { id: 'thue', nhom: 'san', ten: 'Thuế sàn khấu trừ (GTGT 1% + TNCN 0,5%)', kieu: 'pct', v: 0.015 },
      { id: 'don', nhom: 'san', ten: 'Phí hạ tầng', kieu: 'don', v: 3000, lich: [['2027-01-01', 3056]] },
      { id: 'piship', nhom: 'san', ten: 'PiShip', kieu: 'don', v: 2700, bat: false, lich: [['2027-01-01', 2750]], ghiChu: 'Phí cố định mỗi đơn khi shop bật PiShip.' },
      { id: 'xtra', nhom: 'san', ten: 'Voucher Xtra', kieu: 'pct', v: 0.055, bat: false, tran: 50000, lich: [['2027-01-01', 0.056]], ghiChu: 'Trần 50.000đ mỗi sản phẩm. Shop tắt từ 30/08/2026.' },
      { id: 'aff', nhom: 'san', ten: 'Hoa hồng Tiếp thị liên kết', kieu: 'pct', v: 0.047, tyLe: 0.288, ghiChu: 'T11/2026: 28,8% doanh thu có liên kết, mức bình quân 4,70%.' },
      { id: 'goi', nhom: 'shop', ten: 'Đóng gói', kieu: 'sp', v: 1500 },
      { id: 'qc', nhom: 'shop', ten: 'Quảng cáo', kieu: 'pct', coSo: 'P', v: 0.055, ghiChu: 'Mặc định = thực tế T11/2026 (Google Sheet cũ để 10–15%).' },
      { id: 'hoan', nhom: 'shop', ten: 'Dự phòng hoàn huỷ', kieu: 'pct', coSo: 'P', v: 0.02 },
    ],
  },
};

/* Bản chụp Google Sheet ngày 29/12/2026 — chỉ dùng khi không đọc được Sheet.
   [mã, tên, giá vốn, giá bán TikTok, giá bán Shopee] */
const LL_SP_DU_PHONG = [
  ['CL01','Chất Lông-Shin',59600,169000,169000],['CL02','Chất Lông-Hello Kitty',54340,155000,155000],['CL03','Chất Lông-Vịt Xanh',54340,155000,155000],
  ['CL04','Chất Lông-Lợn Hồng',54340,155000,155000],['CL05','Chất Lông-Kuromi',54340,155000,155000],['CL06','Chất Lông-Shin 02',54560,169000,169000],
  ['CL07','Chất Lông-Shin 03',54560,169000,169000],['CL08','Chất Lông-Patrick Star',54560,169000,169000],['CL09','Chất Lông-Hello Kitty Hồng',119760,155000,155000],
  ['CL10','Chất Lông-Thỏ Nơ',88440,155000,155000],['CL11','Chất Lông-Caro Hồng',66200,155000,155000],['CL12','Chất Lông-Caro Xanh',59600,155000,155000],
  ['CL13','Chất Lông-Kẻ Xanh',0,155000,155000],['CL14','Chất Lông-Đốm Hồng',78000,155000,155000],
  ['CT01','Chất Thun-Màu 01',47120,85000,85000],['CT02','Chất Thun-Màu 02',47120,85000,85000],['CT03','Chất Thun-Màu 03',47120,85000,85000],
  ['CT04','Chất Thun-Màu 04',47120,85000,85000],['CT05','Chất Thun-Màu 05',47120,85000,85000],['CT06','Chất Thun-Màu 06',47120,85000,85000],
  ['CT07','Chất Thun-Màu 07',47120,85000,85000],['CT08','Chất Thun-Shin 01',49360,129000,119000],['CT09','Chất Thun-Shin 02',49360,129000,119000],
  ['CT10','Chất Thun-Shin 04',49360,129000,119000],['DO03','Đỏ 03',46420,99000,99000],['DEN02','Đen 02',46420,99000,99000],['DO04','Đỏ 04',46420,99000,99000],
  ['XANHLA03','Xanh Lá 03',76000,175000,175000],['DO03BANNANGCAP','Đỏ 03 Cao Cấp (Noel)',77200,175000,175000],['XANHLA02','Xanh Lá 02',78100,195000,195000],
  ['DADEN','Chất Dạ Đen Cao Cấp',88515,235000,235000],['DADO','Chất Dạ Đỏ Cao Cấp',94540,235000,235000],['DO02','Đỏ 02',91540,185000,185000],
  ['DO05','Đỏ 05',81670,185000,185000],['XANHLA05','Xanh Lá 05',81670,185000,185000],
  ['PJD-CT-01','Bộ Dài-Shin 01',103560,189000,0],['PJD-CT-02','Bộ Dài-Shin 02',103560,189000,0],['PJD-CT-03','Bộ Dài-Shin 03',103560,189000,0],
  ['PJC-CT-01','Bộ Ngắn-Shin 01',0,0,0],['PJC-CT-02','Bộ Ngắn-Shin 02',0,0,0],['PJC-CT-03','Bộ Ngắn-Shin 03',0,0,0],
  ['QS-CT-01','Quần Short-Shin 01',31000,49000,0],['QS-CT-02','Quần Short-Shin 02',31000,49000,0],['QS-CT-04','Quần Short-Shin 04',31000,49000,0],
  ['DEP-CL-01','Dép Lông-Shin',90000,190000,190000],
];

/* Ngành mặc định theo mã (đo trên đơn T11/2026). Mặc định lấy mức ngành Nữ vì
   đó là mức cao hơn và là mức của phần lớn đơn; riêng dép lê trên TikTok 100%
   đơn chịu mức ngành Nam. Quần caro thì CÙNG 1 mã đang nằm ở 2 bài đăng khác
   ngành (TikTok: 5/22 đơn mức Nam; Shopee: bài 26358231763 mức Nam ~ nửa doanh
   thu, bài 1368627997 mức Nữ) nên để mức Nữ cho an toàn — đổi được từng dòng. */
function llNganhMacDinh(san, ma){
  if (san === 'tiktok' && /^DEP/.test(ma)) return 'nam';
  return 'nu';
}

// ---------------------------------------------------------------- trạng thái
let llSt = null;
let llSheet = null;        // { rows:[{ma,ten,von,gia:{tiktok,shopee}}], nguon:'sheet'|'duphong', loi }
let llTiers = null;        // price-export-data.json → tiers
let llThucTe = null;       // quảng cáo thực tế tháng gần nhất { label, tiktok, shopee }
let llLoading = false;
let llCho = null;           // thao tác đang chờ bấm lần 2 để xác nhận

function llTrong(){ return { dong: {}, nganh: {}, them: [], nganhThem: [], ma: {}, spMoiDon: null }; }
function llLoad(){
  let s = null;
  try { s = JSON.parse(localStorage.getItem(LL_KEY) || 'null'); } catch (e){}
  s = (s && typeof s === 'object') ? s : {};
  s.san = s.san === 'shopee' ? 'shopee' : 'tiktok';
  s.mucGia = LL_MUC_GIA[s.mucGia] ? s.mucGia : 'sheet';
  s.ngay = /^\d{4}-\d{2}-\d{2}$/.test(s.ngay || '') ? s.ngay : '';
  s.ov = s.ov || {};
  for (const san of Object.keys(LL_SAN)) s.ov[san] = Object.assign(llTrong(), s.ov[san] || {});
  s.sp = s.sp || {};
  s.moi = Array.isArray(s.moi) ? s.moi : [];
  s.mo = null; s.moPhi = !!s.moPhi;
  return s;
}
function llSave(){ try { localStorage.setItem(LL_KEY, JSON.stringify(llSt)); } catch (e){} }
function llHomNay(){
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// ------------------------------------------------------------------ bộ máy
/* Mức đang hiệu lực của 1 dòng mặc định vào ngày `ngay` (theo lich). */
function llTheoLich(d, ngay){
  let v = d.v;
  for (const [tu, moi] of (d.lich || [])) if (ngay >= tu) v = moi;
  return v;
}
/* Ghép mặc định + lịch + số chủ shop sửa tay → biểu phí dùng để tính. */
function llCauHinh(san, ngay, ov){
  const md = LL_MAC_DINH[san]; ov = ov || llTrong(); ngay = ngay || llHomNay();
  const ghep = (d, o, goc) => {
    o = o || {};
    const macDinh = goc ? llTheoLich(d, ngay) : d.v;
    return Object.assign({}, d, {
      v: (o.v !== undefined && o.v !== null) ? o.v : macDinh,
      bat: (o.bat !== undefined) ? o.bat : (d.bat !== false),
      tyLe: (o.tyLe !== undefined && o.tyLe !== null) ? o.tyLe : (d.tyLe === undefined ? 1 : d.tyLe),
      macDinh, daSua: goc && o.v !== undefined && o.v !== null, tyLeSua: goc && o.tyLe !== undefined && o.tyLe !== null, tuThem: !goc,
    });
  };
  return {
    san,
    spMoiDon: ov.spMoiDon || md.spMoiDon,
    nganh: md.nganh.map(n => ghep(n, ov.nganh[n.id], true)).concat((ov.nganhThem || []).map(n => ghep(n, null, false))),
    dong: md.dong.map(d => ghep(d, ov.dong[d.id], true)).concat((ov.them || []).map(d => ghep(d, null, false))),
    ma: Object.assign({}, md.ma, ov.ma || {}),
  };
}

/* Lõi: tính các khoản của 1 "rổ" N đồng.
   o = { P, V, phiNganh, soSP, chiaDon, ship, w(dong)→0..1, tien:{id:số tiền biết sẵn} } */
function llLoi(cfg, o){
  const N = o.P - o.V, ct = [];
  let phiSan = o.phiNganh, phiShop = 0;
  for (const d of cfg.dong){
    if (!d.bat) continue;
    let t;
    if (o.tien && o.tien[d.id] !== undefined) t = o.tien[d.id];
    else {
      const w = o.w(d);
      if (!w) t = 0;
      else if (d.kieu === 'pct'){
        const coSo = d.coSo === 'P' ? o.P : N + (d.coShip ? (o.ship || 0) : 0);
        t = d.v * coSo;
        if (d.tran) t = Math.min(t, d.tran * o.soSP);
        t *= w;
      }
      else if (d.kieu === 'don') t = d.v * w / o.chiaDon;
      else t = d.v * o.soSP * w;
    }
    t = Math.round(t);
    ct.push({ id: d.id, ten: d.ten, nhom: d.nhom, tien: t });
    if (d.nhom === 'shop') phiShop += t; else phiSan += t;
  }
  return { P: o.P, V: o.V, N, phiNganh: o.phiNganh, ct, phiSan, phiShop, tienVe: N - phiSan };
}

/* 1 sản phẩm. sp = { von, gia, nganh }. kb = 'tot' | 'bq' | 'xau'. */
function llTinhSP(cfg, sp, kb){
  const P = sp.gia || 0, m = cfg.ma;
  let V = 0;
  if (kb === 'bq') V = Math.min(m.bq * P, m.tran || Infinity);
  else if (kb === 'xau') V = Math.min(m.max * m.shopChiu * P, m.tran || Infinity);
  V = Math.round(V);
  const ng = cfg.nganh.find(n => n.id === sp.nganh) || cfg.nganh[0];
  const r = llLoi(cfg, {
    P, V, soSP: 1, phiNganh: Math.round(ng.v * (P - V)),
    chiaDon: kb === 'bq' ? cfg.spMoiDon : 1,
    w: d => (d.nhom === 'shop') ? 1 : (kb === 'tot' ? (d.tyLe >= 1 ? 1 : 0) : kb === 'bq' ? d.tyLe : (d.xau === false ? 0 : 1)),
  });
  r.nganh = ng; r.von = sp.von || 0;
  r.lai = r.tienVe - r.von - r.phiShop;
  r.bien = P ? r.lai / P : 0;
  return r;
}

/* 1 đơn thật (dùng để đối chiếu với file tài chính của sàn).
   don = { dong:[{tien, nganh}] | P + tyLeNganh, soSP, ship, maSan, maShop, tien:{id:số tiền} } */
function llTinhDon(cfg, don){
  const P = don.P !== undefined ? don.P : don.dong.reduce((a, x) => a + x.tien, 0);
  const soSP = don.soSP || 1, m = cfg.ma;
  const V = (don.maShop || 0) + (don.maSan ? Math.min(Math.round(m.shopChiu * don.maSan), (m.tran || Infinity) * soSP) : 0);
  const k = P ? (P - V) / P : 0;
  const rate = id => (cfg.nganh.find(n => n.id === id) || cfg.nganh[0]).v;
  const phiNganh = don.tyLeNganh !== undefined ? Math.round(don.tyLeNganh * (P - V))
    : Math.round(don.dong.reduce((a, x) => a + x.tien * k * rate(x.nganh), 0));
  const tien = don.tien || {};
  return llLoi(cfg, { P, V, soSP, phiNganh, chiaDon: 1, ship: don.ship || 0, tien,
    w: d => (d.nhom === 'shop') ? 0 : (d.tyLe >= 1 ? 1 : 0) });
}

/* Giá bán để lãi bình quân = 0 (dò nhị phân — đúng cả khi có trần, phí theo đơn). */
function llHoaVon(cfg, sp){
  if (!sp.von) return null;
  let lo = 0, hi = sp.von * 20 + 200000;
  if (llTinhSP(cfg, Object.assign({}, sp, { gia: hi }), 'bq').lai < 0) return null;
  for (let i = 0; i < 40; i++){
    const mid = (lo + hi) / 2;
    if (llTinhSP(cfg, Object.assign({}, sp, { gia: mid }), 'bq').lai >= 0) hi = mid; else lo = mid;
  }
  return Math.ceil(hi / 100) * 100;
}

// ------------------------------------------------------------ đọc dữ liệu
function llCsv(text){
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++){
    const c = text[i];
    if (q){
      if (c === '"'){ if (text[i + 1] === '"'){ cur += '"'; i++; } else q = false; }
      else cur += c;
    }
    else if (c === '"') q = true;
    else if (c === ','){ row.push(cur); cur = ''; }
    else if (c === '\n'){ row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (c !== '\r') cur += c;
  }
  if (cur !== '' || row.length){ row.push(cur); rows.push(row); }
  return rows;
}
function llSoTien(s){ const n = parseInt(String(s === undefined || s === null ? '' : s).replace(/[^\d]/g, ''), 10); return isFinite(n) ? n : 0; }
function llPhanTram(s){
  const n = parseFloat(String(s).replace(/\s|%/g, '').replace(',', '.'));
  return isFinite(n) ? n / 100 : null;
}
async function llDocSheet(){
  const doc = async (san) => {
    const url = `https://docs.google.com/spreadsheets/d/${LL_SHEET_ID}/gviz/tq?tqx=out:csv&gid=${LL_SHEET_GID[san]}&range=A2:C400`;
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const out = [];
    for (const c of llCsv(await r.text())){
      const a = (c[0] || '').trim();
      const i = a.indexOf(' - ');
      if (i < 1 || /^SKU/i.test(a)) continue;
      out.push({ ma: a.slice(0, i).trim(), ten: a.slice(i + 3).trim(), von: llSoTien(c[1]), gia: llSoTien(c[2]) });
    }
    if (!out.length) throw new Error('Sheet không có dòng nào');
    return out;
  };
  const [tt, sp] = await Promise.all([doc('tiktok'), doc('shopee')]);
  const map = new Map();
  for (const x of tt) map.set(x.ma, { ma: x.ma, ten: x.ten, von: x.von, gia: { tiktok: x.gia, shopee: 0 } });
  for (const x of sp){
    const m = map.get(x.ma) || { ma: x.ma, ten: x.ten, von: x.von, gia: { tiktok: 0, shopee: 0 } };
    m.gia.shopee = x.gia; if (!m.von) m.von = x.von;
    map.set(x.ma, m);
  }
  return [...map.values()];
}
function llDuPhong(){
  return LL_SP_DU_PHONG.map(x => ({ ma: x[0], ten: x[1], von: x[2], gia: { tiktok: x[3], shopee: x[4] } }));
}

async function refreshLaiLo(){
  if (!llSt) llSt = llLoad();
  llRender();
  if (llSheet && llSheet.nguon === 'sheet' || llLoading) return;
  llLoading = true;
  try { llSheet = { rows: await llDocSheet(), nguon: 'sheet' }; }
  catch (err){ llSheet = { rows: llDuPhong(), nguon: 'duphong', loi: err.message }; }
  llLoading = false;
  llRender();
  if (!llTiers){
    fetch('price-export-data.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)
      .then(j => { if (j && j.tiers){ llTiers = j.tiers; llRender(); } }).catch(() => {});
  }
  if (!llThucTe && typeof sbFetch === 'function'){
    sbFetch('monthly_reports?select=label,spDT:data->shopee->doanhThu,ttDT:data->tiktok->doanhThu,spAds:data->shopee->ads->chiPhi,ttAds:data->tiktok->ads->chiPhi&order=period_start.desc.nullslast&limit=1')
      .then(rows => {
        const x = rows && rows[0]; if (!x) return;
        llThucTe = { label: x.label, tiktok: (x.ttAds && x.ttDT) ? x.ttAds / x.ttDT : null, shopee: (x.spAds && x.spDT) ? x.spAds / x.spDT : null };
        llRender();
      }).catch(() => {});
  }
}

// --------------------------------------------------------------- danh sách
function llDanhSach(){
  const san = llSt.san, rows = [];
  const them = (goc, tuThem) => {
    const o = llSt.sp[goc.ma] || {};
    const tier = (llSt.mucGia !== 'sheet' && llTiers && llTiers[goc.ma]) ? llTiers[goc.ma][llSt.mucGia] : null;
    const giaGoc = tier || (goc.gia && goc.gia[san]) || 0;
    const gia = (o.gia && o.gia[san]) || giaGoc;
    rows.push({
      ma: goc.ma, ten: goc.ten, tuThem,
      von: o.von || goc.von || 0, vonSua: !!o.von && !tuThem,
      gia, giaSua: !!(o.gia && o.gia[san]) && !tuThem, giaTier: !!tier && !(o.gia && o.gia[san]),
      nganh: (o.nganh && o.nganh[san]) || goc.nganhMD || llNganhMacDinh(san, goc.ma),
    });
  };
  for (const g of (llSheet ? llSheet.rows : [])) them(g, false);
  for (const g of llSt.moi) them({ ma: g.id, ten: g.ten, von: g.von, gia: g.gia || {}, nganhMD: 'nu' }, true);
  return rows;
}

// ---------------------------------------------------------------- giao diện
function llVN(n){ return Math.round(n).toLocaleString('vi-VN'); }
function llPct(x, so){ return (x * 100).toLocaleString('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: so === undefined ? 2 : so }) + '%'; }
function llPctO(x){ return String(Math.round(x * 1e6) / 1e4).replace('.', ','); }

function buildLaiLoScreenHTML(){
  return `${llStyle()}
  <div class="ll-top">
    <div>
      <h2 class="ll-h1">Tính lãi lỗ theo sản phẩm</h2>
      <div class="ll-sub">Dự tính tiền về và lãi mỗi sản phẩm · mọi mức phí sửa được ở mục “Biểu phí”</div>
    </div>
    <div class="ll-seg" id="ll-seg" role="tablist" aria-label="Sàn">
      <button role="tab" data-san="tiktok">TikTok</button>
      <button role="tab" data-san="shopee">Shopee</button>
    </div>
  </div>
  <div id="ll-body"><div class="up-status">Đang tải…</div></div>`;
}

function llRender(){
  const body = document.getElementById('ll-body');
  if (!body || !llSt) return;
  document.querySelectorAll('#ll-seg button').forEach(b => b.setAttribute('aria-selected', b.dataset.san === llSt.san ? 'true' : 'false'));
  const ngay = llSt.ngay || llHomNay();
  const cfg = llCauHinh(llSt.san, ngay, llSt.ov[llSt.san]);
  body.innerHTML = llThanhDieuKhien(cfg, ngay) + llBangSP(cfg) + llBieuPhi(cfg, ngay);
}

function llThanhDieuKhien(cfg, ngay){
  const batTat = cfg.dong.filter(d => d.nhom === 'san' && (LL_MAC_DINH[cfg.san].dong.find(x => x.id === d.id) || {}).bat === false);
  let nguon = '';
  if (!llSheet) nguon = 'Đang đọc giá vốn, giá bán từ Google Sheet…';
  else if (llSheet.nguon === 'sheet') nguon = `Giá vốn, giá bán: đọc từ Google Sheet của shop (${llSheet.rows.length} mã).`;
  else nguon = `<b class="ll-warn">Không đọc được Google Sheet (${esc(llSheet.loi)})</b> — đang dùng bản chụp 29/12/2026.`;
  return `<div class="card ll-ctrl">
    <div class="ll-row">
      <label class="ll-f">Mức giá bán
        <select id="ll-mucgia">${Object.entries(LL_MUC_GIA).map(([k, v]) => `<option value="${k}"${k === llSt.mucGia ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>
      </label>
      <label class="ll-f">Tính theo biểu phí ngày
        <input type="date" id="ll-ngay" value="${esc(ngay)}">
      </label>
      ${batTat.map(d => `<label class="ll-sw"><input type="checkbox" data-bat="${esc(d.id)}"${d.bat ? ' checked' : ''}> ${esc(d.ten)} <span>${d.kieu === 'pct' ? llPct(d.v) : llVN(d.v) + 'đ/đơn'}</span></label>`).join('')}
    </div>
    <div class="ll-note">${nguon}${llSt.ngay ? ` · Đang xem biểu phí ngày ${esc(ngay.split('-').reverse().join('/'))} <button class="ll-link" data-act="homnay">về hôm nay</button>` : ''}</div>
  </div>`;
}

function llLaiCell(r){
  const cls = r.lai < 0 ? 'neg' : (r.bien < 0.1 ? 'thin' : 'pos');
  return `<td class="ll-num ll-lai ${cls}"><b>${llVN(r.lai)}</b><small>${llPct(r.bien, 1)}</small></td>`;
}

function llBangSP(cfg){
  const rows = llDanhSach();
  const opt = (sel) => cfg.nganh.map(n => `<option value="${esc(n.id)}"${n.id === sel ? ' selected' : ''}>${esc(n.ten.split(' (')[0])} ${llPct(n.v)}</option>`).join('');
  const tr = rows.map(sp => {
    const thieu = !sp.von || !sp.gia;
    const k = `data-ma="${esc(sp.ma)}"`;
    let cells;
    if (thieu) cells = `<td colspan="4" class="ll-quiet">Chưa đủ giá vốn và giá bán trên ${LL_SAN[cfg.san]} — nhập vào 2 ô bên trái để tính.</td>`;
    else {
      const kq = LL_KB.map(([kb]) => llTinhSP(cfg, sp, kb));
      const hv = llHoaVon(cfg, sp);
      cells = kq.map(llLaiCell).join('') + `<td class="ll-num">${hv ? llVN(hv) : '—'}</td>`;
    }
    const mo = llSt.mo === sp.ma && !thieu;
    return `<tr class="${mo ? 'll-open' : ''}">
      <td><div class="ll-ma"><button class="ll-toggle" ${k} data-act="mo" aria-expanded="${mo}" aria-label="Xem chi tiết ${esc(sp.ten)}" ${thieu ? 'disabled' : ''}>${mo ? '▾' : '▸'}</button>
        ${sp.tuThem
          ? `<div><input class="ll-in ll-ten" ${k} data-f="ten" value="${esc(sp.ten)}" aria-label="Tên sản phẩm mới"><small>Sản phẩm mới</small></div><button class="ll-x" ${k} data-act="xoasp" title="Xoá sản phẩm này" aria-label="Xoá ${esc(sp.ten)}">✕</button>`
          : `<div><b>${esc(sp.ma)}</b><small>${esc(sp.ten)}</small></div>`}</div></td>
      <td><input class="ll-in${sp.vonSua ? ' sua' : ''}" inputmode="numeric" ${k} data-f="von" value="${sp.von ? llVN(sp.von) : ''}" placeholder="giá nhập" aria-label="Giá vốn ${esc(sp.ma)}"></td>
      <td><input class="ll-in${sp.giaSua ? ' sua' : ''}${sp.giaTier ? ' tier' : ''}" inputmode="numeric" ${k} data-f="gia" value="${sp.gia ? llVN(sp.gia) : ''}" placeholder="giá bán" aria-label="Giá bán ${esc(sp.ma)}"></td>
      <td><select class="ll-sel" ${k} data-f="nganh" aria-label="Ngành ${esc(sp.ma)}">${opt(sp.nganh)}</select></td>
      ${cells}
    </tr>${mo ? `<tr class="ll-ctrow"><td colspan="8">${llChiTiet(cfg, sp)}</td></tr>` : ''}`;
  }).join('');
  const coSua = Object.keys(llSt.sp).length > 0;
  return `<div class="card ll-card">
    <div class="ll-ch">
      <div><div class="ll-eyebrow">${LL_SAN[cfg.san]}</div><div class="ll-ct-title">Lãi mỗi sản phẩm</div></div>
      <div class="ll-actions">
        ${coSua ? `<button class="ll-mini" data-act="bosua">${llCho === 'bosua' ? 'Bấm lần nữa để bỏ hết số sửa tay' : 'Bỏ số sửa tay trong bảng'}</button>` : ''}
        <button class="btn-secondary ll-add" data-act="themsp">＋ Thêm sản phẩm mới</button>
      </div>
    </div>
    <div class="ll-scroll"><table class="dtable ll-table">
      <thead><tr><th>Sản phẩm</th><th>Giá vốn</th><th>Giá bán</th><th>Phí theo ngành</th>
        <th class="ll-num">Lãi đơn đẹp</th><th class="ll-num">Lãi bình quân</th><th class="ll-num">Lãi đơn xấu</th><th class="ll-num">Giá hoà vốn</th></tr></thead>
      <tbody>${tr || '<tr><td colspan="8" class="ll-quiet">Đang tải danh sách sản phẩm…</td></tr>'}</tbody>
    </table></div>
    <div class="ll-note">Đơn đẹp: không KOC/liên kết, không mã giảm. Bình quân: nhân theo tỷ lệ đơn thực tế. Đơn xấu: có KOC/liên kết${cfg.ma.max ? `, khách dùng mã ${llPct(cfg.ma.max)} và shop chịu ${llPct(cfg.ma.shopChiu)}` : ''}.
      Số nhỏ dưới tiền lãi là biên lãi trên giá bán. Giá hoà vốn tính theo kịch bản bình quân. Ô viền xanh là số anh sửa tay (xoá trắng ô để về số gốc).</div>
  </div>`;
}

function llChiTiet(cfg, sp){
  const kq = LL_KB.map(([kb]) => llTinhSP(cfg, sp, kb));
  const dong = (ten, f, cls) => `<tr class="${cls || ''}"><td>${ten}</td>${kq.map(r => `<td class="ll-num">${f(r)}</td>`).join('')}</tr>`;
  const tru = n => n ? '−' + llVN(n) : '0';
  const ids = kq[0].ct.map(c => c.id);
  let h = dong('Giá bán', r => llVN(r.P));
  if (kq.some(r => r.V)) h += dong('Mã giảm giá shop chịu', r => tru(r.V));
  h += dong(`Phí theo ngành (${llPct(kq[0].nganh.v)})`, r => tru(r.phiNganh));
  ids.forEach((id, i) => { if (kq[0].ct[i].nhom !== 'shop') h += dong(esc(kq[0].ct[i].ten), r => tru(r.ct[i].tien)); });
  h += dong('Tiền sàn trả về', r => llVN(r.tienVe), 'll-sum');
  h += dong('Giá vốn', r => tru(r.von));
  ids.forEach((id, i) => { if (kq[0].ct[i].nhom === 'shop') h += dong(esc(kq[0].ct[i].ten), r => tru(r.ct[i].tien)); });
  h += dong('Lãi mỗi sản phẩm', r => `<b class="${r.lai < 0 ? 'll-warn' : ''}">${llVN(r.lai)}</b>`, 'll-sum');
  h += dong('Biên lãi trên giá bán', r => llPct(r.bien, 1));
  h += dong('Tổng phí sàn trên giá bán', r => llPct(r.P ? (r.P - r.tienVe) / r.P : 0, 1));
  return `<table class="ll-detail"><thead><tr><th>${esc(sp.tuThem ? sp.ten : sp.ma)} · ${LL_SAN[cfg.san]}</th>${LL_KB.map(k => `<th class="ll-num">${k[1]}</th>`).join('')}</tr></thead><tbody>${h}</tbody></table>`;
}

function llBieuPhi(cfg, ngay){
  const san = cfg.san, md = LL_MAC_DINH[san];
  const lichTxt = (d) => {
    const goc = (md.dong.concat(md.nganh)).find(x => x.id === d.id && x.ten === d.ten);
    if (!goc || !goc.lich) return '';
    return goc.lich.map(([tu, v]) => `${ngay >= tu ? 'Đang áp mức' : 'Tự đổi thành'} ${d.kieu === 'pct' || d.kieu === undefined ? llPct(v) : llVN(v) + 'đ'} từ ${tu.split('-').reverse().join('/')}`).join(' · ');
  };
  const oGiaTri = (d, loai) => {
    const pct = d.kieu === 'pct' || loai === 'nganh';
    return `<span class="ll-val"><input class="ll-in${d.daSua ? ' sua' : ''}" inputmode="decimal" data-${loai}="${esc(d.id)}" data-f="v" value="${pct ? llPctO(d.v) : llVN(d.v)}" aria-label="${esc(d.ten)}"><i>${pct ? '%' : (d.kieu === 'don' ? 'đ/đơn' : 'đ/sp')}</i></span>`;
  };
  const dongHTML = (d) => {
    const lich = lichTxt(d);
    const ghi = [d.ghiChu ? esc(d.ghiChu) : '', lich, d.daSua ? `<b>Anh đã sửa tay</b> — mức gốc ${d.kieu === 'pct' ? llPct(d.macDinh) : llVN(d.macDinh) + 'đ'}` : '', d.tran ? `Trần ${llVN(d.tran)}đ mỗi sản phẩm` : ''].filter(Boolean).join(' · ');
    const thucTe = (d.id === 'qc' && llThucTe && llThucTe[san]) ? `<div class="ll-hint">Thực tế kỳ ${esc(llThucTe.label)}: <b>${llPct(llThucTe[san], 1)}</b> doanh thu ${Math.abs(llThucTe[san] - d.v) > 0.0005 ? `<button class="ll-link" data-act="dungthucte">dùng số này</button>` : ''}</div>` : '';
    return `<div class="ll-line${d.bat ? '' : ' off'}">
      <label class="ll-name"><input type="checkbox" data-bat="${esc(d.id)}"${d.bat ? ' checked' : ''} aria-label="Bật ${esc(d.ten)}"> ${d.tuThem
        ? `<input class="ll-in ll-ten" data-ten="${esc(d.id)}" value="${esc(d.ten)}" aria-label="Tên khoản">` : `<span>${esc(d.ten)}</span>`}</label>
      ${d.tuThem ? `<select class="ll-sel" data-kieu="${esc(d.id)}" aria-label="Cách tính ${esc(d.ten)}">
        <option value="pct"${d.kieu === 'pct' ? ' selected' : ''}>theo % ${d.nhom === 'shop' ? 'giá bán' : 'giá bán sau mã'}</option>
        <option value="don"${d.kieu === 'don' ? ' selected' : ''}>số tiền mỗi đơn</option>
        <option value="sp"${d.kieu === 'sp' ? ' selected' : ''}>số tiền mỗi sản phẩm</option></select>` : ''}
      ${oGiaTri(d, 'dong')}
      ${d.bac ? `<select class="ll-sel" data-bac="${esc(d.id)}" aria-label="Bậc ${esc(d.ten)}"><option value="">— chọn bậc —</option>${d.bac.map(([t, v]) => `<option value="${v}"${Math.abs(v - d.v) < 1e-9 ? ' selected' : ''}>${esc(t)} → ${llPct(v)}</option>`).join('')}</select>` : ''}
      ${d.nhom === 'san' && d.kieu !== 'sp' ? `<span class="ll-val ll-tyle" title="Phần đơn có khoản này — dùng cho kịch bản bình quân"><em>có ở</em><input class="ll-in${d.tyLeSua ? ' sua' : ''}" inputmode="decimal" data-dong="${esc(d.id)}" data-f="tyLe" value="${llPctO(d.tyLe)}" aria-label="Tỷ lệ đơn có ${esc(d.ten)}"><i>% đơn</i></span>` : ''}
      <span class="ll-btns">${d.daSua || d.tyLeSua ? `<button class="ll-mini" data-act="goc" data-id="${esc(d.id)}">↺ về mức gốc</button>` : ''}${d.tuThem ? `<button class="ll-mini" data-act="xoadong" data-id="${esc(d.id)}">✕ xoá</button>` : ''}</span>
      ${ghi ? `<div class="ll-hint">${ghi}</div>` : ''}${thucTe}
    </div>`;
  };
  const nganhHTML = cfg.nganh.map(n => {
    const lich = lichTxt(n);
    return `<div class="ll-line">
      <span class="ll-name">${n.tuThem ? `<input class="ll-in ll-ten" data-tennganh="${esc(n.id)}" value="${esc(n.ten)}" aria-label="Tên ngành">` : `<span>${esc(n.ten)}</span>`}</span>${oGiaTri(n, 'nganh')}
      <span class="ll-btns">${n.daSua ? `<button class="ll-mini" data-act="gocnganh" data-id="${esc(n.id)}">↺ về mức gốc</button>` : ''}${n.tuThem ? `<button class="ll-mini" data-act="xoanganh" data-id="${esc(n.id)}">✕ xoá</button>` : ''}</span>
      ${lich || n.daSua ? `<div class="ll-hint">${[lich, n.daSua ? `<b>Anh đã sửa tay</b> — mức gốc ${llPct(n.macDinh)}` : ''].filter(Boolean).join(' · ')}</div>` : ''}
    </div>`;
  }).join('');
  const m = cfg.ma;
  const oMa = (f, nhan, pct, goiY) => `<div class="ll-line"><span class="ll-name"><span>${nhan}</span></span>
      <span class="ll-val"><input class="ll-in${(llSt.ov[san].ma || {})[f] !== undefined ? ' sua' : ''}" inputmode="decimal" data-ma-f="${f}" value="${pct ? llPctO(m[f]) : llVN(m[f])}" aria-label="${nhan}"><i>${pct ? '%' : 'đ/sp'}</i></span>
      <div class="ll-hint">${goiY}</div></div>`;
  const coSua = JSON.stringify(llSt.ov[san]) !== JSON.stringify(llTrong());
  return `<details class="card ll-card ll-phi" id="ll-phi"${llSt.moPhi ? ' open' : ''}>
    <summary><div><div class="ll-eyebrow">${LL_SAN[san]} · sửa khi sàn đổi chính sách</div><div class="ll-ct-title">Biểu phí và giả định</div></div><span class="ll-chev">mở / đóng</span></summary>
    <div class="ll-grp">Phí theo ngành hàng <small>tính trên giá bán sau khi trừ mã shop chịu · chọn ngành cho từng sản phẩm ở bảng trên</small></div>
    ${nganhHTML}
    <button class="ll-mini ll-plus" data-act="themnganh">＋ Thêm ngành / mức phí khác</button>
    <div class="ll-grp">Các khoản sàn thu <small>bỏ tích để tắt khoản đó</small></div>
    ${cfg.dong.filter(d => d.nhom === 'san').map(dongHTML).join('')}
    <button class="ll-mini ll-plus" data-act="themdong" data-nhom="san">＋ Thêm khoản sàn thu</button>
    <div class="ll-grp">Mã giảm giá shop phải chịu</div>
    ${oMa('bq', 'Bình quân shop chịu trên giá bán', true, 'Dùng cho kịch bản bình quân. Shopee T11/2026: 66,3% đơn có mã, mã bằng 18% giá, shop chịu 35,8% của mã.')}
    ${oMa('max', 'Mã lớn nhất khách có thể dùng', true, 'Dùng cho đơn xấu.')}
    ${oMa('shopChiu', 'Phần shop chịu trong mã của sàn', true, 'Chính sách đồng tài trợ Shopee: shop 40%, sàn 60%.')}
    ${oMa('tran', 'Trần shop chịu', false, 'Để 0 nếu không có trần.')}
    <div class="ll-grp">Chi phí của shop <small>trừ sau khi có tiền sàn trả về</small></div>
    ${cfg.dong.filter(d => d.nhom === 'shop').map(dongHTML).join('')}
    <button class="ll-mini ll-plus" data-act="themdong" data-nhom="shop">＋ Thêm chi phí của shop</button>
    <div class="ll-grp">Giả định khác</div>
    <div class="ll-line"><span class="ll-name"><span>Số sản phẩm bình quân mỗi đơn</span></span>
      <span class="ll-val"><input class="ll-in${llSt.ov[san].spMoiDon ? ' sua' : ''}" inputmode="decimal" data-f="spMoiDon" value="${String(cfg.spMoiDon).replace('.', ',')}" aria-label="Số sản phẩm mỗi đơn"><i>sp/đơn</i></span>
      <div class="ll-hint">Phí tính theo đơn được chia cho số này ở kịch bản bình quân.</div></div>
    <div class="ll-foot">
      ${coSua ? `<button class="btn-secondary" data-act="resetphi">${llCho === 'resetphi' ? 'Bấm lần nữa để xác nhận (khoản anh tự thêm cũng bị xoá)' : `Đưa toàn bộ biểu phí ${LL_SAN[san]} về mức gốc`}</button>` : '<span class="ll-quiet">Đang dùng mức gốc (đo trên đơn thật T11/2026 + biểu phí chính thức của sàn).</span>'}
      <span class="ll-quiet">Số sửa tay lưu trên máy đang mở.</span>
    </div>
  </details>`;
}

// ------------------------------------------------------------------ thao tác
function llOv(){ return llSt.ov[llSt.san]; }
function llDat(obj, id, f, val){
  obj[id] = obj[id] || {};
  if (val === null || val === undefined) delete obj[id][f]; else obj[id][f] = val;
  if (!Object.keys(obj[id]).length) delete obj[id];
}
function llId(){ return 'x' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36); }

function llOnChange(e){
  const t = e.target, ov = llOv(), san = llSt.san;
  if (t.id === 'll-mucgia') llSt.mucGia = t.value;
  else if (t.id === 'll-ngay') llSt.ngay = (t.value && t.value !== llHomNay()) ? t.value : '';
  else if (t.dataset.bat){
    const id = t.dataset.bat, tuThem = ov.them.find(d => d.id === id);
    if (tuThem) tuThem.bat = t.checked;
    else {
      const goc = LL_MAC_DINH[san].dong.find(d => d.id === id);
      llDat(ov.dong, id, 'bat', t.checked === (goc.bat !== false) ? null : t.checked);
    }
  }
  else if (t.dataset.ten){ const d = ov.them.find(x => x.id === t.dataset.ten); if (d && t.value.trim()) d.ten = t.value.trim(); }
  else if (t.dataset.tennganh){ const n = ov.nganhThem.find(x => x.id === t.dataset.tennganh); if (n && t.value.trim()) n.ten = t.value.trim(); }
  else if (t.dataset.kieu){
    const d = ov.them.find(x => x.id === t.dataset.kieu);
    if (d && d.kieu !== t.value){ d.kieu = t.value; d.v = 0; if (d.nhom === 'shop' && d.kieu === 'pct') d.coSo = 'P'; else delete d.coSo; }
  }
  else if (t.dataset.bac){ if (t.value) llDatDong(t.dataset.bac, 'v', parseFloat(t.value)); }
  else if (t.dataset.dong) {
    const d = llCauHinh(san, llSt.ngay, ov).dong.find(x => x.id === t.dataset.dong);
    const val = (t.dataset.f === 'tyLe' || d.kieu === 'pct') ? llPhanTram(t.value) : (t.value.trim() === '' ? null : llSoTien(t.value));
    llDatDong(d.id, t.dataset.f, val);
  }
  else if (t.dataset.nganh){
    const id = t.dataset.nganh, tuThem = ov.nganhThem.find(n => n.id === id), val = llPhanTram(t.value);
    if (tuThem){ if (val !== null) tuThem.v = val; }
    else {
      const goc = LL_MAC_DINH[san].nganh.find(n => n.id === id);
      llDat(ov.nganh, id, 'v', (val !== null && Math.abs(val - llTheoLich(goc, llSt.ngay || llHomNay())) < 1e-9) ? null : val);
    }
  }
  else if (t.dataset.maF){
    const f = t.dataset.maF, val = f === 'tran' ? (t.value.trim() === '' ? null : llSoTien(t.value)) : llPhanTram(t.value);
    if (val === null || val === LL_MAC_DINH[san].ma[f]) delete ov.ma[f]; else ov.ma[f] = val;
  }
  else if (t.dataset.f === 'spMoiDon'){
    const n = parseFloat(t.value.replace(',', '.'));
    ov.spMoiDon = (isFinite(n) && n >= 1 && n !== LL_MAC_DINH[san].spMoiDon) ? n : null;
  }
  else if (t.dataset.ma) llSuaSP(t.dataset.ma, t.dataset.f, t.value);
  else return;
  llCho = null; llSave();
  setTimeout(llRenderGiuFocus, 0); // chờ con trỏ sang ô kế tiếp rồi mới vẽ lại, để gõ liên tục được
}
function llRenderGiuFocus(){
  const a = document.activeElement; let sel = null;
  if (a && a.closest && a.closest('#ll-body')){
    sel = a.id ? '#' + a.id : a.tagName.toLowerCase() + Object.keys(a.dataset).map(k =>
      `[data-${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${String(a.dataset[k]).replace(/["\\]/g, '\\$&')}"]`).join('');
  }
  llRender();
  if (!sel) return;
  const n = document.querySelector('#ll-body ' + sel);
  if (n){ n.focus(); if (n.tagName === 'INPUT' && n.type === 'text') n.select(); }
}
function llDatDong(id, f, val){
  const ov = llOv(), san = llSt.san, tuThem = ov.them.find(d => d.id === id);
  if (f === 'tyLe' && val !== null) val = Math.max(0, Math.min(1, val));
  if (tuThem){ if (val !== null) tuThem[f] = val; return; }
  const goc = LL_MAC_DINH[san].dong.find(d => d.id === id);
  const mucGoc = f === 'v' ? llTheoLich(goc, llSt.ngay || llHomNay()) : (goc.tyLe === undefined ? 1 : goc.tyLe);
  if (val !== null && Math.abs(val - mucGoc) < 1e-9) val = null;   // gõ lại đúng mức gốc = không coi là sửa tay
  llDat(ov.dong, id, f, val);
}
function llSuaSP(ma, f, raw){
  const san = llSt.san, moi = llSt.moi.find(x => x.id === ma);
  if (f === 'nganh'){
    const o = llSt.sp[ma] = llSt.sp[ma] || {};
    o.nganh = o.nganh || {}; o.nganh[san] = raw;
  }
  else if (f === 'ten'){ if (moi && raw.trim()) moi.ten = raw.trim(); }
  else if (moi){
    const n = llSoTien(raw);
    if (f === 'von') moi.von = n; else { moi.gia = moi.gia || {}; moi.gia[san] = n; }
  }
  else {
    const o = llSt.sp[ma] = llSt.sp[ma] || {}, n = llSoTien(raw);
    if (f === 'von'){ if (n) o.von = n; else delete o.von; }
    else { o.gia = o.gia || {}; if (n) o.gia[san] = n; else delete o.gia[san]; if (!Object.keys(o.gia).length) delete o.gia; }
    if (!Object.keys(o).length) delete llSt.sp[ma];
  }
}

function llOnClick(e){
  const seg = e.target.closest('#ll-seg button[data-san]');
  if (seg){ llSt.san = seg.dataset.san; llSt.mo = null; llCho = null; llSave(); llRender(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act, ov = llOv(), san = llSt.san;
  if (act === 'mo') llSt.mo = (llSt.mo === b.dataset.ma) ? null : b.dataset.ma;
  else if (act === 'homnay') llSt.ngay = '';
  else if (act === 'goc'){ llDat(ov.dong, b.dataset.id, 'v', null); llDat(ov.dong, b.dataset.id, 'tyLe', null); }  // giữ nguyên bật/tắt
  else if (act === 'gocnganh') delete ov.nganh[b.dataset.id];
  else if (act === 'xoadong') ov.them = ov.them.filter(d => d.id !== b.dataset.id);
  else if (act === 'xoanganh') ov.nganhThem = ov.nganhThem.filter(n => n.id !== b.dataset.id);
  else if (act === 'dungthucte' && llThucTe && llThucTe[san]) llDatDong('qc', 'v', Math.round(llThucTe[san] * 1000) / 1000);
  else if (act === 'themsp') llSt.moi.push({ id: llId(), ten: 'Sản phẩm mới ' + (llSt.moi.length + 1), von: 0, gia: {} });
  else if (act === 'xoasp'){ llSt.moi = llSt.moi.filter(x => x.id !== b.dataset.ma); delete llSt.sp[b.dataset.ma]; }
  else if (act === 'themnganh') ov.nganhThem.push({ id: llId(), ten: 'Ngành mới', v: LL_MAC_DINH[san].nganh[0].v });
  else if (act === 'themdong'){
    const nhom = b.dataset.nhom;
    ov.them.push(Object.assign({ id: llId(), nhom, ten: 'Khoản mới', kieu: 'pct', v: 0, bat: true, tyLe: 1 }, nhom === 'shop' ? { coSo: 'P' } : {}));
  }
  else if (act === 'bosua' || act === 'resetphi'){
    if (llCho !== act){ llCho = act; llRender(); return; }   // bấm lần 1: chỉ đổi chữ trên nút
    if (act === 'bosua') llSt.sp = {}; else llSt.ov[san] = llTrong();
  }
  else return;
  llCho = null; llSave(); llRender();
}

function wireLaiLo(){
  const scr = document.getElementById('screen-lailo');
  if (!scr) return;
  scr.addEventListener('change', llOnChange);
  scr.addEventListener('click', llOnClick);
  scr.addEventListener('toggle', (e) => {
    if (e.target.id === 'll-phi' && llSt){ llSt.moPhi = e.target.open; llSave(); }
  }, true);
  scr.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList.contains('ll-in')) e.target.blur(); });
}

/* ---------- CSS phạm vi trong tab (dùng token chung của app) ---------- */
function llStyle(){ return `<style id="ll-style">
#screen-lailo .ll-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
#screen-lailo .ll-h1{font-size:18px;font-weight:700;margin:0;color:var(--ink)}
#screen-lailo .ll-sub{font-size:12px;color:var(--ink-soft);margin-top:2px}
#screen-lailo .ll-seg{display:inline-flex;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:3px;gap:2px}
#screen-lailo .ll-seg button{font:inherit;font-size:12.5px;font-weight:600;border:0;background:transparent;color:var(--ink-soft);padding:6px 16px;border-radius:7px;cursor:pointer}
#screen-lailo .ll-seg button[aria-selected="true"]{background:var(--accent);color:#fff}
#screen-lailo .card{margin-bottom:14px}
#screen-lailo .ll-row{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:flex-end}
#screen-lailo .ll-f{display:flex;flex-direction:column;gap:4px;font-size:11px;font-weight:600;color:var(--ink-soft)}
#screen-lailo .ll-f select,#screen-lailo .ll-f input,#screen-lailo .ll-sel{font:inherit;font-size:13px;color:var(--ink);background:var(--surface);border:1px solid var(--line-strong);border-radius:7px;padding:6px 8px;max-width:100%}
#screen-lailo .ll-sw{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;color:var(--ink);border:1px solid var(--line-strong);border-radius:7px;padding:6px 10px;cursor:pointer}
#screen-lailo .ll-sw span{font-weight:500;color:var(--ink-soft);font-size:12px}
#screen-lailo .ll-note{font-size:11.5px;color:var(--ink-soft);line-height:1.5}
#screen-lailo .ll-warn{color:var(--warn)}
#screen-lailo .ll-quiet{color:var(--ink-faint);font-size:12px}
#screen-lailo .ll-link{font:inherit;font-size:inherit;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline}
#screen-lailo .ll-ch{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;flex-wrap:wrap}
#screen-lailo .ll-eyebrow{font-size:10px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-faint)}
#screen-lailo .ll-ct-title{font-size:15px;font-weight:700;color:var(--ink)}
#screen-lailo .ll-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#screen-lailo .ll-add{padding:7px 13px;font-size:12.5px}
#screen-lailo .ll-mini{font:inherit;font-size:11px;padding:3px 9px;border-radius:6px;border:1px solid var(--line-strong);background:transparent;color:var(--ink-soft);cursor:pointer;white-space:nowrap}
#screen-lailo .ll-mini:hover{background:var(--surface-soft);color:var(--ink)}
#screen-lailo .ll-scroll{overflow-x:auto}
#screen-lailo .ll-table{min-width:780px}
#screen-lailo .ll-table th,#screen-lailo .ll-table td{padding-left:7px;padding-right:7px}
#screen-lailo .ll-table td{vertical-align:middle;padding-top:6px;padding-bottom:6px}
#screen-lailo .ll-num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
#screen-lailo .ll-ma{display:flex;align-items:center;gap:5px;min-width:140px}
#screen-lailo .ll-in.ll-ten{width:150px;text-align:left}
#screen-lailo .ll-line .ll-in.ll-ten{width:100%;max-width:260px}
#screen-lailo .ll-ma div{min-width:0;flex:1}
#screen-lailo .ll-ma b{display:block;font-size:12.5px;color:var(--ink)}
#screen-lailo .ll-ma small{display:block;font-size:11px;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}
#screen-lailo .ll-toggle,#screen-lailo .ll-x{font:inherit;border:0;background:transparent;color:var(--ink-soft);cursor:pointer;padding:4px 5px;border-radius:5px;font-size:12px}
#screen-lailo .ll-toggle:disabled{opacity:.25;cursor:default}
#screen-lailo .ll-toggle:hover:not(:disabled),#screen-lailo .ll-x:hover{background:var(--surface-soft);color:var(--ink)}
#screen-lailo .ll-in{font:inherit;font-size:12.5px;width:80px;text-align:right;color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:5px 7px;font-variant-numeric:tabular-nums}
#screen-lailo .ll-in:focus,#screen-lailo .ll-sel:focus{outline:2px solid var(--accent);outline-offset:0;border-color:var(--accent)}
#screen-lailo .ll-in.sua{border-color:var(--accent);background:var(--accent-soft)}
#screen-lailo .ll-in.tier{border-style:dashed}
#screen-lailo .ll-table .ll-sel{font-size:12px;padding:5px 4px;max-width:128px}
#screen-lailo .ll-lai b{display:block;font-size:13px}
#screen-lailo .ll-lai small{display:block;font-size:10.5px;font-weight:500;color:var(--ink-soft)}
#screen-lailo .ll-lai.neg b{color:var(--warn)}
#screen-lailo .ll-lai.thin b{color:var(--proc)}
#screen-lailo .ll-lai.pos b{color:var(--good)}
#screen-lailo .ll-open{background:var(--surface-soft)}
#screen-lailo .ll-ctrow td{background:var(--surface-soft);padding:4px 10px 14px}
#screen-lailo .ll-detail{width:100%;max-width:640px;border-collapse:collapse;font-size:12.5px;background:var(--surface);border:1px solid var(--line);border-radius:8px}
#screen-lailo .ll-detail th{font-size:10.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-faint);font-weight:600;text-align:left;padding:8px 10px;border-bottom:1px solid var(--line-strong)}
#screen-lailo .ll-detail th.ll-num{text-align:right}
#screen-lailo .ll-detail td{padding:5px 10px;border-bottom:1px solid var(--line);color:var(--ink)}
#screen-lailo .ll-detail tr:last-child td{border-bottom:0}
#screen-lailo .ll-detail .ll-sum td{font-weight:700;background:var(--surface-soft)}
#screen-lailo .ll-phi summary{display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;list-style:none}
#screen-lailo .ll-phi summary::-webkit-details-marker{display:none}
#screen-lailo .ll-chev{font-size:11.5px;color:var(--accent);font-weight:600}
#screen-lailo .ll-grp{font-size:12px;font-weight:700;color:var(--ink);margin-top:8px;padding-top:12px;border-top:1px solid var(--line)}
#screen-lailo .ll-grp small{font-weight:500;color:var(--ink-faint);margin-left:6px}
#screen-lailo .ll-line{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:4px 0}
#screen-lailo .ll-line.off .ll-name span,#screen-lailo .ll-line.off .ll-val{opacity:.5}
#screen-lailo .ll-name{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink);flex:1 1 230px;min-width:0}
#screen-lailo .ll-val{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--ink-soft)}
#screen-lailo .ll-val i,#screen-lailo .ll-val em{font-style:normal}
#screen-lailo .ll-tyle .ll-in{width:62px}
#screen-lailo .ll-btns{display:inline-flex;gap:6px}
#screen-lailo .ll-hint{flex-basis:100%;font-size:11px;color:var(--ink-soft);line-height:1.45;margin:-2px 0 2px 24px}
#screen-lailo .ll-plus{align-self:flex-start}
#screen-lailo .ll-foot{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin-top:8px;padding-top:12px;border-top:1px solid var(--line)}
@media (max-width:640px){
  #screen-lailo .ll-in{width:74px}
  #screen-lailo .ll-hint{margin-left:0}
  #screen-lailo .ll-table th:first-child,#screen-lailo .ll-table>tbody>tr:not(.ll-ctrow)>td:first-child{position:sticky;left:0;z-index:1;background:var(--surface)}
  #screen-lailo .ll-table>tbody>tr.ll-open>td:first-child{background:var(--surface-soft)}
  #screen-lailo .ll-ma{min-width:96px;gap:2px}
  #screen-lailo .ll-ma small{max-width:84px}
  #screen-lailo .ll-in.ll-ten{width:84px}
}
</style>`; }
