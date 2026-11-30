import mongoose from 'mongoose';

const stockBalanceSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, min: 0, required: true, default: 0 }
}, { timestamps: true });

stockBalanceSchema.index({ shop: 1, product: 1 }, { unique: true });

export default mongoose.model('StockBalance', stockBalanceSchema);
