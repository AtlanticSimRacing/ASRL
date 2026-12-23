/* Home > Get on the Grid: countdown to Jan 15, 8:30 PM (Atlantic) */
(function(){
  var box=document.getElementById('gCount');if(!box)return;
  var to=Date.parse(box.getAttribute('data-to')),el={d:document.getElementById('gcD'),h:document.getElementById('gcH'),m:document.getElementById('gcM'),s:document.getElementById('gcS')},t=0;
  function p(n){return n<10?'0'+n:''+n}
  function tick(){
    var ms=to-Date.now();
    if(ms<=0){box.classList.add('done');box.querySelector('.gc-lab').textContent='Green flag';box.querySelector('.gc-t').innerHTML='<div class="gc-go"><b>It\u2019s race time</b></div>';box.querySelector('.gc-d').textContent='Jan 15 \u00b7 8:30 PM';clearInterval(t);return}
    var s=Math.floor(ms/1000);el.d.textContent=Math.floor(s/86400);el.h.textContent=p(Math.floor(s%86400/3600));el.m.textContent=p(Math.floor(s%3600/60));el.s.textContent=p(s%60);
  }
  tick();t=setInterval(tick,1000);
})();
