(() => {
  const $ = selector => document.querySelector(selector);
  const tr = (en, ar) => document.documentElement.lang === 'ar' ? ar : en;
  const drafts = new Map();
  let orderProducts = [], orderShop = '', sales = [], selectedSale = null;
  let searchTimer, searchVersion = 0, searching = false, savingReturn = false;
  const draft = () => {
    if (!drafts.has(orderShop)) drafts.set(orderShop, { lines: new Map(), supplier: '' });
    return drafts.get(orderShop);
  };
  function orderTotal() {
    const lines = [...draft().lines.values()];
    $('#order-total').textContent = money(lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0));
    $('#save-order').disabled = !lines.length || lines.some(l => !Number.isInteger(l.quantity) || l.quantity < 1 || !Number.isFinite(l.unitCost) || l.unitCost < 0);
  }
  function renderOrder() {
    const lines = [...draft().lines.values()];
    $('#order-lines').innerHTML = lines.map(l =>
      '<div class="fulfillment-line" data-line="' + esc(l.productId) + '">' +
      '<div class="line-heading"><strong>' + esc(l.name) + '</strong><button type="button" class="button secondary small" data-remove>' + tr('Remove','إزالة') + '</button></div>' +
      '<div class="line-fields"><label>' + tr('Quantity','الكمية') + '<input class="input" data-quantity type="number" min="1" step="1" value="' + l.quantity + '"></label>' +
      '<label>' + tr('Unit cost','تكلفة الوحدة') + '<input class="input" data-cost type="number" min="0" step="0.01" value="' + l.unitCost + '"></label></div></div>'
    ).join('') || '<div class="muted-text">' + tr('Add products or use stock suggestions.','أضف منتجات أو استخدم اقتراحات المخزون.') + '</div>';
    $('#order-lines').querySelectorAll('[data-line]').forEach(row => {
      const line = draft().lines.get(row.dataset.line);
      row.querySelector('[data-remove]').onclick = () => { draft().lines.delete(row.dataset.line); renderOrder(); };
      row.querySelector('[data-quantity]').oninput = e => { line.quantity = Number(e.target.value); orderTotal(); };
      row.querySelector('[data-cost]').oninput = e => { line.unitCost = e.target.value === '' ? NaN : Number(e.target.value); orderTotal(); };
    });
    orderTotal();
  }
  window.syncOrderWorkspace = (products, shop) => {
    orderProducts = products; orderShop = shop;
    $('#o-supplier').value = draft().supplier;
    renderOrder();
  };
  $('#o-supplier').addEventListener('input', e => { draft().supplier = e.target.value; });
  $('#add-order-line').onclick = () => {
    const p = orderProducts.find(p => p._id === $('#o-product').value);
    if (!p) return;
    if (!draft().lines.has(p._id)) draft().lines.set(p._id, { productId:p._id, name:p.name, quantity:1, unitCost:Number(p.cost || 0) });
    renderOrder();
  };
  async function suggest(productId) {
    const shop = orderShop;
    const status = $('#suggestion-status');
    status.textContent = tr('Loading suggestions…','جارٍ تحميل الاقتراحات…');
    try {
      const {data} = await api('/orders/suggestions');
      if (shop !== orderShop) return;
      const list = productId ? data.filter(p => p.productId === productId) : data;
      let added = 0;
      list.forEach(p => {
        if (!draft().lines.has(p.productId)) {
          draft().lines.set(p.productId, {...p}); added++;
        }
      });
      status.textContent = added ? tr('Suggestions added. Adjust quantities as needed.','تمت إضافة الاقتراحات. عدّل الكميات حسب الحاجة.')
        : tr('No new suggestions. Existing drafts and incoming stock are counted.','لا توجد اقتراحات جديدة. يتم احتساب الطلبات الحالية والكميات الواردة.');
      renderOrder();
    } catch(e) { status.textContent = e.message; }
  }
  $('#use-suggestions').onclick = () => suggest();
  window.addForecastDraft = (productId, quantity) => {
    const p = orderProducts.find(item => item._id === productId);
    if (!p || !Number.isInteger(quantity) || quantity < 1) return false;
    if (draft().lines.has(productId)) return false;
    draft().lines.set(productId,{productId,name:p.name,quantity,unitCost:Number(p.cost||0)});
    renderOrder();
    return true;
  };
  window.prepareOrder = async productId => { await gotoPage('orders'); await suggest(productId); $('#o-supplier').focus(); };
  $('#order-form').addEventListener('submit', async e => {
    e.preventDefault();
    const state = draft(), lines = [...state.lines.values()];
    if (!state.supplier.trim() || !lines.length || $('#save-order').disabled) return;
    const supplier = state.supplier.trim();
    const supplierId = supplierRecords.find(s => s.name === supplier)?._id;
    $('#save-order').disabled = true;
    try {
      await api('/orders', {method:'POST', body:JSON.stringify({supplier, supplierId, items:lines.map(({productId,quantity,unitCost}) => ({productId,quantity,unitCost}))})});
      state.lines.clear(); state.supplier = '';
      $('#o-supplier').value = ''; $('#suggestion-status').textContent = '';
      renderOrder(); toast(tr('Draft order created','تم إنشاء مسودة الطلب')); await loadOrders();
    } catch(e) { toast(e.message,true); } finally { orderTotal(); }
  });

  function refund(line, qty) {
    const gross = Number(line.unitPrice) * qty;
    const share = selectedSale.subtotal > 0 ? Number(selectedSale.discount || 0) * gross / selectedSale.subtotal : 0;
    return Number((gross - share).toFixed(2));
  }
  function returnTotal() {
    let total = 0, valid = true, count = 0;
    $('#return-items').querySelectorAll('[data-return-line]').forEach(row => {
      const check = row.querySelector('[data-check]'), qty = row.querySelector('[data-qty]');
      qty.disabled = !check.checked; row.querySelector('[data-disposition]').disabled = !check.checked;
      if (!check.checked) return;
      count++;
      const n = Number(qty.value);
      if (!Number.isInteger(n) || n < 1 || n > Number(qty.max)) valid = false;
      else total += refund(selectedSale.items[Number(row.dataset.returnLine)], n);
    });
    $('#return-total').textContent = money(total);
    $('#save-return').disabled = !count || !valid || savingReturn;
  }
  function renderReturnItems() {
    selectedSale = sales.find(s => s._id === $('#r-sale').value) || null;
    $('#return-items').innerHTML = selectedSale ? selectedSale.items.map((l,i) => {
      const remaining = Math.max(0, l.quantity - (l.returnedQuantity || 0));
      return '<div class="fulfillment-line" data-return-line="' + i + '"><label class="line-heading"><input type="checkbox" data-check ' + (!remaining ? 'disabled' : '') + '> <strong>' + esc(l.name) + '</strong></label>' +
        '<div class="muted-text">' + tr('Available to return','المتاح للإرجاع') + ': ' + remaining + '</div>' +
        '<div class="line-fields"><label>' + tr('Quantity','الكمية') + '<input class="input" data-qty type="number" min="1" max="' + remaining + '" step="1" value="1" disabled></label>' +
        '<label>' + tr('Disposition','حالة الصنف') + '<select class="input" data-disposition disabled><option value="restock">' + tr('Restock','إعادة للمخزون') + '</option><option value="writeOff">' + tr('Write off','تالف') + '</option></select></label></div></div>';
    }).join('') : '';
    returnTotal();
  }
  $('#return-items').addEventListener('input', returnTotal);
  $('#r-sale').onchange = renderReturnItems;
  async function searchSales() {
    const version = ++searchVersion, query = $('#r-search').value.trim();
    $('#r-sale').innerHTML = '<option value="">' + tr('Select receipt','اختر الفاتورة') + '</option>';
    sales = []; renderReturnItems();
    try {
      const {data} = await api('/sales?limit=50' + (query ? '&receipt=' + encodeURIComponent(query) : ''));
      if (version !== searchVersion) return;
      sales = data || [];
      $('#r-sale').innerHTML = '<option value="">' + tr('Select receipt','اختر الفاتورة') + '</option>' +
        sales.map(s => '<option value="' + esc(s._id) + '">' + esc(s.receiptNumber) + ' · ' + money(s.total) + '</option>').join('');
      if (query && sales.length === 1) { $('#r-sale').value = sales[0]._id; renderReturnItems(); }
      if (!sales.length) $('#r-sale').innerHTML = '<option value="">' + tr('No matching receipts','لا توجد فواتير مطابقة') + '</option>';
    } catch(e) { if (version === searchVersion) toast(e.message,true); }
  }
  $('#r-search').oninput = () => {
    clearTimeout(searchTimer); ++searchVersion;
    sales = []; $('#r-sale').innerHTML = ''; renderReturnItems();
    searchTimer = setTimeout(searchSales, 300);
  };
  window.loadReturnWorkspace = async () => {
    clearTimeout(searchTimer);
    const history = api('/returns').then(({data}) => {
      $('#returns-list').innerHTML = data.length ? data.map(r => '<div class="list-item"><div><strong>' + esc(r.sale?.receiptNumber || tr('Return','مرتجع')) + '</strong><div class="muted-text">' + esc(r.reason || '') + '</div></div><strong>' + money(r.totalRefund) + '</strong></div>').join('') : '<div class="empty">' + tr('No returns yet.','لا توجد مرتجعات بعد.') + '</div>';
    });
    await Promise.all([history, searchSales()]);
  };
  $('#return-form').addEventListener('submit', async e => {
    e.preventDefault();
    if (!selectedSale || $('#save-return').disabled) return;
    const items = [...$('#return-items').querySelectorAll('[data-return-line]')].filter(r => r.querySelector('[data-check]').checked).map(r => ({
      productId:selectedSale.items[Number(r.dataset.returnLine)].product,
      quantity:Number(r.querySelector('[data-qty]').value), disposition:r.querySelector('[data-disposition]').value
    }));
    if (!await confirmAction('Record this return?','تسجيل هذا المرتجع؟')) return;
    savingReturn = true; returnTotal();
    try {
      await api('/returns', {method:'POST', body:JSON.stringify({saleId:selectedSale._id, items, reason:$('#r-reason').value.trim()})});
      $('#return-form').reset(); toast(tr('Return recorded','تم تسجيل المرتجع'));
      await Promise.all([loadProducts(), window.loadReturnWorkspace()]);
    } catch(e) { toast(e.message,true); } finally { savingReturn = false; returnTotal(); }
  });
})();
