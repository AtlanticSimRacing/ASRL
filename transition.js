/* Page transitions: a cyan sheet with the ASRL logo sweeps over the screen, the next page loads behind it, then the sheet sweeps away. */
(function(){
  var R=document.documentElement,K='asr_pt',ov=document.getElementById('pt');
  if(!ov)return;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var busy=false;
  function exit(){
    if(!R.classList.contains('pt-in'))return;
    requestAnimationFrame(function(){requestAnimationFrame(function(){
      R.classList.add('pt-exit');R.classList.remove('pt-in');
      setTimeout(function(){R.classList.remove('pt-exit')},1100);
    })});
  }
  function arrive(){
    if(!R.classList.contains('pt-in'))return;
    if(document.readyState==='complete')setTimeout(exit,260);
    else window.addEventListener('load',function(){setTimeout(exit,260)});
    setTimeout(exit,3500); /* never leave the sheet up if something is slow */
  }
  arrive();
  /* logo pressed from further down the home page: a fresh start (scroll to the top before the page is shown) */
  try{if(sessionStorage.getItem('asr_top')){sessionStorage.removeItem('asr_top');history.scrollRestoration='manual';scrollTo(0,0);
    window.addEventListener('load',function(){scrollTo(0,0);setTimeout(function(){scrollTo(0,0);history.scrollRestoration='auto'},300)})}}catch(_){}
  window.addEventListener('pageshow',function(e){
    if(e.persisted){busy=false;R.classList.remove('pt-go','pt-in','pt-exit')}
  });
  function go(url){
    if(busy)return;busy=true;
    try{sessionStorage.setItem(K,'1')}catch(_){}
    R.classList.add('pt-go');
    setTimeout(function(){location.href=url},reduce?0:640);
  }
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var a=e.target.closest&&e.target.closest('a[href]');
    if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;
    var u;try{u=new URL(a.href,location.href)}catch(_){return}
    if(u.protocol!==location.protocol||u.host!==location.host)return;
    var nrm=function(p){return p.replace(/index\.html$/,'').replace(/\.html$/,'').replace(/\/$/,'')},same=nrm(u.pathname)===nrm(location.pathname);
    if(same&&u.hash)return;                     /* in-page anchor: normal scroll */
    if(same&&u.search===location.search){        /* logo on the home page: back to the very start */
      e.preventDefault();
      var st=document.getElementById('stage');
      if(!reduce&&st&&scrollY>st.offsetTop+st.offsetHeight*.55){   /* well past the car animation: same blue wipe as other pages, then restart the page */
        try{sessionStorage.setItem('asr_top','1')}catch(_){}
        go(location.pathname+location.search);return;
      }
      window.scrollTo({top:0,behavior:'smooth'});return;
    }
    if(reduce)return;
    e.preventDefault();go(u.href);
  });

  /* affiliate dropdown: close it once a link has been used, and let it reopen on the next hover */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('.nav-dd .dd a');if(!a)return;
    var dd=a.closest('.nav-dd');dd.classList.add('shut');
    try{a.blur()}catch(_){}
    dd.addEventListener('mouseleave',function once(){dd.classList.remove('shut');dd.removeEventListener('mouseleave',once)});
  },true);
  window.addEventListener('pageshow',function(){[].forEach.call(document.querySelectorAll('.nav-dd.shut'),function(d){d.classList.remove('shut')})});
})();

/* phones, sub-pages: the 3-line button opens the menu (the home page does this in main.js) */
(function () {
  if (document.getElementById('stage')) return;
  var b = document.getElementById('joinBtn'), m = document.getElementById('jm'); if (!b || !m) return;
  var set = function (on) { m.classList.toggle('open', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); };
  b.addEventListener('click', function (e) { if (innerWidth > 700) return; e.preventDefault(); e.stopImmediatePropagation(); set(!m.classList.contains('open')); }, true);
  document.addEventListener('click', function (e) { if (!e.target.closest('#jm,#joinBtn')) set(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  addEventListener('resize', function () { if (innerWidth > 700) set(false); });
})();
