import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import ApiError from '../utils/ApiError.js';

export async function listSales(req, res) {
  const sales = await Sale.find().sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 100, 500));
  res.json({ success: true, count: sales.length, data: sales });
}

export async function createSale(req, res) {
  const { items, discount = 0, paymentMethod = 'cash' } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Add at least one item to the sale.');
  if (!['cash', 'card', 'other'].includes(paymentMethod)) throw new ApiError(400, 'Invalid payment method.');
  if (!Number.isFinite(Number(discount)) || Number(discount) < 0) throw new ApiError(400, 'Discount must be zero or greater.');

  const quantities = new Map();
  for (const line of items) {
    const quantity = Number(line.quantity);
    if (!Number.isInteger(quantity) || quantity < 1) throw new ApiError(400, 'Each quantity must be a positive whole number.');
    quantities.set(String(line.productId), (quantities.get(String(line.productId)) || 0) + quantity);
  }

  const products = await Product.find({ _id: { $in: [...quantities.keys()] }, isActive: true });
  if (products.length !== quantities.size) throw new ApiError(400, 'One or more products were not found.');
  for (const product of products) {
    const quantity = quantities.get(String(product._id));
    if (product.stock < quantity) throw new ApiError(409, `Not enough stock for ${product.name}. Available: ${product.stock}.`);
  }

  const saleItems = products.map((product) => {
    const quantity = quantities.get(String(product._id));
    return {
      product: product._id, name: product.name, sku: product.sku, quantity,
      unitPrice: product.price, lineTotal: Number((product.price * quantity).toFixed(2))
    };
  });
  const subtotal = Number(saleItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
  const normalizedDiscount = Number(Number(discount).toFixed(2));
  if (normalizedDiscount > subtotal) throw new ApiError(400, 'Discount cannot exceed the sale subtotal.');

  for (const product of products) {
    product.stock -= quantities.get(String(product._id));
    await product.save();
  }
  const sale = await Sale.create({
    receiptNumber: `SL-${Date.now()}`, items: saleItems, subtotal, discount: normalizedDiscount,
    total: Number((subtotal - normalizedDiscount).toFixed(2)), paymentMethod
  });
  res.status(201).json({ success: true, data: sale });
}

export async function getSale(req, res) {
  const sale = await Sale.findById(req.params.id);
  if (!sale) throw new ApiError(404, 'Sale not found.');
  res.json({ success: true, data: sale });
}
