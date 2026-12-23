/* Home > Official Teaser: click-to-load YouTube player (loads only on click; starts with sound) */
(function(){
  var box=document.getElementById('tzPlayer'),btn=document.getElementById('tzPlay');if(!box||!btn)return;
  btn.addEventListener('click',function(){
    var f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+box.getAttribute('data-id')+'?autoplay=1&rel=0&modestbranding=1&playsinline=1';
    f.title='Atlantic Sim Racing League - Official Teaser';f.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
    box.innerHTML='';box.appendChild(f);box.classList.add('playing');
  });
})();
