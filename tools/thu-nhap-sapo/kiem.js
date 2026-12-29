window.kiemTra = async function(){
  var db = await window.sanSang, KQ = [], so = 0, H = { apikey:"anon" };
  async function r(fn, a, may){ var x = await fetch("https://gia.supabase.co/rest/v1/rpc/" + fn, { method:"POST", headers:{ apikey:may ? "KHOA_MAY" : "anon" }, body:JSON.stringify(a || {}) }); return { st:x.status, j:await x.json() }; }
  async function f(a){ return (await fetch("https://gia.supabase.co/functions/v1/nhap-sapo", { method:"POST", body:JSON.stringify(Object.assign({ ten:"Ngọc", pin:"246810" }, a)) })).json(); }
  async function bao(id){ return (await db.query("select * from warehouse_inbound_bags where id=$1", [id])).rows[0]; }
  function ok(ten, dk, ct){ KQ.push((dk ? "OK   " : "SAI  ") + ten + (dk ? "" : " >> " + JSON.stringify(ct))); }
  function cua(id){ return Sapo.ds.filter(function(d){ return d.reference === "SOKHO-" + id && d.status !== "cancelled"; }); }
  async function moi(dong, ncc){ so++; await r("nh_nhap", { p_staff:"Minh", p_ngay:null, p_bao:[{ so:so, sl:100 }], p_ncc_id:ncc || 13273 });
    var id = (await db.query("select max(id) m from warehouse_inbound_bags")).rows[0].m;
    await r("nh_luu", { p_id:id, p_staff:"Huy", p_ngay:null, p_so_bao:null, p_sl_bao:100, p_dong:dong || [{ sku:"CL01-M", ten:"Shin", size:"M", sl:60 }, { sku:"CL12-XXL", ten:"Caro Xanh", size:"XXL", sl:40 }], p_khoa:null }); return id; }
  async function xem(id, g){ return f({ viec:"xem", id:id, gia:g }); }
  async function day(id, x, g){ return f({ viec:"day", id:id, sua_luc:x.sua_luc, tong_tien:x.tong_tien, gia:g }); }
  async function quaGio(id){ await db.exec("update warehouse_inbound_bags set day_luc = now() - interval '2 minutes' where id=" + id); }
  function dat(){ Sapo.datLai(); window.hong = {}; }
  var id, x, k, k2, b;

  dat(); id = await moi(); x = await xem(id); ok("xem: giá theo đơn gần nhất, bỏ giá 0", x.tong_tien === 60 * 56360 + 40 * 59600 && x.dong[1].tu === "REI00175", x);
  k = await day(id, x); b = await bao(id); ok("duyệt thường: 1 đơn, đã nhập kho, tồn +100", k.ok && cua(id).length === 1 && cua(id)[0].receipt_status === "received" && Sapo.ton["CL01-M"] === 60 && Sapo.ton["CL12-XXL"] === 40 && b.trang_thai === "da_sapo" && b.sapo_ma === k.ma && b.sapo_nguoi === "Ngọc", [k, b]);
  var t = (await r("nh_doc")).j; ok("tổng chưa thanh toán = 212 + 100, bỏ đơn đã trả hàng", t.ncc.find(function(n){ return n.ncc_id === 13273; }).sl === 312 && t.ncc.find(function(n){ return n.ncc_id === 13274; }).sl === 0, t.ncc);
  k = await day(id, x); ok("bấm lại bao đã xong: từ chối", k.loi && k.xong && cua(id).length === 1, k);
  k = await r("nh_viec", { p_id:id, p_ten:"Huy", p_viec:"bo_sapo" }); ok("bao có đơn Sapo: không bỏ đánh dấu được", k.st === 400 && /đã có đơn/.test(k.j.message), k);
  k = await f({ viec:"go", id:id }); ok("gỡ khi đơn còn trên Sapo: từ chối", !!k.loi, k);
  cua(id)[0].status = "cancelled"; k = await f({ viec:"go", id:id }); k2 = await r("nh_viec", { p_id:id, p_ten:"Ngọc", p_viec:"bo_sapo" }); x = await xem(id); var k3 = await day(id, x); ok("đơn đã huỷ trên Sapo: gỡ rồi duyệt lại ra đơn mới", k.ok && k2.j.ok && k3.ok && cua(id).length === 1, [k, k2, k3]);

  dat(); id = await moi(); x = await xem(id); k = await Promise.all([day(id, x), day(id, x), day(id, x)]); ok("bấm 3 lần cùng lúc: chỉ 1 đơn", cua(id).length === 1 && k.filter(function(q){ return q.ok; }).length === 1, k);
  dat(); id = await moi(); x = await xem(id); Sapo.loi.POST = ["mat_sau"]; Sapo.tre = 3000; k = await day(id, x); ok("mất mạng lúc tạo, Sapo đã nhận: tự tìm ra, 1 đơn", k.ok && cua(id).length === 1 && Sapo.ton["CL01-M"] === 60, k);
  dat(); id = await moi(); x = await xem(id); Sapo.loi.POST = ["mat_sau"]; Sapo.tre = 14000; k = await day(id, x); b = await bao(id); ok("chưa rõ kết quả: báo rõ, bao ở khong_ro", k.loi && b.sapo_buoc === "khong_ro", [k, b]);
  k = await r("nh_viec", { p_id:id, p_ten:"Huy", p_viec:"xoa" }); ok("bao chưa rõ: không xoá được", k.st === 400, k);
  k = await day(id, x); ok("chưa rõ mà bấm lại ngay: bắt chờ", !!k.loi && cua(id).length === 1, k);
  await quaGio(id); await new Promise(function(q){ setTimeout(q, 4500); }); k = await day(id, x); ok("chưa rõ, bấm lại sau 2 phút: dùng đơn cũ, 1 đơn", k.ok && cua(id).length === 1 && Sapo.ton["CL01-M"] === 60, k);
  dat(); id = await moi(); x = await xem(id); Sapo.loi.POST = ["mat_truoc"]; k = await day(id, x); await quaGio(id); k2 = await day(id, x); ok("mất mạng, Sapo chưa nhận: lần sau tạo đúng 1 đơn", k.loi && k2.ok && cua(id).length === 1, [k, k2]);
  dat(); id = await moi(); x = await xem(id); Sapo.loi.PUT = [500]; k = await day(id, x); b = await bao(id); ok("tạo được nhưng nhập kho lỗi: báo đúng, giữ mã đơn", k.loi && b.sapo_ma && b.trang_thai === "da_kiem" && !Sapo.ton["CL01-M"], [k, b]);
  k = await r("nh_luu", { p_id:id, p_staff:"Huy", p_ngay:null, p_so_bao:null, p_sl_bao:100, p_dong:[{ sku:"CL01-M", ten:"Shin", size:"M", sl:1 }], p_khoa:null }); ok("đơn dở dang: kho không sửa số được", k.st === 400, k);
  k = await day(id, x); ok("bấm Duyệt lại: làm tiếp đơn cũ, 1 đơn, tồn cộng 1 lần", k.ok && cua(id).length === 1 && Sapo.ton["CL01-M"] === 60, k);
  dat(); id = await moi(); x = await xem(id); Sapo.loi.PUT = ["mat_sau"]; k = await day(id, x); ok("mất mạng lúc nhập kho nhưng Sapo đã cộng: nhận ra là xong", k.ok && Sapo.ton["CL01-M"] === 60, k);
  dat(); id = await moi(); x = await xem(id); Sapo.loi.POST = [422]; k = await day(id, x); b = await bao(id); k2 = await r("nh_luu", { p_id:id, p_staff:"Huy", p_ngay:null, p_so_bao:null, p_sl_bao:100, p_dong:[{ sku:"CL01-M", ten:"Shin", size:"M", sl:100 }], p_khoa:null }); ok("Sapo từ chối: không có đơn, kho sửa lại được", k.loi && b.sapo_buoc === "loi" && !cua(id).length && k2.j.ok, [k, b, k2]);
  k = await day(id, x); ok("kho sửa số sau khi quản lý xem: bắt xem lại", k.sua && !cua(id).length, k);
  dat(); id = await moi(); x = await xem(id); window.hong = { "nh_day_ghi:tao":3 }; k = await day(id, x); await quaGio(id); k2 = await day(id, x); ok("Sổ Kho hỏng ngay sau khi Sapo tạo đơn: lần sau tìm ra đơn cũ", k.loi && k2.ok && cua(id).length === 1, [k, k2]);
  dat(); id = await moi(); x = await xem(id); Sapo.loi.GET = [500, 500, 500]; k = await day(id, x); b = await bao(id); ok("Sapo sập: không tạo gì, báo lỗi", k.loi && !cua(id).length && b.sapo_buoc === "loi", [k, b]);
  dat(); id = await moi(); x = await xem(id); Sapo.ds.push(Object.assign({}, Sapo.ds[0], { id:5000, code:"REI00999", created_on:"2026-12-30T01:00:00Z", line_items:[{ sku:"CL01-L", quantity:1, price:60000, variant_title:"a / L" }] })); k = await day(id, x); ok("giá đổi sau khi xem: bắt xem lại", k.sua && !cua(id).length, k);
  dat(); id = await moi([{ sku:"MOI1-M", ten:"Mẫu mới", size:"M", sl:10 }]); x = await xem(id); k = await day(id, x); k2 = await day(id, { sua_luc:(await xem(id)).sua_luc, tong_tien:500000 }, { MOI1:50000 }); ok("mẫu chưa có giá: chặn, điền giá thì được", x.thieu[0] === "MOI1" && k.thieu && k2.ok && cua(id)[0].line_items[0].price === 50000, [x, k, k2]);
  dat(); id = await moi(); x = await xem(id); Sapo.trung = "CL01-M"; k = await day(id, x); Sapo.trung = null; Sapo.thieu = "CL01-M"; k2 = await day(id, x); Sapo.thieu = null; ok("mã trùng hoặc thiếu trên Sapo: không tạo đơn", /trùng/.test(k.loi) && /Không thấy/.test(k2.loi) && !cua(id).length, [k, k2]);
  k = await r("nh_day_nhan", { p_id:id, p_ten:"x", p_sua_luc:null }); k2 = await r("nh_day_ghi", { p_id:id, p_ten:"x", p_viec:"xong" }); k3 = await r("nh_pin_kiem", { p_ten:"Ngọc", p_pin:"1" }); ok("người lạ không gọi thẳng được hàm máy chủ", k.st === 403 && k2.st === 403 && k3.st === 403, [k, k2, k3]);
  k = await f({ viec:"xem", id:id, ten:"Huy" }); ok("tên không có quyền: từ chối, không lộ giá", /không có quyền/.test(k.loi) && !k.dong, k);
  k = await f({ viec:"day", id:id, pin:"000000", sua_luc:x.sua_luc, tong_tien:x.tong_tien }); ok("sai PIN: từ chối, không có đơn", /Sai mã PIN, còn 4/.test(k.loi) && !cua(id).length, k);
  for(var i = 0; i < 4; i++) k = await f({ viec:"xem", id:id, pin:"000000" }); k2 = await xem(id); ok("sai 5 lần: khoá 15 phút, PIN đúng cũng chặn", /khoá/.test(k.loi) && /thử lại sau/.test(k2.loi), [k, k2]); await db.exec("update warehouse_inbound_duyet set sai=0, khoa_den=null");
  k = await r("nh_sapo_ghi", { p_khoa:"abc", p_ds:[{ id:13273, ten:"Cô Hà Tam Hiệp", so_don:5, sl:999 }] }); await db.exec("update warehouse_inbound_sapo set cap_nhat_luc = now() - interval '1 hour'"); k2 = await f({ viec:"capnhat", ten:"", pin:"" }); t = (await r("nh_doc")).j; ok("nút Cập nhật: thay số cũ bằng số Sapo", k.j.ok && k2.ok && t.ncc.find(function(n){ return n.ncc_id === 13273; }).sl === 212, [k, k2, t.ncc]);
  await db.exec("update warehouse_inbound_sapo set cap_nhat_luc = now() - interval '1 hour'"); Sapo.loi.GET = [500, 500, 500]; k = await f({ viec:"capnhat" }); t = (await r("nh_doc")).j; ok("Cập nhật mà Sapo sập: báo lỗi, giữ số cũ", k.loi && t.ncc.find(function(n){ return n.ncc_id === 13273; }).sl === 212, k); Sapo.loi = {};
  dat(); await db.exec("update warehouse_inbound_sapo set cap_nhat_luc = now()"); await db.exec("update warehouse_inbound_sapo set sl=2880, cap_nhat_luc = now() - interval '20 minutes' where ncc_id=13273"); k = await f({ viec:"capnhat", ten:"", pin:"" }); t = (await r("nh_doc")).j; ok("Cập nhật khi chỉ 1 nhà cung cấp bị cũ: vẫn đọc lại", k.ok && t.ncc.find(function(n){ return n.ncc_id === 13273; }).sl === 212, [k, t.ncc]);
  var g0 = Sapo.goi.length; k = await f({ viec:"capnhat", ten:"", pin:"" }); ok("bấm Cập nhật liên tục: không gọi Sapo dồn dập", k.ok && Sapo.goi.length === g0, Sapo.goi.length - g0);
  dat(); id = await moi(); x = await xem(id); await db.exec("update warehouse_inbound_cfg set v='0' where k='tu_dong'"); k = await day(id, x); b = await bao(id); ok("đang tắt: máy chủ chặn, bao không đổi", /đang tắt/.test(k.loi) && !cua(id).length && b.sapo_buoc === null, [k, b]);
  await db.exec("update warehouse_inbound_cfg set v='1' where k='tu_dong'"); k = await day(id, x); ok("bật lại: duyệt được ngay", k.ok && cua(id).length === 1, k);
  window.KQ = KQ; return KQ;
};
