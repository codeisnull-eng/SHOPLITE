import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitCost: { type: Number, required: true, min: 0 },
  receivedQuantity: { type: Number, min: 0, default: 0 },
  damagedQuantity: { type: Number, min: 0, default: 0 },
  shortQuantity: { type: Number, min: 0, default: 0 }
}, { _id: false });

const purchaseOrderSchema = new mongoose.Schema({
  shop: { type: mongoose.Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  orderNumber: { type: String, required: true, unique: true },
  supplier: { type: String, required: true, trim: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', default: null },
  status: { type: String, enum: ['draft', 'ordered', 'partially_received', 'received', 'cancelled', 'expired'], default: 'draft' },
  expiresAt: { type: Date, default: null, index: true },
  items: { type: [orderItemSchema], required: true },
  totalCost: { type: Number, required: true, min: 0 },
  notes: { type: String, trim: true, default: '' },
  confirmedAt: { type: Date, default: null },
  confirmationNote: { type: String, trim: true, default: '' },
  receipts: [{
    receivedAt: { type: Date, required: true },
    note: { type: String, trim: true, default: '' },
    lines: [{
      product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
      name: String, received: Number, damaged: Number, short: Number, reason: String
    }]
  }],
  receivedAt: { type: Date, default: null }
}, { timestamps: true });

purchaseOrderSchema.index({ status: 1, createdAt: 1 });

export default mongoose.model('PurchaseOrder', purchaseOrderSchema);
