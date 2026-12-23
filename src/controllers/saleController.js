import { randomUUID } from 'node:crypto';
import Product from '../models/Product.js';
import Sale from '../models/Sale.js';
import ApiError from '../utils/ApiError.js';
import { calculateSaleAmounts } from '../utils/saleAmounts.js';
import { dayStart, shiftDate } from '../utils/businessDates.js';
import { applyStockMovement, getStockQuantity, resolveShop, withTransaction } from '../services/stockService.js';

export async function listSales(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const filter = req.query.shopId ? { shop: shop._id } : { $or: [{ shop: shop._id }, { shop: { $exists: false } }] };
  if (req.query.receipt) {
    const receipt = String(req.query.receipt).trim();
    if (!/^[a-z0-9-]{1,100}$/i.test(receipt)) throw new ApiError(400, 'Enter a valid receipt number.');
    filter.receiptNumber = { $regex: receipt, $options: 'i' };
  }
  function validDay(value) {
    const key = String(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(Date.parse(key)) && new Date(key).toISOString().slice(0, 10) === key;
  }
  if (req.query.from || req.query.to) {
    const { from, to } = req.query;
    if ((from && !validDay(from)) || (to && !validDay(to)) || (from && to && from > to)) throw new ApiError(400, 'Enter a valid date range.');
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = dayStart(from);
    if (to) filter.createdAt.$lt = dayStart(shiftDate(to, 1));
  }
  const limit = Math.min(Math.max(Math.floor(Number(req.query.limit) || 100), 1), 500);
  const page = Math.max(Math.floor(Number(req.query.page) || 1), 1);
  const sales = await Sale.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit);
  res.json({ success: true, count: sales.length, page, hasMore: sales.length === limit, data: sales });
}

export async function createSale(req, res) {
  const { items, discount = 0, paymentMethod = 'cash', paymentReference = '', cashReceived, shopId } = req.body;
  if (!Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Add at least one item to the sale.');
  if (!['cash', 'card', 'other'].includes(paymentMethod)) throw new ApiError(400, 'Invalid payment method.');
  const reference = typeof paymentReference === 'string' ? paymentReference.trim() : '';
  if (reference.length > 40) throw new ApiError(400, 'Payment reference must be at most 40 characters.');
  const discountValue = Number(discount);
  if (!Number.isFinite(discountValue) || discountValue < 0) throw new ApiError(400, 'Discount must be zero or greater.');

  const sale = await withTransaction(async (session) => {
    const shop = await resolveShop(shopId, session);
    const quantities = new Map();
    for (const line of items) {
      const quantity = Number(line.quantity);
      if (!line.productId || !Number.isInteger(quantity) || quantity < 1) throw new ApiError(400, 'Each sale line needs a productId and a positive whole quantity.');
      quantities.set(String(line.productId), (quantities.get(String(line.productId)) || 0) + quantity);
    }

    const products = await Product.find({ _id: { $in: [...quantities.keys()] }, isActive: true }).session(session);
    if (products.length !== quantities.size) throw new ApiError(400, 'One or more products were not found.');
    for (const product of products) {
      const available = await getStockQuantity(shop, product, session);
      const requested = quantities.get(String(product._id));
      if (available < requested) throw new ApiError(409, `Not enough stock for ${product.name}. Available: ${available}.`);
    }

    const saleItems = products.map((product) => {
      const quantity = quantities.get(String(product._id));
      return {
        product: product._id, name: product.name, sku: product.sku, quantity,
        unitPrice: product.price, taxRate: product.taxRate || 0, lineTotal: Math.round((product.price * quantity + Number.EPSILON) * 100) / 100
      };
    });
    const subtotal = Number(saleItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));
    const normalizedDiscount = Number(discountValue.toFixed(2));
    if (normalizedDiscount > subtotal) throw new ApiError(400, 'Discount cannot exceed the sale subtotal.');

    const amounts = calculateSaleAmounts(saleItems, normalizedDiscount);
    const { total } = amounts;
    let received = null, changeDue = null;
    if (paymentMethod === 'cash') {
      received = cashReceived == null ? total : Number(cashReceived);
      if (!Number.isFinite(received) || received < total || Math.abs(received * 100 - Math.round(received * 100)) > 0.00001) {
        throw new ApiError(400, 'Cash received must cover the total and use at most two decimal places.');
      }
      changeDue = Number((received - total).toFixed(2));
    }
    const [created] = await Sale.create([{
      shop: shop._id, branchName: shop.name,
      receiptNumber: `SL-${Date.now()}-${randomUUID().slice(0, 6)}`,
      items: amounts.items, subtotal, discount: normalizedDiscount, taxTotal: amounts.taxTotal,
      total, cashReceived: received, changeDue, paymentMethod, paymentReference: paymentMethod === 'card' ? reference : ''
    }], { session });
    for (const product of products) {
      await applyStockMovement({
        shop, product, type: 'sale', delta: -quantities.get(String(product._id)),
        reason: `Sale ${created.receiptNumber}`, referenceType: 'sale', referenceId: created._id, session
      });
    }
    return created;
  });
  res.status(201).json({ success: true, data: sale });
}

export async function getSale(req, res) {
  const shop = req.query.shopId ? await resolveShop(req.query.shopId) : null;
  const filter = shop ? { _id: req.params.id, shop: shop._id } : { _id: req.params.id };
  const sale = await Sale.findOne(filter);
  if (!sale) throw new ApiError(404, 'Sale not found.');
  res.json({ success: true, data: sale });
}
