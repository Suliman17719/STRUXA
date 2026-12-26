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
const frc=N=>S.us?fmt(N/4448.22,2)+' kip':fmt(N/1000,2)+' kN';
const str=s=>S.us?fmt(s/6.89476,1)+' ksi':fmt(s,0)+' MPa';

const css=D.createElement('style');css.textContent=`
body[data-view=lab] #stx-lab{display:block}body[data-view=lab] #unitbar{display:none!important}.stx-choices{grid-template-columns:repeat(3,minmax(0,1fr));width:min(1200px,100%)}.lab-hub{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;max-width:900px;margin:18px auto;padding:0 14px}@media(max-width:900px){.stx-choices,.lab-hub{grid-template-columns:minmax(0,1fr)}}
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
function chart(e,s){const [g,w,h]=ctx($('lab-ch')),ef=EF(),top=M[S.m][4]*1.15,cs=getComputedStyle(D.body),C=k=>cs.getPropertyValue('--'+k).trim();
 const X=v=>40+(w-52)*v/ef,Y=v=>h-28-(h-44)*v/top;g.font='12px Inter,sans-serif';
 g.strokeStyle=C('bd');g.beginPath();g.moveTo(40,10);g.lineTo(40,h-28);g.lineTo(w-10,h-28);g.stroke();
 g.fillStyle=C('mut');g.fillText(T('Stress','الإجهاد')+' '+str(top),44,14);g.fillText(T('Strain','الانفعال')+' '+fmt(ef*100,1)+'%',w-110,h-10);
 const line=(to,col,wd)=>{g.strokeStyle=col;g.lineWidth=wd;g.beginPath();g.moveTo(X(0),Y(0));for(let i=1;i<=300;i++){const v=to*i/300;g.lineTo(X(v),Y(law(v).s))}g.stroke()};
 line(e,C('ac'),3);g.fillStyle=C('fg');g.beginPath();g.arc(X(e),Y(s),4,0,7);g.fill()}
function draw(){if(S.x&&S.x!=='tensile')return drawX();if(STX.cur!=='lab'||!$('lab-3d'))return;
 const e=strain(S.p),r=law(e),z=S.p>=1?4:Math.min(r.z,3),A=Math.PI*S.d*S.d/4,broke=S.p>=1;
 $('lab-p').value=S.p;$('lab-go').textContent=S.run?T('Pause','إيقاف مؤقت'):T('Start test','ابدأ التجربة');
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
torsion:['Torsion test','اختبار اللي','Twist a shaft and follow torque against angle.','لُفّ عموداً وتابع العزم مع زاوية الالتواء.']};
/* E, G in GPa; fy, tau in MPa; br = brittle */
const MX={steel:{n:['Mild steel','فولاذ طري'],E:200,G:80,fy:275,ty:159},alu:{n:['Aluminium 6061-T6','ألمنيوم'],E:69,G:26,fy:276,ty:159},brass:{n:['Brass','نحاس أصفر'],E:105,G:37,fy:200,ty:115},
timber:{n:['Timber (softwood)','خشب لين'],E:11,G:.7,fy:40,ty:6,br:1},ci:{n:['Cast iron','حديد زهر'],E:100,G:41,fy:600,ty:240,br:1}};
const V={bend:{m:'steel',L:1000,b:40,h:20,P:5},buckle:{m:'steel',L:800,d:12,end:'pp'},torsion:{m:'steel',L:300,d:20}};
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
 else{const c=v.d/2,J=Math.PI*v.d**4/32,Ty=m.ty*J/c,th=m.ty*v.L/(m.G*1000*c),end=th*(m.br?1:6),a=end*p,tq=x=>x<=th?Ty*x/th:Ty*4/3*(1-(th/x)**3/4),br=m.br&&p>=1,vis=p*(m.br?1.2:4);
  rigs.torsion(F,v,{a,br,tq:br?0:tq(a),ang:vis});
  o.push([T('State','الحالة'),br?T('Fracture','انكسار'):a>th?T('Partly plastic','لدن جزئياً'):T('Elastic','مرن')],[T('Torque','عزم اللي'),trq(br?0:tq(a))],[T('Angle of twist','زاوية الالتواء'),fmt(a*180/Math.PI,2)+'°'],[T('Yield / fracture torque','عزم الخضوع أو الكسر'),trq(Ty)]);
  pts=[];for(let i=0;i<=100;i++){const x=end*i/100;pts.push([x,tq(x)])}cur=[a,tq(a)];xf=x=>fmt(x*180/Math.PI,1)+'°';yf=trq;xl=T('Twist','الالتواء');yl=T('Torque','العزم')}
 return{F,o,pts,cur,xl,yl,xf,yf}}
function drawX(){if(STX.cur!=='lab'||!$('lab-3d'))return;const r=model();$('lab-p').value=S.p;$('lab-go').textContent=S.run?T('Pause','إيقاف مؤقت'):T('Start test','ابدأ التجربة');
 $('lab-o').innerHTML=r.o.map(([t,v])=>`<span>${t}<b>${v}</b></span>`).join('');
 let [g,w,h]=ctx($('lab-3d'));paint(g,w,h,r.F,Math.min(h/286,w/275));[g,w,h]=ctx($('lab-ch'));
 const cs=getComputedStyle(D.body),C=k=>cs.getPropertyValue('--'+k).trim(),mx=Math.max(...r.pts.map(q=>q[0])),my=Math.max(...r.pts.map(q=>q[1]))*1.15,Xp=x=>40+(w-52)*x/mx,Yp=y=>h-28-(h-44)*y/my;
 g.strokeStyle=C('bd');g.beginPath();g.moveTo(40,10);g.lineTo(40,h-28);g.lineTo(w-10,h-28);g.stroke();g.strokeStyle=C('ac');g.lineWidth=3;g.beginPath();r.pts.forEach((q,i)=>i?g.lineTo(Xp(q[0]),Yp(q[1])):g.moveTo(Xp(q[0]),Yp(q[1])));g.stroke();
 g.fillStyle=C('fg');g.beginPath();g.arc(Xp(r.cur[0]),Yp(r.cur[1]),5,0,7);g.fill();g.font='12px Inter,sans-serif';g.fillStyle=C('mut');g.fillText(r.yl+' '+r.yf(my/1.15),44,14);g.fillText(r.xl+' '+r.xf(mx),Math.max(44,w-170),h-10)}
function buildX(){const k=S.x,v=V[k];
 const num=(key,t,unit)=>{const f=S.us?(unit==='kN'?4.44822:25.4):1;return`<label>${t} (${S.us?(unit==='kN'?'kip':'in'):unit})<input data-k="${key}" data-f="${f}" type="number" step="any" value="${+(v[key]/f).toFixed(3)}"></label>`};
 const sel=(key,t,opts)=>`<label>${t}<select data-k="${key}">${opts.map(([id,n])=>`<option value="${id}" ${id===v[key]?'selected':''}>${n}</option>`).join('')}</select></label>`;
 const mats={bend:['steel','alu','timber'],buckle:['steel','alu','brass','timber'],torsion:['steel','alu','brass','ci']}[k];
 view.innerHTML=`<div class="stx-bar"><button class="stx-btn" id="lab-back">${T('← All tests','كل التجارب →')}</button><h2>${T(X[k][0],X[k][1])}</h2><button class="stx-btn i18n-lang" type="button"></button></div><div class="lab"><div>
 ${sel('m',T('Material','المادة'),mats.map(i=>[i,T(...MX[i].n)]))}<label>${T('Units','الوحدات')}<select id="lab-u"><option value="0">SI</option><option value="1" ${S.us?'selected':''}>US</option></select></label>
 ${num('L',T('Length','الطول'),'mm')}${k==='bend'?num('b',T('Width','العرض'),'mm')+num('h',T('Depth','العمق'),'mm')+num('P',T('Maximum load','أقصى حمل'),'kN'):num('d',T('Diameter','القطر'),'mm')}${k==='buckle'?sel('end',T('End conditions','ظروف التثبيت'),Object.entries(ENDS).map(([i,e])=>[i,T(e[1],e[2])])):''}
 <label>${T('Test speed','سرعة التجربة')}<input id="lab-v" type="range" min=".3" max="3" step=".1" value="${S.speed}"></label><button class="stx-btn pri" id="lab-go"></button> <button class="stx-btn" id="lab-re">${T('Reset','إعادة')}</button></div>
 <div><canvas id="lab-3d"></canvas><input id="lab-p" type="range" min="0" max="1" step=".001" aria-label="${T('Test progress','تقدم التجربة')}"><div class="lab-out" id="lab-o"></div><canvas id="lab-ch"></canvas><small>${T('Simplified teaching model; deformations are exaggerated. Not for design.','نموذج تعليمي مبسط، والتشوهات مبالغ فيها للتوضيح. لا يُستخدم للتصميم.')}</small></div></div>`;
 wire();view.querySelectorAll('[data-k]').forEach(el=>el.onchange=()=>{const key=el.dataset.k;if(el.tagName==='SELECT')v[key]=el.value;else{const n=+el.value*+el.dataset.f;if(n>0)v[key]=n}S.p=0;S.run=false;drawX()});
 $('lab-u').onchange=e=>{S.us=e.target.value==='1';buildX()};if(window.I18N)I18N.paint();drawX()}
function wire(){$('lab-back').onclick=()=>STX.go('lab');view.querySelector('.i18n-lang').onclick=()=>I18N.toggle();
 $('lab-v').oninput=e=>S.speed=+e.target.value;$('lab-p').oninput=e=>{S.p=+e.target.value;S.run=false;drawX()};$('lab-re').onclick=()=>{S.p=0;S.run=false;drawX()};
 $('lab-go').onclick=()=>{if(S.p>=1)S.p=0;S.run=!S.run;if(S.run){last=0;requestAnimationFrame(tick)}drawX()};
 let x=null;const c=$('lab-3d');c.onpointerdown=e=>{x=e.clientX;c.setPointerCapture(e.pointerId)};c.onpointerup=c.onpointercancel=()=>x=null;c.onpointermove=e=>{if(x===null)return;S.yaw+=(e.clientX-x)*.01;x=e.clientX;drawX()}}
function hub(){view.innerHTML=`<div class="stx-bar"><button class="stx-btn" id="lab-back">${T('← Home','الرئيسية →')}</button><h2>${T('Virtual Lab Tests','تجارب المعمل الافتراضي')}</h2><button class="stx-btn i18n-lang" type="button"></button></div><div class="lab-hub">${Object.entries(X).map(([id,x])=>`<button class="stx-choice" data-x="${id}"><div class="ic">${IC[id]}</div><h2>${T(x[0],x[1])}</h2><p>${T(x[2],x[3])}</p></button>`).join('')}</div>`;
 $('lab-back').onclick=()=>STX.go('home');view.querySelector('.i18n-lang').onclick=()=>I18N.toggle();view.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>STX.go('lab',b.dataset.x));if(window.I18N)I18N.paint()}
function build(){card.innerHTML=`<div class="ic">${IC.lab}</div><h2>${T('Virtual Lab Tests','المعمل الافتراضي')}</h2><p>${T('Run tensile, bending, buckling and torsion tests in 3D.','أجرِ تجارب الشد والانحناء والانبعاج واللي بشكل ثلاثي الأبعاد.')}</p><div class="go">${T('Enter the lab →','ادخل المعمل ←')}</div>`;
 if(STX.cur!=='lab')return;!S.x?hub():S.x==='tensile'?buildTensile():buildX()}
const go=STX.go;STX.go=function(v,a,p){go(v,a,p);S.run=false;if(v==='lab'){S.x=X[a]?a:null;S.p=0;build()}};
addEventListener('resize',draw);
if(window.I18N)I18N.listeners.push(()=>build());
build();
})();
