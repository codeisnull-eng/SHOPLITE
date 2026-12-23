(() => {
  const ar = {
    'Product details':'تفاصيل المنتج','Details':'التفاصيل','Confirm action':'تأكيد العملية','Confirm':'تأكيد',
    'Branch stock':'مخزون الفروع','Recent movements':'الحركات الأخيرة','Unit price':'سعر الوحدة','Available':'المتوفر',
    'Sales history':'سجل المبيعات','Stock transfers':'نقل المخزون','Smart alerts':'التنبيهات الذكية',
    'Refresh alerts':'تحديث التنبيهات','Find a sale and reprint its receipt for the selected branch.':'ابحث عن عملية بيع وأعد طباعة فاتورتها للفرع المختار.',
    'Receipt number':'رقم الفاتورة','Search sales':'بحث المبيعات','Clear filters':'مسح الفلاتر','Load more':'تحميل المزيد',
    'Move stock between branches and keep both balances updated.':'انقل المخزون بين الفروع وحدّث رصيد الفرعين.',
    'New transfer':'نقل جديد','From branch':'من فرع','To branch':'إلى فرع','Note':'ملاحظة',
    'Transfer stock':'نقل المخزون','Transfer history':'سجل النقل',
    'Cash received':'النقد المستلم','Exact amount':'المبلغ بالضبط','Change due':'الباقي',
    'Selected branch':'الفرع المختار','Open branch':'فتح الفرع','Low stock':'مخزون منخفض',
    'Loading branch summary…':'جارٍ تحميل ملخص الفرع…',
    'Role responsibilities':'مسؤوليات الوظائف','Example division of work for the three branches.':'مثال لتوزيع العمل على الفروع الثلاثة.',
    'Purchase order example':'مثال طلب شراء','Requested quantity':'الكمية المطلوبة',
    'Staff directory':'دليل الموظفين','Explore staff roles and branch assignments.':'استعرض الوظائف وتوزيع الموظفين على الفروع.',
    'Demo only. Changes are saved in this browser tab for the presentation.':'للعرض التجريبي فقط. تُحفظ التغييرات في علامة التبويب هذه.',
    'Add staff member':'إضافة موظف','Edit staff member':'تعديل موظف','Staff name':'اسم الموظف',
    'Job role':'المسمى الوظيفي','Owner':'صاحب المحلات','Branch manager':'مدير الفرع','Cashier':'كاشير','Inventory clerk':'موظف مخزون',
    'Team members':'أعضاء الفريق','All branches':'كل الفروع','Cancel':'إلغاء','Reset demo data':'إعادة بيانات العرض',
    'Edit':'تعديل','Remove':'إزالة','Save changes':'حفظ التغييرات',
    'Payment reference (optional)':'مرجع الدفع (اختياري)','Transaction reference':'مرجع العملية',
    'Done':'تم','Other':'أخرى','Cash':'نقدي','Card':'بطاقة',
    'Search receipt number':'البحث برقم الفاتورة','Enter receipt number':'أدخل رقم الفاتورة',
    'Select receipt':'اختر الفاتورة','Estimated refund':'المبلغ المتوقع إرجاعه',
    'Use stock suggestions':'اقتراح كميات المخزون','Add order item':'إضافة صنف للطلب',
    'Estimated cost':'التكلفة المتوقعة','Create draft order':'إنشاء مسودة طلب',
    'Select or enter supplier name':'اختر أو أدخل اسم المورد','Record a return':'تسجيل مرتجع',

    'Reorder level':'حد إعادة الطلب','Report ready':'التقرير جاهز','Loading report…':'جارٍ تحميل التقرير…',
    'Apply filters to update the report.':'طبّق الفلاتر لتحديث التقرير.',

    'Sales reports':'تقارير المبيعات','Review sales and refunds by date and branch.':'راجع المبيعات والمرتجعات حسب التاريخ والفرع.',
    'Period':'الفترة','Today':'اليوم','Last 7 days':'آخر ٧ أيام','Last 30 days':'آخر ٣٠ يومًا','Custom dates':'تاريخ مخصص',
    'From':'من','To':'إلى','Branch scope':'نطاق الفروع','All branches':'كل الفروع','Selected branch':'الفرع المختار',
    'Apply filters':'تطبيق الفلاتر','Download Excel':'تنزيل إكسل','Print / PDF':'طباعة / PDF',
    'Stock alert':'تنبيه المخزون','Stock alerts':'تنبيهات المخزون',
    'Products at or below their reorder level in this branch.':'منتجات وصلت إلى حد إعادة الطلب أو أقل في هذا الفرع.',

    'View basket':'عرض السلة','Add to basket':'إضافة للسلة','Product photo':'صورة المنتج',
    'Automatic':'تلقائي','Photo credits':'مصادر الصور','Search products':'البحث عن المنتجات',
    'Product categories':'فئات المنتجات','Added to basket':'تمت الإضافة للسلة',

    'All categories':'كل الفئات','Edit product':'تعديل المنتج','Product updated':'تم تحديث المنتج',
    'Stock reconciliation':'مطابقة المخزون','Compare current balances with recorded stock movements for this branch.':'قارن الأرصدة الحالية بحركات المخزون المسجلة لهذا الفرع.',
    'Check balances':'فحص الأرصدة','Checking balances…':'جارٍ فحص الأرصدة…','Differences found':'توجد فروقات',
    'Balances match recorded movements.':'الأرصدة مطابقة للحركات المسجلة.',
    'Search inventory':'ابحث في المخزون','Low stock only':'المخزون المنخفض فقط',

    'Quick actions':'إجراءات سريعة','Manage products':'إدارة المنتجات','View inventory':'عرض المخزون',
    'Quick picks':'اختيار سريع','cash':'نقدي','card':'بطاقة','other':'أخرى',

    'Sales trend':'اتجاه المبيعات','Revenue over the last 7 days':'الإيرادات خلال آخر ٧ أيام',
    'Branch comparison':'مقارنة الفروع','Revenue today by branch':'إيرادات اليوم حسب الفرع',
    'transactions':'عملية بيع','No branches yet.':'لا توجد فروع بعد.','Not enough stock for this quantity.':'الكمية المطلوبة غير متوفرة.',
    'View receipt':'عرض الفاتورة','Print receipt':'طباعة الفاتورة','Close':'إغلاق','Sale receipt':'فاتورة البيع',
    'Decrease quantity':'تقليل الكمية','Increase quantity':'زيادة الكمية',

    'Install app':'تثبيت التطبيق','More':'المزيد','Quick navigation':'التنقل السريع',
    'Internet connection required':'يلزم الاتصال بالإنترنت','OK':'موافق','Main navigation':'القائمة الرئيسية',
    'Dashboard':'لوحة التحكم','Branches':'الفروع','Products':'المنتجات','Point of sale':'نقطة البيع',
    'Demand forecasting':'توقع الطلب','Forecast the next seven days across branches and review suggested purchases.':'توقع الطلب للأيام السبعة القادمة في الفروع وراجع اقتراحات الشراء.',
    'Data source':'مصدر البيانات','Simulated sales':'مبيعات تجريبية','Recorded sales':'مبيعات مسجلة',
    'Generate forecast':'إنشاء توقع','Daily demand forecast':'توقع الطلب اليومي','Purchase suggestions':'اقتراحات الشراء',
    'Tax rate (%)':'نسبة الضريبة (%)','Selling price excludes tax.':'سعر البيع قبل الضريبة.','Selling price (before tax)':'سعر البيع قبل الضريبة','Tax':'الضريبة',
    'Product':'المنتج','Purchasing & insights':'المشتريات والتقارير','Workspace':'مساحة العمل','Store operations':'عمليات المتجر','Resources':'الموارد',
    'Add branch':'إضافة فرع','Edit branch':'تعديل الفرع','Branch saved':'تم حفظ الفرع',
    'No sales recorded yet.':'لا توجد مبيعات بعد.','No stock movements yet.':'لا توجد حركات مخزون بعد.',
    'Product added':'تمت إضافة المنتج','Stock adjustment saved':'تم حفظ تعديل المخزون',
    'Supplier saved':'تم حفظ المورد','Supplier archived':'تمت أرشفة المورد','Shop added':'تمت إضافة الفرع',
    'Supplier confirmation recorded':'تم تسجيل تأكيد المورد','Delivery received into stock':'تم استلام البضاعة للمخزون',
    'Draft order created':'تم إنشاء مسودة الطلب','Remove':'إزالة',
    'Returns':'المرتجعات','Inventory':'المخزون','Purchase orders':'طلبات الشراء','Suppliers':'الموردون',
    'Project guide':'دليل المشروع','Store management':'إدارة المتاجر','Overview':'نظرة عامة',
    'Branch':'الفرع','＋ Branch':'＋ فرع','Branch dashboard':'لوحة الفرع',
    'Review the selected branch’s sales, products and stock.':'تابع مبيعات ومنتجات ومخزون الفرع المختار.',
    'New sale':'بيع جديد','↻ Refresh':'↻ تحديث','Sales today':'مبيعات اليوم','Completed transactions':'عمليات مكتملة',
    'Revenue today':'إيرادات اليوم','Before returns':'قبل المرتجعات','Active products':'المنتجات النشطة',
    'In the catalog':'في الكتالوج','Open purchase orders':'طلبات الشراء المفتوحة','Draft or confirmed':'مسودة أو مؤكد',
    'Recent sales':'المبيعات الأخيرة','Low stock':'مخزون منخفض','View stock':'عرض المخزون',
    'Choose a branch to view its sales and inventory.':'اختر فرعًا لعرض مبيعاته ومخزونه.',
    '＋ Add branch':'＋ إضافة فرع','View branches':'عرض الفروع','Selected branch':'الفرع المختار','Open branch':'فتح الفرع',
    'Manage names, prices, barcodes, and reorder levels.':'أدر أسماء المنتجات وأسعارها وباركوداتها وحدود إعادة الطلب.',
    '＋ Add product':'＋ إضافة منتج','Add a product':'إضافة منتج','Enter the product details below. The barcode also becomes the SKU.':'أدخل تفاصيل المنتج. سيُستخدم الباركود رمزًا للمنتج تلقائيًا.',
    'Product name':'اسم المنتج','Barcode':'الباركود','Selling price':'سعر البيع','Starting quantity':'الكمية الافتتاحية',
    'More details':'تفاصيل إضافية','SKU (optional)':'رمز المنتج (اختياري)','Category':'الفئة','Cost':'تكلفة الشراء',
    'Save product':'حفظ المنتج','Product':'المنتج','SKU / Barcode':'الرمز / الباركود','Price':'السعر','Stock':'المخزون',
    'Adjust':'تعديل','Build a basket and complete a checkout.':'أضف المنتجات إلى السلة وأكمل البيع.',
    'Add items':'إضافة للفاتورة','Find by name or barcode':'ابحث بالاسم أو الباركود','Quantity':'الكمية',
    'Add to basket':'إضافة للسلة','Basket':'السلة','Total':'الإجمالي','Payment method':'طريقة الدفع',
    'Cash':'نقدي','Card':'بطاقة','Other':'أخرى','Complete sale':'إكمال البيع',
    'Record a return against an existing receipt.':'سجّل مرتجعًا لفاتورة موجودة.', 'Record a return':'تسجيل مرتجع',
    'Sale receipt':'فاتورة البيع','Item':'الصنف','Stock outcome':'حالة المخزون','Return to stock':'إعادة للمخزون',
    'Write off':'استبعاد من المخزون','Reason':'السبب','Record return':'حفظ المرتجع','Recent returns':'المرتجعات الأخيرة',
    'Review available quantities and record counted stock with a reason.':'راجع الكميات وسجّل الجرد مع توضيح السبب.',
    'Counted quantity':'الكمية بعد الجرد','Save adjustment':'حفظ التعديل','On hand':'الكمية المتاحة','Reorder at':'حد إعادة الطلب',
    'Status':'الحالة','In stock':'متوفر','Stock movements':'حركات المخزون',
    'Create a supplier order, confirm it, then receive the delivery.':'أنشئ طلب شراء وأكّده ثم سجّل الاستلام.',
    'New order':'طلب جديد','Supplier':'المورد','Unit cost':'تكلفة الوحدة','Create draft order':'إنشاء مسودة الطلب',
    'Orders':'الطلبات','Manage supplier contact details.':'أدر بيانات التواصل مع الموردين.','Name':'الاسم','Email':'البريد الإلكتروني',
    'Phone':'الهاتف','Address':'العنوان','Add supplier':'إضافة مورد','Save supplier':'حفظ المورد','Cancel':'إلغاء',
    'Edit':'تعديل','Archive':'أرشفة','Add shop':'إضافة فرع','Shop name':'اسم الفرع','Save shop':'حفظ الفرع',
    'A walkthrough of the ShopLite store management project.':'جولة في مشروع إدارة المتاجر ShopLite.',
    'Demo walkthrough':'خطوات العرض','Select a branch from the top bar.':'اختر فرعًا من الشريط العلوي.',
    'Add a product with its barcode, price and starting quantity.':'أضف منتجًا مع الباركود والسعر والكمية الافتتاحية.',
    'Open Point of sale, find the product and complete a sale.':'افتح نقطة البيع وابحث عن المنتج وأكمل البيع.',
    'Review the stock movement and record a return if needed.':'راجع حركة المخزون وسجّل مرتجعًا عند الحاجة.',
    'Create a purchase order, confirm it and receive the delivery.':'أنشئ طلب شراء وأكّده وسجّل استلامه.',
    'Return to the dashboard to review the branch totals.':'ارجع للوحة التحكم لمراجعة إجماليات الفرع.',
    'Connecting…':'جارٍ الاتصال…','Connected':'متصل','API unavailable':'الاتصال غير متاح',
    'No sales recorded today.':'لا توجد مبيعات اليوم.','Stock levels look good.':'كميات المخزون جيدة.',
    'No products match.':'لا توجد منتجات مطابقة.','No products yet':'لا توجد منتجات بعد','No matching products':'لا توجد منتجات مطابقة',
    'Your basket is empty.':'السلة فارغة.','No inventory balances yet.':'لا توجد أرصدة مخزون بعد.',
    'No purchase orders yet.':'لا توجد طلبات شراء بعد.','No sales found':'لا توجد فواتير',
    'No returnable items':'لا توجد أصناف قابلة للإرجاع','No returns recorded yet.':'لا توجد مرتجعات بعد.',
    'No suppliers yet.':'لا يوجد موردون بعد.','Confirm':'تأكيد','Receive':'استلام','draft':'مسودة','ordered':'مؤكد',
    'received':'مستلم','cancelled':'ملغى','expired':'منتهي','restock':'إعادة للمخزون','writeOff':'استبعاد',
    'Search name, SKU, barcode…':'ابحث بالاسم أو الرمز أو الباركود…','Scan or type barcode':'امسح الباركود أو اكتبه',
    'Scan barcode or type product name':'امسح الباركود أو اكتب اسم المنتج','e.g. Milk 1 L':'مثال حليب ١ لتر',
    'Defaults to barcode':'يُستخدم الباركود تلقائيًا','General':'عام','Optional':'اختياري',
    'Physical count, damaged stock…':'جرد فعلي، تلف في المخزون…','Select or enter supplier name':'اختر المورد أو اكتب اسمه',
    'Add sample products':'إضافة منتجات تجريبية',
    'Add a name, price and quantity. Product codes are generated automatically.':'أدخل الاسم والسعر والكمية، وسيُنشأ رمز المنتج تلقائيًا.',
    'Enter a name, price and quantity. A product code is generated automatically.':'أدخل الاسم والسعر والكمية، وسيُنشأ رمز المنتج تلقائيًا.',
    'Barcode (optional)':'الباركود (اختياري)','Generated automatically':'يُنشأ تلقائيًا',
    'Sample products added':'تمت إضافة المنتجات التجريبية','Sample products already exist':'المنتجات التجريبية موجودة مسبقًا',
    'Choose a branch first.':'اختر فرعًا أولًا.',
    'Add a product with its name, price and starting quantity.':'أضف منتجًا باسمه وسعره وكميته الافتتاحية.',
    'Milk 1 L':'حليب ١ لتر','Coffee 250 g':'قهوة ٢٥٠ غرام','Bread loaf':'رغيف خبز',
    'Orange juice 1 L':'عصير برتقال ١ لتر','Rice 1 kg':'أرز ١ كغ','Apples 1 kg':'تفاح ١ كغ',
    'Dairy':'ألبان','Pantry':'مواد غذائية','Bakery':'مخبوزات','Drinks':'مشروبات','Produce':'خضار وفواكه',
    'Build a basket and complete a checkout.':'أضف الأصناف إلى السلة وأكمل عملية البيع.',
    'Recent sales':'المبيعات الأخيرة','Select shop':'اختر الفرع','Open navigation':'فتح القائمة'
  };
  const original = new WeakMap();
  const attributes = new WeakMap();
  let language = localStorage.getItem('shoplite-language') === 'ar' ? 'ar' : 'en';
  let theme = localStorage.getItem('shoplite-theme') === 'dark' ? 'dark' : 'light';
  function translateText(value) {
    const key = value.trim();
    if (language !== 'ar') return value;
    if (ar[key]) return value.replace(key, ar[key]);
    for (const [name, translated] of Object.entries(ar)) {
      if (key.startsWith(name + ' · ')) return value.replace(name, translated);
    }
    if (key.includes(' in stock')) return value.replace(/(\d+) in stock/g, 'متوفر: $1');
    if (/^\d+ left$/.test(key)) return value.replace(key, 'المتبقي: ' + key.split(' ')[0]);
    if (key.startsWith('Sale complete · ')) return value.replace('Sale complete', 'اكتمل البيع');
    if (key.startsWith('Return recorded · refund ')) return value.replace('Return recorded · refund', 'تم تسجيل المرتجع · المبلغ');
    const match = key.match(/^(＋ )?(.+?) · (.+)$/);
    if (match && ar[match[2]]) return value.replace(key, (match[1] || '') + ar[match[2]]);
    return value;
  }
  function visit(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      if (root.parentElement?.closest('script,style,[translate="no"]')) return;
      const previous = original.get(root);
      const source = previous && root.nodeValue === previous.rendered ? previous.source : root.nodeValue;
      const rendered = translateText(source);
      original.set(root, { source, rendered });
      if (root.nodeValue !== rendered) root.nodeValue = rendered;
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE) {
      if (root.matches('script,style,[translate="no"]')) return;
      for (const attr of ['placeholder','aria-label']) {
        if (!root.hasAttribute(attr)) continue;
        let saved = attributes.get(root) || {};
        const current = root.getAttribute(attr);
        const source = saved[attr] && current === saved[attr].rendered ? saved[attr].source : current;
        const rendered = translateText(source);
        saved[attr] = { source, rendered }; attributes.set(root, saved);
        if (current !== rendered) root.setAttribute(attr, rendered);
      }
    }
    for (const child of root.childNodes) visit(child);
  }
  function applyAppearance() {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dataset.theme = theme;
    const langButton = document.querySelector('#language-toggle');
    const themeButton = document.querySelector('#theme-toggle');
    if (langButton) langButton.textContent = language === 'ar' ? 'English' : 'العربية';
    if (themeButton) themeButton.textContent = language === 'ar'
      ? (theme === 'dark' ? 'فاتح' : 'داكن') : (theme === 'dark' ? 'Light' : 'Dark');
    visit(document.body);
  }
  document.addEventListener('DOMContentLoaded', () => {
    applyAppearance();
    document.querySelector('#language-toggle').addEventListener('click', () => {
      language = language === 'ar' ? 'en' : 'ar';
      localStorage.setItem('shoplite-language', language); applyAppearance();
    });
    document.querySelector('#theme-toggle').setAttribute('translate','no');
    document.querySelector('#theme-toggle').addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('shoplite-theme', theme); applyAppearance();
    });
    new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'characterData') visit(record.target);
        else for (const node of record.addedNodes) visit(node);
      }
    }).observe(document.body, { childList:true, characterData:true, subtree:true });
  });
})();
