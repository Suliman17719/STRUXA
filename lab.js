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
.lab canvas{width:100%;display:block;touch-action:pan-y}#lab-3d{height:420px;cursor:grab}#lab-ch{height:240px}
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
/* 3D: solids of revolution, painter's algorithm */
function solid(F,cx,y0,y1,rad,col,n){const N=18;for(let i=0;i<n;i++){const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n;
 for(let j=0;j<N;j++){const q=j/N*6.2832,q2=(j+1)/N*6.2832,P=(y,t)=>[cx+rad(y)*Math.cos(t),y,rad(y)*Math.sin(t)];
 F.push({v:[P(a,q),P(a,q2),P(b,q2),P(b,q)],col,l:Math.cos((q+q2)/2+S.yaw-.7)})}}
 for(const y of[y0,y1])F.push({v:Array.from({length:N},(_,j)=>[cx+rad(y)*Math.cos(j/N*6.2832),y,rad(y)*Math.sin(j/N*6.2832)]),col,l:y===y1?.6:-.4})}
function scene(e,z){const [g,w,h]=ctx($('lab-3d')),F=[],eu=M[S.m][5],ef=EF(),broke=S.p>=1;
 const half=50*(1+e*1.6)/2+25,neck=z>=3&&M[S.m][3]?Math.min(1,(e-eu)/(ef-eu)):0,rr=Math.max(3,Math.min(10,S.d*.6));
 const nk=Math.max(0,1-Math.sqrt((1-RA[S.m])*(1+eu))),R=y=>rr/Math.sqrt(1+Math.min(e,eu))*(1-nk*neck*Math.exp(-Math.pow(y/8,2)));
 const gap=broke?4:0;
 if(broke){solid(F,0,-half-gap,-gap,y=>R(y+gap),'ac',14);solid(F,0,gap,half+gap,y=>R(y-gap),'ac',14)}else solid(F,0,-half,half,R,'ac',28);
 for(const s of[-1,1]){const a=s*(half+gap);solid(F,0,Math.min(a,a+s*14),Math.max(a,a+s*14),()=>15,'br',1);
  solid(F,s*38,-90,90,()=>4,'mut',8)}
 for(const y of[half+gap+14,-half-gap-24])for(let i=0;i<8;i++)solid(F,-35+i*10,y,y+10,()=>7,'mut',1);
 paint(g,w,h,F,h/230)}
function paint(g,w,h,F,k){ const cs=getComputedStyle(D.body),C=k=>cs.getPropertyValue('--'+k).trim(),co=Math.cos(S.yaw),si=Math.sin(S.yaw);
 F.forEach(f=>{let dp=0;f.p=f.v.map(([x,y,zz])=>{const X=x*co-zz*si,Zr=x*si+zz*co,s=k*400/(400+Zr);dp+=Zr;return[w/2+X*s,h/2-(y+Zr*.22)*s]});f.z=dp/f.v.length});
 F.sort((a,b)=>b.z-a.z);
 for(const f of F){g.beginPath();f.p.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=C(f.col);g.fill();
  g.fillStyle=f.l>0?`rgba(255,255,255,${f.l*.3})`:`rgba(0,0,0,${-f.l*.35})`;g.fill()}}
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
/* prism / cylinder swept along t∈[0,1] */
function tube(F,at,a,b,N,n,col,tw=()=>0,ax='y'){for(let i=0;i<n;i++)for(let j=0;j<N;j++){const P=(t,q)=>{const c=at(t),g=q+tw(t),u=a*Math.cos(g),v=b*Math.sin(g);return ax==='x'?[c[0],c[1]+v,c[2]+u]:[c[0]+u,c[1],c[2]+v]},q=(j+.5)/N*6.2832,q2=(j+1.5)/N*6.2832,t=i/n,t2=(i+1)/n;
 F.push({v:[P(t,q),P(t,q2),P(t2,q2),P(t2,q)],col:typeof col==='function'?col(j):col,l:Math.cos((q+q2)/2+S.yaw-.7)})}}
function model(){const k=S.x,v=V[k],m=MX[v.m],p=S.p,F=[],o=[];let pts,cur,xl,yl,xf,yf;
 if(k==='bend'){const I=v.b*v.h**3/12,Z=v.b*v.h**2/6,Py=4*m.fy*Z/v.L,Pm=v.P*1000,P=Math.min(p*Pm,Py),df=q=>q*v.L**3/(48*m.E*1000*I),d=df(P),hit=p*Pm>=Py,br=hit&&m.br;
  const vis=Math.min(30,d/v.L*600),y=t=>{const x=Math.min(t,1-t);return 10-vis*(3*x-4*x**3)};
  if(br){for(const s of[0,1])tube(F,t=>{const u=s/2+t/2;return[-90+180*u,y(u)-(1-Math.abs(u-.5)*2)*12,0]},11,7,4,8,'ac',undefined,'x')}else tube(F,t=>[-90+180*t,y(t),0],11,7,4,24,'ac',undefined,'x');
  for(const x of[-84,84])tube(F,t=>[x,-30+33*t,0],9*1,9,4,1,'br');
  tube(F,t=>[0,y(.5)+7+34*t,0],5,5,12,1,'mut');
  o.push([T('State','الحالة'),br?T('Fracture','انكسار'):hit?T('Yield reached','بلغ الخضوع'):T('Elastic','مرن')],[T('Load P','الحمل'),frc(P)],[T('Mid-span deflection','الترخيم في المنتصف'),len(d)],[T('Max bending stress','أقصى إجهاد انحناء'),str(P*v.L/4/Z)],[T('Failure / yield load','حمل الخضوع أو الكسر'),frc(Py)]);
  const end=Math.min(Pm,Py);pts=[[0,0],[df(end),end]];cur=[d,P];xf=len;yf=frc;xl=T('Deflection','الترخيم');yl=T('Load','الحمل')}
 else if(k==='buckle'){const e=ENDS[v.end],r=v.d/4,A2=Math.PI*v.d**2/4,E=m.E*1000,lam=e[0]*v.L/r,lc=Math.sqrt(2*Math.PI**2*E/m.fy),sc=q=>q>=lc?Math.PI**2*E/q**2:m.fy-(m.fy*q/(2*Math.PI))**2/E,Pf=sc(lam)*A2,P=Math.min(1,p/.8)*Pf,amp=28*Math.max(0,(p-.75)/.25)**2;
  const at=t=>[amp*e[3](t),-70+(140-amp*.35)*t,0];tube(F,at,4,4,12,30,'ac');
  tube(F,t=>[0,-82+12*t,0],24,24,4,1,v.end==='pp'?'mut':'br');if(v.end!=='fr')tube(F,t=>[0,70-amp*.35+12*t,0],24,24,4,1,v.end==='ff'?'br':'mut');else tube(F,t=>{const c=at(1);return[c[0],c[1]+10*t,0]},10,10,12,1,'mut');
  o.push([T('State','الحالة'),p<.8?T('Straight','مستقيم'):T('Buckled','انبعج')],[T('Load','الحمل'),frc(P)],[T('Critical load','الحمل الحرج'),frc(Pf)],[T('Effective length','الطول الفعال'),len(e[0]*v.L)],[T('Slenderness','النحافة'),fmt(lam,0)],[T('Governing formula','المعادلة الحاكمة'),lam>=lc?'Euler':'Johnson']);
  pts=[];for(let q=10;q<=Math.max(250,lam*1.1);q+=4)pts.push([q,sc(q)]);cur=[lam,sc(lam)];xf=q=>fmt(q,0);yf=str;xl=T('Slenderness','النحافة');yl=T('Critical stress','الإجهاد الحرج')}
 else{const c=v.d/2,J=Math.PI*v.d**4/32,Ty=m.ty*J/c,th=m.ty*v.L/(m.G*1000*c),end=th*(m.br?1:6),a=end*p,tq=x=>x<=th?Ty*x/th:Ty*4/3*(1-(th/x)**3/4),br=m.br&&p>=1,vis=p*(m.br?1.2:4);
  const st=j=>j%5?'ac':'br';if(br){tube(F,t=>[0,-70+66*t,0],14,14,20,12,st,t=>vis*t/2);tube(F,t=>[0,4+66*t,0],14,14,20,12,st,t=>vis*(.5+t/2))}else tube(F,t=>[0,-70+140*t,0],14,14,20,28,st,t=>vis*t);
  tube(F,t=>[0,-85+15*t,0],24,24,4,1,'mut');tube(F,t=>[0,70+15*t,0],24,24,4,1,'br',()=>vis);
  o.push([T('State','الحالة'),br?T('Fracture','انكسار'):a>th?T('Partly plastic','لدن جزئياً'):T('Elastic','مرن')],[T('Torque','عزم اللي'),trq(br?0:tq(a))],[T('Angle of twist','زاوية الالتواء'),fmt(a*180/Math.PI,2)+'°'],[T('Yield / fracture torque','عزم الخضوع أو الكسر'),trq(Ty)]);
  pts=[];for(let i=0;i<=100;i++){const x=end*i/100;pts.push([x,tq(x)])}cur=[a,tq(a)];xf=x=>fmt(x*180/Math.PI,1)+'°';yf=trq;xl=T('Twist','الالتواء');yl=T('Torque','العزم')}
 return{F,o,pts,cur,xl,yl,xf,yf}}
function drawX(){if(STX.cur!=='lab'||!$('lab-3d'))return;const r=model();$('lab-p').value=S.p;$('lab-go').textContent=S.run?T('Pause','إيقاف مؤقت'):T('Start test','ابدأ التجربة');
 $('lab-o').innerHTML=r.o.map(([t,v])=>`<span>${t}<b>${v}</b></span>`).join('');
 let [g,w,h]=ctx($('lab-3d'));paint(g,w,h,r.F,Math.min(h/210,w/230));[g,w,h]=ctx($('lab-ch'));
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
