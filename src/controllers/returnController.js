import Product from '../models/Product.js';
import Return from '../models/Return.js';
import Sale from '../models/Sale.js';
import ApiError from '../utils/ApiError.js';

export async function listReturns(req, res) {
  const returns = await Return.find().populate('sale', 'receiptNumber total').sort({ createdAt: -1 });
  res.json({ success: true, count: returns.length, data: returns });
}

export async function createReturn(req, res) {
  const { saleId, items, reason = '' } = req.body;
  if (!saleId || !Array.isArray(items) || items.length === 0) throw new ApiError(400, 'Sale and at least one return item are required.');
  const sale = await Sale.findById(saleId);
  if (!sale) throw new ApiError(404, 'Sale not found.');

  const returnItems = [];
  const totalsByProduct = new Map();
  for (const requested of items) {
    const quantity = Number(requested.quantity);
    const disposition = requested.disposition;
    if (!Number.isInteger(quantity) || quantity < 1) throw new ApiError(400, 'Return quantity must be a positive whole number.');
    if (!['restock', 'writeOff'].includes(disposition)) throw new ApiError(400, 'Disposition must be restock or writeOff.');
    const soldLine = sale.items.find((line) => String(line.product) === String(requested.productId));
    if (!soldLine) throw new ApiError(400, 'Product is not part of this sale.');
    totalsByProduct.set(String(soldLine.product), (totalsByProduct.get(String(soldLine.product)) || 0) + quantity);
    const discountShare = sale.subtotal > 0 ? (sale.discount * soldLine.unitPrice * quantity) / sale.subtotal : 0;
    const refundAmount = Number((soldLine.unitPrice * quantity - discountShare).toFixed(2));
    returnItems.push({ product: soldLine.product, name: soldLine.name, quantity, disposition, refundAmount });
  }

  for (const soldLine of sale.items) {
    const returnedNow = totalsByProduct.get(String(soldLine.product)) || 0;
    if (soldLine.returnedQuantity + returnedNow > soldLine.quantity) {
      throw new ApiError(409, `Return quantity exceeds the remaining quantity for ${soldLine.name}.`);
    }
    soldLine.returnedQuantity += returnedNow;
  }

  for (const line of returnItems) {
    if (line.disposition === 'restock') {
      const product = await Product.findById(line.product);
      if (product) {
        product.stock += line.quantity;
        await product.save();
      }
    }
  }
  await sale.save();
  const totalRefund = Number(returnItems.reduce((sum, line) => sum + line.refundAmount, 0).toFixed(2));
  const result = await Return.create({ sale: sale._id, items: returnItems, totalRefund, reason });
  res.status(201).json({ success: true, data: result });
}
