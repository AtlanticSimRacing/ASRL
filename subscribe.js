(function(){
  /* fit the title to exactly the width of the subtitle under it */
  function fit(){var h=document.getElementById('subTitle'),l=h&&h.parentNode.querySelector('.lead');if(!h||!l)return;h.style.fontSize='';var hw=h.getBoundingClientRect().width,lw=l.getBoundingClientRect().width,fs=parseFloat(getComputedStyle(h).fontSize);if(hw>0&&lw>0)h.style.fontSize=(fs*lw/hw).toFixed(2)+'px'}
  fit();window.addEventListener('resize',fit);window.addEventListener('load',fit);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);

  var f=document.getElementById('subForm'),out=document.getElementById('subStatus'),btn=document.getElementById('subBtn');
  if(!f)return;
  var TO='AtlanticSimRacing@outlook.com';
  function say(m,k){out.textContent=m;out.className='fstatus '+(k||'')}
  f.agree.addEventListener('change',function(){document.getElementById('subChk').classList.remove('ok');if(f.agree.checked){document.getElementById('subChk').classList.remove('bad');if(out.className.indexOf('err')>-1)say('')}});
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var email=f.email.value.trim();
    if(f._honey.value)return;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){say('Please enter a valid email address.','err');f.email.focus();return}
    if(!f.agree.checked){say('Please tick the box to accept the Privacy Policy.','err');var c=document.getElementById('subChk');c.classList.remove('bad');void c.offsetWidth;c.classList.add('bad');return}
    document.getElementById('subChk').classList.add('ok');
    btn.disabled=true;say('Subscribing\u2026');
    function post(){return fetch('https://formsubmit.co/ajax/'+TO,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify({email:email,message:'New newsletter subscriber: '+email,_subject:'New ASRL subscriber',_template:'table',_captcha:'false'})})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(d){if(!r.ok||!(d.success===true||d.success==='true'))throw new Error('fail')})})}
    post().catch(function(){return new Promise(function(r){setTimeout(r,2500)}).then(post)}).then(function(){
      say('Thanks! You\u2019re subscribed.','ok');f.reset();document.getElementById('subChk').classList.remove('ok');btn.disabled=false;
    },function(){say('Sorry, that didn\u2019t go through. Please try again, or use the Contact page.','err');btn.disabled=false});
  });
})();
