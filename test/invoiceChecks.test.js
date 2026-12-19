import test from 'node:test';
import assert from 'node:assert/strict';
import { invoiceDifferences, saleMovementDifferences } from '../src/utils/invoiceChecks.js';

const sale = {
  shop: 'branch', items: [{ product: 'milk', quantity: 2, unitPrice: 1.25, lineTotal: 2.5 }],
  subtotal: 2.5, discount: 0.5, total: 2, paymentMethod: 'cash', cashReceived: 5, changeDue: 3
};

test('compares receipt lines, discounts and cash change', () => {
  assert.equal(invoiceDifferences(sale), false);
  assert.equal(invoiceDifferences({ ...sale, total: 2.1 }), true);
  assert.equal(invoiceDifferences({ ...sale, changeDue: 2 }), true);
  assert.equal(invoiceDifferences({ ...sale, items: [{ ...sale.items[0], lineTotal: 2 }]}), true);
});

test('compares sold quantities with recorded stock movements', () => {
  const movement = { shop: 'branch', product: 'milk', type: 'sale', delta: -2 };
  assert.equal(saleMovementDifferences(sale, [movement]), false);
  assert.equal(saleMovementDifferences(sale, []), true);
  assert.equal(saleMovementDifferences(sale, [{ ...movement, delta: -1 }]), true);
  assert.equal(saleMovementDifferences(sale, [{ ...movement, shop: 'other' }]), true);
});
