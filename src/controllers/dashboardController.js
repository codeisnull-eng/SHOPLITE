import CashUp from '../models/CashUp.js';
import Product from '../models/Product.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Return from '../models/Return.js';
import Sale from '../models/Sale.js';
import Shop from '../models/Shop.js';
import StockBalance from '../models/StockBalance.js';
import { resolveShop } from '../services/stockService.js';

import { BUSINESS_TIME_ZONE, dateKey, shiftDate, dayStart } from '../utils/businessDates.js';

export async function getDashboard(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const today = dateKey(new Date());
  const days = Array.from({ length: 7 }, (_, i) => shiftDate(today, i - 6));
  const start = dayStart(today);
  const end = dayStart(shiftDate(today, 1));

  const [todaySales, productCount, lowStockBalances, pendingOrders, todayReturns, recentSales, latestCashUp, shops, trends] = await Promise.all([
    Sale.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, shop: shop._id } },
      { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$total' } } }
    ]),
    Product.countDocuments({ isActive: true }),
    StockBalance.find({ shop: shop._id }).populate({ path: 'product', match: { isActive: true } }).sort({ quantity: 1 }).limit(100),
    PurchaseOrder.countDocuments({ shop: shop._id, status: { $in: ['draft', 'ordered', 'partially_received'] } }),
    Return.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, shop: shop._id } },
      { $group: { _id: null, count: { $sum: 1 }, refunds: { $sum: '$totalRefund' } } }
    ]),
    Sale.find({ shop: shop._id }).sort({ createdAt: -1 }).limit(5).select('receiptNumber total paymentMethod createdAt'),
    CashUp.findOne({ shop: shop._id }).sort({ businessDate: -1 }),
    Shop.find({ isActive: true }).sort({ name: 1 }).select('name'),
    Sale.aggregate([
      { $match: { createdAt: { $gte: dayStart(days[0]), $lt: end } } },
      { $group: {
        _id: { shop: '$shop', day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: BUSINESS_TIME_ZONE } } },
        revenue: { $sum: '$total' }, count: { $sum: 1 }
      } }
    ])
  ]);

  const lowStock = lowStockBalances
    .filter((balance) => balance.product && balance.quantity <= balance.product.reorderLevel)
    .slice(0, 10)
    .map((balance) => ({ ...balance.product.toObject(), stock: balance.quantity, shop: shop._id }));

  res.json({
    success: true,
    data: {
      date: today,
      analytics: {
        daily: days.map(day => {
          const row = trends.find(t => String(t._id.shop) === String(shop._id) && t._id.day === day);
          return { day, revenue: Number((row?.revenue || 0).toFixed(2)), count: row?.count || 0 };
        }),
        branches: shops.map(branch => {
          const row = trends.find(t => String(t._id.shop) === String(branch._id) && t._id.day === today);
          return { id: branch._id, name: branch.name, revenue: Number((row?.revenue || 0).toFixed(2)), count: row?.count || 0 };
        })
      },
      today: {
        salesCount: todaySales[0]?.count || 0,
        revenue: Number((todaySales[0]?.revenue || 0).toFixed(2)),
        returnsCount: todayReturns[0]?.count || 0,
        refunds: Number((todayReturns[0]?.refunds || 0).toFixed(2))
      },
      productCount,
      lowStock,
      pendingOrders,
      recentSales,
      latestCashUp
    }
  });
}
