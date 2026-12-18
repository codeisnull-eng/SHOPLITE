import Supplier from '../models/Supplier.js';
import ApiError from '../utils/ApiError.js';

export async function listSuppliers(req, res) {
  const data = await Supplier.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, count: data.length, data });
}

export async function createSupplier(req, res) {
  const { name, email = '', phone = '', address = '' } = req.body;
  if (typeof name !== 'string' || !name.trim()) throw new ApiError(400, 'Supplier name is required.');
  const data = await Supplier.create({ name, email, phone, address });
  res.status(201).json({ success: true, data });
}

export async function updateSupplier(req, res) {
  const changes = Object.fromEntries(Object.entries(req.body).filter(([key]) => ['name', 'email', 'phone', 'address'].includes(key)));
  if (!Object.keys(changes).length) throw new ApiError(400, 'Provide at least one supplier field.');
  const data = await Supplier.findOneAndUpdate({ _id: req.params.id, isActive: true }, changes, { new: true, runValidators: true });
  if (!data) throw new ApiError(404, 'Supplier not found.');
  res.json({ success: true, data });
}

export async function archiveSupplier(req, res) {
  const data = await Supplier.findOneAndUpdate({ _id: req.params.id, isActive: true }, { isActive: false }, { new: true });
  if (!data) throw new ApiError(404, 'Supplier not found.');
  res.json({ success: true, data });
}
