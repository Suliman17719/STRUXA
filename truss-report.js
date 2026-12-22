/* STRUXA — Word report of the matrix stiffness method for plane trusses, in the layout of a textbook tutorial:
   analytical model → member stiffness matrices K (with code numbers) → structure stiffness matrix S → joint load vector P →
   joint displacements d → member end displacements and forces (v, T, u, Q, F) → support reactions R → equilibrium check.
   Units of the report: kN, m for geometry; stiffness in kN/mm and displacements in mm. */
(function(){
'use strict';
const esc=s=>UNITS.lab(String(s)).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const MN='−';
/* number with n significant digits, true minus sign, no trailing zeros */
const sig=(v,n=5)=>{if(!isFinite(v))return'—';if(v===0)return'0';const a=Math.abs(v),r=Number(a.toPrecision(n));let t=(r>=1e-4&&r<1e7)?String(r):r.toExponential(n-1).replace(/\.?0+e/,'e');return(v<0?MN:'')+t};
const cl=(v,sc)=>Math.abs(v)<=1e-9*Math.max(sc,1e-300)?0:v;
const fn=(v,n=5,sc=0)=>sig(cl(v,sc),n);
const grp=v=>Number(v).toLocaleString('en-US',{maximumFractionDigits:6});
const par=v=>v<0?'('+sig(v,6)+')':sig(v,6);

/* ---------------------------------------------------------------- WordprocessingML helpers */
const run=(t,o={})=>`<w:r><w:rPr>${o.b?'<w:b/>':''}${o.i?'<w:i/>':''}${o.col?`<w:color w:val="${o.col}"/>`:''}${o.sz?`<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>`:''}${o.va?`<w:vertAlign w:val="${o.va}"/>`:''}</w:rPr><w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
/* rich text: _{sub} and ^{sup} */
const rt=(s,o={})=>String(s).split(/(_\{[^}]*\}|\^\{[^}]*\})/).filter(x=>x!=='').map(x=>x.startsWith('_{')?run(x.slice(2,-1),Object.assign({},o,{va:'subscript'})):x.startsWith('^{')?run(x.slice(2,-1),Object.assign({},o,{va:'superscript'})):run(x,o)).join('');
const para=(parts,o={})=>`<w:p><w:pPr>${o.keep?'<w:keepNext/>':''}<w:spacing w:before="${o.before||0}" w:after="${o.after==null?100:o.after}"/>${o.jc?`<w:jc w:val="${o.jc}"/>`:''}</w:pPr>${(Array.isArray(parts)?parts:[parts]).map(p=>Array.isArray(p)?rt(p[0],p[1]):rt(p)).join('')}</w:p>`;
const SP='<w:p><w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr></w:p>';
const bd=o=>{const b=(n,k)=>k?`<w:${n} w:val="single" w:sz="6" w:space="0" w:color="000000"/>`:'';const x=b('top',o.t)+b('left',o.l)+b('bottom',o.b)+b('right',o.r);return x?`<w:tcBorders>${x}</w:tcBorders>`:''};
const tc=(inner,o={})=>`<w:tc><w:tcPr><w:tcW w:w="${o.w||0}" w:type="${o.w?'dxa':'auto'}"/>${bd(o)}${o.va?'<w:vAlign w:val="center"/>':''}</w:tcPr>${inner}</w:tc>`;
const cellP=(txt,o={})=>`<w:p><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="0"/><w:jc w:val="${o.jc||'right'}"/></w:pPr>${rt(txt,{sz:o.sz||17,i:o.i,col:o.col,b:o.b})}</w:p>`;
const vis=t=>String(t).replace(/[_^]\{|\}/g,'').length;
const tbl=(ws,rows)=>{const tot=ws.reduce((a,b)=>a+b,0);const x=`<w:tbl><w:tblPr><w:tblW w:w="${tot}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;const o=new String(x);o.w=tot;return o};
/* matrix in a box, code numbers above (colLab) and to the right (rowLab) in red italics */
function matBox(rows,o={}){const nr=rows.length,nc=rows[0].length,cl_=o.colLab,rl=o.rowLab,sz=o.sz||17,R=[];
 const cw=Array.from({length:nc},(_,j)=>Math.max(...rows.map(r=>vis(r[j])),cl_?vis(cl_[j]):0)*88+130),lw=rl?Math.max(...rl.map(vis))*80+110:0;
 if(cl_)R.push(`<w:tr>${cl_.map((t,j)=>tc(cellP(String(t),{jc:'center',sz:15,i:1,col:'C00000'}),{w:cw[j]})).join('')}${rl?tc(cellP('',{sz:15}),{w:lw}):''}</w:tr>`);
 rows.forEach((r,i)=>R.push(`<w:tr>${r.map((v,j)=>tc(cellP(String(v),{sz}),{w:cw[j],t:i==0,b:i==nr-1,l:j==0,r:j==nc-1})).join('')}${rl?tc(cellP(String(rl[i]),{jc:'left',sz:15,i:1,col:'C00000'}),{w:lw}):''}</w:tr>`));
 return tbl(rl?[...cw,lw]:cw,R)}
/* one-row layout: text and matrices side by side */
function exprRow(items){const ws=items.map(it=>it.xml?it.xml.w+90:Math.min(4200,vis(it.txt)*112+220)),cells=items.map((it,k)=>it.xml?tc(it.xml+'<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr></w:p>',{va:1,w:ws[k]}):tc(`<w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>${rt(it.txt,{sz:20})}</w:p>`,{va:1,w:ws[k]}));
 return tbl(ws,[`<w:tr>${cells.join('')}</w:tr>`])+SP}

/* ---------------------------------------------------------------- figures (SVG, 900 px wide) */
function geo(P,usedIdx,pad,hmax){const ns=P.nodes,xs=usedIdx.map(q=>ns[q].x),ys=usedIdx.map(q=>ns[q].y),x0=Math.min(...xs),y0=Math.min(...ys),bw=Math.max(...xs)-x0,bh=Math.max(...ys)-y0;
 const k=Math.min(bw>1e-9?(900-2*pad)/bw:1e9,bh>1e-9?(hmax-2*pad)/bh:1e9),H=Math.max(260,Math.round(bh*k+2*pad)),ox=(900-bw*k)/2,oy=(H-bh*k)/2;
 return{k,H,sx:x=>ox+(x-x0)*k,sy:y=>H-oy-(y-y0)*k}}
const T_=(x,y,t,c='currentColor',a='middle',w=600,sz=12)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${sz}" text-anchor="${a}" font-weight="${w}" fill="${c}" stroke="#fff" stroke-width="3" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
const AR=(a,b,c,d,col,w=2.2)=>{const an=Math.atan2(d-b,c-a);return`<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}" stroke="${col}" stroke-width="${w}"/><polygon points="${c.toFixed(1)},${d.toFixed(1)} ${(c-9*Math.cos(an-.4)).toFixed(1)},${(d-9*Math.sin(an-.4)).toFixed(1)} ${(c-9*Math.cos(an+.4)).toFixed(1)},${(d-9*Math.sin(an+.4)).toFixed(1)}" fill="${col}"/>`};
const boxLab=(x,y,t,col)=>{const w=Math.max(18,t.length*7+8);return`<rect x="${(x-w/2).toFixed(1)}" y="${(y-9).toFixed(1)}" width="${w}" height="18" rx="2" fill="#fff" stroke="${col}" stroke-width="1.2"/><text x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" font-size="11" text-anchor="middle" font-weight="600" fill="${col}">${t}</text>`};
const dirScreen=(M,q,c)=>{const rt_=M.rot[q];return rt_?(c==0?[rt_.c,-rt_.s]:[-rt_.s,-rt_.c]):(c==0?[1,0]:[0,-1])};

/* (a) analytical model: member numbers in boxes with direction arrows, joint numbers in circles, coordinate numbers */
window.trussModelSvg=function(P,r){const M=r.mx,ns=P.nodes,g=geo(P,M.usedIdx,95,520),{sx,sy,H}=g;let s=`<svg viewBox="0 0 900 ${H}" xmlns="http://www.w3.org/2000/svg" style="background:#fff;font-family:Arial,sans-serif">`;
 P.mem.forEach((m,i)=>{const a=ns[m.i],b=ns[m.j],ax=sx(a.x),ay=sy(a.y),bx=sx(b.x),by=sy(b.y);s+=`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#000" stroke-width="2.4"/>`;
  const t=.66,px=ax+(bx-ax)*t,py=ay+(by-ay)*t,an=Math.atan2(by-ay,bx-ax);s+=`<polygon points="${(px+7*Math.cos(an)).toFixed(1)},${(py+7*Math.sin(an)).toFixed(1)} ${(px-5*Math.cos(an)+4*Math.sin(an)).toFixed(1)},${(py-5*Math.sin(an)-4*Math.cos(an)).toFixed(1)} ${(px-5*Math.cos(an)-4*Math.sin(an)).toFixed(1)},${(py-5*Math.sin(an)+4*Math.cos(an)).toFixed(1)}" fill="#000"/>`;
  s+=boxLab(ax+(bx-ax)*.42,ay+(by-ay)*.42,String(i+1),'#000')});
 M.usedIdx.forEach(q=>{const n=ns[q];if(n.sup!='free'&&window.supSym)s+=supSym(sx(n.x),sy(n.y),n.sup,n.ang)});
 /* coordinate (degree-of-freedom) arrows: blue = free, grey = restrained */
 M.usedIdx.forEach(q=>{const n=ns[q],x=sx(n.x),y=sy(n.y);for(let c=0;c<2;c++){const slot=2*q+c,free=M.rv[slot]==null,col=free?'#1F5FBF':'#8a8a8a',d=dirScreen(M,q,c),pp=[-d[1],d[0]],ox=pp[0]*11,oy=pp[1]*11;
   s+=AR(x+ox+d[0]*14,y+oy+d[1]*14,x+ox+d[0]*40,y+oy+d[1]*40,col,1.8)+T_(x+ox+d[0]*52,y+oy+d[1]*52+4,String(M.code[slot]),col,'middle',700,12)}});
 /* loads */
 M.usedIdx.forEach(q=>{const n=ns[q],x=sx(n.x),y=sy(n.y);if(n.Fx)s+=AR(x-Math.sign(n.Fx)*62,y,x-Math.sign(n.Fx)*10,y,'#D62828',2.6)+T_(x-Math.sign(n.Fx)*62,y-7,sig(Math.abs(n.Fx),4)+' kN','#D62828',Math.sign(n.Fx)>0?'start':'end',600,12);
  if(n.Fy)s+=AR(x,y+Math.sign(n.Fy)*62,x,y+Math.sign(n.Fy)*10,'#D62828',2.6)+T_(x-8,y+Math.sign(n.Fy)*62+(n.Fy<0?-4:14),sig(Math.abs(n.Fy),4)+' kN','#D62828','end',600,12)});
 /* joints */
 M.usedIdx.forEach(q=>{const n=ns[q],x=sx(n.x),y=sy(n.y);s+=`<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="#000" stroke-width="1.6"/><text x="${x}" y="${y+4}" font-size="11" text-anchor="middle" font-weight="600" fill="#000">${q+1}</text>`});
 return s+'</svg>'};

/* (b) member axial forces (T/C) and support reactions */
window.trussResSvg=function(P,r){const M=r.mx,ns=P.nodes,nf=M.nf,g=geo(P,M.usedIdx,95,520),{sx,sy,H}=g,nmax=Math.max(1e-300,...r.N.map(Math.abs));let s=`<svg viewBox="0 0 900 ${H}" xmlns="http://www.w3.org/2000/svg" style="background:#fff;font-family:Arial,sans-serif">`;
 P.mem.forEach(m=>{const a=ns[m.i],b=ns[m.j];s+=`<line x1="${sx(a.x)}" y1="${sy(a.y)}" x2="${sx(b.x)}" y2="${sy(b.y)}" stroke="#000" stroke-width="2.4"/>`});
 M.usedIdx.forEach(q=>{const n=ns[q];if(n.sup!='free'&&window.supSym)s+=supSym(sx(n.x),sy(n.y),n.sup,n.ang)});
 P.mem.forEach((m,i)=>{const a=ns[m.i],b=ns[m.j],N=r.N[i],zero=Math.abs(N)<=1e-9*nmax,col=zero?'#888':N>0?'#1F5FBF':'#D62828';
  s+=boxLab(sx(a.x)+(sx(b.x)-sx(a.x))*.5,sy(a.y)+(sy(b.y)-sy(a.y))*.5,zero?'0':sig(Math.abs(N),4)+' '+(N>0?'T':'C'),col)});
 M.usedIdx.forEach(q=>{const n=ns[q],x=sx(n.x),y=sy(n.y);
  const arrowTo=(dx,dy,val)=>{const L=58,tx_=x-dx*L,ty_=y-dy*L;s+=AR(tx_,ty_,x-dx*8,y-dy*8,'#177a3c',2.4)+T_(tx_-dx*(dx?-0:0)+(dx?-dx*4:12),ty_+(dy?-dy*4:-6)+(dy?(dy>0?-2:14):0),sig(val,4)+' kN','#177a3c',dx?(dx>0?'end':'start'):'start',600,12)};
  const rot=M.rot[q];
  if(rot){const code=M.code[2*q];if(code>nf){const Re=M.Rr[code-nf-1];if(Math.abs(Re)>1e-9*nmax){const d=dirScreen(M,q,0),sg=Re>0?1:-1;s+=AR(x-d[0]*sg*58,y-d[1]*sg*58,x-d[0]*sg*8,y-d[1]*sg*8,'#177a3c',2.4)+T_(x-d[0]*sg*58,y-d[1]*sg*58-6,sig(Math.abs(Re),4)+' kN','#177a3c','middle',600,12)}}}
  else{const R=r.R[q];if(Math.abs(R[0])>1e-9*nmax){const sg=R[0]>0?1:-1;s+=AR(x-sg*58,y,x-sg*8,y,'#177a3c',2.4)+T_(x-sg*58,y-7,sig(Math.abs(R[0]),4)+' kN','#177a3c',sg>0?'end':'start',600,12)}
   if(Math.abs(R[1])>1e-9*nmax){const sg=R[1]>0?1:-1;s+=AR(x,y+sg*58,x,y+sg*8,'#177a3c',2.4)+T_(x+8,y+sg*58+(sg>0?14:-4),sig(Math.abs(R[1]),4)+' kN','#177a3c','start',600,12)}}});
 M.usedIdx.forEach(q=>{const n=ns[q],x=sx(n.x),y=sy(n.y);s+=`<circle cx="${x}" cy="${y}" r="4" fill="#000"/><text x="${x+9}" y="${y-9}" font-size="11" fill="#555">${q+1}</text>`});
 return s+'</svg>'};

/* ---------------------------------------------------------------- the report */
window.buildReportTrussMatrix=function(o,I){
 const r=o.r,P=o.P,M=r.mx,e=o.e,B=[],nodes=r.nodes,mems=P.mem,nf=M.nf,Nd=M.Nd,nn=nodes.length;
 const H=t=>B.push(['h1',t]),H2=t=>B.push(['h2',t]),PP=t=>B.push(['p',t]),TB=(h,rs)=>B.push(['tbl',h,rs]),RAW=x=>B.push(['raw',x]),RP=(parts,o_)=>RAW(para(parts,o_));
 const PkA=M.Pa?M.Pa.slice(nf):M.Pk;const slotOf=Array(Nd+1).fill(-1);M.code.forEach((c,sl)=>{if(c>0)slotOf[c]=sl});
 const jt=c=>slotOf[c]>>1,cp=c=>slotOf[c]&1;
 const freeC=Array.from({length:nf},(_,i)=>i+1),resC=Array.from({length:Nd-nf},(_,i)=>nf+i+1);
 const desc=c=>{const q=jt(c),k=cp(c);return M.rot[q]?`translation of joint ${q+1} along ${k==0?'e':'p'}`:`${k==0?'X':'Y'}-translation of joint ${q+1}`};
 const rotOf=q=>M.rot[q]?[[M.rot[q].c,M.rot[q].s],[-M.rot[q].s,M.rot[q].c]]:[[1,0],[0,1]];
 const mat=(A,sc)=>{const m0=Math.max(1e-300,...A.flat().map(Math.abs));return A.map(rw=>rw.map(v=>fn(v,5,m0)))};
 const vecMat=(v,lab,unit)=>matBox(v.map(x=>[fn(x,5,Math.max(1e-300,...v.map(Math.abs)))]),{rowLab:lab});
 const sc=Math.max(1,...nodes.map(n=>Math.abs(n.Fx)+Math.abs(n.Fy)));
 /* ---- 1. general information */
 H('1. General Information');
 TB(['Item','Value'],[['Project',I.PROJECT_NAME],['Client',I.CLIENT],['Engineer',I.ENGINEER],['Date',I.DATE],['Structural system','Plane truss (pin-jointed bars)'],['Method of analysis','Matrix stiffness method (direct stiffness method)'],['Joints / members / restrained coordinates',M.nu+' / '+mems.length+' / '+M.nr],['Degrees of freedom (unknown joint displacements)',nf],['Static indeterminacy m + r − 2j',r.ds+(r.ds==0?' (determinate)':r.ds>0?' (indeterminate)':'')],['Units','Lengths and loads in m and kN; stiffness in kN/mm; displacements in mm']]);
 PP('Sign convention: global X to the right and Y upward; joint loads and reactions are positive in +X and +Y; axial force is positive in tension (T) and negative in compression (C); the prescribed settlement dy is positive downward.');
 /* ---- 2. problem data */
 H('2. Problem Data');
 TB(['Joint','X (m)','Y (m)','Support','Prescribed displacement'],M.usedIdx.map(q=>{const n=nodes[q],rv=[M.rv[2*q],M.rv[2*q+1]];const txt=n.sup=='free'?'—':n.sup=='roller_angle'?'restrained along '+sig(n.ang,5)+'°: '+sig(n.dn*UNITS.sf,5)+' mm':'dX = '+sig((rv[0]||0)*UNITS.sf,5)+' mm, dY = '+sig((rv[1]||0)*UNITS.sf,5)+' mm';return[q+1,sig(n.x,6),sig(n.y,6),n.sup=='roller_angle'?'inclined roller':n.sup,txt]}));
 TB(['Member','Joints (begin → end)','L (m)','EA (kN)'],mems.map((m,i)=>[i+1,(m.i+1)+' → '+(m.j+1),sig(m.L,6),grp(m.EA)]));
 if(M.hasE0){PP('Temperature change and lack of fit: each member has a free elongation e_{0} = α ΔT L + δ (ΔT positive = temperature rise, δ positive = member fabricated too long). If the member were free it would just change its length by e_{0}; connected to the truss it carries the axial force N = (EA/L)(actual elongation − e_{0}).');
  TB(['Member','ΔT (°C)','α (×10⁻⁶/°C)','δ (mm)','e₀ (mm)','(EA/L)·e₀ (kN)'],mems.map((m,i)=>[i+1,sig(m.dT,5),sig(m.al,5),sig(m.lf*UNITS.sf,5),sig(m.e0*UNITS.sf,5),sig(m.EA/m.L*m.e0,5)]))}
 const ld=M.usedIdx.map(q=>[q+1,sig(nodes[q].Fx,6),sig(nodes[q].Fy,6)]).filter(x=>x[1]!='0'||x[2]!='0');
 TB(['Joint','Fx → (kN)','Fy ↑ (kN)'],ld.length?ld:[['—','No joint loads','']]);
 /* ---- 3. analytical model */
 H('3. Analytical Model');
 B.push(['img',1]);
 PP('(a) Analytical model: member numbers in boxes (arrow = beginning → end), joint numbers in circles, global coordinate numbers shown by blue (degrees of freedom) and grey (restrained) arrows. Applied loads are in red.');
 if(nf){PP(`The truss has ${nf} degree${nf==1?'':'s'} of freedom: `+freeC.map(c=>`d${c} = ${desc(c)}`).join('; ')+`. The remaining ${Nd-nf} coordinate${Nd-nf==1?'':'s'}, numbered ${nf+1} through ${Nd}, are restrained (they correspond to the support reactions).`)}
 else PP(`The truss has no degrees of freedom: all ${Nd} coordinates, numbered 1 through ${Nd}, are restrained by the supports.`);
 if(M.hasRot)PP('At a joint with an inclined roller the two coordinates are measured along e (the restrained direction of the roller) and p (perpendicular to e, free), so that the restraint coincides with a coordinate axis.');
 /* ---- 4. structure stiffness matrix */
 H('4. Structure Stiffness Matrix');
 PP('For every member, L = √[(Xe − Xb)² + (Ye − Yb)²], cosθ = (Xe − Xb)/L, sinθ = (Ye − Yb)/L, and the global stiffness matrix is K = (EA/L)[cos²θ, cosθ sinθ, −cos²θ, −cosθ sinθ; …].');
 mems.forEach((m,i)=>{const km=M.km[i],a=nodes[m.i],b=nodes[m.j],kk=m.EA/(m.L*UNITS.sf);
  RP([[`Member ${i+1}`,{b:1}],` (joint ${m.i+1} → joint ${m.j+1}): L = √[(${par(b.x)} − ${par(a.x)})² + (${par(b.y)} − ${par(a.y)})²] = ${sig(m.L,6)} m; cosθ = ${sig(b.x-a.x,6)}∕${sig(m.L,6)} = ${sig(cl(m.t[0],1),5)}; sinθ = ${sig(b.y-a.y,6)}∕${sig(m.L,6)} = ${sig(cl(m.t[1],1),5)}`],{after:40,keep:1});
  RP(`EA/L = (${grp(m.EA)}) / ((${sig(m.L,6)})(${UNITS.grp(UNITS.sf)})) = ${sig(kk,5)} kN/mm`,{after:60,keep:1});
  if(km.rot){const gl=km.sx.map(x=>M.gl[x]);RP(`K_{${i+1}} in the global x–y axes (rows and columns: ${gl.join(', ')}):`,{after:30,keep:1});RAW(exprRow([{txt:`K_{${i+1}} =`},{xml:matBox(mat(km.kg.map(r_=>r_.map(v=>v/UNITS.sf))),{colLab:gl,rowLab:gl})},{txt:'kN/mm'}]));
   RP(`Transformed to the joint axes (K′ = Λ K Λᵀ), with the member code numbers:`,{after:30,keep:1})}
  RAW(exprRow([{txt:`K_{${i+1}} =`},{xml:matBox(mat(km.kr.map(r_=>r_.map(v=>v/UNITS.sf))),{colLab:km.idx,rowLab:km.idx})},{txt:'kN/mm'}]))});
 /* assembled S */
 if(nf){PP('The elements of each K are stored in S by means of the member code numbers (written above and to the right of K); elements associated with restrained coordinates are ignored. The assembled structure stiffness matrix is:');
  const S=M.Kff.map(r_=>r_.map(v=>v/UNITS.sf)),mc=9;
  for(let t0=0;t0<nf;t0+=mc){const cols=freeC.slice(t0,t0+mc);if(nf>mc)PP(`Columns ${cols[0]} to ${cols[cols.length-1]}:`);
   RAW(exprRow([{txt:t0==0?'S =':''},{xml:matBox(mat(S).map(r_=>r_.slice(t0,t0+mc)),{colLab:cols,rowLab:freeC})},{txt:t0+mc>=nf?'kN/mm':''}]))}}
 /* ---- 5. loads, prescribed displacements */
 H(M.hasDr?'5. Joint Load Vector and Prescribed Displacements':'5. Joint Load Vector');
 if(M.hasE0){PP('Each member with e_{0} ≠ 0 contributes equivalent joint loads: −(EA/L) e_{0} (cosθ, sinθ) at its beginning joint and +(EA/L) e_{0} (cosθ, sinθ) at its end joint. The joint load vector is P = P_{a} + P_{0}, where P_{a} are the applied loads.');
  if(nf)RAW(exprRow([{txt:'P_{a} ='},{xml:vecMat(freeC.map(c=>M.Pa[c-1]),freeC)},{txt:'kN   P_{0} ='},{xml:vecMat(freeC.map(c=>M.P0[c-1]),freeC)},{txt:'kN'}]))}
 if(nf){PP('By comparing the loads on the truss with the global coordinates of the analytical model (positive in +X, +Y): '+freeC.map((c,i)=>`P${c} = ${sig(M.Pf[i],6)} kN`).join(', ')+'.');
  RAW(exprRow([{txt:'P ='},{xml:vecMat(M.Pf,freeC)},{txt:'kN'}]))}
 if(M.hasDr){PP(`The restrained coordinates are not all zero: coordinates ${resC[0]} to ${Nd} carry the prescribed displacements (support settlements).`);
  RAW(exprRow([{txt:'d_{r} ='},{xml:vecMat(M.Dr.map(v=>v*UNITS.sf),resC)},{txt:'mm'}]))}
 if(resC.some((c,i)=>Math.abs(PkA[i])>1e-12)){PP('Applied loads at the restrained coordinates (they go directly into the supports): '+resC.map((c,i)=>Math.abs(PkA[i])>1e-12?`P${c} = ${sig(PkA[i],6)} kN`:null).filter(Boolean).join(', ')+'.')}
 /* ---- 6. joint displacements */
 H('6. Joint Displacements');
 const d=M.Df.map(v=>v*UNITS.sf);
 if(!nf)PP('There are no free coordinates; all joint displacements are prescribed by the supports.');
 else{
  if(M.hasDr){
   PP('Because a support displacement is prescribed, the structure stiffness relationship is partitioned into free (f) and restrained (r) coordinates:');
   RP('P_{f} = S_{ff} d_{f} + S_{fr} d_{r}   ⇒   d_{f} = S_{ff}^{−1}(P_{f} − S_{fr} d_{r});      R = S_{rf} d_{f} + S_{rr} d_{r}',{jc:'center'});
   const Sfr=M.Kfr.map(r_=>r_.map(v=>v/UNITS.sf));
   RAW(exprRow([{txt:'S_{ff} ='},{xml:matBox(mat(M.Kff.map(r_=>r_.map(v=>v/UNITS.sf))),{colLab:freeC,rowLab:freeC})},{txt:'kN/mm'}]));
   const mc=8;for(let t0=0;t0<Sfr[0].length;t0+=mc){const cols=resC.slice(t0,t0+mc);RAW(exprRow([{txt:t0==0?`S_{fr} (rows 1–${nf}; columns ${nf+1}–${Nd}) =`:'  '},{xml:matBox(mat(Sfr).map(r_=>r_.slice(t0,t0+mc)),{colLab:cols,rowLab:freeC})},{txt:t0+mc>=Sfr[0].length?'kN/mm':''}]))}
   const sd=M.Kfr.map((row,i)=>row.reduce((s,v,k)=>s+v*M.Dr[k],0));
   PP('S_fr d_r = {'+sd.map(v=>fn(v,5,sc)).join(', ')+'}ᵀ kN, hence the equations for the free coordinates are S_ff d_f = P_f − S_fr d_r:');
   if(nf<=6)RAW(exprRow([{xml:matBox(mat(M.Kff.map(r_=>r_.map(v=>v/UNITS.sf))),{colLab:freeC})},{xml:matBox(freeC.map(c=>['d_{'+c+'}']))},{txt:'='},{xml:vecMat(M.rhs,freeC)},{txt:'kN'}]))}
  else{
   PP('Substituting P and S into the structure stiffness relationship, P = S d:');
   if(nf<=6)RAW(exprRow([{xml:vecMat(M.Pf,freeC)},{txt:'='},{xml:matBox(mat(M.Kff.map(r_=>r_.map(v=>v/UNITS.sf))),{colLab:freeC})},{xml:matBox(freeC.map(c=>['d_{'+c+'}']))},{txt:'kN  =  kN/mm × mm'}]));
   else PP(`The ${nf} simultaneous equations S d = P are solved by Gauss–Jordan elimination with pivoting.`)}
  PP('Solving these equations, we determine the joint displacements:');
  RAW(exprRow([{txt:'d ='},{xml:vecMat(d,freeC)},{txt:'mm   Ans.'}]));
  const t1=M.Kff.map(row=>row.reduce((s,v,k)=>s+v*M.Df[k],0)),t2=M.Kfr.map(row=>row.reduce((s,v,k)=>s+v*M.Dr[k],0)),csc=Math.max(1e-300,...t1.map(Math.abs),...t2.map(Math.abs),...M.Pf.map(Math.abs)),chk=t1.map((v,i)=>cl(v+t2[i],csc));
  PP(M.hasDr?'Check: S_ff d_f + S_fr d_r is compared with P_f:':'To check the solution, d is substituted back into the structure stiffness relationship:');
  RAW(exprRow([{txt:M.hasDr?'S_{ff} d + S_{fr} d_{r} =':'S d ='},{xml:vecMat(chk,freeC)},{txt:'='},{xml:vecMat(M.Pf,freeC)},{txt:'= P_{f}   Checks'}]))}
 /* ---- 7. member end displacements and forces */
 H('7. Member End Displacements and End Forces');
 PP((M.hasE0?'Q_{f} = (EA/L) e_{0} [1, 0, −1, 0]ᵀ are the fixed-end forces of the free elongation e_{0}, so Q = k u + Q_{f}. ':'')+'For each member: v is obtained from d (and from the prescribed support displacements) by means of the member code numbers; u = T v; Q = k u; F = Tᵀ Q. The axial force equals Q3 (= −Q1); positive = tension (T), negative = compression (C).');
 const Rasm=Array(Nd-nf).fill(0);let nmaxF=1e-300;
 mems.forEach((m,i)=>{const km=M.km[i],c=m.t[0],s_=m.t[1],kk=m.EA/(m.L*UNITS.sf),dg=[r.d[2*m.i]*UNITS.sf,r.d[2*m.i+1]*UNITS.sf,r.d[2*m.j]*UNITS.sf,r.d[2*m.j+1]*UNITS.sf];
  const Tm=[[c,s_,0,0],[-s_,c,0,0],[0,0,c,s_],[0,0,-s_,c]],u=Tm.map(row=>row.reduce((a,v,k)=>a+v*dg[k],0)),Q=[kk*(u[0]-u[2])+kk*m.e0*UNITS.sf,0,kk*(u[2]-u[0])-kk*m.e0*UNITS.sf,0],F=[c*Q[0]-s_*Q[1],s_*Q[0]+c*Q[1],c*Q[2]-s_*Q[3],s_*Q[2]+c*Q[3]];
  const lab=km.rot?km.sx.map(x=>M.gl[x]):km.idx,vsc=Math.max(1e-300,...dg.map(Math.abs));
  RP([[`Member ${i+1}`,{b:1}],` (code numbers ${km.idx.join(', ')}; EA/L = ${sig(kk,5)} kN/mm; cosθ = ${sig(cl(c,1),5)}, sinθ = ${sig(cl(s_,1),5)})`],{after:50,keep:1});
  RAW(exprRow([{txt:'v ='},{xml:matBox(dg.map(x=>[fn(x,5,vsc)]),{rowLab:lab})},{txt:'mm   T ='},{xml:matBox(Tm.map(rw=>rw.map(x=>fn(x,5,1))))},{txt:'→ u = T v ='},{xml:matBox(u.map(x=>[fn(x,5,vsc)]))},{txt:'mm'}]));
  RAW(exprRow([{txt:M.hasE0?'Q = k u + Q_{f} =':'Q = k u ='},{xml:matBox(Q.map(x=>[fn(x,5,sc*10)]))},{txt:'kN   F = T^{T} Q ='},{xml:matBox(F.map(x=>[fn(x,5,sc*10)]))},{txt:'kN'}]));
  const ax=Q[2],zero=Math.abs(ax)<=1e-9*Math.max(1,...r.N.map(Math.abs));
  RP([['Axial force in member '+(i+1)+' = '],[zero?'0 kN (zero-force member)':sig(Math.abs(ax),4)+' kN ('+(ax>0?'T':'C')+')',{b:1}]],{after:140});
  nmaxF=Math.max(nmaxF,Math.abs(ax));
  /* contribution to the support reaction vector (in the joint axes) */
  const Fj=[0,1].flatMap(k=>{const q=k==0?m.i:m.j,Rq=rotOf(q),fx=F[2*k],fy=F[2*k+1];return[Rq[0][0]*fx+Rq[0][1]*fy,Rq[1][0]*fx+Rq[1][1]*fy]});
  km.idx.forEach((cd,a)=>{if(cd>nf)Rasm[cd-nf-1]+=Fj[a]})});
 /* ---- 8. support reactions */
 H('8. Support Reactions');
 const Rv=Rasm.map((v,k)=>v-PkA[k]);
 PP('The pertinent elements of each member’s global end-force vector F are stored in the support reaction vector R using the member code numbers (restrained coordinates)'+(resC.some((c,i)=>Math.abs(PkA[i])>1e-12)?', and the loads applied directly at the supports are subtracted (R = ΣF − P_r)':'')+':');
 if(Nd-nf)RAW(exprRow([{txt:'R ='},{xml:vecMat(Rv,resC)},{txt:'kN   Ans.'}]));
 PP(M.usedIdx.filter(q=>nodes[q].sup!='free').map(q=>{const R=r.R[q];return M.rot[q]?`joint ${q+1}: R(e) = ${sig(M.Rr[M.code[2*q]-nf-1],4)} kN (RX = ${sig(cl(R[0],sc),4)} kN, RY = ${sig(cl(R[1],sc),4)} kN)`:`joint ${q+1}: RX = ${sig(cl(R[0],sc),4)} kN, RY = ${sig(cl(R[1],sc),4)} kN`}).join('; ')+'.');
 B.push(['img',2]);
 PP('(b) Member axial forces (T = tension, C = compression) and support reactions.');
 /* ---- 9. equilibrium check */
 H('9. Equilibrium Check');
 PP('Applying the equations of equilibrium to the free body of the entire truss (moments about the origin of the global axes, with X and Y in m):');
 const ok=v=>Math.abs(v)<=1e-9*sc*10;
 RP([`ΣF_{X} = ${ok(e.sx)?'0':sig(e.sx,3)} kN ✓      ΣF_{Y} = ${ok(e.sy)?'0':sig(e.sy,3)} kN ✓      ΣM = ${ok(e.sm)?'0':sig(e.sm,3)} kN·m ✓      `,['Checks',{b:1}]]);
 if(!ld.length||ld[0][0]=='—')PP('There are no applied loads, so the reactions alone must be in equilibrium.');
 /* ---- 10. summary */
 H('10. Summary of Results');
 TB(['Joint','u_x (mm)','u_y (mm)'],M.usedIdx.map(q=>[q+1,sig(r.d[2*q]*UNITS.sf,5),sig(r.d[2*q+1]*UNITS.sf,5)]));
 TB(['Member','Joints','L (m)','Axial force N (kN)','Type'],mems.map((m,i)=>{const N=r.N[i],z=Math.abs(N)<=1e-9*Math.max(nmaxF,1e-300);return[i+1,(m.i+1)+' → '+(m.j+1),sig(m.L,5),z?'0':sig(N,5),z?'Zero force':N>0?'Tension':'Compression']}));
 TB(['Joint','Support','RX (kN)','RY (kN)'],M.usedIdx.filter(q=>nodes[q].sup!='free').map(q=>[q+1,nodes[q].sup=='roller_angle'?'inclined roller':nodes[q].sup,sig(cl(r.R[q][0],sc),5),sig(cl(r.R[q][1],sc),5)]));
 return B};
window.RPT={sig,fn,cl,grp,par,esc,matBox,exprRow,para,rt,geo,T_,AR,boxLab,run,tbl};
})();
