/* STRUXA — unit systems.
   The analysis engine is dimensionally consistent, so it runs directly in the units chosen here
   (length, force, temperature).  Everything the user sees (labels, tables, diagrams, reports) is
   written with the canonical SI text (kN, m, kN·m, kN/m, kN/m², mm, °C) and rewritten by UNITS.lab();
   stored numbers are converted when the unit system is changed.                                   */
(function () {
'use strict';
var LEN = { mm: 0.001, cm: 0.01, m: 1, 'in': 0.0254, ft: 0.3048 };                 /* metres per unit   */
var FRC = { N: 0.001, kN: 1, MN: 1000, lb: 0.0044482216152605, kip: 4.4482216152605 }; /* kN per unit     */
var TMP = { C: 1, F: 1 / 1.8 };                                                       /* °C per degree     */
var AR_F = { N: 'نيوتن', kN: 'كيلو نيوتن', MN: 'ميغا نيوتن', lb: 'رطل', kip: 'كيب' };
var AR_L = { mm: 'مم', cm: 'سم', m: 'م', 'in': 'بوصة', ft: 'قدم' };
var AR_LF = { mm: 'مليمتر', cm: 'سنتيمتر', m: 'متر', 'in': 'بوصة', ft: 'قدم' };
var AR_T = { C: '°م', F: '°ف' };
var PRESETS = [
  ['SI — kN, m, °C', { len: 'm', frc: 'kN', tmp: 'C' }],
  ['SI — N, mm, °C', { len: 'mm', frc: 'N', tmp: 'C' }],
  ['SI — kN, cm, °C', { len: 'cm', frc: 'kN', tmp: 'C' }],
  ['SI — MN, m, °C', { len: 'm', frc: 'MN', tmp: 'C' }],
  ['US — kip, ft, °F', { len: 'ft', frc: 'kip', tmp: 'F' }],
  ['US — kip, in, °F', { len: 'in', frc: 'kip', tmp: 'F' }],
  ['US — lb, ft, °F', { len: 'ft', frc: 'lb', tmp: 'F' }],
  ['US — lb, in, °F', { len: 'in', frc: 'lb', tmp: 'F' }]
];
var U = { LEN: LEN, FRC: FRC, u: { len: 'm', frc: 'kN', tmp: 'C' }, PRESETS: PRESETS };
var KEY = 'struxa-units';

function recalc() {
  var u = U.u, imp = (u.len === 'in' || u.len === 'ft');
  U.small = imp ? 'in' : 'mm';                    /* small length unit: section sizes, truss deformations */
  U.secM = imp ? 0.0254 : 0.001;                  /* metres per small unit                               */
  U.secF = U.secM / LEN[u.len];                   /* length units per small unit  (h[mm]*secF = h[m])    */
  U.sf = LEN[u.len] / U.secM;                     /* small units per length unit  (m → mm = 1000)        */
  U.isSI = (u.len === 'm' && u.frc === 'kN' && u.tmp === 'C');
  U.tU = u.tmp === 'F' ? '°F' : '°C';
}
U.recalc = recalc; recalc();

/* ---------- numbers ---------- */
function rnd(v) { return +(+v).toPrecision(9); }
/* factors from unit set a to unit set b */
function fac(a, b) {
  var fl = LEN[a.len] / LEN[b.len], ff = FRC[a.frc] / FRC[b.frc];
  var sm = function (x) { return (x.len === 'in' || x.len === 'ft') ? 0.0254 : 0.001; };
  return { l: fl, f: ff, M: ff * fl, w: ff / fl, q: ff / (fl * fl), ei: ff * fl * fl,
           sec: sm(a) / sm(b), dT: TMP[a.tmp] / TMP[b.tmp], al: TMP[b.tmp] / TMP[a.tmp] };
}
U.fac = fac;
/* default (SI) number → current units.  kind: l length, f force, q stress/area load, w line load, M moment, al alpha, dT delta T */
U.dv = function (kind, v) {
  var f = fac({ len: 'm', frc: 'kN', tmp: 'C' }, U.u);
  return rnd(v * ({ l: f.l, f: f.f, q: f.q, w: f.w, M: f.M, al: f.al, dT: f.dT, ei: f.ei })[kind]);
};
/* value → text in the form  "200 000"  */
U.grp = function (v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };

/* ---------- label rewriting ---------- */
function tokens() {
  var u = U.u, L = u.len, F = u.frc, S = U.small;
  return { L: L, F: F, S: S, T: U.tU };
}
function labEn(s) {
  var t = tokens(), P = [], k = 0;
  function hold(txt) { P.push(txt); return '\uE000' + (P.length - 1) + '\uE001'; }
  s = s.replace(/200 000 kN/g, function () { return U.grp(U.dv('f', 200000)) + ' kN'; });
  s = s.replace(/kN·m²/g, function () { return hold(t.F + '·' + t.L + '²'); })
       .replace(/kN·m(?![A-Za-z²])/g, function () { return hold(t.F + '·' + t.L); })
       .replace(/kN\/m²/g, function () { return hold(t.F + '/' + t.L + '²'); })
       .replace(/kN\/mm/g, function () { return hold(t.F + '/' + t.S); })
       .replace(/kN\/m(?![A-Za-z²])/g, function () { return hold(t.F + '/' + t.L); })
       .replace(/kN(?![A-Za-z])/g, function () { return hold(t.F); })
       .replace(/(^|[^A-Za-z])m⁴/g, function (_, p) { return p + hold(t.L + '⁴'); })
       .replace(/(^|[^A-Za-z])m²/g, function (_, p) { return p + hold(t.L + '²'); })
       .replace(/(^|[^A-Za-z])mm(?![A-Za-z])/g, function (_, p) { return p + hold(t.S); })
       .replace(/°C/g, function () { return hold(t.T); })
       .replace(/(^|[\s(\/])m(?![A-Za-z0-9_²³⁴])(?! \+ r)(?! members?)/g, function (_, p) { return p + hold(t.L); });
  return s.replace(/\uE000(\d+)\uE001/g, function (_, i) { return P[+i]; });
}
function labAr(s) {
  var u = U.u, F = AR_F[u.frc], L = AR_L[u.len], S = U.small === 'in' ? AR_L['in'] : AR_L.mm, T = AR_T[u.tmp], P = [];
  function hold(txt) { P.push(txt); return '\uE000' + (P.length - 1) + '\uE001'; }
  s = s.replace(/كيلو نيوتن·م²/g, function () { return hold(F + '·' + L + '²'); })
       .replace(/كيلو نيوتن·م/g, function () { return hold(F + '·' + L); })
       .replace(/كيلو نيوتن\/م²/g, function () { return hold(F + '/' + L + '²'); })
       .replace(/كيلو نيوتن\/مم/g, function () { return hold(F + '/' + S); })
       .replace(/كيلو نيوتن\/م(?![\u0621-\u064A²])/g, function () { return hold(F + '/' + L); })
       .replace(/كيلو نيوتن، متر/g, function () { return hold(F + '، ' + AR_LF[u.len]); })
       .replace(/كيلو نيوتن/g, function () { return hold(F); })
       .replace(/°م/g, function () { return hold(T); })
       .replace(/(^|[\s(\/])مم(?![\u0621-\u064A])/g, function (_, p) { return p + hold(S); })
       .replace(/(^|[\s(\/])م([²⁴])/g, function (_, p, e) { return p + hold(L + e); })
       .replace(/(^|[\s(\/])م(?![\u0621-\u064A²⁴])/g, function (_, p) { return p + hold(L); });
  return s.replace(/\uE000(\d+)\uE001/g, function (_, i) { return P[+i]; });
}
/* s: text (English or already-translated Arabic).  Arabic strings may still contain English runtime fragments. */
U.lab = function (s, ar) {
  if (U.isSI || s == null) return s;
  s = String(s);
  if (!/kN|[0-9\s(\/]m(?![A-Za-z])|^m(?![A-Za-z])|mm|°C|m²|m⁴|كيلو|م|°/.test(s)) return s;
  s = labEn(s);
  return ar ? labAr(s) : s;
};
/* markup (SVG for the Word report): only the text between tags is rewritten */
U.svg = function (svg) {
  if (U.isSI) return svg;
  return String(svg).replace(/>([^<>]+)</g, function (_, t) { return '>' + labEn(t) + '<'; });
};

/* ---------- conversion of stored data ---------- */
function cv(o, k, f) {
  if (!o || o[k] === '' || o[k] == null) return;
  var v = +o[k]; if (!isFinite(v)) return; o[k] = rnd(v * f);
}
function convLoad(l, f, area) {
  var ln = area ? f.q : f.w;
  switch (l.type) {
    case 'udl': cv(l, 'w', ln); break;
    case 'part': cv(l, 'w', ln); cv(l, 's', f.l); cv(l, 'e', f.l); break;
    case 'trap': cv(l, 'w1', ln); cv(l, 'w2', ln); cv(l, 's', f.l); cv(l, 'e', f.l); break;
    case 'point': cv(l, 'P', f.f); cv(l, 'x', f.l); break;
    case 'moment': cv(l, 'M', f.M); cv(l, 'x', f.l); break;
  }
}
function convFrameLoad(l, f) {
  var k = l.kind;
  if (k === 'point') { cv(l, 'v', f.f); cv(l, 'pos', f.l); }
  else if (k === 'moment') { cv(l, 'v', f.M); cv(l, 'pos', f.l); }
  else { cv(l, 'v', f.w); cv(l, 'v2', f.w); if (k === 'part' || k === 'partial') { cv(l, 's', f.l); cv(l, 'e', f.l); } }
}
U.convItem = function (it, f) {
  var area = it.mod !== 'beam' && !!it.area;
  if (it.spans) {
    cv(it, 'bw', f.l); cv(it, 'h', f.sec); cv(it, 'E', f.q);
    (it.delta || []).forEach(function (d, i) { it.delta[i] = d === '' || d == null ? d : rnd(+d * f.l); });
    (it.cols || []).forEach(function (c) { cv(c, 'c1', f.sec); cv(c, 'c2', f.sec); cv(c, 'Hb', f.l); cv(c, 'Ha', f.l); });
    /* EI is "relative" unless the model needs a real stiffness (settlement or temperature) */
    var realB = (it.delta || []).some(function (d) { return +d; }) || it.spans.some(function (sp) { return +sp.T1 || +sp.T2; });
    it.spans.forEach(function (sp) {
      if (realB) cv(sp, 'EI', f.ei);
      cv(sp, 'L', f.l); cv(sp, 'T1', f.dT); cv(sp, 'T2', f.dT); cv(sp, 'h', f.l); cv(sp, 'al', f.al);
      (sp.loads || []).forEach(function (l) { convLoad(l, f, area); });
    });
  }
  if (it.fn) {
    it.fn.forEach(function (n) { cv(n, 'x', f.l); cv(n, 'y', f.l); cv(n, 'dx', f.l); cv(n, 'dy', f.l); cv(n, 'Fx', f.f); cv(n, 'Fy', f.f); cv(n, 'M', f.M); });
    var realF = it.fn.some(function (n) { return +n.dx || +n.dy; }) || (it.fm || []).some(function (m) { return +m.T1 || +m.T2 || +m.lf || +m.EA; });
    (it.fm || []).forEach(function (m) {
      if (realF) cv(m, 'EI', f.ei);
      cv(m, 'EA', f.f); cv(m, 'T1', f.dT); cv(m, 'T2', f.dT); cv(m, 'h', f.l); cv(m, 'alp', f.al); cv(m, 'lf', f.l);
      (m.loads || []).forEach(function (l) { convFrameLoad(l, f); });
    });
  }
  if (it.tn) {
    it.tn.forEach(function (n) { cv(n, 'x', f.l); cv(n, 'y', f.l); cv(n, 'dx', f.l); cv(n, 'dy', f.l); cv(n, 'dn', f.l); cv(n, 'Fx', f.f); cv(n, 'Fy', f.f); });
    (it.tm || []).forEach(function (m) { cv(m, 'EA', f.f); cv(m, 'dT', f.dT); cv(m, 'al', f.al); cv(m, 'lf', f.l); });
    cv(it, 'tgrid', f.l); it.tview = null;
  }
  if (it.ac) {
    var a = it.ac;
    ['L', 'f', 'hc', 'xq'].forEach(function (k) { cv(a, k, f.l); });
    ['EI', 'cEI'].forEach(function (k) { cv(a, k, f.ei); });
    ['EA', 'tieEA', 'cEA'].forEach(function (k) { cv(a, k, f.f); });
    (a.loads || []).forEach(function (l) {
      if (l.type === 'udlh' || l.type === 'udls') { cv(l, 'w', f.w); cv(l, 'a', f.l); cv(l, 'b', f.l); }
      else if (l.type === 'P') { cv(l, 'P', f.f); cv(l, 'x', f.l); }
      else if (l.type === 'H') { cv(l, 'Q', f.f); cv(l, 'x', f.l); }
      else if (l.type === 'Mc') { cv(l, 'M', f.M); cv(l, 'x', f.l); }
    });
  }
};
function convDC(f) { var D = window.APP && APP.dc; if (!D) return; cv(D, 'c1', f.sec); cv(D, 'c2', f.sec); cv(D, 'Hb', f.l); cv(D, 'Ha', f.l); }

/* switch the whole application to another unit set */
U.set = function (nu, quiet) {
  var a = Object.assign({}, U.u), b = Object.assign({}, U.u, nu);
  if (a.len === b.len && a.frc === b.frc && a.tmp === b.tmp) { U.render(); return; }
  var f = fac(a, b);
  try { ((window.APP && APP.items) || []).forEach(function (it) { U.convItem(it, f); }); convDC(f); } catch (e) { console.error(e); }
  U.u = b; recalc();
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) {}
  if (quiet) return;
  U.render();
  if (window.I18N && I18N.refresh) I18N.refresh();
  if (typeof window.sel === 'function' && window.APP) { window.sel(APP.act); }
  if (window.I18N && I18N.refresh) I18N.refresh();
};

/* ---------- user interface: unit bar ---------- */
function lang() { return (window.I18N && I18N.lang === 'ar') ? 'ar' : 'en'; }
var TXT = {
  en: { units: 'Units', preset: 'System', len: 'Length', frc: 'Force', tmp: 'Temperature', note: 'Values you have entered are converted when you change the units.' },
  ar: { units: 'الوحدات', preset: 'النظام', len: 'الطول', frc: 'القوة', tmp: 'درجة الحرارة', note: 'تُحوَّل القيم التي أدخلتها تلقائياً عند تغيير الوحدات.' }
};
function opts(map, cur, names) {
  return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + (names ? names[k] : k) + '</option>'; }).join('');
}
U.render = function () {
  var el = document.getElementById('unitbar'); if (!el) return;
  var l = lang(), T = TXT[l], u = U.u, pi = -1;
  PRESETS.forEach(function (p, i) { if (p[1].len === u.len && p[1].frc === u.frc && p[1].tmp === u.tmp) pi = i; });
  var ar = l === 'ar';
  el.setAttribute('data-noi18n', '1');
  el.innerHTML = '<b>' + T.units + '</b>' +
    '<label>' + T.preset + '<select id="u-pre" aria-label="' + T.preset + '">' + (pi < 0 ? '<option value="-1" selected>—</option>' : '') +
      PRESETS.map(function (p, i) { return '<option value="' + i + '"' + (i === pi ? ' selected' : '') + '>' + p[0] + '</option>'; }).join('') + '</select></label>' +
    '<label>' + T.len + '<select id="u-len">' + opts(LEN, u.len, ar ? AR_L : null) + '</select></label>' +
    '<label>' + T.frc + '<select id="u-frc">' + opts(FRC, u.frc, ar ? AR_F : null) + '</select></label>' +
    '<label>' + T.tmp + '<select id="u-tmp">' + opts(TMP, u.tmp, ar ? AR_T : { C: '°C', F: '°F' }) + '</select></label>' +
    '<span class="un">' + T.note + '</span>';
  document.getElementById('u-pre').onchange = function () { var p = PRESETS[+this.value]; if (p) U.set(p[1]); };
  ['len', 'frc', 'tmp'].forEach(function (k) {
    document.getElementById('u-' + k).onchange = function () { var o = {}; o[k] = this.value; U.set(o); };
  });
};

/* ---------- start-up: hook into the other modules ---------- */
U.boot = function () {
  var stored = null;
  try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (window.I18N) {
    I18N.unit = function (s) { return U.lab(s, I18N.lang === 'ar'); };
    if (I18N.add) I18N.add({
      'Concentrated Moment': 'عزم مركّز', 'Concentrated moment': 'عزم مركّز',
      'Counter-clockwise ↺': 'عكس عقارب الساعة ↺', 'Clockwise ↻': 'مع عقارب الساعة ↻',
      'M (kN·m)': 'M (كيلو نيوتن·م)', 'M (kN·m, ↺ +)': 'M (كيلو نيوتن·م، ↺ موجب)',
      'Concentrated moment (kN·m, counter-clockwise +)': 'عزم مركّز (كيلو نيوتن·م، عكس عقارب الساعة +)',
      'Position (m, empty = middle)': 'الموضع (م، فارغ = المنتصف)'
    });
    if (I18N.onChange) I18N.onChange(function () { U.render(); });
  }
  /* defaults created while a non-SI unit set is active must be converted from SI */
  var toActive = function (it, part) {
    if (U.isSI) return;
    var f = fac({ len: 'm', frc: 'kN', tmp: 'C' }, U.u), tmp = {};
    if (part === 'ac') tmp.ac = it.ac;
    else if (part === 'fn') { tmp.fn = it.fn; tmp.fm = it.fm.map(function (m) { return { loads: m.loads }; }); }   /* member defaults already use UNITS.dv */
    else if (part === 'tn') { tmp.tn = it.tn; tmp.tm = it.tm; }
    U.convItem(tmp, f);
    if (part === 'tn') it.tview = null;
  };
  if (window.ARCH && ARCH.initArch) {
    var ia = ARCH.initArch;
    ARCH.initArch = function (it) { var had = !!it.ac; ia(it); if (!had) toActive(it, 'ac'); };
  }
  if (typeof window.initFrame === 'function') {
    var iF = window.initFrame;
    window.initFrame = function (it) { var had = !!it.fn; iF(it); if (!had) toActive(it, 'fn'); };
  }
  if (typeof window.initTruss === 'function') {
    var iT = window.initTruss;
    window.initTruss = function (it) { var had = !!it.tn; iT(it); if (!had) toActive(it, 'tn'); };
  }
  if (typeof window.mkItem === 'function') {
    var mk = window.mkItem;
    window.mkItem = function (mod, src) {
      var b = mk(mod, src);
      if (!src && !U.isSI && b.spans) b.h = (U.small === 'in' ? 10 : 250);
      return b;
    };
  }
  if (typeof window.example === 'function') {
    var ex = window.example;
    window.example = function () {
      var m = APP.s && APP.s.mod; ex();
      if (!U.isSI && m !== 'arch' && m !== 'truss' && APP.s && APP.s.spans) {
        var f = fac({ len: 'm', frc: 'kN', tmp: 'C' }, U.u), keepH = APP.s.h;
        U.convItem(APP.s, f); APP.s.h = keepH; if (typeof window.draw === 'function') window.draw();
      }
    };
  }
  /* start in the stored unit system (the initial example was created in SI) */
  U.render();
  if (stored && (stored.len !== 'm' || stored.frc !== 'kN' || stored.tmp !== 'C') && LEN[stored.len] && FRC[stored.frc] && TMP[stored.tmp]) {
    U.set(stored);
  } else if (window.I18N && I18N.refresh) I18N.refresh();
};
window.UNITS = U;
})();
