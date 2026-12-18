/* Holographic globe shown when hovering the "4 Provinces" tile (sponsors page).
   Map data: Natural Earth land (public domain) + Highcharts Map Collection, CC BY 4.0 (https://www.highcharts.com/collection/maps/). */
(function(){
  var D=window.ASR_GLOBE,tile=document.querySelector('.sh-map');
  if(!D||!tile)return;
  var NS='http://www.w3.org/2000/svg',RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  var ov=document.createElement('div');ov.className='gl-ov';ov.setAttribute('aria-hidden','true');
  ov.innerHTML='<svg class="gl-svg"><polyline class="gl-ln" pathLength="1"/><circle class="gl-d1" r="3.5"/><circle class="gl-d2" r="3"/></svg><canvas class="gl-c"></canvas><div class="gl-cap">Atlantic Canada</div>';
  document.body.appendChild(ov);
  var ln=ov.querySelector('.gl-ln'),d1=ov.querySelector('.gl-d1'),d2=ov.querySelector('.gl-d2'),cv=ov.querySelector('.gl-c'),cap=ov.querySelector('.gl-cap'),ctx=cv.getContext('2d');
  var dots=D.dots,hd=D.hdots,coast=D.coast,prov=[];
  for(var k in D.prov)D.prov[k].forEach(function(r){if(r.length>=8)prov.push(r)});
  var RAD=Math.PI/180,L0=-62,P0=46,raf=0,t0=0,on=false,curD=0,dpr=1;
  var cx=0,cy=0,R=0,r=0;
  function proj(lon,lat,l0,sp,cp){
    var la=lat*RAD,dl=(lon-l0)*RAD,cl=Math.cos(la),z=sp*Math.sin(la)+cp*cl*Math.cos(dl);
    return [cx+R*cl*Math.sin(dl),cy-R*(cp*Math.sin(la)-sp*cl*Math.cos(dl)),z];
  }
  function path(pts,l0,sp,cp,close){ // draws visible runs of a lon/lat polyline (units 1/20 deg)
    var pen=false,i,p;ctx.beginPath();
    for(i=0;i<pts.length;i+=2){p=proj(pts[i]/20,pts[i+1]/20,l0,sp,cp);
      if(p[2]>0){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true}}else pen=false}
  }
  function draw(now){
    var e=(now-t0)/1000,rot=RM?0:Math.sin(e*.55)*3.2,l0=L0+rot,P=P0+(RM?0:Math.sin(e*.4)*1.2),sp=Math.sin(P*RAD),cp=Math.cos(P*RAD);
    var g=Math.min(1,Math.max(0,(e-.28)/.45)),hl=Math.min(1,Math.max(0,(e-.7)/.5)),fl=RM?1:(.92+.08*Math.sin(e*31)*Math.sin(e*7.3));
    var s=curD*dpr;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    if(g<=0)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    cx=curD/2;cy=curD/2;r=curD/2-6;R=r*1.55;
    var sc=.86+.14*g;ctx.translate(cx*(1-sc),cy*(1-sc));ctx.scale(sc,sc);ctx.globalAlpha=g*fl;
    // body
    var gr=ctx.createRadialGradient(cx-r*.25,cy-r*.3,r*.1,cx,cy,r);
    gr.addColorStop(0,'rgba(56,206,252,.20)');gr.addColorStop(.7,'rgba(20,70,140,.16)');gr.addColorStop(1,'rgba(56,206,252,.34)');
    ctx.fillStyle='rgba(4,10,20,.9)';ctx.beginPath();ctx.arc(cx,cy,r,0,6.2832);ctx.fill();ctx.fillStyle=gr;ctx.fill();
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,6.2832);ctx.clip();
    // graticule
    ctx.lineWidth=.7;ctx.strokeStyle='rgba(56,206,252,.26)';var i,j,a;
    for(i=-75;i<=75;i+=15){ctx.beginPath();var pen=false;for(j=-180;j<=180;j+=4){a=proj(j,i,l0,sp,cp);if(a[2]>0){pen?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1]);pen=true}else pen=false}ctx.stroke()}
    for(i=-180;i<180;i+=15){ctx.beginPath();pen=false;for(j=-86;j<=86;j+=4){a=proj(i,j,l0,sp,cp);if(a[2]>0){pen?ctx.lineTo(a[0],a[1]):ctx.moveTo(a[0],a[1]);pen=true}else pen=false}ctx.stroke()}
    // land dots
    ctx.fillStyle='rgba(120,225,255,.62)';
    for(i=0;i<dots.length;i+=2){a=proj(dots[i]/10,dots[i+1]/10,l0,sp,cp);if(a[2]>.04){var q=1.25*(.55+.45*a[2]);ctx.fillRect(a[0]-q/2,a[1]-q/2,q,q)}}
    // coastlines
    ctx.lineWidth=.9;ctx.strokeStyle='rgba(150,235,255,.7)';ctx.lineJoin='round';
    for(i=0;i<coast.length;i++){path(coast[i],l0,sp,cp);ctx.stroke()}
    // Atlantic provinces: white
    if(hl>0){
      ctx.globalAlpha=g*fl*hl;ctx.shadowColor='#fff';ctx.shadowBlur=9;
      ctx.fillStyle='rgba(255,255,255,.42)';ctx.strokeStyle='#fff';ctx.lineWidth=1.25;
      for(i=0;i<prov.length;i++){path(prov[i],l0,sp,cp);ctx.closePath();ctx.fill();ctx.stroke()}
      ctx.shadowBlur=0;ctx.fillStyle='#fff';
      for(i=0;i<hd.length;i+=2){a=proj(hd[i]/10,hd[i+1]/10,l0,sp,cp);if(a[2]>.04)ctx.fillRect(a[0]-.7,a[1]-.7,1.4,1.4)}
      // pulse ring around the region
      var c=proj(-62,47.2,l0,sp,cp),ph=RM?.5:(e*.8)%1;
      ctx.strokeStyle='rgba(255,255,255,'+(.5*(1-ph))+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(c[0],c[1],10+ph*r*.22,0,6.2832);ctx.stroke();
      ctx.globalAlpha=g*fl;
    }
    // scan lines + moving sweep
    ctx.fillStyle='rgba(5,15,30,.22)';for(i=0;i<curD;i+=3)ctx.fillRect(0,i,curD,1);
    if(!RM){var y=((e*70)%(curD+60))-30,sw=ctx.createLinearGradient(0,y-24,0,y+24);sw.addColorStop(0,'rgba(56,206,252,0)');sw.addColorStop(.5,'rgba(120,230,255,.22)');sw.addColorStop(1,'rgba(56,206,252,0)');ctx.fillStyle=sw;ctx.fillRect(0,y-24,curD,48)}
    ctx.restore();
    // rim + atmosphere
    ctx.shadowColor='#38cefc';ctx.shadowBlur=14;ctx.strokeStyle='rgba(120,225,255,.85)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(cx,cy,r,0,6.2832);ctx.stroke();ctx.shadowBlur=0;
    ctx.strokeStyle='rgba(56,206,252,.28)';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(cx,cy,r+4,0,6.2832);ctx.stroke();
  }
  function layout(e){
    var T=tile.getBoundingClientRect(),W=innerWidth,H=innerHeight,tx,ty,gx,gy,D2,pts,side=W>=900&&T.left-24-70>=200;
    if(side){D2=Math.min(300,T.left-24-70);gx=24;gy=Math.max(8,Math.min(H-D2-8,T.bottom-48));
      var sx=T.left,sy=T.top+T.height/2,gcx=gx+D2/2,gcy=gy+D2/2,rr=D2/2,ex=gcx+rr*Math.cos(.62),ey=gcy-rr*Math.sin(.62);
      pts=[[sx,sy],[ex,ey]];
    }else{D2=Math.min(280,W-32);gx=Math.max(16,Math.min(W-D2-16,T.left+T.width/2-D2/2));
      var below=T.bottom+60+D2<=H-8;gy=below?T.bottom+60:Math.max(8,T.top-60-D2);
      var sx2=T.left+T.width/2,sy2=below?T.bottom:T.top,ex2=gx+D2/2,ey2=below?gy+2:gy+D2-2;
      pts=[[sx2,sy2],[ex2,ey2]];
    }
    if(Math.abs(D2-curD)>.5){curD=Math.round(D2);dpr=Math.min(2,window.devicePixelRatio||1);cv.width=cv.height=Math.round(curD*dpr);cv.style.width=cv.style.height=curD+'px'}
    cv.style.left=gx+'px';cv.style.top=gy+'px';
    cap.style.left=gx+'px';cap.style.width=curD+'px';cap.style.top=(gy+curD+2)+'px';
    ln.setAttribute('points',pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' '));
    var p=RM?1:Math.min(1,e/.38);p=1-Math.pow(1-p,3);ln.style.strokeDashoffset=(1-p).toFixed(3);
    d1.setAttribute('cx',pts[0][0]);d1.setAttribute('cy',pts[0][1]);
    var L=pts[pts.length-1];d2.setAttribute('cx',L[0]);d2.setAttribute('cy',L[1]);d2.style.opacity=p>=.98?1:0;
  }
  function frame(now){
    if(!on)return;var e=(now-t0)/1000;layout(e);draw(now);raf=requestAnimationFrame(frame);
  }
  function show(){if(on)return;on=true;t0=performance.now();ov.classList.add('on');raf=requestAnimationFrame(frame)}
  function hide(){on=false;cancelAnimationFrame(raf);ov.classList.remove('on')}
  tile.addEventListener('mouseenter',show);tile.addEventListener('mouseleave',hide);
  tile.addEventListener('focus',show);tile.addEventListener('blur',hide);
  window.addEventListener('pagehide',hide);
})();
