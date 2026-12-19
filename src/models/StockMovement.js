import mongoose from 'mongoose';

const stockMovementSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, immutable: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, immutable: true },
  type: { type: String, enum: ['opening', 'sale', 'return', 'delivery', 'adjustment', 'transferIn', 'transferOut'], required: true, immutable: true },
  delta: { type: Number, required: true, validate: (value) => Number.isInteger(value) && value !== 0, immutable: true },
  reason: { type: String, trim: true, default: '', immutable: true },
  referenceType: { type: String, enum: ['sale', 'return', 'purchaseOrder', 'manual', 'migration', 'transfer'], default: 'manual', immutable: true },
  referenceId: { type: mongoose.Schema.Types.ObjectId, immutable: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', immutable: true }
}, { timestamps: { createdAt: true, updatedAt: false } });

stockMovementSchema.index({ shop: 1, product: 1, createdAt: -1 });
stockMovementSchema.index({ referenceType: 1, referenceId: 1 });

export default mongoose.model('StockMovement', stockMovementSchema);
