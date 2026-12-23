import mongoose from 'mongoose';

const saleItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  returnedQuantity: { type: Number, default: 0, min: 0 },
  unitPrice: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 },
  taxRate: { type: Number, min: 0, max: 100 },
  taxAmount: { type: Number, min: 0 },
  discountAmount: { type: Number, min: 0 }
}, { _id: false });

const saleSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  receiptNumber: { type: String, required: true, unique: true },
  branchName: { type: String, default: '' },
  items: { type: [saleItemSchema], required: true },
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  total: { type: Number, required: true, min: 0 },
  taxTotal: { type: Number, min: 0, default: 0 },
  paymentMethod: { type: String, enum: ['cash', 'card', 'other'], default: 'cash' },
  cashReceived: { type: Number, min: 0, default: null },
  changeDue: { type: Number, min: 0, default: null },
  paymentReference: { type: String, trim: true, maxlength: 40, default: '' },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

export default mongoose.model('Sale', saleSchema);
