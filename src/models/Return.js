import mongoose from 'mongoose';

const returnItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  disposition: { type: String, enum: ['restock', 'writeOff'], required: true },
  refundAmount: { type: Number, required: true, min: 0 }
}, { _id: false });

const returnSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  sale: { type: mongoose.Schema.Types.ObjectId, ref: 'Sale', required: true },
  items: { type: [returnItemSchema], required: true },
  totalRefund: { type: Number, required: true, min: 0 },
  reason: { type: String, trim: true, default: '' }
}, { timestamps: true });

export default mongoose.model('Return', returnSchema);
