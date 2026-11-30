import CashUp from '../models/CashUp.js';
import Product from '../models/Product.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Return from '../models/Return.js';
import Sale from '../models/Sale.js';
import StockBalance from '../models/StockBalance.js';
import { resolveShop } from '../services/stockService.js';

export async function getDashboard(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const [todaySales, productCount, lowStockBalances, pendingOrders, todayReturns, recentSales, latestCashUp] = await Promise.all([
    Sale.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, shop: shop._id } },
      { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$total' } } }
    ]),
    Product.countDocuments({ isActive: true }),
    StockBalance.find({ shop: shop._id }).populate({ path: 'product', match: { isActive: true } }).sort({ quantity: 1 }).limit(100),
    PurchaseOrder.countDocuments({ shop: shop._id, status: { $in: ['draft', 'ordered'] } }),
    Return.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end }, shop: shop._id } },
      { $group: { _id: null, count: { $sum: 1 }, refunds: { $sum: '$totalRefund' } } }
    ]),
    Sale.find({ shop: shop._id }).sort({ createdAt: -1 }).limit(5).select('receiptNumber total paymentMethod createdAt'),
    CashUp.findOne({ shop: shop._id }).sort({ businessDate: -1 })
  ]);

  const lowStock = lowStockBalances
    .filter((balance) => balance.product && balance.quantity <= balance.product.reorderLevel)
    .slice(0, 10)
    .map((balance) => ({ ...balance.product.toObject(), stock: balance.quantity, shop: shop._id }));

  res.json({
    success: true,
    data: {
      date: start.toISOString().slice(0, 10),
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
