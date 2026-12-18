import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import StockBalance from '../models/StockBalance.js';
import StockMovement from '../models/StockMovement.js';
import ApiError from '../utils/ApiError.js';
import { adjustStock, ensureInitialBranches, getDefaultShop, getStockQuantity, resolveShop, withTransaction } from '../services/stockService.js';

export async function listStock(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const filter = { shop: shop._id };
  if (req.query.productId) filter.product = req.query.productId;
  const balances = await StockBalance.find(filter).populate('product', 'name sku barcode category reorderLevel isActive').sort({ updatedAt: -1 });
  const data = balances.map((balance) => ({
    shopId: shop._id, product: balance.product, quantity: balance.quantity,
    isLowStock: balance.product ? balance.quantity <= balance.product.reorderLevel : false,
    updatedAt: balance.updatedAt
  }));
  res.json({ success: true, count: data.length, shop: { id: shop._id, name: shop.name }, data });
}

export async function listMovements(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const filter = { shop: shop._id };
  if (req.query.productId) filter.product = req.query.productId;
  if (req.query.type) filter.type = req.query.type;
  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
  const movements = await StockMovement.find(filter).populate('product', 'name sku').sort({ createdAt: -1 }).limit(limit);
  res.json({ success: true, count: movements.length, data: movements });
}

export async function createAdjustment(req, res) {
  const { shopId, productId, countedQuantity, reason } = req.body;
  if (!productId || countedQuantity === undefined) throw new ApiError(400, 'productId and countedQuantity are required.');
  const result = await withTransaction(async (session) => {
    const [shop, product] = await Promise.all([
      resolveShop(shopId, session),
      Product.findOne({ _id: productId, isActive: true }).session(session)
    ]);
    if (!product) throw new ApiError(404, 'Product not found.');
    const quantity = Number(countedQuantity);
    if (!Number.isInteger(quantity)) throw new ApiError(400, 'countedQuantity must be a whole number.');
    return { shop, product, ...(await adjustStock({ shop, product, countedQuantity: quantity, reason, session })) };
  });
  res.status(201).json({ success: true, shop: { id: result.shop._id, name: result.shop.name }, data: {
    productId: result.product._id, quantity: result.quantity, movement: result.movement
  } });
}

export async function reconcileStock(req, res) {
  const shop = await resolveShop(req.query.shopId);
  const report = await withTransaction(async (session) => {
    const products = await Product.find({ isActive: true }).session(session);
    for (const product of products) await getStockQuantity(shop, product, session);
    const [balances, movements] = await Promise.all([
      StockBalance.find({ shop: shop._id, product: { $in: products.map((product) => product._id) } }).session(session).lean(),
      StockMovement.aggregate([
        { $match: { shop: shop._id, product: { $in: products.map((product) => product._id) } } },
        { $group: { _id: '$product', quantity: { $sum: '$delta' } } }
      ]).session(session)
    ]);
    const balanceByProduct = new Map(balances.map((balance) => [String(balance.product), balance.quantity]));
    const ledgerByProduct = new Map(movements.map((movement) => [String(movement._id), movement.quantity]));
    const discrepancies = products.flatMap((product) => {
      const balance = balanceByProduct.get(String(product._id)) || 0;
      const ledger = ledgerByProduct.get(String(product._id)) || 0;
      return balance === ledger ? [] : [{ productId: product._id, name: product.name, balance, ledger, difference: balance - ledger }];
    });
    return { productsChecked: products.length, discrepancyCount: discrepancies.length, discrepancies };
  });
  res.json({ success: true, shop: { id: shop._id, name: shop.name }, data: report });
}

export async function createShop(req, res) {
  const { name, code, address = '' } = req.body;
  if (!name?.trim() || !code?.trim()) throw new ApiError(400, 'Shop name and code are required.');
  const shop = await Shop.create({ name: name.trim(), code: code.trim().toLowerCase(), address: address.trim(), isDefault: false });
  res.status(201).json({ success: true, data: shop });
}

export async function updateShop(req, res) {
  const changes = Object.fromEntries(Object.entries(req.body).filter(([key]) => ['name', 'address'].includes(key)));
  if (!Object.keys(changes).length) throw new ApiError(400, 'Provide a branch name or address.');
  const shop = await Shop.findOneAndUpdate({ _id: req.params.id, isActive: true }, changes, { new: true, runValidators: true });
  if (!shop) throw new ApiError(404, 'Branch not found.');
  res.json({ success: true, data: shop });
}

export async function listShops(req, res) {
  await ensureInitialBranches();
  const shops = await Shop.find({ isActive: true }).sort({ isDefault: -1, name: 1 });
  res.json({ success: true, count: shops.length, data: shops });
}

export async function getStockSummary(req, res) {
  if (req.query.shopId && !mongoose.isValidObjectId(req.query.shopId)) throw new ApiError(400, 'Invalid shopId.');
  const shop = await resolveShop(req.query.shopId);
  const balances = await StockBalance.find({ shop: shop._id }).populate('product', 'name sku reorderLevel isActive').lean();
  const data = balances.filter((entry) => entry.product?.isActive).map((entry) => ({
    productId: entry.product._id, name: entry.product.name, sku: entry.product.sku,
    quantity: entry.quantity, reorderLevel: entry.product.reorderLevel,
    isLowStock: entry.quantity <= entry.product.reorderLevel
  }));
  res.json({ success: true, shop: { id: shop._id, name: shop.name }, data });
}
