import mongoose from 'mongoose';
import ApiError from '../utils/ApiError.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import StockBalance from '../models/StockBalance.js';
import StockMovement from '../models/StockMovement.js';

export async function withTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => { result = await work(session); });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function getDefaultShop(session) {
  let query = Shop.findOne({ isDefault: true, isActive: true });
  if (session) query = query.session(session);
  let shop = await query;
  if (shop) {
    if (shop.name === 'Main Shop') {
      shop.name = 'Branch 1';
      await shop.save(session ? { session } : undefined);
    }
    return shop;
  }

  const code = (process.env.DEFAULT_SHOP_CODE || 'main').trim().toLowerCase();
  const name = (process.env.DEFAULT_SHOP_NAME || 'Branch 1').trim();
  try {
    [shop] = await Shop.create([{ name, code, isDefault: true, isActive: true }], { session });
  } catch (error) {
    if (error.code !== 11000) throw error;
    let retry = Shop.findOne({ isDefault: true, isActive: true });
    if (session) retry = retry.session(session);
    shop = await retry;
    if (!shop) throw error;
  }
  return shop;
}

export async function ensureInitialBranches() {
  await getDefaultShop();
  for (const number of [2, 3]) {
    const name = `Branch ${number}`;
    const existing = await Shop.findOne({ name: new RegExp(`^${name}$`, 'i'), isActive: true });
    if (existing) continue;
    try {
      await Shop.updateOne({ code: `branch-${number}` }, { $setOnInsert: { name, isActive: true, isDefault: false } }, { upsert: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
  }
}

export async function resolveShop(shopId, session) {
  let shop;
  if (shopId) {
    let query = Shop.findOne({ _id: shopId, isActive: true });
    if (session) query = query.session(session);
    shop = await query;
    if (!shop) throw new ApiError(404, 'Shop not found or inactive.');
    return shop;
  }
  return getDefaultShop(session);
}

async function ensureBalance(shop, product, session) {
  let balanceQuery = StockBalance.findOne({ shop: shop._id, product: product._id });
  if (session) balanceQuery = balanceQuery.session(session);
  const existing = await balanceQuery;
  if (existing) return existing;

  // Older ShopLite records stored the opening quantity on Product.stock.
  // Import it once into the default shop's balance and ledger.
  const initialQuantity = shop.isDefault ? Number(product.stock || 0) : 0;
  let balance;
  try {
    [balance] = await StockBalance.create([{ shop: shop._id, product: product._id, quantity: initialQuantity }], { session });
  } catch (error) {
    if (error.code !== 11000) throw error;
    let retry = StockBalance.findOne({ shop: shop._id, product: product._id });
    if (session) retry = retry.session(session);
    balance = await retry;
  }
  if (initialQuantity > 0) {
    await StockMovement.create([{
      shop: shop._id, product: product._id, type: 'opening', delta: initialQuantity,
      reason: 'Opening quantity migrated from the legacy product stock field.', referenceType: 'migration'
    }], { session });
  }
  return balance;
}

export async function getStockQuantity(shop, product, session) {
  const balance = await ensureBalance(shop, product, session);
  return balance.quantity;
}

export async function applyStockMovement({ shop, product, type, delta, reason = '', referenceType = 'manual', referenceId, session }) {
  if (!Number.isInteger(delta) || delta === 0) throw new ApiError(400, 'Stock movement must be a non-zero whole number.');
  const balance = await ensureBalance(shop, product, session);

  const filter = { _id: balance._id };
  if (delta < 0) filter.quantity = { $gte: Math.abs(delta) };
  const update = await StockBalance.updateOne(filter, { $inc: { quantity: delta } }, { session });
  if (!update.modifiedCount) {
    throw new ApiError(409, `Not enough stock for ${product.name}. Available: ${balance.quantity}.`);
  }

  if (shop.isDefault) {
    const productFilter = { _id: product._id };
    if (delta < 0) productFilter.stock = { $gte: Math.abs(delta) };
    const cacheUpdate = await Product.updateOne(productFilter, { $inc: { stock: delta } }, { session });
    if (!cacheUpdate.modifiedCount) throw new ApiError(409, `Not enough stock for ${product.name}.`);
  }

  const [movement] = await StockMovement.create([{
    shop: shop._id, product: product._id, type, delta, reason, referenceType, referenceId
  }], { session });
  return movement;
}

export async function adjustStock({ shop, product, countedQuantity, reason, session }) {
  if (!Number.isInteger(countedQuantity) || countedQuantity < 0) {
    throw new ApiError(400, 'countedQuantity must be a non-negative whole number.');
  }
  if (!reason?.trim()) throw new ApiError(400, 'A reason is required for a stock adjustment.');
  const current = await getStockQuantity(shop, product, session);
  const delta = countedQuantity - current;
  if (delta === 0) return { quantity: current, movement: null };
  const movement = await applyStockMovement({
    shop, product, type: 'adjustment', delta, reason: reason.trim(), referenceType: 'manual', session
  });
  return { quantity: countedQuantity, movement };
}
