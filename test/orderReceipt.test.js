import test from 'node:test';
import assert from 'node:assert/strict';
import { planOrderReceipt, remainingQuantity } from '../src/utils/orderReceipt.js';

const order = () => ({ items: [
  { product:'milk', quantity:10, receivedQuantity:3, damagedQuantity:1, shortQuantity:0 },
  { product:'bread', quantity:5 }
] });

test('receipts keep outstanding quantities open and do not mutate the order', () => {
  const current = order();
  const plan = planOrderReceipt(current, {items:[{productId:'milk',received:2}]});
  assert.equal(remainingQuantity(current.items[0]), 6);
  assert.equal(plan[0].received, 2);
  assert.equal(plan[0].short, 0);
  assert.equal(current.items[0].receivedQuantity, 3);
});
test('damage and closed shortages are recorded separately with reasons', () => {
  const plan = planOrderReceipt(order(), {closeRemaining:true,items:[
    {productId:'milk',received:4,damaged:1,reason:'Damaged carton'},
    {productId:'bread',received:3,reason:'Supplier short shipment'}
  ]});
  assert.deepEqual(plan.map(({received,damaged,short}) => [received,damaged,short]), [[4,1,1],[3,0,2]]);
});
test('invalid quantities and unexplained discrepancies are rejected', () => {
  for (const input of [
    {items:[{productId:'milk',received:7}]},
    {items:[{productId:'milk',received:-1}]},
    {items:[{productId:'milk',damaged:1}]},
    {closeRemaining:true,items:[]},
    {items:[{productId:'milk',received:1},{productId:'milk',received:1}]},
    {items:[{productId:'unknown',received:1}]}
  ]) assert.throws(() => planOrderReceipt(order(), input));
});
test('legacy full receipt receives only outstanding quantities', () => {
  assert.deepEqual(planOrderReceipt(order()).map(p => p.received), [6,5]);
});
