/* Fluid unveil: a greyscale car sits on top; moving the cursor melts liquid holes through it to reveal the livery. */
(function(){
  var box=document.getElementById('uv'),cv=document.getElementById('uvT'),hint=document.getElementById('uvHint');
  if(!box||!cv)return;
  var ctx=cv.getContext('2d'),mk=document.createElement('canvas'),mx=mk.getContext('2d',{willReadFrequently:true});
  var top=new Image(),ready=false,W=0,H=0,S=4,blobs=[],raf=0,visible=false,lastIn=0,last=null,touched=false;
  if(window.matchMedia&&matchMedia('(pointer:coarse)').matches&&hint)hint.textContent='Drag your finger over the car';
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  top.onload=function(){ready=true;size();draw(performance.now())};
  top.src='car-reveal-mono.jpg';

  function size(){
    var r=box.getBoundingClientRect();if(!r.width)return;
    var d=Math.min(window.devicePixelRatio||1,2);
    W=Math.round(r.width*d);H=Math.round(r.height*d);
    cv.width=W;cv.height=H;
    mk.width=Math.max(8,Math.round(r.width/S*1.0));mk.height=Math.max(8,Math.round(r.height/S*1.0));
    draw(performance.now());
  }
  function add(x,y,speed){
    var r=box.getBoundingClientRect(),k=mk.width/r.width;
    var base=Math.min(r.width*0.1,88)*(0.75+Math.min(speed,40)/40*0.7);
    blobs.push({x:x*k,y:y*k,r:base*k,t0:performance.now(),life:900+Math.random()*700,ph:Math.random()*6.28,lob:3+((Math.random()*2)|0)});
    if(blobs.length>140)blobs.shift();
    kick();
  }
  function move(px,py,auto){
    var r=box.getBoundingClientRect(),x=px-r.left,y=py-r.top;
    if(x<0||y<0||x>r.width||y>r.height){last=null;return}
    if(last){
      var dx=x-last.x,dy=y-last.y,dist=Math.sqrt(dx*dx+dy*dy);
      if(dist<10)return;
      var step=Math.max(12,Math.min(r.width*0.03,34)),n=Math.max(1,Math.floor(dist/step));
      for(var i=1;i<=n;i++)add(last.x+dx*i/n,last.y+dy*i/n,dist);
    }else add(x,y,8);
    last={x:x,y:y};
    if(!auto){lastIn=performance.now();if(!touched){touched=true;if(hint)hint.classList.add('gone')}}
  }
  function kick(){if(!raf&&ready)raf=requestAnimationFrame(loop)}

  function draw(now){
    if(!ready||!W)return;
    var w=mk.width,h=mk.height;
    mx.clearRect(0,0,w,h);
    for(var i=blobs.length-1;i>=0;i--){
      var b=blobs[i],t=(now-b.t0)/b.life;
      if(t>=1){blobs.splice(i,1);continue}
      var e=t<0.35?1:1-Math.pow((t-0.35)/0.65,1.6),rr=b.r*e;if(rr<0.6)continue;
      for(var l=0;l<b.lob;l++){
        var a=b.ph+l*6.283/b.lob+now*0.0016*(l%2?1:-1),o=rr*0.34;
        var cx=b.x+Math.cos(a)*o,cy=b.y+Math.sin(a)*o,rad=rr*(0.78+0.16*Math.sin(b.ph*3+l+now*0.003));
        var g=mx.createRadialGradient(cx,cy,0,cx,cy,rad);
        g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(0.55,'rgba(0,0,0,.75)');g.addColorStop(1,'rgba(0,0,0,0)');
        mx.fillStyle=g;mx.beginPath();mx.arc(cx,cy,rad,0,6.283);mx.fill();
      }
    }
    /* threshold the accumulated alpha so overlapping blobs fuse into one liquid shape */
    var im=mx.getImageData(0,0,w,h),d=im.data;
    for(var p=3;p<d.length;p+=4){var a2=d[p];a2=(a2-70)*3.2;d[p]=a2<0?0:a2>255?255:a2}
    mx.putImageData(im,0,0);
    ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,W,H);
    ctx.drawImage(top,0,0,W,H);
    ctx.globalCompositeOperation='destination-out';
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(mk,0,0,W,H);
    ctx.globalCompositeOperation='source-over';
  }
  function auto(now){
    /* idle (and touch) demo: an invisible cursor wanders over the car */
    if(reduce||!visible||now-lastIn<2600)return;
    var r=box.getBoundingClientRect(),u=now*0.00042;
    var x=r.left+r.width*(0.5+0.36*Math.sin(u*1.7)+0.08*Math.sin(u*5.1)),y=r.top+r.height*(0.5+0.26*Math.sin(u*2.3+1)+0.06*Math.cos(u*4.3));
    move(x,y,true);
  }
  function loop(now){
    raf=0;auto(now);draw(now);
    if(blobs.length||(visible&&!reduce))raf=requestAnimationFrame(loop);
  }

  box.addEventListener('pointermove',function(e){move(e.clientX,e.clientY)},{passive:true});
  box.addEventListener('pointerdown',function(e){last=null;move(e.clientX,e.clientY)},{passive:true});
  box.addEventListener('pointerleave',function(){last=null});
  if('ResizeObserver' in window)new ResizeObserver(size).observe(box);else window.addEventListener('resize',size);
  if('IntersectionObserver' in window)new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible)kick()},{threshold:.15}).observe(box);else{visible=true;kick()}
})();
