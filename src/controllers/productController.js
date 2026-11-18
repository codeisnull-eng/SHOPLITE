import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';

export async function listProducts(req, res) {
  const filter = { isActive: true };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.lowStock === 'true') filter.$expr = { $lte: ['$stock', '$reorderLevel'] };
  if (req.query.q) {
    const search = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: search }, { sku: search }, { category: search }];
  }
  const products = await Product.find(filter).sort({ name: 1 });
  res.json({ success: true, count: products.length, data: products });
}

export async function getProduct(req, res) {
  const product = await Product.findOne({ _id: req.params.id, isActive: true });
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ success: true, data: product });
}

export async function createProduct(req, res) {
  const { name, sku, price, cost, stock, reorderLevel, category } = req.body;
  if (!name || !sku || price === undefined) throw new ApiError(400, 'Name, SKU, and price are required.');
  if (Number(price) < 0 || Number(stock ?? 0) < 0) throw new ApiError(400, 'Price and stock cannot be negative.');
  const product = await Product.create({ name, sku, price, cost, stock, reorderLevel, category });
  res.status(201).json({ success: true, data: product });
}

export async function updateProduct(req, res) {
  const allowed = ['name', 'sku', 'category', 'price', 'cost', 'stock', 'reorderLevel'];
  const changes = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (!Object.keys(changes).length) throw new ApiError(400, 'Provide at least one editable product field.');
  if (['price', 'cost', 'stock', 'reorderLevel'].some((key) => changes[key] !== undefined && Number(changes[key]) < 0)) {
    throw new ApiError(400, 'Price, cost, stock, and reorder level cannot be negative.');
  }
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true }, changes, { new: true, runValidators: true }
  );
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ success: true, data: product });
}

export async function deactivateProduct(req, res) {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true }, { isActive: false }, { new: true }
  );
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ success: true, message: 'Product archived.', data: product });
}
