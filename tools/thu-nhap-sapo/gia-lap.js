/* BAN THU: khong mot cau nao ra Supabase / Sapo that. Postgres that chay trong trinh duyet (PGlite), Sapo gia co the bat loi. */
(function(){
  var that = window.fetch.bind(window), REST = "/rest/v1/";
  var S = window.Sapo = { ds:[], ton:{}, id:900, loi:{}, tre:0, goi:[] };
  function J(o, st){ return new Response(JSON.stringify(o), { status:st || 200, headers:{ "Content-Type":"application/json" } }); }
  function dong(sku, sl, gia){ var z = sku.split("-").pop(); return { sku:sku, quantity:sl, price:gia, variant_title:"Mau / " + z }; }
  function don(code, ncc, ten, ngay, dl, o){ return Object.assign({ id:S.id++, code:code, supplier_id:ncc, supplier:{ name:ten }, location_id:815170, status:"active", receipt_status:"received", return_status:null, reference:null, created_on:ngay, line_items:dl }, o || {}); }
  S.datLai = function(){
    S.loi = {}; S.tre = 0; S.goi = []; S.ton = {};
    S.ds = [ don("REI00178", 13273, "Cô Hà Tam Hiệp", "2026-12-29T04:57:47Z", [dong("CL01-XL",65,56360),dong("CL01-L",135,56360)]),
      don("REI00175", 13273, "Cô Hà Tam Hiệp", "2026-12-28T04:57:47Z", [dong("CL08-M",9,54560),dong("CL12-M",1,59600),dong("CL12-XXL",2,0)]),
      don("REI00154", 13274, "Cô Giang", "2026-12-19T04:57:47Z", [dong("DADO-L",378,94540)], { return_status:"totally" }),
      don("REI00100", 13273, "Cô Hà Tam Hiệp", "2026-10-01T04:57:47Z", [dong("CL01-M",50,49500)], { status:"completed" }) ];
  };
  S.datLai();
  function sapo(path, m, body){
    S.goi.push(m + " " + path.split("?")[0]);
    var L = S.loi[m] , k;
    if(L && L.length && (k = L.shift())){
      if(k === "mat_truoc") throw new TypeError("network");
      if(typeof k === "number") return J({ error:"x" }, k);
      if(k === "mat_sau"){ chay(); throw new TypeError("network"); }
    }
    return chay();
    function chay(){
      var u = new URL("https://x" + path), p = u.pathname, d, i;
      if(p === "/admin/receive_inventories.json" && m === "GET") return J({ receive_inventories: u.searchParams.get("page") > 1 ? [] : S.ds.filter(function(x){ return !x._hien || Date.now() >= x._hien; }).slice().reverse() });
      if(p === "/admin/receive_inventories.json" && m === "POST"){ var r = body.receive_inventory;
        d = don("REI00" + (S.ds.length + 180), r.supplier_id, r.supplier_id === 13273 ? "Cô Hà Tam Hiệp" : "NCC", new Date().toISOString(), r.line_items.map(function(i){ return dong(i.variant_id.slice(2), i.quantity, i.price); }), { receipt_status:"pending", reference:r.reference, note:r.note });
        d._hien = Date.now() + S.tre; S.ds.push(d); return J({ receive_inventory:d }, 201); }
      if((i = p.match(/^\/admin\/receive_inventories\/(\d+)(\/receive)?\.json$/))){ d = S.ds.filter(function(x){ return x.id === +i[1]; })[0]; if(!d) return J({}, 422);
        if(i[2]){ if(m !== "PUT") return J({}, 403); if(d.receipt_status !== "received"){ d.receipt_status = "received"; d.line_items.forEach(function(q){ S.ton[q.sku] = (S.ton[q.sku] || 0) + q.quantity; }); } }
        return J({ receive_inventory:d }); }
      if(p === "/admin/variants.json"){ var s = u.searchParams.get("sku"); return J({ variants: S.trung === s ? [{sku:s,id:"v-"+s},{sku:s,id:"w-"+s}] : S.thieu === s ? [] : [{ sku:s, id:"v-" + s, inventory_item_id:"i-" + s }] }); }
      return J({}, 404);
    }
  }
  var ham; window.Deno = { env:{ get:function(k){ return { SAPO_STORE:"shop-gia", SAPO_KEY:"k", SAPO_SECRET:"s", SUPABASE_URL:"https://gia.supabase.co", SUPABASE_SERVICE_ROLE_KEY:"KHOA_MAY" }[k]; } }, serve:function(f){ ham = f; } };
  var san = window.sanSang = (async function(){
    var m = await import("https://cdn.jsdelivr.net/npm/@electric-sql/pglite@0.3.14/dist/index.js");
    var db = window.db = new m.PGlite();
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema extensions; grant usage on schema public, extensions to anon, authenticated, service_role; create function extensions.gen_salt(text,int) returns text language sql as $$ select 'x' $$; create function extensions.crypt(a text, b text) returns text language sql as $$ select 'bf' || md5(a) $$;");
    var a = await (await that("/08-nhap-hang.sql")).text(), b = (await (await that("/13-duyet-sapo.sql")).text()).replace(/create extension[^;]*;/, "");
    await db.exec(a); await db.exec(b); await db.exec(b);          /* chay 13 hai lan: phai khong loi */
    await db.exec("insert into warehouse_inbound_duyet(ten,pin_hash) values ('Ngọc', extensions.crypt('246810', extensions.gen_salt('bf',4)))");
    await db.exec("insert into warehouse_inbound_cfg values ('tu_dong','1'), ('sapo_khoa', encode(sha256('abc'::bytea),'hex'))");
    await db.exec("insert into warehouse_inbound_sapo(ncc_id,ten,so_don,sl,cap_nhat_luc) values (13273,'Cô Hà Tam Hiệp',2,212,now()-interval '1 hour'),(13274,'Cô Giang',1,378,now()-interval '1 hour')");
    var src = await (await that("/nhap-sapo.ts")).text(); await import(URL.createObjectURL(new Blob([src], { type:"text/javascript" })));
    return db;
  })();
  window.hong = {};   /* hong["nh_day_ghi:tao"] = so lan bi loi */
  var hang = Promise.resolve();
  function rpc(fn, a, role){
    var k = fn + (a.p_viec ? ":" + a.p_viec : ""); if(window.hong[k] > 0){ window.hong[k]--; return Promise.resolve(J({ message:"x" }, 500)); }
    var p = hang.then(function(){ return window.db.transaction(async function(tx){
      await tx.exec("set local role " + role); var ks = Object.keys(a);
      return (await tx.query("select public." + fn + "(" + ks.map(function(x, i){ return x + " => $" + (i + 1); }).join(",") + ") as r", ks.map(function(x){ return a[x]; }))).rows[0].r; }); });
    hang = p.catch(function(){});
    return p.then(function(r){ return J(r); }, function(e){ return J({ code:e.code, message:e.message }, e.code === "42501" ? 403 : 400); });
  }
  window.fetch = async function(u, o){
    u = String(u && u.url || u); o = o || {}; var i;
    if(/^https:\/\/shop-gia/.test(u)) return sapo(u.replace(/^https:\/\/[^/]+/, ""), o.method || "GET", o.body && JSON.parse(o.body));
    if(u.indexOf("/functions/v1/nhap-sapo") >= 0){ await san; if(window.matMang){ ham(new Request("http://x/", { method:"POST", body:o.body })); window.matMang--; throw new TypeError("Failed to fetch"); } return ham(new Request("http://x/", { method:"POST", body:o.body })); }
    if((i = u.match(/\/rest\/v1\/rpc\/(nh_\w+)/))){ await san; return rpc(i[1], JSON.parse(o.body || "{}"), (o.headers || {}).apikey === "KHOA_MAY" ? "service_role" : "anon"); }
    if(u.indexOf("supabase.co") >= 0) return J([]);
    if(/sku-catalog\.json/.test(u)) return that("/sku-catalog.json");
    if(/^https?:/.test(u) && u.indexOf(location.origin) !== 0 && u.indexOf("cdn.jsdelivr.net") < 0) return J({}, 404);
    return that(u, o);
  };
})();
