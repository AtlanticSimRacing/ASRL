/* Holographic overlays on the sponsors hero tiles:
   "4 Provinces" -> globe of Atlantic Canada (left), "Total Followers" -> spinning ring of social logos (right).
   Map data: Natural Earth land (public domain) + Highcharts Map Collection, CC BY 4.0 (https://www.highcharts.com/collection/maps/). */
(function(){
  var D=window.ASR_GLOBE,tiles=document.querySelectorAll('.sh'),mapTile=document.querySelector('.sh-map'),folTile=document.querySelector('.sh[data-ring]'),box=document.querySelector('.sp-metrics');
  if(!D||!mapTile)return;
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,RAD=Math.PI/180,TL=1.25; // TL = length of the enter timeline (s)
  var dots=D.dots,hd=D.hdots,coast=D.coast,prov=[];
  for(var k in D.prov)D.prov[k].forEach(function(r){if(r.length>=8)prov.push(r)});
  var L0=-62,P0=46;

  /* ---------- one overlay per tile; the same timeline runs forward on enter and backward on exit ---------- */
  function make(tile,side,cap,drawFn){
    var ov=document.createElement('div');ov.className='gl-ov';ov.setAttribute('aria-hidden','true');
    ov.innerHTML='<svg class="gl-svg"><polyline class="gl-ln" pathLength="1"/><circle class="gl-d1" r="3.5"/><circle class="gl-d2" r="3"/></svg><canvas class="gl-c"></canvas><div class="gl-cap"></div>';
    document.body.appendChild(ov);
    var ln=ov.querySelector('.gl-ln'),d1=ov.querySelector('.gl-d1'),d2=ov.querySelector('.gl-d2'),cv=ov.querySelector('.gl-c'),cp=ov.querySelector('.gl-cap'),ctx=cv.getContext('2d');
    cp.textContent=cap;
    var st={e:0,dir:0,clk:0,last:0,raf:0,D:0,dpr:1};
    function layout(){
      var T=tile.getBoundingClientRect(),W=innerWidth,H=innerHeight,B=box?box.getBoundingClientRect():null,pts,Dd,gx,gy,sx,sy,ex,ey;
      var room=side<0?(B?B.left:T.left)-14-16:W-(B?B.right:T.right)-14-16,wide=W>=900&&room>=200;
      if(wide){Dd=Math.min(300,room);gx=side<0?(B?B.left:T.left)-14-Dd:(B?B.right:T.right)+14;gy=Math.max(8,Math.min(H-Dd-8,T.bottom-48));
        sx=side<0?T.left:T.right;sy=T.top+T.height/2;var gcx=gx+Dd/2,gcy=gy+Dd/2,rr=Dd/2,an=.62;
        if(side<0){ex=gcx-side*rr*Math.cos(an);ey=gcy-rr*Math.sin(an)}else{ex=gcx-rr*.72;ey=gcy-Dd*.03}pts=[[sx,sy],[ex,ey]];
      }else{Dd=Math.min(280,W-32);gx=Math.max(16,Math.min(W-Dd-16,T.left+T.width/2-Dd/2));
        var below=T.bottom+60+Dd<=H-8;gy=below?T.bottom+60:Math.max(8,T.top-60-Dd);
        sx=T.left+T.width/2;sy=below?T.bottom:T.top;ex=gx+Dd/2;ey=below?gy+2:gy+Dd-2;pts=[[sx,sy],[ex,ey]];}
      if(Math.abs(Dd-st.D)>.5){st.D=Math.round(Dd);st.dpr=Math.min(2,window.devicePixelRatio||1);cv.width=cv.height=Math.round(st.D*st.dpr);cv.style.width=cv.style.height=st.D+'px'}
      cv.style.left=gx+'px';cv.style.top=gy+'px';cp.style.left=gx+'px';cp.style.width=st.D+'px';cp.style.top=(gy+st.D+2)+'px';
      ln.setAttribute('points',pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' '));
      var p=Math.min(1,st.e/.38);p=1-Math.pow(1-p,3);ln.style.strokeDashoffset=(1-p).toFixed(3);
      d1.setAttribute('cx',pts[0][0]);d1.setAttribute('cy',pts[0][1]);d2.setAttribute('cx',ex);d2.setAttribute('cy',ey);
      d2.style.opacity=p>=.98?1:0;cp.style.opacity=Math.min(1,Math.max(0,(st.e-.5)/.4));
    }
    function frame(now){
      var dt=Math.min(.05,(now-st.last)/1000);st.last=now;st.clk+=dt;
      st.e=RM?(st.dir>0?TL:0):Math.max(0,Math.min(TL,st.e+st.dir*dt));
      layout();drawFn(ctx,cv,st);
      if(st.dir<0&&st.e<=0){st.dir=0;ov.classList.remove('on');return}
      st.raf=requestAnimationFrame(frame);
    }
    function show(){if(st.dir>0)return;st.dir=1;st.last=performance.now();ov.classList.add('on');cancelAnimationFrame(st.raf);st.raf=requestAnimationFrame(frame)}
    function hide(){if(st.dir<=0)return;st.dir=-1;st.last=performance.now()}
    tile.addEventListener('mouseenter',show);tile.addEventListener('mouseleave',hide);
    tile.addEventListener('focus',show);tile.addEventListener('blur',hide);
    window.addEventListener('pagehide',function(){st.dir=-1;st.e=0;cancelAnimationFrame(st.raf);ov.classList.remove('on')});
  }

  /* ---------- globe ---------- */
  var cx=0,cy=0,R=0,r=0;
  function proj(lon,lat,l0,sp,cp){
    var la=lat*RAD,dl=(lon-l0)*RAD,cl=Math.cos(la),z=sp*Math.sin(la)+cp*cl*Math.cos(dl);
    return [cx+R*cl*Math.sin(dl),cy-R*(cp*Math.sin(la)-sp*cl*Math.cos(dl)),z];
  }
  function path(ctx,pts,l0,sp,cp){
    var pen=false,i,p;ctx.beginPath();
    for(i=0;i<pts.length;i+=2){p=proj(pts[i]/20,pts[i+1]/20,l0,sp,cp);
      if(p[2]>0){if(pen)ctx.lineTo(p[0],p[1]);else{ctx.moveTo(p[0],p[1]);pen=true}}else pen=false}
  }
  function globeDraw(ctx,cv,st){
    var e=st.e,clk=st.clk,curD=st.D,dpr=st.dpr;
    var rot=RM?0:Math.sin(clk*.55)*3.2,l0=L0+rot,P=P0+(RM?0:Math.sin(clk*.4)*1.2),sp=Math.sin(P*RAD),cp=Math.cos(P*RAD);
    var g=Math.min(1,Math.max(0,(e-.28)/.45)),hl=Math.min(1,Math.max(0,(e-.7)/.5)),fl=RM?1:(.92+.08*Math.sin(clk*31)*Math.sin(clk*7.3));
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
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
    for(i=0;i<coast.length;i++){path(ctx,coast[i],l0,sp,cp);ctx.stroke()}
    // Atlantic provinces: white
    if(hl>0){
      ctx.globalAlpha=g*fl*hl;ctx.shadowColor='#fff';ctx.shadowBlur=9;
      ctx.fillStyle='rgba(255,255,255,.42)';ctx.strokeStyle='#fff';ctx.lineWidth=1.25;
      for(i=0;i<prov.length;i++){path(ctx,prov[i],l0,sp,cp);ctx.closePath();ctx.fill();ctx.stroke()}
      ctx.shadowBlur=0;ctx.fillStyle='#fff';
      for(i=0;i<hd.length;i+=2){a=proj(hd[i]/10,hd[i+1]/10,l0,sp,cp);if(a[2]>.04)ctx.fillRect(a[0]-.7,a[1]-.7,1.4,1.4)}
      // pulse ring around the region
      var c=proj(-62,47.2,l0,sp,cp),ph=RM?.5:(clk*.8)%1;
      ctx.strokeStyle='rgba(255,255,255,'+(.5*(1-ph))+')';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(c[0],c[1],10+ph*r*.22,0,6.2832);ctx.stroke();
      ctx.globalAlpha=g*fl;
    }
    // scan lines + moving sweep
    ctx.fillStyle='rgba(5,15,30,.22)';for(i=0;i<curD;i+=3)ctx.fillRect(0,i,curD,1);
    if(!RM){var y=((clk*70)%(curD+60))-30,sw=ctx.createLinearGradient(0,y-24,0,y+24);sw.addColorStop(0,'rgba(56,206,252,0)');sw.addColorStop(.5,'rgba(120,230,255,.22)');sw.addColorStop(1,'rgba(56,206,252,0)');ctx.fillStyle=sw;ctx.fillRect(0,y-24,curD,48)}
    ctx.restore();
    // rim + atmosphere
    ctx.shadowColor='#38cefc';ctx.shadowBlur=14;ctx.strokeStyle='rgba(120,225,255,.85)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(cx,cy,r,0,6.2832);ctx.stroke();ctx.shadowBlur=0;
    ctx.strokeStyle='rgba(56,206,252,.28)';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(cx,cy,r+4,0,6.2832);ctx.stroke();
  }

  make(mapTile,-1,'Atlantic Canada',globeDraw);

  /* ---------- ring of social logos ---------- */
  if(folTile){
    var names=['discord','instagram','youtube','facebook'],logos=[];
    names.forEach(function(n){var im=new Image(),c=document.createElement('canvas');c.width=c.height=64;logos.push(c);
      im.onload=function(){var x=c.getContext('2d');x.drawImage(im,0,0,64,64);try{
        var d=x.getImageData(0,0,64,64),p=d.data,i,lum;for(i=0;i<p.length;i+=4){if(!p[i+3])continue;lum=Math.min(p[i],p[i+1],p[i+2]);
          if(lum>190){p[i]=215;p[i+1]=248;p[i+2]=255}else{p[i]=56;p[i+1]=206;p[i+2]=252;p[i+3]=Math.round(p[i+3]*.5)}}
        x.putImageData(d,0,0)}catch(e){}};
      im.src='icons/'+n+'.png'});
    var RAD2=Math.PI*2;
    function ringDraw(ctx,cv,st){
      var e=st.e,clk=st.clk,curD=st.D,dpr=st.dpr;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
      var g=Math.min(1,Math.max(0,(e-.28)/.45)),hl=Math.min(1,Math.max(0,(e-.7)/.5));if(g<=0)return;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      var c=curD/2,rx=c*.72,ry=rx*.34,sc=.86+.14*g,fl=RM?1:(.93+.07*Math.sin(clk*29)*Math.sin(clk*6.1)),i;
      ctx.translate(c*(1-sc),c*(1-sc));ctx.scale(sc,sc);ctx.globalAlpha=g*fl;
      // projector glow under the ring
      var gr=ctx.createRadialGradient(c,c,2,c,c,rx);gr.addColorStop(0,'rgba(56,206,252,.20)');gr.addColorStop(1,'rgba(56,206,252,0)');
      ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(c,c,rx,ry,0,0,RAD2);ctx.fill();
      // vertical beam lines
      ctx.strokeStyle='rgba(56,206,252,.12)';ctx.lineWidth=1;for(i=0;i<24;i++){var a=i/24*RAD2,bx=c+rx*Math.cos(a),by=c+ry*Math.sin(a);ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx,by-curD*.2);ctx.stroke()}
      function ring(rr,yy,w,al,dash){ctx.save();ctx.shadowColor='#38cefc';ctx.shadowBlur=10;ctx.strokeStyle='rgba(130,232,255,'+al+')';ctx.lineWidth=w;if(dash)ctx.setLineDash(dash);ctx.beginPath();ctx.ellipse(c,c+yy,rr,rr*.34,0,0,RAD2);ctx.stroke();ctx.restore()}
      var rot=RM?0:clk*.9,items=[];
      for(i=0;i<4;i++){var th=rot+i*RAD2/4;items.push({x:c+rx*Math.cos(th),y:c+ry*Math.sin(th),d:(Math.sin(th)+1)/2,i:i})}
      items.sort(function(a,b){return a.d-b.d});
      function logo(o){var sz=curD*.2*(.7+.42*o.d),by=o.y-curD*.09-(RM?0:Math.sin(clk*1.6+o.i)*2);
        ctx.save();ctx.globalAlpha=g*fl*(.4+.6*o.d)*hl+g*fl*(.4+.6*o.d)*(1-hl)*.4;ctx.shadowColor='#38cefc';ctx.shadowBlur=12;
        ctx.strokeStyle='rgba(130,232,255,.55)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.x,by+sz/2);ctx.stroke();
        ctx.drawImage(logos[o.i],o.x-sz/2,by-sz/2,sz,sz);
        ctx.shadowBlur=0;ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.arc(o.x,o.y,2,0,RAD2);ctx.fill();ctx.restore()}
      for(i=0;i<4;i++)if(items[i].d<.5)logo(items[i]);
      ring(rx,0,1.6,.85);ring(rx*.86,0,.8,.4);ring(rx*1.06,0,.7,.25,[3,7]);
      // scanning highlight travelling round the ring
      if(!RM){var sa=clk*1.3;ctx.save();ctx.shadowColor='#fff';ctx.shadowBlur=12;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(c+rx*Math.cos(sa),c+ry*Math.sin(sa),2.4,0,RAD2);ctx.fill();ctx.restore()}
      for(i=0;i<4;i++)if(items[i].d>=.5)logo(items[i]);
      // scan lines
      ctx.globalAlpha=g;ctx.fillStyle='rgba(5,15,30,.12)';for(i=0;i<curD;i+=3)ctx.fillRect(0,i,curD,1);
    }
    make(folTile,1,'Across All Platforms',ringDraw);
  }
})();
