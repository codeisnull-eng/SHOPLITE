import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  fromShop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  toShop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  note: { type: String, trim: true, maxlength: 300, default: '' }
}, { timestamps: true });

schema.index({ fromShop: 1, createdAt: -1 });
schema.index({ toShop: 1, createdAt: -1 });
export default mongoose.model('StockTransfer', schema);
