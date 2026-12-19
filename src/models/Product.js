import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, trim: true, uppercase: true, unique: true },
  barcode: { type: String, trim: true, sparse: true, unique: true },
  category: { type: String, trim: true, default: 'General' },
  imageKey: { type: String, enum: ['milk', 'coffee', 'bread', 'juice', 'rice', 'apples'], default: null },
  price: { type: Number, required: true, min: 0 },
  taxRate: { type: Number, min: 0, max: 100, default: 0 },
  cost: { type: Number, min: 0, default: 0 },
  // Compatibility cache for the default shop only; StockBalance is authoritative.
  stock: { type: Number, min: 0, default: 0 },
  reorderLevel: { type: Number, min: 0, default: 5 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

productSchema.virtual('isLowStock').get(function isLowStock() {
  return this.stock <= this.reorderLevel;
});
productSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Product', productSchema);
