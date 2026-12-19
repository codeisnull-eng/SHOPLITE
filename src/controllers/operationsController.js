import Product from '../models/Product.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Sale from '../models/Sale.js';
import Shop from '../models/Shop.js';
import StockBalance from '../models/StockBalance.js';
import StockTransfer from '../models/StockTransfer.js';
import StockMovement from '../models/StockMovement.js';
import { invoiceDifferences, saleMovementDifferences } from '../utils/invoiceChecks.js';
import ApiError from '../utils/ApiError.js';
import { applyStockMovement, resolveShop, withTransaction } from '../services/stockService.js';
import { dateKey, dayStart, shiftDate } from '../utils/businessDates.js';

export async function createTransfer(req, res) {
  const { fromShopId, toShopId, productId, quantity, note = '' } = req.body;
  const amount = Number(quantity);
  if (!fromShopId || !toShopId || !productId || String(fromShopId) === String(toShopId) ||
      !Number.isInteger(amount) || amount < 1 || amount > 1000000 ||
      typeof note !== 'string' || note.length > 300) {
    throw new ApiError(400, 'Choose two different branches, a product and a positive whole quantity.');
  }
  const transfer = await withTransaction(async session => {
    const from = await resolveShop(fromShopId, session);
    const to = await resolveShop(toShopId, session);
    const product = await Product.findOne({ _id: productId, isActive: true }).session(session);
    if (!product) throw new ApiError(404, 'Product not found.');
    const [record] = await StockTransfer.create([{
      fromShop: from._id, toShop: to._id, product: product._id, quantity: amount, note: note.trim()
    }], { session });
    const common = { product, referenceType: 'transfer', referenceId: record._id, session };
    await applyStockMovement({ ...common, shop: from, type: 'transferOut', delta: -amount, reason: 'Transfer to ' + to.name });
    await applyStockMovement({ ...common, shop: to, type: 'transferIn', delta: amount, reason: 'Transfer from ' + from.name });
    return record;
  });
  res.status(201).json({ success: true, data: transfer });
}

export async function listTransfers(req, res) {
  const filter = {};
  if (req.query.shopId) {
    const shop = await resolveShop(req.query.shopId);
    filter.$or = [{ fromShop: shop._id }, { toShop: shop._id }];
  }
  const data = await StockTransfer.find(filter).populate('fromShop', 'name').populate('toShop', 'name')
    .populate('product', 'name').sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data });
}

export async function getInsights(req, res) {
  const day = dateKey();
  const shops = await Shop.find({ isActive: true }).lean();
  const products = await Product.find({ isActive: true }).lean();
  const balances = await StockBalance.find({ shop: { $in: shops.map(s => s._id) } }).lean();
  const byPair = new Map(balances.map(b => [String(b.shop) + ':' + String(b.product), b.quantity]));
  const alerts = [];
  for (const shop of shops) {
    const low = products.filter(p => (byPair.get(String(shop._id) + ':' + String(p._id)) ??
      (shop.isDefault ? Number(p.stock || 0) : 0)) <= (p.reorderLevel ?? 5));
    if (low.length) alerts.push({ kind: 'lowStock', shopId: shop._id, branch: shop.name, count: low.length,
      examples: low.slice(0, 3).map(p => p.name) });
  }
  const soon = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const orders = await PurchaseOrder.find({ status: 'draft', expiresAt: { $gt: new Date(), $lte: soon } })
    .select('shop orderNumber expiresAt').lean();
  for (const order of orders) {
    alerts.push({ kind: 'expiringOrder', shopId: order.shop, branch: shops.find(s => String(s._id) === String(order.shop))?.name,
      orderNumber: order.orderNumber, expiresAt: order.expiresAt });
  }
  const sales = await Sale.find({ createdAt: { $gte: dayStart(day), $lt: dayStart(shiftDate(day, 1)) } })
    .select('shop receiptNumber items subtotal discount total paymentMethod cashReceived changeDue').lean();
  const movements = await StockMovement.find({ referenceType: 'sale', referenceId: { $in: sales.map(s => s._id) } }).lean();
  const bySale = new Map();
  for (const movement of movements) {
    const id = String(movement.referenceId);
    if (!bySale.has(id)) bySale.set(id, []);
    bySale.get(id).push(movement);
  }
  const mismatches = sales.filter(sale => invoiceDifferences(sale) || saleMovementDifferences(sale, bySale.get(String(sale._id))));
  for (const sale of mismatches) {
    alerts.push({ kind: 'invoiceMismatch', shopId: sale.shop, branch: shops.find(s => String(s._id) === String(sale.shop))?.name,
      receiptNumber: sale.receiptNumber });
  }
  res.json({ success: true, data: { day, checkedSales: sales.length, mismatchCount: mismatches.length, alerts } });
}
