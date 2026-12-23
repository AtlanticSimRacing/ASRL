/* Home > About Us: the Atlantic provinces as a floating hologram, styled like the sponsors-page holograms
   (navy body, cyan glow, dotted white land, scan lines + sweep). Hover / tap a province to light it up and name it. */
(function(){
  var fig=document.getElementById('aboutMap'),D=window.ASR_GLOBE;if(!fig||!D)return;
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches,RAD=Math.PI/180;
  var cv=fig.querySelector('canvas'),ctx=cv.getContext('2d');
  var KX=Math.cos(47*RAD),x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  var NAMES={nl:'Newfoundland and Labrador',nb:'New Brunswick',ns:'Nova Scotia',pe:'Prince Edward Island'};
  // label slots: side to put the name on, and its height (fraction of the canvas)
  var SLOT={nl:['r',.06],nb:['l',.45,.016,.28],pe:['l',.60,.255],ns:['b']};
  var groups=[];
  Object.keys(NAMES).forEach(function(key){
    var g={key:key,name:NAMES[key],polys:[],hv:0,big:0};
    (D.prov[key]||[]).forEach(function(r){if(r.length<8)return;var o=[];for(var i=0;i<r.length;i+=2){var u=(r[i]/20+60)*KX,v=r[i+1]/20-51;o.push(u,v);x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v)}g.polys.push({o:o,p:new Float32Array(o.length)})});
    g.polys.sort(function(a,b){return b.o.length-a.o.length});groups.push(g)});
  var mx=(x0+x1)/2,my=(y0+y1)/2;groups.forEach(function(g){g.polys.forEach(function(q){for(var i=0;i<q.o.length;i+=2){q.o[i]-=mx;q.o[i+1]-=my}})});
  var E=52*RAD,SE=Math.sin(E),CE=Math.cos(E),YAW0=-16*RAD,YSW=0,LAYERS=20;
  var W=0,dpr=1,S=1,H=0,clk=0,yclk=0,last=0,raf=0,vis=false,hov=null,pin=null;
  function size(){var r=fig.getBoundingClientRect();W=Math.max(140,Math.round(r.width));dpr=Math.min(2,window.devicePixelRatio||1);cv.width=cv.height=Math.round(W*dpr);
    var m=0;for(var s=-1;s<=1;s+=.25){var yw=YAW0+s*YSW,c=Math.cos(yw),sn=Math.sin(yw);groups.forEach(function(g){g.polys.forEach(function(q){var o=q.o;for(var i=0;i<o.length;i+=2){var a=o[i]*c-o[i+1]*sn,b=o[i]*sn+o[i+1]*c;m=Math.max(m,Math.abs(a)/.5,Math.abs(b)*SE/.4)}})})}
    S=W/m*1.0;H=S*.2}
  function rot(yw){var c=Math.cos(yw),sn=Math.sin(yw);groups.forEach(function(g){g.polys.forEach(function(q){var o=q.o,p=q.p;for(var i=0;i<o.length;i+=2){var a=o[i]*c-o[i+1]*sn,b=o[i]*sn+o[i+1]*c;p[i]=W/2+a*S;p[i+1]=W*.5-b*S*SE}})})}
  function trace(g,dz){var yy=-dz*CE;g.polys.forEach(function(q){var p=q.p;for(var i=0;i<p.length;i+=2)i?ctx.lineTo(p[i],p[i+1]+yy):ctx.moveTo(p[i],p[i+1]+yy);ctx.closePath()})}
  function each(dz,fn,only){ctx.beginPath();groups.forEach(function(g){if(!only||only(g))trace(g,dz)});fn()}
  function pip(p,x,y,yy){var ins=false,n=p.length;for(var i=0,j=n-2;i<n;j=i,i+=2){var xi=p[i],yi=p[i+1]+yy,xj=p[j],yj=p[j+1]+yy;if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)ins=!ins}return ins}
  function pick(x,y){var yy=-H*CE,n,m;for(n=0;n<groups.length;n++)for(m=0;m<groups[n].polys.length;m++)if(pip(groups[n].polys[m].p,x,y,yy))return groups[n];
    var pe=groups.filter(function(g){return g.key==='pe'})[0];if(pe&&distTo(pe,x,y)<W*.04)return pe;return null}
  function edgePoint(g,tx,ty){var yy=-H*CE,best=null,bd=1e9;g.polys.forEach(function(q){var p=q.p;for(var i=0;i<p.length;i+=2){var x=p[i],y=p[i+1]+yy,d=(x-tx)*(x-tx)+(y-ty)*(y-ty);if(d<bd){bd=d;best=[x,y]}}});return best}
  function distTo(g,x,y){var yy=-H*CE,m=1e9;g.polys.forEach(function(q){var p=q.p,n=p.length;for(var i=0,j=n-2;i<n;j=i,i+=2){var ax=p[j],ay=p[j+1]+yy,bx=p[i],by=p[i+1]+yy,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)):0,ex=ax+t*dx-x,ey=ay+t*dy-y;m=Math.min(m,ex*ex+ey*ey)}});return Math.sqrt(m)}
  function draw(){
    var yw=YAW0+(RM?0:Math.sin(yclk*.4)*YSW),fl=RM?1:(.95+.05*Math.sin(clk*31)*Math.sin(clk*7.3)),i,sel=pin||hov;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(dpr,0,0,dpr,0,0);
    rot(yw);ctx.globalAlpha=fl;ctx.lineJoin='round';
    var g0=ctx.createRadialGradient(W/2,W*.6,0,W/2,W*.6,W*.42);g0.addColorStop(0,'rgba(56,206,252,.20)');g0.addColorStop(1,'rgba(56,206,252,0)');
    ctx.save();ctx.translate(0,W*.6);ctx.scale(1,.42);ctx.translate(0,-W*.6);ctx.fillStyle=g0;ctx.beginPath();ctx.arc(W/2,W*.6,W*.42,0,6.2832);ctx.fill();ctx.restore();
    // base outline
    ctx.strokeStyle='rgba(56,206,252,.55)';ctx.lineWidth=1;ctx.shadowColor='#38cefc';ctx.shadowBlur=6;each(0,function(){ctx.stroke()});ctx.shadowBlur=0;
    // volume: navy body + stacked cyan slices
    ctx.fillStyle='rgba(4,10,20,.9)';ctx.strokeStyle='rgba(4,10,20,.9)';ctx.lineWidth=1;
    for(i=0;i<=LAYERS;i+=2)each(H*i/LAYERS,function(){ctx.fill();ctx.stroke()});
    ctx.globalCompositeOperation='lighter';
    for(i=1;i<LAYERS;i++){ctx.fillStyle='rgba(56,206,252,.04)';ctx.strokeStyle='rgba(56,206,252,'+(.10+.12*i/LAYERS)+')';ctx.lineWidth=.8;each(H*i/LAYERS,function(){ctx.fill();ctx.stroke()})}
    ctx.globalCompositeOperation='source-over';
    ctx.strokeStyle='rgba(120,225,255,.22)';ctx.lineWidth=.7;ctx.beginPath();
    groups.forEach(function(g){g.polys.forEach(function(q){var p=q.p,st=Math.max(2,Math.round(p.length/2/26))*2;for(var j=0;j<p.length;j+=st){ctx.moveTo(p[j],p[j+1]);ctx.lineTo(p[j],p[j+1]-H*CE)}})});ctx.stroke();
    // top face: dark navy body with cyan dots (like the sponsors globe); hovered provinces light up below
    ctx.save();ctx.beginPath();groups.forEach(function(g){trace(g,H)});ctx.clip();
    ctx.fillStyle='rgba(4,10,20,.95)';ctx.fillRect(0,0,W,W);
    var gb=ctx.createLinearGradient(0,W*.1,W,W*.8);gb.addColorStop(0,'rgba(56,206,252,.20)');gb.addColorStop(.7,'rgba(20,70,140,.30)');gb.addColorStop(1,'rgba(56,206,252,.30)');ctx.fillStyle=gb;ctx.fillRect(0,0,W,W);
    ctx.fillStyle='rgba(56,206,252,.7)';var st=3.4;for(var yy=0,r=0;yy<W;yy+=st,r++)for(var xx=(r&1)*st/2;xx<W;xx+=st)ctx.fillRect(xx,yy,1.25,1.25);
    ctx.restore();
    // hovered province: lifted glow
    groups.forEach(function(g){if(g.hv<=.01)return;var a=g.hv;ctx.save();ctx.beginPath();trace(g,H+2*a);ctx.clip();
      ctx.fillStyle='rgba(120,200,235,'+(.55*a)+')';ctx.fillRect(0,0,W,W);ctx.fillStyle='rgba(255,255,255,'+(.26*a)+')';ctx.fillRect(0,0,W,W);ctx.fillStyle='rgba(56,206,252,'+(.22*a)+')';ctx.fillRect(0,0,W,W);
      ctx.fillStyle='rgba(255,255,255,'+(.78*a)+')';for(var y2=0,r2=0;y2<W;y2+=3.4,r2++)for(var x2=(r2&1)*1.7;x2<W;x2+=3.4)ctx.fillRect(x2,y2,1.25,1.25);ctx.restore();
      ctx.shadowColor='#fff';ctx.shadowBlur=18*a;ctx.strokeStyle='rgba(255,255,255,'+a+')';ctx.lineWidth=1.3+1.2*a;ctx.beginPath();trace(g,H+2*a);ctx.stroke();ctx.shadowBlur=0});
    ctx.save();ctx.beginPath();groups.forEach(function(g){trace(g,H)});ctx.clip();
    ctx.fillStyle='rgba(5,15,30,.26)';for(i=0;i<W;i+=3)ctx.fillRect(0,i,W,1);
    if(!RM){var y=((clk*80)%(W+80))-40,sw=ctx.createLinearGradient(0,y-30,0,y+30);sw.addColorStop(0,'rgba(56,206,252,0)');sw.addColorStop(.5,'rgba(56,206,252,.35)');sw.addColorStop(1,'rgba(56,206,252,0)');ctx.fillStyle=sw;ctx.fillRect(0,y-30,W,60)}
    ctx.restore();
    ctx.shadowColor='#38cefc';ctx.shadowBlur=9;ctx.strokeStyle='rgba(120,225,255,.95)';ctx.lineWidth=1.25;each(H,function(){ctx.stroke()});ctx.shadowBlur=0;
    // name tag: grey line from the province to its label
    groups.forEach(function(g){if(g.hv<=.01)return;var a=g.hv,sl=SLOT[g.key];
      if(sl[0]==='b'){   // label hangs at the end of a line that drops straight down from the land
        ctx.font='600 '+Math.max(11,Math.round(W*.032))+'px Eurostile,"Segoe UI",sans-serif';var w2=ctx.measureText(g.name).width,e2=edgePoint(g,W*.3,W),ey2=Math.min(e2[1]+W*.085,W-16),tx2=Math.max(4,Math.min(W-4-w2,e2[0]-w2/2));
        ctx.globalAlpha=fl*a;ctx.strokeStyle='#a3abb6';ctx.fillStyle='#a3abb6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(e2[0],e2[1]);ctx.lineTo(e2[0],e2[1]+(ey2-e2[1])*a);ctx.stroke();
        ctx.beginPath();ctx.arc(e2[0],e2[1],2.4,0,6.2832);ctx.fill();ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(g.name,tx2,ey2+9);return}
      var right=sl[0]==='r',ly=sl[1]*W;
      ctx.font='600 '+Math.max(11,Math.round(W*.032))+'px Eurostile,"Segoe UI",sans-serif';var tw=ctx.measureText(g.name).width,tx=sl[2]?sl[2]*W:right?W-6-tw:6;
      var ex=sl[2]?tx+tw*(sl[3]||.5):right?tx-8:tx+tw+8,ey=sl[2]?ly+5:ly-4,an=edgePoint(g,ex,ey);   // line starts on the nearest edge of the land
      if(sl[2]&&!sl[3])ex=Math.max(tx+6,Math.min(tx+tw-6,an[0]));
      ctx.globalAlpha=fl*a;ctx.strokeStyle='#a3abb6';ctx.fillStyle='#a3abb6';ctx.lineWidth=1;
      var px=an[0]+(ex-an[0])*a,py=an[1]+(ey-an[1])*a;ctx.beginPath();ctx.moveTo(an[0],an[1]);ctx.lineTo(px,py);ctx.stroke();
      ctx.beginPath();ctx.arc(an[0],an[1],2.4,0,6.2832);ctx.fill();ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillText(g.name,tx,ly-4)});
    ctx.globalAlpha=1;
  }
  function frame(t){raf=0;if(!vis)return;var dt=Math.min(.05,(t-last)/1000);last=t;clk+=dt;if(!(pin||hov))yclk+=dt;
    groups.forEach(function(g){var tg=(g===(pin||hov))?1:0;g.hv+=(tg-g.hv)*Math.min(1,dt*9)});draw();raf=requestAnimationFrame(frame)}
  function go(){if(RM){groups.forEach(function(g){g.hv=g===(pin||hov)?1:0});draw();return}if(!raf&&vis){last=performance.now();raf=requestAnimationFrame(frame)}}
  function pos(e){var r=cv.getBoundingClientRect();return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*W/r.height]}
  cv.addEventListener('mousemove',function(e){var p=pos(e),g=pick(p[0],p[1]);hov=g;fig.dataset.hover=g?g.key:'';cv.style.cursor=g?'pointer':'default';if(RM)go()});
  cv.addEventListener('mouseleave',function(){hov=null;if(RM)go()});
  cv.addEventListener('click',function(e){var p=pos(e),g=pick(p[0],p[1]);pin=(g&&g!==pin&&('ontouchstart' in window))?g:null;if(RM)go()});
  size();draw();
  addEventListener('resize',function(){size();draw()});
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis)go()},{threshold:.05}).observe(fig);else{vis=true;go()}
})();
