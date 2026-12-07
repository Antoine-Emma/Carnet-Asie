// Carnet d'Asie : animation 2D d'Antoine et Emma, version module pour Stewdio.
const MOD = {};
/* Carnet d'Asie : Antoine et Emma qui marchent, animation 2D vectorielle (SVG), boucle de 60 s.
   Usage : const a = Balade2D(svgElement); a.render(t) (t en secondes), a.play(), a.pause(). */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const DUR = 60, FPS = 24, NF = DUR * FPS;

  // ------------------------------------------------------------------ couleurs
  const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mixc = (a, b, f) => toHex(hx(a).map((v, i) => v + (hx(b)[i] - v) * f));
  const light = (c, f) => mixc(c, '#ffffff', f);
  const dark = (c, f) => mixc(c, '#1a0f0a', f);

  // ------------------------------------------------------------------ outils SVG
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  const G = (parent, attrs) => el('g', attrs || {}, parent);
  const P = (parent, d, fill, extra) => el('path', Object.assign({ d, fill }, extra || {}), parent);
  function tf(n, x, y, r, sx, sy) {
    n.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(r || 0).toFixed(2)})` + (sx !== undefined ? ` scale(${sx.toFixed(3)} ${(sy === undefined ? sx : sy).toFixed(3)})` : ''));
  }
  // capsule effilée qui part de (0,0) vers le bas : rayon a en haut, b en bas
  const limb = (L, a, b, bb, bf, p) => {
    p = p || 0.35;
    return `M ${-a} 0 C ${-a - bb} ${L * p} ${-b - bb * 0.7} ${L * (p + 0.3)} ${-b} ${L} A ${b} ${b} 0 0 0 ${b} ${L} C ${b + bf * 0.6} ${L * (p + 0.3)} ${a + bf} ${L * p} ${a} 0 A ${a} ${a} 0 0 0 ${-a} 0 Z`;
  };
  const cap = (L, a, b) => `M ${-a} 0 L ${-b} ${L} A ${b} ${b} 0 0 0 ${b} ${L} L ${a} 0 A ${a} ${a} 0 0 0 ${-a} 0 Z`;

  let DEFS, UID = 0;
  const gradCache = {};
  function lin(base, dir) { // dégradé latéral : volume doux, lumière venant de la gauche
    const key = base + (dir || 'h');
    if (gradCache[key]) return gradCache[key];
    const id = 'bd' + (++UID);
    const g = el('linearGradient', dir === 'v' ? { id, x1: 0, y1: 0, x2: 0, y2: 1 } : { id, x1: 0, y1: 0, x2: 1, y2: 0 }, DEFS);
    el('stop', { offset: 0, 'stop-color': light(base, 0.16) }, g);
    el('stop', { offset: 0.45, 'stop-color': base }, g);
    el('stop', { offset: 1, 'stop-color': dark(base, 0.22) }, g);
    return (gradCache[key] = `url(#${id})`);
  }
  function rad(base, cx, cy) {
    const key = base + 'r' + cx + cy;
    if (gradCache[key]) return gradCache[key];
    const id = 'bd' + (++UID);
    const g = el('radialGradient', { id, cx: cx || 0.38, cy: cy || 0.35, r: 0.75 }, DEFS);
    el('stop', { offset: 0, 'stop-color': light(base, 0.14) }, g);
    el('stop', { offset: 0.55, 'stop-color': base }, g);
    el('stop', { offset: 1, 'stop-color': dark(base, 0.18) }, g);
    return (gradCache[key] = `url(#${id})`);
  }
  const line = c => ({ stroke: dark(c, 0.42), 'stroke-width': 1.4, 'stroke-linejoin': 'round', 'stroke-opacity': 0.55 });
  const shape = (parent, d, c, grad) => P(parent, d, grad || lin(c), line(c));

  function pattern(id, w, h, bg, draw) {
    const p = el('pattern', { id, width: w, height: h, patternUnits: 'userSpaceOnUse' }, DEFS);
    el('rect', { width: w, height: h, fill: bg }, p);
    draw(p);
    return `url(#${id})`;
  }

  // ------------------------------------------------------------------ animation : temps, marche, fenêtres
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const win = (t, a, b, r) => { r = r || 0.6; return sm((t - a) / r) * (1 - sm((t - (b - r)) / r)); };
  const mix = (a, b, w) => a + (b - a) * w;
  const STOPS = [[17.6, 29.4], [35.0, 53.4]];
  const walkW = t => { let w = 1; for (const [a, b] of STOPS) w = Math.min(w, 1 - win(t, a, b, 0.9)); return w; };
  const PH = new Float64Array(NF + 2);
  for (let f = 1; f <= NF + 1; f++) PH[f] = PH[f - 1] + walkW((f - 1) / FPS) / FPS;
  const TOTAL = PH[NF], CYC = Math.round(TOTAL / 1.05);
  function phase(t) {
    const x = ((t % DUR) + DUR) % DUR * FPS, i = Math.floor(x), f = x - i;
    return (PH[i] + (PH[i + 1] - PH[i]) * f) / TOTAL * CYC * 2 * Math.PI;
  }
  const W = (t, k, ph) => Math.sin(2 * Math.PI * k * t / 60 + (ph || 0));

  // ------------------------------------------------------------------ morceaux de corps
  function boot(parent, c, pre) {
    const b = c.boot, a = c.boot2;
    shape(parent, 'M -11 -26 L -12 2 L 12 2 L 12 -26 Q 0 -30 -11 -26 Z', b);                       // tige
    P(parent, 'M -12 -27 Q 0 -33 13 -27 L 13 -22 Q 0 -27 -12 -22 Z', a);                              // col rembourré
    shape(parent, 'M -14 -6 Q -16 10 -10 13 L 40 13 Q 50 12 49 4 Q 46 -4 30 -6 Q 18 -9 12 -16 L -12 -14 Z', b); // pied
    P(parent, 'M 30 -5 Q 46 -3 49 4 Q 50 11 42 12 L 30 12 Z', a, { opacity: 0.95 });                 // pare-pierres
    P(parent, 'M -15 10 L 50 10 Q 53 13 50 17 L -14 17 Q -18 14 -15 10 Z', '#efe6d6');                // intercalaire
    P(parent, 'M -15 16 L 51 16 Q 53 21 49 23 L -13 23 Q -17 20 -15 16 Z', '#2a2522');               // semelle
    for (let i = 0; i < 8; i++) P(parent, `M ${-12 + i * 8} 22 l 3 4 l 3 -4 Z`, '#2a2522');             // crampons
    for (let i = 0; i < 4; i++) {                                                                       // lacets
      const x = 6 + i * 6, y = -18 + i * 4.5;
      el('line', { x1: x - 4, y1: y, x2: x + 4, y2: y + 3.5, stroke: '#f3eee4', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, parent);
      el('line', { x1: x - 4, y1: y + 3.5, x2: x + 4, y2: y, stroke: '#e3ddd2', 'stroke-width': 1.8, 'stroke-linecap': 'round' }, parent);
    }
    P(parent, 'M -12 -6 Q 10 -4 28 -6', 'none', { stroke: dark(b, 0.3), 'stroke-width': 1, opacity: 0.6 });
    P(parent, 'M -12 6 Q 14 9 44 6', 'none', { stroke: light(b, 0.3), 'stroke-width': 0.9, 'stroke-dasharray': '2 1.8', opacity: 0.8 });
    P(parent, 'M -9 -22 L -9 -2', 'none', { stroke: light(b, 0.3), 'stroke-width': 0.9, 'stroke-dasharray': '2 1.8', opacity: 0.7 });
    P(parent, 'M -14 -30 q -3 4 0 8', 'none', { stroke: a, 'stroke-width': 3, 'stroke-linecap': 'round' });
  }

  function hand(parent, c) {
    // 4 variantes : détendue, poing (tenir), montrer du doigt, V de la victoire
    const s = c.skin, H = {};
    H.relax = G(parent);
    shape(H.relax, 'M -7 0 Q -9 10 -7 17 Q -3 23 3 22 Q 8 20 8 12 L 7 0 Z', s, rad(s));
    shape(H.relax, 'M 5 3 Q 12 6 11 12 Q 9 14 6 11 Z', s, rad(s));
    P(H.relax, 'M -4 15 q 2 3 1 6 M 0 15 q 2 3 1 6 M 4 14 q 1 3 0 5', 'none', { stroke: dark(s, 0.35), 'stroke-width': 0.9, opacity: 0.55 });
    el('ellipse', { cx: 9.5, cy: 11.5, rx: 1.3, ry: 1, fill: light(s, 0.35) }, H.relax);
    H.fist = G(parent);
    shape(H.fist, 'M -8 0 Q -10 9 -7 14 Q -1 19 6 16 Q 10 12 8 4 L 7 0 Z', s, rad(s));
    P(H.fist, 'M -5 13 Q 0 15 5 12 M -6 9 Q 0 11 6 8', 'none', { stroke: dark(s, 0.35), 'stroke-width': 1, opacity: 0.6 });
    shape(H.fist, 'M 5 2 Q 12 4 10 10 Q 7 11 5 7 Z', s, rad(s));
    H.point = G(parent);
    shape(H.point, 'M -8 0 Q -10 9 -7 14 Q -1 18 6 15 Q 9 11 8 4 L 7 0 Z', s, rad(s));
    shape(H.point, 'M 1 12 Q 0 26 3 31 Q 6 32 6 28 L 7 12 Z', s, rad(s));
    el('ellipse', { cx: 4.2, cy: 28.6, rx: 1.4, ry: 2, fill: light(s, 0.35) }, H.point);
    P(H.point, 'M -5 13 Q 0 15 4 12', 'none', { stroke: dark(s, 0.35), 'stroke-width': 0.9, opacity: 0.6 });
    H.v = G(parent);
    shape(H.v, 'M -8 0 Q -10 9 -7 14 Q -1 18 6 15 Q 9 11 8 4 L 7 0 Z', s, rad(s));
    shape(H.v, 'M 1 12 Q -3 24 -2 30 Q 1 32 3 29 L 6 13 Z', s, rad(s));
    shape(H.v, 'M 4 12 Q 7 24 9 29 Q 12 30 12 26 L 8 11 Z', s, rad(s));
    el('ellipse', { cx: 0.6, cy: 28.2, rx: 1.2, ry: 1.8, fill: light(s, 0.35) }, H.v);
    el('ellipse', { cx: 10.6, cy: 27.2, rx: 1.2, ry: 1.8, fill: light(s, 0.35) }, H.v);
    const set = k => { for (const n in H) H[n].style.display = n === k ? '' : 'none'; };
    set('relax');
    return set;
  }

  function arm(parent, c, near) {
    const A = { sh: G(parent) };
    const up = c.arm[0], fo = c.arm[1], wa = c.armW;
    P(A.sh, limb(up, wa, wa * 0.8, wa * 0.12, wa * 0.3, 0.4), lin(c.skin));
    c.sleeve(A.sh, up, wa, near);
    A.el = G(A.sh); tf(A.el, 0, up, 0);
    P(A.el, limb(fo, wa * 0.86, wa * 0.62, wa * 0.18, wa * 0.12, 0.2), lin(c.skin));
    P(A.el, `M ${-wa * 0.3} 2 q ${wa * 0.3} -3 ${wa * 0.6} 0`, 'none', { stroke: dark(c.skin, 0.3), 'stroke-width': 0.9, opacity: 0.4 });
    if (c.cuffFore) c.cuffFore(A.el, fo, wa);
    if (near && c.watch) {
      P(A.el, `M ${-wa * 0.75} ${fo - 9} h ${wa * 1.5} v 6 h ${-wa * 1.5} Z`, c.watch);
      el('circle', { cx: wa * 0.55, cy: fo - 6, r: 3.6, fill: c.watchFace || '#dcdcd6', stroke: c.watch, 'stroke-width': 1.2 }, A.el);
    }
    A.hand = G(A.el); tf(A.hand, 0, fo - 2, 0);
    A.props = G(A.hand);
    A.setHand = hand(A.hand, c);
    return A;
  }

  function leg(parent, c, near) {
    const L = { hip: G(parent) };
    const th = c.leg[0], sh = c.leg[1], w = c.legW;
    P(L.hip, limb(th, w, w * 0.74, w * 0.14, w * 0.26, 0.35), lin(c.skin));
    c.shorts(L.hip, th, w);
    L.kn = G(L.hip); tf(L.kn, 0, th, 0);
    P(L.kn, limb(sh, w * 0.78, w * 0.5, w * 0.42, w * 0.06, 0.28), lin(c.skin));
    el('ellipse', { cx: w * 0.25, cy: 2, rx: w * 0.42, ry: w * 0.55, fill: light(c.skin, 0.25), opacity: 0.35 }, L.kn);
    P(L.kn, `M ${w * 0.1} ${w * 0.6} q ${w * 0.3} ${w * 0.2} ${w * 0.6} 0`, 'none', { stroke: dark(c.skin, 0.3), 'stroke-width': 0.9, opacity: 0.4 });
    P(L.kn, `M ${-w * 0.9} ${sh * 0.2} q ${-w * 0.2} ${sh * 0.2} ${w * 0.1} ${sh * 0.45}`, 'none', { stroke: dark(c.skin, 0.25), 'stroke-width': 1, opacity: 0.3 });
    P(L.kn, `M ${-w * 0.66} ${sh - 22} L ${w * 0.64} ${sh - 22} L ${w * 0.62} ${sh} L ${-w * 0.64} ${sh} Z`, c.sock);
    P(L.kn, `M ${-w * 0.68} ${sh - 22} L ${w * 0.66} ${sh - 22} L ${w * 0.66} ${sh - 18} L ${-w * 0.68} ${sh - 18} Z`, dark(c.sock, 0.12));
    L.an = G(L.kn); tf(L.an, 0, sh, 0);
    boot(L.an, c);
    if (!near) L.hip.setAttribute('filter', '');
    return L;
  }

  // œil : blanc, iris, pupille, reflets, paupière ; clignement + direction du regard
  function eye(parent, c, rx, ry, idp) {
    const E = { g: G(parent) };
    const id = idp + (++UID);
    const cp = el('clipPath', { id }, DEFS);
    el('ellipse', { cx: 0, cy: 0, rx, ry }, cp);
    E.blink = G(E.g);
    el('ellipse', { cx: 0, cy: 0, rx, ry, fill: '#fbf7f1', stroke: dark(c.skin, 0.5), 'stroke-width': 1, 'stroke-opacity': 0.4 }, E.blink);
    const inner = G(E.blink, { 'clip-path': `url(#${id})` });
    E.iris = G(inner);
    const ig = 'bd' + (++UID);
    const rg = el('radialGradient', { id: ig, cx: 0.5, cy: 0.62, r: 0.6 }, DEFS);
    el('stop', { offset: 0, 'stop-color': light(c.iris, 0.35) }, rg);
    el('stop', { offset: 0.7, 'stop-color': c.iris }, rg);
    el('stop', { offset: 1, 'stop-color': dark(c.iris, 0.45) }, rg);
    el('circle', { cx: 0, cy: 0.5, r: ry * 0.66, fill: `url(#${ig})` }, E.iris);
    el('circle', { cx: 0, cy: 0.5, r: ry * 0.66, fill: 'none', stroke: dark(c.iris, 0.5), 'stroke-width': 1.1 }, E.iris);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; el('line', { x1: Math.cos(a) * ry * 0.36, y1: 0.5 + Math.sin(a) * ry * 0.36, x2: Math.cos(a) * ry * 0.58, y2: 0.5 + Math.sin(a) * ry * 0.58, stroke: light(c.iris, 0.3), 'stroke-width': 0.6, opacity: 0.6 }, E.iris); }
    el('circle', { cx: 0, cy: 0.5, r: ry * 0.32, fill: '#140c08' }, E.iris);
    el('circle', { cx: -ry * 0.24, cy: -ry * 0.22, r: ry * 0.2, fill: '#ffffff' }, E.iris);
    el('circle', { cx: ry * 0.26, cy: ry * 0.32, r: ry * 0.09, fill: '#ffffff', opacity: 0.85 }, E.iris);
    P(inner, `M ${-rx - 2} ${-ry - 2} L ${rx + 2} ${-ry - 2} L ${rx + 2} ${-ry * 0.45} Q 0 ${-ry * 0.95} ${-rx - 2} ${-ry * 0.45} Z`, light(c.skin, 0.02), { opacity: 0.55 });
    P(E.blink, `M ${-rx - 1} ${-ry * 0.25} Q 0 ${-ry * 1.45} ${rx + 1.5} ${-ry * 0.35}`, 'none', { stroke: '#2a1a12', 'stroke-width': c.lash || 2.2, 'stroke-linecap': 'round' });
    if (c.lashes) for (const k of [0.55, 0.85]) P(E.blink, `M ${rx * k} ${-ry * (1.05 - k * 0.5)} l ${3 + k * 2} ${-3 + k}`, 'none', { stroke: '#2a1a12', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
    P(E.blink, `M ${-rx * 0.8} ${ry * 0.86} Q 0 ${ry * 1.18} ${rx * 0.85} ${ry * 0.8}`, 'none', { stroke: dark(c.skin, 0.4), 'stroke-width': 0.9, opacity: 0.45 });
    E.lid = P(E.g, '', light(c.skin, 0.02), { stroke: dark(c.skin, 0.45), 'stroke-width': 1.2, 'stroke-opacity': 0.5 });
    E.set = (blink, lx, ly) => {
      tf(E.iris, lx * rx * 0.32, ly * ry * 0.28, 0);
      const k = Math.max(0, Math.min(1, blink)); // 1 = ouvert
      const yl = -ry + (2 * ry) * (1 - k);
      E.lid.setAttribute('d', k > 0.97 ? '' : `M ${-rx - 1} ${-ry - 1} L ${rx + 1} ${-ry - 1} L ${rx + 1} ${yl * 0.7} Q 0 ${yl + 2} ${-rx - 1} ${yl * 0.7} Z`);
    };
    return E;
  }

  // ------------------------------------------------------------------ personnage
  function character(parent, c) {
    const C = { c };
    C.root = G(parent);
    // ombre au sol
    const sid = 'bd' + (++UID);
    const sg = el('radialGradient', { id: sid }, DEFS);
    el('stop', { offset: 0, 'stop-color': '#1a0f0a', 'stop-opacity': 0.35 }, sg);
    el('stop', { offset: 1, 'stop-color': '#1a0f0a', 'stop-opacity': 0 }, sg);
    C.shadow = el('ellipse', { cx: 6, cy: 3, rx: 62, ry: 10, fill: `url(#${sid})` }, C.root);
    C.body = G(C.root);
    C.pel = G(C.body);
    C.back = G(C.pel);    // bras éloigné + sac
    C.legs = G(C.pel);
    C.front = G(C.pel);   // buste + tête
    C.fore = G(C.pel);    // bras proche + accessoires
    const T = c.torso;
    C.armF = arm(C.back, c, false); tf(C.armF.sh, c.shF[0], c.shF[1], 0);
    c.backpack(C.back, T);
    C.legF = leg(C.legs, c, false); tf(C.legF.hip, c.hipF[0], c.hipF[1], 0);
    C.legN = leg(C.legs, c, true); tf(C.legN.hip, c.hipN[0], c.hipN[1], 0);
    c.torsoDraw(C.front, T);
    C.neck = G(C.front); tf(C.neck, c.neckAt[0], c.neckAt[1], 0);
    shape(C.neck, cap(16, c.neckW, c.neckW * 1.05), c.skin, lin(c.skin));
    P(C.neck, `M ${-c.neckW} -2 Q 0 10 ${c.neckW} -2 L ${c.neckW} -8 L ${-c.neckW} -8 Z`, '#5a3020', { opacity: 0.22 });
    c.collar && c.collar(C.front, T);
    C.head = G(C.neck);
    buildHead(C, c);
    C.armN = arm(C.fore, c, true); tf(C.armN.sh, c.shN[0], c.shN[1], 0);
    c.straps && c.straps(C.front, T);
    return C;
  }

  function buildHead(C, c) {
    const h = C.head, R = c.headR;
    C.hairBack = G(h); c.hairBack(C, C.hairBack, R);
    // oreille proche
    C.earSlot = G(h);
    C.ear = G(); tf(C.ear, -R * 0.26, -R * 0.94, 0);
    P(C.ear, `M ${R * 0.02} ${-R * 0.2} Q ${-R * 0.26} ${-R * 0.24} ${-R * 0.24} 0 Q ${-R * 0.2} ${R * 0.24} ${R * 0.02} ${R * 0.18} Q ${R * 0.06} 0 ${R * 0.02} ${-R * 0.2} Z`, rad(mixc(c.skin, '#e07a6a', 0.22)), { stroke: dark(c.skin, 0.45), 'stroke-width': 1.3, 'stroke-opacity': 0.6 });
    P(C.ear, `M ${-R * 0.06} ${-R * 0.1} Q ${-R * 0.16} 0 ${-R * 0.06} ${R * 0.1}`, 'none', { stroke: dark(c.skin, 0.3), 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    // visage
    shape(h, c.facePath(R), c.skin, rad(c.skin, 0.45, 0.4));
    P(h, `M ${-R * 0.5} ${-R * 1.45} Q ${-R * 0.6} ${-R * 0.85} ${-R * 0.4} ${-R * 0.35}`, 'none', { stroke: '#fff2e0', 'stroke-width': 2.2, opacity: 0.35, 'stroke-linecap': 'round' });
    P(h, `M ${R * 0.6} ${-R * 1.05} Q ${R * 0.6} ${-R * 0.55} ${R * 0.4} ${-R * 0.2} Q ${R * 0.55} ${-R * 0.55} ${R * 0.6} ${-R * 1.05} Z`, dark(c.skin, 0.25), { opacity: 0.25 });
    if (c.stubble) { P(h, c.stubble(R), '#8a6450', { opacity: 0.22 }); P(h, c.stubble(R), 'url(#bdStubble)', { opacity: 0.8 }); }
    // ombre portée sous le menton (sur le cou) et ombre du chapeau ou de la frange sur le front
    if (c.hatShadow) P(h, `M ${-R * 0.55} ${-R * 1.45} Q ${R * 0.05} ${-R * 1.62} ${R * 0.66} ${-R * 1.42} L ${R * 0.64} ${-R * 1.22} Q ${R * 0.05} ${-R * 1.4} ${-R * 0.56} ${-R * 1.24} Z`, '#3a2216', { opacity: 0.18 });
    P(h, `M ${-R * 0.4} ${-R * 0.38} Q ${R * 0.1} ${-R * 0.04} ${R * 0.52} ${-R * 0.38} Q ${R * 0.4} ${-R * 0.1} ${R * 0.1} ${-R * 0.03} Q ${-R * 0.2} ${-R * 0.06} ${-R * 0.4} ${-R * 0.38} Z`, '#ffffff', { opacity: 0.0 });
    C.feat = G(h);
    // joues
    for (const [x, k] of [[-R * 0.16, 1], [R * 0.4, 0.7]]) el('ellipse', { cx: x, cy: -R * 0.72, rx: R * 0.17 * k, ry: R * 0.1, fill: '#e8816f', opacity: c.blush || 0.32 }, C.feat);
    if (c.freckles) {
      const pts = [[-0.28, -0.8], [-0.2, -0.76], [-0.12, -0.82], [-0.24, -0.7], [0.36, -0.8], [0.44, -0.75], [0.3, -0.72], [0.07, -0.86], [0.13, -0.82], [0.02, -0.9], [-0.33, -0.76], [0.5, -0.82]];
      for (const [x, y] of pts) el('circle', { cx: R * x, cy: R * y, r: 1.1, fill: '#b8704f', opacity: 0.7 }, C.feat);
    }
    C.eyeN = eye(C.feat, c, R * 0.19, R * 0.235, 'eN'); tf(C.eyeN.g, -R * 0.06, -R * 1.0, 0);
    C.eyeF = eye(C.feat, c, R * 0.16, R * 0.23, 'eF'); tf(C.eyeF.g, R * 0.3, -R * 1.0, 0);
    for (const [x, rx, k] of [[-R * 0.06, R * 0.2, 1], [R * 0.3, R * 0.17, 0.85]]) {
      P(C.feat, `M ${x - rx} ${-R * 1.16} Q ${x} ${-R * 1.34} ${x + rx * 1.05} ${-R * 1.17}`, 'none', { stroke: dark(c.skin, 0.35), 'stroke-width': 1, opacity: 0.45 });
      el('ellipse', { cx: x + rx * 0.2, cy: -R * 0.83, rx: rx * 0.5, ry: R * 0.05, fill: '#ffffff', opacity: 0.18 * k }, C.feat);
    }
    C.brows = G(C.feat);
    for (const [x, w, s, d] of [[-R * 0.06, R * 0.22, 1, -1], [R * 0.31, R * 0.18, 0.9, 1]]) {
      P(C.brows, `M ${x - w} ${-R * (1.30 + 0.05 * d)} Q ${x} ${-R * 1.44} ${x + w} ${-R * (1.30 - 0.05 * d)}`, 'none', { stroke: c.brow, 'stroke-width': c.browW * s, 'stroke-linecap': 'round' });
      for (let i = 0; i < 7; i++) {
        const u = i / 6, bx = x - w + 2 * w * u, by = -R * (1.30 + 0.05 * d * (1 - 2 * u)) - Math.sin(u * Math.PI) * R * 0.07;
        P(C.brows, `M ${bx} ${by + 1.6} l ${2.2 + u} ${-2.6}`, 'none', { stroke: light(c.brow, 0.15), 'stroke-width': 0.7, opacity: 0.7, 'stroke-linecap': 'round' });
      }
    }
    // nez (pointe vers la droite en 3/4)
    C.nose = G(C.feat);
    shape(C.nose, `M ${R * 0.12} ${-R * 0.96} Q ${R * 0.24} ${-R * 0.72} ${R * 0.3 + c.noseL} ${-R * 0.62} Q ${R * 0.3 + c.noseL} ${-R * 0.52} ${R * 0.2} ${-R * 0.52} Q ${R * 0.08} ${-R * 0.5} ${R * 0.06} ${-R * 0.58}`, c.skin, rad(c.skin, 0.3, 0.3));
    el('circle', { cx: R * 0.2 + c.noseL * 0.6, cy: -R * 0.7, r: 1.6, fill: '#ffffff', opacity: 0.45 }, C.nose);
    P(C.nose, `M ${R * 0.13} ${-R * 0.57} q ${R * 0.05} ${-R * 0.04} ${R * 0.1} 0`, 'none', { stroke: dark(c.skin, 0.45), 'stroke-width': 1.3, 'stroke-linecap': 'round', opacity: 0.7 });
    // bouche
    C.mouth = G(C.feat); tf(C.mouth, R * 0.14, -R * 0.36, 0);
    C.mouthIn = P(C.mouth, '', '#6b2a22');
    C.teeth = P(C.mouth, '', '#fbf6ee');
    C.lowLip = P(C.mouth, '', c.lips || 'none', { opacity: 0.75 });
    C.lip = P(C.mouth, '', 'none', { stroke: c.lipLine || dark(c.skin, 0.5), 'stroke-width': 1.8, 'stroke-linecap': 'round' });
    c.faceExtra && c.faceExtra(C, C.feat, R);
    C.hairFront = G(h); c.hairFront(C, C.hairFront, R);
    h.insertBefore(C.ear, C.hairFront);
  }

  function setMouth(C, open, smile, wid) {
    const w = wid, o = open * 9, s = smile * 4;
    C.lip.setAttribute('d', `M ${-w} ${-s * 0.4} Q 0 ${s * 1.1} ${w} ${-s * 0.6}`);
    C.lowLip.setAttribute('d', `M ${-w * 0.6} ${s * 0.5 + o + 1.5} Q 0 ${s * 0.9 + o + 5} ${w * 0.6} ${s * 0.4 + o + 1.5} Q 0 ${s * 0.7 + o + 2.5} ${-w * 0.6} ${s * 0.5 + o + 1.5} Z`);
    if (o < 0.6) { C.mouthIn.setAttribute('d', ''); C.teeth.setAttribute('d', ''); return; }
    C.mouthIn.setAttribute('d', `M ${-w} ${-s * 0.4} Q 0 ${s * 0.4} ${w} ${-s * 0.6} Q ${w * 0.6} ${o + s} 0 ${o + s * 0.9} Q ${-w * 0.6} ${o + s} ${-w} ${-s * 0.4} Z`);
    C.teeth.setAttribute('d', `M ${-w * 0.8} ${-s * 0.25} Q 0 ${s * 0.45} ${w * 0.8} ${-s * 0.45} L ${w * 0.7} ${Math.min(o, 4) - s * 0.2} Q 0 ${Math.min(o, 4) + s * 0.4} ${-w * 0.7} ${Math.min(o, 4) - s * 0.1} Z`);
  }

  // ------------------------------------------------------------------ Antoine
  function antoineCfg(K) {
    const skin = K.peau, hair = K.cheveux, shirt = K.chemise;
    const c = {
      name: 'A', hatShadow: true, skin, iris: '#5a3a20', brow: '#1d1411', browW: 3.6, noseL: 7, headR: 55,
      boot: K.chaussures, boot2: '#4c4744', sock: '#f3f0ea', watch: '#2a2522',
      arm: [60, 54], armW: 9.5, leg: [86, 80], legW: 12.5, neckW: 9.5,
      torso: 118, shN: [-4, -104], shF: [14, -102], hipN: [-6, -2], hipF: [9, -4], neckAt: [4, -116],
    };
    const shirtFill = pattern('bdShirtA', 4, 4, shirt, p => {
      el('path', { d: 'M 0 1 h 4 M 1 0 v 4', stroke: light(shirt, 0.14), 'stroke-width': 0.6, opacity: 0.55 }, p);
      el('path', { d: 'M 0 3 h 4', stroke: dark(shirt, 0.2), 'stroke-width': 0.5, opacity: 0.4 }, p);
    });
    const shirtGrad = lin(shirt);
    c.sleeve = (g, up, wa) => {
      P(g, `M ${-wa - 6} -6 Q ${-wa - 7} ${up * 0.42} ${-wa - 4} ${up * 0.5} L ${wa + 5} ${up * 0.5} Q ${wa + 7} ${up * 0.4} ${wa + 6} -6 Q 0 -14 ${-wa - 6} -6 Z`, shirtGrad, line(shirt));
      P(g, `M ${-wa - 6} -6 Q ${-wa - 7} ${up * 0.42} ${-wa - 4} ${up * 0.5} L ${wa + 5} ${up * 0.5} Q ${wa + 7} ${up * 0.4} ${wa + 6} -6 Q 0 -14 ${-wa - 6} -6 Z`, shirtFill, { opacity: 0.5 });
      P(g, `M ${-wa - 4.5} ${up * 0.44} L ${wa + 5} ${up * 0.44} L ${wa + 4.5} ${up * 0.58} L ${-wa - 4} ${up * 0.58} Z`, light(shirt, 0.06), line(shirt));
      P(g, `M ${-wa - 4.5} ${up * 0.51} L ${wa + 4.8} ${up * 0.51}`, 'none', { stroke: dark(shirt, 0.35), 'stroke-width': 0.9, opacity: 0.7 });
      P(g, `M ${-wa - 5} 2 Q 0 -4 ${wa + 5} 2`, 'none', { stroke: dark(shirt, 0.35), 'stroke-width': 0.9, 'stroke-dasharray': '2 1.6', opacity: 0.7 });
      P(g, `M ${-wa} ${up * 0.18} q 3 ${up * 0.12} 1 ${up * 0.22}`, 'none', { stroke: dark(shirt, 0.35), 'stroke-width': 1, opacity: 0.45 });
      P(g, `M ${-wa - 4} ${up * 0.3} q ${wa} ${-3} ${wa * 1.6} ${4} M ${wa * 0.2} ${up * 0.12} q ${wa * 0.5} ${up * 0.1} ${wa * 0.4} ${up * 0.24}`, 'none', { stroke: dark(shirt, 0.35), 'stroke-width': 0.9, opacity: 0.4 });
    };
    c.shorts = (g, th, w) => {
      const d = `M ${-w - 5} -10 L ${-w - 4} ${th * 0.78} Q 0 ${th * 0.84} ${w + 4} ${th * 0.78} L ${w + 5} -10 Z`;
      P(g, d, lin(K.short), line(K.short));
      P(g, `M ${-w - 4} ${th * 0.7} Q 0 ${th * 0.76} ${w + 4} ${th * 0.7}`, 'none', { stroke: dark(K.short, 0.3), 'stroke-width': 1, opacity: 0.6 });
      P(g, `M ${w * 0.2} ${th * 0.12} q ${w * 0.5} ${th * 0.08} ${w * 0.6} ${th * 0.3}`, 'none', { stroke: dark(K.short, 0.3), 'stroke-width': 1, opacity: 0.5 });
      P(g, `M ${-w * 0.9} ${th * 0.3} h ${w * 1.4} v ${th * 0.28} q ${-w * 0.7} ${th * 0.05} ${-w * 1.4} 0 Z`, light(K.short, 0.04), line(K.short));
      P(g, `M ${-w * 0.95} ${th * 0.28} h ${w * 1.5} v ${th * 0.09} h ${-w * 1.5} Z`, dark(K.short, 0.08), line(K.short));
      el('circle', { cx: -w * 0.2, cy: th * 0.33, r: 1.4, fill: '#6b5a40' }, g);
      P(g, `M ${-w - 4} ${th * 0.05} L ${-w - 4} ${th * 0.75}`, 'none', { stroke: dark(K.short, 0.3), 'stroke-width': 0.8, 'stroke-dasharray': '2 1.5', opacity: 0.6 });
    };
    c.torsoDraw = (g, T) => {
      // bassin / short
      P(g, 'M -30 -14 Q -33 6 -22 12 L 26 12 Q 36 4 32 -14 Z', lin(K.short), line(K.short));
      const d = `M -29 -2 C -33 -40 -35 -80 -31 ${-T + 18} Q -26 ${-T + 2} -8 ${-T} L 12 ${-T} Q 32 ${-T + 2} 35 ${-T + 20} C 39 -80 37 -40 32 -2 Q 2 4 -29 -2 Z`;
      P(g, d, shirtGrad, line(shirt));
      P(g, d, shirtFill, { opacity: 0.45 });
      // ombre sous les pectoraux / pli
      P(g, `M -20 -40 Q 4 -34 30 -42`, 'none', { stroke: dark(shirt, 0.25), 'stroke-width': 1.2, opacity: 0.45 });
      // ouverture en V, peau, chaînes, croix
      P(g, `M 6 ${-T + 2} L 22 ${-T + 2} L 15 ${-T + 34} Z`, rad(skin));
      P(g, `M 7 ${-T + 3} Q 14 ${-T + 18} 21 ${-T + 3}`, 'none', { stroke: '#d7d7d2', 'stroke-width': 1.2 });
      P(g, `M 6 ${-T + 3} Q 14 ${-T + 28} 22 ${-T + 3}`, 'none', { stroke: '#cfcfca', 'stroke-width': 1.1 });
      P(g, `M 14 ${-T + 24} v 7 M 11.5 ${-T + 26.5} h 5`, 'none', { stroke: '#bdbdb7', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
      // boutons, poche poitrine
      for (let i = 0; i < 3; i++) el('circle', { cx: 16, cy: -T + 44 + i * 22, r: 1.8, fill: '#f2ede3' }, g);
      P(g, `M 15 ${-T + 37} L 15 -4`, 'none', { stroke: dark(shirt, 0.25), 'stroke-width': 1, opacity: 0.55 });
      P(g, `M -18 ${-T + 40} h 20 v 18 q -10 4 -20 0 Z`, shirtFill, line(shirt));
      P(g, `M -19 ${-T + 37} h 22 v 7 q -11 3 -22 0 Z`, light(shirt, 0.05), line(shirt));
      el('circle', { cx: -8, cy: -T + 43, r: 1.5, fill: '#e9e2d3' }, g);
      P(g, `M -27 ${-T + 18} Q -10 ${-T + 12} 30 ${-T + 20}`, 'none', { stroke: dark(shirt, 0.35), 'stroke-width': 0.9, 'stroke-dasharray': '2 1.6', opacity: 0.55 });
      P(g, `M -30 -30 Q -2 -22 33 -30`, 'none', { stroke: dark(shirt, 0.3), 'stroke-width': 1, opacity: 0.35 });
      P(g, `M -29 -4 Q -14 4 2 -1 Q 18 4 32 -4`, 'none', { stroke: dark(shirt, 0.4), 'stroke-width': 1.2, opacity: 0.6 });
      for (const [x, y] of [[-24, -70], [26, -56], [-10, -20]]) P(g, `M ${x} ${y} q 4 6 2 12`, 'none', { stroke: dark(shirt, 0.35), 'stroke-width': 1, opacity: 0.35 });
    };
    c.collar = (g, T) => {
      P(g, `M -6 ${-T - 2} Q 4 ${-T + 18} 13 ${-T + 32} L 6 ${-T + 2} Z`, light(shirt, 0.08), line(shirt));
      P(g, `M 30 ${-T + 2} Q 22 ${-T + 18} 16 ${-T + 32} L 22 ${-T + 1} Z`, light(shirt, 0.04), line(shirt));
    };
    c.backpack = (g, T) => {
      const b = K.sac, b2 = dark(K.sac, 0.4);
      P(g, `M -58 ${-T + 12} Q -62 ${-T * 0.45} -54 -18 L -22 -18 L -22 ${-T + 8} Z`, rad(b, 0.3, 0.3), line(b));
      P(g, `M -60 ${-T + 4} Q -40 ${-T - 8} -20 ${-T + 4} L -20 ${-T + 16} Q -40 ${-T + 6} -60 ${-T + 16} Z`, lin(b2, 'v'), line(b2));
      P(g, `M -62 -60 Q -64 -32 -56 -26 L -40 -26 L -40 -62 Z`, rad(b2), line(b2));
      P(g, `M -61 -50 h 20`, 'none', { stroke: '#151515', 'stroke-width': 1.2 });
      el('rect', { x: -58, y: -44, width: 12, height: 6, rx: 1.5, fill: '#d9773a' }, g);
      for (const y of [-T + 30, -T + 60]) { P(g, `M -58 ${y} h 30`, 'none', { stroke: b2, 'stroke-width': 3 }); el('rect', { x: -48, y: y - 3, width: 6, height: 6, rx: 1, fill: '#151515' }, g); }
      P(g, `M -60 -50 Q -58 -56 -50 -56`, 'none', { stroke: '#151515', 'stroke-width': 1 });
      el('rect', { x: -51, y: -53, width: 3, height: 6, rx: 1, fill: '#2a2a2a' }, g);
      // gourde en métal dans la poche latérale
      P(g, `M -70 ${-T + 52} q 0 -6 5 -6 h 4 q 5 0 5 6 L -56 -40 q 0 4 -4 4 h -6 q -4 0 -4 -4 Z`, lin('#b9c3c6'), line('#9aa4a8'));
      el('rect', { x: -68, y: -T + 40, width: 8, height: 7, rx: 2, fill: '#2a2a2a' }, g);
      P(g, `M -72 -62 Q -64 -56 -55 -62 L -55 -40 Q -64 -36 -72 -40 Z`, rad(b2), line(b2));
      // mousqueton orange
      el('ellipse', { cx: -30, cy: -24, rx: 3.5, ry: 6, fill: 'none', stroke: '#d9773a', 'stroke-width': 2 }, g);
    };
    c.straps = (g, T) => {
      P(g, `M -22 ${-T + 4} Q -8 ${-T - 4} 0 ${-T + 10} L 4 -40 L -4 -40 L -8 ${-T + 12} Q -14 ${-T + 6} -22 ${-T + 12} Z`, lin(dark(K.sac, 0.4)), line(dark(K.sac, 0.4)));
      el('rect', { x: -4, y: -58, width: 9, height: 6, rx: 1.5, fill: '#151515' }, g);
    };
    c.facePath = R => `M ${-R * 0.5} ${-R * 1.55} Q ${-R * 0.62} ${-R * 0.8} ${-R * 0.42} ${-R * 0.3} Q ${-R * 0.2} ${R * 0.06} ${R * 0.14} ${R * 0.02} Q ${R * 0.44} 0 ${R * 0.56} ${-R * 0.34} Q ${R * 0.66} ${-R * 0.7} ${R * 0.62} ${-R * 1.1} Q ${R * 0.6} ${-R * 1.6} ${R * 0.1} ${-R * 1.75} Q ${-R * 0.38} ${-R * 1.76} ${-R * 0.5} ${-R * 1.55} Z`;
    c.stubble = R => `M ${-R * 0.42} ${-R * 0.5} Q ${-R * 0.3} ${R * 0.04} ${R * 0.14} ${R * 0.0} Q ${R * 0.46} 0 ${R * 0.56} ${-R * 0.36} Q ${R * 0.5} ${-R * 0.52} ${R * 0.3} ${-R * 0.5} Q ${R * 0.1} ${-R * 0.25} ${-R * 0.1} ${-R * 0.38} Q ${-R * 0.3} ${-R * 0.58} ${-R * 0.42} ${-R * 0.5} Z`;
    c.faceExtra = (C, g, R) => {
      // moustache épaisse
      C.must = G(g); tf(C.must, R * 0.14, -R * 0.46, 0);
      shape(C.must, `M ${-R * 0.34} ${R * 0.1} Q ${-R * 0.3} ${-R * 0.1} ${-R * 0.06} ${-R * 0.12} Q 0 ${-R * 0.06} ${R * 0.06} ${-R * 0.12} Q ${R * 0.32} ${-R * 0.12} ${R * 0.36} ${R * 0.08} Q ${R * 0.22} ${R * 0.02} ${R * 0.12} ${R * 0.06} Q 0 ${R * 0.02} ${-R * 0.12} ${R * 0.06} Q ${-R * 0.24} ${R * 0.02} ${-R * 0.34} ${R * 0.1} Z`, hair, lin('#3a2a22'));
      for (let i = 0; i < 14; i++) { const x = -R * 0.3 + i * R * 0.046; P(C.must, `M ${x} ${-R * 0.09 + Math.abs(x) * 0.12} l ${(x < 0 ? -1 : 1) * R * 0.025} ${R * 0.13}`, 'none', { stroke: i % 3 ? '#4a3428' : '#6a5040', 'stroke-width': 0.8, opacity: 0.75 }); }
      P(C.must, `M ${-R * 0.2} ${-R * 0.08} Q 0 ${-R * 0.12} ${R * 0.22} ${-R * 0.08}`, 'none', { stroke: '#ffffff', 'stroke-width': 1.2, opacity: 0.15, 'stroke-linecap': 'round' });
    };
    c.hairBack = (C, g, R) => {
      // mulet : masse de cheveux sur la nuque, pointes effilées
      P(g, `M ${-R * 0.5} ${-R * 1.45} Q ${-R * 0.78} ${-R * 1.1} ${-R * 0.7} ${-R * 0.62} Q ${-R * 0.66} ${-R * 0.42} ${-R * 0.54} ${-R * 0.36} L ${-R * 0.58} ${-R * 0.5} L ${-R * 0.46} ${-R * 0.4} L ${-R * 0.46} ${-R * 0.56} L ${-R * 0.36} ${-R * 0.5} Q ${-R * 0.34} ${-R * 0.9} ${-R * 0.2} ${-R * 1.3} Z`, lin(hair), line('#3a2a22'));
      for (const k of [0.2, 0.45, 0.7]) P(g, `M ${-R * (0.52 + 0.1 * k)} ${-R * (1.2 - k * 0.6)} q ${-R * 0.05} ${R * 0.14} ${R * 0.02} ${R * 0.24}`, 'none', { stroke: '#4a3a32', 'stroke-width': 1.4, opacity: 0.8, 'stroke-linecap': 'round' });
      for (let i = 0; i < 6; i++) P(g, `M ${-R * (0.42 + i * 0.05)} ${-R * 1.2} q ${-R * 0.08} ${R * 0.3} ${-R * (0.02 - i * 0.01)} ${R * (0.55 + (i % 2) * 0.1)}`, 'none', { stroke: i % 2 ? '#5a463c' : '#0f0a08', 'stroke-width': 1, opacity: 0.7, 'stroke-linecap': 'round' });
      P(g, `M ${-R * 0.62} ${-R * 1.2} Q ${-R * 0.7} ${-R * 0.9} ${-R * 0.64} ${-R * 0.6}`, 'none', { stroke: '#ffffff', 'stroke-width': 2, opacity: 0.12, 'stroke-linecap': 'round' });
    };
    c.hairFront = (C, g, R) => {
      // dégradé sur le côté, pattes
      P(g, `M ${-R * 0.5} ${-R * 1.5} Q ${-R * 0.62} ${-R * 1.3} ${-R * 0.52} ${-R * 1.14} L ${-R * 0.18} ${-R * 1.18} Q ${-R * 0.26} ${-R * 1.36} ${-R * 0.2} ${-R * 1.5} Z`, '#5a4a40', { opacity: 0.85 });
      P(g, `M ${-R * 0.06} ${-R * 1.3} q ${-R * 0.06} ${R * 0.2} ${R * 0.02} ${R * 0.4} l ${R * 0.05} ${-R * 0.02} q ${-R * 0.04} ${-R * 0.2} ${R * 0.02} ${-R * 0.38} Z`, '#3a2c26', { opacity: 0.7 });
      // mèches de frange sous le bob
      C.fringe = G(g);
      for (let i = 0; i < 5; i++) {
        const x = -R * 0.3 + i * R * 0.2;
        P(C.fringe, `M ${x - 8} ${-R * 1.52} Q ${x - 2} ${-R * 1.3} ${x + 4 + i} ${-R * 1.22} Q ${x + 2} ${-R * 1.4} ${x + 10} ${-R * 1.52} Z`, lin(hair), line('#3a2a22'));
      }
      for (let i = 0; i < 5; i++) { const x = -R * 0.3 + i * R * 0.2; P(C.fringe, `M ${x - 4} ${-R * 1.48} q ${2} ${R * 0.1} ${5 + i * 0.5} ${R * 0.2}`, 'none', { stroke: '#5a463c', 'stroke-width': 1, opacity: 0.8, 'stroke-linecap': 'round' }); }
      // bob noir : calotte à dessus plat, bord qui retombe
      const hat = G(g);
      const hc = K.bob;
      P(hat, `M ${-R * 1.02} ${-R * 1.3} Q ${-R * 0.9} ${-R * 1.5} ${-R * 0.62} ${-R * 1.6} L ${R * 0.74} ${-R * 1.6} Q ${R * 1.02} ${-R * 1.5} ${R * 1.16} ${-R * 1.28} Q ${R * 1.1} ${-R * 1.2} ${R * 0.92} ${-R * 1.24} Q ${R * 0.06} ${-R * 1.4} ${-R * 0.86} ${-R * 1.22} Q ${-R * 1.06} ${-R * 1.2} ${-R * 1.02} ${-R * 1.3} Z`, lin(hc, 'v'), line(hc));
      P(hat, `M ${-R * 0.58} ${-R * 1.56} L ${-R * 0.5} ${-R * 2.08} Q ${R * 0.06} ${-R * 2.16} ${R * 0.64} ${-R * 2.08} L ${R * 0.72} ${-R * 1.56} Q ${R * 0.06} ${-R * 1.66} ${-R * 0.58} ${-R * 1.56} Z`, lin(hc), line(hc));
      P(hat, `M ${-R * 0.5} ${-R * 2.08} Q ${R * 0.06} ${-R * 2.24} ${R * 0.64} ${-R * 2.08} Q ${R * 0.06} ${-R * 2.0} ${-R * 0.5} ${-R * 2.08} Z`, light(hc, 0.12));
      P(hat, `M ${-R * 0.57} ${-R * 1.7} Q ${R * 0.06} ${-R * 1.8} ${R * 0.71} ${-R * 1.7} L ${R * 0.72} ${-R * 1.58} Q ${R * 0.06} ${-R * 1.68} ${-R * 0.58} ${-R * 1.58} Z`, light(K.bob, 0.08));
      P(hat, `M ${-R * 0.92} ${-R * 1.3} Q ${R * 0.06} ${-R * 1.48} ${R * 1.06} ${-R * 1.3}`, 'none', { stroke: '#4d4846', 'stroke-width': 1, 'stroke-dasharray': '3 2.5' });
      P(hat, `M ${-R * 0.52} ${-R * 1.98} Q ${R * 0.06} ${-R * 2.06} ${R * 0.64} ${-R * 1.98}`, 'none', { stroke: '#4d4846', 'stroke-width': 1, 'stroke-dasharray': '3 2.5' });
      el('circle', { cx: -R * 0.36, cy: -R * 1.86, r: 2.2, fill: '#bdbdb7' }, hat);
      P(hat, `M ${-R * 0.3} ${-R * 2.02} L ${-R * 0.26} ${-R * 1.74}`, 'none', { stroke: '#ffffff', 'stroke-width': 3, opacity: 0.08, 'stroke-linecap': 'round' });
      // créoles en argent
      C.earring = G(g);
      el('circle', { cx: -R * 0.3, cy: -R * 0.74, r: 4.4, fill: 'none', stroke: '#d6d6d0', 'stroke-width': 1.7 }, C.earring);
      P(C.earring, `M ${-R * 0.3} ${-R * 0.66} v 7 M ${-R * 0.3 - 2.5} ${-R * 0.66 + 2.5} h 5`, 'none', { stroke: '#d6d6d0', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
    };
    return c;
  }

  // ------------------------------------------------------------------ Emma
  function emmaCfg(K) {
    const skin = K.peau, hair = K.cheveux, hair2 = K.pointes;
    const c = {
      name: 'E', skin, iris: '#5b3a22', brow: '#4b2f20', browW: 2.8, noseL: 2, headR: 53, lashes: true, lash: 2.4, freckles: true, blush: 0.4, lips: '#d98a80', lipLine: '#a5574e',
      boot: K.chaussures, boot2: K.renforts, sock: '#232224', watch: '#d4ad5b', watchFace: '#f1e6cc',
      arm: [55, 50], armW: 8.2, leg: [80, 74], legW: 11.5, neckW: 8,
      torso: 106, shN: [-4, -94], shF: [12, -92], hipN: [-6, -2], hipF: [8, -4], neckAt: [3, -104],
    };
    // pull en maille marron : côtes, torsades, bords côtelés, manches remontées
    const pull = K.pull;
    const knit = pattern('bdKnit', 6, 8, pull, p => {
      el('path', { d: 'M 0.6 1 Q 1.8 4.5 3 5 M 5.4 1 Q 4.2 4.5 3 5', fill: 'none', stroke: light(pull, 0.18), 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: 0.6 }, p);
      el('path', { d: 'M 0 0 v 8 M 6 0 v 8', stroke: dark(pull, 0.3), 'stroke-width': 0.7, opacity: 0.45 }, p);
    });
    const rib = pattern('bdRib', 3, 4, dark(pull, 0.06), p => {
      el('rect', { x: 0, y: 0, width: 1.2, height: 4, fill: dark(pull, 0.28), opacity: 0.55 }, p);
    });
    const vol = 'bdPullShade';
    const sg = el('linearGradient', { id: vol, x1: 0, y1: 0, x2: 1, y2: 0 }, DEFS);
    el('stop', { offset: 0, 'stop-color': '#ffffff', 'stop-opacity': 0.16 }, sg);
    el('stop', { offset: 0.5, 'stop-color': '#000000', 'stop-opacity': 0 }, sg);
    el('stop', { offset: 1, 'stop-color': '#000000', 'stop-opacity': 0.3 }, sg);
    const wool = (g, d) => { P(g, d, knit, line(pull)); P(g, d, `url(#${vol})`); };
    c.sleeve = (g, up, wa) => {
      wool(g, `M ${-wa - 6} -6 Q ${-wa - 8} ${up * 0.6} ${-wa - 5} ${up + 4} L ${wa + 6} ${up + 4} Q ${wa + 8} ${up * 0.6} ${wa + 6} -6 Q 0 -14 ${-wa - 6} -6 Z`);
      for (const k of [0.35, 0.62, 0.85]) P(g, `M ${-wa - 4} ${up * k} q ${wa} ${4} ${wa * 2 + 6} ${-2}`, 'none', { stroke: dark(pull, 0.35), 'stroke-width': 1, opacity: 0.45 });
    };
    c.cuffFore = (g, fo, wa) => {
      // coude couvert par la maille, quelle que soit la flexion
      P(g, `M ${-wa - 6} 0 A ${wa + 6} ${wa + 6} 0 1 0 ${wa + 6} 0 A ${wa + 6} ${wa + 6} 0 1 0 ${-wa - 6} 0 Z`, knit, line(pull));
      P(g, `M ${-wa - 6} 0 A ${wa + 6} ${wa + 6} 0 1 0 ${wa + 6} 0 A ${wa + 6} ${wa + 6} 0 1 0 ${-wa - 6} 0 Z`, `url(#${vol})`);
      // manche remontée en accordéon jusqu'au milieu de l'avant-bras
      wool(g, `M ${-wa - 5} -4 Q ${-wa - 7} ${fo * 0.25} ${-wa - 3} ${fo * 0.42} L ${wa + 3} ${fo * 0.42} Q ${wa + 6} ${fo * 0.25} ${wa + 5} -4 Z`);
      for (const k of [0.1, 0.22, 0.33]) P(g, `M ${-wa - 4} ${fo * k} q ${wa + 4} 3 ${wa * 2 + 8} -1`, 'none', { stroke: dark(pull, 0.35), 'stroke-width': 1.1, opacity: 0.5 });
      P(g, `M ${-wa - 3} ${fo * 0.36} L ${wa + 3} ${fo * 0.36} L ${wa + 2.5} ${fo * 0.46} L ${-wa - 2.5} ${fo * 0.46} Z`, rib, line(pull));
    };
    c.shorts = (g, th, w) => {
      P(g, `M ${-w - 4} -10 L ${-w - 4} ${th * 0.34} Q 0 ${th * 0.4} ${w + 4} ${th * 0.34} L ${w + 4} -10 Z`, lin(K.short), line(K.short));
      P(g, `M ${-w - 4} ${th * 0.28} Q 0 ${th * 0.34} ${w + 4} ${th * 0.28}`, 'none', { stroke: '#4a494c', 'stroke-width': 1, opacity: 0.7, 'stroke-dasharray': '2 1.5' });
      P(g, `M ${w * 0.4} -6 q ${w * 0.3} ${th * 0.12} ${w * 0.5} ${th * 0.2}`, 'none', { stroke: '#4a494c', 'stroke-width': 1, opacity: 0.7 });
      P(g, `M ${-w - 4} ${th * 0.18} q ${w} ${th * 0.06} ${w * 2 + 8} 0`, 'none', { stroke: '#000000', 'stroke-width': 1, opacity: 0.25 });
    };
    c.torsoDraw = (g, T) => {
      P(g, 'M -28 -14 Q -31 5 -21 11 L 24 11 Q 33 4 30 -14 Z', lin(K.short), line(K.short));
      P(g, 'M 14 -10 Q 16 0 12 9', 'none', { stroke: dark(K.short, 0.5), 'stroke-width': 1, opacity: 0.8, 'stroke-dasharray': '2 1.5' });
      for (const x of [-18, 2, 22]) el('rect', { x, y: -12, width: 3, height: 7, rx: 1, fill: light(K.short, 0.1) }, g);
      // pull : corps
      const d = `M -27 -4 C -31 -38 -32 -70 -29 ${-T + 18} Q -24 ${-T + 1} -6 ${-T - 1} L 11 ${-T - 1} Q 29 ${-T + 1} 32 ${-T + 18} C 37 -76 35 -40 31 -4 Q 2 2 -27 -4 Z`;
      wool(g, d);
      // torsade sur le devant
      const tw = G(g);
      for (let i = 0; i < 9; i++) {
        const y = -T + 16 + i * 10;
        P(tw, `M 5 ${y} C 5 ${y + 4} 14 ${y + 5} 14 ${y + 10}`, 'none', { stroke: dark(pull, 0.35), 'stroke-width': 4.2, 'stroke-linecap': 'round', opacity: 0.55 });
        P(tw, `M 5 ${y} C 5 ${y + 4} 14 ${y + 5} 14 ${y + 10}`, 'none', { stroke: light(pull, 0.25), 'stroke-width': 2.6, 'stroke-linecap': 'round', opacity: 0.9 });
        P(tw, `M 14 ${y} C 14 ${y + 3} 11 ${y + 4} 10 ${y + 4.5} M 9 ${y + 5.5} C 6 ${y + 6} 5 ${y + 7} 5 ${y + 10}`, 'none', { stroke: light(pull, 0.12), 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.85 });
      }
      for (const x of [2, 17]) P(g, `M ${x} ${-T + 14} L ${x + 0.5} -10`, 'none', { stroke: dark(pull, 0.35), 'stroke-width': 1, opacity: 0.5 });
      // bord côtelé en bas, col rond côtelé
      P(g, `M -27 -12 Q 2 -6 31 -12 L 31 -2 Q 2 4 -27 -2 Z`, rib, line(pull));
      P(g, `M -6 ${-T - 2} Q 2 ${-T - 6} 11 ${-T - 2} Q 18 ${-T + 2} 20 ${-T + 4} Q 10 ${-T + 14} -2 ${-T + 6} Q -6 ${-T + 2} -6 ${-T - 2} Z`, rib, line(pull));
      P(g, `M -2 ${-T + 1} Q 8 ${-T + 9} 17 ${-T + 2}`, 'none', { stroke: dark(pull, 0.4), 'stroke-width': 1.2, opacity: 0.7 });
      // plis d'aisselle et ombre sous la poitrine
      P(g, `M -22 -60 Q 0 -54 28 -62`, 'none', { stroke: dark(pull, 0.35), 'stroke-width': 1.3, opacity: 0.35 });
      P(g, `M -24 ${-T + 30} q 6 8 4 18`, 'none', { stroke: dark(pull, 0.35), 'stroke-width': 1.2, opacity: 0.4 });
    };
    c.backpack = (g, T) => {
      const b = K.sac, b2 = dark(K.sac, 0.35);
      P(g, `M -52 ${-T + 14} Q -56 ${-T * 0.45} -50 -18 L -20 -18 L -20 ${-T + 10} Z`, rad(b, 0.3, 0.3), line(b));
      P(g, `M -54 ${-T + 6} Q -36 ${-T - 6} -18 ${-T + 6} L -18 ${-T + 17} Q -36 ${-T + 8} -54 ${-T + 17} Z`, lin(b2, 'v'), line(b2));
      P(g, `M -56 -56 Q -58 -32 -51 -26 L -37 -26 L -37 -58 Z`, rad(b2), line(b2));
      el('rect', { x: -53, y: -44, width: 11, height: 5, rx: 1.5, fill: '#d9773a' }, g);
    };
    c.straps = (g, T) => {
      P(g, `M -20 ${-T + 6} Q -7 ${-T - 2} 0 ${-T + 10} L 3 -38 L -4 -38 L -8 ${-T + 12} Q -13 ${-T + 7} -20 ${-T + 13} Z`, lin(dark(K.sac, 0.35)), line(dark(K.sac, 0.35)));
    };
    c.facePath = R => `M ${-R * 0.52} ${-R * 1.5} Q ${-R * 0.66} ${-R * 0.8} ${-R * 0.44} ${-R * 0.32} Q ${-R * 0.22} ${R * 0.02} ${R * 0.12} ${R * 0.0} Q ${R * 0.42} ${-R * 0.04} ${R * 0.56} ${-R * 0.36} Q ${R * 0.68} ${-R * 0.72} ${R * 0.64} ${-R * 1.1} Q ${R * 0.62} ${-R * 1.6} ${R * 0.1} ${-R * 1.74} Q ${-R * 0.42} ${-R * 1.74} ${-R * 0.52} ${-R * 1.5} Z`;
    c.hairBack = (C, g, R) => {
      // queue de cheval ondulée en plusieurs mèches, attachée derrière
      C.pony = G(g); tf(C.pony, -R * 0.62, -R * 1.25, 0);
      P(C.pony, `M 0 -6 Q -24 2 -27 26 Q -31 48 -18 64 Q -26 74 -15 88 Q -3 76 -6 62 Q 7 46 -1 30 Q 3 18 10 6 Z`, lin(hair), line('#3a2418'));
      P(C.pony, `M -4 4 Q -18 14 -16 34 Q -14 50 -24 62 Q -12 58 -9 44 Q -6 24 2 10 Z`, dark(hair, 0.12), { opacity: 0.8 });
      P(C.pony, `M -2 2 Q 6 20 0 38 Q -4 50 2 60 Q -8 52 -8 40 Q -4 22 -2 2 Z`, light(hair, 0.08), { opacity: 0.8 });
      P(C.pony, `M -18 60 Q -27 72 -15 88 Q -3 76 -6 62 Q -11 57 -18 60 Z`, hair2, { opacity: 0.95 });
      P(C.pony, `M -22 70 q -6 8 -2 14 M -10 72 q 4 6 0 12`, 'none', { stroke: hair2, 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.9 });
      for (const [a, b2, w] of [[-14, 18, 2.2], [-20, 38, 2], [-10, 52, 1.8], [-4, 28, 1.4], [-22, 52, 1.2]]) P(C.pony, `M ${a} ${b2} q -6 8 0 16 q 5 6 0 12`, 'none', { stroke: hair2, 'stroke-width': w, opacity: 0.65, 'stroke-linecap': 'round' });
      for (const [a, b2] of [[-8, 12], [-16, 30], [-6, 44]]) P(C.pony, `M ${a} ${b2} q -4 6 0 12`, 'none', { stroke: dark(hair, 0.35), 'stroke-width': 1, opacity: 0.6, 'stroke-linecap': 'round' });
      P(C.pony, 'M -4 -4 Q 6 -2 10 6', 'none', { stroke: K.chouchou, 'stroke-width': 8, 'stroke-linecap': 'round' });
      P(C.pony, 'M -3 -6 Q 6 -4 9 2', 'none', { stroke: light(K.chouchou, 0.3), 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.8 });
      P(C.pony, 'M -2 -2 q 3 3 2 7 M 3 -2 q 3 3 2 7', 'none', { stroke: dark(K.chouchou, 0.3), 'stroke-width': 0.9, opacity: 0.7 });
      // masse arrière
      P(g, `M ${-R * 0.6} ${-R * 1.5} Q ${-R * 0.82} ${-R * 1.1} ${-R * 0.56} ${-R * 0.92} L ${-R * 0.2} ${-R * 1.1} Z`, lin(hair), line('#3a2418'));
    };
    c.hairFront = (C, g, R) => {
      // dessus de la tête, raie au milieu, cheveux tirés en arrière
      P(g, `M ${-R * 0.62} ${-R * 1.1} Q ${-R * 0.74} ${-R * 1.7} ${-R * 0.2} ${-R * 1.86} Q ${R * 0.4} ${-R * 1.94} ${R * 0.66} ${-R * 1.5} Q ${R * 0.7} ${-R * 1.3} ${R * 0.62} ${-R * 1.22} Q ${R * 0.4} ${-R * 1.5} ${R * 0.1} ${-R * 1.52} Q ${-R * 0.22} ${-R * 1.5} ${-R * 0.38} ${-R * 1.2} Q ${-R * 0.46} ${-R * 1.0} ${-R * 0.62} ${-R * 1.1} Z`, rad(hair, 0.4, 0.3), line('#3a2418'));
      // reflet doux sur le dessus de la tête + mèches tirées vers l'arrière
      P(g, `M ${-R * 0.5} ${-R * 1.6} Q ${-R * 0.1} ${-R * 1.9} ${R * 0.4} ${-R * 1.74} Q ${-R * 0.05} ${-R * 1.78} ${-R * 0.5} ${-R * 1.6} Z`, '#ffffff', { opacity: 0.16 });
      for (let i = 0; i < 9; i++) {
        const u = i / 8, x0 = R * (0.55 - u * 0.95), y0 = -R * (1.5 + Math.sin(u * Math.PI) * 0.34);
        P(g, `M ${x0} ${y0} Q ${x0 - R * 0.25} ${y0 - R * 0.06} ${x0 - R * 0.45} ${y0 + R * 0.12}`, 'none', { stroke: i % 2 ? dark(hair, 0.3) : hair2, 'stroke-width': i % 2 ? 0.9 : 1.4, opacity: 0.6, 'stroke-linecap': 'round' });
      }
      for (const [x1, y1, x2, y2] of [[-0.3, -1.7, -0.5, -1.25], [0.0, -1.78, -0.25, -1.4], [0.3, -1.72, 0.45, -1.4]])
        P(g, `M ${R * x1} ${R * y1} Q ${R * (x1 + x2) / 2 - 4} ${R * (y1 + y2) / 2} ${R * x2} ${R * y2}`, 'none', { stroke: hair2, 'stroke-width': 2.2, opacity: 0.7, 'stroke-linecap': 'round' });
      for (const [x, y, dx, dy] of [[-0.1, -1.84, -0.18, -0.1], [0.18, -1.86, 0.1, -0.14], [-0.4, -1.72, -0.2, 0.02]]) P(g, `M ${R * x} ${R * y} q ${R * dx} ${R * dy} ${R * dx * 1.6} ${R * (dy + 0.06)}`, 'none', { stroke: hair, 'stroke-width': 1, opacity: 0.8, 'stroke-linecap': 'round' });
      // mèches ondulées qui encadrent le visage
      P(g, `M ${-R * 0.42} ${-R * 1.3} Q ${-R * 0.56} ${-R * 1.0} ${-R * 0.44} ${-R * 0.8} Q ${-R * 0.58} ${-R * 0.56} ${-R * 0.42} ${-R * 0.34} Q ${-R * 0.38} ${-R * 0.5} ${-R * 0.3} ${-R * 0.62} Q ${-R * 0.4} ${-R * 0.86} ${-R * 0.28} ${-R * 1.1} Z`, lin(hair), line('#3a2418'));
      P(g, `M ${-R * 0.42} ${-R * 0.5} Q ${-R * 0.5} ${-R * 0.4} ${-R * 0.42} ${-R * 0.32}`, 'none', { stroke: hair2, 'stroke-width': 3, 'stroke-linecap': 'round' });
      P(g, `M ${-R * 0.36} ${-R * 1.2} Q ${-R * 0.48} ${-R * 1.0} ${-R * 0.38} ${-R * 0.82} Q ${-R * 0.48} ${-R * 0.64} ${-R * 0.36} ${-R * 0.46}`, 'none', { stroke: dark(hair, 0.35), 'stroke-width': 1, opacity: 0.7 });
      P(g, `M ${-R * 0.3} ${-R * 0.5} q ${-R * 0.12} ${R * 0.1} ${-R * 0.04} ${R * 0.22} q ${R * 0.06} ${R * 0.06} ${-R * 0.02} ${R * 0.12}`, 'none', { stroke: hair2, 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.9 });
      P(g, `M ${R * 0.64} ${-R * 1.1} Q ${R * 0.74} ${-R * 0.9} ${R * 0.66} ${-R * 0.7}`, 'none', { stroke: hair2, 'stroke-width': 1.6, 'stroke-linecap': 'round', opacity: 0.8 });
      P(g, `M ${R * 0.66} ${-R * 1.24} Q ${R * 0.8} ${-R * 0.96} ${R * 0.68} ${-R * 0.76} Q ${R * 0.78} ${-R * 0.58} ${R * 0.64} ${-R * 0.42} Q ${R * 0.62} ${-R * 0.6} ${R * 0.6} ${-R * 0.76} Q ${R * 0.68} ${-R * 1.0} ${R * 0.58} ${-R * 1.2} Z`, lin(hair), line('#3a2418'));
      // boucles d'oreilles dorées
      el('circle', { cx: -R * 0.3, cy: -R * 0.74, r: 2.6, fill: '#d4ad5b' }, g);
      P(g, `M ${-R * 0.3} ${-R * 0.7} l -3 7 l 3 3 l 3 -3 Z`, '#e2c27a');
      // lunettes de soleil écaille relevées sur la tête
      const gl = G(g); tf(gl, R * 0.02, -R * 1.72, -6);
      for (const [x, k] of [[-R * 0.22, 1], [R * 0.3, 0.82]]) {
        el('rect', { x: x - R * 0.2 * k, y: -R * 0.13, width: R * 0.4 * k, height: R * 0.26, rx: R * 0.08, fill: '#3a2a22', 'fill-opacity': 0.8, stroke: '#8a4a26', 'stroke-width': 2.2 }, gl);
        el('rect', { x: x - R * 0.12 * k, y: -R * 0.08, width: R * 0.1 * k, height: R * 0.05, rx: 1, fill: '#ffffff', opacity: 0.35 }, gl);
      }
      P(gl, `M ${-R * 0.02} ${-R * 0.03} Q ${R * 0.04} ${-R * 0.08} ${R * 0.06} ${-R * 0.03}`, 'none', { stroke: '#7a3f1f', 'stroke-width': 3 });
      P(gl, `M ${-R * 0.42} ${-R * 0.02} L ${-R * 0.62} ${R * 0.06}`, 'none', { stroke: '#7a3f1f', 'stroke-width': 3, 'stroke-linecap': 'round' });
    };
    return c;
  }

  // ------------------------------------------------------------------ accessoires
  function mapProp(parent) {
    const g = G(parent);
    const panel = (x, f) => {
      P(g, `M ${x} -30 L ${x + 30} -32 L ${x + 30} 32 L ${x} 30 Z`, mixc('#efe3cb', '#000000', f), { stroke: '#8a6a4a', 'stroke-width': 1, 'stroke-opacity': 0.6 });
    };
    panel(0, 0); panel(30, 0.08); panel(60, 0.02);
    P(g, 'M 4 -24 Q 20 -30 30 -18 Q 44 -8 40 6 Q 30 16 16 10 Q 4 4 4 -24 Z', '#a3bba0', { opacity: 0.9 });
    P(g, 'M 58 -6 Q 72 -16 84 -6 Q 86 12 72 18 Q 60 14 58 -6 Z', '#a3bba0', { opacity: 0.9 });
    P(g, 'M 14 18 Q 34 4 52 12 T 80 0', 'none', { stroke: '#d9773a', 'stroke-width': 2.2, 'stroke-dasharray': '4 3' });
    for (const [x, y] of [[14, 18], [52, 12], [80, 0]]) el('circle', { cx: x, cy: y, r: 3, fill: '#5b3a2e' }, g);
    return g;
  }
  function phoneProp(parent) {
    const g = G(parent);
    el('rect', { x: -7, y: 6, width: 14, height: 26, rx: 3, fill: '#d9773a', stroke: '#8a4a22', 'stroke-width': 1 }, g);
    el('circle', { cx: -2, cy: 11, r: 2, fill: '#1b1b1b' }, g);
    return g;
  }
  function osmoProp(parent) {
    const g = G(parent);
    el('rect', { x: -4.5, y: 4, width: 9, height: 26, rx: 3, fill: '#2f3034' }, g);
    el('circle', { cx: 0, cy: 34, r: 7, fill: '#1e1f22' }, g);
    el('circle', { cx: 3, cy: 34, r: 2.6, fill: '#3b5b7a' }, g);
    el('circle', { cx: 0, cy: 16, r: 2, fill: '#555' }, g);
    return g;
  }

  // ------------------------------------------------------------------ poses
  function pose(C, who, t) {
    const c = C.c, ww = walkW(t);
    const p = phase(t) + (who === 'A' ? 0 : 0.35);
    const Q = {};
    // jambes : angle « vers l'avant » (°) et flexion du genou
    for (const [k, off] of [['N', 0], ['F', Math.PI]]) {
      const q = p + off;
      Q['th' + k] = 24 * ww * Math.sin(q);
      Q['kn' + k] = ww * (6 + 42 * Math.pow(Math.max(0, Math.sin(q + 1.9)), 1.5));
      Q['an' + k] = 14 * ww * Math.pow(Math.max(0, Math.sin(q + 2.5)), 2);
    }
    Q.bob = 5 * ww * Math.abs(Math.cos(p));
    Q.lean = 4 * ww + 1.5 * ww * Math.sin(2 * p);
    Q.shN = -22 * ww * Math.sin(p); Q.shF = 22 * ww * Math.sin(p);
    Q.elN = 18 + 8 * ww; Q.elF = 18 + 8 * ww;
    Q.hN = 'relax'; Q.hF = 'relax';
    let yaw = 0.5, tilt = 0, lx = 0.25, ly = 0, mouth = 0, smile = 0.75, brow = 0;

    // 0-9 s, 29.5-34.5 s, 55.5-60 s : on discute en marchant
    const talk = (1 - sm((t - 9.2) / 0.8)) + sm((t - 55.5) / 0.8) + win(t, 29.5, 34.5, 0.8);
    if (who === 'E') {
      const look = talk * (0.5 + 0.5 * W(t, 9));
      yaw = mix(yaw, 0.85, look); lx = mix(lx, 0.9, look); ly = mix(ly, -0.5, look); tilt += -4 * look;
      const g = talk * sm(0.5 + 0.5 * W(t, 16));
      Q.shN = mix(Q.shN, 40 + 12 * W(t, 3), g); Q.elN = mix(Q.elN, 70, g);
      mouth += talk * Math.max(0, W(t, 105)) * (0.5 + 0.5 * W(t, 9)); brow += 0.4 * g;
    } else {
      const look = talk * (0.5 + 0.5 * W(t, 9, 2.2));
      yaw = mix(yaw, -0.25, look); lx = mix(lx, -0.9, look); ly = mix(ly, 0.45, look); tilt += -5 * look;
      const g = talk * sm(0.5 + 0.5 * W(t, 12, 1));
      Q.shN = mix(Q.shN, 35 + 10 * W(t, 4), g); Q.elN = mix(Q.elN, 75, g); if (g > 0.6) Q.hN = 'relax';
      mouth += talk * Math.max(0, W(t, 95, 1)) * (0.5 + 0.5 * W(t, 9, 2.2)); brow += 0.3 * g;
    }

    // 10-17 s : Emma montre quelque chose en l'air
    const pt = win(t, 10.2, 17, 0.7);
    if (who === 'E') {
      Q.shN = mix(Q.shN, 172, pt); Q.elN = mix(Q.elN, -12, pt); if (pt > 0.5) Q.hN = 'point';
      tilt = mix(tilt, -14, pt); lx = mix(lx, 0.6, pt); ly = mix(ly, -1, pt); yaw = mix(yaw, 0.6, pt);
      mouth += 0.9 * pt * Math.max(0, Math.sin(t * 9)); brow += pt; smile = mix(smile, 0.9, pt);
    } else {
      const lk = win(t, 10.8, 17, 0.6);
      tilt = mix(tilt, -12, lk) + 6 * win(t, 13.5, 15.5, 0.4) * Math.sin(t * 9); lx = mix(lx, 0.5, lk); ly = mix(ly, -1, lk); yaw = mix(yaw, 0.5, lk); brow += 0.6 * lk;
    }

    // 18-29 s : la carte
    const mp = win(t, 18.4, 28.8, 0.9);
    if (who === 'A') {
      Q.shN = mix(Q.shN, 52, mp); Q.elN = mix(Q.elN, 62, mp); Q.shF = mix(Q.shF, 58, mp); Q.elF = mix(Q.elF, 58, mp);
      if (mp > 0.3) { Q.hN = 'fist'; Q.hF = 'fist'; }
      tilt = mix(tilt, 14, mp); ly = mix(ly, 0.9, mp); lx = mix(lx, 0.5, mp); yaw = mix(yaw, 0.55, mp);
      const dr = win(t, 24.6, 27.4, 0.5);
      Q.shN = mix(Q.shN, 88, dr); Q.elN = mix(Q.elN, 4, dr); if (dr > 0.5) Q.hN = 'point';
      tilt = mix(tilt, -4, dr); ly = mix(ly, -0.2, dr); lx = mix(lx, 1, dr);
      mouth += 0.8 * win(t, 25, 27, 0.3) * Math.max(0, Math.sin(t * 10));
      Q.lean += 5 * mp;
    } else {
      const lean = win(t, 19, 28.6, 0.9);
      Q.lean += 7 * lean; tilt = mix(tilt, 10, lean); lx = mix(lx, 1, lean); ly = mix(ly, 0.7, lean); yaw = mix(yaw, 0.7, lean);
      const tap = win(t, 21, 24, 0.5);
      Q.shN = mix(Q.shN, 78 + 4 * Math.sin(t * 14) * tap, tap); Q.elN = mix(Q.elN, 10, tap); if (tap > 0.5) Q.hN = 'point';
      mouth += 0.8 * win(t, 21, 26, 0.4) * Math.max(0, Math.sin(t * 10));
      const dr = win(t, 24.8, 27.4, 0.5); lx = mix(lx, 1, dr); ly = mix(ly, -0.3, dr); tilt = mix(tilt, -3, dr);
      const hip = win(t, 24.5, 28.6, 0.6);
      Q.shF = mix(Q.shF, -28, hip); Q.elF = mix(Q.elF, 95, hip);
    }

    // 35-45 s : photo (Emma) et vidéo (Antoine)
    const ph = win(t, 35.4, 45, 0.8);
    if (who === 'E') {
      Q.shN = mix(Q.shN, 88, ph); Q.elN = mix(Q.elN, 92, ph); Q.shF = mix(Q.shF, 86, ph); Q.elF = mix(Q.elF, 96, ph);
      if (ph > 0.3) { Q.hN = 'fist'; Q.hF = 'fist'; }
      lx = mix(lx, 1, ph); ly = mix(ly, -0.1, ph); tilt = mix(tilt, 4, ph);
      const fl = [39.0, 41.4].some(tc => t >= tc && t - tc < 0.14);
      smile = mix(smile, fl ? 1 : 0.7, ph);
    } else {
      Q.shN = mix(Q.shN, 70, ph); Q.elN = mix(Q.elN, 52, ph); if (ph > 0.3) Q.hN = 'fist';
      const pan = Math.sin((t - 35.4) / 9.6 * Math.PI * 2) * ph;
      Q.lean += 3 * pan; yaw = mix(yaw, 0.55 + 0.35 * pan, ph); lx = mix(lx, 0.6 + 0.4 * pan, ph); ly = mix(ly, 0, ph);
      Q.shF = mix(Q.shF, 10, ph); Q.elF = mix(Q.elF, 30, ph);
    }

    // 46-53 s : selfie
    const sf = win(t, 45.8, 53.2, 0.9), lean2 = win(t, 46.4, 52.6, 0.7);
    if (who === 'E') {
      Q.shN = mix(Q.shN, 168, sf); Q.elN = mix(Q.elN, -18, sf); if (sf > 0.3) Q.hN = 'fist';
      yaw = mix(yaw, 0.3, sf); lx = mix(lx, -0.2, sf); ly = mix(ly, -1, sf); tilt = mix(tilt, 12, lean2);
      Q.lean += -6 * lean2; smile = mix(smile, 1, sf); mouth = mix(mouth, 0.7, lean2);
      Q.shF = mix(Q.shF, 40, lean2); Q.elF = mix(Q.elF, 40, lean2);
    } else {
      yaw = mix(yaw, 0.2, sf); lx = mix(lx, -0.8, sf); ly = mix(ly, -1, sf); tilt = mix(tilt, -16, lean2);
      Q.lean += -10 * lean2; smile = mix(smile, 1, sf); mouth = mix(mouth, 0.8, lean2);
      const v = win(t, 47.4, 52.2, 0.5);
      Q.shN = mix(Q.shN, 96, v); Q.elN = mix(Q.elN, 110, v); if (v > 0.5) Q.hN = 'v';
    }

    // clignements
    const tb = ((t + (who === 'A' ? 0 : 1.7)) % (60 / 14));
    const blink = tb < 0.2 ? 1 - Math.sin(tb / 0.2 * Math.PI) : 1;
    Object.assign(Q, { yaw, tilt, lx, ly, mouth: Math.min(1, mouth), smile, brow, blink });
    return Q;
  }

  function apply(C, Q) {
    const c = C.c;
    tf(C.body, 0, -Q.bob, 0);
    tf(C.pel, 0, -(c.leg[0] + c.leg[1] + 14), 0);
    for (const n of [C.back, C.front, C.fore]) tf(n, 0, 0, Q.lean);
    for (const [L, k, at] of [[C.legN, 'N', c.hipN], [C.legF, 'F', c.hipF]]) {
      tf(L.hip, at[0], at[1], -Q['th' + k]);
      tf(L.kn, 0, c.leg[0], Q['kn' + k]);
      tf(L.an, 0, c.leg[1], Q['th' + k] - Q['kn' + k] - Q.lean * 0 + Q['an' + k]);
    }
    for (const [A, k, at] of [[C.armN, 'N', c.shN], [C.armF, 'F', c.shF]]) {
      tf(A.sh, at[0], at[1], -Q['sh' + k]);
      tf(A.el, 0, c.arm[0], -Q['el' + k]);
      A.setHand(Q['h' + k]);
    }
    // tête : inclinaison + rotation simulée en faisant glisser les traits
    tf(C.head, 0, 0, Q.tilt);
    const R = c.headR, yaw = Q.yaw, fx = (yaw - 0.5) * R * 0.5 + R * 0.12;
    tf(C.feat, fx, 0, 0);
    tf(C.eyeF.g, R * 0.3, -R * 1.0, 0, Math.max(0.55, 1 - 0.45 * (yaw - 0.2)), 1);
    tf(C.eyeN.g, -R * 0.06, -R * 1.0, 0, Math.max(0.75, 1 - 0.3 * (0.4 - yaw)), 1);
    C.nose.setAttribute('transform', `translate(${(R * 0.2 * (1 - Math.max(0, Math.min(1, yaw * 1.6)))).toFixed(2)} 0) scale(${Math.max(0.35, Math.min(1, yaw * 1.6 + 0.2)).toFixed(3)} 1)`);
    C.eyeN.set(Q.blink, Q.lx, Q.ly); C.eyeF.set(Q.blink, Q.lx, Q.ly);
    tf(C.brows, 0, -Q.brow * 3, 0);
    setMouth(C, Q.mouth, Q.smile, R * (0.15 + 0.07 * Q.smile));
    if (C.fringe) tf(C.fringe, fx * 0.5, 0, 0);
    if (C.must) tf(C.must, R * 0.14, -R * 0.46 + Q.mouth * 1.5, 0);
  }

  // ------------------------------------------------------------------ scène
  const DEF_A = { peau: '#ebbd98', cheveux: '#1d1411', chemise: '#3f5f46', short: '#c8b38c', bob: '#252221', sac: '#4f5d48', chaussures: '#7a5236' };
  const DEF_E = { peau: '#f2c6a8', cheveux: '#5e3d2a', pointes: '#93663f', pull: '#7b5036', short: '#2b2a2d', sac: '#8a8f86', chaussures: '#857a6e', renforts: '#c9683a', chouchou: '#a3bba0' };
  function Balade2D(svg, opts) {
    opts = opts || {};
    for (const k in gradCache) delete gradCache[k];
    svg.innerHTML = '';
    svg.setAttribute('viewBox', '110 60 400 480');
    DEFS = el('defs', {}, svg);
    const sp = pattern('bdStubble', 2.4, 2.4, 'none', p => {
      el('circle', { cx: 0.6, cy: 0.6, r: 0.32, fill: '#3a2a20', opacity: 0.45 }, p);
      el('circle', { cx: 1.8, cy: 1.7, r: 0.28, fill: '#3a2a20', opacity: 0.35 }, p);
    });
    const scene = G(svg);
    const A = character(scene, antoineCfg(Object.assign({}, DEF_A, opts.antoine)));
    const E = character(scene, emmaCfg(Object.assign({}, DEF_E, opts.emma)));
    if (opts.only === 'A') E.root.style.display = 'none';
    if (opts.only === 'E') A.root.style.display = 'none';
    if (opts.shadow === false) { A.shadow.style.display = 'none'; E.shadow.style.display = 'none'; }
    tf(A.root, 318, 503, 0, 0.97);
    tf(E.root, 222, 512, 0, 1);
    // accessoires
    A.map = mapProp(A.fore);
    A.osmo = osmoProp(A.armN.props);
    E.phone = phoneProp(E.armN.props);
    const flash = el('circle', { cx: 0, cy: 18, r: 30, fill: '#fff6d8', opacity: 0 }, E.armN.props);

    function render(t) {
      t = ((t % DUR) + DUR) % DUR;
      const QA = pose(A, 'A', t), QE = pose(E, 'E', t);
      apply(A, QA); apply(E, QE);
      // carte : se déplie devant Antoine
      const mp = win(t, 18.6, 28.6, 0.8), fold = sm((mp - 0.25) / 0.75);
      A.map.style.display = mp > 0.02 ? '' : 'none';
      A.map.setAttribute('transform', `rotate(${QA.lean.toFixed(2)}) translate(22 -78) scale(${Math.max(0.05, fold).toFixed(3)} ${Math.max(0.1, sm(mp * 2)).toFixed(3)}) rotate(-4)`);
      const tel = Math.max(win(t, 35.2, 45.2, 0.3), win(t, 45.6, 53.4, 0.3));
      E.phone.style.display = tel > 0.3 ? '' : 'none';
      A.osmo.style.display = win(t, 35.2, 45.2, 0.3) > 0.3 ? '' : 'none';
      const fl = [39.0, 41.4, 50.2].some(tc => t >= tc && t - tc < 0.14);
      flash.setAttribute('opacity', fl ? 0.85 : 0);
      for (const [C, Q] of [[A, QA], [E, QE]]) C.shadow.setAttribute('rx', (58 + 6 * Math.abs(Math.sin(phase(t)))).toFixed(1));
    }
    let raf = 0, t0 = 0, playing = false;
    const loop = now => { render((now - t0) / 1000); if (playing) raf = requestAnimationFrame(loop); };
    return {
      render,
      play() { if (playing) return; playing = true; t0 = performance.now() - (this._t || 0) * 1000; raf = requestAnimationFrame(loop); },
      pause() { playing = false; cancelAnimationFrame(raf); this._t = ((performance.now() - t0) / 1000) % DUR; },
    };
  }
  root.Balade2D = Balade2D;
})(MOD);
export const Balade2D = MOD.Balade2D;
