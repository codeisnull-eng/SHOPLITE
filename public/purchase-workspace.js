(() => {
  const $ = s => document.querySelector(s);
  const tr = (en, ar) => document.documentElement.lang === 'ar' ? ar : en;
  const e = value => esc(value);
  const date = value => value ? new Date(value).toLocaleString(document.documentElement.lang, {
    timeZone: 'Asia/Amman', dateStyle: 'medium', timeStyle: 'short'
  }) : '—';
  const labels = {
    draft: ['Awaiting confirmation','بانتظار التأكيد'],
    ordered: ['Confirmed','مؤكد'],
    partially_received: ['Partially received','مستلم جزئياً'],
    received: ['Completed','مكتمل'],
    cancelled: ['Cancelled','ملغي'],
    expired: ['Expired','منتهي']
  };
  const status = s => labels[s] ? tr(...labels[s]) : s;
  const remaining = line => Math.max(0, line.quantity - (line.receivedQuantity || 0) -
    (line.damagedQuantity || 0) - (line.shortQuantity || 0));
  const dialog = $('#purchase-dialog'), content = $('#purchase-content');
  let selected = null, orders = [], busy = false;
  $('#purchase-close').onclick = () => dialog.close();
  function show(order, caption) {
    selected = order;
    $('#purchase-title').textContent = order.orderNumber;
    $('#purchase-caption').textContent = caption;
    if (!dialog.open) dialog.showModal();
  }
  function actions(order) {
    const id = e(order._id);
    let html = '<button class="button secondary small" data-order-detail="' + id + '">' + tr('Details','التفاصيل') + '</button>';
    if (order.status === 'draft') {
      html += '<button class="button small" data-order-confirm="' + id + '">' + tr('Record confirmation','تسجيل التأكيد') + '</button>';
      html += '<button class="button secondary small" data-order-share="' + id + '">' + tr('Share order link','مشاركة رابط الطلب') + '</button>';
    }
    if (['ordered','partially_received'].includes(order.status)) {
      html += '<button class="button small" data-order-receive="' + id + '">' + tr('Receive delivery','استلام الشحنة') + '</button>';
    }
    return html;
  }
  window.renderPurchaseOrders = async () => {
    const {data} = await api('/orders');
    orders = data;
    $('#orders-list').innerHTML = orders.length ? orders.map(o =>
      '<article class="purchase-entry"><div class="purchase-entry-head"><strong>' + e(o.orderNumber) + '</strong>' +
      '<span class="pill ' + (['expired','cancelled'].includes(o.status) ? 'muted' : o.status === 'draft' ? 'warn' : '') + '">' + e(status(o.status)) + '</span></div>' +
      '<div class="purchase-meta">' + e(o.supplier) + ' · ' + o.items.length + ' ' + tr('items','أصناف') + ' · ' + money(o.totalCost) + '</div>' +
      (o.status === 'draft' ? '<div class="purchase-meta">' + tr('Confirm by','التأكيد قبل') + ' ' + date(o.expiresAt) + '</div>' : '') +
      '<div class="toolbar">' + actions(o) + '</div></article>'
    ).join('') : '<div class="empty">' + tr('No purchase orders yet.','لا توجد طلبات شراء بعد.') + '</div>';
  };
  async function fetchOrder(id) {
    return (await api('/orders/' + encodeURIComponent(id))).data;
  }
  function details(order) {
    show(order, tr('Purchase order','طلب شراء'));
    const legacyComplete = order.status === 'received' && !(order.receipts || []).length;
    const rows = order.items.map(l =>
      '<div class="purchase-line"><strong>' + e(l.name) + '</strong><div class="purchase-meta">' +
      tr('Ordered','المطلوب') + ': ' + l.quantity + ' · ' + tr('Received','المستلم') + ': ' + (legacyComplete ? l.quantity : (l.receivedQuantity || 0)) +
      ' · ' + tr('Damaged','التالف') + ': ' + (l.damagedQuantity || 0) + ' · ' + tr('Missing','الناقص') + ': ' + (l.shortQuantity || 0) +
      ' · ' + tr('Remaining','المتبقي') + ': ' + (legacyComplete ? 0 : remaining(l)) + '</div></div>'
    ).join('');
    const receipts = (order.receipts || []).map(r =>
      '<details><summary>' + date(r.receivedAt) + '</summary>' +
      (r.note ? '<p>' + e(r.note) + '</p>' : '') +
      r.lines.map(l => '<div class="purchase-meta">' + e(l.name) + ' · ' + tr('Received','المستلم') + ' ' + l.received +
        ' · ' + tr('Damaged','التالف') + ' ' + l.damaged + ' · ' + tr('Missing','الناقص') + ' ' + l.short +
        (l.reason ? ' · ' + e(l.reason) : '') + '</div>').join('') + '</details>'
    ).join('');
    content.innerHTML = '<div class="stack"><div class="purchase-summary"><strong>' + e(order.supplier) + '</strong><span class="pill">' + e(status(order.status)) + '</span></div>' +
      '<div class="purchase-meta">' + tr('Order total','إجمالي الطلب') + ': ' + money(order.totalCost) + ' · ' + date(order.createdAt) + '</div>' +
      (order.status === 'draft' ? '<div class="notice">' + tr('Confirmation due','مهلة التأكيد') + ' ' + date(order.expiresAt) + '</div>' : '') +
      (order.confirmedAt ? '<div class="purchase-meta">' + tr('Confirmed','تم التأكيد') + ' ' + date(order.confirmedAt) + ' ' + e(order.confirmationNote || '') + '</div>' : '') +
      '<h3>' + tr('Order items','أصناف الطلب') + '</h3>' + rows +
      (receipts ? '<h3>' + tr('Receipt history','سجل الاستلام') + '</h3><div class="purchase-history">' + receipts + '</div>' : '') +
      '<div class="purchase-actions">' + (order.status === 'draft'
        ? '<button class="button" data-order-confirm="' + e(order._id) + '">' + tr('Record confirmation','تسجيل التأكيد') + '</button><button class="button secondary" data-order-share="' + e(order._id) + '">' + tr('Share order link','مشاركة رابط الطلب') + '</button><button class="button secondary" data-order-cancel="' + e(order._id) + '">' + tr('Cancel order','إلغاء الطلب') + '</button>'
        : ['ordered','partially_received'].includes(order.status)
          ? '<button class="button" data-order-receive="' + e(order._id) + '">' + tr('Receive delivery','استلام الشحنة') + '</button>' : '') +
      '</div></div>';
  }
  function confirmation(order) {
    show(order, tr('Supplier confirmation','تأكيد المورد'));
    content.innerHTML = '<form id="purchase-confirm-form" class="stack"><p>' + tr('Record confirmation after the supplier agrees to this order.','سجّل التأكيد بعد موافقة المورد على الطلب.') +
      '</p><div class="purchase-meta">' + e(order.supplier) + ' · ' + money(order.totalCost) + '</div>' +
      '<div class="field"><label for="confirmation-note">' + tr('Confirmation reference (optional)','مرجع التأكيد (اختياري)') + '</label><input class="input" id="confirmation-note" maxlength="500"></div>' +
      '<div class="purchase-actions"><button class="button" type="submit">' + tr('Confirm order','تأكيد الطلب') + '</button><button class="button secondary" type="button" data-back>' + tr('Back','رجوع') + '</button></div></form>';
    $('#purchase-confirm-form').onsubmit = async event => {
      event.preventDefault();
      await updateStatus(order, 'ordered', $('#confirmation-note').value);
    };
  }
  async function updateStatus(order, value, note = '') {
    if (busy) return;
    busy = true;
    try {
      const {data} = await api('/orders/' + order._id + '/status', {method:'PATCH',body:JSON.stringify({status:value,confirmationNote:note})});
      toast(value === 'ordered' ? tr('Confirmation recorded','تم تسجيل التأكيد') : tr('Order cancelled','تم إلغاء الطلب'));
      details(data); await renderPurchaseOrders().catch(err => toast(err.message,true));
    } catch (err) { toast(err.message,true); }
    finally { busy = false; }
  }
  function receive(order) {
    show(order, tr('Receive delivery','استلام الشحنة'));
    const lines = order.items.filter(l => remaining(l) > 0);
    content.innerHTML = '<form id="purchase-receive-form" class="stack"><p class="purchase-meta">' +
      tr('Enter accepted and damaged quantities. Unreceived items stay open unless you close the remainder.','أدخل الكميات المقبولة والتالفة. تبقى الكميات غير المستلمة مفتوحة حتى إغلاق المتبقي.') + '</p>' +
      lines.map(l => '<div class="purchase-line" data-receipt-line="' + e(l.product) + '" data-remaining="' + remaining(l) + '">' +
        '<div class="purchase-line-head"><strong>' + e(l.name) + '</strong><span class="pill">' + tr('Remaining','المتبقي') + ' ' + remaining(l) + '</span></div>' +
        '<div class="purchase-fields"><div class="field"><label>' + tr('Accepted','مقبول') + '</label><input class="input" data-accepted type="number" min="0" max="' + remaining(l) + '" step="1" value="' + remaining(l) + '" required></div>' +
        '<div class="field"><label>' + tr('Damaged','تالف') + '</label><input class="input" data-damaged type="number" min="0" max="' + remaining(l) + '" step="1" value="0" required></div></div>' +
        '<div class="field"><label>' + tr('Discrepancy reason','سبب الفرق') + '</label><input class="input" data-reason maxlength="500" placeholder="' + tr('Optional if quantities match','اختياري عند تطابق الكميات') + '"></div></div>'
      ).join('') +
      '<label><input id="close-remainder" type="checkbox"> ' + tr('Close remaining quantities as missing','إغلاق الكميات المتبقية باعتبارها ناقصة') + '</label>' +
      '<div class="field"><label for="receipt-note">' + tr('Receipt note / common reason','ملاحظة الاستلام أو سبب مشترك') + '</label><input class="input" id="receipt-note" maxlength="500"></div>' +
      '<div id="receipt-validation" class="purchase-meta" aria-live="polite"></div>' +
      '<div class="purchase-actions"><button class="button" type="submit" id="save-receipt">' + tr('Save receipt','حفظ الاستلام') + '</button><button class="button secondary" type="button" data-back>' + tr('Back','رجوع') + '</button></div></form>';
    const form = $('#purchase-receive-form');
    function collect() {
      const closeRemaining = $('#close-remainder').checked, note = $('#receipt-note').value.trim();
      let valid = true, any = false;
      const items = [...form.querySelectorAll('[data-receipt-line]')].map(row => {
        const received = Number(row.querySelector('[data-accepted]').value);
        const damaged = Number(row.querySelector('[data-damaged]').value);
        const reason = row.querySelector('[data-reason]').value.trim() || note;
        const rest = Number(row.dataset.remaining) - received - damaged;
        if (![received,damaged].every(n => Number.isInteger(n) && n >= 0) || rest < 0 ||
            ((damaged > 0 || (closeRemaining && rest > 0)) && !reason)) valid = false;
        if (received || damaged || (closeRemaining && rest > 0)) any = true;
        return {productId:row.dataset.receiptLine,received,damaged,reason};
      });
      $('#save-receipt').disabled = !valid || !any || busy;
      $('#receipt-validation').textContent = valid ? '' : tr('Check quantities and add a reason for damage or shortages.','راجع الكميات وأضف سبباً للتلف أو النقص.');
      return {valid:valid && any, body:{items,closeRemaining,note}};
    }
    form.oninput = collect;
    form.onsubmit = async event => {
      event.preventDefault();
      const result = collect();
      if (!result.valid || busy) return;
      busy = true; collect();
      try {
        const {data} = await api('/orders/' + order._id + '/receive', {method:'POST',body:JSON.stringify(result.body)});
        toast(tr('Receipt saved','تم حفظ الاستلام'));
        details(data);
        await Promise.all([renderPurchaseOrders(),loadProducts()]).catch(err => toast(err.message,true));
      } catch (err) { toast(err.message,true); }
      finally { busy = false; if (form.isConnected) collect(); }
    };
    collect();
  }
  function share(order) {
    show(order, tr('Share purchase order','مشاركة طلب الشراء'));
    const url = new URL(location.href); url.hash = 'purchase-order=' + order._id;
    content.innerHTML = '<div class="stack"><p>' + tr('This link opens the order for review and confirmation in ShopLite.','يفتح الرابط الطلب للمراجعة وتسجيل التأكيد في ShopLite.') +
      '</p><input class="input purchase-link" id="purchase-share-url" readonly><div class="purchase-actions"><button class="button" id="copy-purchase-link">' +
      tr('Copy link','نسخ الرابط') + '</button><button class="button secondary" data-back>' + tr('Back','رجوع') + '</button></div></div>';
    const input = $('#purchase-share-url'); input.value = url.href;
    $('#copy-purchase-link').onclick = async () => {
      try { await navigator.clipboard.writeText(input.value); toast(tr('Link copied','تم نسخ الرابط')); }
      catch { input.focus(); input.select(); }
    };
  }
  async function handleClick(event) {
    const b = event.target.closest('button'); if (!b || busy) return;
    if (b.hasAttribute('data-back')) { if (selected) details(selected); return; }
    const action = ['detail','confirm','receive','share','cancel'].find(a => b.hasAttribute('data-order-' + a));
    if (!action) return;
    const id = b.getAttribute('data-order-' + action);
    try {
      const order = await fetchOrder(id);
      if (action === 'detail') details(order);
      if (action === 'confirm') confirmation(order);
      if (action === 'receive') receive(order);
      if (action === 'share') share(order);
      if (action === 'cancel' && await confirmAction('Cancel this purchase order?','إلغاء طلب الشراء؟')) await updateStatus(order,'cancelled');
    } catch (err) { toast(err.message,true); }
  }
  $('#orders-list').addEventListener('click',handleClick);
  content.addEventListener('click',handleClick);
  window.addEventListener('load', async () => {
    const match = location.hash.match(/^#purchase-order=([a-f0-9]{24})$/i);
    if (!match) return;
    try {
      const order = await fetchOrder(match[1]);
      await loadShops();
      if (!await switchBranch(String(order.shop),false)) return;
      await gotoPage('orders'); details(order);
    } catch (err) { toast(err.message,true); }
  }, {once:true});
})();
