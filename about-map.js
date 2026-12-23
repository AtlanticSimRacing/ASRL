/* Home > About Us: the Atlantic provinces as a floating hologram (cyan/white, scan lines + sweep like the sponsors globe). Real 3D: slow yaw turn, fixed camera elevation. */
(function(){
  var fig=document.getElementById('aboutMap'),D=window.ASR_GLOBE;if(!fig||!D)return;
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,RAD=Math.PI/180;
  var cv=fig.querySelector('canvas'),ctx=cv.getContext('2d');
  var raw=[];for(var k in D.prov)D.prov[k].forEach(function(r){if(r.length>=8)raw.push(r)});
  var KX=Math.cos(47*RAD),x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  var polys=raw.map(function(r){var o=[];for(var i=0;i<r.length;i+=2){var u=(r[i]/20+60)*KX,v=r[i+1]/20-51;o.push(u,v);x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}return o});
  var mx=(x0+x1)/2,my=(y0+y1)/2;polys.forEach(function(o){for(var i=0;i<o.length;i+=2){o[i]-=mx;o[i+1]-=my}});
  var E=52*RAD,SE=Math.sin(E),CE=Math.cos(E),YAW0=-16*RAD,YSW=20*RAD,LAYERS=20;
  var W=0,dpr=1,S=1,H=0,clk=0,last=0,raf=0,vis=false,pts=polys.map(function(o){return new Float32Array(o.length)});
  function size(){var r=fig.getBoundingClientRect();W=Math.max(140,Math.round(r.width));dpr=Math.min(2,window.devicePixelRatio||1);cv.width=cv.height=Math.round(W*dpr);
    var m=0;for(var s=-1;s<=1;s+=.25){var yw=YAW0+s*YSW,c=Math.cos(yw),sn=Math.sin(yw);polys.forEach(function(o){for(var i=0;i<o.length;i+=2){var a=o[i]*c-o[i+1]*sn,b=o[i]*sn+o[i+1]*c;m=Math.max(m,Math.abs(a)/.5,Math.abs(b)*SE/.4)}})}
    S=W/m*1.04;H=S*.2}
  function rot(yw){var c=Math.cos(yw),sn=Math.sin(yw);polys.forEach(function(o,n){var p=pts[n];for(var i=0;i<o.length;i+=2){var a=o[i]*c-o[i+1]*sn,b=o[i]*sn+o[i+1]*c;p[i]=W/2+a*S;p[i+1]=W*.5-b*S*SE}})}
  function path(n,dz,close){var p=pts[n],yy=-dz*CE;ctx.beginPath();for(var i=0;i<p.length;i+=2)i?ctx.lineTo(p[i],p[i+1]+yy):ctx.moveTo(p[i],p[i+1]+yy);if(close)ctx.closePath()}
  function all(dz,fn){for(var n=0;n<pts.length;n++){path(n,dz,true);fn()}}
  function draw(){
    var yw=YAW0+(RM?0:Math.sin(clk*.45)*YSW),fl=RM?1:(.95+.05*Math.sin(clk*31)*Math.sin(clk*7.3)),n,i;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(dpr,0,0,dpr,0,0);
    rot(yw);ctx.globalAlpha=fl;ctx.lineJoin='round';
    // soft projector glow on the floor under the map
    var g=ctx.createRadialGradient(W/2,W*.62,0,W/2,W*.62,W*.42);g.addColorStop(0,'rgba(56,206,252,.20)');g.addColorStop(1,'rgba(56,206,252,0)');
    ctx.save();ctx.translate(0,W*.62);ctx.scale(1,.42);ctx.translate(0,-W*.62);ctx.fillStyle=g;ctx.beginPath();ctx.arc(W/2,W*.62,W*.42,0,6.2832);ctx.fill();ctx.restore();
    // base outline
    ctx.strokeStyle='rgba(56,206,252,.55)';ctx.lineWidth=1;ctx.shadowColor='#38cefc';ctx.shadowBlur=6;all(0,function(){ctx.stroke()});ctx.shadowBlur=0;
    // volume: stacked translucent slices (additive, so the body glows brighter toward the edges)
    ctx.globalCompositeOperation='lighter';
    for(i=1;i<LAYERS;i++){var z=H*i/LAYERS;ctx.fillStyle='rgba(56,206,252,.045)';ctx.strokeStyle='rgba(56,206,252,'+(.10+.12*i/LAYERS)+')';ctx.lineWidth=.8;all(z,function(){ctx.fill();ctx.stroke()})}
    ctx.globalCompositeOperation='source-over';
    // vertical edge beams (a few per coastline)
    ctx.strokeStyle='rgba(120,225,255,.22)';ctx.lineWidth=.7;ctx.beginPath();
    pts.forEach(function(p,m){var st=Math.max(2,Math.round(p.length/2/26))*2;for(var j=0;j<p.length;j+=st){ctx.moveTo(p[j],p[j+1]);ctx.lineTo(p[j],p[j+1]-H*CE)}});ctx.stroke();
    // top face: lit, scan lines and a moving sweep clipped to the land
    ctx.save();ctx.beginPath();pts.forEach(function(p,m){var yy=-H*CE;for(var j=0;j<p.length;j+=2)j?ctx.lineTo(p[j],p[j+1]+yy):ctx.moveTo(p[j],p[j+1]+yy);ctx.closePath()});ctx.clip();
    var gr=ctx.createLinearGradient(0,W*.1,0,W*.8);gr.addColorStop(0,'rgba(255,255,255,.46)');gr.addColorStop(1,'rgba(150,230,255,.30)');ctx.fillStyle=gr;ctx.fillRect(0,0,W,W);
    ctx.fillStyle='rgba(5,15,30,.30)';for(i=0;i<W;i+=3)ctx.fillRect(0,i,W,1);
    if(!RM){var y=((clk*80)%(W+80))-40,sw=ctx.createLinearGradient(0,y-30,0,y+30);sw.addColorStop(0,'rgba(255,255,255,0)');sw.addColorStop(.5,'rgba(255,255,255,.55)');sw.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=sw;ctx.fillRect(0,y-30,W,60)}
    ctx.restore();
    ctx.shadowColor='#fff';ctx.shadowBlur=10;ctx.strokeStyle='#fff';ctx.lineWidth=1.3;all(H,function(){ctx.stroke()});ctx.shadowBlur=0;
    ctx.globalAlpha=1;
  }
  function frame(t){raf=0;if(!vis)return;var dt=Math.min(.05,(t-last)/1000);last=t;clk+=dt;draw();raf=requestAnimationFrame(frame)}
  function go(){if(RM){draw();return}if(!raf&&vis){last=performance.now();raf=requestAnimationFrame(frame)}}
  size();draw();
  addEventListener('resize',function(){size();draw()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)go()},{threshold:.05}).observe(fig);else{vis=true;go()}
})();
