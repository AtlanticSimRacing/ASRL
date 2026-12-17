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
    var same=u.pathname.replace(/index\.html$/,'')===location.pathname.replace(/index\.html$/,'');
    if(same&&u.hash)return;                     /* in-page anchor: normal scroll */
    if(same&&u.search===location.search){        /* logo on the home page: back to the very start */
      e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});return;
    }
    if(reduce)return;
    e.preventDefault();go(u.href);
  });
})();
