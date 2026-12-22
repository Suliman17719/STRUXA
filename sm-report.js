/* STRUXA — Word report of the matrix stiffness method for continuous beams and general plane frames,
   in the layout of the truss report: analytical model → member stiffness matrices (code numbers) → structure stiffness matrix →
   load vector → joint displacements → member end forces → support reactions → shear / moment → equilibrium check. */
(function(){
'use strict';
const R=window.RPT;if(!R)return;
const{sig,fn,cl,grp,par,matBox,exprRow,para,geo,T_,AR,boxLab}=R;
const MN='−';

/* ---------------------------------------------------------------- figures */
function supDraw(x,y,sup){if(sup=='fixed')return`<rect x="${x-9}" y="${y-9}" width="18" height="18" fill="#6B4226" opacity=".55"/>`;
 if(sup=='pinned')return`<polygon points="${x},${y} ${x-11},${y+18} ${x+11},${y+18}" fill="#999" stroke="#000"/>`;
 if(sup=='roller_x')return`<polygon points="${x},${y} ${x-11},${y+15} ${x+11},${y+15}" fill="#999" stroke="#000"/><circle cx="${x-5}" cy="${y+20}" r="3.6" fill="#fff" stroke="#000"/><circle cx="${x+5}" cy="${y+20}" r="3.6" fill="#fff" stroke="#000"/>`;
 if(sup=='roller_y')return`<polygon points="${x},${y} ${x-15},${y-11} ${x-15},${y+11}" fill="#999" stroke="#000"/><circle cx="${x-20}" cy="${y-5}" r="3.6" fill="#fff" stroke="#000"/><circle cx="${x-20}" cy="${y+5}" r="3.6" fill="#fff" stroke="#000"/>`;return''}
window.smModelSvg=function(P,sm){const ns=P.nodes,used=ns.map((_,q)=>q).filter(q=>sm.used[q]),g=geo(P,used,95,520),{sx,sy,H}=g;
 let s=`<svg viewBox="0 0 900 ${H}" xmlns="http://www.w3.org/2000/svg" style="background:#fff;font-family:Arial,sans-serif">`;
 P.mem.forEach((m,i)=>{const a=ns[m.i],b=ns[m.j],ax=sx(a.x),ay=sy(a.y),bx=sx(b.x),by=sy(b.y);s+=`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#000" stroke-width="2.6"/>`;
  const t=.7,px=ax+(bx-ax)*t,py=ay+(by-ay)*t,an=Math.atan2(by-ay,bx-ax);s+=`<polygon points="${(px+7*Math.cos(an)).toFixed(1)},${(py+7*Math.sin(an)).toFixed(1)} ${(px-5*Math.cos(an)+4*Math.sin(an)).toFixed(1)},${(py-5*Math.sin(an)-4*Math.cos(an)).toFixed(1)} ${(px-5*Math.cos(an)-4*Math.sin(an)).toFixed(1)},${(py-5*Math.sin(an)+4*Math.cos(an)).toFixed(1)}" fill="#000"/>`+boxLab(ax+(bx-ax)*.42,ay+(by-ay)*.42,String(i+1),'#000');
  if(m.hi)s+=`<circle cx="${(ax+(bx-ax)*.06).toFixed(1)}" cy="${(ay+(by-ay)*.06).toFixed(1)}" r="4.5" fill="#fff" stroke="#000" stroke-width="1.6"/>`;if(m.hj)s+=`<circle cx="${(ax+(bx-ax)*.94).toFixed(1)}" cy="${(ay+(by-ay)*.94).toFixed(1)}" r="4.5" fill="#fff" stroke="#000" stroke-width="1.6"/>`});
 used.forEach(q=>{const n=ns[q];s+=supDraw(sx(n.x),sy(n.y),n.sup||'free')});
 /* coordinates: blue = free, grey = restrained */
 used.forEach(q=>{const n=ns[q],x=sx(n.x),y=sy(n.y),nd=sm.nd;for(let k=0;k<nd;k++){const sl=nd*q+k,c=sm.code[sl];if(!c)continue;const free=c<=sm.nf,col=free?'#1F5FBF':'#8a8a8a',isRot=k==nd-1,isV=sm.beam?k==0:k==1;
   if(isRot){s+=`<path d="M${(x-24).toFixed(1)} ${(y-4).toFixed(1)}A24 24 0 0 1 ${(x-4).toFixed(1)} ${(y-24).toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.8"/>`+AR(x-8,y-24,x-2,y-24.4,col,1.6)+T_(x-34,y-26,String(c),col,'middle',700,12)}
   else if(isV)s+=AR(x+12,y-14,x+12,y-44,col,1.8)+T_(x+22,y-46,String(c),col,'start',700,12);
   else s+=AR(x+14,y+12,x+44,y+12,col,1.8)+T_(x+52,y+16,String(c),col,'start',700,12)}});
 used.forEach(q=>{const n=ns[q],x=sx(n.x),y=sy(n.y);s+=`<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="#000" stroke-width="1.6"/><text x="${x}" y="${y+4}" font-size="11" text-anchor="middle" font-weight="600" fill="#000">${q+1}</text>`});
 return s+'</svg>'};
window.smImages=function(o){const P=o.P,r=o.r,m=[window.smModelSvg(P,o.sm)];
 if(o.kind=='beam')m.push(loadSvg(r),svg(r,'v'),svg(r,'m'));else m.push(...['s','m','v','n'].map(q=>frameSvg(P,q,r)));return m};

/* ---------------------------------------------------------------- the report */
window.buildReportSM=function(o,I){
 const sm=o.sm,P=o.P,r=o.r,e=o.e,beam=sm.beam,B=[],nodes=P.nodes,mems=P.mem,nf=sm.nf,Nd=sm.Nd,nd=sm.nd,nn=nodes.length;
 const H=t=>B.push(['h1',t]),H2=t=>B.push(['h2',t]),PP=t=>B.push(['p',t]),TB=(h,rs)=>B.push(['tbl',h,rs]),RAW=x=>B.push(['raw',x]),RP=(parts,o_)=>RAW(para(parts,o_));
 const freeC=Array.from({length:nf},(_,i)=>i+1),resC=Array.from({length:Nd-nf},(_,i)=>nf+i+1);
 const desc=c=>{const sl=sm.ord[c-1],q=(sl/nd)|0,k=sl%nd;return beam?(k==0?`vertical displacement of joint ${q+1}`:`rotation of joint ${q+1}`):['horizontal translation','vertical translation','rotation'][k]+` of joint ${q+1}`};
 const mat=A=>{const m0=Math.max(1e-300,...A.flat().map(Math.abs));return A.map(rw=>rw.map(v=>fn(v,5,m0)))};
 const vecMat=(v,lab)=>matBox(v.map(x=>[fn(x,5,Math.max(1e-300,...v.map(Math.abs)))]),{rowLab:lab});
 const dl=beam?['v_{A}','θ_{A}','v_{B}','θ_{B}']:['u_{A}','v_{A}','θ_{A}','u_{B}','v_{B}','θ_{B}'],ql=beam?['V_{A}','M_{A}','V_{B}','M_{B}']:['N_{A}','V_{A}','M_{A}','N_{B}','V_{B}','M_{B}'];
 const sc=Math.max(1,...nodes.map(n=>Math.abs(+n.Fx||0)+Math.abs(+n.Fy||0)),...sm.Pa.map(Math.abs));
 const hasTh=mems.some(m=>m.kT),hasE0=!beam&&mems.some(m=>m.e0);
 /* 1 */
 H('1. General Information');
 TB(['Item','Value'],[['Project',I.PROJECT_NAME],['Client',I.CLIENT],['Engineer',I.ENGINEER],['Date',I.DATE],['Structural system',beam?'Continuous beam':'General plane frame'],['Method of analysis','Matrix stiffness method (direct stiffness method)'],['Joints / members',sm.used.filter(Boolean).length+' / '+mems.length],['Coordinates: free / restrained',nf+' / '+(Nd-nf)],['Degrees of freedom per joint',beam?'2 (vertical displacement v, rotation θ)':'3 (u, v, θ) with axial deformation'],['Units','kN, m, kN·m (consistent units; EI and EA in kN·m² and kN)']]);
 PP('Sign convention: x to the right and y upward. Joint displacements u (→), v (↑) and rotations θ (counter-clockwise) are positive; joint loads and reactions are positive in +x, +y and counter-clockwise. Member forces refer to the local axes (x′ from the start joint to the end joint, y′ = left normal): N is positive along x′ on the member end, V along y′, M counter-clockwise; the axial force in the member is tension when N at the start joint is negative. Bending moment is positive when it causes tension at the face −n (sagging for a left-to-right horizontal member). Support settlement is positive downward.');
 /* 2 */
 H('2. Problem Data');
 TB(['Joint','x (m)','y (m)','Support','Prescribed displacement'],nodes.map((n,q)=>sm.used[q]?[q+1,sig(n.x,6),sig(n.y,6),n.sup||'free',(n.sup&&n.sup!='free'&&((+n.dx||0)||(+n.dy||0)))?'dx = '+sig(+n.dx||0,5)+' m, dy (down) = '+sig(+n.dy||0,5)+' m':'—']:null).filter(Boolean));
 TB(['Member','Joints (start → end)','L (m)','EI (kN·m²)'].concat(beam?[]:['EA (kN)','Hinges']),mems.map((m,i)=>[i+1,(m.i+1)+' → '+(m.j+1),sig(m.L,6),grp(m.EI)].concat(beam?[]:[+m.EA>0?grp(m.EA):'axially rigid: '+sig(smEA(m),6),(m.hi?'start ':'')+(m.hj?'end':'')||'—'])));
 const lrows=[];mems.forEach((m,i)=>(m.draw||[]).forEach(d=>lrows.push([i+1,d.mom?'Concentrated moment':d.pt?'Point load':'Distributed load',d.mom?'M = '+sig(Math.abs(d.C),5)+' kN·m ('+(d.C>0?'counter-clockwise':'clockwise')+') at '+sig(d.a,5)+' m':d.pt?'P = '+sig(d.w1,5)+' kN at '+sig(d.a,5)+' m':'w = '+sig(d.w1,5)+(d.w1!=d.w2?' → '+sig(d.w2,5):'')+' kN/m on ['+sig(d.a,5)+', '+sig(d.b,5)+'] m',d.mom?(d.C>0?'↺':'↻'):'direction ('+sig(d.D[0],3)+', '+sig(d.D[1],3)+')'])));
 TB(['Member','Load','Values','Direction'],lrows.length?lrows:[['—','No member loads','','']]);
 const nl=nodes.map((n,q)=>[q+1,sig(+n.Fx||0,5),sig(+n.Fy||0,5),sig(+n.M||0,5)]).filter(x=>x.slice(1).some(v=>v!='0'));if(nl.length)TB(['Joint','Fx → (kN)','Fy ↑ (kN)','M ↺ (kN·m)'],nl);
 if(hasTh||hasE0){PP('Temperature and lack of fit: κ_{T} = α(ΔT_{−n} − ΔT_{+n})/h is the free curvature (bending of the member) and e_{0} = α·ΔT_{mean}·L + δ the free elongation. They produce the fixed-end forces listed in section 4.');
  TB(['Member','ΔT −n (°C)','ΔT +n (°C)','h (m)','α (×10⁻⁶/°C)','δ (m)','e₀ (m)','κ_T (1/m)'],mems.map((m,i)=>[i+1,sig(+m.T1||0,4),sig(+m.T2||0,4),sig(+m.h||0,4),sig(+(m.alp==null?12:m.alp),4),sig(+m.lf||0,4),sig(m.e0||0,5),sig(m.kT||0,5)]))}
 /* 3 */
 H('3. Analytical Model');B.push(['img',1]);
 PP('(a) Analytical model: member numbers in boxes (arrow = start → end), joint numbers in circles, hinges as small open circles, and the coordinate (code) numbers: blue = free coordinates, grey = restrained coordinates.');
 PP(nf?`The structure has ${nf} free coordinate${nf==1?'':'s'}: `+freeC.map(c=>`d${c} = ${desc(c)}`).join('; ')+`. The ${Nd-nf} restrained coordinate${Nd-nf==1?'':'s'}, numbered ${nf+1} through ${Nd}, correspond to the support reactions.`:`All ${Nd} coordinates are restrained.`);
 if(sm.dead.some(Boolean))PP('The rotation of a joint at which every member is hinged has no stiffness and is not a coordinate of the system.');
 /* 4 */
 H('4. Member Stiffness Matrices and Fixed-End Forces');
 PP(beam?'Each member (horizontal, from its start joint A to its end joint B) has the local stiffness matrix k below; for a member of this type the local and global axes coincide, so K = k.':'Each member has the local stiffness matrix k below (local axes x′ along the member and y′ along its left normal). The global matrix is K = Tᵀ k T, where T transforms the global joint displacements to the local axes; its rows and columns carry the code numbers of the member coordinates.');
 const kform=beam?[['12EI/L^{3}','6EI/L^{2}','−12EI/L^{3}','6EI/L^{2}'],['6EI/L^{2}','4EI/L','−6EI/L^{2}','2EI/L'],['−12EI/L^{3}','−6EI/L^{2}','12EI/L^{3}','−6EI/L^{2}'],['6EI/L^{2}','2EI/L','−6EI/L^{2}','4EI/L']]:
  [['EA/L','0','0','−EA/L','0','0'],['0','12EI/L^{3}','6EI/L^{2}','0','−12EI/L^{3}','6EI/L^{2}'],['0','6EI/L^{2}','4EI/L','0','−6EI/L^{2}','2EI/L'],['−EA/L','0','0','EA/L','0','0'],['0','−12EI/L^{3}','−6EI/L^{2}','0','12EI/L^{3}','−6EI/L^{2}'],['0','6EI/L^{2}','2EI/L','0','−6EI/L^{2}','4EI/L']];
 RAW(exprRow([{txt:'k ='},{xml:matBox(kform,{colLab:dl,rowLab:dl})}]));
 PP('Fixed-end forces Q_{f} are the end forces acting on the member when both its ends are fixed: V_{fA} = (Σ moments of the loads about B + FEM_{A} + FEM_{B})/L, V_{fB} = W − V_{fA}; the load fixed-end moments FEM are completed by the temperature moments +EI·κ_T (start) and −EI·κ_T (end)'+(beam?'.':'; axially, N_{fA} = −(share of the axial loads) + (EA/L)·e_{0} and N_{fB} = −(share) − (EA/L)·e_{0}.')+' The equivalent joint loads are P_{eq} = −Σ F_{g}, where F_{g} = Tᵀ Q_{f} (F_{g} = Q_{f} for a beam).');
 sm.el.forEach(en=>{const m=en.m,L=m.L,EI=m.EI,EA=smEA(m),c=m.t[0],s_=m.t[1],a=nodes[m.i],b=nodes[m.j];
  RP([[`Member ${en.mi+1}`,{b:1}],` (joint ${m.i+1} → joint ${m.j+1}): L = ${sig(L,6)} m; cosθ = ${sig(cl(c,1),5)}, sinθ = ${sig(cl(s_,1),5)}; EI = ${grp(EI)} kN·m²${beam?'':'; EA = '+sig(EA,6)+' kN'+(+m.EA>0?'':' (axially rigid: 10⁶EI/L²)')}`],{after:40,keep:1});
  RP(`${beam?'':`EA/L = ${sig(EA/L,6)};  `}12EI/L³ = ${sig(12*EI/L**3,6)};  6EI/L² = ${sig(6*EI/L**2,6)};  4EI/L = ${sig(4*EI/L,6)};  2EI/L = ${sig(2*EI/L,6)}`,{after:40,keep:1});
  if(en.C.length)RP(`The member has a hinge at its ${en.C.map(i=>i==2?'start':'end').join(' and ')}: the rotation of that end is eliminated by static condensation (k′ = k_{rr} − k_{rc} k_{cc}^{−1} k_{cr}, Q_{f}′ = Q_{f,r} − k_{rc} k_{cc}^{−1} Q_{f,c}), so the end moment is zero.`,{after:40,keep:1});
  const lab=dl,qlb=ql;RAW(exprRow([{txt:`k_{${en.mi+1}} =`},{xml:matBox(mat(en.kl),{colLab:lab,rowLab:lab})}]));
  const ff=en.ff;
  RP(`Fixed-end moments: FEM_{A} = ${sig(ff.fab,6)} kN·m, FEM_{B} = ${sig(ff.fba,6)} kN·m${m.kT?` (including ±EI·κ_T = ±${sig(m.EI*m.kT,6)})`:''};  V_{fA} = ${sig(ff.RA,6)} kN, V_{fB} = ${sig(ff.RB,6)} kN${beam?'':`;  N_{fA} = ${sig(-ff.xa+ff.ae,6)} kN, N_{fB} = ${sig(-ff.xb-ff.ae,6)} kN`}`,{after:40,keep:1});
  RAW(exprRow([{txt:`Q_{f,${en.mi+1}} =`},{xml:vecMat(en.Ff,qlb)},{txt:'(kN, kN·m)'}]));
  if(!beam){const Tt=en.T;RAW(exprRow([{txt:'T ='},{xml:matBox(Tt.map(rw=>rw.map(x=>fn(x,5,1))))},{txt:`K_{${en.mi+1}} = Tᵀ k T =`},{xml:matBox(mat(en.kg),{colLab:en.idx,rowLab:en.idx})}]))}
  else RAW(exprRow([{txt:`K_{${en.mi+1}} = k_{${en.mi+1}} (code numbers):`},{xml:matBox(mat(en.kg),{colLab:en.idx,rowLab:en.idx})}]))});
 /* 5 */
 H('5. Structure Stiffness Matrix');
 if(nf){PP('The elements of each K are stored in the structure stiffness matrix S by means of the member code numbers; elements of restrained coordinates go to the partitions S_{fr}, S_{rf}, S_{rr}. The part S_{ff} (free coordinates) is:');
  const S_=mat(sm.Kff),mc=9;for(let t0=0;t0<nf;t0+=mc){const cols=freeC.slice(t0,t0+mc);if(nf>mc)PP(`Columns ${cols[0]} to ${cols[cols.length-1]}:`);RAW(exprRow([{txt:t0==0?'S_{ff} =':''},{xml:matBox(S_.map(rw=>rw.slice(t0,t0+mc)),{colLab:cols,rowLab:freeC})}]))}}
 else PP('There are no free coordinates.');
 /* 6 */
 H('6. Load Vector'+(sm.hasDr?' and Prescribed Displacements':''));
 PP('P_{a} are the joint loads applied directly; P_{eq} = −Σ F_{g} are the equivalent joint loads of the member loads'+(hasTh||hasE0?', temperature and lack of fit':'')+'. The load vector of the free coordinates is P = P_{a} + P_{eq}.');
 if(nf)RAW(exprRow([{txt:'P_{a} ='},{xml:vecMat(sm.free.map(sl=>sm.Pa[sl]),freeC)},{txt:'  P_{eq} ='},{xml:vecMat(sm.free.map(sl=>sm.Pq[sl]),freeC)},{txt:'  P ='},{xml:vecMat(sm.Pf,freeC)}]));
 if(sm.hasDr){PP(`Prescribed displacements (support settlements) of the restrained coordinates ${nf+1}–${Nd}:`);RAW(exprRow([{txt:'d_{r} ='},{xml:vecMat(sm.Dr,resC)},{txt:'m'}]))}
 /* 7 */
 H('7. Joint Displacements');
 if(!nf)PP('There are no free coordinates; all joint displacements are prescribed.');
 else{PP(sm.hasDr?'S_{ff} d_{f} = P_{f} − S_{fr} d_{r}   ⇒   d_{f} = S_{ff}^{−1}(P_{f} − S_{fr} d_{r}),    R = S_{rf} d_{f} + S_{rr} d_{r} − P_{r}':'S d = P   ⇒   d = S^{−1} P,    R = S_{rf} d − P_{r}');
  if(sm.hasDr)RAW(exprRow([{txt:'P_{f} − S_{fr} d_{r} ='},{xml:vecMat(sm.rhs,freeC)}]));
  PP(`The ${nf} simultaneous equations are solved by Gauss–Jordan elimination with pivoting. Joint displacements (translations in m, rotations in rad):`);
  RAW(exprRow([{txt:'d ='},{xml:vecMat(sm.Df,freeC)},{txt:'  Ans.'}]));
  const t1=mmv(sm.Kff,sm.Df),t2=mmv(sm.Kfr,sm.Dr),chk=t1.map((v,i)=>cl(v+t2[i],Math.max(1e-300,...sm.Pf.map(Math.abs),...t1.map(Math.abs))));
  PP('Check: S_{ff} d_{f} + S_{fr} d_{r} compared with P_{f}:');RAW(exprRow([{xml:vecMat(chk,freeC)},{txt:'='},{xml:vecMat(sm.Pf,freeC)},{txt:'= P_{f}   Checks'}]))}
 TB(['Joint','Support'].concat(beam?['v (m)','θ (rad)']:['u (m)','v (m)','θ (rad)']),nodes.map((n,q)=>sm.used[q]?[q+1,n.sup||'free'].concat(beam?[sig(sm.D[2*q],5),isNaN(sm.theta[q])?'—':sig(sm.D[2*q+1],5)]:[sig(sm.D[3*q],5),sig(sm.D[3*q+1],5),isNaN(sm.theta[q])?'—':sig(sm.D[3*q+2],5)]):null).filter(Boolean));
 /* 8 */
 H('8. Member End Displacements and End Forces');
 PP((beam?'':'For each member: v = global displacements of its ends (from d and the prescribed displacements, through the code numbers); u = T v; ')+'Q = k u + Q_{f}'+(beam?' (v: displacements of the ends; they are already in the local axes)':'')+'. N, V, M act on the member ends; the axial force of a member is tension when N_{A} < 0.');
 sm.el.forEach(en=>{const m=en.m,Q=en.Q,qs=Math.max(1e-300,...Q.map(Math.abs));
  RP([[`Member ${en.mi+1}`,{b:1}],` (code numbers ${en.idx.join(', ')})`],{after:40,keep:1});
  const vs=Math.max(1e-300,...en.dg.map(Math.abs));
  RAW(exprRow([{txt:'v ='},{xml:matBox(en.dg.map(x=>[fn(x,5,vs)]),{rowLab:en.idx})}].concat(beam?[]:[{txt:'→ u = T v ='},{xml:matBox(en.ul.map(x=>[fn(x,5,vs)]))}]).concat([{txt:'Q = k u + Q_{f} ='},{xml:matBox(Q.map(x=>[fn(x,5,Math.max(qs*1e-9,1e-12))]),{rowLab:ql})},{txt:'kN, kN·m'}])))});
 /* 9 */
 H('9. Support Reactions');
 PP('R = S_{rf} d_{f} + S_{rr} d_{r} − P_{r}, where P_{r} = P_{a} + P_{eq} at the restrained coordinates:');
 if(Nd-nf)RAW(exprRow([{txt:'R ='},{xml:vecMat(sm.Rr,resC)},{txt:'kN, kN·m   Ans.'}]));
 TB(['Joint','Support','Rx (kN →)','Ry (kN ↑)','Reaction moment (kN·m ↺)'],nodes.map((n,q)=>sm.used[q]&&(n.sup||'free')!='free'?[q+1,n.sup,sig(cl(sm.reac[q][0],sc),5),sig(cl(sm.reac[q][1],sc),5),SUPR[n.sup][2]?sig(cl(sm.rmom[q],sc*10),5):'—']:null).filter(Boolean));
 /* 10 */
 H('10. Shear Force and Bending Moment');
 PP('With the end forces Q the internal forces follow from statics of each member: V(x) = V_{A} − ∫w dx − ΣP, M(x) = −M_{A} + V_{A}·x − Σ∫w(s)(x − s)ds (x measured from the start of the member, bending moment positive when it causes tension at the face −n)'+(beam?'.':'; N(x) = −N_{A} − ∫t dx.'));
 r.mem.forEach((m,i)=>{H2('Member '+(i+1));const ex=memExt(m);TB(beam?['x (m)','V left (kN)','V right (kN)','M (kN·m)']:['x (m)','V left (kN)','V right (kN)','M (kN·m)','N (kN)'],ex.xs.map(x=>[sig(x,5),x==0?'—':sig(cl(m.sh(x,'left'),sc),5),sig(cl(m.sh(x,'right'),sc),5),sig(cl(m.M(x),sc*10),5)].concat(beam?[]:[sig(cl(m.N(x),sc),5)])));
  RP(`M_{max} = ${sig(ex.mx[0],5)} kN·m at x = ${sig(ex.mx[1],5)} m;   M_{min} = ${sig(ex.mn[0],5)} kN·m at x = ${sig(ex.mn[1],5)} m`)});
 /* 11 */
 H('11. Structural Diagrams');
 if(beam){B.push(['img',2],['img',3],['img',4]);PP('Loading, shear force diagram (yellow) and bending moment diagram (red, sagging plotted downward).')}
 else{B.push(['img',2],['img',3],['img',4],['img',5]);PP('Structure and loads, bending moment diagram (on the tension side), shear force diagram and axial force diagram (tension positive).')}
 /* 12 */
 H('12. Equilibrium Check');
 if(beam)TB(['Check','Relative residual','Limit'],[['Vertical forces',e.vr.toExponential(2),'1e-9'],['Moments about x = 0',e.mrr.toExponential(2),'1e-9'],['Joint moments',e.sj.toExponential(2),'1e-9'],['Member end moments vs bending moment',e.se.toExponential(2),'1e-9']]);
 else TB(['Check','Relative residual','Limit'],[['Σ forces (global)',e.fr.toExponential(2),'1e-9'],['Σ moments (global)',e.mr.toExponential(2),'1e-9'],['Joint force equilibrium',e.jf.toExponential(2),'1e-9']]);
 PP(e.ok?'All equilibrium checks passed.':'Equilibrium check FAILED — do not use these results.');
 /* 13 */
 H('13. Summary of Results');
 TB(['Member'].concat(beam?['V start','M start','V end','M end']:['N start','V start','M start','N end','V end','M end']),sm.el.map(en=>[en.mi+1,...en.Q.map(v=>sig(cl(v,sc*10),5))]));
 const allM=r.mem.map(m=>memExt(m)),mx=Math.max(...allM.map(x=>x.mx[0])),mn=Math.min(...allM.map(x=>x.mn[0]));
 TB(['Quantity','Value'],[['Maximum sagging moment (kN·m)',sig(mx,5)],['Maximum hogging moment (kN·m)',sig(mn,5)]]);
 return B};
})();
