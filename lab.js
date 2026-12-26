/* STRUXA — Virtual Lab Test (tensile test). Self-contained: add <script src="lab.js"></script> after learn-quiz.js */
(function(){
'use strict';
const D=document,$=id=>D.getElementById(id),STX=window.STX;if(!STX)return;
const T=(en,ar)=>window.I18N&&I18N.lang==='ar'?ar:en;
/* E in GPa, stresses in MPa, strains as ratios (typical teaching values) */
const M={
 mild:['Mild steel','فولاذ طري',200,275,430,.18,.28,.015],
 rebar:['Reinforcement steel 460','حديد تسليح 460',200,460,550,.09,.14,.008],
 alu:['Aluminium 6061-T6','ألمنيوم 6061-T6',69,276,310,.08,.12,0],
 cu:['Copper (annealed)','نحاس ملدّن',117,70,220,.35,.45,0],
 ci:['Grey cast iron (brittle)','حديد زهر رمادي (قصيف)',100,0,200,.006,.006,0]};
const S={m:'mild',d:10,L:50,p:0,run:false,speed:1,us:!!(window.UNITS&&UNITS.small==='in'),yaw:.5};
/* Barba's law: uniform strain + necking extension spread over L0; table values are for L0 = 5d */
const EF=()=>{const m=M[S.m];return m[3]?m[5]+(m[6]-m[5])*5*S.d/S.L:m[6]};
const RA={mild:.6,rebar:.45,alu:.4,cu:.75,ci:0}; /* typical reduction of area */
function law(e){const [, ,E,fy,fu,eu,,pl]=M[S.m],ef=EF(),Em=E*1000;
 if(!fy){return{s:fu*(1-Math.pow(1-e/ef,1.6)),z:e>=ef?3:0}}
 const ey=fy/Em,eh=ey+pl;
 if(e<=ey)return{s:Em*e,z:0};
 if(e<=eh)return{s:fy,z:1};
 if(e<=eu){const t=(e-eh)/(eu-eh);return{s:fy+(fu-fy)*(1-(1-t)*(1-t)),z:2}}
 const t=Math.min(1,(e-eu)/(ef-eu));return{s:fu*(1-.22*t*t),z:e>=ef?4:3}}
/* slider position → strain: first 25% magnifies the elastic / yield range */
function strain(p){const [, ,E,fy,,,,pl]=M[S.m],ef=EF();if(!fy)return ef*p;const a=fy/(E*1000)+pl+.002;return p<.25?a*p/.25:a+(ef-a)*(p-.25)/.75}
const Z=()=>[T('Elastic','مرحلة المرونة'),T('Yielding','الخضوع'),T('Strain hardening','التصلد بالانفعال'),T('Necking','التخصر'),T('Fracture','الانكسار')];
const fmt=(v,n=1)=>v.toFixed(n);
const len=v=>S.us?fmt(v/25.4,3)+' in':fmt(v,2)+' mm';
const frc=N=>S.us?fmt(N/4448.22,2)+' kip':fmt(N/1000,Math.abs(N)<1000?3:2)+' kN';
const str=s=>S.us?fmt(s/6.89476,1)+' ksi':fmt(s,0)+' MPa';

const css=D.createElement('style');css.textContent=`
body[data-view=lab] #stx-lab{display:block}body[data-view=lab] #unitbar{display:none!important}.stx-choices{grid-template-columns:repeat(3,minmax(0,1fr));width:min(1200px,100%)}.lab-sec{max-width:1100px;margin:22px auto 0;padding:0 14px;border-bottom:2px solid var(--ac);color:var(--ts)}.lab-name{margin-top:12px}.lab-hub{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:18px;max-width:1100px;margin:18px auto;padding:0 14px}@media(max-width:900px){.stx-choices,.lab-hub{grid-template-columns:minmax(0,1fr)}}
.lab{max-width:1100px;margin:auto;padding:14px;display:grid;gap:14px;grid-template-columns:260px minmax(0,1fr)}
.lab>div{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:14px;min-width:0}
.lab label{display:block;font-weight:600;margin-bottom:10px}.lab select,.lab input{width:100%;font:inherit;padding:6px;margin-top:4px;background:var(--bg);color:var(--fg);border:1px solid var(--bd);border-radius:8px;accent-color:var(--ac)}
.lab canvas{width:100%;display:block;touch-action:pan-y}#lab-3d{height:460px;border-radius:10px;cursor:grab}#lab-ch{height:240px}
.lab-out{display:flex;flex-wrap:wrap;gap:8px 20px;margin:8px 0}.lab-out b{display:block;color:var(--ts);font-size:1.15em}
@media(max-width:700px){.lab{grid-template-columns:minmax(0,1fr)}#lab-3d{height:320px}}`;D.head.appendChild(css);
const view=D.createElement('section');view.className='stx-view';view.id='stx-lab';view.setAttribute('data-noi18n','');
$('stx-hub').after(view);
const card=D.createElement('button');card.className='stx-choice';card.id='stx-c3';card.setAttribute('data-noi18n','');card.onclick=()=>{STX.go('lab')};
$('stx-c2').after(card);

function buildTensile(){
 const inp=(id,t,v)=>`<label>${t} (${S.us?'in':'mm'})<input id="${id}" type="number" step="any" value="${+(S.us?v/25.4:v).toFixed(3)}"></label>`;
 view.innerHTML=`<div class="stx-bar"><button class="stx-btn" id="lab-back">${T('← All tests','كل التجارب →')}</button><h2>${T('Tensile test','اختبار الشد')}</h2><button class="stx-btn i18n-lang" type="button"></button></div>
 <div class="lab"><div>
 <label>${T('Material','المادة')}<select id="lab-m">${Object.keys(M).map(k=>`<option value="${k}" ${k==S.m?'selected':''}>${T(M[k][0],M[k][1])}</option>`).join('')}</select></label>
 <label>${T('Units','الوحدات')}<select id="lab-u"><option value="0">SI</option><option value="1" ${S.us?'selected':''}>US</option></select></label>
 ${inp('lab-d',T('Diameter','القطر'),S.d)}${inp('lab-L',T('Gauge length','طول القياس'),S.L)}
 <label>${T('Test speed','سرعة التجربة')}<input id="lab-v" type="range" min=".3" max="3" step=".1" value="${S.speed}"></label>
 <button class="stx-btn pri" id="lab-go"></button> <button class="stx-btn" id="lab-re">${T('Reset','إعادة')}</button></div>
 <div><canvas id="lab-3d"></canvas><input id="lab-p" type="range" min="0" max="1" step=".001" aria-label="${T('Test progress','تقدم التجربة')}"><div class="lab-out" id="lab-o"></div><canvas id="lab-ch"></canvas>
 <small>${T('Simplified teaching model with typical material values; not for design.','نموذج تعليمي مبسط بقيم نموذجية للمواد، ولا يُستخدم للتصميم.')}</small></div></div>`;
 $('lab-back').onclick=()=>STX.go('lab');view.querySelector('.i18n-lang').onclick=()=>I18N.toggle();
 $('lab-m').onchange=e=>{S.m=e.target.value;S.p=0;S.run=false;draw()};
 $('lab-u').onchange=e=>{S.us=e.target.value==='1';buildTensile()};
 for(const k of ['d','L'])$('lab-'+k).onchange=e=>{const v=+e.target.value*(S.us?25.4:1);if(v>0)S[k]=v;S.p=0;S.run=false;buildTensile()};
 $('lab-v').oninput=e=>S.speed=+e.target.value;
 $('lab-p').oninput=e=>{S.p=+e.target.value;S.run=false;draw()};
 $('lab-re').onclick=()=>{S.p=0;S.run=false;draw()};
 $('lab-go').onclick=()=>{if(S.p>=1)S.p=0;S.run=!S.run;if(S.run){last=0;requestAnimationFrame(tick)}draw()};
 let x=null;const c=$('lab-3d');c.onpointerdown=e=>{x=e.clientX;c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=()=>x=null;
 c.onpointermove=e=>{if(x===null)return;S.yaw+=(e.clientX-x)*.01;x=e.clientX;draw()};
 if(window.I18N)I18N.paint();draw()}
let last=0;
function tick(t){if(!S.run||STX.cur!=='lab'){S.run=false;return}
 if(last)S.p=Math.min(1,S.p+(t-last)/12000*S.speed);last=t;if(S.p>=1)S.run=false;draw();if(S.run)requestAnimationFrame(tick)}

function ctx(c){const r=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;c.width=w*r;c.height=h*r;const g=c.getContext('2d');g.scale(r,r);return[g,w,h]}
/* ---------- 3D primitives ---------- */
const CL={blue:'#245a8d',dk:'#2b3138',chr:'#c3ccd4',grey:'#69737d',yel:'#e8b21e',red:'#c8372d',steel:'#98a2ac',rebar:'#80858c',alu:'#cdd3d9',cu:'#c8773f',brass:'#c9a646',ci:'#62666b',timber:'#b98a55',mild:'#98a2ac'};
const quad=(F,v,n,col)=>F.push({v,n,col:CL[col]||col});
function box(F,x,y,z,w,h,d,col){const c=[x,y,z],sz=[w,h,d];for(let a=0;a<3;a++)for(const s of[-1,1]){const u=(a+1)%3,v=(a+2)%3,nu=Math.ceil(sz[u]/14),nv=Math.ceil(sz[v]/14),n=[0,0,0];n[a]=s;
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const P=(i,j)=>{const p=c.slice();p[a]+=s*sz[a]/2;p[u]+=sz[u]*(i/nu-.5);p[v]+=sz[v]*(j/nv-.5);return p};quad(F,[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)],n,col)}}}
/* body swept along at(t), radius rad(t), axis 'x','y' or 'z' */
function sweep(F,at,rad,col,n=8,ax='y',N=16,tw){const map=(a,u,v)=>ax==='x'?[a,v,u]:ax==='z'?[u,v,a]:[u,a,v];
 const P=(t,q)=>{const c=at(t),r=rad(t),g=q+(tw?tw(t):0),m=map(0,r*Math.cos(g),r*Math.sin(g));return[c[0]+m[0],c[1]+m[1],c[2]+m[2]]};
 for(let j=0;j<N;j++){const q=j/N*6.2832,q2=(j+1)/N*6.2832,mid=(q+q2)/2;
  for(let i=0;i<n;i++){const t=i/n,t2=(i+1)/n;quad(F,[P(t,q),P(t,q2),P(t2,q2),P(t2,q)],map(0,Math.cos(mid+(tw?tw(t):0)),Math.sin(mid+(tw?tw(t):0))),typeof col==='function'?col(j):col)}}
 for(const[t,s]of[[0,-1],[1,1]]){const d=Math.sign(at(1)[ax==='x'?0:ax==='z'?2:1]-at(0)[ax==='x'?0:ax==='z'?2:1])||1;quad(F,Array.from({length:N},(_,j)=>P(t,j/N*6.2832)),map(s*d,0,0),typeof col==='function'?col(0):col)}}
const cyl=(F,a,b,r,col,n=4)=>{const d=b.map((v,i)=>Math.abs(v-a[i])),ax=d[0]>d[1]&&d[0]>d[2]?'x':d[2]>d[1]?'z':'y';sweep(F,t=>a.map((v,i)=>v+(b[i]-v)*t),()=>r,col,n,ax)};
const screen=(F,p,title,val)=>F.push({p,title,val});
const dial=(F,p,mm)=>F.push({p,dial:mm});
function paint(g,w,h,F,k){const co=Math.cos(S.yaw),si=Math.sin(S.yaw),pr=([x,y,z])=>{const X=x*co-z*si,Z=x*si+z*co,s=k*600/(600+Z);return[w/2+X*s,h/2-(y+14+Z*.22)*s,Z]};
 const L=[];for(const f of F){if(f.n){const[nx,ny,nz]=f.n,X=nx*co-nz*si,Z=nx*si+nz*co;if(.22*ny-Z<=0)continue;f.l=-.35*X+.55*ny-.65*Z-.5}f.q=(f.v||[f.p]).map(pr);f.z=f.q.reduce((a,q)=>a+q[2],0)/f.q.length-(f.p?30:0);L.push(f)}
 L.sort((a,b)=>b.z-a.z);const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#eef2f5');bg.addColorStop(1,'#cfd6dd');g.fillStyle=bg;g.fillRect(0,0,w,h);
 for(const f of L){const[x,y]=f.q[0];
  if(f.title){const W=108*k*.55,H=44*k*.55;g.fillStyle='#20262d';g.fillRect(x-W/2,y-H/2,W,H);g.fillStyle='#0c3b24';g.fillRect(x-W/2+3,y-H/2+3,W-6,H-6);g.fillStyle='#6dffac';g.textAlign='center';g.font=`${H*.24}px monospace`;g.fillText(f.title,x,y-H*.1);g.font=`bold ${H*.34}px monospace`;g.fillText(f.val,x,y+H*.3);g.textAlign='start';continue}
  if(f.dial!==undefined){const r=13*k,a=f.dial%1*6.2832-1.5708;g.lineWidth=2.5*k;g.strokeStyle='#2b3138';g.fillStyle='#fff';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.stroke();g.lineWidth=1;for(let i=0;i<20;i++){const q=i*.31416;g.beginPath();g.moveTo(x+Math.cos(q)*r*.72,y+Math.sin(q)*r*.72);g.lineTo(x+Math.cos(q)*r*.9,y+Math.sin(q)*r*.9);g.stroke()}g.strokeStyle='#c8372d';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*r*.8,y+Math.sin(a)*r*.8);g.stroke();continue}
  g.beginPath();f.q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=f.col;g.fill();g.strokeStyle=f.col;g.lineWidth=.7;g.stroke();
  g.fillStyle=f.l>0?`rgba(255,255,255,${Math.min(.5,f.l*.6)})`:`rgba(0,0,0,${Math.min(.5,-f.l*.4)})`;g.fill()}}
/* ---------- machines ---------- */
const bench=F=>{box(F,0,-98,0,210,22,60,'blue');for(const x of[-85,85])box(F,x,-114,0,24,10,52,'dk');box(F,-55,-98,-31,44,12,2,'yel');cyl(F,[40,-98,-30],[40,-98,-36],5,'red',1)};
/* universal testing machine */
function scene(e,z){const[g,w,h]=ctx($('lab-3d')),F=[],m=M[S.m],eu=m[5],ef=EF(),broke=S.p>=1,s=law(e).s;
 const neck=z>=3&&m[3]?Math.min(1,(e-eu)/(ef-eu)):0,rr=Math.max(3,Math.min(7,S.d*.45)),Lg=25*(1+e*1.2),gap=broke?3:0,nk=Math.max(0,1-Math.sqrt((1-RA[S.m])*(1+eu)));
 const rad=y=>{const a=Math.abs(y),core=rr/Math.sqrt(1+Math.min(e,eu))*(1-nk*neck*Math.exp(-y*y/50)),f=Math.max(0,Math.min(1,(a-Lg)/7));return(core+(rr*1.6-core)*f)*(S.m==='rebar'&&Math.sin(a*1.6)>.7?1.12:1)};
 const half=Lg+20;for(const d of[-1,1])sweep(F,t=>[0,d*(gap+(half)*t),0],t=>rad(half*t),S.m,30);
 const top=half+gap;
 for(const d of[-1,1]){const y=d*(top+4);box(F,0,y,0,30,24,26,'dk');for(const x of[-10,10])box(F,x,y-d*4,-14,6,14,3,'chr');cyl(F,[14,y,0],[30,y,0],2,'chr',1);cyl(F,[30,y,-7],[30,y,7],2.5,'red',1)}
 cyl(F,[0,-top-16,0],[0,-88,0],9,'chr');cyl(F,[0,top+16,0],[0,top+28,0],10,'yel');cyl(F,[0,top+28,0],[0,88,0],5,'chr');
 for(const x of[-48,48]){cyl(F,[x,-88,0],[x,96,0],6,'chr',10);box(F,x,-80,0,20,10,22,'grey')}
 box(F,0,96,0,120,18,34,'blue');box(F,0,-98,0,130,22,56,'blue');box(F,0,-113,0,140,8,62,'dk');
 if(!broke){box(F,-14,0,0,8,10,8,'yel');for(const y of[-10,10])box(F,-8,y,0,12,2,3,'dk')}
 box(F,92,-92,0,34,34,30,'grey');screen(F,[92,-60,-16],T('LOAD','الحمل'),frc(broke?0:s*Math.PI*S.d*S.d/4));screen(F,[92,-36,-16],T('ELONG.','الاستطالة'),len(e*S.L));
 paint(g,w,h,F,Math.min(h/290,w/260))}
const rigs={
bend(F,v,o){const{P,d,br}=o,vis=Math.min(26,d/v.L*600),y=t=>{const x=Math.min(t,1-t);return-vis*(3*x-4*x**3)};
 bench(F);for(const x of[-78,78]){box(F,x,-66,0,22,42,34,'grey');box(F,x,-42,0,16,6,30,'dk');cyl(F,[x,-33,-17],[x,-33,17],6,'chr')}
 const beam=(a,b,drop)=>{const n=Math.round(30*(b-a)),P=(t,dy,z)=>[-92+184*t,-20+y(t)-drop(t)+dy,z];
  for(let i=0;i<n;i++){const t=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n;for(const[dy,ny]of[[7,1],[-7,-1]])quad(F,[P(t,dy,-11),P(u,dy,-11),P(u,dy,11),P(t,dy,11)],[0,ny,0],v.m);for(const z of[-11,11])quad(F,[P(t,-7,z),P(u,-7,z),P(u,7,z),P(t,7,z)],[0,0,Math.sign(z)],v.m)}
  for(const[t,d]of[[a,-1],[b,1]])quad(F,[P(t,-7,-11),P(t,7,-11),P(t,7,11),P(t,-7,11)],[d,0,0],v.m)};
 if(br){beam(0,.5,t=>t*24);beam(.5,1,t=>(1-t)*24)}else beam(0,1,()=>0);
 const c=-13+y(.5);cyl(F,[0,c+5,-15],[0,c+5,15],5,'chr');box(F,0,c+17,0,18,14,18,'yel');cyl(F,[0,c+24,0],[0,62,0],5,'chr',6);cyl(F,[0,52,0],[0,82,0],13,'blue');
 for(const x of[-100,100])box(F,x,0,14,10,176,10,'blue');box(F,0,88,14,210,14,18,'blue');box(F,0,82,4,30,6,24,'dk');
 cyl(F,[22,-87,0],[22,-50,0],2,'chr',3);cyl(F,[22,-50,0],[22,-28+y(.62),0],1,'dk',2);dial(F,[22,-55,-12],d);screen(F,[-60,58,-8],T('LOAD','الحمل'),frc(P))},
buckle(F,v,o){const{at,P,amp,cr}=o;bench(F);for(const x of[-58,58])cyl(F,[x,-88,8],[x,100,8],5,'chr',10);box(F,0,98,8,140,14,30,'blue');
 const top=70-amp*.35;sweep(F,at,()=>3.6,v.m,36);
 for(const[y,d,fix]of[[-72,-1,v.end!=='pp'],[top+2,1,v.end==='ff']]){if(d>0&&v.end==='fr'){cyl(F,[at(1)[0],y-2,0],[at(1)[0],y+5,0],8,'dk',1);continue}
  if(fix){box(F,0,y+d*5,0,30,14,26,'dk');for(const x of[-11,11])cyl(F,[x,y+d*5,-13],[x,y+d*5,-17],3,'chr',1)}else{sweep(F,t=>[0,y+d*9*t,0],t=>2+8*t,'yel',3);box(F,0,y+d*12,0,26,6,24,'dk')}}
 cyl(F,[0,-88,0],[0,-86,0],18,'grey',1);if(v.end!=='fr'){cyl(F,[0,top+17,0],[0,top+30,0],11,'yel');cyl(F,[0,top+30,0],[0,91,0],4,'chr')}
 cyl(F,[34,-88,0],[34,at(.5)[1],0],1.5,'chr',5);cyl(F,[34,at(.5)[1],0],[at(.5)[0]+4,at(.5)[1],0],1,'dk',3);dial(F,[40,at(.5)[1],-10],amp/8);
 screen(F,[-92,-62,-20],T('LOAD','الحمل'),frc(P));screen(F,[-92,-34,-20],'Pcr',frc(cr))},
torsion(F,v,o){const{ang,tq,br}=o,st=j=>j===0||j===8?CL.dk:CL[v.m],y=-24;
 bench(F);for(const d of[-6,6])box(F,0,-84,d*3,206,6,8,'chr');
 box(F,-78,-42,0,44,76,46,'blue');box(F,-78,-42,-24,30,28,2,'grey');cyl(F,[-100,y,0],[-116,y,0],5,'chr',2);cyl(F,[-113,y,0],[-119,y,0],19,'dk',1);cyl(F,[-119,y+13,0],[-128,y+13,0],3,'red',1);
 const chuck=(x,d,a)=>{cyl(F,[x,y,0],[x+d*16,y,0],19,'grey',2);for(let i=0;i<3;i++){const q=a+i*2.094;box(F,x+d*19,y+12*Math.cos(q),12*Math.sin(q),7,7,7,'chr')}};
 chuck(-56,1,ang);chuck(56,-1,0);
 const bar=(a,b,tw)=>sweep(F,t=>[-36+72*(a+(b-a)*t),y,0],t=>a+(b-a)*t>.08&&a+(b-a)*t<.92?8:11,st,20,'x',16,t=>tw(a+(b-a)*t));
 if(br){bar(0,.47,()=>ang);bar(.53,1,()=>0)}else bar(0,1,t=>ang*(1-t));
 box(F,72,-60,0,32,42,40,'blue');box(F,72,y,0,24,30,30,'blue');box(F,76,y,-38,8,5,50,'yel');cyl(F,[76,-87,-58],[76,y-3,-58],4,'grey',3);
 screen(F,[72,18,-22],T('TORQUE','العزم'),trq(tq));screen(F,[-72,18,-22],T('ANGLE','الزاوية'),fmt(o.a*180/Math.PI,1)+'°')}};
/* hanging weights: number of discs follows the load */
const hanger=(F,x,y,p)=>{cyl(F,[x,y,0],[x,y-30,0],1,'dk',3);const n=Math.ceil(p*5);for(let i=0;i<n;i++)cyl(F,[x,y-37-i*8,0],[x,y-30-i*8,0],13,i%2?'dk':'grey',1)};
Object.assign(rigs,{
cube(F,{br,p,P,side:a}){const h=a/2,c=-50+h;bench(F);for(const x of[-66,66])box(F,x,-2,6,22,172,30,'blue');box(F,0,88,6,156,30,38,'blue');
 cyl(F,[0,-87,0],[0,-64,0],24,'chr',2);box(F,0,-57,0,74,14,60,'grey');
 if(!br){box(F,0,c,0,a,a,a,'#aaa79f');if(p>.6)for(let i=0;i<10;i++)box(F,-h*.6+i*2.5*(i%2?1:-1)*.5,c+h-i*a/10,-h-1,2,a/9,1,'dk')}
 else{for(let i=0;i<8;i++){const t=(i+.5)/8,w=a*(.45+.55*Math.abs(2*t-1));box(F,0,-50+a*.92*t,0,w,a*.92/8+1,w,'#a29f97')}
  for(let i=0;i<14;i++){const d=i%2?1:-1;box(F,d*(h+4+(i*7)%20),-47+(i%3)*3,-18+(i*11)%36,7+i%4,6,7,'#97948c')}}
 const top=br?-50+a*.92:-50+a;box(F,0,top+7,0,74,14,60,'grey');cyl(F,[0,top+14,0],[0,73,0],14,'chr',5);screen(F,[104,10,-10],T('LOAD','الحمل'),frc(P))},
react(F,{u,p,W,RA,RB}){bench(F);for(const x of[-80,80]){box(F,x,-62,0,34,50,36,'grey');cyl(F,[x,-37,0],[x,-12,0],3,'chr',3);cyl(F,[x,-9,-15],[x,-9,15],6,'chr')}
 box(F,0,0,0,184,8,22,'steel');const x=-80+160*u;box(F,x,2,0,9,16,28,'yel');hanger(F,x,-4,p);
 screen(F,[-80,-55,-26],'RA',frc(RA));screen(F,[80,-55,-26],'RB',frc(RB));screen(F,[x,32,0],'W',frc(W))},
truss(F,{rise,p,W,C,N}){bench(F);const y=-20,top=y+rise;for(const x of[-80,80]){box(F,x,-60,0,26,54,30,'grey');cyl(F,[x,-33,-13],[x,-33,13],5,'chr');box(F,x,-28,0,14,8,18,'dk')}
 const bar=(a,b,col)=>cyl(F,a,b,4.5,col,16);bar([-80,y,0],[0,y,0],'blue');bar([0,y,0],[80,y,0],'blue');bar([-80,y,0],[0,top,0],'red');bar([0,top,0],[80,y,0],'red');
 for(const q of[[-80,y],[80,y],[0,top]])cyl(F,[q[0],q[1],-9],[q[0],q[1],9],8,'chr',1);hanger(F,0,top-6,p);
 screen(F,[0,top+26,0],'W',frc(W));screen(F,[-78,y+rise*.75,-8],'AC (C)',frc(C));screen(F,[0,y-16,-30],'AB (T)',frc(N))},
arch(F,{rise,u,p,W,H}){bench(F);const y0=-36,at=t=>[-85+170*t,y0+4*rise*t*(1-t),0];for(const x of[-85,85]){box(F,x,-66,0,30,42,34,'grey');box(F,x,-42,0,18,6,26,'dk')}
 for(const[a,b]of[[0,.5],[.5,1]])sweep(F,t=>at(a+(b-a)*(.02+.96*t)),()=>6,'steel',18,'x',10);
 for(const t of[0,.5,1]){const q=at(t);cyl(F,[q[0],q[1],-11],[q[0],q[1],11],6.5,'yel',1)}
 const q=at(u);box(F,q[0],q[1],0,7,15,20,'dk');hanger(F,q[0],q[1]-6,p);screen(F,[q[0],q[1]+28,0],'W',frc(W));screen(F,[-85,-64,-24],'H',frc(H));screen(F,[85,-64,-24],'H',frc(H))}});
/* flat prism strip along at(t) in the x-y plane */
function strip(F,at,th,dz,col,n=30){for(let i=0;i<n;i++){const a=at(i/n),b=at((i+1)/n),dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*th/2,ny=dx/L*th/2,P=(q,s,z)=>[q[0]+nx*s,q[1]+ny*s,z];
 for(const s of[-1,1])quad(F,[P(a,s,-dz),P(b,s,-dz),P(b,s,dz),P(a,s,dz)],[nx*s*2/th,ny*s*2/th,0],col);for(const z of[-dz,dz])quad(F,[P(a,-1,z),P(b,-1,z),P(b,1,z),P(a,1,z)],[0,0,Math.sign(z)],col);
 if(!i)quad(F,[P(a,-1,-dz),P(a,1,-dz),P(a,1,dz),P(a,-1,dz)],[-dx/L,-dy/L,0],col);if(i===n-1)quad(F,[P(b,-1,-dz),P(b,1,-dz),P(b,1,dz),P(b,-1,dz)],[dx/L,dy/L,0],col)}}
Object.assign(rigs,{
cant(F,v,{p,br,vis}){bench(F);box(F,-78,-28,6,34,120,44,'blue');box(F,-62,30,0,28,26,34,'dk');for(const x of[-70,-54])cyl(F,[x,43,0],[x,52,0],4,'chr',1);
 const y=t=>30-vis*(3*t*t-t*t*t)/2,drop=br?45:0;strip(F,t=>[-48+128*t,y(t)-drop*t,0],6,11,v.m);
 const ty=y(1)-drop;hanger(F,76,ty-3,p);cyl(F,[58,-87,18],[58,-40,18],2,'chr',3);dial(F,[58,-40,18],vis/10);screen(F,[76,58,0],T('LOAD','الحمل'),frc(Math.min(p*v.W*1000,MX[v.m].fy*v.b*v.h*v.h/6/v.L)))},
charpy(F,v,{ang,hit,broke,K}){box(F,0,-102,0,170,14,80,'blue');const py=55,R=118;for(const z of[-34,34]){box(F,0,-18,z,16,154,10,'blue');box(F,0,py,z,28,26,12,'dk')}
 cyl(F,[0,py,-40],[0,py,40],6,'chr',8);const hx=Math.sin(ang)*R,hy=py-Math.cos(ang)*R;strip(F,t=>[hx*t,py+(hy-py)*t,0],8,4,'chr',14);cyl(F,[hx,hy,-12],[hx,hy,12],20,'dk',3);cyl(F,[hx,hy,-14],[hx,hy,14],7,'yel',3);
 for(const z of[-17,17]){box(F,0,-82,z,22,26,8,'grey')}
 if(hit&&broke){for(const d of[-1,1])box(F,-22-d*4,-90,d*20+8,9,9,22,v.m)}else box(F,0,-66,0,9,9,44,v.m);
 screen(F,[-70,30,-40],T('ENERGY','الطاقة'),hit?fmt(Math.min(K,v.E),1)+' J':'— J')},
brinell(F,v,{down,mark,force,d,done}){bench(F);box(F,-55,-5,18,32,168,34,'blue');box(F,-18,66,6,104,34,48,'blue');
 cyl(F,[10,-87,0],[10,-62,0],11,'chr',3);cyl(F,[10,-62,0],[10,-52,0],30,'grey',1);box(F,10,-38,0,62,26,46,v.m);
 if(mark){cyl(F,[10,-25,0],[10,-24.4,0],4+mark*18,'dk',1)}
 const tip=-25+(1-down)*34;sweep(F,t=>[10,tip+14*t,0],t=>12*Math.sin(.15+t*2.84),'chr',10);cyl(F,[10,tip+13,0],[10,tip+28,0],9,'dk',2);cyl(F,[10,tip+28,0],[10,50,0],6,'chr',5);
 screen(F,[74,40,-10],T('FORCE','القوة'),fmt(force,0)+' kgf');screen(F,[74,10,-10],'d',done?len(d):'—')},
portal(F,{p,W,H,tall}){bench(F);const y0=-58,y1=y0+tall,sag=9*p,bow=5*p;
 for(const s of[-1,1]){box(F,s*70,-78,0,30,18,34,'grey');strip(F,t=>[s*(70+bow*(t-t*t*t)*2.6),y0+tall*t,0],9,8,'steel',20);cyl(F,[s*70,y0,-13],[s*70,y0,13],6,'yel',1);box(F,s*70,y1,0,15,15,20,'dk');screen(F,[s*82,-72,-32],'H',frc(H))}
 strip(F,t=>[-70+140*t,y1-sag*Math.sin(Math.PI*t),0],9,8,'steel',30);box(F,0,y1-sag,0,10,15,22,'yel');hanger(F,0,y1-sag-7,p);screen(F,[0,y1+24,0],'W',frc(W))}});
/* ---------- lab report (uses the app's saveBlob()) ---------- */
function addRep(){if($('lab-rep'))return;const b=D.createElement('button');b.className='stx-btn';b.id='lab-rep';b.textContent=T('Download report (PDF)','تحميل التقرير (PDF)');
 const n=D.createElement('label');n.className='lab-name';n.innerHTML=`${T('Student name (for report)','اسم الطالب (للتقرير)')}<input id="lab-nm">`;n.firstElementChild.value=S.who||'';n.firstElementChild.oninput=e=>S.who=e.target.value;
 $('lab-re').after(n,b);b.onclick=()=>report().catch(e=>{b.textContent=T('Report failed: ','تعذّر إنشاء التقرير: ')+e.message})}
/* step-by-step calculations: [English, Arabic, equation, substitution = result] */
function calc(){const k=S.x||'tensile',C=[],add=(en,ar,eq,sub)=>C.push([en,ar,eq,sub]),PI=Math.PI,r3=(x,n=3)=>(+x).toFixed(n),
 area=a=>S.us?r3(a/645.16,4)+' in²':r3(a,2)+' mm²',I4=a=>S.us?r3(a/416231,5)+' in⁴':r3(a,0)+' mm⁴',Z3=a=>S.us?r3(a/16387,5)+' in³':r3(a,1)+' mm³',deg=a=>r3(a*180/PI,2)+'°',pct=x=>r3(x*100,2)+'%';
 if(k==='tensile'){const m=M[S.m],[,,E,fy,fu,eu,e5]=m,Em=E*1000,A=PI*S.d*S.d/4,ef=EF(),sf=law(ef).s;
  add('Cross-section area','مساحة المقطع','A = π d² / 4',`π × (${len(S.d)})² / 4 = ${area(A)}`);
  if(fy){add('Yield load','حمل الخضوع','Fy = fy × A',`${str(fy)} × ${area(A)} = ${frc(fy*A)}`);add('Yield strain','انفعال الخضوع','εy = fy / E',`${str(fy)} / ${str(Em)} = ${r3(fy/Em,5)}`);add('Elongation at yield','الاستطالة عند الخضوع','ΔLy = εy × L₀',`${r3(fy/Em,5)} × ${len(S.L)} = ${len(fy/Em*S.L)}`)}
  add('Maximum load','أقصى حمل','Fmax = fu × A',`${str(fu)} × ${area(A)} = ${frc(fu*A)}`);
  if(fy)add('Elongation at break (Barba)','انفعال الكسر (قانون Barba)','εf = εu + (ε₅ − εu) × 5d / L₀',`${r3(eu)} + (${r3(e5)} − ${r3(eu)}) × 5 × ${len(S.d)} / ${len(S.L)} = ${r3(ef,4)}`);
  add('Total elongation','الاستطالة الكلية','ΔL = εf × L₀',`${r3(ef,4)} × ${len(S.L)} = ${len(ef*S.L)}`);
  add('Elongation after fracture','الاستطالة بعد الكسر','A% = (εf − σf / E) × 100',`(${r3(ef,4)} − ${str(sf)} / ${str(Em)}) × 100 = ${pct(ef-sf/Em)}`);
  add('Area at fracture','مساحة مقطع الكسر','Af = A × (1 − Z)',`${area(A)} × (1 − ${r3(RA[S.m],2)}) = ${area(A*(1-RA[S.m]))}`);return C}
 const v=V[k],m=MX[v.m];
 if(k==='bend'||k==='cant'){const c=k==='cant',I=v.b*v.h**3/12,Z=v.b*v.h**2/6,Py=(c?1:4)*m.fy*Z/v.L,Pm=(c?v.W:v.P)*1000,P=Math.min(Pm,Py),E=m.E*1000,n=c?3:48;
  add('Second moment of area','عزم القصور الذاتي','I = b h³ / 12',`${len(v.b)} × (${len(v.h)})³ / 12 = ${I4(I)}`);add('Section modulus','معاير المقطع','Z = b h² / 6',`${len(v.b)} × (${len(v.h)})² / 6 = ${Z3(Z)}`);
  add('Load at yield / fracture','حمل الخضوع أو الكسر',c?'Wy = fy Z / L':'Py = 4 fy Z / L',`${c?'':'4 × '}${str(m.fy)} × ${Z3(Z)} / ${len(v.L)} = ${frc(Py)}`);add('Test load','حمل التجربة','P = min(Pmax, Py)',`min(${frc(Pm)}, ${frc(Py)}) = ${frc(P)}`);
  add('Maximum bending moment','أقصى عزم انحناء',c?'M = W L':'M = P L / 4',`${frc(P)} × ${len(v.L)}${c?'':' / 4'} = ${trq(P*v.L/(c?1:4))}`);add('Bending stress','إجهاد الانحناء','σ = M / Z',`${trq(P*v.L/(c?1:4))} / ${Z3(Z)} = ${str(P*v.L/(c?1:4)/Z)}`);
  add('Deflection','الترخيم',`δ = P L³ / (${n} E I)`,`${frc(P)} × (${len(v.L)})³ / (${n} × ${str(E)} × ${I4(I)}) = ${len(P*v.L**3/(n*E*I))}`);
  if(c)add('Slope at free end','الميل عند الطرف الحر','θ = W L² / (2 E I)',deg(P*v.L**2/(2*E*I)));else add('Reactions','ردود الأفعال','RA = RB = P / 2',frc(P/2))}
 else if(k==='buckle'){const K=ENDS[v.end][0],r=v.d/4,A=PI*v.d**2/4,E=m.E*1000,Le=K*v.L,lam=Le/r,lc=Math.sqrt(2*PI*PI*E/m.fy),eu=lam>=lc,sc=eu?PI*PI*E/lam**2:m.fy-(m.fy*lam/(2*PI))**2/E;
  add('Area','المساحة','A = π d² / 4',area(A));add('Radius of gyration','نصف قطر القصور','r = d / 4',`${len(v.d)} / 4 = ${len(r)}`);add('Effective length','الطول الفعال','Le = K L',`${K} × ${len(v.L)} = ${len(Le)}`);add('Slenderness','النحافة','λ = Le / r',`${len(Le)} / ${len(r)} = ${r3(lam,1)}`);add('Limiting slenderness','النحافة الحدية','λc = √(2π²E / fy)',r3(lc,1));
  add('Critical stress','الإجهاد الحرج',eu?'Euler: σcr = π² E / λ²':'Johnson: σcr = fy − (fy λ / 2π)² / E',eu?`π² × ${str(E)} / ${r3(lam,1)}² = ${str(sc)}`:`${str(m.fy)} − (${str(m.fy)} × ${r3(lam,1)} / 2π)² / ${str(E)} = ${str(sc)}`);add('Critical load','الحمل الحرج','Pcr = σcr × A',`${str(sc)} × ${area(A)} = ${frc(sc*A)}`)}
 else if(k==='torsion'){const c=v.d/2,J=PI*v.d**4/32,G=m.G*1000,Ty=m.ty*J/c,th=m.ty*v.L/(G*c);
  add('Polar moment of area','العزم القطبي','J = π d⁴ / 32',`π × (${len(v.d)})⁴ / 32 = ${I4(J)}`);add('Yield / fracture torque','عزم الخضوع أو الكسر','Ty = τy J / c',`${str(m.ty)} × ${I4(J)} / ${len(c)} = ${trq(Ty)}`);add('Angle of twist at this torque','زاوية الالتواء المقابلة','θy = τy L / (G c)',`${str(m.ty)} × ${len(v.L)} / (${str(G)} × ${len(c)}) = ${deg(th)}`);add('Shear strain','انفعال القص','γy = c θy / L',r3(c*th/v.L,5));
  if(!m.br){add('Fully plastic torque','العزم اللدن الكامل','Tp = 4 Ty / 3',trq(Ty*4/3));add('Final torque (θ = 6θy)','العزم النهائي','T = Tp [1 − (θy / θ)³ / 4]',`${trq(Ty*4/3)} × [1 − (1/6)³ / 4] = ${trq(Ty*4/3*(1-1/864))}`)}}
 else if(k==='cube'){const b=Math.exp(.25*(1-Math.sqrt(28/Math.max(1,v.t)))),sf=v.a<=100?1.05:1,fc=v.fc*b*sf,A=v.a*v.a,Ec=22000*Math.pow(fc/10,.3),kk=1.05*Ec*.0022/fc;
  add('Age factor (EC2 3.1.2)','معامل العمر','βcc = exp[s (1 − √(28/t))], s = 0.25',`exp[0.25 × (1 − √(28/${v.t}))] = ${r3(b)}`);add('Strength at test age','المقاومة عند عمر الاختبار','fc = fcm × βcc × size factor',`${str(v.fc)} × ${r3(b)} × ${sf} = ${str(fc)}`);add('Loaded area','المساحة المحملة','A = a²',`(${len(v.a)})² = ${area(A)}`);add('Failure load','حمل الكسر','Pmax = fc × A',`${str(fc)} × ${area(A)} = ${frc(fc*A)}`);add('Modulus of elasticity','معامل المرونة','Ecm = 22 (fc / 10)^0.3 GPa',str(Ec));add('Stress–strain curve (EC2)','منحنى الإجهاد والانفعال','σ/fc = (kη − η²) / (1 + (k − 2)η), η = ε/εc1',`k = 1.05 Ecm εc1 / fc = ${r3(kk)}, εc1 = 0.0022`)}
 else if(k==='charpy'){const[lo,hi,t0,c]=KV[v.m],K=lo+(hi-lo)/2*(1+Math.tanh((v.tc-t0)/c)),a0=2.4435,mgr=v.E/(1-Math.cos(a0)),Ka=Math.min(K,v.E),be=Math.acos(Math.max(-1,Math.min(1,Math.cos(a0)+Ka/mgr)));
  add('Pendulum constant','ثابت البندول','m g r = E₀ / (1 − cos α)',`${v.E} / (1 − cos 140°) = ${r3(mgr,2)} J`);add('Impact energy at temperature','طاقة الصدم عند الحرارة','KV = KVmin + (KVmax − KVmin)/2 × [1 + tanh((T − T₀)/C)]',`${lo} + (${hi} − ${lo})/2 × [1 + tanh((${v.tc} − (${t0}))/${c})] = ${r3(K,1)} J`);add('Rise angle','زاوية الصعود','cos β = cos α + KV / (m g r)',`β = ${deg(be)}`);add('Energy check','التحقق','KV = m g r (cos β − cos α)',`${r3(Ka,1)} J`);add('Impact toughness','متانة الصدم','aK = KV / A  (A = 80 mm²)',`${r3(Ka,1)} / 80 = ${r3(Ka/80,2)} J/mm²`)}
 else if(k==='brinell'){const hb=HB[v.m],h=Math.min(v.D/2,v.F/(PI*v.D*hb)),d=2*Math.sqrt(h*(v.D-h));
  add('Indentation depth','عمق الأثر','h = F / (π D HB)',`${v.F} / (π × ${r3(v.D,1)} × ${hb}) = ${r3(h,4)} mm`);add('Indent diameter','قطر الأثر','d = 2 √[h (D − h)]',`${r3(d,3)} mm`);add('Brinell hardness','صلادة برينل','HB = 2F / [π D (D − √(D² − d²))]',`2 × ${v.F} / [π × ${r3(v.D,1)} × (${r3(v.D,1)} − √(${r3(v.D,1)}² − ${r3(d,3)}²))] = ${r3(2*v.F/(PI*v.D*(v.D-Math.sqrt(v.D*v.D-d*d))),0)}`);add('Validity check','شرط الصلاحية','0.24 ≤ d / D ≤ 0.60',r3(d/v.D,2)+(d/v.D>=.24&&d/v.D<=.6?' ✓':' ✗'));
  if(v.m==='steel')add('Approximate tensile strength','مقاومة الشد التقريبية','fu ≈ 3.45 HB (MPa)',str(3.45*hb))}
 else{const W=v.W*1000,L=v.L,x=Math.min(L,Math.max(0,v.x||0));
  if(k==='react'){add('Moments about A','العزوم حول A','ΣMA = 0 → RB = W x / L',`${frc(W)} × ${len(x)} / ${len(L)} = ${frc(W*x/L)}`);add('Vertical equilibrium','الاتزان الرأسي','ΣFy = 0 → RA = W − RB',`${frc(W)} − ${frc(W*x/L)} = ${frc(W-W*x/L)}`);add('Maximum moment','أقصى عزم','Mmax = RA × x',trq((W-W*x/L)*x))}
  else if(k==='truss'){const t=Math.atan(2*v.H/L),F=W/(2*Math.sin(t));add('Member angle','زاوية العضو','θ = tan⁻¹(2H / L)',deg(t));add('Reactions','ردود الأفعال','RA = RB = W / 2',frc(W/2));add('Joint C','المفصل C','2 F sin θ = W → F = W / (2 sin θ)',`${frc(W)} / (2 × ${r3(Math.sin(t))}) = ${frc(F)} (C)`);add('Joint A','المفصل A','N = F cos θ',`${frc(F)} × ${r3(Math.cos(t))} = ${frc(F*Math.cos(t))} (T)`)}
  else if(k==='arch'){const VB=W*x/L,VA=W-VB,M0=W*Math.min(x,L-x)/2;add('Moments about A','العزوم حول A','VB = W x / L',frc(VB));add('Vertical equilibrium','الاتزان الرأسي','VA = W − VB',frc(VA));add('Simple-beam moment at crown','عزم العارضة البسيطة عند القمة','M₀ = W × min(x, L − x) / 2',trq(M0));add('Crown hinge (M = 0)','مفصل القمة','H = M₀ / f',`${trq(M0)} / ${len(v.f)} = ${frc(M0/v.f)}`)}
  else{const q=v.H/L,H=3*W*L/(8*v.H*(2*q+3));add('Stiffness ratio (equal I)','نسبة الجساءة','k = (Ib / Ic)(h / L) = h / L',r3(q));add('Vertical reactions','ردود الأفعال الرأسية','VA = VB = W / 2',frc(W/2));add('Horizontal reaction','رد الفعل الأفقي','H = 3 W L / [8 h (2k + 3)]',`3 × ${frc(W)} × ${len(L)} / [8 × ${len(v.H)} × (2 × ${r3(q)} + 3)] = ${frc(H)}`);add('Knee moment','عزم الركن','Mk = H h',trq(H*v.H));add('Mid-span moment','عزم المنتصف','Mm = W L / 4 − H h',trq(W*L/4-H*v.H))}}
 return C}
/* ---------- PDF report: pages are drawn on canvas in the app theme, then wrapped in a PDF ---------- */
const loadImg=src=>new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=src});
function makePDF(pages){const enc=t=>new TextEncoder().encode(t),parts=[enc('%PDF-1.4\n')],off=[];let len=parts[0].length;const push=d=>{parts.push(d);len+=d.length},obj=(n,head,stream)=>{off[n]=len;push(enc(`${n} 0 obj\n${head}\n`));if(stream){push(enc('stream\n'));push(stream);push(enc('\nendstream\n'))}push(enc('endobj\n'))};
 obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`);
 pages.forEach((c,i)=>{const n=3+i*3,jpg=Uint8Array.from(atob(c.toDataURL('image/jpeg',.92).split(',')[1]),q=>q.charCodeAt(0)),cmd=enc('q 595 0 0 842 0 0 cm /I Do Q');
  obj(n,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${n+2} 0 R>>>>/Contents ${n+1} 0 R>>`);obj(n+1,`<</Length ${cmd.length}>>`,cmd);obj(n+2,`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`,jpg)});
 const x=len,size=off.length;push(enc(`xref\n0 ${size}\n0000000000 65535 f \n${off.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${size}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`));return new Blob(parts,{type:'application/pdf'})}
async function report(){S.run=false;S.p=1;S.x&&S.x!=='tensile'?drawX():draw();
 const ar=window.I18N&&I18N.lang==='ar',cs=getComputedStyle(D.body),col=(n,d)=>cs.getPropertyValue('--'+n).trim()||d,AC=col('ac','#e8710a'),TS=col('ts','#6b4226'),BG=col('bg','#f6f3ee'),BD=col('bd','#e5ddd2'),FG=col('fg','#222'),MU=col('mut','#777');
 const logo=await loadImg('icon-192.png'),x=X[S.x||'tensile'],W=1240,H=1754,M0=80,CW=W-2*M0,pages=[];let c,g,y;
 const txt=(t,px,py,size,color=FG,bold,rtl=ar,max)=>{g.direction=rtl?'rtl':'ltr';g.textAlign=rtl?'right':'left';g.font=`${bold?700:400} ${size}px Inter,Tahoma,Arial,sans-serif`;g.fillStyle=color;g.fillText(t,px,py,max)};
 const line=(t,py,size,color,bold,pad=0)=>txt(t,ar?W-M0-pad:M0+pad,py,size,color,bold,ar,CW-2*pad);
 const box=(px,py,w,h,fill,stroke)=>{g.beginPath();g.rect(px,py,w,h);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.5;g.stroke()}};
 const page=()=>{c=D.createElement('canvas');c.width=W;c.height=H;g=c.getContext('2d');pages.push(c);box(0,0,W,H,'#fff');box(0,0,W,150,BG);box(0,150,W,6,AC);
  const lx=ar?W-M0-90:M0;if(logo)g.drawImage(logo,lx,30,90,90);else{box(lx,30,90,90,AC);txt('S',lx+28,98,64,'#fff',1,false)}
  txt('STRUXA',ar?W-M0-110:M0+110,82,46,TS,1,ar);if(ar){g.textAlign='right'}txt(T('Virtual Lab Report','تقرير المعمل الافتراضي'),ar?W-M0-110:M0+110,118,24,MU);
  txt(T(x[0],x[1]),ar?M0:W-M0,100,30,AC,1,!ar,480);y=210};
 const need=h=>{if(y+h>H-110)page()};
 const head=(t,h=0)=>{need(70+h);box(ar?W-M0-8:M0,y,8,36,AC);line(t,y+29,30,TS,1,22);box(M0,y+46,CW,2,BD);y+=72};
 const table=rows=>{for(const[a,b]of rows){need(46);box(M0,y,CW,46,'#fff',BD);box(ar?W-M0-CW/2:M0,y,CW/2,46,BG,BD);txt(a,ar?W-M0-18:M0+18,y+31,22,TS,1,ar,CW/2-30);txt(ar?'\u200E'+b+'\u200E':b,ar?W-M0-CW/2-18:M0+CW/2+18,y+31,22,FG,0,ar,CW/2-30);y+=46}y+=30};
 const pic=(cv,w)=>{const h=w*cv.height/cv.width;need(h+30);box((W-w)/2-8,y-8,w+16,h+16,'#fff',BD);g.drawImage(cv,(W-w)/2,y,w,h);y+=h+40};
 page();line(T('Name: ','الاسم: ')+(S.who||'....................'),y,24);line(T('Date: ','التاريخ: ')+new Date().toISOString().slice(0,10),y+36,24);y+=70;
 head(T('1. Objective','1. الهدف'),40);line(T(x[2],x[3]),y,24);y+=50;
 head(T('2. Inputs','2. المدخلات'),46);table([...view.querySelectorAll('.lab>div:first-child label')].map(l=>{const e=l.querySelector('select,input');return e&&e.id!=='lab-nm'&&e.id!=='lab-v'?[l.childNodes[0].textContent.trim(),e.tagName==='SELECT'?e.options[e.selectedIndex].text:e.value]:null}).filter(Boolean));
 head(T('3. Apparatus','3. الجهاز'),500);pic($('lab-3d'),860);
 head(T('4. Calculations and equations','4. الحسابات والمعادلات'),130);
 calc().forEach(([en,a,eq,sub],i)=>{g.font='400 23px Inter,Tahoma,Arial,sans-serif';const words=('= '+sub).split(' '),rows=[''];for(const w of words){const t=rows[rows.length-1]+w+' ';if(g.measureText(t).width>CW-60&&rows[rows.length-1])rows.push(w+' ');else rows[rows.length-1]=t}
  const h=100+rows.length*32;need(h+14);box(M0,y,CW,h,BG,BD);box(ar?W-M0-6:M0,y,6,h,AC);line(`${i+1}. ${T(en,a)}`,y+34,23,TS,1,24);txt(eq,M0+30,y+74,25,AC,1,false,CW-60);rows.forEach((t,j)=>txt(t,M0+30,y+108+j*32,23,FG,0,false,CW-60));y+=h+14});y+=20;
 head(T('5. Results','5. النتائج'),46);table([...$('lab-o').children].map(e=>[e.childNodes[0].textContent,e.querySelector('b').textContent]));
 head(T('6. Graph','6. المنحنى'),340);pic($('lab-ch'),CW-40);
 head(T('7. Discussion and conclusion','7. المناقشة والاستنتاج'),220);for(let i=0;i<5;i++){box(M0,y+30,CW,1.5,BD);y+=45}
 pages.forEach((p,i)=>{g=p.getContext('2d');box(M0,H-80,CW,2,BD);txt(T('Simplified virtual model, not a physical test.','نموذج افتراضي مبسط وليس اختباراً فعلياً.'),ar?W-M0:M0,H-45,18,MU);txt(`${i+1} / ${pages.length}`,ar?M0:W-M0,H-45,18,MU,0,!ar)});
 await saveBlob(makePDF(pages),`STRUXA_Lab_${S.x||'tensile'}.pdf`)}
function chart(e,s){const [g,w,h]=ctx($('lab-ch')),ef=EF(),top=M[S.m][4]*1.15,cs=getComputedStyle(D.body),C=k=>cs.getPropertyValue('--'+k).trim();
 const X=v=>40+(w-52)*v/ef,Y=v=>h-28-(h-44)*v/top;g.font='12px Inter,sans-serif';
 g.strokeStyle=C('bd');g.beginPath();g.moveTo(40,10);g.lineTo(40,h-28);g.lineTo(w-10,h-28);g.stroke();
 g.fillStyle=C('mut');g.fillText(T('Stress','الإجهاد')+' '+str(top),44,14);g.fillText(T('Strain','الانفعال')+' '+fmt(ef*100,1)+'%',w-110,h-10);
 const line=(to,col,wd)=>{g.strokeStyle=col;g.lineWidth=wd;g.beginPath();g.moveTo(X(0),Y(0));for(let i=1;i<=300;i++){const v=to*i/300;g.lineTo(X(v),Y(law(v).s))}g.stroke()};
 line(e,C('ac'),3);g.fillStyle=C('fg');g.beginPath();g.arc(X(e),Y(s),4,0,7);g.fill()}
function draw(){if(S.x&&S.x!=='tensile')return drawX();if(STX.cur!=='lab'||!$('lab-3d'))return;
 const e=strain(S.p),r=law(e),z=S.p>=1?4:Math.min(r.z,3),A=Math.PI*S.d*S.d/4,broke=S.p>=1;
 addRep();$('lab-p').value=S.p;$('lab-go').textContent=S.run?T('Pause','إيقاف مؤقت'):T('Start test','ابدأ التجربة');
 const o=(t,v)=>`<span>${t}<b>${v}</b></span>`,m=M[S.m];
 $('lab-o').innerHTML=o(T('Stage','المرحلة'),Z()[z])+o(T('Load','الحمل'),frc(broke?0:r.s*A))+o(T('Elongation','الاستطالة'),len(e*S.L))+o(T('Stress','الإجهاد'),str(broke?0:r.s))+o(T('Strain','الانفعال'),fmt(e*100,2)+'%')+
  (broke?o(T('Yield strength','إجهاد الخضوع'),m[3]?str(m[3]):'—')+o(T('Tensile strength','مقاومة الشد'),str(m[4]))+o(T('Maximum load','أقصى حمل'),frc(m[4]*A))+o(T("Young's modulus",'معامل المرونة'),S.us?fmt(m[2]*145.038,0)+' ksi':m[2]+' GPa')+
   o(T('L₀ / d','L₀ / d'),fmt(S.L/S.d,1))+o(T('Elongation after fracture','الاستطالة بعد الكسر'),fmt((e-law(e).s/(m[2]*1000))*100,1)+'%')+o(T('Reduction of area','النقص في مساحة المقطع'),fmt(RA[S.m]*100,0)+'%'):'');
 scene(e,z);chart(e,r.s)}

/* ---------- icons ---------- */
const svg=b=>`<svg viewBox="0 0 120 80" width="120" height="80" fill="none" stroke="var(--fg)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`,A='stroke="var(--ac)"';
const IC={lab:svg(`<path d="M40 8h24M45 8v22L26 66q-3 7 5 7h42q8 0 5-7L59 30V8"/><path d="M35 54h34M44 64h.1M57 60h.1" ${A}/><path d="M88 14v52M100 14v52M82 14h24M82 66h24M88 40h12" ${A}/>`),
tensile:svg(`<path d="M45 22h30v8l-10 6v8l10 6v8H45v-8l10-6v-8l-10-6z"/><path d="M60 20V5m-6 6l6-6 6 6M60 60v15m-6-6l6 6 6-6" ${A}/>`),
bend:svg(`<path d="M10 36q50 30 100 0M10 48q50 30 100 0"/><path d="M12 52l-7 12h14zM108 52l-7 12h14z"/><path d="M60 6v34m-8-9l8 9 8-9" ${A}/>`),
buckle:svg(`<path d="M42 16q34 24 0 50M54 16q34 24 0 50M28 70h50M28 12h50"/><path d="M96 8v26m-7-7l7 7 7-7" ${A}/>`),
torsion:svg(`<path d="M22 28h76M22 52h76M22 28v24M98 28v24M34 52q25-4 50-24"/><path d="M10 26q-10 14 0 28m-1-9l1 9-9 0M110 54q10-14 0-28m1 9l-1-9 9 0" ${A}/>`)};
/* ---------- experiments: [name, Arabic, description, Arabic] ---------- */
const X={tensile:['Tensile test','اختبار الشد','Stretch, neck and break a specimen.','استطالة العينة وتخصرها وانكسارها.'],
bend:['Beam bending test','اختبار انحناء العارضة','Load a simply supported beam and measure deflection.','حمّل عارضة بسيطة الإسناد وقِس الترخيم.'],
buckle:['Column buckling test','اختبار انبعاج الأعمدة','Compare end conditions and find the critical load.','قارن ظروف التثبيت وأوجد الحمل الحرج.'],
torsion:['Torsion test','اختبار اللي','Twist a shaft and follow torque against angle.','لُفّ عموداً وتابع العزم مع زاوية الالتواء.'],
cube:['Concrete cube test','اختبار ضغط المكعب الخرساني','Crush a cube and find the concrete strength.','اكسر مكعباً خرسانياً وأوجد مقاومة الخرسانة.'],
react:['Support reactions test','تجربة ردود أفعال الركائز','Move a load along a beam and read both supports.','حرّك الحمل على العارضة واقرأ رد فعل الركيزتين.'],
truss:['Truss forces test','تجربة قوى الجمالون','Measure tension and compression in the members.','قِس قوى الشد والضغط في الأعضاء.'],
arch:['Three-hinged arch test','تجربة القوس ثلاثي المفاصل','Load an arch and measure its horizontal thrust.','حمّل القوس وقِس الدفع الأفقي.']};
Object.assign(X,{cant:['Cantilever deflection','ترخيم الكابولي','Hang weights on a cantilever and read the deflection.','علّق أوزاناً على كابولي وقِس الترخيم.'],
charpy:['Charpy impact test','اختبار الصدمة (شاربي)','Break a notched specimen with a pendulum.','اكسر عينة محززة بالبندول.'],
brinell:['Brinell hardness test','اختبار صلادة برينل','Press a steel ball and measure the indent.','اضغط كرة فولاذية وقِس قطر الأثر.'],
portal:['Portal frame test','تجربة الإطار البوابي','Load a two-hinged frame and measure its reactions.','حمّل إطاراً ثنائي المفصل وقِس ردود أفعاله.']});
IC.cant=svg(`<path d="M20 8v64M20 32h82M20 42h82M8 16l12-10M8 34l12-10M8 52l12-10M8 70l12-10"/><path d="M100 46v24m-6-6l6 6 6-6M26 38q45 0 76 16" ${A}/>`);
IC.charpy=svg(`<path d="M60 10v4M28 74h64M36 74L60 12l24 62"/><path d="M60 12L96 34M90 26l18 12-9 14-18-12z" ${A}/>`);
IC.brinell=svg(`<path d="M20 56h80v18H20zM52 6h16v20H52z"/><path d="M48 39a12 12 0 1024 0 12 12 0 10-24 0M46 56q14 12 28 0" ${A}/>`);
IC.portal=svg(`<path d="M28 68V26h64v42M20 72h16l-8-6zM84 72h16l-8-6z"/><path d="M60 2v20m-6-6l6 6 6-6M8 68h12m-5-4l5 4-5 4M112 68h-12m5-4l-5 4 5 4" ${A}/>`);
IC.cube=svg(`<path d="M36 30h36v36H36zM36 30l12-10h36v36L72 66M72 30l12-10"/><path d="M54 4v18m-6-6l6 6 6-6M48 36l8 10-6 8 8 10" ${A}/>`);
IC.react=svg(`<path d="M12 36h96M20 38l-9 16h18zM100 38l-9 16h18z"/><path d="M44 8v24m-6-6l6 6 6-6M20 74V60m-5 5l5-5 5 5M100 74V60m-5 5l5-5 5 5" ${A}/>`);
IC.truss=svg(`<path d="M12 60h96L60 18zM60 18v42M36 39l24 21 24-21"/><path d="M60 2v12m-5-5l5 5 5-5" ${A}/>`);
IC.arch=svg(`<path d="M16 62Q60-4 104 62M8 68h16M96 68h16"/><path d="M57 29a3 3 0 106 0 3 3 0 10-6 0M38 4v26m-6-6l6 6 6-6" ${A}/>`);
/* E, G in GPa; fy, tau in MPa; br = brittle */
const MX={steel:{n:['Mild steel','فولاذ طري'],E:200,G:80,fy:275,ty:159},alu:{n:['Aluminium 6061-T6','ألمنيوم'],E:69,G:26,fy:276,ty:159},brass:{n:['Brass','نحاس أصفر'],E:105,G:37,fy:200,ty:115},
timber:{n:['Timber (softwood)','خشب لين'],E:11,G:.7,fy:40,ty:6,br:1},ci:{n:['Cast iron','حديد زهر'],E:100,G:41,fy:600,ty:240,br:1}};
const V={bend:{m:'steel',L:1000,b:40,h:20,P:5},buckle:{m:'steel',L:800,d:12,end:'pp'},torsion:{m:'steel',L:300,d:20},cube:{m:'steel',fc:38,a:150,t:28},react:{m:'steel',L:1000,W:.2,x:300},truss:{m:'steel',L:800,H:300,W:1},arch:{m:'steel',L:1000,f:200,W:.2,x:250}};
Object.assign(V,{cant:{m:'steel',L:400,b:25,h:4,W:.04},charpy:{m:'steel',tc:20,E:300},brinell:{m:'steel',F:3000,D:10},portal:{m:'steel',L:800,H:500,W:.5}});
const KV={steel:[5,150,-10,25],alu:[18,18,0,1],brass:[40,40,0,1],ci:[3,4,0,40]},HB={steel:125,alu:95,brass:100,ci:200};
const FLD={cant:[['L','Length','الطول','mm'],['b','Width','العرض','mm'],['h','Depth','العمق','mm'],['W','Load at free end','الحمل عند الطرف الحر','kN']],
charpy:[['tc','Specimen temperature (°C)','درجة حرارة العينة (°م)',''],['E','Hammer capacity (J)','سعة المطرقة (جول)','']],
brinell:[['F','Test force (kgf)','قوة الاختبار (كجم قوة)',''],['D','Ball diameter','قطر الكرة','mm']],
portal:[['L','Span','البحر','mm'],['H','Height','الارتفاع','mm'],['W','Load at mid-span','الحمل في المنتصف','kN']],cube:[['fc','Mean cube strength at 28 days','متوسط مقاومة المكعب عند 28 يوماً','MPa'],['a','Cube side','ضلع المكعب','mm'],['t','Age (days)','العمر (يوم)','']],
react:[['L','Span','البحر','mm'],['W','Load','الحمل','kN'],['x','Load position from A','بعد الحمل عن A','mm']],
truss:[['L','Span','البحر','mm'],['H','Height','الارتفاع','mm'],['W','Load at apex','الحمل عند القمة','kN']],
arch:[['L','Span','البحر','mm'],['f','Rise','ارتفاع القوس','mm'],['W','Load','الحمل','kN'],['x','Load position from A','بعد الحمل عن A','mm']]};
const ENDS={pp:[1,'Pinned – pinned','مفصلي – مفصلي',t=>Math.sin(Math.PI*t)],ff:[.5,'Fixed – fixed','مثبت – مثبت',t=>(1-Math.cos(2*Math.PI*t))/2],fp:[.7,'Fixed – pinned','مثبت – مفصلي',t=>6.75*t*t*(1-t)],fr:[2,'Fixed – free','مثبت – حر',t=>1-Math.cos(Math.PI*t/2)]};
const trq=v=>S.us?fmt(v/112985,2)+' kip·in':fmt(v/1000,1)+' N·m';
function model(){const k=S.x,v=V[k],m=MX[v.m],p=S.p,F=[],o=[];let pts,cur,xl,yl,xf,yf;
 if(k==='bend'){const I=v.b*v.h**3/12,Z=v.b*v.h**2/6,Py=4*m.fy*Z/v.L,Pm=v.P*1000,P=Math.min(p*Pm,Py),df=q=>q*v.L**3/(48*m.E*1000*I),d=df(P),hit=p*Pm>=Py,br=hit&&m.br;
  rigs.bend(F,v,{P,d,br});
  o.push([T('State','الحالة'),br?T('Fracture','انكسار'):hit?T('Yield reached','بلغ الخضوع'):T('Elastic','مرن')],[T('Load P','الحمل'),frc(P)],[T('Mid-span deflection','الترخيم في المنتصف'),len(d)],[T('Max bending stress','أقصى إجهاد انحناء'),str(P*v.L/4/Z)],[T('Failure / yield load','حمل الخضوع أو الكسر'),frc(Py)]);
  const end=Math.min(Pm,Py);pts=[[0,0],[df(end),end]];cur=[d,P];xf=len;yf=frc;xl=T('Deflection','الترخيم');yl=T('Load','الحمل')}
 else if(k==='buckle'){const e=ENDS[v.end],r=v.d/4,A2=Math.PI*v.d**2/4,E=m.E*1000,lam=e[0]*v.L/r,lc=Math.sqrt(2*Math.PI**2*E/m.fy),sc=q=>q>=lc?Math.PI**2*E/q**2:m.fy-(m.fy*q/(2*Math.PI))**2/E,Pf=sc(lam)*A2,P=Math.min(1,p/.8)*Pf,amp=28*Math.max(0,(p-.75)/.25)**2;
  const at=t=>[amp*e[3](t),-70+(140-amp*.35)*t,0];rigs.buckle(F,v,{at,P,amp,cr:Pf});
  o.push([T('State','الحالة'),p<.8?T('Straight','مستقيم'):T('Buckled','انبعج')],[T('Load','الحمل'),frc(P)],[T('Critical load','الحمل الحرج'),frc(Pf)],[T('Effective length','الطول الفعال'),len(e[0]*v.L)],[T('Slenderness','النحافة'),fmt(lam,0)],[T('Governing formula','المعادلة الحاكمة'),lam>=lc?'Euler':'Johnson']);
  pts=[];for(let q=10;q<=Math.max(250,lam*1.1);q+=4)pts.push([q,sc(q)]);cur=[lam,sc(lam)];xf=q=>fmt(q,0);yf=str;xl=T('Slenderness','النحافة');yl=T('Critical stress','الإجهاد الحرج')}
 else if(k==='torsion'){const c=v.d/2,J=Math.PI*v.d**4/32,Ty=m.ty*J/c,th=m.ty*v.L/(m.G*1000*c),end=th*(m.br?1:6),a=end*p,tq=x=>x<=th?Ty*x/th:Ty*4/3*(1-(th/x)**3/4),br=m.br&&p>=1,vis=p*(m.br?1.2:4);
  rigs.torsion(F,v,{a,br,tq:br?0:tq(a),ang:vis});
  o.push([T('State','الحالة'),br?T('Fracture','انكسار'):a>th?T('Partly plastic','لدن جزئياً'):T('Elastic','مرن')],[T('Torque','عزم اللي'),trq(br?0:tq(a))],[T('Angle of twist','زاوية الالتواء'),fmt(a*180/Math.PI,2)+'°'],[T('Yield / fracture torque','عزم الخضوع أو الكسر'),trq(Ty)]);
  pts=[];for(let i=0;i<=100;i++){const x=end*i/100;pts.push([x,tq(x)])}cur=[a,tq(a)];xf=x=>fmt(x*180/Math.PI,1)+'°';yf=trq;xl=T('Twist','الالتواء');yl=T('Torque','العزم')}
 else if(k==='cube'){const fc=v.fc*Math.exp(.25*(1-Math.sqrt(28/Math.max(1,v.t))))*(v.a<=100?1.05:1),Pf=fc*v.a*v.a,br=p>=.85,e1=.0022,kk=1.05*22000*Math.pow(fc/10,.3)*e1/fc,sg=x=>{const n=x/e1;return fc*(kk*n-n*n)/(1+(kk-2)*n)},ep=e1*Math.min(1.35,p/.85),st=sg(ep);
  rigs.cube(F,{br,p,P:st*v.a*v.a,side:v.a<=100?34:46});o.push([T('State','الحالة'),br?T('Crushed','تهشم'):T('Loading','تحميل')],[T('Load','الحمل'),frc(st*v.a*v.a)],[T('Stress','الإجهاد'),str(st)],[T('Failure load','حمل الكسر'),br?frc(Pf):'—'],[T('Cube strength','مقاومة المكعب'),br?str(fc):'—']);
  pts=[];for(let i=0;i<=60;i++){const x=e1*1.35*i/60;pts.push([x,sg(x)])}cur=[ep,st];xf=x=>fmt(x*100,2)+'%';yf=str;xl=T('Strain','الانفعال');yl=T('Stress','الإجهاد')}
 else if(k==='react'){const x=Math.min(v.L,Math.max(0,v.x)),W=v.W*1000*p,RB=W*x/v.L,RA=W-RB;rigs.react(F,{u:x/v.L,p,W,RA,RB});
  o.push([T('Applied load','الحمل المطبق'),frc(W)],['RA',frc(RA)],['RB',frc(RB)],['ΣFy',frc(RA+RB-W)],[T('Max moment','أقصى عزم'),trq(RA*x)]);
  pts=[[0,0],[v.L,v.W*1000]];cur=[x,v.W*1000*x/v.L];xf=len;yf=frc;xl=T('Load position','موضع الحمل');yl=T('RB at full load','RB عند الحمل الكامل')}
 else if(k==='truss'){const th=Math.atan(2*v.H/v.L),W=v.W*1000*p,C=W/(2*Math.sin(th)),N=W/(2*Math.tan(th));rigs.truss(F,{rise:Math.min(120,160*v.H/v.L),p,W,C,N});
  o.push([T('Load','الحمل'),frc(W)],[T('AC, BC (compression)','AC و BC (ضغط)'),frc(C)],[T('AB (tension)','AB (شد)'),frc(N)],['RA = RB',frc(W/2)],['θ',fmt(th*180/Math.PI,1)+'°']);
  pts=[];for(let i=10;i<=80;i+=2)pts.push([i/100,v.W*1000/(2*Math.sin(Math.atan(2*i/100)))]);const q=Math.min(.8,Math.max(.1,v.H/v.L));cur=[q,v.W*1000/(2*Math.sin(Math.atan(2*q)))];xf=x=>fmt(x,2);yf=frc;xl=T('Height / span','الارتفاع / البحر');yl=T('Force in AC','القوة في AC')}
 else if(k==='arch'){const x=Math.min(v.L,Math.max(0,v.x)),W=v.W*1000*p,VB=W*x/v.L,H=q=>Math.min(q,v.L-q)/(2*v.f);rigs.arch(F,{rise:Math.min(115,150*v.f/v.L),u:x/v.L,p,W,H:W*H(x)});
  o.push([T('Load','الحمل'),frc(W)],['VA',frc(W-VB)],['VB',frc(VB)],[T('Horizontal thrust H','الدفع الأفقي H'),frc(W*H(x))]);
  pts=[0,.25,.5,.75,1].map(q=>[q*v.L,v.W*1000*H(q*v.L)]);cur=[x,v.W*1000*H(x)];xf=len;yf=frc;xl=T('Load position','موضع الحمل');yl=T('H at full load','H عند الحمل الكامل')}
 else if(k==='cant'){const I=v.b*v.h**3/12,Z=v.b*v.h**2/6,Wy=m.fy*Z/v.L,Wm=v.W*1000,W=Math.min(p*Wm,Wy),df=q=>q*v.L**3/(3*m.E*1000*I),d=df(W),hit=p*Wm>=Wy,br=hit&&m.br;
  rigs.cant(F,v,{p,br,vis:Math.min(55,d/v.L*220)});o.push([T('State','الحالة'),br?T('Fracture','انكسار'):hit?T('Yield reached','بلغ الخضوع'):T('Elastic','مرن')],[T('Load','الحمل'),frc(W)],[T('Tip deflection','ترخيم الطرف'),len(d)],[T('Max stress','أقصى إجهاد'),str(W*v.L/Z)],[T('Fixed-end moment','عزم التثبيت'),trq(W*v.L)]);
  const end=Math.min(Wm,Wy);pts=[[0,0],[df(end),end]];cur=[d,W];xf=len;yf=frc;xl=T('Deflection','الترخيم');yl=T('Load','الحمل')}
 else if(k==='charpy'){const[lo,hi,t0,c]=KV[v.m],en=t=>lo+(hi-lo)/2*(1+Math.tanh((t-t0)/c)),K=en(v.tc),a0=2.4435,mgr=v.E/(1-Math.cos(a0)),broke=K<v.E,beta=Math.acos(Math.max(-1,Math.min(1,Math.cos(a0)+Math.min(K,v.E)/mgr))),hit=p>=.5;
  const ang=hit?-beta*Math.sin(Math.PI*(p-.5)):a0*Math.cos(Math.PI*p);rigs.charpy(F,v,{ang,hit,broke,K});
  o.push([T('State','الحالة'),!hit?T('Swinging','تأرجح'):broke?T('Broken','انكسرت'):T('Not broken','لم تنكسر')],[T('Initial energy','الطاقة الابتدائية'),fmt(v.E,0)+' J'],[T('Absorbed energy','الطاقة الممتصة'),hit?fmt(Math.min(K,v.E),1)+' J':'—'],[T('Rise angle','زاوية الصعود'),hit?fmt(beta*180/Math.PI,1)+'°':'—'],[T('Temperature','درجة الحرارة'),v.tc+' °C']);
  pts=[];for(let t=-80;t<=80;t+=4)pts.push([t,en(t)]);const t=Math.max(-80,Math.min(80,v.tc));cur=[t,en(t)];xf=x=>fmt(x,0)+' °C';yf=y=>fmt(y,0)+' J';xl=T('Temperature, up to','الحرارة حتى');yl=T('Energy','الطاقة')}
 else if(k==='brinell'){const hb=HB[v.m],dia=f=>{const h=Math.min(v.D/2,f/(Math.PI*v.D*hb));return 2*Math.sqrt(h*(v.D-h))},force=v.F*Math.min(1,p/.4),done=p>=.75,d=dia(v.F),ok=d>=.24*v.D&&d<=.6*v.D;
  rigs.brinell(F,v,{down:p<.7?Math.min(1,p/.3):Math.max(0,1-(p-.7)/.3),mark:p>.3?d/v.D:0,force:p<.7?force:0,d,done});
  o.push([T('State','الحالة'),p<.4?T('Loading','تحميل'):p<.7?T('Holding load','تثبيت الحمل'):done?T('Measured','تم القياس'):T('Unloading','رفع الحمل')],[T('Force','القوة'),fmt(p<.7?force:0,0)+' kgf'],[T('Indent diameter','قطر الأثر'),done?len(d):'—'],['HB',done?fmt(hb,0):'—'],['d / D',done?fmt(d/v.D,2)+(ok?' ✓':T(' outside 0.24–0.6',' خارج 0.24–0.6')):'—']);
  pts=[];for(let i=0;i<=30;i++){const f=v.F*i/30;pts.push([f,dia(f)])}cur=[force,dia(force)];xf=x=>fmt(x,0)+' kgf';yf=len;xl=T('Force','القوة');yl=T('Indent diameter','قطر الأثر')}
 else{const W=v.W*1000*p,k1=v.H/v.L,thr=h=>3*v.W*1000*v.L/(8*h*(2*h/v.L+3)),H=thr(v.H)*p;rigs.portal(F,{p,W,H,tall:Math.max(70,Math.min(125,160*k1))});
  o.push([T('Load','الحمل'),frc(W)],['VA = VB',frc(W/2)],[T('Horizontal reaction H','رد الفعل الأفقي H'),frc(H)],[T('Knee moment','عزم الركن'),trq(H*v.H)],[T('Mid-span moment','عزم المنتصف'),trq(W*v.L/4-H*v.H)]);
  pts=[];for(let i=3;i<=15;i++)pts.push([i/10*v.L,thr(i/10*v.L)]);const h=Math.max(.3*v.L,Math.min(1.5*v.L,v.H));cur=[h,thr(h)];xf=len;yf=frc;xl=T('Frame height','ارتفاع الإطار');yl=T('H at full load','H عند الحمل الكامل')}
 return{F,o,pts,cur,xl,yl,xf,yf}}
function drawX(){if(STX.cur!=='lab'||!$('lab-3d'))return;const r=model();addRep();$('lab-p').value=S.p;$('lab-go').textContent=S.run?T('Pause','إيقاف مؤقت'):T('Start test','ابدأ التجربة');
 $('lab-o').innerHTML=r.o.map(([t,v])=>`<span>${t}<b>${v}</b></span>`).join('');
 let [g,w,h]=ctx($('lab-3d'));paint(g,w,h,r.F,Math.min(h/286,w/275));[g,w,h]=ctx($('lab-ch'));
 const cs=getComputedStyle(D.body),C=k=>cs.getPropertyValue('--'+k).trim(),mx=Math.max(...r.pts.map(q=>q[0])),my=Math.max(...r.pts.map(q=>q[1]))*1.15,mn=Math.min(0,...r.pts.map(q=>q[0])),Xp=x=>40+(w-52)*(x-mn)/(mx-mn),Yp=y=>h-28-(h-44)*y/my;
 g.strokeStyle=C('bd');g.beginPath();g.moveTo(40,10);g.lineTo(40,h-28);g.lineTo(w-10,h-28);g.stroke();g.strokeStyle=C('ac');g.lineWidth=3;g.beginPath();r.pts.forEach((q,i)=>i?g.lineTo(Xp(q[0]),Yp(q[1])):g.moveTo(Xp(q[0]),Yp(q[1])));g.stroke();
 g.fillStyle=C('fg');g.beginPath();g.arc(Xp(r.cur[0]),Yp(r.cur[1]),5,0,7);g.fill();g.font='12px Inter,sans-serif';g.fillStyle=C('mut');g.fillText(r.yl+' '+r.yf(my/1.15),44,14);g.fillText(r.xl+' '+r.xf(mx),Math.max(44,w-170),h-10)}
function buildX(){const k=S.x,v=V[k];
 const num=(key,t,unit)=>{const f=S.us?({kN:4.44822,mm:25.4,MPa:6.89476}[unit]||1):1,us={kN:'kip',mm:'in',MPa:'ksi'}[unit]||unit;return`<label>${t} ${unit?' ('+(S.us?us:unit)+')':''}<input data-k="${key}" data-f="${f}" type="number" step="any" value="${+(v[key]/f).toFixed(3)}"></label>`};
 const sel=(key,t,opts)=>`<label>${t}<select data-k="${key}">${opts.map(([id,n])=>`<option value="${id}" ${id===v[key]?'selected':''}>${n}</option>`).join('')}</select></label>`;
 const mats={bend:['steel','alu','timber'],buckle:['steel','alu','brass','timber'],torsion:['steel','alu','brass','ci'],cant:['steel','alu','brass','timber'],charpy:['steel','alu','brass','ci'],brinell:['steel','alu','brass','ci']}[k];
 const fields=FLD[k]&&FLD[k].map(([key,en,ar,u])=>num(key,T(en,ar),u)).join('');
 view.innerHTML=`<div class="stx-bar"><button class="stx-btn" id="lab-back">${T('← All tests','كل التجارب →')}</button><h2>${T(X[k][0],X[k][1])}</h2><button class="stx-btn i18n-lang" type="button"></button></div><div class="lab"><div>
 ${mats?sel('m',T('Material','المادة'),mats.map(i=>[i,T(...MX[i].n)])):''}<label>${T('Units','الوحدات')}<select id="lab-u"><option value="0">SI</option><option value="1" ${S.us?'selected':''}>US</option></select></label>
 ${fields||(num('L',T('Length','الطول'),'mm')+(k==='bend'?num('b',T('Width','العرض'),'mm')+num('h',T('Depth','العمق'),'mm')+num('P',T('Maximum load','أقصى حمل'),'kN'):num('d',T('Diameter','القطر'),'mm'))+(k==='buckle'?sel('end',T('End conditions','ظروف التثبيت'),Object.entries(ENDS).map(([i,e])=>[i,T(e[1],e[2])])):''))}
 <label>${T('Test speed','سرعة التجربة')}<input id="lab-v" type="range" min=".3" max="3" step=".1" value="${S.speed}"></label><button class="stx-btn pri" id="lab-go"></button> <button class="stx-btn" id="lab-re">${T('Reset','إعادة')}</button></div>
 <div><canvas id="lab-3d"></canvas><input id="lab-p" type="range" min="0" max="1" step=".001" aria-label="${T('Test progress','تقدم التجربة')}"><div class="lab-out" id="lab-o"></div><canvas id="lab-ch"></canvas><small>${T('Simplified teaching model; deformations are exaggerated. Not for design.','نموذج تعليمي مبسط، والتشوهات مبالغ فيها للتوضيح. لا يُستخدم للتصميم.')}</small></div></div>`;
 wire();view.querySelectorAll('[data-k]').forEach(el=>el.onchange=()=>{const key=el.dataset.k;if(el.tagName==='SELECT')v[key]=el.value;else{const n=+el.value*+el.dataset.f;if(n>0||(n===0&&key==='x')||key==='tc')v[key]=n}S.p=0;S.run=false;drawX()});
 $('lab-u').onchange=e=>{S.us=e.target.value==='1';buildX()};if(window.I18N)I18N.paint();drawX()}
function wire(){$('lab-back').onclick=()=>STX.go('lab');view.querySelector('.i18n-lang').onclick=()=>I18N.toggle();
 $('lab-v').oninput=e=>S.speed=+e.target.value;$('lab-p').oninput=e=>{S.p=+e.target.value;S.run=false;drawX()};$('lab-re').onclick=()=>{S.p=0;S.run=false;drawX()};
 $('lab-go').onclick=()=>{if(S.p>=1)S.p=0;S.run=!S.run;if(S.run){last=0;requestAnimationFrame(tick)}drawX()};
 let x=null;const c=$('lab-3d');c.onpointerdown=e=>{x=e.clientX;c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=()=>x=null;c.onpointermove=e=>{if(x===null)return;S.yaw+=(e.clientX-x)*.01;x=e.clientX;drawX()}}
const GRP=[['Mechanics of materials','مقاومة المواد',['tensile','cube','torsion','charpy','brinell']],['Structural analysis','التحليل الإنشائي',['bend','cant','buckle','react','truss','arch','portal']]];
const tile=id=>`<button class="stx-choice" data-x="${id}"><div class="ic">${IC[id]}</div><h2>${T(X[id][0],X[id][1])}</h2><p>${T(X[id][2],X[id][3])}</p></button>`;
function hub(){view.innerHTML=`<div class="stx-bar"><button class="stx-btn" id="lab-back">${T('← Home','الرئيسية →')}</button><h2>${T('Virtual Lab Tests','تجارب المعمل الافتراضي')}</h2><button class="stx-btn i18n-lang" type="button"></button></div>`+GRP.map(([en,ar,ids])=>`<h3 class="lab-sec">${T(en,ar)}</h3><div class="lab-hub">${ids.map(tile).join('')}</div>`).join('');
 $('lab-back').onclick=()=>STX.go('home');view.querySelector('.i18n-lang').onclick=()=>I18N.toggle();view.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>STX.go('lab',b.dataset.x));if(window.I18N)I18N.paint()}
function build(){card.innerHTML=`<div class="ic">${IC.lab}</div><h2>${T('Virtual Lab Tests','المعمل الافتراضي')}</h2><p>${T('Run twelve structural and materials tests in 3D.','أجرِ اثنتي عشرة تجربة في الإنشاءات ومقاومة المواد بشكل ثلاثي الأبعاد.')}</p><div class="go">${T('Enter the lab →','ادخل المعمل ←')}</div>`;
 if(STX.cur!=='lab')return;!S.x?hub():S.x==='tensile'?buildTensile():buildX()}
const go=STX.go;STX.go=function(v,a,p){go(v,a,p);S.run=false;if(v==='lab'){S.x=X[a]?a:null;S.p=0;build()}};
addEventListener('resize',draw);
if(window.I18N)I18N.listeners.push(()=>build());
build();
})();
