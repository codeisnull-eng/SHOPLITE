import CashUp from '../models/CashUp.js';
import Sale from '../models/Sale.js';
import ApiError from '../utils/ApiError.js';
import { resolveShop } from '../services/stockService.js';
import { dayStart, shiftDate } from '../utils/businessDates.js';

function dateRange(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) ||
      new Date(day).toISOString().slice(0,10) !== day) {
    throw new ApiError(400, 'businessDate must use a valid YYYY-MM-DD date.');
  }
  return { start: dayStart(day), end: dayStart(shiftDate(day,1)) };
}

export async function listCashUps(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const cashUps = await CashUp.find({ shop: shop._id }).sort({ businessDate: -1 }).limit(100);
  res.json({ success: true, count: cashUps.length, data: cashUps });
}

export async function closeCashUp(req, res) {
  const { businessDate, openingFloat = 0, cashIn = 0, cashOut = 0, countedCash, note = '', shopId } = req.body;
  if (!businessDate || countedCash === undefined) throw new ApiError(400, 'businessDate and countedCash are required.');
  const values = [openingFloat, cashIn, cashOut, countedCash].map(Number);
  if (values.some((value) => !Number.isFinite(value) || value < 0)) throw new ApiError(400, 'Cash amounts must be zero or greater.');
  const { start, end } = dateRange(businessDate);
  const shop = await resolveShop(shopId);
  const sales = await Sale.aggregate([
    { $match: { createdAt: { $gte: start, $lt: end }, paymentMethod: 'cash', shop: shop._id } },
    { $group: { _id: null, total: { $sum: '$total' } } }
  ]);
  const cashSales = Number((sales[0]?.total || 0).toFixed(2));
  const [floatAmount, cashInAmount, cashOutAmount, countedAmount] = values;
  const expectedCash = Number((floatAmount + cashSales + cashInAmount - cashOutAmount).toFixed(2));
  const cashUp = await CashUp.create({
    shop: shop._id, businessDate, openingFloat: floatAmount, cashSales, cashIn: cashInAmount, cashOut: cashOutAmount,
    expectedCash, countedCash: countedAmount, variance: Number((countedAmount - expectedCash).toFixed(2)), note
  });
  res.status(201).json({ success: true, data: cashUp });
}
