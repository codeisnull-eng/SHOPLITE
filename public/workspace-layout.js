(() => {
  const icons = {
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    branches: '<path d="M3 10l2-6h14l2 6M4 10v10h16V10M3 10c0 3 4 4 5 1 1 3 4 3 4 0 1 3 4 3 5 0 2 3 4 2 4-1M9 20v-6h6v6"/>',
    staff: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5"/>',
    products: '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7Zm0 0 9 5 9-5M12 12v9"/>',
    pos: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 9h4"/>',
    sales: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3ZM9 8h6M9 12h6"/>',
    transfers: '<path d="M3 8h16l-4-4M19 8l-4 4M21 16H5l4-4M5 16l4 4"/>',
    returns: '<path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 12"/>',
    inventory: '<path d="M3 8h18v12H3zM5 8l2-5h10l2 5M8 12v4M12 12v4M16 12v4"/>',
    forecast: '<path d="M3 20h18M4 15l5-5 4 3 7-9M16 4h4v4"/>',
    reports: '<path d="M4 20h16M7 16v-5M12 16V5M17 16V8"/>',
    orders: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6"/>',
    suppliers: '<path d="M3 7h11v10H3zM14 11h4l3 3v3h-7M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/>',
    guide: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    revenue: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>'
  };
  const svg = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[key] + '</svg>';
  document.querySelectorAll('.nav button[data-page]').forEach(button => {
    const key = button.dataset.page;
    const icon = button.querySelector('.icon');
    if (icon && icons[key]) { icon.innerHTML = svg(key); icon.setAttribute('aria-hidden','true'); }
  });
  document.querySelectorAll('.quick-nav [data-go]').forEach(button => {
    const icon = button.querySelector('span');
    if (icon && icons[button.dataset.go]) icon.innerHTML = svg(button.dataset.go);
  });
  ['sales','revenue','products','orders'].forEach((key,index) => {
    const card = document.querySelectorAll('#page-dashboard .stats .card')[index];
    if (!card) return;
    const symbol = document.createElement('span');
    symbol.className = 'stat-symbol';
    symbol.setAttribute('aria-hidden','true');
    symbol.innerHTML = svg(key);
    card.appendChild(symbol);
  });
})();
