(() => {
  const $ = selector => document.querySelector(selector);
  const tr = (en, ar) => document.documentElement.lang === 'ar' ? ar : en;
  let lastReport = null, lastQuery = '', reportRequest = 0;
  function todayKey() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Amman', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).map(p => [p.type, p.value]));
    return parts.year + '-' + parts.month + '-' + parts.day;
  }
  function shift(key, days) {
    const date = new Date(key + 'T12:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  }
  function setPeriod() {
    const period = $('#report-period').value;
    if (period === 'custom') return;
    const end = todayKey();
    $('#report-to').value = end;
    $('#report-from').value = shift(end, period === 'today' ? 0 : period === 'week' ? -6 : -29);
  }
  function queryString() {
    const params = new URLSearchParams({
      from: $('#report-from').value, to: $('#report-to').value,
      scope: $('#report-scope').value, lang: document.documentElement.lang
    });
    if ($('#report-scope').value === 'current' && currentShop) params.set('shopId', currentShop);
    return params.toString();
  }
  function table(headers, rows) {
    return '<div class="report-table-wrap"><table><thead><tr>' + headers.map(h => '<th>' + esc(h) + '</th>').join('') +
      '</tr></thead><tbody>' + (rows.length ? rows.map(row => '<tr>' + row.map(v => '<td>' + esc(v) + '</td>').join('') + '</tr>').join('') :
      '<tr><td colspan="' + headers.length + '" class="empty">' + tr('No data for this period.', 'لا توجد بيانات لهذه الفترة.') + '</td></tr>') +
      '</tbody></table></div>';
  }
  function heading(en, ar) { return '<h2>' + tr(en, ar) + '</h2>'; }
  function reportMarkup(data, print = false) {
    const s = data.summary;
    const labels = [
      [tr('Sales', 'عدد المبيعات'), s.count],
      [tr('Sales total', 'إجمالي المبيعات'), money(s.revenue)],
      [tr('Refunds', 'المرتجعات المالية'), money(s.refunds)],
      [tr('After refunds', 'بعد المرتجعات'), money(s.net)]
    ];
    const daily = data.daily.map(d => [d.day, d.count, money(d.revenue)]);
    const branches = data.branches.map(b => [b.name, b.count, money(b.revenue)]);
    const products = data.products.map(p => [p.name, p.quantity, money(p.revenue)]);
    const recent = data.recent.map(r => [r.receiptNumber,
      new Date(r.createdAt).toLocaleString(document.documentElement.lang, { timeZone: 'Asia/Amman' }),
      r.branch, tr(({ cash:'Cash', card:'Card', other:'Other' })[r.paymentMethod] || r.paymentMethod,
        ({ cash:'نقدي', card:'بطاقة', other:'أخرى' })[r.paymentMethod] || r.paymentMethod), money(r.total)]);
    const common = [tr('Branch', 'الفرع'), tr('Sales', 'المبيعات'), tr('Revenue', 'الإيرادات')];
    let chart = '';
    if (!print && data.daily.length) {
      const max = Math.max(1, ...data.daily.map(d => d.revenue));
      const points = data.daily.map((d, i) => (data.daily.length === 1 ? 300 : 8 + i * 584 / (data.daily.length - 1)) + ',' + (112 - d.revenue / max * 100)).join(' ');
      chart = '<svg class="report-chart" viewBox="0 0 600 120" role="img" aria-label="' + tr('Daily revenue trend', 'اتجاه الإيرادات اليومية') +
        '"><path d="M8 112H592 M8 62H592" stroke="currentColor" opacity=".18" fill="none"/><polyline points="' + points + '" fill="none" stroke="#168052" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
    }
    return (print ? '<h1>ShopLite · ' + tr('Sales reports', 'تقارير المبيعات') + '</h1>' : '') +
      '<p class="report-period-label">' + esc(data.from + ' — ' + data.to) + ' · ' + tr('Jordan time', 'توقيت الأردن') + '</p>' +
      '<div class="grid report-stats">' + labels.map(([label, value]) => '<article class="card"><div class="stat-label">' + label + '</div><div class="stat-value">' + esc(value) + '</div></article>').join('') + '</div>' +
      '<article class="card">' + heading('Daily sales', 'المبيعات اليومية') + chart +
      table([tr('Date','التاريخ'), tr('Sales','المبيعات'), tr('Revenue','الإيرادات')], daily) + '</article>' +
      '<article class="card">' + heading('Branch breakdown', 'تفصيل الفروع') + table(common, branches) + '</article>' +
      '<article class="card">' + heading('Top products by quantity', 'أكثر المنتجات مبيعًا بالكمية') +
      '<p class="sub">' + tr('Item revenue before discounts and returns.', 'إيرادات الأصناف قبل الخصومات والمرتجعات.') + '</p>' +
      table([tr('Product','المنتج'),tr('Quantity','الكمية'),tr('Revenue','الإيرادات')], products) + '</article>' +
      '<article class="card">' + heading('Latest receipts (up to 100)', 'أحدث الفواتير (حتى ١٠٠)') +
      table([tr('Receipt','الفاتورة'),tr('Date','التاريخ'),tr('Branch','الفرع'),tr('Payment method','طريقة الدفع'),tr('Total','الإجمالي')], recent) + '</article>';
  }
  window.loadSalesReport = async () => {
    const request = ++reportRequest;
    const status = $('#report-status'), results = $('#report-results');
    const excel = $('#export-excel'), pdf = $('#export-pdf');
    excel.disabled = pdf.disabled = true;
    const from = $('#report-from').value, to = $('#report-to').value;
    if (!from || !to || from > to || (new Date(to) - new Date(from)) / 86400000 > 365) {
      status.textContent = tr('Choose a valid range of up to 366 days.', 'اختر فترة صحيحة لا تتجاوز ٣٦٦ يومًا.');
      results.hidden = true; return;
    }
    const query = queryString();
    status.textContent = tr('Loading report…', 'جارٍ تحميل التقرير…');
    try {
      const { data } = await api('/reports/sales?' + query);
      if (request !== reportRequest) return;
      lastReport = data; lastQuery = query;
      results.innerHTML = reportMarkup(data); results.hidden = false;
      status.textContent = tr('Report ready', 'التقرير جاهز');
      excel.disabled = pdf.disabled = false;
    } catch (error) {
      if (request !== reportRequest) return;
      results.hidden = true; status.textContent = error.message;
    }
  };
  $('#report-period').onchange = () => { setPeriod(); markDirty(); };
  function markDirty() {
    reportRequest++;
    $('#export-excel').disabled = $('#export-pdf').disabled = true;
    $('#report-status').textContent = tr('Apply filters to update the report.', 'طبّق الفلاتر لتحديث التقرير.');
  }
  for (const id of ['#report-from','#report-to']) $(id).onchange = () => { $('#report-period').value = 'custom'; markDirty(); };
  $('#report-scope').onchange = markDirty;
  $('#report-filters').onsubmit = e => { e.preventDefault(); window.loadSalesReport(); };
  $('#export-excel').onclick = async () => {
    if (!lastQuery) return;
    const button = $('#export-excel'); button.disabled = true;
    try {
      const response = await fetch('/api/v1/reports/sales.xlsx?' + lastQuery);
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || tr('Export failed.', 'تعذّر التصدير.'));
      }
      const url = URL.createObjectURL(await response.blob());
      const a = document.createElement('a'); a.href = url; a.download = 'shoplite-sales-' + lastReport.from + '-' + lastReport.to + '.xlsx';
      a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { $('#report-status').textContent = error.message; }
    finally { button.disabled = false; }
  };
  $('#export-pdf').onclick = () => {
    if (!lastReport) return;
    const area = $('#print-report-area');
    area.dir = document.documentElement.dir;
    area.innerHTML = reportMarkup(lastReport, true);
    document.body.classList.add('report-print');
    window.print();
  };
  window.addEventListener('afterprint', () => document.body.classList.remove('report-print'));
  $('#language-toggle').addEventListener('click', () => setTimeout(() => {
    if (lastReport) {
      $('#report-results').innerHTML = reportMarkup(lastReport);
      const params = new URLSearchParams(lastQuery); params.set('lang', document.documentElement.lang); lastQuery = params.toString();
    }
    if (typeof products !== 'undefined') window.renderStockAlerts(products);
  }, 0));
  window.renderStockAlerts = products => {
    const low = products.filter(p => p.stock <= p.reorderLevel).sort((a,b) => a.stock - b.stock);
    const badge = $('#stock-badge'); badge.textContent = low.length > 99 ? '99+' : low.length; badge.hidden = !low.length;
    $('#stock-alert-count').textContent = low.length;
    $('#dashboard-stock-alert').hidden = !low.length;
    $('#dashboard-stock-count').textContent = String(low.length);
    const list = $('#stock-alert-list');
    list.innerHTML = low.map(p => '<div class="stock-alert-row"><div><strong>' + esc(p.name) + '</strong><small>' +
      tr('Available', 'المتاح') + ': ' + p.stock + ' · ' + tr('Reorder level', 'حد إعادة الطلب') + ': ' + p.reorderLevel +
      '</small></div><button class="button secondary small" data-prepare-order="' + esc(p._id) + '">' +
      tr('Prepare order', 'تجهيز طلب') + '</button></div>').join('') ||
      '<div class="empty">' + tr('No low-stock products in this branch.', 'لا توجد منتجات منخفضة المخزون في هذا الفرع.') + '</div>';
    list.querySelectorAll('[data-prepare-order]').forEach(button => button.onclick = async () => {
      const product = low.find(p => p._id === button.dataset.prepareOrder);
      if (!product) return;
      await gotoPage('orders');
      $('#o-product').value = product._id;
      $('#o-qty').value = Math.max(1, Math.max(5, product.reorderLevel * 2) - product.stock);
      $('#o-cost').value = product.cost || 0;
      $('#o-supplier').focus();
    });
  };
  setPeriod();
})();
