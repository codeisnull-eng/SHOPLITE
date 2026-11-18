import Product from '../models/Product.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import ApiError from '../utils/ApiError.js';

export async function listOrders(req, res) {
  const filter = req.query.status ? { status: req.query.status } : {};
  const orders = await PurchaseOrder.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: orders.length, data: orders });
}

export async function createOrder(req, res) {
  const { supplier, items, notes = '' } = req.body;
  if (!supplier?.trim() || !Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Supplier and at least one item are required.');
  const normalized = new Map();
  for (const line of items) {
    const quantity = Number(line.quantity);
    const unitCost = Number(line.unitCost);
    if (!Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitCost) || unitCost < 0) {
      throw new ApiError(400, 'Each order item needs a positive whole quantity and a non-negative unit cost.');
    }
    normalized.set(String(line.productId), { quantity, unitCost });
  }
  const products = await Product.find({ _id: { $in: [...normalized.keys()] }, isActive: true });
  if (products.length !== normalized.size) throw new ApiError(400, 'One or more products were not found.');
  const orderItems = products.map((product) => ({
    product: product._id, name: product.name, sku: product.sku,
    ...normalized.get(String(product._id))
  }));
  const totalCost = Number(orderItems.reduce((sum, line) => sum + line.quantity * line.unitCost, 0).toFixed(2));
  const order = await PurchaseOrder.create({
    orderNumber: `PO-${Date.now()}`, supplier: supplier.trim(), items: orderItems, totalCost, notes
  });
  res.status(201).json({ success: true, data: order });
}

export async function updateOrderStatus(req, res) {
  const { status } = req.body;
  if (!['ordered', 'cancelled'].includes(status)) throw new ApiError(400, 'Status must be ordered or cancelled.');
  const order = await PurchaseOrder.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Purchase order not found.');
  if (order.status !== 'draft') throw new ApiError(409, 'Only draft orders can be marked ordered or cancelled.');
  order.status = status;
  await order.save();
  res.json({ success: true, data: order });
}

export async function receiveOrder(req, res) {
  const order = await PurchaseOrder.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Purchase order not found.');
  if (order.status !== 'ordered') throw new ApiError(409, 'Only ordered purchase orders can be received.');
  for (const line of order.items) {
    const product = await Product.findById(line.product);
    if (product) {
      product.stock += line.quantity;
      if (line.unitCost > 0) product.cost = line.unitCost;
      await product.save();
    }
  }
  order.status = 'received';
  order.receivedAt = new Date();
  await order.save();
  res.json({ success: true, data: order });
}
