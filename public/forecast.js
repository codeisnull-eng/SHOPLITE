(() => {
  const $ = s => document.querySelector(s);
  const tr = (en,ar) => document.documentElement.lang === 'ar' ? ar : en;
  const number = n => Number(n || 0).toLocaleString(document.documentElement.lang,{maximumFractionDigits:1});
  let run = null, version = 0, generating = false;
  function date(day) {
    return new Date(day+'T12:00:00Z').toLocaleDateString(document.documentElement.lang,{month:'short',day:'numeric',timeZone:'UTC'});
  }
  function explanation() {
    $('#forecast-explanation').textContent = $('#forecast-mode').value === 'demo'
      ? tr('Simulated sales are generated for the presentation and never change store sales or stock.','تُولّد مبيعات تجريبية للعرض دون تغيير مبيعات المتجر أو مخزونه.')
      : tr('Uses up to 90 completed days of recorded net sales. Today is excluded. Limited history uses a simple average.','يستخدم حتى ٩٠ يوماً مكتملًا من صافي المبيعات المسجلة. يُستثنى اليوم، ويُستخدم المتوسط عند قلة البيانات.');
  }
  function options(select, entries, preferred) {
    select.innerHTML = entries.map(([id,label])=>'<option value="'+esc(id)+'">'+esc(label)+'</option>').join('');
    if (entries.some(([id])=>id===preferred)) select.value = preferred;
  }
  function branchRows() { return (run?.rows || []).filter(r=>r.shopId===$('#forecast-branch').value); }
  function renderProduct() {
    const row = branchRows().find(r=>r.productId===$('#forecast-product').value);
    if (!row) { $('#forecast-metrics').innerHTML=''; $('#forecast-chart').innerHTML=''; $('#forecast-model').textContent=''; return; }
    const cards = [
      [tr('Expected units','الوحدات المتوقعة'),number(row.total)],
      [tr('Current stock','المخزون الحالي'),number(row.stock)],
      [tr('Incoming units','الوحدات الواردة'),number(row.onOrder)],
      [tr('Suggested order','الطلب المقترح'),row.suggested===null?'—':number(row.suggested)]
    ];
    $('#forecast-metrics').innerHTML = cards.map(([label,value])=>'<div class="forecast-metric"><span>'+label+'</span><strong>'+value+'</strong></div>').join('');
    const max = Math.max(1,...row.days.map(d=>d.units));
    $('#forecast-chart').innerHTML = row.days.map(d=>'<div class="forecast-day"><strong>'+number(d.units)+'</strong><div class="forecast-track"><i style="height:'+(100*d.units/max)+'%"></i></div><span>'+date(d.day)+'</span></div>').join('');
    const method = row.method==='ridge' ? tr('Ridge regression','انحدار ريدج') : tr('7-day average baseline','متوسط ٧ أيام');
    $('#forecast-model').textContent = tr('Method','الطريقة')+': '+method+' · '+tr('History','السجل')+': '+number(row.historyDays)+' '+tr('days','يوم')+
      (row.mae===null ? ' · '+tr('Insufficient history for model evaluation.','السجل غير كافٍ لتقييم النموذج.') :
        ' · '+tr('Held-out week MAE, model / average','متوسط الخطأ للأسبوع المحجوز، النموذج / المتوسط')+': '+number(row.mae)+' / '+number(row.baselineMae));
  }
  function renderSuggestions() {
    const rows = branchRows().filter(r=>r.suggested>0).sort((a,b)=>b.suggested-a.suggested);
    $('#forecast-suggestions').innerHTML = rows.length ? rows.map(r=>
      '<div class="list-item"><div><strong>'+esc(r.product)+'</strong><div class="muted-text">'+tr('Suggested units','الوحدات المقترحة')+': '+number(r.suggested)+'</div></div>'+
      (run.mode==='sales'?'<button class="button secondary small" data-forecast-order="'+esc(r.productId)+'">'+tr('Prepare order','جهّز طلباً')+'</button>':'<span class="pill">'+tr('Demo','تجريبي')+'</span>')+'</div>'
    ).join('') : '<div class="empty">'+tr('No purchase suggestions for this branch.','لا توجد اقتراحات شراء لهذا الفرع.')+'</div>';
  }
  function renderBranch() {
    const rows = branchRows();
    options($('#forecast-product'),rows.map(r=>[r.productId,r.product]),$('#forecast-product').value);
    renderProduct(); renderSuggestions();
  }
  function render() {
    explanation();
    $('#forecast-results').hidden = !run?.rows?.length;
    if (!run?.rows?.length) {
      $('#forecast-status').textContent = tr('Generate a forecast to see results.','أنشئ توقعاً لعرض النتائج.');
      return;
    }
    const branches = [...new Map(run.rows.map(r=>[r.shopId,r.branch])).entries()];
    options($('#forecast-branch'),branches,$('#forecast-branch').value || currentShop);
    $('#forecast-status').textContent = (run.mode==='demo'?tr('Simulated data','بيانات تجريبية'):tr('Recorded sales','مبيعات مسجلة'))+
      ' · '+tr('Forecast starts','بداية التوقع')+' '+date(run.startDay)+' · '+tr('Saved','محفوظ')+' '+new Date(run.createdAt).toLocaleString(document.documentElement.lang,{timeZone:'Asia/Amman',dateStyle:'medium',timeStyle:'short'});
    renderBranch();
  }
  window.loadForecast = async () => {
    const v = ++version, mode = $('#forecast-mode').value;
    explanation();
    try {
      const {data} = await api('/forecasts/latest?mode='+mode);
      if (v!==version) return;
      run=data; render();
    } catch (err) { if (v===version) { $('#forecast-status').textContent=err.message; $('#forecast-results').hidden=true; } }
  };
  $('#forecast-mode').onchange = () => { run=null; $('#forecast-results').hidden=true; window.loadForecast(); };
  $('#forecast-branch').onchange = renderBranch;
  $('#forecast-product').onchange = renderProduct;
  $('#generate-forecast').onclick = async () => {
    if (generating) return;
    const mode = $('#forecast-mode').value;
    ++version; generating=true; $('#generate-forecast').disabled=true; $('#forecast-mode').disabled=true;
    $('#forecast-status').textContent = tr('Training and evaluating…','جارٍ تدريب النموذج وتقييمه…');
    try {
      const {data} = await api('/forecasts',{method:'POST',body:JSON.stringify({mode})});
      run=data; render(); toast(tr('Forecast saved','تم حفظ التوقع'));
    } catch (err) { $('#forecast-status').textContent=err.message; }
    finally { generating=false; $('#generate-forecast').disabled=false; $('#forecast-mode').disabled=false; }
  };
  $('#forecast-suggestions').addEventListener('click',async event => {
    const button=event.target.closest('[data-forecast-order]');
    if (!button || run?.mode!=='sales') return;
    const row=branchRows().find(r=>r.productId===button.dataset.forecastOrder);
    if (!row || !row.suggested) return;
    if (!await switchBranch(row.shopId,false)) return;
    await gotoPage('orders');
    if (window.addForecastDraft(row.productId,row.suggested)) {
      toast(tr('Added to draft workspace. Existing lines are kept.','أُضيف لمسودة الطلب مع الحفاظ على الأصناف الموجودة.'));
      $('#o-supplier').focus();
    } else toast(tr('Product already in draft or unavailable.','المنتج موجود في المسودة أو غير متاح.'),true);
  });
})();
