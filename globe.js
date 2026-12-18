/* Holographic overlays on the sponsors hero tiles:
   "4 Provinces" -> globe of Atlantic Canada, "Total Followers" -> orbiting 3D social logos.
   Map data: Natural Earth land (public domain) + Highcharts Map Collection, CC BY 4.0 (https://www.highcharts.com/collection/maps/). */
(function(){
  var D=window.ASR_GLOBE,mapTile=document.querySelector('.sh-map'),folTile=document.querySelector('.sh[data-ring]'),box=document.querySelector('.sp-metrics');
  if(!D||!mapTile)return;
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,RAD=Math.PI/180,TL=1.1,IN=1.7,OUT=2.3; // TL = enter timeline (s); enter plays at IN x, exit runs it backwards at OUT x
  var dots=D.dots,hd=D.hdots,coast=D.coast,prov=[];
  for(var k in D.prov)D.prov[k].forEach(function(r){if(r.length>=8)prov.push(r)});
  var L0=-62,P0=46,OV=22;
  function sm(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x)}

  /* one overlay per tile; the same timeline plays forward on enter and backward (faster) on exit */
  function make(tile,side,cap,drawFn){
    var ov=document.createElement('div');ov.className='gl-ov';ov.setAttribute('aria-hidden','true');
    ov.innerHTML='<svg class="gl-svg"><polyline class="gl-ln" pathLength="1"/><circle class="gl-d1" r="3.5"/><circle class="gl-d2" r="3"/></svg><canvas class="gl-c"></canvas><div class="gl-cap"></div>';
    document.body.appendChild(ov);
    var ln=ov.querySelector('.gl-ln'),d1=ov.querySelector('.gl-d1'),d2=ov.querySelector('.gl-d2'),cv=ov.querySelector('.gl-c'),cp=ov.querySelector('.gl-cap');
    cp.textContent=cap||'';
    var st={e:0,dir:0,clk:0,last:0,raf:0,D:0,dpr:1};
    function layout(){
      var T=tile.getBoundingClientRect(),W=innerWidth,H=innerHeight,B=box?box.getBoundingClientRect():T,pts,Dd,gx,gy,sx,sy,ex,ey,gcx,gcy;
      if(W>=700){ // rests on the outer edge of the grey box, overlapping it a little; scales with the page
        Dd=Math.max(96,Math.min(300,W*.17));
        if(side<0){gx=B.left+OV-Dd;if(gx<4){Dd=Math.max(112,B.left+OV-4);gx=Math.max(4,B.left+OV-Dd)}}
        else{gx=B.right-OV;if(gx+Dd>W-4){Dd=Math.max(112,W-4-gx);gx=Math.min(gx,W-4-Dd)}}
        gy=Math.max(8,Math.min(H-Dd-8,T.bottom-Dd*.16));gcx=gx+Dd/2;gcy=gy+Dd/2;
        sx=side<0?T.left:T.right;sy=T.top+T.height/2;
        if(side<0){ex=gcx+Dd/2*Math.cos(.62);ey=gcy-Dd/2*Math.sin(.62)}else{ex=gcx-(Dd/2-6)*.88;ey=gcy-Dd*.26}
      }else{ // phones: tap a tile and the hologram opens beneath it
        Dd=Math.min(230,W-32);gx=Math.max(16,Math.min(W-Dd-16,T.left+T.width/2-Dd/2));
        var below=T.bottom+56+Dd<=H-8;gy=below?T.bottom+56:Math.max(8,T.top-56-Dd);
        sx=T.left+T.width/2;sy=below?T.bottom:T.top;ex=gx+Dd/2;ey=below?gy+Dd*.08:gy+Dd*.92;
      }
      pts=[[sx,sy],[ex,ey]];
      if(Math.abs(Dd-st.D)>.5){st.D=Math.round(Dd);st.dpr=Math.min(2,window.devicePixelRatio||1);cv.width=cv.height=Math.round(st.D*st.dpr);cv.style.width=cv.style.height=st.D+'px'}
      cv.style.left=gx+'px';cv.style.top=gy+'px';cp.style.left=gx+'px';cp.style.width=st.D+'px';cp.style.top=(gy+st.D+2)+'px';
      ln.setAttribute('points',pts.map(function(p){return p[0].toFixed(1)+','+p[1].toFixed(1)}).join(' '));
      var p=sm(st.e/.5),op=sm(st.e/.14);ln.style.strokeDashoffset=(1-p).toFixed(3);ln.style.opacity=op.toFixed(3);
      d1.setAttribute('cx',pts[0][0]);d1.setAttribute('cy',pts[0][1]);d1.style.opacity=op.toFixed(3);
      d2.setAttribute('cx',ex);d2.setAttribute('cy',ey);d2.style.opacity=sm((p-.8)/.2).toFixed(3);cp.style.opacity=sm((st.e-.35)/.4).toFixed(3);
    }
    function frame(now){
      var dt=Math.min(.05,(now-st.last)/1000);st.last=now;st.clk+=dt;
      st.e=RM?(st.dir>0?TL:0):Math.max(0,Math.min(TL,st.e+st.dir*dt*(st.dir<0?OUT:IN)));
      layout();drawFn(cv.getContext('2d'),cv,st);
      if(st.dir<0&&st.e<=0){st.dir=0;ov.classList.remove('on');return}
      st.raf=requestAnimationFrame(frame);
    }
    function show(){if(st.dir>0)return;st.dir=1;st.last=performance.now();ov.classList.add('on');cancelAnimationFrame(st.raf);st.raf=requestAnimationFrame(frame)}
    function hide(){if(st.dir<=0)return;st.dir=-1;st.last=performance.now()}
    var phone=function(){return innerWidth<700};
    tile.addEventListener('mouseenter',function(){phone()||show()});tile.addEventListener('mouseleave',function(){phone()||hide()});
    tile.addEventListener('focus',function(){phone()||show()});tile.addEventListener('blur',function(){phone()||hide()});
    tile.addEventListener('click',function(ev){if(!phone())return;ev.stopPropagation();st.dir>0?hide():show()});
    document.addEventListener('click',function(){if(phone())hide()});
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
    var g=sm((e-.1)/.4),hl=sm((e-.45)/.45),fl=RM?1:(.92+.08*Math.sin(clk*31)*Math.sin(clk*7.3));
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
    ctx.fillStyle='rgba(56,206,252,.7)';
    for(i=0;i<dots.length;i+=2){a=proj(dots[i]/10,dots[i+1]/10,l0,sp,cp);if(a[2]>.04){var q=1.3*(.55+.45*a[2]);ctx.fillRect(a[0]-q/2,a[1]-q/2,q,q)}}
    // coastlines
    ctx.lineWidth=.9;ctx.strokeStyle='rgba(56,206,252,.85)';ctx.lineJoin='round';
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
    if(!RM){var y=((clk*70)%(curD+60))-30,sw=ctx.createLinearGradient(0,y-24,0,y+24);sw.addColorStop(0,'rgba(56,206,252,0)');sw.addColorStop(.5,'rgba(56,206,252,.2)');sw.addColorStop(1,'rgba(56,206,252,0)');ctx.fillStyle=sw;ctx.fillRect(0,y-24,curD,48)}
    ctx.restore();
    // rim + atmosphere
    ctx.shadowColor='#38cefc';ctx.shadowBlur=14;ctx.strokeStyle='rgba(56,206,252,.95)';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(cx,cy,r,0,6.2832);ctx.stroke();ctx.shadowBlur=0;
    ctx.strokeStyle='rgba(56,206,252,.28)';ctx.lineWidth=.8;ctx.beginPath();ctx.arc(cx,cy,r+4,0,6.2832);ctx.stroke();
  }


  make(mapTile,-1,'Atlantic Canada',globeDraw);

  /* ---------- orbiting 3D logos (no ring, no extras) ---------- */
  if(folTile){
    var N=6,TAU=Math.PI*2,logos=[null,null,null,null],swc=document.createElement('canvas'),sw;swc.width=swc.height=128;sw=swc.getContext('2d');
    function holes(m){ // enclosed gaps of a glyph (eyes, play triangle, lens), found by flood fill from the border
      var d=m.getContext('2d').getImageData(0,0,128,128).data,seen=new Uint8Array(16384),out=document.createElement('canvas'),ox=out.getContext('2d'),od=ox.createImageData(128,128),q,i,j,n,st,edge,pix;
      out.width=out.height=128;
      for(i=0;i<16384;i++){if(seen[i]||d[i*4+3]>=128)continue;st=[i];seen[i]=1;pix=[];edge=false;
        while(st.length){n=st.pop();pix.push(n);var x=n&127,y=n>>7;if(x===0||y===0||x===127||y===127)edge=true;
          var nb=[x>0?n-1:-1,x<127?n+1:-1,y>0?n-128:-1,y<127?n+128:-1];for(j=0;j<4;j++){var t=nb[j];if(t>=0&&!seen[t]&&d[t*4+3]<128){seen[t]=1;st.push(t)}}}
        if(!edge&&pix.length>12&&pix.length<1100)for(j=0;j<pix.length;j++){od.data[pix[j]*4]=od.data[pix[j]*4+1]=od.data[pix[j]*4+2]=255;od.data[pix[j]*4+3]=255}}
      ox.putImageData(od,0,0);return out}
    function shade(m,det){ // same recipe as the globe: dark navy body, fine light-blue grid + outline, scan lines
      var k,O=document.createElement('canvas'),F=document.createElement('canvas'),S=document.createElement('canvas'),ox=O.getContext('2d'),fx,sx,gr,G;
      O.width=O.height=F.width=F.height=S.width=S.height=128;fx=F.getContext('2d');sx=S.getContext('2d');
      for(k=0;k<12;k++){ox.drawImage(m,Math.cos(k*Math.PI/6)*1.3,Math.sin(k*Math.PI/6)*1.3)}
      ox.globalCompositeOperation='destination-out';ox.drawImage(m,0,0);ox.globalCompositeOperation='source-in';ox.fillStyle='#38cefc';ox.fillRect(0,0,128,128);
      // side slice: dark body + light outline
      sx.fillStyle='rgba(4,10,20,.92)';sx.fillRect(0,0,128,128);sx.globalCompositeOperation='destination-in';sx.drawImage(m,0,0);sx.globalCompositeOperation='source-over';sx.globalAlpha=.55;sx.drawImage(O,0,0);
      // face: navy body, cyan tint, graticule, outline, scan lines
      fx.fillStyle='rgba(4,10,20,.92)';fx.fillRect(0,0,128,128);
      gr=fx.createLinearGradient(0,0,128,128);gr.addColorStop(0,'rgba(56,206,252,.20)');gr.addColorStop(.7,'rgba(20,70,140,.16)');gr.addColorStop(1,'rgba(56,206,252,.34)');fx.fillStyle=gr;fx.fillRect(0,0,128,128);
      G=document.createElement('canvas');G.width=G.height=128;var gx=G.getContext('2d');gx.strokeStyle='rgba(56,206,252,.42)';gx.lineWidth=1;gx.beginPath();
      for(k=0;k<=128;k+=21){gx.moveTo(k+.5,0);gx.lineTo(k+.5,128);gx.moveTo(0,k+.5);gx.lineTo(128,k+.5)}gx.stroke();
      gx.globalCompositeOperation='destination-in';gx.drawImage(m,0,0);fx.drawImage(G,0,0);
      fx.globalCompositeOperation='destination-in';fx.drawImage(m,0,0);fx.globalCompositeOperation='source-over';
      // white details, like the globe's white Atlantic provinces: the logo's inner shapes (eyes, play triangle, lens, "f") glow white
      var H=det||holes(m),W=document.createElement('canvas'),wx,R2=document.createElement('canvas'),rx2;W.width=W.height=R2.width=R2.height=128;wx=W.getContext('2d');rx2=R2.getContext('2d');
      for(k=0;k<12;k++){rx2.drawImage(H,Math.cos(k*Math.PI/6)*1.4,Math.sin(k*Math.PI/6)*1.4)}
      rx2.globalCompositeOperation='destination-out';rx2.drawImage(H,0,0);rx2.globalCompositeOperation='source-in';rx2.fillStyle='#fff';rx2.fillRect(0,0,128,128);
      wx.fillStyle='#fff';wx.fillRect(0,0,128,128);wx.globalCompositeOperation='destination-in';wx.drawImage(H,0,0);wx.globalCompositeOperation='source-over';wx.drawImage(R2,0,0);
      fx.globalCompositeOperation='source-over';fx.shadowColor='#fff';fx.shadowBlur=9;fx.drawImage(W,0,0);fx.shadowBlur=4;fx.drawImage(W,0,0);fx.shadowBlur=0;
      fx.globalCompositeOperation='source-atop';fx.fillStyle='rgba(5,15,30,.14)';for(k=0;k<128;k+=4)fx.fillRect(0,k,128,1.5);fx.globalCompositeOperation='source-over';
      fx.globalAlpha=1;fx.drawImage(O,0,0);fx.drawImage(O,0,0);
      return {face:F,side:S,mask:m}}
    function mask(){var c=document.createElement('canvas');c.width=c.height=128;return c}
    // youtube: rounded rectangle with a play-triangle cut out
    (function(){var m=mask(),x=m.getContext('2d');x.fillStyle='#fff';x.beginPath();
      var X=6,Y=26,w=116,h=76,r=24;x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath();
      x.moveTo(50,46);x.lineTo(50,82);x.lineTo(84,64);x.closePath();x.fill('evenodd');logos[2]=shade(m)})();
    function fromImg(n,idx,invert){var im=new Image();im.onload=function(){var m=mask(),x=m.getContext('2d'),det=null;x.drawImage(im,0,0,128,128);
      try{var d=x.getImageData(0,0,128,128),p=d.data,i,l,a,dd=invert?x.createImageData(128,128):null;for(i=0;i<p.length;i+=4){l=Math.min(p[i],p[i+1],p[i+2]);a=Math.min(1,Math.max(0,(l-120)/90));
        if(dd){dd.data[i]=dd.data[i+1]=dd.data[i+2]=255;dd.data[i+3]=Math.round(p[i+3]*a)}
        p[i+3]=Math.round(p[i+3]*(invert?1-a:a));p[i]=p[i+1]=p[i+2]=255}x.putImageData(d,0,0);
        if(invert){var m2=mask(),dc=mask();dc.getContext('2d').putImageData(dd,0,0);m2.getContext('2d').drawImage(m,64-42,64-42,84,84);det=mask();det.getContext('2d').drawImage(dc,64-42,64-42,84,84);m=m2}
        logos[idx]=shade(m,det)}catch(e){}};im.src='icons/'+n+'.png'}
    fromImg('discord',0);fromImg('instagram',1);fromImg('facebook',3,true);
    function logosDraw(ctx,cv,st){
      var e=st.e,clk=st.clk,curD=st.D,dpr=st.dpr,i,j,k;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
      var g=sm((e-.1)/.4);if(g<=0)return;ctx.setTransform(dpr,0,0,dpr,0,0);
      var c=curD/2,r=(c-6)*.88,fl=RM?1:(.92+.08*Math.sin(clk*31)*Math.sin(clk*7.3)),sc=.86+.14*g,x0=c-r,rad=r*.2;
      ctx.translate(c*(1-sc),c*(1-sc));ctx.scale(sc,sc);ctx.globalAlpha=g*fl;
      function rr(){ctx.beginPath();ctx.moveTo(x0+rad,x0);ctx.arcTo(x0+2*r,x0,x0+2*r,x0+2*r,rad);ctx.arcTo(x0+2*r,x0+2*r,x0,x0+2*r,rad);ctx.arcTo(x0,x0+2*r,x0,x0,rad);ctx.arcTo(x0,x0,x0+2*r,x0,rad);ctx.closePath()}
      // panel body, same recipe as the globe disc
      var gr=ctx.createRadialGradient(c-r*.25,c-r*.3,r*.1,c,c,r*1.35);
      gr.addColorStop(0,'rgba(56,206,252,.20)');gr.addColorStop(.7,'rgba(20,70,140,.16)');gr.addColorStop(1,'rgba(56,206,252,.34)');
      rr();ctx.fillStyle='rgba(4,10,20,.9)';ctx.fill();ctx.fillStyle=gr;ctx.fill();
      ctx.save();rr();ctx.clip();
      ctx.lineWidth=.7;ctx.strokeStyle='rgba(56,206,252,.26)';ctx.beginPath();
      for(k=1;k<7;k++){var p=x0+2*r*k/7;ctx.moveTo(p,x0);ctx.lineTo(p,x0+2*r);ctx.moveTo(x0,p);ctx.lineTo(x0+2*r,p)}ctx.stroke();
      // logos in a fixed 2 x 2 layout, gentle shared sway
      var cells=[[c-r*.47,c-r*.47],[c+r*.47,c-r*.47],[c-r*.47,c+r*.47],[c+r*.47,c+r*.47]],order=[0,1,2,3],sz=r*.66,T=sz*.17,ph=RM?.35:Math.sin(clk*.7)*.5,cs=Math.cos(ph),sn=Math.sin(ph);
      for(i=0;i<4;i++){var L=logos[order[i]];if(!L)continue;var cx2=cells[i][0],by=cells[i][1]-(RM?0:Math.sin(clk*1.4+i*1.3)*1.8),jj,face,zz;
        ctx.save();ctx.shadowColor='#38cefc';
        for(j=0;j<N;j++){jj=cs>=0?j:N-1-j;face=(jj===0||jj===N-1);zz=-T/2+T*jj/(N-1);
          ctx.shadowBlur=face?8:0;ctx.save();ctx.translate(cx2+zz*sn*.9,by);ctx.scale(cs,1);ctx.drawImage(face?L.face:L.side,-sz/2,-sz/2,sz,sz);ctx.restore()}
        if(!RM){var yy=((clk*44+i*23)%190)-30,sg=sw.createLinearGradient(0,yy-24,0,yy+24);sg.addColorStop(0,'rgba(200,240,255,0)');sg.addColorStop(.5,'rgba(200,240,255,.30)');sg.addColorStop(1,'rgba(200,240,255,0)');
          sw.globalCompositeOperation='source-over';sw.clearRect(0,0,128,128);sw.fillStyle=sg;sw.fillRect(0,yy-24,128,48);sw.globalCompositeOperation='destination-in';sw.drawImage(L.mask,0,0);
          ctx.shadowBlur=0;ctx.save();ctx.translate(cx2+(cs>=0?1:-1)*T/2*sn*.9,by);ctx.scale(cs,1);ctx.drawImage(swc,-sz/2,-sz/2,sz,sz);ctx.restore()}
        ctx.restore()}
      // scan lines + slow white sweep over the whole panel
      ctx.fillStyle='rgba(5,15,30,.22)';for(k=0;k<curD;k+=3)ctx.fillRect(0,k,curD,1);
      if(!RM){var y=((clk*70)%(curD+60))-30,sw2=ctx.createLinearGradient(0,y-24,0,y+24);sw2.addColorStop(0,'rgba(56,206,252,0)');sw2.addColorStop(.5,'rgba(56,206,252,.2)');sw2.addColorStop(1,'rgba(56,206,252,0)');ctx.fillStyle=sw2;ctx.fillRect(0,y-24,curD,48)}
      ctx.restore();
      ctx.shadowColor='#38cefc';ctx.shadowBlur=14;ctx.strokeStyle='rgba(56,206,252,.95)';ctx.lineWidth=1.4;rr();ctx.stroke();ctx.shadowBlur=0;
    }
    make(folTile,1,'Across All Platforms',logosDraw);
  }
})();
