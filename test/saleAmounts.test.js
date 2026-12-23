import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSaleAmounts, refundForQuantity } from '../src/utils/saleAmounts.js';
import { invoiceDifferences } from '../src/utils/invoiceChecks.js';

test('tax is calculated after allocating discount and matches invoice totals',()=>{
  const result=calculateSaleAmounts([
    {product:'a',quantity:2,unitPrice:5,lineTotal:10,taxRate:10},
    {product:'b',quantity:1,unitPrice:5,lineTotal:5,taxRate:0}
  ],3);
  assert.equal(result.subtotal,15);
  assert.equal(result.taxTotal,0.8);
  assert.equal(result.total,12.8);
  assert.deepEqual(result.items.map(x=>x.discountAmount),[2,1]);
  assert.equal(invoiceDifferences(result),false);
});
test('partial refunds sum exactly to the discounted taxed line',()=>{
  const result=calculateSaleAmounts([{product:'a',quantity:3,unitPrice:1,lineTotal:3,taxRate:7}],0.01);
  const line=result.items[0];
  let sum=0;
  for(let i=0;i<3;i++){line.returnedQuantity=i;sum+=refundForQuantity(result,line,1);}
  assert.equal(Math.round(sum*100),Math.round(result.total*100));
});
test('legacy receipts retain their original discount without adding tax',()=>{
  const sale={discount:0.01,items:[{product:'a',quantity:1,lineTotal:1},{product:'b',quantity:1,lineTotal:1}]};
  assert.equal(refundForQuantity(sale,sale.items[0],1),0.99);
  assert.equal(refundForQuantity(sale,sale.items[1],1),1);
});
test('discount allocation preserves cents across lines',()=>{
  const result=calculateSaleAmounts(Array.from({length:3},(_,i)=>({product:String(i),lineTotal:1,taxRate:0})),0.01);
  assert.equal(result.total,2.99);
  assert.equal(Math.round(result.items.reduce((n,l)=>n+l.discountAmount,0)*100),1);
});
