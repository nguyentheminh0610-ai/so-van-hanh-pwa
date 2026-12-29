window.cho=ms=>new Promise(r=>setTimeout(r,ms));
window.goi=(f,a)=>fetch('https://gia.supabase.co/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:'anon'},body:JSON.stringify(a)}).then(r=>r.json());
window.nutB=t=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&b.textContent.trim().startsWith(t)).pop();
window.go=(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};
window.moDau=async()=>{ await window.sanSang; await goi('nh_nhap',{p_staff:'Minh',p_ngay:null,p_bao:[{so:1,sl:240},{so:2,sl:200},{so:3,sl:100}],p_ncc_id:13273});
 const D=(s,z,n,t)=>({sku:s+'-'+z,ten:t||'Chất Lông-Shin',size:z,sl:n});
 const ds=[[D('CL01','M',100),D('CL01','L',140)],[D('CL01','S',100),D('CL12','M',95,'Chất Lông-Caro Xanh')],[D('CL14','M',100,'Chất Lông-Mẫu mới')]];
 for(let i=0;i<3;i++) await goi('nh_luu',{p_id:i+1,p_staff:'Huy',p_ngay:null,p_so_bao:null,p_sl_bao:null,p_dong:ds[i],p_khoa:null});
 nutB('Huy').click(); await cho(300); document.querySelector('#nhap-tab').click(); await cho(1200); };
