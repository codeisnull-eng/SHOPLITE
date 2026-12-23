const cents = n => Math.round((Number(n) + Number.EPSILON) * 100);
const amount = n => n / 100;

// Prices exclude tax. Allocate the order discount to lines before calculating tax.
export function calculateSaleAmounts(items, discount = 0) {
  const gross = items.map(line => cents(line.lineTotal));
  const subtotal = gross.reduce((a,b)=>a+b,0), reduction = cents(discount);
  if (!Number.isInteger(reduction) || reduction < 0 || reduction > subtotal) throw new RangeError('Invalid discount.');
  const shares = gross.map(v=>subtotal ? Math.floor(v*reduction/subtotal) : 0);
  let remainder = reduction-shares.reduce((a,b)=>a+b,0);
  const ranked = gross.map((v,i)=>({i,fraction:subtotal?(v*reduction)%subtotal:0}))
    .sort((a,b)=>b.fraction-a.fraction || a.i-b.i);
  for (const {i} of ranked) { if (!remainder) break; shares[i]++; remainder--; }
  const lines = items.map((line,i)=>{
    const rate = Math.max(0,Math.min(100,Number(line.taxRate)||0));
    const tax = Math.round((gross[i]-shares[i])*rate/100);
    return {...line,taxRate:rate,discountAmount:amount(shares[i]),taxAmount:amount(tax)};
  });
  const tax = lines.reduce((sum,line)=>sum+cents(line.taxAmount),0);
  return {items:lines,subtotal:amount(subtotal),discount:amount(reduction),taxTotal:amount(tax),total:amount(subtotal-reduction+tax)};
}

// Difference between cumulative rounded amounts prevents rounding drift on partial returns.
export function refundForQuantity(sale, line, quantity) {
  const index = sale.items.findIndex(item=>String(item.product)===String(line.product));
  const allocated = line.discountAmount == null
    ? calculateSaleAmounts(sale.items,sale.discount || 0).items[index] : line;
  const net = cents(line.lineTotal)-cents(allocated.discountAmount || 0)+cents(allocated.taxAmount || 0);
  const previous = Number(line.returnedQuantity || 0), count = Number(line.quantity);
  return amount(Math.round(net*(previous+quantity)/count)-Math.round(net*previous/count));
}

if (typeof window !== 'undefined') window.ShopLiteSaleMath = { calculateSaleAmounts, refundForQuantity };
