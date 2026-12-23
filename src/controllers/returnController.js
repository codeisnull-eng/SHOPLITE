import Product from '../models/Product.js';
import Return from '../models/Return.js';
import Sale from '../models/Sale.js';
import ApiError from '../utils/ApiError.js';
import { refundForQuantity } from '../utils/saleAmounts.js';
import { applyStockMovement, resolveShop, withTransaction } from '../services/stockService.js';

export async function listReturns(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const filter = req.query.shopId ? { shop: shop._id } : { $or: [{ shop: shop._id }, { shop: { $exists: false } }] };
  const returns = await Return.find(filter).populate('sale', 'receiptNumber total').sort({ createdAt: -1 });
  res.json({ success: true, count: returns.length, data: returns });
}

export async function createReturn(req, res) {
  const { saleId, items, reason = '', shopId } = req.body;
  if (!saleId || !Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Sale and at least one return item are required.');

  const result = await withTransaction(async (session) => {
    const sale = await Sale.findById(saleId).session(session);
    if (!sale) throw new ApiError(404, 'Sale not found.');
    const shop = sale.shop ? await resolveShop(String(sale.shop), session) : await resolveShop(shopId, session);
    if (shopId && String(shop._id) !== String(shopId)) throw new ApiError(400, 'The sale belongs to a different shop.');

    const returnItems = [];
    const totalsByProduct = new Map();
    for (const requested of items) {
      const quantity = Number(requested.quantity);
      const disposition = requested.disposition;
      if (!Number.isInteger(quantity) || quantity < 1) throw new ApiError(400, 'Return quantity must be a positive whole number.');
      if (!['restock', 'writeOff'].includes(disposition)) throw new ApiError(400, 'Disposition must be restock or writeOff.');
      const soldLine = sale.items.find((line) => String(line.product) === String(requested.productId));
      if (!soldLine) throw new ApiError(400, 'Product is not part of this sale.');
      const key = String(soldLine.product);
      if (totalsByProduct.has(key)) throw new ApiError(400, 'Duplicate return product.');
      totalsByProduct.set(key, quantity);
      if (Number(soldLine.returnedQuantity || 0) + quantity > soldLine.quantity) {
        throw new ApiError(409, 'Return quantity exceeds the remaining quantity for ' + soldLine.name + '.');
      }
      const refundAmount = refundForQuantity(sale, soldLine, quantity);
      returnItems.push({ product: soldLine.product, name: soldLine.name, quantity, disposition, refundAmount });
    }

    for (const soldLine of sale.items) {
      const returnedNow = totalsByProduct.get(String(soldLine.product)) || 0;
      if (Number(soldLine.returnedQuantity || 0) + returnedNow > soldLine.quantity) {
        throw new ApiError(409, `Return quantity exceeds the remaining quantity for ${soldLine.name}.`);
      }
      soldLine.returnedQuantity = Number(soldLine.returnedQuantity || 0) + returnedNow;
    }

    const totalRefund = Number(returnItems.reduce((sum, line) => sum + line.refundAmount, 0).toFixed(2));
    const [created] = await Return.create([{ shop: shop._id, sale: sale._id, items: returnItems, totalRefund, reason }], { session });
    for (const line of returnItems) {
      if (line.disposition !== 'restock') continue;
      const product = await Product.findById(line.product).session(session);
      if (!product) throw new ApiError(409, `Cannot restock missing product ${line.name}.`);
      await applyStockMovement({
        shop, product, type: 'return', delta: line.quantity,
        reason: reason.trim() || `Return against ${sale.receiptNumber}`,
        referenceType: 'return', referenceId: created._id, session
      });
    }
    await sale.save({ session });
    return created;
  });
  res.status(201).json({ success: true, data: result });
}
