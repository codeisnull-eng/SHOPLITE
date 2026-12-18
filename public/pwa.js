(() => {
  let installPrompt = null;
  const install = document.querySelector('#install-app');
  const dialog = document.querySelector('#install-help');
  const backdrop = document.querySelector('#menu-backdrop');
  const sidebar = document.querySelector('#sidebar');
  const menu = document.querySelector('#menu');
  function closeMenu(){sidebar.classList.remove('open');backdrop.hidden=true}
  menu.addEventListener('click',()=>{backdrop.hidden=!sidebar.classList.contains('open')});
  document.querySelector('#quick-more').addEventListener('click',()=>{sidebar.classList.add('open');backdrop.hidden=false});
  backdrop.addEventListener('click',closeMenu);
  sidebar.addEventListener('click',e=>{if(e.target.closest('[data-page]'))closeMenu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
  document.querySelector('.quick-nav [data-go="dashboard"]').classList.add('active');
  const banner=document.querySelector('#connection-banner');
  function connection(){banner.hidden=navigator.onLine}
  window.addEventListener('online',connection);
  window.addEventListener('offline',connection);
  connection();
  if('serviceWorker' in navigator){
    window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
  }
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
  window.addEventListener('appinstalled',()=>{installPrompt=null;install.hidden=true});
  if(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.hidden=true;
  install.addEventListener('click',async()=>{
    if(installPrompt){
      const prompt=installPrompt;installPrompt=null;
      await prompt.prompt();return;
    }
    const ar=document.documentElement.lang==='ar';
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    document.querySelector('#install-title').textContent=ar?'إضافة ShopLite للشاشة الرئيسية':'Add ShopLite to your home screen';
    document.querySelector('#install-instructions').textContent=ar
      ? (ios?'في Safari اضغط مشاركة، ثم إضافة إلى الشاشة الرئيسية، ثم إضافة.':'افتح قائمة المتصفح واختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية.')
      : (ios?'In Safari, tap Share, then Add to Home Screen, then Add.':'Open the browser menu and choose Install app or Add to Home screen.');
    dialog.showModal();
  });
  document.querySelector('#install-close').onclick=()=>dialog.close();
})();
