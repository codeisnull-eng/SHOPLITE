import Sale from '../models/Sale.js';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import StockBalance from '../models/StockBalance.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import ForecastRun from '../models/ForecastRun.js';
import ApiError from '../utils/ApiError.js';
import { dateKey, dayStart, shiftDate, BUSINESS_TIME_ZONE } from '../utils/businessDates.js';
import { forecastDemand } from '../utils/demandForecast.js';

const pair = (shop,product) => String(shop)+':'+String(product);
const demoNames = ['Milk 1L','Bread','Coffee 250g','Rice 1kg','Apple 1kg','Orange juice'];
function demoSeries(firstDay, branchIndex, productIndex) {
  const base = [11,15,5,8,9,7][productIndex%6] * (0.8 + branchIndex*0.18);
  return Array.from({length:84},(_,i) => {
    const day = shiftDate(firstDay,i);
    const weekday = new Date(day+'T12:00:00Z').getUTCDay();
    const weekend = [5,6].includes(weekday) ? 1.22 : 0.94;
    const noise = Math.sin((i+1)*(productIndex+2)*1.73+branchIndex)*0.17;
    return {day,units:Math.max(0,Math.round(base*(0.86+i*0.003)*weekend*(1+noise)))};
  });
}
function modeOf(value) {
  if (!['demo','sales'].includes(value)) throw new ApiError(400,'Choose demo or sales data.');
  return value;
}
export async function latestForecast(req,res) {
  const mode = modeOf(req.query.mode || 'demo');
  const data = await ForecastRun.findOne({mode}).sort({createdAt:-1}).lean();
  res.json({success:true,data:data || null});
}
export async function generateForecast(req,res) {
  const mode = modeOf(req.body.mode || 'demo');
  const today = dateKey(), startDay = shiftDate(today,1), firstDay = shiftDate(today,-90);
  const [shops, products] = await Promise.all([
    Shop.find({isActive:true}).sort({name:1}).lean(),
    Product.find({isActive:true}).sort({name:1}).lean()
  ]);
  if (!shops.length) throw new ApiError(400,'No active branches found.');
  const history = new Map(), stock = new Map(), incoming = new Map();
  if (mode === 'sales') {
    const [daily, balances, orders] = await Promise.all([
      Sale.aggregate([
        {$match:{createdAt:{$gte:dayStart(firstDay),$lt:dayStart(today)}}},
        {$unwind:'$items'},
        {$group:{_id:{shop:'$shop',product:'$items.product',day:{$dateToString:{format:'%Y-%m-%d',date:'$createdAt',timezone:BUSINESS_TIME_ZONE}}},
          units:{$sum:{$max:[0,{$subtract:['$items.quantity',{$ifNull:['$items.returnedQuantity',0]}]}]}}}},
        {$sort:{'_id.day':1}}
      ]),
      StockBalance.find({shop:{$in:shops.map(s=>s._id)}}).lean(),
      PurchaseOrder.find({shop:{$in:shops.map(s=>s._id)},status:{$in:['ordered','partially_received']}}).lean()
    ]);
    for (const row of daily) {
      const key = pair(row._id.shop,row._id.product);
      if (!history.has(key)) history.set(key,[]);
      history.get(key).push({day:row._id.day,units:row.units});
    }
    for (const b of balances) stock.set(pair(b.shop,b.product),b.quantity);
    for (const order of orders) for (const line of order.items) {
      const key = pair(order.shop,line.product);
      const open = Math.max(0,line.quantity-(line.receivedQuantity||0)-(line.damagedQuantity||0)-(line.shortQuantity||0));
      incoming.set(key,(incoming.get(key)||0)+open);
    }
  }
  const catalog = mode === 'demo' ? (products.length ? products.slice(0,12) : demoNames.map((name,i)=>({_id:'demo-'+i,name,reorderLevel:5}))) : products;
  const rows = [];
  for (const [bi,shop] of shops.entries()) for (const [pi,product] of catalog.entries()) {
    const key = pair(shop._id,product._id);
    let series;
    if (mode === 'demo') series = demoSeries(shiftDate(today,-84),bi,pi);
    else {
      const observed = history.get(key) || [];
      const first = observed[0]?.day;
      const values = new Map(observed.map(p=>[p.day,p.units]));
      series = first ? Array.from({length:90},(_,i)=>shiftDate(firstDay,i))
        .filter(day=>day>=first).map(day=>({day,units:values.get(day)||0})) : [];
    }
    const forecast = forecastDemand(series,startDay,7);
    const currentStock = mode === 'demo' ? Math.round(12+((pi*7+bi*5)%24))
      : (stock.get(key) ?? (shop.isDefault ? Number(product.stock||0) : 0));
    const onOrder = incoming.get(key)||0, reserve = Number(product.reorderLevel ?? 5);
    const enoughForSuggestion = mode === 'demo' || (series.length >= 14 && series.filter(p=>p.units>0).length >= 3);
    const suggested = enoughForSuggestion ? Math.max(0,Math.ceil(forecast.total+reserve-currentStock-onOrder)) : null;
    rows.push({shopId:String(shop._id),branch:shop.name,productId:String(product._id),product:product.name,
      stock:currentStock,onOrder,reserve,suggested,historyDays:series.length,
      recent:series.slice(-14),...forecast});
  }
  const data = await ForecastRun.create({mode,startDay,horizon:7,rows});
  res.status(201).json({success:true,data});
}
