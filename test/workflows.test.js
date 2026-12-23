import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import Shop from '../src/models/Shop.js';
import Product from '../src/models/Product.js';
import StockBalance from '../src/models/StockBalance.js';
import StockMovement from '../src/models/StockMovement.js';
import Sale from '../src/models/Sale.js';
import Return from '../src/models/Return.js';
import StockTransfer from '../src/models/StockTransfer.js';
import PurchaseOrder from '../src/models/PurchaseOrder.js';
import CashUp from '../src/models/CashUp.js';
import { createSale } from '../src/controllers/saleController.js';
import { createReturn } from '../src/controllers/returnController.js';
import { createTransfer } from '../src/controllers/operationsController.js';
import { receiveOrder } from '../src/controllers/orderController.js';
import { closeCashUp } from '../src/controllers/cashUpController.js';

const query = value => ({session:async()=>value,then:(a,b)=>Promise.resolve(value).then(a,b)});
const response = () => ({statusCode:200,status(n){this.statusCode=n;return this;},json(body){this.body=body;return this;}});
function fixture(t) {
  const shops=[{_id:'a',name:'Branch 1'},{_id:'b',name:'Branch 2'}];
  const product={_id:'p',name:'Milk',sku:'MILK',price:2,cost:1,save:async()=>{}};
  const balances=[{_id:'ap',shop:'a',product:'p',quantity:10},{_id:'bp',shop:'b',product:'p',quantity:4}];
  const movements=[], sales=[], returns=[], transfers=[];
  const order={_id:'o',shop:'a',orderNumber:'PO-1',status:'ordered',receipts:[],
    items:[{product:'p',name:'Milk',quantity:5,unitCost:1.2}],save:async()=>{}};
  const session={withTransaction:async fn=>fn(),endSession:async()=>{}};
  t.mock.method(mongoose,'startSession',async()=>session);
  t.mock.method(Shop,'findOne',f=>query(shops.find(s=>s._id===String(f._id))));
  t.mock.method(Product,'find',()=>query([product]));
  t.mock.method(Product,'findOne',()=>query(product));
  t.mock.method(Product,'findById',()=>query(product));
  t.mock.method(StockBalance,'findOne',f=>query(balances.find(b=>b.shop===String(f.shop)&&b.product===String(f.product))));
  t.mock.method(StockBalance,'updateOne',async(f,u)=>{
    const b=balances.find(x=>x._id===f._id);
    if(!b || (f.quantity && b.quantity<f.quantity.$gte))return {modifiedCount:0};
    b.quantity+=u.$inc.quantity;return {modifiedCount:1};
  });
  t.mock.method(StockMovement,'create',async rows=>{movements.push(...rows);return rows;});
  t.mock.method(Sale,'create',async rows=>{
    const s={...rows[0],_id:'sale-'+sales.length,save:async()=>{}};
    s.items=s.items.map(x=>({...x,returnedQuantity:0}));sales.push(s);return [s];
  });
  t.mock.method(Sale,'findById',id=>query(sales.find(s=>s._id===id)));
  t.mock.method(Return,'create',async rows=>{returns.push(rows[0]);return rows;});
  t.mock.method(StockTransfer,'create',async rows=>{transfers.push(rows[0]);return rows;});
  t.mock.method(PurchaseOrder,'findById',()=>query(order));
  return {balances,movements,sales,returns,transfers,order,product};
}
test('cash sale, partial return and write-off update the stock ledger',async t=>{
  const f=fixture(t), saleRes=response();
  await createSale({body:{shopId:'a',items:[{productId:'p',quantity:3}],paymentMethod:'cash',cashReceived:10}},saleRes);
  assert.equal(saleRes.statusCode,201);assert.equal(f.balances[0].quantity,7);
  assert.equal(f.sales[0].total,6);assert.equal(f.sales[0].changeDue,4);
  await createReturn({body:{shopId:'a',saleId:'sale-0',items:[{productId:'p',quantity:1,disposition:'restock'}]}},response());
  assert.equal(f.balances[0].quantity,8);
  await createReturn({body:{shopId:'a',saleId:'sale-0',items:[{productId:'p',quantity:1,disposition:'writeOff'}]}},response());
  assert.equal(f.balances[0].quantity,8);assert.equal(f.sales[0].items[0].returnedQuantity,2);
  assert.deepEqual(f.movements.map(m=>m.delta),[-3,1]);
  await assert.rejects(()=>createReturn({body:{shopId:'a',saleId:'sale-0',items:[{productId:'p',quantity:2,disposition:'restock'}]}},response()));
});
test('transfer changes both branch balances',async t=>{
  const f=fixture(t);
  await createTransfer({body:{fromShopId:'a',toShopId:'b',productId:'p',quantity:2}},response());
  assert.deepEqual(f.balances.map(b=>b.quantity),[8,6]);
  assert.deepEqual(f.movements.map(m=>m.type),['transferOut','transferIn']);
});
test('partial delivery adds accepted units and closes shortages separately',async t=>{
  const f=fixture(t);
  await receiveOrder({params:{id:'o'},body:{items:[{productId:'p',received:2,damaged:1,reason:'Damaged'}]}},response());
  assert.equal(f.order.status,'partially_received');assert.equal(f.balances[0].quantity,12);
  await receiveOrder({params:{id:'o'},body:{closeRemaining:true,items:[{productId:'p',received:1,reason:'Missing'}]}},response());
  assert.equal(f.order.status,'received');assert.equal(f.balances[0].quantity,13);
  assert.equal(f.order.items[0].shortQuantity,1);assert.equal(f.order.receipts.length,2);
});
test('cash close uses the Amman business day',async t=>{
  fixture(t);let match;
  t.mock.method(Sale,'aggregate',async pipeline=>{match=pipeline[0].$match;return [{total:12}];});
  t.mock.method(CashUp,'create',async row=>row);
  const res=response();
  await closeCashUp({body:{shopId:'a',businessDate:'2026-12-19',openingFloat:5,countedCash:17}},res);
  assert.equal(match.createdAt.$gte.toISOString(),'2026-12-18T21:00:00.000Z');
  assert.equal(match.createdAt.$lt.toISOString(),'2026-12-19T21:00:00.000Z');
  assert.equal(res.body.data.variance,0);
  await assert.rejects(()=>closeCashUp({body:{businessDate:'2026-02-31',countedCash:0}},response()));
});

test('taxed cash sale and partial refund use the saved line tax',async t=>{
  const f=fixture(t);f.product.taxRate=10;
  await createSale({body:{shopId:'a',items:[{productId:'p',quantity:3}],paymentMethod:'cash',cashReceived:10}},response());
  assert.equal(f.sales[0].taxTotal,0.6);assert.equal(f.sales[0].total,6.6);
  assert.equal(f.sales[0].changeDue,3.4);
  await createReturn({body:{shopId:'a',saleId:'sale-0',items:[{productId:'p',quantity:1,disposition:'restock'}]}},response());
  assert.equal(f.returns[0].totalRefund,2.2);
});
