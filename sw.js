/* Service worker đơn giản: cache các file tĩnh của app để mở nhanh/offline-first
   phần giao diện (dữ liệu tính toán/lưu lịch sử vẫn cần mạng để gọi Supabase). */
const CACHE_NAME = 'vanhanh-shop-v103'; // v103: tab Live chi xem % bom + tra, tu doc file don hang TUAN tu Storage cho thang chua chot (30/12/2026); v102: tab Live theo TUAN - ROAS thay ROI, % huy/bom/tra don LIVE, QC chia theo ngay tu file ky bat ky, nguong ROI ads toi thieu, so GMV don hang vs dashboard LIVE (chu shop chot 30/12/2026); v101: tab Live - so tong ghi ro ky, ROI da gom QC chi tinh tren cac thang co QC de cung ky (30/12/2026); v100: tab Quang cao Theo tuan co % ads/Loi nhuan + % ads/DT uoc tinh (30/12/2026); v99: tab Quang cao doi ten % ads/Loi nhuan + them % ads/DT (30/12/2026); v98: tab Live bo cuc moi - san lam goc (gio tu file Danh sach LIVE, GMV tu don LIVE), so tong toan thoi gian + chi tiet thang co dong xac minh + 6 bieu do theo thang (chu shop chot 30/12/2026); v97: nut Cap nhat lai lich su giu nguyen thang da Chot lai (tinh kem file tra/hoan thang sau) + doc lai chi phi nhap tay ngay truoc khi ghi (29/12/2026); v95: tab Live cong them QC GMV Max LIVE (gom VAT) - 2 ROI chua gom / da gom QC, keo file Live campaign data hoac go tay (29/12/2026); v94: quang cao Shopee cong VAT 8% (chu shop chot 29/12/2026); v93: them tab Quang cao (ads.js) (29/12/2026); v92: tab 'Live' - ROI thue nhan vien live + doi chieu tung ngay voi don LIVE tren san (29/12/2026); v91: quang cao TikTok cong VAT 10%, gia von CL01 59.600d, o 'Loi bao qua chat' bo doi size thong thuong (chu shop chot 29/12/2026); v90: tab 'Xu huong' - luoi bieu do 11 chi so theo tung thang, 3 duong Shopee/TikTok/ca 2 san, mac dinh 3 thang (29/12/2026); v88: bang % tra hang theo san pham / SKU / tung san o zone Don huy hoan tra - tick de gop theo y (29/12/2026); v87: phi san Shopee khop bang tong ket cua Shopee (tru PiShip hoan lai, them ship chieu di don hoan), Tlove thang cu dung cot quyet toan, tab KOC tai du >1.000 dong, Thong ke dem du phieu gui bu ca thang, Hau mai 'Da an' dem dung (29/12/2026); v86: phi san TikTok khong con cong them ship tra hang (da nam san trong Tong phi) - het dem 2 lan (29/12/2026); v85: khu Hieu qua san chuan lai - Slove/Tlove = san chi ra / phi san tren don quyet toan, Voucher extra hien 'khong dang ky' khi khong co phi goi, 2 the goi ship theo gia + dieu khoan that, them ship don giao khong thanh cong TikTok, so voi thang truoc (24/12/2026); v84: Gui bu con 1 lan duyet, bam Duyet la vao So Kho luon (24/12/2026); Hau mai - khu Chi hoan tien bo mau KOC san tu hoan + don khach huy truoc khi nhan, bo canh bao SAI VOI THUC TE gia, sua chu mo nen toi (24/12/2026); v83: luong kho doc bo so Cai dat luong cua So Kho (23/12/2026); v82: luong kho tu 1/2027 theo ban part-time/full-time (22/12/2026); v81: luong kho - don chung loi thi moi nguoi 0,5 loi (22/12/2026); v80: luong cung - vao lam dung ngay 1 thi tinh du thang (22/12/2026); v79: luong kho - don chung tinh 0,5 don, moi nguoi tron 1 loi; don dong cung quan ly la don chung (22/12/2026); v78: tab Hieu suat SKU cot Size sap het (chi size con <=7 ngay) (18/12/2026); v76: luu lai ky giu nguyen luong kho/live/vat tu da nhap khi co file QC Shopee (17/12/2026); v75: quang cao Shopee - gop nhieu thang cong ca thang khong co file (17/12/2026); v74: quang cao TikTok - bao du/thieu 3 file, chan file sai thang, sua goi y thang va gop ky thieu file (17/12/2026); v73: Hau mai - danh gia theo doi du 2 buoc, khu rieng case can anh, tra hang chi hien loi kho/SP (16/12/2026); v72: the Hau mai trung ma van don da co trong So Kho thi tu coi la da ghi (04/12/2026); v71: Hau mai khong con bao 'giao thieu chua co phieu gui bu' cho don da co phieu xong/huy (04/12/2026); v66: tab KOC quy hoach lai (top 5 Video/LIVE + Xem them, bo muc VIP, nut Cap nhat ngay); v65: Hau mai xep 3 khu Chat/Danh gia/Tra hang, nut Ghi So Kho chon loi kho/san pham; v64: Hau mai co vong doi case (Xong -> tu an 3 ngay) + nhom 'Dang theo doi'; v63: gop 2 tab CSKH+Gui bu thanh 'Hau mai' + 'Thong ke hau mai'; v62: koc.js doc koc_sample_requests; v61: them tab "Gui bu" (resend.js); v60: tab "Hieu suat SKU"
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './calc.js',
  './app.js',
  './cskh.js',
  './resend.js',
  './koc.js',
  './skuperf.js',
  './khovan.js',
  './lailo.js',
  './ads.js',
  './xuhuong.js',
  './live.js',
  './init.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Chỉ xử lý tài nguyên CÙNG GỐC (app shell) — mọi request tới Supabase hoặc CDN
  // SheetJS luôn đi thẳng ra mạng, không cache.
  if (url.origin !== self.location.origin || event.request.method !== 'GET') return;
  // MẠNG TRƯỚC, cache chỉ để dự phòng khi mất mạng (đổi 23/11/2026, trước là cache
  // trước). Lý do: mỗi lần đẩy bản mới, cache-trước làm lần mở đầu vẫn hiện GIAO DIỆN
  // CŨ, phải tải lại 1-2 lần mới thấy bản mới — chủ shop tưởng "chưa làm" (23/11, lúc
  // quy hoạch lại tab KOC). Mạng-trước thì có mạng là luôn thấy bản mới nhất ngay.
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok){
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(event.request))
  );
});
