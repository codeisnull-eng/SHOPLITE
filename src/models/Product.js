import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  sku: { type: String, required: true, trim: true, uppercase: true, unique: true },
  category: { type: String, trim: true, default: 'General' },
  price: { type: Number, required: true, min: 0 },
  cost: { type: Number, min: 0, default: 0 },
  stock: { type: Number, min: 0, default: 0 },
  reorderLevel: { type: Number, min: 0, default: 5 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

productSchema.virtual('isLowStock').get(function isLowStock() {
  return this.stock <= this.reorderLevel;
});
productSchema.set('toJSON', { virtuals: true });

export default mongoose.model('Product', productSchema);
