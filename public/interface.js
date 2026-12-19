(() => {
  const $=s=>document.querySelector(s);
  const tr=(en,ar)=>document.documentElement.lang==='ar'?ar:en;
  let pending=0, progressTimer, detailVersion=0, movementVersion=0;
  window.startWork=()=>{
    pending++;
    if(pending===1)progressTimer=setTimeout(()=>$('#work-progress').classList.add('visible'),180);
  };
  window.endWork=()=>{
    pending=Math.max(0,pending-1);
    if(!pending){clearTimeout(progressTimer);$('#work-progress').classList.remove('visible');}
  };
  window.confirmAction=(en,ar)=>new Promise(resolve=>{
    const dialog=$('#confirm-dialog');
    if(dialog.open){resolve(false);return;}
    $('#confirm-title').textContent=tr('Confirm action','تأكيد العملية');
    $('#confirm-message').textContent=tr(en,ar);
    $('#confirm-cancel').textContent=tr('Cancel','إلغاء');
    $('#confirm-accept').textContent=tr('Confirm','تأكيد');
    let accepted=false;
    $('#confirm-cancel').onclick=()=>dialog.close();
    $('#confirm-accept').onclick=()=>{accepted=true;dialog.close();};
    dialog.addEventListener('close',()=>resolve(accepted),{once:true});
    dialog.showModal();$('#confirm-cancel').focus();
  });
  const names={
    opening:['Opening stock','رصيد افتتاحي'],sale:['Sale','بيع'],return:['Return','مرتجع'],
    delivery:['Delivery','توريد'],adjustment:['Adjustment','تعديل'],transferIn:['Transfer in','نقل وارد'],transferOut:['Transfer out','نقل صادر']
  };
  async function read(path) {
    window.startWork();
    try{
      const response=await fetch('/api/v1'+path);
      const body=await response.json();
      if(!response.ok)throw new Error(body.message||tr('Unable to load data.','تعذر تحميل البيانات.'));
      return body.data;
    }finally{window.endWork();}
  }
  async function showMovements(id,shop,version) {
    const n=++movementVersion, area=$('#detail-movements');
    area.textContent=tr('Loading movements…','جارٍ تحميل الحركات…');
    try{
      const rows=await read('/stocks/movements?limit=8&productId='+encodeURIComponent(id)+'&shopId='+encodeURIComponent(shop));
      if(version!==detailVersion||n!==movementVersion)return;
      area.innerHTML=rows.map(m=>'<div class="detail-movement"><div><strong>'+esc(names[m.type]?tr(...names[m.type]):m.type)+
        '</strong><div class="muted-text">'+esc(new Date(m.createdAt).toLocaleString(document.documentElement.lang,{timeZone:'Asia/Amman',dateStyle:'medium',timeStyle:'short'}))+
        '</div></div><span class="movement-delta '+(m.delta<0?'out':'in')+'">'+(m.delta>0?'+':'')+m.delta+'</span></div>').join('')||
        '<div class="detail-empty">'+tr('No movements recorded for this branch.','لا توجد حركات مسجلة لهذا الفرع.')+'</div>';
    }catch(e){if(version===detailVersion&&n===movementVersion)area.textContent=e.message;}
  }
  window.openProductDetail=async id=>{
    const product=products.find(p=>p._id===id);
    if(!product)return;
    const version=++detailVersion,dialog=$('#product-detail');
    $('#detail-name').textContent=product.name;
    $('#detail-body').innerHTML='<div class="detail-hero">'+productVisual(product,'detail-art')+
      '<div><div class="detail-label">'+esc(product.category||tr('General','عام'))+'</div><strong class="detail-price">'+esc(money(product.price))+
      '</strong><div class="muted-text">'+esc(tr('Unit price','سعر الوحدة'))+'</div></div></div>'+
      '<h3>'+tr('Branch stock','مخزون الفروع')+'</h3><div id="detail-branches" class="detail-branches">'+tr('Loading branch stock…','جارٍ تحميل مخزون الفروع…')+'</div>'+
      '<h3>'+tr('Recent movements','الحركات الأخيرة')+'</h3><div class="field"><label for="detail-branch">'+tr('Branch','الفرع')+'</label><select class="input" id="detail-branch"></select></div>'+
      '<div id="detail-movements" class="detail-movements"></div>';
    const select=$('#detail-branch');
    select.innerHTML=branchRecords.map(b=>'<option value="'+esc(b._id)+'">'+esc(b.name)+'</option>').join('');
    if(branchRecords.some(b=>b._id===currentShop))select.value=currentShop;
    select.onchange=()=>showMovements(id,select.value,version);
    if(!dialog.open)dialog.showModal();
    if(select.value)showMovements(id,select.value,version);
    const rows=await Promise.all(branchRecords.map(async b=>{
      try{
        const list=await read('/products?shopId='+encodeURIComponent(b._id));
        return {branch:b,stock:list.find(p=>p._id===id)?.stock??0};
      }catch{return {branch:b,stock:null};}
    }));
    if(version!==detailVersion)return;
    $('#detail-branches').innerHTML=rows.map(({branch,stock})=>
      '<button type="button" class="detail-branch" data-branch="'+esc(branch._id)+'"><span>'+esc(branch.name)+
      '</span><strong>'+(stock??'—')+'</strong></button>'
    ).join('')||tr('No branches available.','لا توجد فروع.');
    $('#detail-branches').querySelectorAll('[data-branch]').forEach(b=>b.onclick=()=>{
      select.value=b.dataset.branch;showMovements(id,select.value,version);
    });
  };
  $('#detail-close').onclick=()=>{$('#product-detail').close();++detailVersion;++movementVersion;};
  $('#product-detail').addEventListener('close',()=>{++detailVersion;++movementVersion;});
})();
