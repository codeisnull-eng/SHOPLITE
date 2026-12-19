import Product from '../models/Product.js';
import StockBalance from '../models/StockBalance.js';
import ApiError from '../utils/ApiError.js';
import { applyStockMovement, getDefaultShop, getStockQuantity, resolveShop, withTransaction } from '../services/stockService.js';

async function stockForProducts(shop, products) {
  const balances = await StockBalance.find({ shop: shop._id, product: { $in: products.map((p) => p._id) } }).lean();
  const quantities = new Map(balances.map((balance) => [String(balance.product), balance.quantity]));
  return products.map((product) => {
    const item = product.toObject ? product.toObject() : product;
    item.stock = quantities.get(String(product._id)) ?? (shop.isDefault ? Number(product.stock || 0) : 0);
    item.isLowStock = item.stock <= item.reorderLevel;
    return item;
  });
}

export async function listProducts(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const filter = { isActive: true };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.q) {
    const search = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: search }, { sku: search }, { barcode: search }, { category: search }];
  }
  const products = await Product.find(filter).sort({ name: 1 }).lean();
  let data = await stockForProducts(shop, products);
  if (req.query.lowStock === 'true') data = data.filter((product) => product.stock <= product.reorderLevel);
  res.json({ success: true, count: data.length, data, shop: { id: shop._id, name: shop.name } });
}

export async function getProduct(req, res) {
  const product = await Product.findOne({ _id: req.params.id, isActive: true });
  if (!product) throw new ApiError(404, 'Product not found.');
  const stock = await withTransaction(async (session) => {
    const shop = await resolveShop(req.query.shopId, session);
    return getStockQuantity(shop, product, session);
  });
  res.json({ success: true, data: { ...product.toObject(), stock, isLowStock: stock <= product.reorderLevel } });
}

export async function createProduct(req, res) {
  const { name, sku, barcode, category, imageKey, price, taxRate = 0, cost = 0, stock = 0, reorderLevel = 5, shopId } = req.body;
  if (!name?.trim() || !sku?.trim() || price === undefined) throw new ApiError(400, 'Name, SKU, and price are required.');
  const amounts = [price, taxRate, cost, stock, reorderLevel].map(Number);
  if (amounts.some((value) => !Number.isFinite(value) || value < 0) || !Number.isInteger(amounts[3])) {
    throw new ApiError(400, 'Price, tax rate, cost, stock and reorder level must be valid non-negative numbers; stock must be a whole number.');
  }

  const product = await withTransaction(async (session) => {
    const shop = await resolveShop(shopId, session);
    const [created] = await Product.create([{
      name, sku, barcode: barcode?.trim() || undefined, category, imageKey, price: amounts[0], taxRate: amounts[1], cost: amounts[2],
      stock: 0, reorderLevel: amounts[4]
    }], { session });
    if (amounts[3] > 0) {
      await applyStockMovement({ shop, product: created, type: 'opening', delta: amounts[3], reason: 'Initial stock', referenceType: 'manual', session });
    } else {
      await getStockQuantity(shop, created, session);
    }
    return created;
  });
  res.status(201).json({ success: true, data: { ...product.toObject(), stock: amounts[3] }, shopId: shopId || undefined });
}

export async function updateProduct(req, res) {
  if (Object.hasOwn(req.body, 'stock')) throw new ApiError(400, 'Stock cannot be edited here. Use POST /stocks/adjustments with a reason.');
  const allowed = ['name', 'sku', 'barcode', 'category', 'imageKey', 'price', 'taxRate', 'cost', 'reorderLevel'];
  const changes = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (!Object.keys(changes).length) throw new ApiError(400, 'Provide at least one editable product field.');
  for (const key of ['price', 'taxRate', 'cost', 'reorderLevel']) {
    if (changes[key] !== undefined && (!Number.isFinite(Number(changes[key])) || Number(changes[key]) < 0)) {
      throw new ApiError(400, `${key} must be a valid non-negative number.`);
    }
  }
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true }, changes, { new: true, runValidators: true }
  );
  if (!product) throw new ApiError(404, 'Product not found.');
  const shop = req.query.shopId ? await resolveShop(req.query.shopId) : await getDefaultShop();
  const stock = await withTransaction((session) => getStockQuantity(shop, product, session));
  res.json({ success: true, data: { ...product.toObject(), stock } });
}

export async function deactivateProduct(req, res) {
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, isActive: true }, { isActive: false }, { new: true }
  );
  if (!product) throw new ApiError(404, 'Product not found.');
  res.json({ success: true, message: 'Product archived.', data: product });
}
