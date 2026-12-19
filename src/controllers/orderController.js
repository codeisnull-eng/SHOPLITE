import Product from '../models/Product.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import Supplier from '../models/Supplier.js';
import StockBalance from '../models/StockBalance.js';
import ApiError from '../utils/ApiError.js';
import { planOrderReceipt, remainingQuantity } from '../utils/orderReceipt.js';
import { applyStockMovement, resolveShop, withTransaction } from '../services/stockService.js';

export async function listOrders(req, res) {
  const shop = await resolveShop(req.query.shopId);
  await PurchaseOrder.updateMany(
    { shop: shop._id, status: 'draft', expiresAt: { $lte: new Date() } },
    { $set: { status: 'expired' } }
  );
  const filter = req.query.shopId ? { shop: shop._id } : { $or: [{ shop: shop._id }, { shop: { $exists: false } }] };
  if (req.query.status) filter.status = req.query.status;
  const orders = await PurchaseOrder.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: orders.length, data: orders });
}

export async function orderSuggestions(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const products = await Product.find({ isActive: true }).lean();
  const balances = await StockBalance.find({ shop: shop._id }).lean();
  const incoming = await PurchaseOrder.aggregate([
    { $match: { shop: shop._id, $or: [
      { status: { $in: ['ordered', 'partially_received'] } },
      { status: 'draft', $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: null }] }
    ] } },
    { $unwind: '$items' },
    { $group: { _id: '$items.product', quantity: { $sum: { $max: [0, { $subtract: [
      '$items.quantity', { $add: [{ $ifNull: ['$items.receivedQuantity', 0] }, { $ifNull: ['$items.damagedQuantity', 0] }, { $ifNull: ['$items.shortQuantity', 0] }] }
    ] }] } } } }
  ]);
  const stockMap = new Map(balances.map(b => [String(b.product), b.quantity]));
  const incomingMap = new Map(incoming.map(i => [String(i._id), i.quantity]));
  const suggestions = products.flatMap(p => {
    const stock = stockMap.get(String(p._id)) ?? (shop.isDefault ? Number(p.stock || 0) : 0);
    const onOrder = incomingMap.get(String(p._id)) || 0;
    const level = p.reorderLevel ?? 5;
    const target = Math.max(10, level * 2);
    const quantity = Math.max(0, target - stock - onOrder);
    return stock <= level && quantity > 0
      ? [{ productId: p._id, name: p.name, stock, onOrder, reorderLevel: level, target, quantity, unitCost: p.cost || 0 }]
      : [];
  });
  res.json({ success: true, data: suggestions });
}

export async function createOrder(req, res) {
  const { supplier, supplierId, items, notes = '', shopId } = req.body;
  const selectedSupplier = supplierId ? await Supplier.findOne({ _id: supplierId, isActive: true }) : null;
  if (supplierId && !selectedSupplier) throw new ApiError(400, 'Supplier not found.');
  const supplierName = selectedSupplier?.name || (typeof supplier === 'string' ? supplier.trim() : '');
  if (!supplierName || !Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Supplier and at least one item are required.');
  const normalized = new Map();
  for (const line of items) {
    const quantity = Number(line.quantity);
    const unitCost = Number(line.unitCost);
    if (!line.productId || !Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitCost) || unitCost < 0) {
      throw new ApiError(400, 'Each order item needs a product, positive whole quantity and non-negative unit cost.');
    }
    const key = String(line.productId);
    const prior = normalized.get(key);
    normalized.set(key, { quantity: quantity + (prior?.quantity || 0), unitCost });
  }
  const shop = await resolveShop(shopId);
  const products = await Product.find({ _id: { $in: [...normalized.keys()] }, isActive: true });
  if (products.length !== normalized.size) throw new ApiError(400, 'One or more products were not found.');
  const orderItems = products.map((product) => ({
    product: product._id, name: product.name, sku: product.sku,
    ...normalized.get(String(product._id))
  }));
  const totalCost = Number(orderItems.reduce((sum, line) => sum + line.quantity * line.unitCost, 0).toFixed(2));
  const order = await PurchaseOrder.create({
    shop: shop._id, orderNumber: `PO-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    supplier: supplierName, supplierId: selectedSupplier?._id || null, items: orderItems, totalCost, notes
  });
  res.status(201).json({ success: true, data: order });
}

export async function updateOrderStatus(req, res) {
  const { status } = req.body;
  if (!['ordered', 'cancelled'].includes(status)) throw new ApiError(400, 'Status must be ordered or cancelled.');
  const order = await PurchaseOrder.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Purchase order not found.');
  if (order.status === 'draft' && order.expiresAt && order.expiresAt <= new Date()) {
    order.status = 'expired';
    await order.save();
    throw new ApiError(409, 'This purchase order expired after three days without supplier confirmation. Create a new order.');
  }
  if (order.status !== 'draft') throw new ApiError(409, 'Only draft orders can be marked ordered or cancelled.');
  order.status = status;
  if (status === 'ordered') {
    order.expiresAt = null;
    order.confirmedAt = new Date();
    order.confirmationNote = String(req.body.confirmationNote || '').trim().slice(0, 500);
  }
  await order.save();
  res.json({ success: true, data: order });
}

export async function getOrder(req, res) {
  const order = await PurchaseOrder.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Purchase order not found.');
  if (order.status === 'draft' && order.expiresAt && order.expiresAt <= new Date()) {
    order.status = 'expired';
    await order.save();
  }
  res.json({ success: true, data: order });
}

export async function receiveOrder(req, res) {
  const order = await withTransaction(async (session) => {
    const current = await PurchaseOrder.findById(req.params.id).session(session);
    if (!current) throw new ApiError(404, 'Purchase order not found.');
    if (!['ordered', 'partially_received'].includes(current.status)) {
      throw new ApiError(409, 'Only confirmed orders with outstanding items can be received.');
    }
    const shop = current.shop ? await resolveShop(String(current.shop), session) : await resolveShop(req.body.shopId, session);
    const plan = planOrderReceipt(current, req.body || {});
    const receiptLines = [];
    for (const entry of plan) {
      const { line, received, damaged, short, reason } = entry;
      if (received > 0) {
        const product = await Product.findById(line.product).session(session);
        if (!product) throw new ApiError(409, 'Cannot receive missing product ' + line.name + '.');
        await applyStockMovement({
          shop, product, type: 'delivery', delta: received,
          reason: 'Received ' + current.orderNumber, referenceType: 'purchaseOrder', referenceId: current._id, session
        });
        if (line.unitCost > 0) { product.cost = line.unitCost; await product.save({ session }); }
      }
      line.receivedQuantity = Number(line.receivedQuantity || 0) + received;
      line.damagedQuantity = Number(line.damagedQuantity || 0) + damaged;
      line.shortQuantity = Number(line.shortQuantity || 0) + short;
      receiptLines.push({ product: line.product, name: line.name, received, damaged, short, reason });
    }
    const now = new Date();
    current.receipts.push({ receivedAt: now, note: String(req.body?.note || '').trim().slice(0, 500), lines: receiptLines });
    const complete = current.items.every(line => remainingQuantity(line) === 0);
    current.status = complete ? 'received' : 'partially_received';
    if (complete) current.receivedAt = now;
    await current.save({ session });
    return current;
  });
  res.json({ success: true, data: order });
}
