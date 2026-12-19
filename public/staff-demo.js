(() => {
  const $ = s => document.querySelector(s);
  const tr = (en,ar) => document.documentElement.lang === 'ar' ? ar : en;
  const roles = {owner:['Owner','صاحب المحلات'],manager:['Branch manager','مدير الفرع'],cashier:['Cashier','كاشير'],inventory:['Inventory clerk','موظف مخزون']};
  const roleName = role => tr(...roles[role]);
  let members = null, editing = '';
  function seed() {
    return [
      {id:'owner',name:tr('Demo owner','صاحب المحلات التجريبي'),role:'owner',branch:''},
      ...branchRecords.slice(0,3).map((b,i) => ({id:'manager-'+i,name:tr('Manager ','مدير ')+(i+1),role:'manager',branch:b._id})),
      ...(branchRecords.length ? [{id:'cashier',name:tr('Demo cashier','كاشير تجريبي'),role:'cashier',branch:branchRecords[0]._id}] : [])
    ];
  }
  function save() { sessionStorage.setItem('shoplite-staff-demo',JSON.stringify(members)); }
  function init() {
    if (members) return;
    try { members = JSON.parse(sessionStorage.getItem('shoplite-staff-demo')); } catch {}
    if (!Array.isArray(members)) members = seed();
  }
  function branchName(id) { return id ? branchRecords.find(b=>b._id===id)?.name || '—' : tr('All branches','كل الفروع'); }
  function resetForm() {
    editing=''; $('#staff-form').reset();
    $('#staff-form-title').textContent=tr('Add staff member','إضافة موظف');
    $('#staff-save').textContent=tr('Add staff member','إضافة موظف');
    $('#staff-cancel').hidden=true; updateBranch();
  }
  function updateBranch() {
    const owner=$('#staff-role').value==='owner';
    $('#staff-branch').disabled=owner;
    $('#staff-branch').required=!owner;
  }
  const duties = {
    owner: ['Reviews branch performance and larger purchasing needs.','يراجع أداء الفروع واحتياجات الشراء الكبيرة.'],
    manager: ['Coordinates branch work and reviews routine purchase requests.','ينظم عمل الفرع ويراجع طلبات الشراء المعتادة.'],
    cashier: ['Records sales, accepts payment and prepares customer receipts.','يسجل المبيعات ويستلم الدفع ويجهز فواتير العملاء.'],
    inventory: ['Counts stock, records movements and prepares quantity suggestions.','يعدّ المخزون ويسجل الحركات ويقترح كميات الشراء.']
  };
  function renderDuties() {
    $('#role-cards').innerHTML=Object.keys(roles).map(role=>
      '<div class="role-card"><strong>'+esc(roleName(role))+'</strong><p>'+esc(tr(...duties[role]))+'</p></div>'
    ).join('');
    $('#order-example-description').textContent=tr(
      'Illustrative policy: the inventory clerk proposes quantities. The manager reviews up to 20 units; larger requests go to the owner. The cashier records sales.',
      'سياسة توضيحية: يقترح موظف المخزون الكميات. يراجع المدير حتى ٢٠ قطعة، وتُعرض الكميات الأكبر على صاحب المحلات. يسجل الكاشير المبيعات.'
    );
    renderExample();
  }
  function renderExample() {
    const n=Number($('#example-quantity').value);
    const label=n<=20?tr('Branch manager review','مراجعة مدير الفرع'):tr('Owner review','مراجعة صاحب المحلات');
    $('#example-result').textContent=n+' · '+label;
  }
  $('#example-quantity').oninput=renderExample;
  $('#language-toggle').addEventListener('click',()=>setTimeout(()=>{if($('#page-staff').classList.contains('active'))renderDuties();},0));
  window.renderStaffDemo = () => {
    init(); renderDuties();
    const filter=$('#staff-filter').value, chosen=$('#staff-branch').value;
    const branches=branchRecords.map(b=>'<option value="'+esc(b._id)+'">'+esc(b.name)+'</option>').join('');
    $('#staff-branch').innerHTML=branches;
    $('#staff-filter').innerHTML='<option value="">'+tr('All branches','كل الفروع')+'</option>'+branches;
    $('#staff-filter').value=filter; if(chosen) $('#staff-branch').value=chosen;
    updateBranch();
    const rows=members.filter(m=>!filter||m.branch===filter);
    $('#staff-list').innerHTML=rows.map(m=>'<div class="staff-entry"><div class="staff-avatar">'+esc(m.name.slice(0,1))+'</div><div class="staff-info"><strong>'+esc(m.name)+'</strong><div class="muted-text">'+esc(roleName(m.role))+' · '+esc(branchName(m.branch))+'</div></div><div class="staff-actions"><button class="button secondary small" data-edit="'+esc(m.id)+'">'+tr('Edit','تعديل')+'</button><button class="button secondary small" data-remove="'+esc(m.id)+'">'+tr('Remove','إزالة')+'</button></div></div>').join('') || '<div class="empty">'+tr('No staff members','لا يوجد موظفون')+'</div>';
    $('#staff-list').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{
      const m=members.find(x=>x.id===b.dataset.edit); editing=m.id;
      $('#staff-name').value=m.name; $('#staff-role').value=m.role; $('#staff-branch').value=m.branch;
      $('#staff-form-title').textContent=tr('Edit staff member','تعديل موظف');
      $('#staff-save').textContent=tr('Save changes','حفظ التغييرات'); $('#staff-cancel').hidden=false; updateBranch(); $('#staff-name').focus();
    });
    $('#staff-list').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
      members=members.filter(m=>m.id!==b.dataset.remove); save(); if(editing===b.dataset.remove)resetForm(); renderStaffDemo();
    });
  };
  $('#staff-role').onchange=updateBranch;
  $('#staff-filter').onchange=()=>renderStaffDemo();
  $('#staff-cancel').onclick=resetForm;
  $('#staff-form').onsubmit=e=>{
    e.preventDefault(); init();
    const name=$('#staff-name').value.trim(),role=$('#staff-role').value,branch=role==='owner'?'':$('#staff-branch').value;
    if(!name || (role!=='owner'&&!branch))return;
    if(editing) Object.assign(members.find(m=>m.id===editing),{name,role,branch});
    else members.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2),name,role,branch});
    save(); resetForm(); renderStaffDemo();
  };
  $('#staff-reset').onclick=()=>{members=seed(); save(); resetForm(); renderStaffDemo();};
})();
