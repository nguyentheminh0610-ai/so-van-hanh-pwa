// Edge Function "nhap-sapo" (30/12/2026): Ngoc duyet bao tren So Kho -> tao don nhap + nhap kho tren Sapo.
// Web chi goi duoc 4 viec: xem (gia + tong tien truoc khi duyet), day (tao don), capnhat (tong chua thanh toan), go (don da huy tren Sapo).
// Secrets can co: SAPO_KEY, SAPO_SECRET (SAPO_STORE khong bat buoc). SUPABASE_URL va SUPABASE_SERVICE_ROLE_KEY co san.
// Khong ghi khoa, khong ghi gia vao log. File viet JS thuan (khong khai kieu) de thu duoc ngay trong trinh duyet.
const WEB = ["https://nguyentheminh0610-ai.github.io"];
const env = (k) => Deno.env.get(k) || "";
const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

class Loi extends Error { constructor(m, them) { super(m); this.them = them || {}; } }

/* tra {st, j}. st = 0: khong ro ket qua (mat mang, qua gio) */
async function sapo(method, path, body) {
  let store = env("SAPO_STORE") || "sometime-official"; if (store.indexOf(".") < 0) store += ".mysapo.net";
  try {
    const r = await fetch("https://" + store + path, { method, signal: AbortSignal.timeout(20000), body: body ? JSON.stringify(body) : undefined,
      headers: { Authorization: "Basic " + btoa(env("SAPO_KEY") + ":" + env("SAPO_SECRET")), Accept: "application/json", "Content-Type": "application/json", "User-Agent": UA } });
    const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* khong phai JSON */ }
    return { st: r.status, j };
  } catch { return { st: 0, j: null }; }
}
async function doc(path) {
  for (let i = 0; i < 3; i++) {
    const r = await sapo("GET", path); if (r.st === 200 && r.j) return r.j;
    if (r.st === 401 || r.st === 403) throw new Loi("Khoá Sapo không dùng được (lỗi " + r.st + "). Báo chủ shop.");
    if (r.st === 404 || r.st === 422) return null;
    await nghi(700 * (i + 1));
  }
  throw new Loi("Sapo đang không trả lời. Thử lại sau ít phút.");
}
async function rpc(fn, args) {
  const k = env("SUPABASE_SERVICE_ROLE_KEY");
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(env("SUPABASE_URL") + "/rest/v1/rpc/" + fn, { method: "POST", signal: AbortSignal.timeout(15000),
        headers: { apikey: k, Authorization: "Bearer " + k, "Content-Type": "application/json" }, body: JSON.stringify(args) });
      if (r.ok) return await r.json();
      if (r.status < 500) throw new Loi("Sổ Kho báo lỗi " + r.status + " (" + fn + ").");
    } catch (e) { if (e instanceof Loi) throw e; }
    if (i >= 2) throw new Loi("Sổ Kho không trả lời (" + fn + ").");
    await nghi(600 * (i + 1));
  }
}

const goc = (sku, size) => (size && sku.slice(-size.length - 1) === "-" + size ? sku.slice(0, -size.length - 1) : sku);
const thamChieu = (id) => "SOKHO-" + id;
const cong = (l) => l.reduce((a, b) => a + b, 0);

async function moiDon() {
  const ds = new Map();
  for (let p = 1; p <= 20; p++) {
    const j = await doc("/admin/receive_inventories.json?limit=250&page=" + p), l = (j && j.receive_inventories) || [];
    l.forEach((d) => ds.set(d.id, d)); if (l.length < 250) break;
  }
  if (!ds.size) throw new Loi("Sapo trả về danh sách đơn nhập trống. Chưa làm gì, thử lại sau.");
  return [...ds.values()].sort((a, b) => (a.created_on < b.created_on ? 1 : -1));
}
const motDon = async (id) => { const j = await doc("/admin/receive_inventories/" + id + ".json"); return j && j.receive_inventory; };
const daHuy = (d) => !d || d.status === "cancelled" || !!d.cancelled_on;

/* gia = don gan nhat CUNG nha cung cap CUNG mau co gia > 0 (bo don huy, don da tra hang). Khong co thi bat nguoi duyet dien, khong doan */
function timGia(don, nccId) {
  const g = {};
  don.forEach((d) => {
    if (d.supplier_id !== nccId || daHuy(d) || d.return_status) return;
    (d.line_items || []).forEach((i) => {
      if (!i.sku || !(i.price > 0)) return;
      const k = goc(i.sku, String(i.variant_title || "").split("/").pop().trim());
      if (!g[k]) g[k] = { gia: i.price, ma: d.code, ngay: d.created_on.slice(0, 10) };
    });
  });
  return g;
}
function dungBang(bao, don, giaTay) {
  const g = timGia(don, bao.ncc_id), thieu = new Set();
  const dong = bao.dong.map((d) => {
    const k = goc(d.sku, d.size), co = g[k], tay = giaTay && Number(giaTay[k]), gia = co ? co.gia : tay > 0 && tay < 10000000 ? tay : 0;
    if (!gia) thieu.add(k);
    return { sku: d.sku, ten: d.ten, size: d.size, sl: d.sl, goc: k, gia, tu: co ? co.ma : null, tu_ngay: co ? co.ngay : null };
  });
  return { dong, thieu: [...thieu], tong_sl: cong(dong.map((d) => d.sl)), tong_tien: cong(dong.map((d) => d.sl * d.gia)) };
}
async function bienThe(skus) {
  const m = {};
  await Promise.all(skus.map(async (s) => {
    const j = await doc("/admin/variants.json?limit=50&sku=" + encodeURIComponent(s)), l = ((j && j.variants) || []).filter((v) => v.sku === s);
    if (l.length !== 1) throw new Loi(l.length ? "Mã " + s + " bị trùng " + l.length + " chỗ trên Sapo. Chưa tạo đơn." : "Không thấy mã " + s + " trên Sapo. Chưa tạo đơn.");
    m[s] = l[0];
  }));
  return m;
}
/* so don tren Sapo voi bao: dung nha cung cap, dung tung ma, tung so */
function lechDon(d, bao) {
  if (d.supplier_id !== bao.ncc_id) return "khác nhà cung cấp";
  const a = {}; (d.line_items || []).forEach((i) => { a[i.sku] = (a[i.sku] || 0) + Number(i.quantity); });
  bao.dong.forEach((x) => { a[x.sku] = (a[x.sku] || 0) - x.sl; });
  const s = Object.keys(a).filter((k) => a[k]); return s.length ? "lệch số ở " + s.join(", ") : "";
}

async function ghiTong(don) {
  const m = {};
  don.forEach((d) => {
    if (!d.supplier_id) return;
    const x = m[d.supplier_id] || (m[d.supplier_id] = { id: d.supplier_id, ten: (d.supplier && d.supplier.name) || "NCC " + d.supplier_id, so_don: 0, sl: 0 });
    if (d.status !== "active" || d.return_status === "totally") return;   // don nhap nham da tra het hang thi khong con no
    x.so_don++; x.sl += cong((d.line_items || []).map((i) => Number(i.quantity) || 0));
  });
  const r = await rpc("nh_tong_ghi", { p_ds: Object.values(m) }); if (r.loi) throw new Loi(r.loi);
}

async function day(yc, ten) {
  const id = Number(yc.id), n = await rpc("nh_day_nhan", { p_id: id, p_ten: ten, p_sua_luc: yc.sua_luc });
  if (n.loi) throw new Loi(n.loi, { xong: n.xong, sua: n.sua });
  const bao = n.bao, ghi = (viec, d, loi) => rpc("nh_day_ghi", { p_id: id, p_ten: ten, p_viec: viec, p_sapo_id: d ? d.id : null, p_sapo_ma: d ? d.code : bao.sapo_ma, p_loi: loi || null });
  let don = null, chac = true, moi = [];                    // chac = false: co the Sapo da tao don ma minh chua biet
  try {
    if (bao.sapo_buoc === "khong_ro" || bao.sapo_buoc === "dang_day") chac = false;
    moi = await moiDon();
    if (bao.sapo_id) { don = await motDon(bao.sapo_id); if (daHuy(don)) { await ghi("bo"); don = null; } chac = true; }
    const tim = (l) => l.find((d) => d.reference === thamChieu(id) && !daHuy(d)) || null;
    if (!don) { don = tim(moi); if (don) await ghi("tao", don); }
    chac = true;                                            // da doc duoc danh sach that tu Sapo, qua 90 giay ke tu lan truoc
    if (!don) {
      const b = dungBang(bao, moi, yc.gia);
      if (b.thieu.length) throw new Loi("Chưa có giá nhập của " + b.thieu.join(", ") + ".", { thieu: b.thieu });
      if (b.tong_sl !== bao.sl_kiem) throw new Loi("Tổng từng mã không khớp số đã kiểm. Báo chủ shop.");
      if (b.tong_tien !== Number(yc.tong_tien)) throw new Loi("Giá nhập trên Sapo vừa đổi. Xem lại rồi duyệt.", { sua: true });
      const v = await bienThe(bao.dong.map((d) => d.sku)), ng = bao.ngay_ve.split("-");
      const mau = moi.find((d) => d.supplier_id === bao.ncc_id && d.location_id) || moi[0];
      const r = await sapo("POST", "/admin/receive_inventories.json", { receive_inventory: { supplier_id: bao.ncc_id, location_id: mau.location_id, reference: thamChieu(id),
        note: "Bao " + bao.so_bao + " – hàng về " + ng[2] + "/" + ng[1] + "/" + ng[0] + " – kiểm: " + bao.nguoi_kiem + ", duyệt: " + ten,
        line_items: b.dong.map((d) => ({ variant_id: v[d.sku].id, inventory_item_id: v[d.sku].inventory_item_id, quantity: d.sl, price: d.gia })) } });
      if (r.st >= 200 && r.st < 300 && r.j && (r.j.receive_inventory || r.j).id) don = r.j.receive_inventory || r.j;
      else if (r.st >= 400 && r.st < 500) throw new Loi("Sapo từ chối tạo đơn (lỗi " + r.st + "). Chưa có gì được nhập.");
      else {                                                // khong ro: danh sach Sapo hien cham vai giay nen tim lai vai lan
        chac = false;
        for (let i = 0; i < 4 && !don; i++) { await nghi(2500); don = tim(await moiDon()); }
        if (!don) throw new Loi("Mất kết nối lúc tạo đơn, chưa rõ Sapo đã nhận chưa. Chờ 2 phút rồi bấm Duyệt lại, máy sẽ tự tìm đơn cũ trước.");
      }
      chac = false; await ghi("tao", don); chac = true;      // ghi ma don vao So Kho NGAY, truoc khi lam gi tiep
      don = (await motDon(don.id)) || don;
    }
    const sai = lechDon(don, bao); if (sai) throw new Loi("Đơn " + don.code + " trên Sapo " + sai + ". Chưa cộng tồn, báo chủ shop.");
    if (don.receipt_status !== "received") {
      await sapo("PUT", "/admin/receive_inventories/" + don.id + "/receive.json", {});
      for (let i = 0; i < 4; i++) { const d = await motDon(don.id); if (d) don = d; if (don.receipt_status === "received") break; await nghi(1500); }
      if (don.receipt_status !== "received") throw new Loi("Đã tạo đơn " + don.code + " nhưng Sapo chưa cộng tồn. Bấm Duyệt lại để làm tiếp, không bị nhập trùng.");
    }
    await ghi("xong", don);
  } catch (e) {
    const m = e instanceof Loi ? e.message : "Lỗi máy chủ. Báo chủ shop.";
    try { await ghi(chac ? "loi" : "khong_ro", don, m); } catch { /* bao van o buoc dang_day, sau 90 giay bam lai duoc */ }
    throw e instanceof Loi ? e : new Loi(m);
  }
  let tong = true;
  try { await ghiTong([don].concat(moi.filter((d) => d.id !== don.id))); } catch { tong = false; }
  return { ok: true, ma: don.code, sl: bao.sl_kiem, tong };
}

async function lam(yc) {
  if (yc.viec === "capnhat") {                              // khong can PIN; vua cap nhat trong 10 giay thi thoi, khoi goi Sapo lien tuc
    const cu = await rpc("nh_doc", {}), luc = cu.ncc.length ? Math.min(...cu.ncc.map((n) => Date.parse(n.cap_nhat_luc) || 0)) : 0;   // lay so CU NHAT: 1 nha cung cap con cu la phai doc lai
    if (Date.now() - luc < 10000) return { ok: true };
    await ghiTong(await moiDon()); return { ok: true };
  }
  const p = await rpc("nh_pin_kiem", { p_ten: yc.ten, p_pin: String(yc.pin || "") }); if (p.loi) return p;
  if (yc.viec === "pin") return { ok: true };
  if (yc.viec === "day") return await day(yc, p.ten);
  const bao = await rpc("nh_day_xem", { p_id: Number(yc.id) }); if (!bao) throw new Loi("Không thấy bao này.");
  if (yc.viec === "xem") {
    if (bao.trang_thai === "da_sapo") throw new Loi("Bao này đã nhập Sapo rồi" + (bao.sapo_ma ? " (" + bao.sapo_ma + ")" : "") + ".", { xong: true });
    if (!bao.ncc_id) throw new Loi("Bao này chưa chọn nhà cung cấp.");
    return { ok: true, sua_luc: bao.sua_luc, ...dungBang(bao, await moiDon(), yc.gia) };
  }
  if (yc.viec === "go") {
    if (!bao.sapo_id) throw new Loi("Bao này không có đơn Sapo.");
    if (!daHuy(await motDon(bao.sapo_id))) throw new Loi("Đơn " + bao.sapo_ma + " vẫn còn trên Sapo. Huỷ đơn đó trên Sapo trước.");
    await rpc("nh_day_ghi", { p_id: bao.id, p_ten: p.ten, p_viec: "bo" }); return { ok: true };
  }
  throw new Loi("Việc không đúng.");
}

Deno.serve(async (req) => {
  const o = req.headers.get("Origin") || "", cho = WEB.includes(o) || /^http:\/\/localhost(:\d+)?$/.test(o) ? o : WEB[0];
  const h = { "Access-Control-Allow-Origin": cho, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin", "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  let r;
  try { r = await lam(await req.json()); }
  catch (e) { if (!(e instanceof Loi)) console.error(e && e.name); r = e instanceof Loi ? { loi: e.message, ...e.them } : { loi: "Lỗi máy chủ. Báo chủ shop." }; }
  return new Response(JSON.stringify(r), { status: 200, headers: h });
});
