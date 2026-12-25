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
body[data-view=lab] #stx-lab{display:block}.stx-choices #stx-c3{grid-column:1/-1}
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

function build(){
 card.innerHTML=`<h2>${T('Virtual Lab Test','المعمل الافتراضي')}</h2><p>${T('Run a tensile test on a specimen and watch it stretch, neck and break in 3D.','أجرِ اختبار الشد على عينة وشاهدها تستطيل وتتخصر وتنكسر بشكل ثلاثي الأبعاد.')}</p>`;
 const inp=(id,t,v)=>`<label>${t} (${S.us?'in':'mm'})<input id="${id}" type="number" step="any" value="${+(S.us?v/25.4:v).toFixed(3)}"></label>`;
 view.innerHTML=`<div class="stx-bar"><button class="stx-btn" id="lab-back">${T('← Home','الرئيسية →')}</button><h2>${T('Tensile test','اختبار الشد')}</h2><button class="stx-btn i18n-lang" type="button"></button></div>
 <div class="lab"><div>
 <label>${T('Material','المادة')}<select id="lab-m">${Object.keys(M).map(k=>`<option value="${k}" ${k==S.m?'selected':''}>${T(M[k][0],M[k][1])}</option>`).join('')}</select></label>
 <label>${T('Units','الوحدات')}<select id="lab-u"><option value="0">SI</option><option value="1" ${S.us?'selected':''}>US</option></select></label>
 ${inp('lab-d',T('Diameter','القطر'),S.d)}${inp('lab-L',T('Gauge length','طول القياس'),S.L)}
 <label>${T('Test speed','سرعة التجربة')}<input id="lab-v" type="range" min=".3" max="3" step=".1" value="${S.speed}"></label>
 <button class="stx-btn pri" id="lab-go"></button> <button class="stx-btn" id="lab-re">${T('Reset','إعادة')}</button></div>
 <div><canvas id="lab-3d"></canvas><input id="lab-p" type="range" min="0" max="1" step=".001" aria-label="${T('Test progress','تقدم التجربة')}"><div class="lab-out" id="lab-o"></div><canvas id="lab-ch"></canvas>
 <small>${T('Simplified teaching model with typical material values; not for design.','نموذج تعليمي مبسط بقيم نموذجية للمواد، ولا يُستخدم للتصميم.')}</small></div></div>`;
 $('lab-back').onclick=()=>STX.go('home');view.querySelector('.i18n-lang').onclick=()=>I18N.toggle();
 $('lab-m').onchange=e=>{S.m=e.target.value;S.p=0;S.run=false;draw()};
 $('lab-u').onchange=e=>{S.us=e.target.value==='1';build()};
 for(const k of ['d','L'])$('lab-'+k).onchange=e=>{const v=+e.target.value*(S.us?25.4:1);if(v>0)S[k]=v;S.p=0;S.run=false;build()};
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
 const cs=getComputedStyle(D.body),C=k=>cs.getPropertyValue('--'+k).trim(),co=Math.cos(S.yaw),si=Math.sin(S.yaw),k=h/230;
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
function draw(){if(STX.cur!=='lab'||!$('lab-3d'))return;
 const e=strain(S.p),r=law(e),z=S.p>=1?4:Math.min(r.z,3),A=Math.PI*S.d*S.d/4,broke=S.p>=1;
 $('lab-p').value=S.p;$('lab-go').textContent=S.run?T('Pause','إيقاف مؤقت'):T('Start test','ابدأ التجربة');
 const o=(t,v)=>`<span>${t}<b>${v}</b></span>`,m=M[S.m];
 $('lab-o').innerHTML=o(T('Stage','المرحلة'),Z()[z])+o(T('Load','الحمل'),frc(broke?0:r.s*A))+o(T('Elongation','الاستطالة'),len(e*S.L))+o(T('Stress','الإجهاد'),str(broke?0:r.s))+o(T('Strain','الانفعال'),fmt(e*100,2)+'%')+
  (broke?o(T('Yield strength','إجهاد الخضوع'),m[3]?str(m[3]):'—')+o(T('Tensile strength','مقاومة الشد'),str(m[4]))+o(T('Maximum load','أقصى حمل'),frc(m[4]*A))+o(T("Young's modulus",'معامل المرونة'),S.us?fmt(m[2]*145.038,0)+' ksi':m[2]+' GPa')+
   o(T('L₀ / d','L₀ / d'),fmt(S.L/S.d,1))+o(T('Elongation after fracture','الاستطالة بعد الكسر'),fmt((e-law(e).s/(m[2]*1000))*100,1)+'%')+o(T('Reduction of area','النقص في مساحة المقطع'),fmt(RA[S.m]*100,0)+'%'):'');
 scene(e,z);chart(e,r.s)}
const go=STX.go;STX.go=function(v,a,p){go(v,a,p);if(v!=='lab')S.run=false;else build()};
addEventListener('resize',draw);
if(window.I18N)I18N.listeners.push(()=>build());
build();
})();
