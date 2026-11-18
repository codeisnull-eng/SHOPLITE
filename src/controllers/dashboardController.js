import CashUp from '../models/CashUp.js';
import Product from '../models/Product.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Return from '../models/Return.js';
import Sale from '../models/Sale.js';

export async function getDashboard(req, res) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);

  const [todaySales, productCount, lowStock, pendingOrders, todayReturns, recentSales, latestCashUp] = await Promise.all([
    Sale.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: null, count: { $sum: 1 }, revenue: { $sum: '$total' } } }
    ]),
    Product.countDocuments({ isActive: true }),
    Product.find({ isActive: true, $expr: { $lte: ['$stock', '$reorderLevel'] } }).sort({ stock: 1 }).limit(10),
    PurchaseOrder.countDocuments({ status: { $in: ['draft', 'ordered'] } }),
    Return.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      { $group: { _id: null, count: { $sum: 1 }, refunds: { $sum: '$totalRefund' } } }
    ]),
    Sale.find().sort({ createdAt: -1 }).limit(5).select('receiptNumber total paymentMethod createdAt'),
    CashUp.findOne().sort({ businessDate: -1 })
  ]);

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
