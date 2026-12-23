/* Home > About Us: holographic 3D-ish map of Atlantic Canada (same look as the sponsors globe: cyan dots, white lit provinces, scan lines + sweep) */
(function(){
  var fig=document.getElementById('aboutMap'),D=window.ASR_GLOBE;if(!fig||!D)return;
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,RAD=Math.PI/180;
  var cv=fig.querySelector('canvas'),ctx=cv.getContext('2d');
  var prov=[];for(var k in D.prov)D.prov[k].forEach(function(r){if(r.length>=8)prov.push(r)});
  var L0=-60,P0=51,KX=Math.cos(47*RAD);
  var W=0,dpr=1,S=1,clk=0,last=0,raf=0,vis=false;
  function ll(lon,lat){return [(lon-L0)*KX,(lat-P0)]}
  function fit(){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    prov.forEach(function(r){for(var i=0;i<r.length;i+=2){var p=ll(r[i]/20,r[i+1]/20);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])}});
    return {cx:(x0+x1)/2,cy:(y0+y1)/2,w:x1-x0,h:y1-y0}}
  var B=fit();
  var YAW=-14*RAD,TILT=.62,DEPTH=18;
  function pr(lon,lat,h,yaw){var p=ll(lon,lat),u=p[0]-B.cx,v=p[1]-B.cy,c=Math.cos(yaw),s=Math.sin(yaw),a=u*c-v*s,b=u*s+v*c,k=1/(1-b*.012*S/W*40);
    return [W/2+a*S*k,W*.53-b*S*TILT*k-h*k]}
  function size(){var r=fig.getBoundingClientRect();W=Math.max(120,Math.round(r.width));dpr=Math.min(2,window.devicePixelRatio||1);cv.width=cv.height=Math.round(W*dpr);
    var ex=Math.abs(Math.cos(YAW))*B.w+Math.abs(Math.sin(YAW))*B.h,ey=(Math.abs(Math.sin(YAW))*B.w+Math.abs(Math.cos(YAW))*B.h)*TILT;
    S=Math.min(W*.82/ex,W*.66/ey)}
  function poly(pts,h,yaw,close){ctx.beginPath();for(var i=0;i<pts.length;i+=2){var p=pr(pts[i]/20,pts[i+1]/20,h,yaw);i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])}if(close)ctx.closePath()}
  function draw(){
    var yaw=YAW+(RM?0:Math.sin(clk*.5)*.05),fl=RM?1:(.94+.06*Math.sin(clk*31)*Math.sin(clk*7.3)),i,j,p;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(dpr,0,0,dpr,0,0);
    var bg=ctx.createRadialGradient(W*.4,W*.35,W*.05,W/2,W/2,W*.75);bg.addColorStop(0,'rgba(56,206,252,.16)');bg.addColorStop(.7,'rgba(20,70,140,.12)');bg.addColorStop(1,'rgba(56,206,252,.22)');
    ctx.fillStyle='rgba(4,10,20,.92)';ctx.fillRect(0,0,W,W);ctx.fillStyle=bg;ctx.fillRect(0,0,W,W);
    ctx.globalAlpha=fl;
    // graticule on the ground plane
    ctx.lineWidth=.7;ctx.strokeStyle='rgba(56,206,252,.26)';
    for(i=40;i<=64;i+=2){ctx.beginPath();for(j=-74;j<=-44;j+=2){p=pr(j,i,0,yaw);j==-74?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1])}ctx.stroke()}
    for(i=-74;i<=-44;i+=2){ctx.beginPath();for(j=40;j<=64;j+=2){p=pr(i,j,0,yaw);j==40?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1])}ctx.stroke()}
    // land dots + coast of the surrounding region
    ctx.fillStyle='rgba(56,206,252,.7)';var d=D.dots;
    for(i=0;i<d.length;i+=2){var lo=d[i]/10,la=d[i+1]/10;if(lo<-74||lo>-44||la<40||la>64)continue;p=pr(lo,la,0,yaw);ctx.fillRect(p[0]-.7,p[1]-.7,1.5,1.5)}
    ctx.lineWidth=.9;ctx.strokeStyle='rgba(56,206,252,.7)';ctx.lineJoin='round';
    D.coast.forEach(function(c){ctx.beginPath();var pen=false;for(var m=0;m<c.length;m+=2){var lo=c[m]/20,la=c[m+1]/20;if(lo<-74||lo>-44||la<40||la>64){pen=false;continue}var q=pr(lo,la,0,yaw);pen?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);pen=true}ctx.stroke()});
    // extruded provinces: stacked cyan layers, lit white top
    var N=12,n;
    for(n=0;n<N;n++){var h=DEPTH*(n/N);ctx.fillStyle='rgba(56,206,252,'+(.05+.07*n/N)+')';ctx.strokeStyle='rgba(56,206,252,'+(.22+.3*n/N)+')';ctx.lineWidth=.9;
      prov.forEach(function(r){poly(r,h,yaw,true);ctx.fill();ctx.stroke()})}
    ctx.shadowColor='#fff';ctx.shadowBlur=9;ctx.fillStyle='rgba(255,255,255,.42)';ctx.strokeStyle='#fff';ctx.lineWidth=1.25;
    prov.forEach(function(r){poly(r,DEPTH,yaw,true);ctx.fill();ctx.stroke()});ctx.shadowBlur=0;
    ctx.fillStyle='#fff';var hd=D.hdots;for(i=0;i<hd.length;i+=2){p=pr(hd[i]/10,hd[i+1]/10,DEPTH,yaw);ctx.fillRect(p[0]-.7,p[1]-.7,1.4,1.4)}
    // pulse ring on the plane
    var c0=pr(-62,47.2,0,yaw),ph=RM?.5:(clk*.8)%1;ctx.strokeStyle='rgba(255,255,255,'+(.5*(1-ph))+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(c0[0],c0[1],(10+ph*W*.16),(10+ph*W*.16)*TILT,0,0,6.2832);ctx.stroke();
    // scan lines + moving sweep
    ctx.fillStyle='rgba(5,15,30,.22)';for(i=0;i<W;i+=3)ctx.fillRect(0,i,W,1);
    if(!RM){var y=((clk*70)%(W+60))-30,sw=ctx.createLinearGradient(0,y-24,0,y+24);sw.addColorStop(0,'rgba(56,206,252,0)');sw.addColorStop(.5,'rgba(56,206,252,.2)');sw.addColorStop(1,'rgba(56,206,252,0)');ctx.fillStyle=sw;ctx.fillRect(0,y-24,W,48)}
    ctx.globalAlpha=1;
  }
  function frame(t){raf=0;if(!vis)return;var dt=Math.min(.05,(t-last)/1000);last=t;clk+=dt;draw();raf=requestAnimationFrame(frame)}
  function go(){if(RM){draw();return}if(!raf&&vis){last=performance.now();raf=requestAnimationFrame(frame)}}
  size();draw();
  addEventListener('resize',function(){size();draw()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;vis?go():0},{threshold:.05}).observe(fig);else{vis=true;go()}
})();
