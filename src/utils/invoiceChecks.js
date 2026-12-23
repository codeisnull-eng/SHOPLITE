export function invoiceDifferences(sale) {
  const cents = n => Math.round(Number(n || 0) * 100);
  const lines = (sale.items || []).reduce((sum, line) => sum + cents(line.lineTotal), 0);
  const badLine = (sale.items || []).some(line => cents(Number(line.unitPrice) * Number(line.quantity)) !== cents(line.lineTotal));
  const subtotal = cents(sale.subtotal), total = cents(sale.total), discount = cents(sale.discount);
  const cashMismatch = sale.paymentMethod === 'cash' && sale.cashReceived != null &&
    (cents(sale.cashReceived) < total || cents(sale.cashReceived) - total !== cents(sale.changeDue));
  const taxMismatch = (sale.items || []).every(line => line.taxAmount != null) &&
    (sale.items || []).reduce((sum,line) => sum + cents(line.taxAmount),0) !== cents(sale.taxTotal);
  return badLine || taxMismatch || lines !== subtotal || subtotal - discount + cents(sale.taxTotal) !== total || cashMismatch;
}

export function saleMovementDifferences(sale, movements) {
  const expected = new Map();
  for (const item of sale.items || []) {
    const id = String(item.product);
    expected.set(id, (expected.get(id) || 0) + Number(item.quantity));
  }
  const actual = new Map();
  for (const movement of movements || []) {
    if (String(movement.shop) !== String(sale.shop) || movement.type !== 'sale' || movement.delta >= 0) return true;
    const id = String(movement.product);
    actual.set(id, (actual.get(id) || 0) - Number(movement.delta));
  }
  return expected.size !== actual.size || [...expected].some(([id, qty]) => actual.get(id) !== qty);
}
