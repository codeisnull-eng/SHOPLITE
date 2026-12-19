(() => {
  const $=s=>document.querySelector(s);
  const tr=(en,ar)=>document.documentElement.lang==='ar'?ar:en;
  let manual=false;
  const method=()=>$('[name="payment-choice"]:checked').value;
  const total=()=>Math.round(basket.reduce((sum,l)=>sum+l.unitPrice*l.quantity,0)*100)/100;
  window.updateCashSummary=()=>{
    const cash=method()==='cash', amount=total(), input=$('#cash-received');
    $('#cash-panel').hidden=!cash;
    if(!manual) input.value=amount.toFixed(2);
    const received=Number(input.value), valid=input.value!==''&&Number.isFinite(received)&&received>=amount&&Math.abs(received*100-Math.round(received*100))<0.00001;
    $('#cash-change').textContent=money(valid?received-amount:0);
    $('#cash-message').textContent=cash&&!valid&&basket.length?tr('Enter enough cash to cover the total.','أدخل مبلغًا يغطي الإجمالي.'):'';
    $('#checkout').disabled=!basket.length||(cash&&!valid);
  };
  window.getCashReceived=()=>method()==='cash'?Number($('#cash-received').value):undefined;
  window.resetCashEntry=()=>{manual=false;window.updateCashSummary();};
  $('#cash-received').oninput=()=>{manual=true;window.updateCashSummary();};
  $('#exact-cash').onclick=()=>{manual=false;window.updateCashSummary();};
  document.querySelectorAll('[name="payment-choice"]').forEach(el=>el.addEventListener('change',()=>{
    manual=false;window.updateCashSummary();
  }));
  $('#language-toggle').addEventListener('click',()=>setTimeout(()=>window.updateCashSummary(),0));
})();
