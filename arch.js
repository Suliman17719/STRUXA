/* STRUXA — Arch analysis by Castigliano's second theorem (least work).
   Types: three-hinged, two-hinged, fixed (hingeless); optional tie rod; optional supporting columns.
   Redundants X_i are the unknown reactions (or the tie force) that remain after statics; they follow from
   dU/dX_i = 0,  U = ∫M²/(2EI) ds [+ ∫N²/(2EA) ds] + T²·Lt/(2·Et·At).  */
(function(){
'use strict';
const fm=(v,d=3)=>{v=Number(v);if(!isFinite(v))return'—';if(Math.abs(v)<.5*Math.pow(10,-d))v=0;return v.toFixed(d)};
const q6=v=>Math.abs(v)<1e-12?'0':String(Number(Number(v).toPrecision(6)));
const ES=v=>Math.abs(v)<1e-300?'0':Number(v).toExponential(4);
const SHAPES={parabola:'Parabolic',circle:'Circular arc',ellipse:'Semi-elliptical'};
const TYPES={three:'Three-hinged arch',two:'Two-hinged arch',fixed:'Fixed (hingeless) arch'};
const VN=['Hl','Vl','Ml','Vr','Mr','Hr','T'];   /* pivot priority: the last variables become the redundants */
const VDESC={Hl:'horizontal reaction at A',Vl:'vertical reaction at A',Ml:'moment reaction at A',Hr:'horizontal reaction at B',Vr:'vertical reaction at B',Mr:'moment reaction at B',T:'tie force'};

/* ------------------------------------------------------------------ defaults */
function initArch(it){if(it.ac)return;
 it.ac={type:'two',shape:'parabola',L:20,f:5,EI:150000,EA:6000000,ivar:'const',axial:false,rollerR:false,
  tie:false,tieEA:300000,cols:false,hc:5,cEI:150000,cEA:6000000,base:'fixed',xq:10,n:240,
  loads:[{type:'udlh',w:25,a:0,b:10},{type:'P',P:60,x:15}]}}

/* ------------------------------------------------------------------ geometry: chain of nodes  base(A) → left column → arch → right column → base(B) */
function archPoint(ac,t){const L=ac.L,f=ac.f;
 if(ac.shape=='parabola')return{x:L*t,y:4*f*t*(1-t),dx:L,dy:4*f*(1-2*t)};
 if(ac.shape=='circle'){const R=(L*L/4+f*f)/(2*f),al=Math.atan2(L/2,R-f),th=al*(2*t-1);return{x:L/2+R*Math.sin(th),y:R*Math.cos(th)-(R-f),dx:R*Math.cos(th)*2*al,dy:-R*Math.sin(th)*2*al}}
 return{x:L/2-L/2*Math.cos(Math.PI*t),y:f*Math.sin(Math.PI*t),dx:L/2*Math.PI*Math.sin(Math.PI*t),dy:f*Math.PI*Math.cos(Math.PI*t)}}
function archY(ac,x){/* height of the axis above the springing line at abscissa x (for the table) */
 const L=ac.L,f=ac.f;if(ac.shape=='parabola')return 4*f*x*(L-x)/(L*L);
 if(ac.shape=='circle'){const R=(L*L/4+f*f)/(2*f);return Math.sqrt(Math.max(0,R*R-(x-L/2)*(x-L/2)))-(R-f)}
 return f*Math.sqrt(Math.max(0,1-Math.pow((x-L/2)/(L/2),2)))}
function archSlope(ac,x){const h=1e-5*ac.L,a=Math.max(0,x-h),b=Math.min(ac.L,x+h);return(archY(ac,b)-archY(ac,a))/(b-a)}

function build(ac){
 const na=Math.max(40,Math.round(ac.n/2)*2),hc=ac.cols?ac.hc:0,nc=ac.cols?16:0,N=[],E=[];
 const sec=ac.ivar=='sec';
 const push=(x,y,tL,tR,mem)=>{N.push({x,y,tL,tR,mem,u:N.length})};
 const ncol=v=>v;
 /* left column: from base (0,0) up to A (0,hc) */
 if(nc){for(let i=0;i<nc;i++)push(0,hc*i/nc,[0,1],[0,1],0)}
 const iA=N.length;
 /* arch nodes */
 for(let i=0;i<=na;i++){const t=i/na,p=archPoint(ac,t),sp=Math.hypot(p.dx,p.dy),tg=[p.dx/sp,p.dy/sp];
  const tl=i==0&&nc?[0,1]:tg,tr=i==na&&nc?[0,-1]:tg;push(p.x,hc+p.y,tl,tr,1)}
 const iB=N.length-1;
 /* right column: from B down to base (L,0) */
 if(nc){for(let i=1;i<=nc;i++)push(ac.L,hc-hc*i/nc,[0,-1],[0,-1],2)}
 if(!nc){N[0].tL=N[0].tR;N[N.length-1].tR=N[N.length-1].tL}
 N.forEach((n,i)=>{n.i=i});
 /* elements */
 for(let k=0;k<N.length-1;k++){const a=N[k],b=N[k+1];let mem,ds,cosf;
  if(a.mem==1&&b.mem==1){mem=1;const t=(k-iA+.5)/na,p=archPoint(ac,t);ds=Math.hypot(p.dx,p.dy)/na;cosf=Math.abs(p.dx)/Math.hypot(p.dx,p.dy)}
  else{mem=a.mem==1?2:a.mem==0&&b.mem==0?0:b.mem==2?2:0;ds=Math.hypot(b.x-a.x,b.y-a.y);cosf=0}
  let EI,EA;if(mem==1){EI=ac.EI/(sec?Math.max(cosf,.2):1);EA=ac.EA}else{EI=ac.cEI;EA=ac.cEA}
  E.push({k,mem,ds,EI,EA,xm:(a.x+b.x)/2})}
 return{N,E,iA,iB,iC:iA+na/2,na,hc,nc}}

/* ------------------------------------------------------------------ loads → lumped forces  {u (position index), Fx, Fy, px, py} */
function loadsOf(ac,G){const out=[],N=G.N,iA=G.iA,iB=G.iB,A=[];
 const near=x=>{let best=iA,bd=1e99;for(let k=iA;k<=iB;k++){const d=Math.abs(N[k].x-x);if(d<bd){bd=d;best=k}}return best};
 for(const l of ac.loads){
  if(l.type=='udlh'||l.type=='udls'){const a=Math.min(l.a,l.b),b=Math.max(l.a,l.b),w=+l.w||0;if(!w)continue;
   for(let k=iA;k<iB;k++){const x0=N[k].x,x1=N[k+1].x,lo=Math.max(x0,a),hi=Math.min(x1,b);if(hi<=lo)continue;const frac=(hi-lo)/(x1-x0),xm=(lo+hi)/2,ym=N[k].y+(N[k+1].y-N[k].y)*(xm-x0)/(x1-x0);
    const F=l.type=='udlh'?w*(hi-lo):w*G.E[k].ds*frac;out.push({u:k+.5,Fx:0,Fy:-F,px:xm,py:ym})}}
  else if(l.type=='P'){const k=near(l.x);if(+l.P)out.push({u:k,Fx:0,Fy:-l.P,px:N[k].x,py:N[k].y})}
  else if(l.type=='H'){const k=near(l.x);if(+l.Q)out.push({u:k,Fx:+l.Q,Fy:0,px:N[k].x,py:N[k].y})}
  else if(l.type=='Mc'){const k=near(l.x);if(+l.M)out.push({u:k,Fx:0,Fy:0,px:N[k].x,py:N[k].y,Mc:+l.M})}}
 return out}

/* ------------------------------------------------------------------ unknowns and equations */
function setup(ac,G){
 const base=ac.cols?ac.base:(ac.type=='fixed'?'fixed':'pinned');
 const vars=['Hl','Vl'];if(base=='fixed')vars.push('Ml');
 vars.push('Vr');if(base=='fixed')vars.push('Mr');
 if(!(ac.rollerR&&!ac.cols&&ac.type!='fixed'))vars.push('Hr');
 if(ac.tie)vars.push('T');
 vars.sort((a,b)=>VN.indexOf(a)-VN.indexOf(b));
 const hinges=[];if(ac.type=='three')hinges.push({node:G.iC,name:'crown C'});
 if(ac.cols&&ac.type!='fixed'){hinges.push({node:G.iA,name:'springing A'},{node:G.iB,name:'springing B'})}
 return{vars,hinges,base}}

/* internal forces at node k for a variable assignment u (object) and a set of lumped loads; side 'L' or 'R' (limit) */
function inner(G,u,loads,k,side,tie){
 const n=G.N[k],q=[n.x,n.y],tg=side=='L'?n.tL:n.tR;
 let Fx=u.Hl||0,Fy=u.Vl||0,Mq=u.Ml||0;
 /* reaction force at the left base (0,0) */
 Mq+=(0-q[0])*Fy0(u)-(0-q[1])*(u.Hl||0);
 for(const l of loads){if(side=='L'?l.u<k:l.u<=k){Fx+=l.Fx;Fy+=l.Fy;Mq+=(l.px-q[0])*l.Fy-(l.py-q[1])*l.Fx+(l.Mc||0)}}
 if(tie&&u.T){const T=u.T,A=G.N[G.iA],B=G.N[G.iB];
  if(side=='L'?G.iA<k:G.iA<=k){Fx+=T;Mq+=(A.x-q[0])*0-(A.y-q[1])*T}
  if(side=='L'?G.iB<k:G.iB<=k){Fx-=T;Mq+=(B.x-q[0])*0-(B.y-q[1])*(-T)}}
 const nm=[-tg[1],tg[0]];
 return{M:-Mq,N:-(Fx*tg[0]+Fy*tg[1]),V:Fx*nm[0]+Fy*nm[1],Fx,Fy}}
function Fy0(u){return u.Vl||0}

/* Gauss–Jordan on the statics equations with column priority; returns pivot structure */
function eliminate(A,b,vars){
 const m=A.length,nv=vars.length,R=A.map((r,i)=>r.concat([b[i]])),pivRow={},order=vars.map((v,i)=>i).sort((a,c)=>VN.indexOf(vars[a])-VN.indexOf(vars[c]));let dep=0;
 for(let r=0;r<m;r++){const mx=Math.max(...R[r].slice(0,nv).map(Math.abs),1e-30);let c=-1;
  for(const j of order){if(pivRow[j]===undefined&&Math.abs(R[r][j])>1e-9*mx){c=j;break}}
  if(c<0){dep++;continue}
  const pv=R[r][c];for(let j=0;j<=nv;j++)R[r][j]/=pv;
  for(let i=0;i<m;i++){if(i!=r&&R[i][c]!=0){const fct=R[i][c];for(let j=0;j<=nv;j++)R[i][j]-=fct*R[r][j]}}
  pivRow[c]=r}
 const free=[];for(let j=0;j<nv;j++)if(pivRow[j]===undefined)free.push(j);
 return{R,pivRow,free,dep}}

function stateValues(sys,rhs,freeVals){/* solve pivot variables for the right-hand side rhs and given free variable values */
 const{A,vars}=sys,E=eliminate(A,rhs,vars),u={};
 vars.forEach((v,j)=>{if(E.pivRow[j]===undefined)u[v]=freeVals[v]||0});
 vars.forEach((v,j)=>{const r=E.pivRow[j];if(r!==undefined){let s=E.R[r][vars.length];for(const f of E.free)s-=E.R[r][f]*(freeVals[vars[f]]||0);u[v]=s}});
 return{u,E}}


/* Deformed shape of the whole axis: kinematic integration of the curvature M/EI and the axial strain N/EA (small displacements).
   Unknown rigid rotations (free base rotation, hinges) are fixed by the support conditions at the right end (least squares). */
function deform(sol){const ac=sol.ac,G=sol.G,N=G.N,F=sol.F,nn=N.length,ne=G.E.length;
 const el=G.E.map(e=>{const a=N[e.k],b=N[e.k+1],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1e-12;return{t:[dx/L,dy/L],n:[-dy/L,dx/L],ds:e.ds,EI:e.EI,EA:e.EA}});
 const ph=[0];el.forEach((e,k)=>ph.push(ph[k]+e.ds*(F.M[k]/e.EI+F.M[k+1]/e.EI)/2));
 const integ=(j,base)=>{const d=[[0,0]];el.forEach((e,k)=>{const phe=base?(ph[k]+ph[k+1])/2:0,off=j!=null&&k>=j?1:0,eps=base&&ac.axial?(F.NR[k]+F.NL[k+1])/2/e.EA:0,a=phe+off,p=d[k];d.push([p[0]+e.ds*(eps*e.t[0]+a*e.n[0]),p[1]+e.ds*(eps*e.t[1]+a*e.n[1])])});return d};
 const d0=integ(null,true),fixedBase=ac.cols?ac.base=='fixed':ac.type=='fixed',U=[];
 if(!fixedBase)U.push(0);sol.S.hinges.forEach(h=>{if(h.node>0&&!U.includes(h.node))U.push(h.node)});
 const xFree=ac.rollerR&&!ac.cols&&ac.type!='fixed',dirs=xFree?[1]:[0,1],end=nn-1;
 let th=[];
 if(U.length){const dj=U.map(j=>integ(j,false)),A=dirs.map(c=>dj.map(d=>d[end][c])),b=dirs.map(c=>-d0[end][c]),n=U.length,M=Array.from({length:n},()=>Array(n).fill(0)),r=Array(n).fill(0);
  for(let i=0;i<n;i++){for(let j=0;j<n;j++)for(let k=0;k<dirs.length;k++)M[i][j]+=A[k][i]*A[k][j];for(let k=0;k<dirs.length;k++)r[i]+=A[k][i]*b[k]}
  const tr=M.reduce((s,row,i)=>s+row[i],0)||1;for(let i=0;i<n;i++)M[i][i]+=1e-12*tr;
  /* Gaussian elimination */
  for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(M[k][i])>Math.abs(M[p][i]))p=k;[M[i],M[p]]=[M[p],M[i]];[r[i],r[p]]=[r[p],r[i]];for(let k=i+1;k<n;k++){const f=M[k][i]/M[i][i];for(let c=i;c<n;c++)M[k][c]-=f*M[i][c];r[k]-=f*r[i]}}
  th=Array(n).fill(0);for(let i=n-1;i>=0;i--){let s=r[i];for(let c=i+1;c<n;c++)s-=M[i][c]*th[c];th[i]=s/M[i][i]}
  const dd=U.map(j=>integ(j,false));return d0.map((p,k)=>[p[0]+th.reduce((s,t,u)=>s+t*dd[u][k][0],0),p[1]+th.reduce((s,t,u)=>s+t*dd[u][k][1],0)])}
 return d0}

/* ------------------------------------------------------------------ the full solution */
function solve(src){
 const ac=JSON.parse(JSON.stringify(src));
 if(!(ac.L>0&&ac.f>0))throw Error('Span L and rise f must be positive.');
 if(ac.shape!='parabola'&&ac.f>ac.L/2+1e-9)throw Error('For circular and elliptical arches the rise f cannot exceed L/2.');
 if(ac.tie&&ac.type=='fixed')throw Error('A tie rod needs hinged springings: use a two-hinged or three-hinged arch.');
 if(!(ac.EI>0))throw Error('EI of the arch must be positive.');if(ac.axial&&!(ac.EA>0))throw Error('EA of the arch must be positive.');
 if(ac.tie&&!(ac.tieEA>0))throw Error('EA of the tie must be positive.');
 if(ac.cols){if(!(ac.hc>0))throw Error('Column height must be positive.');if(!(ac.cEI>0))throw Error('EI of the columns must be positive.')}
 const G=build(ac),Ld=loadsOf(ac,G),S=setup(ac,G),vars=S.vars,nv=vars.length,N=G.N,nn=N.length,xr=ac.L;
 if(!ac.loads.length||!Ld.length)throw Error('Add at least one load.');
 const col=v=>vars.indexOf(v);
 /* equation rows: ΣFx, ΣFy, ΣM about the left base, then hinge conditions */
 const A=[],tieOn=ac.tie;
 let r1=Array(nv).fill(0),r2=Array(nv).fill(0),r3=Array(nv).fill(0);
 r1[col('Hl')]=1;if(col('Hr')>=0)r1[col('Hr')]=1;r2[col('Vl')]=1;r2[col('Vr')]=1;
 if(col('Ml')>=0)r3[col('Ml')]=1;if(col('Mr')>=0)r3[col('Mr')]=1;r3[col('Vr')]=xr;
 A.push(r1,r2,r3);
 S.hinges.forEach(h=>{const q=N[h.node],row=Array(nv).fill(0);
  /* M_sag(node)=0:  Ml − qx·Vl + qy·Hl + (qy − Ay)·T = −Σ loads moment */
  if(col('Ml')>=0)row[col('Ml')]=1;row[col('Vl')]=-q.x;row[col('Hl')]=q.y;
  if(tieOn&&col('T')>=0){const A_=N[G.iA];if(h.node>G.iA)row[col('T')]=q.y-A_.y}
  A.push(row)});
 const rhsOf=loads=>{const b=[-loads.reduce((s,l)=>s+l.Fx,0),-loads.reduce((s,l)=>s+l.Fy,0),-loads.reduce((s,l)=>s+(l.px*l.Fy-l.py*l.Fx)+(l.Mc||0),0)];
  S.hinges.forEach(h=>{const q=N[h.node];b.push(-loads.filter(l=>l.u<h.node).reduce((s,l)=>s+((l.px-q.x)*l.Fy-(l.py-q.y)*l.Fx)+(l.Mc||0),0))});return b};
 const sys={A,vars};
 const st0=stateValues(sys,rhsOf(Ld),{});
 if(st0.E.dep>0)throw Error('The structure is unstable (mechanism) or its supports are insufficient for these conditions.');
 const freeIdx=st0.E.free,n=freeIdx.length,freeNames=freeIdx.map(j=>vars[j]);
 /* states: 0 = loads on the basic structure, i = unit value of redundant i */
 const states=[st0.u];
 freeNames.forEach(nm=>{const fv={};fv[nm]=1;states.push(stateValues(sys,rhsOf([]).map(()=>0),fv).u)});
 const forces=(u,loads)=>{const o={M:[],NL:[],NR:[],VL:[],VR:[]};
  for(let k=0;k<nn;k++){const a=inner(G,u,loads,k,'L',tieOn),b=inner(G,u,loads,k,'R',tieOn);o.M.push(b.M);o.NL.push(a.N);o.NR.push(b.N);o.VL.push(a.V);o.VR.push(b.V)}return o};
 const stF=states.map((u,i)=>forces(u,i==0?Ld:[]));
 const Lt=ac.L,tieEA=ac.tieEA;
 /* integrals  ∫(a·b/EI)ds + ∫(n·n/EA)ds (+ tie) over the chain */
 const integ=(p,q)=>{let s=0;const Fp=stF[p],Fq=stF[q];
  for(const e of G.E){const k=e.k,h=e.ds/2;
   s+=h*(Fp.M[k]*Fq.M[k]+Fp.M[k+1]*Fq.M[k+1])/e.EI;
   if(ac.axial)s+=h*(Fp.NR[k]*Fq.NR[k]+Fp.NL[k+1]*Fq.NL[k+1])/e.EA}
  if(tieOn)s+=(states[p].T||0)*(states[q].T||0)*Lt/tieEA;return s};
 const Fm=[],D0=[];
 for(let i=1;i<=n;i++){Fm.push([]);for(let j=1;j<=n;j++)Fm[i-1].push(integ(i,j));D0.push(integ(0,i))}
 let X=[];
 if(n>0){const A2=Fm.map((r,i)=>r.concat([-D0[i]]));
  for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A2[r][i])>Math.abs(A2[p][i]))p=r;[A2[i],A2[p]]=[A2[p],A2[i]];
   if(Math.abs(A2[i][i])<1e-300)throw Error('The flexibility matrix is singular: the structure is unstable.');
   for(let r=0;r<n;r++)if(r!=i){const fc=A2[r][i]/A2[i][i];for(let c=i;c<=n;c++)A2[r][c]-=fc*A2[i][c]}}
  X=A2.map((r,i)=>r[n]/r[i])}
 const fin={};vars.forEach(v=>{fin[v]=states[0][v]+X.reduce((s,x,i)=>s+x*states[i+1][v],0)});
 const comb=key=>stF[0][key].map((_,k)=>stF[0][key][k]+X.reduce((s,x,i)=>s+x*stF[i+1][key][k],0));
 const F={M:comb('M'),NL:comb('NL'),NR:comb('NR'),VL:comb('VL'),VR:comb('VR')};
 /* strain energy */
 let U=0;for(const e of G.E){const k=e.k,h=e.ds/2;U+=h*(F.M[k]*F.M[k]+F.M[k+1]*F.M[k+1])/(2*e.EI);if(ac.axial)U+=h*(F.NR[k]*F.NR[k]+F.NL[k+1]*F.NL[k+1])/(2*e.EA)}
 if(tieOn)U+=fin.T*fin.T*Lt/(2*tieEA);
 /* residuals of dU/dX_i (recomputed from the final forces) */
 const dU=[];for(let i=1;i<=n;i++){let s=0;for(const e of G.E){const k=e.k,h=e.ds/2;s+=h*(F.M[k]*stF[i].M[k]+F.M[k+1]*stF[i].M[k+1])/e.EI;if(ac.axial)s+=h*(F.NR[k]*stF[i].NR[k]+F.NL[k+1]*stF[i].NL[k+1])/e.EA}
  if(tieOn)s+=fin.T*(states[i].T||0)*Lt/tieEA;dU.push(s)}
 /* deflection at x = xq by a dummy load Q (Castigliano): δ = ∂U/∂Q = ∫M·m_Q/EI ds + ... on the basic structure */
 const kq=(()=>{let best=G.iA,bd=1e99;for(let k=G.iA;k<=G.iB;k++){const d=Math.abs(N[k].x-ac.xq);if(d<bd){bd=d;best=k}}return best})();
 const dummy=(Fx,Fy)=>{const ld=[{u:kq,Fx,Fy,px:N[kq].x,py:N[kq].y}],u=stateValues(sys,rhsOf(ld),{}).u,Fd=forces(u,ld);let s=0;
  for(const e of G.E){const k=e.k,h=e.ds/2;s+=h*(F.M[k]*Fd.M[k]+F.M[k+1]*Fd.M[k+1])/e.EI;if(ac.axial)s+=h*(F.NR[k]*Fd.NR[k]+F.NL[k+1]*Fd.NL[k+1])/e.EA}
  if(tieOn)s+=fin.T*(u.T||0)*Lt/tieEA;return s};
 const defl={node:kq,x:N[kq].x,y:N[kq].y,dv:dummy(0,-1),dh:dummy(1,0)};
 /* checks */
 const Hr=fin.Hr||0,Mr=fin.Mr||0,Ml=fin.Ml||0,sFx=fin.Hl+Hr+Ld.reduce((s,l)=>s+l.Fx,0),sFy=fin.Vl+fin.Vr+Ld.reduce((s,l)=>s+l.Fy,0),
  sM=Ml+Mr+fin.Vr*xr+Ld.reduce((s,l)=>s+(l.px*l.Fy-l.py*l.Fx)+(l.Mc||0),0),
  hingeM=S.hinges.map(h=>({name:h.name,M:F.M[h.node]})),mEnd=F.M[nn-1]-Mr;
 const totV=Ld.reduce((s,l)=>s-l.Fy,0),totH=Ld.reduce((s,l)=>s+l.Fx,0);
 return{ac,G,S,vars,A,states,stF,Fm,D0,X,freeNames,n,fin,F,U,dU,defl,Ld,pivots:st0.E,rhs0:rhsOf(Ld),
  checks:{sFx,sFy,sM,hingeM,mEnd,totV,totH},nn,tieOn}}

window.ARCH={deform,solve,build,initArch,archPoint,archY,archSlope,fm,q6,ES,SHAPES,TYPES,VDESC,VN};
})();

/* ====================================================================== UI, results and diagrams */
(function(){
'use strict';
const A=window.ARCH,fm=A.fm,esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const VNAME={Hl:'H<sub>A</sub>',Vl:'V<sub>A</sub>',Ml:'M<sub>A</sub>',Hr:'H<sub>B</sub>',Vr:'V<sub>B</sub>',Mr:'M<sub>B</sub>',T:'T'};
const LTYPES=[['udlh','Uniform load on the horizontal projection (kN/m)'],['udls','Uniform load along the arch axis, e.g. self-weight (kN/m)'],['P','Vertical point load (kN, down +)'],['H','Horizontal point load (kN, to the right +)'],['Mc','Concentrated moment (kN·m, counter-clockwise +)']];

/* ---------------------------------------------------------------- state editing */
window.aset=function(k,v,redraw){const ac=S.ac;if(typeof ac[k]==='number')v=parseFloat(v);else if(typeof ac[k]==='boolean'&&typeof v!=='boolean')v=v==='true';ac[k]=v;
 if(k=='type'&&v=='fixed'){ac.tie=false;ac.rollerR=false}
 if(k=='tie'&&v&&!ac.cols)ac.rollerR=true;if(k=='cols'&&v)ac.rollerR=false;
 if(k=='L'&&ac.xq>ac.L)ac.xq=ac.L/2;
 if(redraw)drawArch();else archPrev()};
window.aloadSet=function(i,k,v){const l=S.ac.loads[i];l[k]=parseFloat(v);archPrev()};
window.aaddLoad=function(t){if(!t)return;const L=S.ac.L,o={udlh:{type:'udlh',w:20,a:0,b:L},udls:{type:'udls',w:10,a:0,b:L},P:{type:'P',P:50,x:L/2},H:{type:'H',Q:20,x:L/4},Mc:{type:'Mc',M:50,x:L/2}}[t];S.ac.loads.push(o);drawArch()};
window.adelLoad=function(i){S.ac.loads.splice(i,1);drawArch()};
window.archExample=function(){delete S.ac;ARCH.initArch(S);drawArch()};

function numIn(label,key,step,extra){return`<label>${label}<input type="number" step="${step||'any'}" value="${S.ac[key]}" onchange="aset('${key}',this.value)"${extra||''}></label>`}
function chk(label,key,redraw){return`<label class="chk"><input type="checkbox" ${S.ac[key]?'checked':''} onchange="aset('${key}',this.checked,${redraw?1:0})"> ${label}</label>`}

window.drawArch=function(){ARCH.initArch(S);const ac=S.ac;document.querySelectorAll('#seg button').forEach(b=>b.classList.toggle('on',b.dataset.v==S.mod));$('err').textContent='';
 const sel=(key,opts,redraw)=>`<select onchange="aset('${key}',this.value,${redraw?1:0})">${Object.keys(opts).map(k=>`<option value="${k}"${ac[key]==k?' selected':''}>${opts[k]}</option>`).join('')}</select>`;
 $('slabopt').innerHTML=`<label>Arch type${sel('type',ARCH.TYPES,1)}</label><label>Shape of the arch axis${sel('shape',ARCH.SHAPES,1)}</label>`;
 const fixed=ac.type=='fixed';
 let h=`<div class="card"><h3>Arch preview</h3><div id="aprev"></div><p class="note" style="margin:6px 0 0">A = left springing, B = right springing, C = crown. Units: kN, m. Analysis by Castigliano’s second theorem (least work).</p></div>`;
 h+=`<div class="card"><h3>Geometry and sections</h3><div class="row">${numIn('Span L (m)','L')}${numIn('Rise f (m)','f')}</div>
 <div class="row">${numIn('EI of the arch (kN·m²)','EI')}<label>Variation of I${sel('ivar',{const:'Constant I',sec:'I = I<sub>c</sub>·sec φ (increases to the springings)'},0)}</label></div>
 <div class="row">${chk('Include axial deformation (N²/2EA)','axial',1)}${ac.axial?numIn('EA of the arch (kN)','EA'):''}</div></div>`;
 h+=`<div class="card"><h3>Supports</h3>${chk('The arch rests on columns','cols',1)}`;
 if(ac.cols)h+=`<div class="row">${numIn('Column height h (m)','hc')}${numIn('EI of the columns (kN·m²)','cEI')}${ac.axial?numIn('EA of the columns (kN)','cEA'):''}<label>Column base${sel('base',{fixed:'Fixed',pinned:'Pinned'},1)}</label></div><p class="note" style="margin:6px 0 0">${fixed?'The arch is rigidly connected to the column tops.':'The arch is hinged to the column tops (hinges at A and B).'} The columns store bending energy and take part in the least-work equations.</p>`;
 else h+=`<p class="note" style="margin:6px 0 0">${fixed?'Both springings are fixed (3 reactions each).':'Both springings are pinned (2 reactions each).'}</p>${fixed?'':chk('Right support is a roller (free to move horizontally)','rollerR',1)}${ac.tie&&!ac.rollerR&&!fixed?'<p class="note" style="margin:6px 0 0;color:var(--bad)">With both supports pinned the tie rod carries no force. Use a roller at B so that the tie takes the thrust.</p>':''}`;
 h+=`</div><div class="card"><h3>Tie rod</h3>${fixed?'<p class="note" style="margin:0">A tie needs hinged springings: choose a two-hinged or three-hinged arch.</p>':chk('Tie rod between A and B (takes the thrust)','tie',1)+(ac.tie?`<div class="row">${numIn('Tie axial stiffness E<sub>t</sub>A<sub>t</sub> (kN)','tieEA')}</div>`:'')}</div>`;
 h+=`<div class="card"><h3>Loads</h3>${ac.loads.map((l,i)=>{const ty=LTYPES.find(t=>t[0]==l.type),nf=(k,lab,w)=>`<label>${lab}<input type="number" step="any" style="width:${w||80}px" value="${l[k]}" onchange="aloadSet(${i},'${k}',this.value)"></label>`;
  return`<div class="ld"><div class="row"><strong>${ty?ty[1].replace(/ \(kN.*$/,''):l.type}</strong>${l.type=='udlh'||l.type=='udls'?nf('w','w (kN/m)')+nf('a','from x (m)')+nf('b','to x (m)'):l.type=='P'?nf('P','P (kN)')+nf('x','at x (m)'):l.type=='Mc'?nf('M','M (kN·m, ↺ +)')+nf('x','at x (m)'):nf('Q','Q (kN)')+nf('x','at x (m)')}<button class="x" onclick="adelLoad(${i})">Remove</button></div></div>`}).join('')}
  <label>Add load<select onchange="aaddLoad(this.value);this.value=''"><option value="">choose…</option>${LTYPES.map(t=>`<option value="${t[0]}">${t[1].replace(/ \(kN.*$/,'')}</option>`).join('')}</select></label>
  <p class="note" style="margin:6px 0 0">Positions x are measured from the left springing along the span. Loads act on the arch.</p></div>`;
 h+=`<div class="card"><h3>Displacement by Castigliano (dummy load)</h3><div class="row">${numIn('Point at x (m)','xq')}</div><p class="note" style="margin:6px 0 0">The vertical and horizontal displacements of this point are found from δ = ∂U/∂Q.</p></div>`;
 h+=`<div class="card"><h3>Numerical integration</h3><div class="row">${numIn('Elements along the arch','n','2')}</div><p class="note" style="margin:6px 0 0">The integrals of the strain energy are evaluated by the trapezoidal rule on this number of elements (240 is accurate to about 4 digits).</p></div>`;
 $('inp').innerHTML=h;archPrev();items()};

window.archPrev=function(){const e=$('aprev');if(!e)return;try{e.innerHTML=archSvg(S.ac,null,'g')}catch(x){e.innerHTML='<p class="note">'+esc(x.message)+'</p>'}};

/* ---------------------------------------------------------------- diagrams */
function archSvg(acIn,sol,kind){
 const ac=acIn,G=sol?sol.G:ARCH.build(Object.assign({},ac,{n:Math.min(ac.n,120)})),N=G.N,hc=G.hc,W=900,pad=78,L=ac.L,top=hc+ac.f;
 const k=Math.min((W-2*pad)/L,300/Math.max(top,1e-6)),H=Math.round(top*k+2*pad+30),sx=x=>pad+x*k,sy=y=>H-pad-y*k,P=n=>[sx(n.x),sy(n.y)];
 const tx=(x,y,t,a='middle',c='currentColor',w=600,s=12)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${s}" text-anchor="${a}" font-weight="${w}" fill="${c}">${t}</text>`;
 let o='';
 /* ground and supports */
 const b0=N[0],b1=N[N.length-1],base=ac.cols?ac.base:(ac.type=='fixed'?'fixed':'pinned');
 const sup=(n,type)=>{const[x,y]=P(n);if(type=='fixed')return`<path d="M${x-20} ${y}H${x+20}" stroke="currentColor" stroke-width="3"/>`+Array.from({length:6},(_,i)=>`<path d="M${x-18+i*7} ${y}l-6 9" stroke="currentColor" stroke-width="1.4"/>`).join('');
  if(type=='roller')return`<path d="M${x} ${y}l-12 18h24z" fill="var(--bg,#fff)" stroke="currentColor" stroke-width="2"/><circle cx="${x-5}" cy="${y+23}" r="4" fill="var(--bg,#fff)" stroke="currentColor" stroke-width="1.6"/><circle cx="${x+5}" cy="${y+23}" r="4" fill="var(--bg,#fff)" stroke="currentColor" stroke-width="1.6"/><path d="M${x-20} ${y+28}H${x+20}" stroke="currentColor" stroke-width="2"/>`;
  return`<path d="M${x} ${y}l-12 18h24z" fill="var(--bg,#fff)" stroke="currentColor" stroke-width="2"/><path d="M${x-20} ${y+18}H${x+20}" stroke="currentColor" stroke-width="2.4"/>`+Array.from({length:5},(_,i)=>`<path d="M${x-18+i*8} ${y+18}l-6 8" stroke="currentColor" stroke-width="1.3"/>`).join('')};
 o+=sup(b0,base)+sup(b1,base=='pinned'&&ac.rollerR&&!ac.cols&&ac.type!='fixed'?'roller':base);
 /* members */
 const path=(a,b)=>N.slice(a,b+1).map((n,i)=>(i?'L':'M')+P(n).map(v=>v.toFixed(1)).join(' ')).join('');
 if(G.nc){o+=`<path d="${path(0,G.iA)}" stroke="#6b7280" stroke-width="9" fill="none" stroke-linecap="butt"/><path d="${path(G.iB,N.length-1)}" stroke="#6b7280" stroke-width="9" fill="none" stroke-linecap="butt"/>`}
 o+=`<path d="${path(G.iA,G.iB)}" stroke="#E8710A" stroke-width="8" fill="none" stroke-linecap="butt"/>`;
 if(ac.tie){const[a,b]=[P(N[G.iA]),P(N[G.iB])];o+=`<path d="M${a[0]} ${a[1]}H${b[0]}" stroke="#2f6fd0" stroke-width="3" stroke-dasharray="7 5"/>${tx((a[0]+b[0])/2,a[1]-7,'tie',"middle",'#2f6fd0',600,12)}`}
 const hinge=n=>{const[x,y]=P(n);return`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#fff" stroke="#111" stroke-width="2.2"/>`};
 if(ac.type=='three')o+=hinge(N[G.iC]);if(ac.cols&&ac.type!='fixed')o+=hinge(N[G.iA])+hinge(N[G.iB]);
 const pa=P(N[G.iA]),pb=P(N[G.iB]),pc=P(N[G.iC]);o+=tx(pa[0]-14,pa[1]-10,'A','end')+tx(pb[0]+14,pb[1]-10,'B','start')+tx(pc[0],pc[1]-16,'C');
 /* loads */
 const arrow=(x1,y1,x2,y2,c='#D62828')=>{const a=Math.atan2(y2-y1,x2-x1),hx=v=>(x2-9*Math.cos(a+v)).toFixed(1),hy=v=>(y2-9*Math.sin(a+v)).toFixed(1);return`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="2.2"/><path d="M${x2.toFixed(1)} ${y2.toFixed(1)}L${hx(.45)} ${hy(.45)}L${hx(-.45)} ${hy(-.45)}Z" fill="${c}"/>`};
 const yAt=x=>{let best=N[G.iA];for(let i=G.iA;i<=G.iB;i++)if(Math.abs(N[i].x-x)<Math.abs(best.x-x))best=N[i];return best.y};
 if(kind=='g')ac.loads.forEach(l=>{if(l.type=='udlh'||l.type=='udls'){const a=Math.max(0,Math.min(l.a,l.b)),b=Math.min(L,Math.max(l.a,l.b));if(!(l.w&&b>a))return;const nA=Math.max(2,Math.round((b-a)/L*20));let ytop=1e9;for(let i=0;i<=40;i++){const x=a+(b-a)*i/40;ytop=Math.min(ytop,sy(yAt(x)))}ytop-=40;
   for(let i=0;i<=nA;i++){const x=a+(b-a)*i/nA,y0=sy(yAt(x));o+=arrow(sx(x),ytop,sx(x),y0-3)}
   o+=`<path d="M${sx(a)} ${ytop}L${sx(b)} ${ytop}" stroke="#D62828" stroke-width="2"/>`+tx((sx(a)+sx(b))/2,ytop-8,'w = '+fm(l.w,2)+' kN/m'+(l.type=='udls'?' (along axis)':''),'middle','#D62828',600,12)}
  else if(l.type=='P'&&l.P){const x=sx(l.x),y=sy(yAt(l.x));o+=arrow(x,y-52,x,y-3)+tx(x+8,y-54,'P = '+fm(l.P,1)+' kN','start','#D62828',600,12)}
  else if(l.type=='Mc'&&l.M){const x=sx(l.x),y=sy(yAt(l.x));o+=momSym(x,y-30,l.M>0,'#D62828')+tx(x+22,y-46,'M = '+fm(Math.abs(l.M),1)+' kN·m'+(l.M>0?' ↺':' ↻'),'start','#D62828',600,12)}
   else if(l.type=='H'&&l.Q){const x=sx(l.x),y=sy(yAt(l.x)),s=l.Q>0?1:-1;o+=arrow(x-s*52,y,x-s*3,y)+tx(x-s*52,y-8,'Q = '+fm(l.Q,1)+' kN',s>0?'start':'end','#D62828',600,12)}});
 /* dimensions */
 o+=`<path d="M${sx(0)} ${H-18}H${sx(L)}" stroke="#6b7280" stroke-width="1.2"/>`+tx(sx(L/2),H-6,'L = '+fm(L,2)+' m','middle','#6b7280',600,12);
 o+=tx(sx(L/2)+0,pc[1]+22,'f = '+fm(ac.f,2)+' m','middle','#6b7280',600,11.5);if(ac.cols)o+=tx(sx(0)-16,(sy(0)+sy(hc))/2,'h = '+fm(hc,2),'end','#6b7280',600,11.5);
 /* internal-force diagrams */
 let title='Arch geometry, supports and loads';
 if(sol&&kind!='g'){const F=sol.F,nn=N.length,key=kind;
  const valL=k=>kind=='m'?F.M[k]:kind=='n'?F.NL[k]:F.VL[k],valR=k=>kind=='m'?F.M[k]:kind=='n'?F.NR[k]:F.VR[k];
  const mx=Math.max(1e-9,...Array.from({length:nn},(_,i)=>Math.max(Math.abs(valL(i)),Math.abs(valR(i))))),sc=Math.min(70,.2*L*k)/mx,col=kind=='m'?'#d94b4b':kind=='n'?'#2f6fd0':'#2e9d4e';
  const sgn=kind=='m'?-1:1;
  const off=(i,v)=>{const n=N[i],tg=side=>side,nl=[-n.tR[1],n.tR[0]],nl2=[-n.tL[1],n.tL[0]];return null};
  const pts=[],base_=[];
  for(let i=0;i<nn;i++){const n=N[i],[x,y]=P(n);
   const push=(v,tg)=>{const nr=[-tg[1],tg[0]],d=sgn*v*sc;pts.push([x+nr[0]*d,y-nr[1]*d,v,i]);base_.push([x,y])};
   const vl=valL(i),vr=valR(i);if(i>0&&Math.abs(vl-vr)>1e-9*mx+1e-12&&kind!='m'){push(vl,n.tL);push(vr,n.tR)}else push(vr,n.tR)}
  o+=`<path d="M${pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')}L${base_.slice().reverse().map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')}Z" fill="${col}" fill-opacity=".28" stroke="${col}" stroke-width="1.6"/>`;
  const lab=(i,v)=>{const p=pts.find(q=>q[3]==i&&Math.abs(q[2]-v)<1e-9)||pts.find(q=>q[3]==i);if(!p)return'';return tx(p[0],p[1]+(p[1]>sy(N[i].y)?14:-6),fm(v,2),'middle','#111',700,11.5)};
  const vals=pts.map(p=>p[2]);const iMax=pts.find(p=>p[2]==Math.max(...vals)),iMin=pts.find(p=>p[2]==Math.min(...vals));
  const seen=new Set();for(const p of[iMax,iMin,pts[0],pts[pts.length-1]]){if(p&&!seen.has(p[3])&&Math.abs(p[2])>1e-9*mx){seen.add(p[3]);o+=tx(p[0],p[1]+(p[1]>P(N[p[3]])[1]?14:-6),fm(p[2],2),'middle','#111',700,11.5)}}
  title=kind=='m'?'Bending moment M (kN·m), drawn on the tension side (sagging positive)':kind=='n'?'Axial force N (kN), tension positive':'Shear force V (kN)'}
 return`<svg viewBox="0 0 900 ${H}" xmlns="http://www.w3.org/2000/svg" style="background:var(--bg,#fff);font-family:Inter,Arial,sans-serif"><text x="14" y="22" font-size="14" font-weight="700" fill="currentColor">${title}</text>${o}</svg>`}
window.archSvg=archSvg;

/* ---------------------------------------------------------------- statistics for the project summary */
window.archStats=function(o){const F=o.sol.F;return{mmax:[Math.max(0,...F.M)],mmin:[Math.min(0,...F.M)],vmax:[Math.max(...F.VR.map(Math.abs),...F.VL.map(Math.abs))],vmin:[0]}};

/* ---------------------------------------------------------------- results page */
window.archStations=function(sol){const G=sol.G,N=G.N,ac=sol.ac,out=[];
 if(G.nc){out.push({k:0,name:'Left column: base'},{k:Math.round(G.iA/2),name:'Left column: mid-height'},{k:G.iA-1,name:'Left column: top'})}
 for(let i=0;i<=12;i++){let best=G.iA;for(let k=G.iA;k<=G.iB;k++)if(Math.abs(N[k].x-ac.L*i/12)<Math.abs(N[best].x-ac.L*i/12))best=k;out.push({k:best,name:'Arch: x = '+fm(ac.L*i/12,2)+' m'+(i==0?' (A)':i==6?' (C)':i==12?' (B)':'')})}
 if(G.nc){out.push({k:G.iB+1,name:'Right column: top'},{k:Math.round((G.iB+N.length-1)/2),name:'Right column: mid-height'},{k:N.length-1,name:'Right column: base'})}
 return out};
window.runArch=function(){ARCH.initArch(S);const ac=S.ac,sol=ARCH.solve(ac),G=sol.G,F=sol.F,fin=sol.fin,N=G.N,g=(v,d=3)=>fm(v,d);
 const mxI=(arr)=>arr.reduce((b,v,i)=>v>arr[b]?i:b,0),mnI=(arr)=>arr.reduce((b,v,i)=>v<arr[b]?i:b,0);
 const iMx=mxI(F.M),iMn=mnI(F.M),allN=[].concat(F.NL,F.NR),allV=[].concat(F.VL,F.VR);
 let h=`<h2>Results — ${ARCH.TYPES[ac.type]}${ac.tie?' with tie rod':''}${ac.cols?' on columns':''} (Castigliano’s second theorem)</h2>`;
 h+=`<div class="card">${archSvg(ac,sol,'g')}${archSvg(ac,sol,'m')}${archSvg(ac,sol,'n')}${archSvg(ac,sol,'v')}<p class="note">Strain energy U = ${ARCH.q6(sol.U)} kN·m. Degree of static indeterminacy n = ${sol.n}${sol.n?' (redundants: '+sol.freeNames.map((v,i)=>'X'+(i+1)+' = '+VNAME[v]).join(', ')+')':' (statically determinate)'}.</p></div>`;
 if(sol.n){h+=`<div class="card"><h3>Least-work equations  ∂U/∂X<sub>i</sub> = 0</h3>`+table(['Redundant','Meaning','Value'],sol.freeNames.map((v,i)=>['X'+(i+1)+' = '+VNAME[v],ARCH.VDESC[v],g(sol.X[i],3)+(v[0]=='M'?' kN·m':' kN')]))+`<p class="note">Check: ∂U/∂X<sub>i</sub> after solving = ${sol.dU.map(v=>ARCH.ES(v)).join(', ')} (should be zero).</p></div>`}
 const rv=[['Horizontal reaction at A, H_A (→ +)',fin.Hl,'kN'],['Vertical reaction at A, V_A (↑ +)',fin.Vl,'kN']];if(fin.Ml!==undefined)rv.push(['Moment reaction at A, M_A (↺ +)',fin.Ml,'kN·m']);
 if(fin.Hr!==undefined)rv.push(['Horizontal reaction at B, H_B (→ +)',fin.Hr,'kN']);rv.push(['Vertical reaction at B, V_B (↑ +)',fin.Vr,'kN']);if(fin.Mr!==undefined)rv.push(['Moment reaction at B, M_B (↺ +)',fin.Mr,'kN·m']);if(sol.tieOn)rv.push(['Tie force T (tension +)',fin.T,'kN']);
 h+=`<div class="card"><h3>Reactions</h3>`+table(['Quantity','Value','Unit'],rv.map(r=>[r[0],g(r[1],3),r[2]]))+`<p class="note">Horizontal thrust of the arch: ${g(Math.abs(fin.Hl),3)} kN${ac.tie?' (carried by the tie)':''}.</p></div>`;
 h+=`<div class="card"><h3>Critical values</h3>`+table(['Quantity','Value','Where'],[['Maximum sagging moment (kN·m)',g(F.M[iMx]),'x = '+g(N[iMx].x,2)+' m'+(N[iMx].mem?'':' (column)')],['Maximum hogging moment (kN·m)',g(F.M[iMn]),'x = '+g(N[iMn].x,2)+' m'+(N[iMn].mem==1?'':' (column)')],['Maximum compression (kN)',g(Math.min(...allN)),''],['Maximum tension (kN)',g(Math.max(0,...allN)),''],['Maximum |shear| (kN)',g(Math.max(...allV.map(Math.abs))),'']])+`</div>`;
 h+=`<div class="card"><h3>Internal forces at stations</h3>`+table(['Station','x (m)','y (m)','M (kN·m)','N (kN)','V (kN)'],archStations(sol).map(s=>[s.name,g(N[s.k].x,2),g(N[s.k].y,2),g(F.M[s.k]),g(F.NR[s.k]),g(F.VR[s.k])]))+`<p class="note">M is positive when it causes tension at the inner (lower) face, N is positive in tension, V is the component of the forces to the left along the left normal of the axis.</p></div>`;
 h+=`<div class="card"><h3>Displacement of the point x = ${g(sol.defl.x,2)} m (dummy-load method, δ = ∂U/∂Q)</h3>`+table(['Direction','Displacement'],[['Vertical (downward +)',ARCH.ES(sol.defl.dv)+' m'],['Horizontal (to the right +)',ARCH.ES(sol.defl.dh)+' m']])+`</div>`;
 const ck=sol.checks;h+=`<div class="card"><h3>Checks</h3>`+table(['Check','Value'],[['ΣFx of reactions and loads (kN)',ARCH.ES(ck.sFx)],['ΣFy of reactions and loads (kN)',ARCH.ES(ck.sFy)],['ΣM about A (kN·m)',ARCH.ES(ck.sM)],...ck.hingeM.map(x=>['M at hinge '+x.name+' (kN·m)',ARCH.ES(x.M)]),['M at B from the left, minus M_B (kN·m)',ARCH.ES(ck.mEnd)]])+`</div>`;
 LAST={arc:{ac:JSON.parse(JSON.stringify(ac)),sol}};$('out').innerHTML=h;focusOut()};
})();

/* ====================================================================== report (Word) */
(function(){
'use strict';
const A=window.ARCH,fm=A.fm,q6=A.q6,ES=A.ES;
const NMV={Hl:'H_A',Vl:'V_A',Ml:'M_A',Hr:'H_B',Vr:'V_B',Mr:'M_B',T:'T'};
window.buildReportArch=function(o,I){
 const sol=o.sol,ac=sol.ac,G=sol.G,N=G.N,F=sol.F,fin=sol.fin,vars=sol.vars,nv=vars.length,n=sol.n,B=[],g=(v,d=3)=>fm(v,d);
 const H=t=>B.push(['h1',t]),H2=t=>B.push(['h2',t]),Pp=t=>B.push(['p',t]),E=t=>B.push(['eq',t]),TB=(h,r)=>B.push(['tbl',h,r]),MAT=(h,r)=>B.push(['mat',h,r]);
 const tname=A.TYPES[ac.type],unit=v=>v[0]=='M'?'kN·m':'kN',X=i=>'X'+(i+1);
 const hasM=vars.includes('Ml');
 /* ------------------------------------------------------------ 1 */
 H('1. General Information');
 TB(['Item','Value'],[['Project',I.PROJECT_NAME],['Client',I.CLIENT],['Engineer',I.ENGINEER],['Date',I.DATE],['Structural system',tname+(ac.tie?' with tie rod':'')+(ac.cols?' supported on columns':'')],['Method of analysis','Castigliano’s second theorem (principle of least work)'],['Shape of the arch axis',A.SHAPES[ac.shape]],['Span L / rise f',g(ac.L,3)+' m / '+g(ac.f,3)+' m'],['Degree of static indeterminacy',n+(n==0?' (determinate)':'')],['Units','kN, m (consistent units)']]);
 Pp('Sign convention: x to the right along the span from the left springing A, y upward. Support reactions: horizontal H (to the right +), vertical V (upward +), moment M (counter-clockwise +). Bending moment M is positive when it causes tension at the inner (lower) face of the arch, axial force N is positive in tension, shear V is the component of the forces on the left part along the left normal of the axis. A, B are the springings, C is the crown.');
 /* ------------------------------------------------------------ 2 */
 H('2. Geometry, Sections and Loads');
 H2('2.1 Axis of the arch');
 if(ac.shape=='parabola'){E('y = 4·f·x·(L − x) / L²        tan φ = dy/dx = 4·f·(L − 2x) / L²');E(`y = 4×${g(ac.f)}×x×(${g(ac.L)} − x) / ${g(ac.L)}²`)}
 else if(ac.shape=='circle'){const R=(ac.L*ac.L/4+ac.f*ac.f)/(2*ac.f);E('R = (L²/4 + f²) / (2f)        y = √(R² − (x − L/2)²) − (R − f)');E(`R = (${g(ac.L)}²/4 + ${g(ac.f)}²) / (2×${g(ac.f)}) = ${g(R)} m`)}
 else E('y = f·√(1 − ((x − L/2) / (L/2))²)        (semi-ellipse, semi-axes L/2 and f)');
 Pp('The arc length element is ds = √(dx² + dy²) = dx / cos φ. It is used exactly in all integrals (not approximated by dx).');
 const st=window.archStations(sol);
 TB(['Station','x (m)','y (m)','φ (°)'],st.map(s=>{const nd=N[s.k],tg=nd.tR,ph=Math.atan2(tg[1],tg[0])*180/Math.PI;return[s.name,g(nd.x,3),g(nd.y,3),g(ph,2)]}));
 H2('2.2 Sections, supports and loads');
 const secRows=[['EI of the arch',g(ac.EI,1)+' kN·m²'+(ac.ivar=='sec'?', I = I_c·sec φ (EI(φ) = EI_c / cos φ)':', constant')],['Axial deformation of the arch',ac.axial?'included, EA = '+g(ac.EA,1)+' kN':'neglected (bending energy only)']];
 if(ac.cols)secRows.push(['Columns','height h = '+g(ac.hc)+' m, EI = '+g(ac.cEI,1)+' kN·m²'+(ac.axial?', EA = '+g(ac.cEA,1)+' kN':'')+', base '+ac.base+(ac.type=='fixed'?', arch rigidly connected to the column tops':', arch hinged to the column tops')]);
 else secRows.push(['Supports',ac.type=='fixed'?'A and B fixed':ac.rollerR?'A pinned, B roller (horizontal movement free)':'A and B pinned']);
 if(ac.type=='three')secRows.push(['Hinges','crown C'+(ac.cols?', springings A and B':'')]);else if(ac.cols&&ac.type=='two')secRows.push(['Hinges','springings A and B']);
 if(ac.tie)secRows.push(['Tie rod','between A and B, length '+g(ac.L)+' m, E_t·A_t = '+g(ac.tieEA,1)+' kN']);
 TB(['Item','Data'],secRows);
 const LN={udlh:'Uniform load on the horizontal projection',udls:'Uniform load along the arch axis',P:'Vertical point load',H:'Horizontal point load',Mc:'Concentrated moment'};
 TB(['#','Load','Value','Position'],ac.loads.map((l,i)=>[i+1,LN[l.type],l.type=='P'?g(l.P,2)+' kN':l.type=='H'?g(l.Q,2)+' kN':l.type=='Mc'?g(Math.abs(l.M),2)+' kN·m ('+(l.M>0?'counter-clockwise':'clockwise')+')':g(l.w,2)+' kN/m',l.type=='udlh'||l.type=='udls'?'x = '+g(l.a,2)+' … '+g(l.b,2)+' m':'x = '+g(l.x,2)+' m']));
 B.push(['img',1]);
 /* ------------------------------------------------------------ 3 */
 H('3. Castigliano’s Second Theorem');
 Pp('Castigliano’s second theorem: the partial derivative of the total strain energy U with respect to a force equals the displacement of the point of application of that force, in its direction. For an unknown (redundant) reaction X_i at a rigid support, or for the tie force, the corresponding displacement is zero, therefore:');
 E('∂U / ∂X_i = 0        (principle of least work)');
 E('U = Σ ∫ M² / (2·EI) ds'+(ac.axial?'  +  Σ ∫ N² / (2·EA) ds':'')+(ac.tie?'  +  T²·L_t / (2·E_t·A_t)':''));
 Pp('The internal forces are linear in the redundants:  M = M₀ + Σ X_i·m_i,  N = N₀ + Σ X_i·n_i'+(ac.tie?',  T = T₀ + Σ X_i·t_i':'')+'. Here M₀, N₀ are the forces of the basic (statically determinate) structure under the real loads, and m_i, n_i those produced by a unit value of X_i. Differentiating U:');
 E('∂U/∂X_i = ∫ M·m_i / EI ds'+(ac.axial?' + ∫ N·n_i / EA ds':'')+(ac.tie?' + T·t_i·L_t / (E_t A_t)':'')+' = 0   →   Σ_j f_ij·X_j + Δ_i0 = 0');
 E('f_ij = ∫ m_i·m_j / EI ds'+(ac.axial?' + ∫ n_i·n_j / EA ds':'')+(ac.tie?' + t_i·t_j·L_t / (E_t A_t)':'')+'        Δ_i0 = ∫ M₀·m_i / EI ds'+(ac.axial?' + ∫ N₀·n_i / EA ds':'')+(ac.tie?' + T₀·t_i·L_t / (E_t A_t)':''));
 Pp(`The integrals are evaluated numerically (composite trapezoidal rule) on ${sol.nn-1} elements along the whole structure${ac.cols?' (arch and columns)':''}.`);
 /* ------------------------------------------------------------ 4 */
 H('4. Statics and Choice of Redundants');
 const nm=v=>NMV[v];
 Pp('Unknown reactions'+(ac.tie?' and tie force':'')+': '+vars.map(nm).join(', ')+`  (${nv} unknowns). Equilibrium and hinge conditions available: 3 + ${sol.S.hinges.length} = ${3+sol.S.hinges.length} equations. Degree of static indeterminacy n = ${nv} − ${3+sol.S.hinges.length} = ${n}.`);
 const loadsV=sol.Ld.reduce((s,l)=>s-l.Fy,0),loadsH=sol.Ld.reduce((s,l)=>s+l.Fx,0);
 const term=(c,v)=>Math.abs(c)<1e-12?'':(c<0?' − ':' + ')+(Math.abs(Math.abs(c)-1)<1e-12?'':q6(Math.abs(c))+'·')+nm(v);
 const eqStr=(row,rhs)=>{let s='';row.forEach((c,j)=>{s+=term(c,vars[j])});s=s.replace(/^ \+ /,'').replace(/^ − /,'−');return s+' = '+q6(rhs)};
 H2('4.1 Equations of statics');
 const names=['ΣFx = 0','ΣFy = 0','ΣM about A (base) = 0'].concat(sol.S.hinges.map(h=>'M = 0 at '+h.name));
 sol.A.forEach((row,i)=>E(names[i]+':   '+eqStr(row,sol.rhs0[i])));
 H2('4.2 Redundants and the basic structure');
 if(n==0)Pp('The number of equations equals the number of unknowns: the structure is statically determinate. All reactions follow from statics, and no least-work equation is needed. Castigliano’s theorem is still used below to find displacements.');
 else{Pp('The unknowns that remain after solving the statics are chosen as the redundants:');TB(['Redundant','Meaning'],sol.freeNames.map((v,i)=>[X(i)+' = '+nm(v),A.VDESC[v]]));
  Pp('Solving the statics equations for the other unknowns in terms of the redundants:');
  const E0=sol.pivots;vars.forEach((v,j)=>{const r=E0.pivRow[j];if(r===undefined)return;let s=nm(v)+' = '+q6(E0.R[r][nv]);E0.free.forEach((f,i)=>{const c=E0.R[r][f];if(Math.abs(c)>1e-12)s+=(c>0?' − ':' + ')+(Math.abs(Math.abs(c)-1)<1e-12?'':q6(Math.abs(c))+'·')+X(i)});E(s)})}
 /* states table */
 H2('4.3 Reactions of the basic structure for each state');
 TB(['State'].concat(vars.map(v=>nm(v)+' ('+unit(v)+')')),sol.states.map((u,i)=>[i==0?'Real loads (X = 0)':'Unit '+X(i-1)+' = 1'].concat(vars.map(v=>g(u[v]||0,4)))));
 /* ------------------------------------------------------------ 5 */
 H('5. Internal Forces of the Basic Structure');
 Pp('The internal forces at a section are found from the part to the left of the section (reactions at A and loads on that part'+(ac.tie?', plus the tie force acting at A':'')+'): M = −[M_A + Σ moments of the forces about the section], N = −Σ F·t, V = Σ F·n, with t the tangent and n the left normal of the axis.');
 const hdrM=['Station'].concat(['M₀'].concat(sol.freeNames.map((_,i)=>'m'+(i+1))));
 TB(hdrM.map((x,i)=>i?x+' (kN·m'+(i>1?' per unit':'')+')':x),st.map((s,r)=>[s.name].concat(sol.stF.map(sf=>g(sf.M[s.k],4)))));
 if(ac.axial)TB(['Station'].concat(['N₀'].concat(sol.freeNames.map((_,i)=>'n'+(i+1)))).map((x,i)=>i?x+' (kN)':x),st.map(s=>[s.name].concat(sol.stF.map(sf=>g(sf.NR[s.k],4)))));
 /* ------------------------------------------------------------ 6 */
 H('6. Flexibility Coefficients and Least-Work Equations');
 if(n==0)Pp('No redundant: nothing to solve in this step.');
 else{
  const dn=i=>'X'+(i+1);
  Pp('Flexibility coefficients f_ij and load terms Δ_i0 (numerical integration of the formulas of section 3):');
  MAT(['f_ij'].concat(sol.freeNames.map((_,i)=>dn(i))).concat(['Δ_i0']),sol.Fm.map((r,i)=>[dn(i)].concat(r.map(v=>ES(v))).concat([ES(sol.D0[i])])));
  Pp('Least-work equations ∂U/∂X_i = 0:');
  sol.Fm.forEach((r,i)=>E(r.map((v,j)=>(j&&v>=0?'+ ':'')+ES(v)+'·'+dn(j)).join(' ')+' '+(sol.D0[i]>=0?'+ ':'')+ES(sol.D0[i])+' = 0'));
  Pp('Solution of the linear system:');
  TB(['Redundant','Value'],sol.freeNames.map((v,i)=>[X(i)+' = '+nm(v),g(sol.X[i],4)+' '+unit(v)]))}
 /* ------------------------------------------------------------ 7 */
 H('7. Final Reactions and Internal Forces');
 const rv=[];vars.forEach(v=>rv.push([nm(v),A.VDESC[v],g(fin[v],3),unit(v)]));
 TB(['Reaction','Meaning','Value','Unit'],rv);
 Pp('Final internal forces: M = M₀ + Σ X_i·m_i, N = N₀ + Σ X_i·n_i, V = V₀ + Σ X_i·v_i.');
 TB(['Station','x (m)','y (m)','M (kN·m)','N (kN)','V (kN)'],st.map(s=>[s.name,g(N[s.k].x,2),g(N[s.k].y,2),g(F.M[s.k]),g(F.NR[s.k]),g(F.VR[s.k])]));
 const iMx=F.M.reduce((b,v,i)=>v>F.M[b]?i:b,0),iMn=F.M.reduce((b,v,i)=>v<F.M[b]?i:b,0),aN=[].concat(F.NL,F.NR);
 TB(['Critical value','Value','Where'],[['Maximum sagging moment (kN·m)',g(F.M[iMx]),'x = '+g(N[iMx].x,2)+' m'],['Maximum hogging moment (kN·m)',g(F.M[iMn]),'x = '+g(N[iMn].x,2)+' m'],['Maximum compression (kN)',g(Math.min(...aN)),''],['Maximum |shear| (kN)',g(Math.max(...[].concat(F.VL,F.VR).map(Math.abs))),''],['Total strain energy U (kN·m)',q6(sol.U),'']]);
 B.push(['img',2],['img',3],['img',4]);
 /* ------------------------------------------------------------ 8 */
 H('8. Displacement by Castigliano’s Second Theorem');
 Pp('A fictitious load Q is applied at the point x = '+g(sol.defl.x,2)+' m of the arch, in the direction of the required displacement. By the theorem, δ = ∂U/∂Q evaluated at Q = 0. Because ∂U/∂X_i = 0, it is enough to use the forces m_Q of ANY statically admissible state (here the basic structure) due to a unit Q:');
 E('δ = ∂U/∂Q |Q=0 = ∫ M·m_Q / EI ds'+(ac.axial?' + ∫ N·n_Q / EA ds':'')+(ac.tie?' + T·t_Q·L_t / (E_t A_t)':''));
 TB(['Displacement of the point','Value'],[['Vertical, δ_v (downward +)',ES(sol.defl.dv)+' m'],['Horizontal, δ_h (to the right +)',ES(sol.defl.dh)+' m']]);
 /* ------------------------------------------------------------ 9 */
 H('9. Checks');
 const ck=sol.checks;
 TB(['Check','Result'],[['ΣFx (reactions + loads) (kN)',ES(ck.sFx)],['ΣFy (reactions + loads) (kN)',ES(ck.sFy)],['ΣM about A (kN·m)',ES(ck.sM)]].concat(ck.hingeM.map(x=>['M at hinge '+x.name+' (kN·m)',ES(x.M)])).concat([['Moment at B from the left minus M_B (kN·m)',ES(ck.mEnd)]]).concat(sol.dU.map((v,i)=>['∂U/∂'+X(i)+' after solving',ES(v)])));
 Pp(`Total vertical load = ${g(ck.totV,3)} kN, total horizontal load = ${g(ck.totH,3)} kN. Vertical reactions: V_A + V_B = ${g(fin.Vl+fin.Vr,3)} kN.`);
 H('10. Summary');
 TB(['Result','Value'],[['Type',tname+(ac.tie?' with tie rod':'')+(ac.cols?' on columns':'')],['Horizontal thrust at A, H_A (kN)',g(fin.Hl)],['Vertical reaction at A, V_A (kN)',g(fin.Vl)],['Vertical reaction at B, V_B (kN)',g(fin.Vr)]].concat(sol.tieOn?[['Tie force T (kN)',g(fin.T)]]:[]).concat([['Maximum sagging moment (kN·m)',g(F.M[iMx])],['Maximum hogging moment (kN·m)',g(F.M[iMn])],['Maximum compression N (kN)',g(Math.min(...aN))]]));
 return B}
})();

/* ---------------------------------------------------------------- Arabic strings of the arch module */
(function(){if(!window.I18N)return;
I18N.add({'Arches':'الأقواس','Arch':'قوس','+ Arch':'+ قوس','Arch type':'نوع القوس','Shape of the arch axis':'شكل محور القوس','Three-hinged arch':'قوس ثلاثي المفاصل','Two-hinged arch':'قوس ثنائي المفاصل','Fixed (hingeless) arch':'قوس مثبّت (بدون مفاصل)','Parabolic':'مكافئ','Circular arc':'قوس دائري','Semi-elliptical':'نصف إهليلجي',
'Arch preview':'معاينة القوس','A = left springing, B = right springing, C = crown. Units: kN, m. Analysis by Castigliano’s second theorem (least work).':'A = الركيزة اليسرى للقوس، B = الركيزة اليمنى، C = قمة القوس. الوحدات: كيلو نيوتن، متر. التحليل بنظرية كاستيليانو الثانية (أقل شغل).',
'Geometry and sections':'الهندسة والمقاطع','Span L (m)':'البحر L (م)','Rise f (m)':'ارتفاع القوس f (م)','EI of the arch (kN·m²)':'EI للقوس (كيلو نيوتن·م²)','Variation of I':'تغيّر عزم القصور I','Constant I':'I ثابت','I = Ic·sec φ (increases to the springings)':'I = Ic·sec φ (يزداد نحو الركائز)','Include axial deformation (N²/2EA)':'إدخال التشوه المحوري (N²/2EA)','EA of the arch (kN)':'EA للقوس (كيلو نيوتن)',
'Supports':'المساند','The arch rests on columns':'القوس مستند على أعمدة','Column height h (m)':'ارتفاع العمود h (م)','EI of the columns (kN·m²)':'EI للأعمدة (كيلو نيوتن·م²)','EA of the columns (kN)':'EA للأعمدة (كيلو نيوتن)','Column base':'قاعدة العمود','Fixed':'مثبّتة','Pinned':'مفصلية',
'Both springings are fixed (3 reactions each).':'الركيزتان مثبّتتان (3 ردود أفعال لكل منهما).','Both springings are pinned (2 reactions each).':'الركيزتان مفصليتان (ردّا فعل لكل منهما).','Right support is a roller (free to move horizontally)':'المسند الأيمن متدحرج (حر الحركة أفقياً)',
'The arch is rigidly connected to the column tops.':'القوس متصل بصلابة برؤوس الأعمدة.','The arch is hinged to the column tops (hinges at A and B).':'القوس مفصلي مع رؤوس الأعمدة (مفصلان عند A وB).','The columns store bending energy and take part in the least-work equations.':'تختزن الأعمدة طاقة الانحناء وتدخل في معادلات أقل شغل.','The arch is rigidly connected to the column tops. The columns store bending energy and take part in the least-work equations.':'القوس متصل بصلابة برؤوس الأعمدة. تختزن الأعمدة طاقة الانحناء وتدخل في معادلات أقل شغل.','The arch is hinged to the column tops (hinges at A and B). The columns store bending energy and take part in the least-work equations.':'القوس مفصلي مع رؤوس الأعمدة (مفصلان عند A وB). تختزن الأعمدة طاقة الانحناء وتدخل في معادلات أقل شغل.',
'Tie rod':'قضيب الشد (التربيط)','Tie rod between A and B (takes the thrust)':'قضيب شد بين A وB (يحمل الدفع الأفقي)','A tie needs hinged springings: choose a two-hinged or three-hinged arch.':'يحتاج قضيب الشد إلى ركيزتين مفصليتين: اختر قوساً ثنائي أو ثلاثي المفاصل.','With both supports pinned the tie rod carries no force. Use a roller at B so that the tie takes the thrust.':'عند تثبيت المسندين مفصلياً لا يحمل قضيب الشد قوة. استخدم مسنداً متدحرجاً عند B ليحمل القضيب الدفع الأفقي.',
'Loads':'الأحمال','Add load':'إضافة حمل','choose…':'اختر…','Uniform load on the horizontal projection':'حمل منتظم على المسقط الأفقي','Uniform load along the arch axis, e.g. self-weight':'حمل منتظم على طول محور القوس (مثل الوزن الذاتي)','Vertical point load':'حمل مركّز رأسي','Horizontal point load':'حمل مركّز أفقي','from x (m)':'من x (م)','to x (m)':'إلى x (م)','at x (m)':'عند x (م)','Positions x are measured from the left springing along the span. Loads act on the arch.':'تقاس المواضع x من الركيزة اليسرى على طول البحر. تؤثر الأحمال على القوس.',
'Displacement by Castigliano (dummy load)':'الإزاحة بطريقة كاستيليانو (الحمل الوهمي)','Point at x (m)':'النقطة عند x (م)','The vertical and horizontal displacements of this point are found from δ = ∂U/∂Q.':'تُحسب الإزاحتان الرأسية والأفقية لهذه النقطة من δ = ∂U/∂Q.','Numerical integration':'التكامل العددي','Elements along the arch':'عدد العناصر على طول القوس',
'Redundant':'المجهول الزائد','Meaning':'المعنى','Quantity':'الكمية','Where':'الموضع','Value':'القيمة','Unit':'الوحدة','Station':'المقطع','Direction':'الاتجاه','Displacement':'الإزاحة','Check':'الفحص','Reactions':'ردود الأفعال','Critical values':'القيم الحرجة','Checks':'الفحوصات','Internal forces at stations':'القوى الداخلية عند المقاطع',
'Maximum sagging moment (kN·m)':'أقصى عزم موجب (كيلو نيوتن·م)','Maximum hogging moment (kN·m)':'أقصى عزم سالب (كيلو نيوتن·م)','Maximum compression (kN)':'أقصى ضغط (كيلو نيوتن)','Maximum tension (kN)':'أقصى شد (كيلو نيوتن)','Maximum |shear| (kN)':'أقصى |قص| (كيلو نيوتن)',
'Vertical (downward +)':'رأسية (للأسفل +)','Horizontal (to the right +)':'أفقية (لليمين +)','Least-work equations  ∂U/∂Xi = 0':'معادلات أقل شغل  ∂U/∂Xi = 0','Arch geometry, supports and loads':'هندسة القوس والمساند والأحمال','Bending moment M (kN·m), drawn on the tension side (sagging positive)':'عزم الانحناء M (كيلو نيوتن·م)، مرسوم على جهة الشد (الموجب = سفلي)','Axial force N (kN), tension positive':'القوة المحورية N (كيلو نيوتن)، الشد موجب','Shear force V (kN)':'قوة القص V (كيلو نيوتن)',
'Arch (Castigliano’s second theorem)':'قوس (نظرية كاستيليانو الثانية)'});
})();
