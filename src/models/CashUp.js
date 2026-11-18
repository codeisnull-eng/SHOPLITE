import mongoose from 'mongoose';

const cashUpSchema = new mongoose.Schema({
  businessDate: { type: String, required: true, unique: true },
  openingFloat: { type: Number, min: 0, default: 0 },
  cashSales: { type: Number, min: 0, required: true },
  cashIn: { type: Number, min: 0, default: 0 },
  cashOut: { type: Number, min: 0, default: 0 },
  expectedCash: { type: Number, required: true },
  countedCash: { type: Number, min: 0, required: true },
  variance: { type: Number, required: true },
  note: { type: String, trim: true, default: '' },
  closedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('CashUp', cashUpSchema);
