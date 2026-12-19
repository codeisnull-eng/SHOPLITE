(() => {
  const $=s=>document.querySelector(s);
  const tr=(en,ar)=>document.documentElement.lang==='ar'?ar:en;
  let salePage=1, saleVersion=0, transferVersion=0, insightVersion=0;
  let saleRows=[], transferProducts=[];
  async function request(path,options={}) {
    const response=await fetch('/api/v1'+path,{...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});
    const body=await response.json();
    if(!response.ok)throw new Error(body.message||'Request failed');
    return body;
  }
  async function searchSales(append=false) {
    const version=++saleVersion, page=append?salePage+1:1;
    const params=new URLSearchParams({limit:'20',page:String(page)});
    for(const [id,key] of [['sales-receipt','receipt'],['sales-from','from'],['sales-to','to']]) {
      const value=$('#'+id).value.trim(); if(value)params.set(key,value);
    }
    if(!append){saleRows=[];$('#sales-results').textContent=tr('Loading sales…','جارٍ تحميل المبيعات…');}
    $('#more-sales').disabled=true;
    try {
      const result=await api('/sales?'+params);
      if(version!==saleVersion)return;
      salePage=page; saleRows.push(...result.data);
      $('#sales-results').innerHTML=saleRows.map((s,i)=>
        '<div class="list-item"><div><strong>'+esc(s.receiptNumber)+'</strong><div class="muted-text">'+
        esc(new Date(s.createdAt).toLocaleString(document.documentElement.lang,{timeZone:'Asia/Amman'}))+' · '+
        esc(({cash:tr('Cash','نقدي'),card:tr('Card','بطاقة'),other:tr('Other','أخرى')})[s.paymentMethod]||s.paymentMethod)+
        '</div></div><strong>'+esc(money(s.total))+'</strong><button class="button secondary small" data-sale-index="'+i+'">'+tr('View receipt','عرض الفاتورة')+'</button></div>'
      ).join('')||'<div class="empty">'+tr('No matching sales.','لا توجد مبيعات مطابقة.')+'</div>';
      $('#sales-results').querySelectorAll('[data-sale-index]').forEach(b=>b.onclick=()=>showReceipt(saleRows[Number(b.dataset.saleIndex)]));
      $('#more-sales').hidden=!result.hasMore;
    } catch(e) {if(version===saleVersion){$('#sales-results').textContent=e.message;$('#more-sales').hidden=true;}}
    finally {if(version===saleVersion)$('#more-sales').disabled=false;}
  }
  window.loadSalesWorkspace=()=>searchSales();
  $('#sales-search-form').onsubmit=e=>{e.preventDefault();searchSales();};
  $('#clear-sales-search').onclick=()=>{$('#sales-search-form').reset();searchSales();};
  $('#more-sales').onclick=()=>searchSales(true);

  function transferBranches() {
    const from=$('#transfer-from').value||currentShop;
    $('#transfer-from').innerHTML=branchRecords.map(b=>'<option value="'+esc(b._id)+'">'+esc(b.name)+'</option>').join('');
    if(branchRecords.some(b=>b._id===from))$('#transfer-from').value=from;
    destination();
  }
  function destination() {
    const source=$('#transfer-from').value, previous=$('#transfer-to').value;
    const choices=branchRecords.filter(b=>b._id!==source);
    $('#transfer-to').innerHTML=choices.map(b=>'<option value="'+esc(b._id)+'">'+esc(b.name)+'</option>').join('');
    if(choices.some(b=>b._id===previous))$('#transfer-to').value=previous;
  }
  async function transferStock() {
    const version=++transferVersion, source=$('#transfer-from').value;
    $('#transfer-product').innerHTML=''; transferProducts=[];
    if(!source)return;
    try {
      const result=await request('/products?shopId='+encodeURIComponent(source));
      if(version!==transferVersion)return;
      transferProducts=result.data.filter(p=>p.stock>0);
      $('#transfer-product').innerHTML=transferProducts.map(p=>'<option value="'+esc(p._id)+'">'+esc(p.name)+' · '+p.stock+' '+tr('available','متوفر')+'</option>').join('')||'<option value="">'+tr('No stock available','لا يوجد مخزون متاح')+'</option>';
      $('#transfer-status').textContent='';
    } catch(e){if(version===transferVersion)$('#transfer-status').textContent=e.message;}
  }
  async function transferHistory() {
    const {data}=await request('/operations/transfers');
    $('#transfer-history').innerHTML=data.map(t=>'<div class="list-item"><div><strong>'+esc(t.product?.name||'—')+
      ' × '+t.quantity+'</strong><div class="muted-text">'+esc(t.fromShop?.name||'—')+' → '+esc(t.toShop?.name||'—')+
      '</div><div class="muted-text">'+esc(new Date(t.createdAt).toLocaleString(document.documentElement.lang,{timeZone:'Asia/Amman'}))+
      '</div></div></div>').join('')||'<div class="empty">'+tr('No transfers yet.','لا توجد عمليات نقل بعد.')+'</div>';
  }
  window.loadTransfers=async()=>{transferBranches();await Promise.all([transferStock(),transferHistory()]);};
  $('#transfer-from').onchange=()=>{destination();transferStock();};
  $('#transfer-form').onsubmit=async e=>{
    e.preventDefault();
    const fromShopId=$('#transfer-from').value,toShopId=$('#transfer-to').value,productId=$('#transfer-product').value,quantity=Number($('#transfer-quantity').value);
    const product=transferProducts.find(p=>p._id===productId);
    if(!product||!toShopId||fromShopId===toShopId||!Number.isInteger(quantity)||quantity<1||quantity>product.stock){
      $('#transfer-status').textContent=tr('Choose different branches and an available quantity.','اختر فرعين مختلفين وكمية متوفرة.');return;
    }
    if(!confirm(tr('Confirm this stock transfer?','تأكيد نقل المخزون؟')))return;
    $('#save-transfer').disabled=true;
    try {
      await request('/operations/transfers',{method:'POST',body:JSON.stringify({fromShopId,toShopId,productId,quantity,note:$('#transfer-note').value.trim()})});
      $('#transfer-note').value='';$('#transfer-quantity').value='1';
      await Promise.all([transferStock(),transferHistory()]);toast(tr('Stock transferred','تم نقل المخزون'));
      await loadProducts();
    } catch(e){$('#transfer-status').textContent=e.message;}
    finally{$('#save-transfer').disabled=false;}
  };

  async function openBranchPage(id,page,receipt='') {
    if(id&&branchRecords.some(b=>b._id===String(id))){
      $('#shop-select').value=String(id);$('#shop-select').dispatchEvent(new Event('change'));
    }
    if(page==='sales'){$('#sales-receipt').value=receipt;$('#sales-from').value='';$('#sales-to').value='';}
    await gotoPage(page);
  }
  window.loadInsights=async()=>{
    const version=++insightVersion;
    $('#insights-status').textContent=tr('Checking branch activity…','جارٍ فحص نشاط الفروع…');
    try {
      const {data}=await request('/operations/insights');
      if(version!==insightVersion)return;
      $('#insights-status').textContent=tr('Invoices checked today: ','الفواتير المفحوصة اليوم: ')+data.checkedSales+' · '+tr('Differences: ','الفروقات: ')+data.mismatchCount;
      $('#insights-list').innerHTML=data.alerts.map((a,i)=>{
        let title,detail,page;
        if(a.kind==='lowStock'){title=tr('Low stock','مخزون منخفض');detail=a.count+' · '+(a.examples||[]).join(', ');page='inventory';}
        else if(a.kind==='expiringOrder'){title=tr('Order expires soon','طلب ينتهي قريبًا');detail=a.orderNumber;page='orders';}
        else {title=tr('Invoice difference','فرق في الفاتورة');detail=a.receiptNumber;page='sales';}
        return '<button type="button" class="insight-item" data-insight="'+i+'"><strong>'+esc(title)+'</strong><span>'+esc(a.branch||'')+' · '+esc(detail)+'</span></button>';
      }).join('')||'<div class="empty">'+tr('No alerts at the moment.','لا توجد تنبيهات حاليًا.')+'</div>';
      $('#insights-list').querySelectorAll('[data-insight]').forEach(b=>b.onclick=()=>{
        const a=data.alerts[Number(b.dataset.insight)];
        openBranchPage(a.shopId,a.kind==='lowStock'?'inventory':a.kind==='expiringOrder'?'orders':'sales',a.receiptNumber||'');
      });
    } catch(e){if(version===insightVersion){$('#insights-status').textContent=e.message;$('#insights-list').innerHTML='';}}
  };
  $('#refresh-insights').onclick=()=>loadInsights();
  setInterval(()=>{if(!document.hidden&&activePage==='dashboard')loadInsights();},60000);
})();
