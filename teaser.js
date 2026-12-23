/* Home > Official Teaser: click-to-load YouTube player. Starts with sound. YouTube's own bar/title are hidden;
   our own small controls (play, seek, mute, fullscreen) fade away after ~1.5s of no movement. */
(function(){
  var box=document.getElementById('tzPlayer'),btn=document.getElementById('tzPlay');if(!box||!btn)return;
  var fr,shield,bar,pp,prog,fill,mu,fs,state=-1,dur=0,cur=0,muted=false,idleT=0,hs=0,ready=false,started=false;
  var I={play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zm6 0h4v14h-4z"/></svg>',
    vol:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    mute:'<svg viewBox="0 0 24 24"><path d="M16.5 12A4.5 4.5 0 0 0 14 8v2.2l2.5 2.5zM19 12a7 7 0 0 1-.9 3.4l1.5 1.5A9 9 0 0 0 21 12a9 9 0 0 0-7-8.8v2.1A7 7 0 0 1 19 12zM4.3 3 3 4.3 7.7 9H3v6h4l5 5v-6.7l4.3 4.3a7 7 0 0 1-2.3 1.2v2.1a9 9 0 0 0 3.6-1.8l2.1 2.1 1.3-1.3L4.3 3zM12 4 9.9 6.1 12 8.2z"/></svg>',
    full:'<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7zm-2-4h2V7h3V5H5zm12 7h-3v2h5v-5h-2zM14 5v2h3v3h2V5z"/></svg>'};
  function cmd(f,a){try{fr.contentWindow.postMessage(JSON.stringify({event:'command',func:f,args:a||[]}),'*')}catch(e){}}
  function paint(){
    if(state===1)box.classList.add('live');box.classList.toggle('ended',state===0);var playing=state===1||state===3;box.classList.toggle('paused',!playing);
    pp.innerHTML=playing?I.pause:I.play;pp.setAttribute('aria-label',playing?'Pause':'Play');
    mu.innerHTML=muted?I.mute:I.vol;mu.setAttribute('aria-label',muted?'Unmute':'Mute');
    fill.style.width=(dur?Math.min(100,cur/dur*100):0)+'%';
  }
  function wake(){box.classList.remove('idle');clearTimeout(idleT);idleT=setTimeout(function(){box.classList.add('idle')},1500)}
  function toggle(){if(state===0){cmd('seekTo',[0,true]);cmd('playVideo');state=1}else if(state===1||state===3){cmd('pauseVideo');state=2}else{cmd('playVideo');state=1}paint()}
  function msg(e){
    if(!fr||e.source!==fr.contentWindow)return;var d;try{d=typeof e.data==='string'?JSON.parse(e.data):e.data}catch(x){return}
    if(!d)return;ready=true;clearInterval(hs);
    var i=d.info;if(d.event==='infoDelivery'&&i){if(i.playerState!==undefined)state=i.playerState;if(i.currentTime!==undefined)cur=i.currentTime;if(i.duration)dur=i.duration;if(i.muted!==undefined)muted=!!i.muted;paint()}
    else if(d.event==='onStateChange'){state=d.info;paint()}
  }
  btn.addEventListener('click',function(){if(fr)return;
    fr=document.createElement('iframe');
    fr.src='https://www.youtube-nocookie.com/embed/'+box.getAttribute('data-id')+'?autoplay=1&controls=0&disablekb=1&fs=0&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&enablejsapi=1&origin='+encodeURIComponent(location.origin);
    fr.title='Atlantic Sim Racing League - Official Teaser';fr.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';fr.referrerPolicy='strict-origin-when-cross-origin';
    shield=document.createElement('button');shield.type='button';shield.className='tz-shield';shield.setAttribute('aria-label','Play or pause');
    bar=document.createElement('div');bar.className='tz-bar';
    pp=document.createElement('button');pp.type='button';
    prog=document.createElement('div');prog.className='tz-prog';prog.innerHTML='<i><b></b></i>';fill=prog.querySelector('b');
    mu=document.createElement('button');mu.type='button';
    fs=document.createElement('button');fs.type='button';fs.innerHTML=I.full;fs.setAttribute('aria-label','Fullscreen');
    bar.appendChild(pp);bar.appendChild(prog);bar.appendChild(mu);if(box.requestFullscreen||box.webkitRequestFullscreen)bar.appendChild(fs);
    btn.className='tz-poster';btn.setAttribute('aria-label','Replay');btn.onclick=null;box.insertBefore(fr,btn);box.insertBefore(shield,btn);box.insertBefore(bar,btn);box.classList.add('playing');setTimeout(function(){box.classList.add('live')},6000);
    state=3;paint();wake();
    window.addEventListener('message',msg);
    if('IntersectionObserver' in window)new IntersectionObserver(function(en){if(!en[0].isIntersecting&&(state===1||state===3)){cmd('pauseVideo');state=2;paint()}},{threshold:.2}).observe(box);
    fr.addEventListener('load',function(){var n=0;hs=setInterval(function(){try{fr.contentWindow.postMessage(JSON.stringify({event:'listening',id:'tz',channel:'widget'}),'*')}catch(e){}if(ready||++n>20)clearInterval(hs)},400)});
    btn.addEventListener('click',function(e){if(box.classList.contains('ended')){e.stopPropagation();cmd('seekTo',[0,true]);cmd('playVideo');state=1;paint();wake()}});
    shield.addEventListener('click',function(){toggle();wake()});
    pp.addEventListener('click',function(){toggle();wake()});
    mu.addEventListener('click',function(){if(muted){cmd('unMute');muted=false}else{cmd('mute');muted=true}paint();wake()});
    fs.addEventListener('click',function(){if(document.fullscreenElement||document.webkitFullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else{(box.requestFullscreen||box.webkitRequestFullscreen).call(box)}wake()});
    prog.addEventListener('click',function(e){var r=prog.getBoundingClientRect();if(dur){cmd('seekTo',[dur*Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),true]);wake()}});
    ['mousemove','mouseenter','touchstart','pointerdown'].forEach(function(t){box.addEventListener(t,wake,{passive:true})});
    window.addEventListener('blur',function(){setTimeout(function(){if(document.activeElement===fr)wake()},0)});
    box.addEventListener('mouseleave',function(){clearTimeout(idleT);if(state===1)box.classList.add('idle')});
  });
})();
