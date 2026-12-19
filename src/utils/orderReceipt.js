import ApiError from './ApiError.js';

export const remainingQuantity = line => Math.max(0, Number(line.quantity) -
  Number(line.receivedQuantity || 0) - Number(line.damagedQuantity || 0) - Number(line.shortQuantity || 0));

// Build a receipt without changing the order until every line has been checked.
export function planOrderReceipt(order, input = {}) {
  const lines = order.items;
  const submitted = input.items === undefined ? lines.map(line => ({
    productId: String(line.product), received: remainingQuantity(line)
  })) : input.items;
  if (!Array.isArray(submitted)) throw new ApiError(400, 'Receipt items must be a list.');
  const byProduct = new Map();
  for (const item of submitted) {
    const id = String(item.productId || '');
    if (!id || byProduct.has(id) || !lines.some(line => String(line.product) === id)) {
      throw new ApiError(400, 'Receipt contains an unknown or duplicate product.');
    }
    const received = Number(item.received ?? 0), damaged = Number(item.damaged ?? 0);
    if (![received, damaged].every(n => Number.isInteger(n) && n >= 0)) {
      throw new ApiError(400, 'Receipt quantities must be non-negative whole numbers.');
    }
    byProduct.set(id, { received, damaged, reason: String(item.reason || '').trim() });
  }
  const result = [];
  for (const line of lines) {
    const entry = byProduct.get(String(line.product)) || { received: 0, damaged: 0, reason: '' };
    const remaining = remainingQuantity(line);
    if (entry.received + entry.damaged > remaining) throw new ApiError(400, 'Receipt exceeds the remaining quantity.');
    const short = input.closeRemaining === true ? remaining - entry.received - entry.damaged : 0;
    if ((entry.damaged || short) && !entry.reason) throw new ApiError(400, 'A reason is required for damaged or missing items.');
    if (entry.received || entry.damaged || short) result.push({ line, ...entry, short });
  }
  if (!result.length) throw new ApiError(400, 'Enter at least one received or discrepant quantity.');
  return result;
}
