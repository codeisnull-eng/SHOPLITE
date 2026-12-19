import { makeSpreadsheet } from '../utils/spreadsheet.js';
import Sale from '../models/Sale.js';
import Return from '../models/Return.js';
import Shop from '../models/Shop.js';
import ApiError from '../utils/ApiError.js';
import { resolveShop } from '../services/stockService.js';
import { BUSINESS_TIME_ZONE, dateKey, shiftDate, dayStart } from '../utils/businessDates.js';

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(value + 'T12:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
async function reportFilter(query) {
  const to = query.to || dateKey();
  if (!validDate(to)) throw new ApiError(400, 'Choose a valid end date.');
  const from = query.from || shiftDate(to, -6);
  if (!validDate(from) || !validDate(to) || from > to ||
      (new Date(to) - new Date(from)) / 86400000 > 365) {
    throw new ApiError(400, 'Choose a valid date range of up to 366 days.');
  }
  const match = { createdAt: { $gte: dayStart(from), $lt: dayStart(shiftDate(to, 1)) } };
  if (query.scope !== 'all') {
    const shop = await resolveShop(query.shopId);
    match.shop = shop._id;
  }
  return { from, to, match };
}
const rounded = value => Number((value || 0).toFixed(2));

export async function salesReport(req, res) {
  const { from, to, match } = await reportFilter(req.query);
  const [facets, refunds, shops, recent] = await Promise.all([
    Sale.aggregate([
      { $match: match },
      { $facet: {
        summary: [{ $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$total' } } }],
        daily: [
          { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: BUSINESS_TIME_ZONE } }, count: { $sum: 1 }, revenue: { $sum: '$total' } } },
          { $sort: { _id: 1 } }
        ],
        branches: [{ $group: { _id: '$shop', count: { $sum: 1 }, revenue: { $sum: '$total' } } }],
        products: [
          { $unwind: '$items' },
          { $group: { _id: '$items.product', name: { $first: '$items.name' }, quantity: { $sum: '$items.quantity' }, revenue: { $sum: '$items.lineTotal' } } },
          { $sort: { quantity: -1, name: 1 } }, { $limit: 10 }
        ]
      } }
    ]),
    Return.aggregate([{ $match: match }, { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$totalRefund' } } }]),
    Shop.find({ isActive: true }).select('name').lean(),
    Sale.find(match).sort({ createdAt: -1 }).limit(100).populate('shop', 'name').lean()
  ]);
  const data = facets[0] || {};
  const shopNames = new Map(shops.map(s => [String(s._id), s.name]));
  const dailyMap = new Map((data.daily || []).map(d => [d._id, d]));
  const daily = [];
  for (let day = from; day <= to; day = shiftDate(day, 1)) {
    const row = dailyMap.get(day);
    daily.push({ day, count: row?.count || 0, revenue: rounded(row?.revenue) });
  }
  const summary = data.summary?.[0] || {};
  const revenue = rounded(summary.revenue);
  const refundAmount = rounded(refunds[0]?.amount);
  res.json({ success: true, data: {
    from, to, timeZone: BUSINESS_TIME_ZONE,
    summary: { count: summary.count || 0, revenue, returnsCount: refunds[0]?.count || 0, refunds: refundAmount, net: rounded(revenue - refundAmount) },
    daily,
    branches: (data.branches || []).map(b => ({ name: shopNames.get(String(b._id)) || 'Unknown branch', count: b.count, revenue: rounded(b.revenue) })),
    products: (data.products || []).map(p => ({ name: p.name, quantity: p.quantity, revenue: rounded(p.revenue) })),
    recent: recent.map(s => ({ receiptNumber: s.receiptNumber, createdAt: s.createdAt, branch: s.shop?.name || 'Unknown branch', paymentMethod: s.paymentMethod, total: s.total }))
  } });
}

export async function exportSalesReport(req, res) {
  const { from, to, match } = await reportFilter(req.query);
  const sales = await Sale.find(match).sort({ createdAt: 1 }).limit(20001).populate('shop', 'name').lean();
  if (sales.length > 20000) throw new ApiError(400, 'Choose a shorter period to export up to 20,000 sales.');
  const ar = req.query.lang === 'ar';
  const labels = ar
    ? ['المبيعات','الفاتورة','التاريخ','الفرع','طريقة الدفع','الإجمالي','الخصم','عدد القطع']
    : ['Sales','Receipt','Date','Branch','Payment method','Total','Discount','Items'];
  const format = new Intl.DateTimeFormat(ar ? 'ar-JO' : 'en-GB', { timeZone: BUSINESS_TIME_ZONE, dateStyle: 'short', timeStyle: 'short' });
  const payment = { cash: 'نقدي', card: 'بطاقة', other: 'أخرى' };
  const rows = [labels.slice(1), ...sales.map(sale => [
    sale.receiptNumber, format.format(new Date(sale.createdAt)), sale.shop?.name || '',
    ar ? (payment[sale.paymentMethod] || sale.paymentMethod) : sale.paymentMethod,
    sale.total, sale.discount || 0, (sale.items || []).reduce((n, i) => n + i.quantity, 0)
  ])];
  const file = makeSpreadsheet(labels[0], rows, ar);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="shoplite-sales-${from}-${to}.xlsx"`);
  res.send(Buffer.from(file));
}
