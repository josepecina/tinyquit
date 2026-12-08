/* =====================================================================
 * TinyQuit · Carrera de canicas · FONDOS de los mundos (Jose 8 dic: «de nivel, como los de pesca»)
 * ---------------------------------------------------------------------
 * Cada mundo es UN paisaje vertical compuesto (como un cuadro alto): bajamos del cielo al suelo por capas que van de
 * lejos (claras, con aire) a cerca (saturadas, cosas más grandes). Cada capa es una franja de lado a lado con su cresta
 * suave, su degradado, su luz en el borde y las cosas de su mundo APOYADAS en la cresta (nada flota, nada se pisa).
 * El paisaje se pinta por trozos (6 m) UNA vez y se mueve con parallax 0,42; delante, pocas cosas sueltas a 0,2
 * (nubes SIN cara, pájaros, copos, chispas) para que se note la profundidad. Las piezas del recorrido van a 1.
 * API: TQ_FONDOS.draw(ctx, tr, W, Hh, k, top, t, dpr) · TQ_FONDOS.mini(...) para las miniaturas.
 * ===================================================================== */
(function (root) {
  'use strict';
  const FB = 0.42, TILE = 6, TAU = Math.PI * 2, INK = '#22324F';
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const rr = (g, x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const lg = (g, y0, y1, stops) => { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; };
  function star(g, x, y, r, n) { n = n || 5; g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = (i % 2 ? 0.45 : 1) * r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  // nube de UNA silueta (bultos en el mismo trazo), sombreada por abajo; SIN cara (las de fondo no hacen nada)
  function cloud(g, x, y, w, h, top, bot, a) { g.save(); g.globalAlpha = a == null ? 1 : a; g.beginPath(); g.moveTo(x - w * 0.5, y);
    g.bezierCurveTo(x - w * 0.6, y - h * 0.55, x - w * 0.32, y - h * 0.82, x - w * 0.16, y - h * 0.62); g.bezierCurveTo(x - w * 0.08, y - h * 1.15, x + w * 0.28, y - h * 1.12, x + w * 0.25, y - h * 0.6);
    g.bezierCurveTo(x + w * 0.42, y - h * 0.82, x + w * 0.62, y - h * 0.5, x + w * 0.5, y); g.closePath(); g.fillStyle = lg(g, y - h, y, [top, top, bot]); g.fill(); g.restore(); }
  // cresta suave de una capa (determinista)
  function ridgeF(seed, base, amp, freq) { const q = rng(seed), a = [q() * 6, q() * 6, q() * 6], f = [freq, freq * 2.3, freq * 5.1], w = [1, 0.45, 0.15];
    return (x) => base - amp * (0.55 + 0.45 * (w[0] * Math.sin(x * f[0] + a[0]) + w[1] * Math.sin(x * f[1] + a[1]) + w[2] * Math.sin(x * f[2] + a[2])) / 1.6); }
  // una franja de paisaje: relleno con degradado + luz en el borde + sombra suave abajo (separa de la siguiente)
  function band(g, R, c0, c1, depth, rim, step) { step = step || 0.1; g.beginPath(); g.moveTo(-0.5, R(-0.5)); for (let x = -0.5; x <= 8.1; x += step) g.lineTo(x, R(x)); g.lineTo(8.1, R(8.1) + depth); g.lineTo(-0.5, R(-0.5) + depth); g.closePath();
    const top = Math.min(...[0, 2, 4, 6, 7.6].map(R)); g.fillStyle = lg(g, top, top + depth * 0.6, [c0, c1]); g.fill();
    if (rim) { g.strokeStyle = rim; g.lineWidth = 0.07; g.lineJoin = 'round'; g.beginPath(); for (let x = -0.5; x <= 8.1; x += step) (x === -0.5 ? g.moveTo(x, R(x) + 0.03) : g.lineTo(x, R(x) + 0.03)); g.stroke(); } }
  // reparte cosas por la cresta con separación mínima (nunca una encima de otra)
  function place(seed, n, gap, from, to) { const q = rng(seed), out = []; let tries = 0; while (out.length < n && tries++ < 200) { const x = from + q() * (to - from); if (out.every((o) => Math.abs(o.x - x) > gap)) out.push({ x, r: q(), c: Math.floor(q() * 6) }); } return out.sort((a, b) => a.x - b.x); }
  // —— cosas de cada mundo (origen = la base, en metros; s = escala) ——
  const P = {
    arbol: (g, s, c) => { g.fillStyle = '#9C6B42'; rr(g, -0.06 * s, -0.5 * s, 0.12 * s, 0.5 * s, 0.03 * s); g.fill(); const R = 0.42 * s; g.fillStyle = lg(g, -1.25 * s, -0.4 * s, [c || '#9BE39A', '#4FB866']); g.beginPath(); g.arc(-R * 0.45, -0.62 * s, R * 0.72, 0, TAU); g.arc(R * 0.45, -0.66 * s, R * 0.68, 0, TAU); g.arc(0, -0.95 * s, R * 0.82, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.arc(-R * 0.25, -1.08 * s, R * 0.3, 0, TAU); g.fill(); },
    pino: (g, s, c) => { g.fillStyle = '#8B5E3C'; g.fillRect(-0.05 * s, -0.25 * s, 0.1 * s, 0.25 * s); const cs = c ? [c[0], c[1], c[2]] : ['#2E8A57', '#3FA466', '#56B978']; for (let i = 0; i < 3; i++) { g.fillStyle = cs[i]; g.beginPath(); g.moveTo(-0.36 * s + i * 0.07 * s, -(0.18 + i * 0.25) * s); g.quadraticCurveTo(0, -(0.72 + i * 0.22) * s, 0.36 * s - i * 0.07 * s, -(0.18 + i * 0.25) * s); g.closePath(); g.fill(); } },
    pinoNieve: (g, s) => { P.pino(g, s, ['#2F6E63', '#3A8273', '#4A9483']); g.fillStyle = '#FFFFFF'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-0.24 * s + i * 0.05 * s, -(0.22 + i * 0.25) * s); g.quadraticCurveTo(0, -(0.5 + i * 0.22) * s, 0.24 * s - i * 0.05 * s, -(0.22 + i * 0.25) * s); g.quadraticCurveTo(0, -(0.3 + i * 0.25) * s, -0.24 * s + i * 0.05 * s, -(0.22 + i * 0.25) * s); g.fill(); } },
    casa: (g, s, c) => { const w = 0.85 * s; g.fillStyle = '#FFF6EA'; g.fillRect(-w / 2, -0.55 * s, w, 0.55 * s); g.fillStyle = c || '#FF8F7A'; g.beginPath(); g.moveTo(-w * 0.62, -0.5 * s); g.lineTo(0, -0.95 * s); g.lineTo(w * 0.62, -0.5 * s); g.closePath(); g.fill(); g.fillStyle = '#9FD8FF'; g.fillRect(-w * 0.32, -0.4 * s, w * 0.2, 0.16 * s); g.fillStyle = '#9C6B42'; rr(g, w * 0.06, -0.33 * s, w * 0.22, 0.33 * s, 0.04 * s); g.fill(); },
    molino: (g, s, c, t) => { g.fillStyle = '#FFF6EA'; g.beginPath(); g.moveTo(-0.2 * s, 0); g.lineTo(-0.12 * s, -0.8 * s); g.lineTo(0.12 * s, -0.8 * s); g.lineTo(0.2 * s, 0); g.fill(); g.fillStyle = '#FF8F7A'; g.beginPath(); g.moveTo(-0.15 * s, -0.78 * s); g.lineTo(0, -0.95 * s); g.lineTo(0.15 * s, -0.78 * s); g.fill(); g.save(); g.translate(0, -0.76 * s); g.rotate(0.5); g.fillStyle = '#FFFFFF'; for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.fillRect(-0.03 * s, 0, 0.06 * s, 0.5 * s); g.fillRect(0.02 * s, 0.16 * s, 0.12 * s, 0.32 * s); } g.restore(); },
    calendario: (g, s) => { g.fillStyle = '#9C6B42'; g.fillRect(-0.34 * s, -0.48 * s, 0.07 * s, 0.48 * s); g.fillRect(0.27 * s, -0.48 * s, 0.07 * s, 0.48 * s); g.fillStyle = '#FFFFFF'; rr(g, -0.44 * s, -0.98 * s, 0.88 * s, 0.56 * s, 0.07 * s); g.fill(); for (let i = 0; i < 12; i++) { g.fillStyle = i === 6 ? '#FF6B6B' : '#4CD97B'; rr(g, -0.37 * s + (i % 4) * 0.19 * s, -0.9 * s + Math.floor(i / 4) * 0.15 * s, 0.13 * s, 0.11 * s, 0.03 * s); g.fill(); } },
    escudo: (g, s) => { g.fillStyle = '#E3D6C3'; rr(g, -0.22 * s, -0.16 * s, 0.44 * s, 0.16 * s, 0.03 * s); g.fill(); g.save(); g.translate(0, -0.55 * s); g.fillStyle = lg(g, -0.36 * s, 0.38 * s, ['#8FD3FF', '#2E7FC4']); g.beginPath(); g.moveTo(0, -0.36 * s); g.quadraticCurveTo(0.33 * s, -0.33 * s, 0.31 * s, -0.08 * s); g.quadraticCurveTo(0.27 * s, 0.24 * s, 0, 0.38 * s); g.quadraticCurveTo(-0.27 * s, 0.24 * s, -0.31 * s, -0.08 * s); g.quadraticCurveTo(-0.33 * s, -0.33 * s, 0, -0.36 * s); g.fill(); g.fillStyle = '#FFE14D'; star(g, 0, 0, 0.13 * s); g.restore(); },
    valla: (g, s) => { g.fillStyle = '#FFF6EA'; for (let i = -2; i <= 2; i++) { rr(g, i * 0.22 * s - 0.03 * s, -0.32 * s, 0.06 * s, 0.32 * s, 0.02 * s); g.fill(); } g.fillRect(-0.5 * s, -0.24 * s, 1.0 * s, 0.05 * s); g.fillRect(-0.5 * s, -0.12 * s, 1.0 * s, 0.05 * s); },
    arbusto: (g, s, c) => { g.fillStyle = lg(g, -0.4 * s, 0, [c || '#8EDB86', '#4FB866']); g.beginPath(); g.arc(-0.18 * s, -0.14 * s, 0.18 * s, Math.PI, 0); g.arc(0.06 * s, -0.2 * s, 0.22 * s, Math.PI, 0); g.arc(0.26 * s, -0.12 * s, 0.15 * s, Math.PI, 0); g.closePath(); g.fill(); },
    piruleta: (g, s, c) => { g.strokeStyle = '#FFFFFF'; g.lineWidth = 0.07 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.9 * s); g.stroke(); const R = 0.3 * s; g.fillStyle = c; g.beginPath(); g.arc(0, -0.9 * s, R, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = R * 0.22; g.beginPath(); for (let a = 0; a < 9; a += 0.25) g.lineTo(Math.cos(a) * R * a / 9.5, -0.9 * s + Math.sin(a) * R * a / 9.5); g.stroke(); },
    baston: (g, s) => { g.lineCap = 'round'; g.lineWidth = 0.13 * s; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.75 * s); g.arc(0.2 * s, -0.75 * s, 0.2 * s, Math.PI, 0); g.stroke(); g.strokeStyle = '#FF5E7E'; g.setLineDash([0.1 * s, 0.1 * s]); g.stroke(); g.setLineDash([]); },
    algodon: (g, s, c) => { g.fillStyle = '#E8B97E'; g.fillRect(-0.05 * s, -0.5 * s, 0.1 * s, 0.5 * s); cloud(g, 0, -0.42 * s, 0.85 * s, 0.6 * s, '#FFFFFF', c); },
    gominola: (g, s, c) => { const R = 0.3 * s; g.fillStyle = lg(g, -R * 2, 0, ['#FFFFFF', c, c]); g.beginPath(); g.moveTo(-R, 0); g.quadraticCurveTo(-R, -R * 2.1, 0, -R * 2.1); g.quadraticCurveTo(R, -R * 2.1, R, 0); g.closePath(); g.fill(); },
    jengibre: (g, s) => { const w = 0.95 * s; g.fillStyle = '#C98E4E'; g.fillRect(-w / 2, -0.55 * s, w, 0.55 * s); g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(-w * 0.62, -0.5 * s); g.lineTo(0, -s); g.lineTo(w * 0.62, -0.5 * s); g.closePath(); g.fill(); g.fillStyle = '#FF7FB3'; g.beginPath(); g.moveTo(-w * 0.52, -0.56 * s); g.lineTo(0, -0.92 * s); g.lineTo(w * 0.52, -0.56 * s); g.closePath(); g.fill(); g.fillStyle = '#7A4A2A'; rr(g, -w * 0.12, -0.3 * s, w * 0.24, 0.3 * s, w * 0.1); g.fill(); g.fillStyle = '#FFE14D'; g.fillRect(-w * 0.38, -0.42 * s, w * 0.15, w * 0.13); g.fillRect(w * 0.23, -0.42 * s, w * 0.15, w * 0.13); },
    helado: (g, s, c) => { const R = 0.24 * s; g.fillStyle = '#E8B97E'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-R * 0.8, -0.6 * s); g.lineTo(R * 0.8, -0.6 * s); g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, -0.66 * s, R, Math.PI * 0.95, Math.PI * 0.05); g.closePath(); g.fill(); g.fillStyle = '#FF5E7E'; g.beginPath(); g.arc(0, -0.66 * s - R, R * 0.22, 0, TAU); g.fill(); },
    palmera: (g, s) => { g.strokeStyle = '#A8784C'; g.lineWidth = 0.12 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.15 * s, -0.5 * s, 0.05 * s, -0.95 * s); g.stroke(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.55; g.fillStyle = i % 2 ? '#3FAE6A' : '#2F9A5A'; g.beginPath(); g.ellipse(0.05 * s + Math.cos(a) * 0.26 * s, -0.95 * s + Math.sin(a) * 0.12 * s + 0.06 * s, 0.32 * s, 0.07 * s, a, 0, TAU); g.fill(); } g.fillStyle = '#8B5E3C'; g.beginPath(); g.arc(0.05 * s, -0.9 * s, 0.05 * s, 0, TAU); g.fill(); },
    arbolMonedas: (g, s) => { P.arbol(g, s, '#8EE6A6'); [[-0.22, -0.7], [0.18, -0.85], [0.26, -0.6], [-0.05, -1.05], [-0.3, -0.95]].forEach(([x, y]) => { g.fillStyle = '#F2B705'; g.beginPath(); g.arc(x * s, y * s, 0.065 * s, 0, TAU); g.fill(); g.fillStyle = '#FFF1B8'; g.beginPath(); g.arc(x * s - 0.02 * s, y * s - 0.02 * s, 0.022 * s, 0, TAU); g.fill(); }); },
    monedas: (g, s) => { for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j * 2; i++) { const y = -i * 0.1 * s, x = (j - 1) * 0.3 * s; g.fillStyle = '#C98A00'; rr(g, x - 0.13 * s, y - 0.1 * s, 0.26 * s, 0.1 * s, 0.04 * s); g.fill(); g.fillStyle = i % 2 ? '#FFD84D' : '#F2B705'; rr(g, x - 0.13 * s, y - 0.1 * s, 0.26 * s, 0.065 * s, 0.04 * s); g.fill(); } },
    cofre: (g, s) => { const w = 0.7 * s; g.fillStyle = '#9A5A2A'; rr(g, -w / 2, -0.38 * s, w, 0.38 * s, 0.05 * s); g.fill(); g.fillStyle = '#FFD84D'; g.beginPath(); g.ellipse(0, -0.4 * s, w * 0.4, 0.12 * s, 0, Math.PI, 0); g.fill(); g.fillStyle = '#7A4220'; rr(g, -w / 2, -0.62 * s, w, 0.2 * s, 0.08 * s); g.fill(); g.fillStyle = '#F2B705'; g.fillRect(-0.05 * s, -0.33 * s, 0.1 * s, 0.14 * s); },
    casaPlaya: (g, s) => { const w = 0.9 * s; g.fillStyle = '#A8784C'; for (const x of [-0.32, 0.32]) g.fillRect(x * w - 0.03 * s, -0.25 * s, 0.06 * s, 0.25 * s); g.fillStyle = '#FFF1D6'; g.fillRect(-w * 0.45, -0.62 * s, w * 0.9, 0.38 * s); g.fillStyle = '#F2B705'; g.beginPath(); g.moveTo(-w * 0.6, -0.6 * s); g.lineTo(0, -0.95 * s); g.lineTo(w * 0.6, -0.6 * s); g.closePath(); g.fill(); g.fillStyle = '#8FD3FF'; g.fillRect(-w * 0.12, -0.52 * s, w * 0.24, 0.16 * s); },
    barca: (g, s) => { g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(0, -0.1 * s); g.lineTo(0, -0.85 * s); g.lineTo(0.38 * s, -0.2 * s); g.closePath(); g.fill(); g.fillStyle = '#C2452D'; g.beginPath(); g.moveTo(-0.4 * s, -0.1 * s); g.lineTo(0.45 * s, -0.1 * s); g.lineTo(0.32 * s, 0.05 * s); g.lineTo(-0.3 * s, 0.05 * s); g.closePath(); g.fill(); },
    iglu: (g, s) => { g.fillStyle = lg(g, -0.5 * s, 0, ['#FFFFFF', '#D6ECF8']); g.beginPath(); g.arc(0, 0, 0.48 * s, Math.PI, 0); g.fill(); g.strokeStyle = '#B9D8EC'; g.lineWidth = 0.025 * s; for (const y of [-0.16, -0.32]) { g.beginPath(); g.moveTo(-Math.sqrt(0.23 - y * y) * s, y * s); g.lineTo(Math.sqrt(0.23 - y * y) * s, y * s); g.stroke(); } g.fillStyle = '#5A7FA8'; g.beginPath(); g.arc(0.18 * s, 0, 0.14 * s, Math.PI, 0); g.fill(); },
    munecoNieve: (g, s) => { g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, -0.2 * s, 0.2 * s, 0, TAU); g.arc(0, -0.5 * s, 0.14 * s, 0, TAU); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(-0.05 * s, -0.53 * s, 0.018 * s, 0, TAU); g.arc(0.05 * s, -0.53 * s, 0.018 * s, 0, TAU); g.fill(); g.fillStyle = '#FF8A3D'; g.beginPath(); g.moveTo(0, -0.49 * s); g.lineTo(0.14 * s, -0.47 * s); g.lineTo(0, -0.45 * s); g.fill(); g.fillStyle = '#E0401F'; g.fillRect(-0.13 * s, -0.4 * s, 0.26 * s, 0.05 * s); },
    cristal: (g, s, c) => { g.fillStyle = lg(g, -0.7 * s, 0, ['#FFFFFF', c || '#9FDDF7']); for (const [x, h, w] of [[0, 0.7, 0.14], [-0.15, 0.45, 0.1], [0.16, 0.5, 0.1]]) { g.beginPath(); g.moveTo(x * s - w * s, 0); g.lineTo(x * s - w * s * 0.8, -h * s * 0.8); g.lineTo(x * s, -h * s); g.lineTo(x * s + w * s * 0.8, -h * s * 0.8); g.lineTo(x * s + w * s, 0); g.closePath(); g.fill(); } },
    arbolSeco: (g, s) => { g.strokeStyle = '#2A1E1C'; g.lineCap = 'round'; g.lineWidth = 0.08 * s; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.6 * s); g.moveTo(0, -0.35 * s); g.lineTo(-0.22 * s, -0.6 * s); g.moveTo(0, -0.45 * s); g.lineTo(0.24 * s, -0.72 * s); g.moveTo(0, -0.6 * s); g.lineTo(-0.1 * s, -0.85 * s); g.stroke(); },
    roca: (g, s, c) => { g.fillStyle = lg(g, -0.4 * s, 0, ['#6E5A54', '#3A2A26']); g.beginPath(); g.moveTo(-0.4 * s, 0); g.lineTo(-0.3 * s, -0.25 * s); g.lineTo(-0.05 * s, -0.4 * s); g.lineTo(0.25 * s, -0.3 * s); g.lineTo(0.4 * s, 0); g.closePath(); g.fill(); g.strokeStyle = '#FF8A3D'; g.lineWidth = 0.025 * s; g.beginPath(); g.moveTo(-0.1 * s, -0.32 * s); g.lineTo(0, -0.18 * s); g.lineTo(0.12 * s, -0.08 * s); g.stroke(); },
    obsidiana: (g, s) => P.cristal(g, s * 0.9, '#5A3A66'),
  };
  // imágenes oficiales (Tiny, Savy) para estatuas y carteles del fondo
  const IMG = {}; function mascota(n) { if (IMG[n]) return IMG[n]; const M = root.TQ_MASCOTAS && root.TQ_MASCOTAS[n]; if (!M || !root.Image) return null; const im = new root.Image(); im.src = M.src; return IMG[n] = im; }
  P.savyEstatua = (g, s) => { g.fillStyle = lg(g, -0.25 * s, 0, ['#FFF1D6', '#D9A35C']); rr(g, -0.32 * s, -0.25 * s, 0.64 * s, 0.25 * s, 0.05 * s); g.fill(); const im = mascota('savy'), M = root.TQ_MASCOTAS && root.TQ_MASCOTAS.savy; if (im && im.complete && im.naturalWidth) { const h = 0.8 * s, w = h * M.w / M.h; g.drawImage(im, -w / 2, -0.25 * s - h, w, h); } };

  // ===================== los 5 mundos: cielo, capas (de lejos a cerca) y cosas sueltas =====================
  // capa: { y: base de la cresta (m de fondo), amp, freq, c: [arriba, abajo], rim, haze (0-1 hacia el color del aire),
  //         props: [[tipo, cuántas, separación, escala]], extra: dibujo especial (castillo, volcán, cascada, mar, camino) }
  const MUNDOS = {
    cielo: { aire: ['#5DB2EE', '#A8DCFA', '#EAF7FF'], sol: '#FFF6C9', capas: [
      { y: 7.5, amp: 1.1, freq: 1.6, c: ['#FFFFFF', '#E1F0FB'], nube: 1 },
      { y: 11.5, amp: 2.6, freq: 0.9, c: ['#C9DDF0', '#AFC8E2'], nieve: '#FFFFFF', haze: 0.35 },
      { y: 13.3, amp: 0.7, freq: 2.2, c: ['#FFFFFF', '#E9F4FC'], nube: 1, alfa: 0.92 },
      { y: 17.5, amp: 1.0, freq: 0.9, c: ['#B9E2C6', '#9DD3B2'], haze: 0.3, props: [['pino', 9, 0.35, 0.45], ['arbol', 6, 0.45, 0.45]] },
      { y: 21.5, amp: 1.2, freq: 0.8, c: ['#A9E3A2', '#82CF8B'], rim: '#D9F7D2', props: [['arbol', 5, 0.7, 0.7], ['casa', 2, 1.2, 0.7], ['molino', 1, 1.5, 0.8]] },
      { y: 26.0, amp: 1.1, freq: 0.7, c: ['#9ADF92', '#6FC67C'], rim: '#D2F5CA', camino: 1, props: [['arbol', 4, 0.9, 0.85], ['calendario', 1, 1.5, 0.85], ['escudo', 1, 1.5, 0.9], ['arbusto', 3, 0.6, 0.8]] },
      { y: 30.5, amp: 1.0, freq: 0.8, c: ['#8EDA86', '#5EBF6C'], rim: '#C9F2C0', props: [['casa', 3, 1.2, 1.0], ['arbol', 3, 1.0, 1.05], ['valla', 2, 1.2, 0.9]] },
      { y: 35.5, amp: 0.9, freq: 0.7, c: ['#7ED37A', '#4FB866'], rim: '#BDEFB5', camino: 1, props: [['arbol', 4, 1.2, 1.25], ['arbusto', 4, 0.8, 1.1]] },
      { y: 40.5, amp: 0.6, freq: 0.6, c: ['#6FCB6E', '#3FA85A'], rim: '#B2EAA8', camino: 1, props: [['valla', 3, 1.4, 1.2], ['arbusto', 3, 1.0, 1.3]] },
    ], sueltas: 'nubes' },
    caramelo: { aire: ['#FFBEDD', '#FFDCD4', '#FFF4E6'], sol: '#FFF4C2', capas: [
      { y: 9.0, amp: 3.0, freq: 1.0, c: ['#E9C4F4', '#D3A8EC'], nieve: '#FFFBF4', gotas: 1, haze: 0.3 },
      { y: 12.5, amp: 2.4, freq: 1.2, c: ['#FFC1DA', '#F59EC2'], nieve: '#FFFBF4', gotas: 1, haze: 0.15 },
      { y: 16.5, amp: 0.9, freq: 1.0, c: ['#BDEFD9', '#93DFC0'], rim: '#E9FFF5', haze: 0.15, props: [['piruleta', 12, 0.35, 0.5], ['algodon', 4, 0.6, 0.5]] },
      { y: 20.5, amp: 1.3, freq: 0.7, c: ['#F2C892', '#D9A262'], rim: '#FFF0D6', cascada: '#7A4428', props: [['baston', 3, 1.0, 0.75], ['gominola', 4, 0.7, 0.7]] },
      { y: 25.0, amp: 0.25, freq: 1.4, c: ['#8A4B2E', '#5A2E1C'], rio: 1 },
      { y: 27.5, amp: 0.9, freq: 0.8, c: ['#FFD6E7', '#F7AFCB'], rim: '#FFF5FA', props: [['jengibre', 3, 1.3, 0.95], ['piruleta', 3, 0.9, 1.0], ['gominola', 3, 0.7, 0.9]] },
      { y: 32.0, amp: 1.0, freq: 0.7, c: ['#D9F5E8', '#A9E6CE'], rim: '#FFFFFF', props: [['algodon', 4, 1.3, 1.25], ['helado', 3, 1.0, 1.1]] },
      { y: 37.0, amp: 0.6, freq: 0.6, c: ['#FFE7B8', '#F2C88A'], rim: '#FFF8E8', props: [['piruleta', 3, 1.5, 1.45], ['baston', 2, 1.6, 1.3], ['gominola', 3, 1.0, 1.2]] },
    ], sueltas: 'algodon' },
    ahorro: { aire: ['#78CFF5', '#BCEBFF', '#ECFBFF'], sol: '#FFF6C9', capas: [
      { y: 9.5, amp: 0.05, freq: 1, c: ['#7AD6EE', '#3FA9DB'], mar: 1, islas: 1 },
      { y: 13.0, amp: 3.0, freq: 0.9, c: ['#7ED39A', '#4FB073'], rim: '#C9F2D5', haze: 0.2, picoUno: 1, cascada: '#BDEBFF', props: [['palmera', 4, 0.6, 0.55]] },
      { y: 18.0, amp: 1.0, freq: 0.9, c: ['#6CC98A', '#3FAE6A'], rim: '#BDEFC9', props: [['palmera', 6, 0.7, 0.75], ['arbolMonedas', 2, 1.2, 0.8]] },
      { y: 22.5, amp: 0.8, freq: 0.8, c: ['#F9E4A6', '#EAC56E'], rim: '#FFF6D6', props: [['arbolMonedas', 3, 1.3, 0.95], ['savyEstatua', 1, 2.0, 1.0], ['monedas', 2, 1.2, 0.9]] },
      { y: 27.0, amp: 0.5, freq: 0.9, c: ['#FBE7B5', '#EED08C'], rim: '#FFFAE8', props: [['casaPlaya', 2, 1.6, 1.05], ['cofre', 1, 1.5, 1.0], ['palmera', 2, 1.4, 1.1]] },
      { y: 31.0, amp: 0.05, freq: 1, c: ['#5FCFE3', '#2F8FD8'], mar: 1, props: [['barca', 2, 2.5, 1.0]] },
      { y: 34.0, amp: 0.4, freq: 0.8, c: ['#FBE7B5', '#E9C784'], rim: '#FFFAE8', props: [['palmera', 3, 1.6, 1.3], ['savyEstatua', 1, 2.0, 1.15], ['monedas', 2, 1.4, 1.1]] },
    ], sueltas: 'gaviotas' },
    hielo: { aire: ['#1A2456', '#3A4C8E', '#9DBDE6'], noche: 1, capas: [
      { y: 8.5, amp: 2.8, freq: 1.0, c: ['#B7CCEB', '#8DA9D6'], nieve: '#F4FAFF', haze: 0.25 },
      { y: 12.5, amp: 0.6, freq: 0.8, c: ['#D6E8F7', '#A9C6E6'], castillo: 1 },
      { y: 17.0, amp: 1.0, freq: 0.9, c: ['#E9F4FC', '#C3DCF0'], rim: '#FFFFFF', props: [['pinoNieve', 10, 0.4, 0.55]] },
      { y: 21.0, amp: 0.06, freq: 1, c: ['#BFE6FA', '#8CC8EC'], lago: 1 },
      { y: 23.5, amp: 0.9, freq: 0.8, c: ['#F2F8FD', '#CFE3F3'], rim: '#FFFFFF', props: [['iglu', 2, 1.6, 0.9], ['pinoNieve', 4, 0.8, 0.85], ['cristal', 2, 1.0, 0.8]] },
      { y: 28.5, amp: 1.0, freq: 0.7, c: ['#F6FBFF', '#D3E6F5'], rim: '#FFFFFF', props: [['pinoNieve', 4, 1.0, 1.2], ['munecoNieve', 2, 1.6, 1.0]] },
      { y: 33.5, amp: 0.6, freq: 0.6, c: ['#FFFFFF', '#DCEAF6'], rim: '#FFFFFF', props: [['cristal', 3, 1.4, 1.2], ['pinoNieve', 2, 1.8, 1.35]] },
    ], sueltas: 'copos' },
    volcan: { aire: ['#3A1F3A', '#A8372A', '#FFA25A'], capas: [
      { y: 10.5, amp: 0.2, freq: 1, c: ['#4A2E2E', '#2E1C1C'], volcan: 1 },
      { y: 14.5, amp: 1.6, freq: 1.0, c: ['#5A3A36', '#3A2420'], rim: '#8A5A4A', haze: 0.15, lavas: 1 },
      { y: 19.0, amp: 0.08, freq: 1, c: ['#FFB14D', '#E0401F'], lagoLava: 1 },
      { y: 21.5, amp: 1.0, freq: 0.9, c: ['#4A3330', '#2C1D1B'], rim: '#7A4E42', props: [['roca', 4, 0.8, 0.8], ['obsidiana', 3, 0.9, 0.8], ['arbolSeco', 3, 0.9, 0.85]] },
      { y: 26.0, amp: 0.9, freq: 0.8, c: ['#3E2B29', '#241817'], rim: '#6E453A', grietas: 1, props: [['arbolSeco', 3, 1.2, 1.1], ['roca', 3, 1.0, 1.0]] },
      { y: 30.5, amp: 0.5, freq: 0.7, c: ['#35241F', '#1E1412'], rim: '#5E3A30', grietas: 1, props: [['obsidiana', 3, 1.4, 1.2], ['roca', 2, 1.6, 1.3]] },
    ], sueltas: 'chispas' },
  };
  // dibujo especial de una capa (mar, río, lago, castillo, volcán, cascada, camino, grietas)
  function capaDraw(g, M, c, i, t) { const R = ridgeF(i * 131 + 7, c.y, c.amp, c.freq), hz = c.haze || 0, aire = M.aire[1], C0 = mix(c.c[0], aire, hz), C1 = mix(c.c[1], aire, hz * 0.7);
    g.save(); if (c.alfa) g.globalAlpha = c.alfa;
    if (c.nube) { // banco de nubes: bultos grandes en UNA silueta
      g.beginPath(); g.moveTo(-0.5, c.y + 6); g.lineTo(-0.5, R(-0.5)); for (let x = -0.5; x <= 8.1; x += 0.6) { const y1 = R(x), y2 = R(x + 0.6); g.quadraticCurveTo(x + 0.3, Math.min(y1, y2) - 0.55 * (0.6 + 0.4 * Math.sin(x * 3.1 + i)), x + 0.6, y2); } g.lineTo(8.1, c.y + 6); g.closePath(); g.fillStyle = lg(g, c.y - c.amp - 0.6, c.y + 2.5, [C0, C1]); g.fill(); g.restore(); return; }
    if (c.volcan) { // gran volcán humeante al fondo
      g.fillStyle = lg(g, c.y - 7, c.y + 2, ['#6A3A36', '#3A2222']); g.beginPath(); g.moveTo(-0.5, c.y + 2); g.lineTo(-0.5, c.y); g.quadraticCurveTo(1.6, c.y - 0.6, 2.7, c.y - 5.6); g.lineTo(4.9, c.y - 5.6); g.quadraticCurveTo(6.0, c.y - 0.6, 8.1, c.y); g.lineTo(8.1, c.y + 6); g.lineTo(-0.5, c.y + 6); g.closePath(); g.fill();
      g.fillStyle = '#FFB14D'; g.beginPath(); g.ellipse(3.8, c.y - 5.6, 1.1, 0.22, 0, 0, TAU); g.fill(); g.strokeStyle = '#FF7A1F'; g.lineWidth = 0.16; g.lineCap = 'round'; for (const [x0, x1] of [[3.3, 2.2], [4.1, 5.0], [3.7, 3.4]]) { g.beginPath(); g.moveTo(x0, c.y - 5.5); g.quadraticCurveTo((x0 + x1) / 2 + 0.3, c.y - 3.5, x1, c.y - 0.8); g.stroke(); }
      g.strokeStyle = '#FFE08A'; g.lineWidth = 0.05; for (const [x0, x1] of [[3.3, 2.2], [4.1, 5.0]]) { g.beginPath(); g.moveTo(x0, c.y - 5.5); g.quadraticCurveTo((x0 + x1) / 2 + 0.3, c.y - 3.5, x1, c.y - 0.8); g.stroke(); } g.restore(); return; }
    if (c.castillo) { // castillo de hielo con torres y ventanas que brillan, sobre su meseta
      band(g, R, C0, C1, 10, '#FFFFFF'); const base = c.y - 0.3; g.fillStyle = lg(g, base - 5, base, ['#F4FAFF', '#BFDCF2']);
      for (const [x, w, h] of [[1.6, 0.8, 3.0], [2.6, 0.9, 3.8], [3.8, 1.2, 4.8], [5.0, 0.9, 3.8], [6.0, 0.8, 3.0]]) { g.fillRect(x - w / 2, base - h, w, h); g.beginPath(); g.moveTo(x - w * 0.62, base - h); g.lineTo(x, base - h - w * 1.2); g.lineTo(x + w * 0.62, base - h); g.closePath(); g.fill(); }
      g.fillRect(1.6, base - 2.2, 4.4, 2.2); g.fillStyle = '#FFE9A8'; for (const [x, y] of [[2.6, 2.8], [3.8, 3.8], [5.0, 2.8], [3.8, 2.6], [1.6, 2.0], [6.0, 2.0]]) { rr(g, x - 0.12, base - y, 0.24, 0.36, 0.12); g.fill(); } g.fillStyle = '#5A7FA8'; rr(g, 3.45, base - 1.1, 0.7, 1.1, 0.35); g.fill(); g.restore(); return; }
    if (c.mar || c.lago || c.lagoLava || c.rio) { const top = c.y; g.fillStyle = lg(g, top, top + 3, c.c); g.fillRect(-0.5, top, 8.6, 8);
      g.fillStyle = c.lagoLava ? 'rgba(255,240,160,.55)' : 'rgba(255,255,255,.55)'; const q = rng(i * 77); for (let j = 0; j < 14; j++) { const x = q() * 7.6, y = top + 0.15 + q() * 2.2; rr(g, x, y, 0.3 + q() * 0.5, 0.045, 0.02); g.fill(); }
      if (c.islas) { g.fillStyle = mix('#5FB07A', '#BCEBFF', 0.45); for (const [x, w, h] of [[1.2, 1.6, 0.5], [5.8, 2.2, 0.8]]) { g.beginPath(); g.ellipse(x, top + 0.02, w / 2, h, 0, Math.PI, 0); g.fill(); } }
      if (c.lago) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.03; for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(0.5 + j * 1.5, top + 0.4); g.lineTo(0.9 + j * 1.5, top + 1.2); g.lineTo(1.3 + j * 1.5, top + 0.9); g.stroke(); } }
      g.restore(); return; }
    // capa de tierra normal (con nieve/nata en la cumbre si toca)
    if (c.nieve) { g.fillStyle = lg(g, c.y - c.amp, c.y + 2, [C0, C1]); g.beginPath(); g.moveTo(-0.5, c.y + 8); const q = rng(i * 31 + 3), pk = []; let x = -0.6; while (x < 8.4) { const h = c.amp * (0.55 + q() * 0.45); pk.push([x, h]); x += 1.2 + q() * 1.6; }
      pk.forEach(([px, h], j) => { const w = 0.9 + (j % 3) * 0.3; g.lineTo(px - w, c.y); g.lineTo(px - 0.1, c.y - h); g.quadraticCurveTo(px, c.y - h - 0.12, px + 0.1, c.y - h); g.lineTo(px + w, c.y); }); g.lineTo(8.6, c.y + 8); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.08)'; pk.forEach(([px, h], j) => { const w = 0.9 + (j % 3) * 0.3; g.beginPath(); g.moveTo(px + 0.05, c.y - h); g.lineTo(px + w, c.y); g.lineTo(px + w * 0.2, c.y); g.closePath(); g.fill(); });
      g.fillStyle = c.nieve; pk.forEach(([px, h]) => { const cw = 0.42, cy = c.y - h * 0.62; g.beginPath(); g.moveTo(px - 0.1, c.y - h); g.quadraticCurveTo(px, c.y - h - 0.12, px + 0.1, c.y - h); g.lineTo(px + cw, cy); if (c.gotas) for (let j = 0; j < 4; j++) { const dx = px + cw - (j + 0.5) * cw / 2; g.quadraticCurveTo(dx + 0.05, cy + (j % 2 ? 0.18 : 0.38), dx - 0.1, cy); } else for (let j = 0; j < 3; j++) { const dx = px + cw - (j + 1) * cw * 2 / 3; g.lineTo(dx + cw / 3, cy + 0.12); g.lineTo(dx, cy); } g.lineTo(px - cw, cy); g.closePath(); g.fill(); });
      g.restore(); return; }
    if (c.picoUno) { g.fillStyle = lg(g, c.y - 4.5, c.y + 2, [C0, C1]); g.beginPath(); g.moveTo(-0.5, c.y + 6); g.lineTo(-0.5, c.y); g.quadraticCurveTo(1.8, c.y - 0.4, 3.2, c.y - 4.2); g.quadraticCurveTo(3.8, c.y - 4.8, 4.5, c.y - 4.0); g.quadraticCurveTo(6.0, c.y - 0.4, 8.1, c.y); g.lineTo(8.1, c.y + 6); g.closePath(); g.fill();
      g.fillStyle = lg(g, c.y - 3.6, c.y, ['#FFFFFF', c.cascada]); g.beginPath(); g.moveTo(4.0, c.y - 3.4); g.quadraticCurveTo(4.25, c.y - 1.6, 4.35, c.y); g.lineTo(4.75, c.y); g.quadraticCurveTo(4.55, c.y - 1.6, 4.3, c.y - 3.5); g.closePath(); g.fill(); }
    else band(g, R, C0, C1, 9, c.rim);
    if (c.cascada && !c.picoUno) { g.fillStyle = lg(g, c.y - 1, c.y + 4.6, [c.cascada, mix(c.cascada, '#000000', 0.25)]); g.beginPath(); g.moveTo(5.2, R(5.2) + 0.02); g.quadraticCurveTo(5.45, c.y + 2, 5.35, c.y + 4.6); g.lineTo(6.0, c.y + 4.6); g.quadraticCurveTo(5.95, c.y + 2, 5.75, R(5.75) + 0.02); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 0.03; for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(5.35 + j * 0.13, R(5.4) + 0.2); g.lineTo(5.45 + j * 0.13, c.y + 4.4); g.stroke(); } }
    if (c.camino) { g.fillStyle = mix('#F2E2BC', C0, 0.2); g.beginPath(); const xm = 3.4 + (i % 2 ? 0.9 : -0.9); g.moveTo(xm - 0.25, R(xm) + 0.05); g.quadraticCurveTo(xm - 1.2, c.y + 1.6, xm - 0.4, c.y + 4); g.lineTo(xm + 0.6, c.y + 4); g.quadraticCurveTo(xm - 0.1, c.y + 1.6, xm + 0.25, R(xm) + 0.05); g.closePath(); g.fill(); }
    if (c.lavas || c.grietas) { g.strokeStyle = '#FF7A1F'; g.lineCap = 'round'; const q = rng(i * 19); for (let j = 0; j < (c.lavas ? 3 : 4); j++) { const x0 = 0.6 + q() * 6.4; g.lineWidth = c.lavas ? 0.12 : 0.05; g.beginPath(); g.moveTo(x0, R(x0) + 0.1); let x = x0, y = R(x0) + 0.1; for (let k = 0; k < 4; k++) { x += (q() - 0.5) * 0.6; y += 0.5 + q() * 0.6; g.lineTo(x, y); } g.stroke(); } }
    // cosas apoyadas en la cresta: separación mínima, y nunca en el hueco del camino
    (c.props || []).forEach(([tipo, n, gap, s], k) => place(i * 97 + k * 13, n, gap, 0.3, 7.3).forEach((o) => { g.save(); g.translate(o.x, R(o.x) + 0.04); const cs = ['#FF8FB0', '#7FD8FF', '#FFD84D', '#B89BFF', '#FF9E5E', '#8EE6A6']; P[tipo](g, s * (0.92 + o.r * 0.16), cs[o.c], t); g.restore(); }));
    g.restore(); }
  // —— trozos del paisaje (6 m de alto) pintados una vez ——
  const CACHE = {};
  function tile(M, key, i, W, k, dpr) { const id = key + ':' + i + ':' + W + ':' + k.toFixed(3); const C = CACHE[key] || (CACHE[key] = { m: new Map() }); if (C.m.has(id)) { const v = C.m.get(id); C.m.delete(id); C.m.set(id, v); return v; }
    const c = root.document.createElement('canvas'), d = Math.min(dpr, 2); c.width = Math.ceil(W * d); c.height = Math.ceil(TILE * k * d); const g = c.getContext('2d'); g.scale(k * d, k * d); g.translate(0, -i * TILE);
    M.capas.forEach((cp, j) => { if (cp.y - 6 > (i + 1) * TILE || cp.y + 9 < i * TILE) return; capaDraw(g, M, cp, j, 0); });
    C.m.set(id, c); if (C.m.size > 9) C.m.delete(C.m.keys().next().value); return c; }
  // —— lo que se pinta cada fotograma: aire, sol/luna/aurora y lo suelto (pocas cosas, claramente de fondo) ——
  function draw(ctx, tr, W, Hh, k, top, t, dpr) { const M = MUNDOS[tr.fondo || 'cielo'], Ltot = tr.L || 80, pr = Math.max(0, Math.min(1, top / Math.max(1, Ltot - Hh / k)));
    const gA = ctx.createLinearGradient(0, 0, 0, Hh); M.aire.forEach((c, j) => gA.addColorStop(j / 2, mix(c, M.aire[Math.min(2, j + 1)], pr * 0.35))); ctx.fillStyle = gA; ctx.fillRect(0, 0, W, Hh);
    if (M.noche) { const q = rng(5); ctx.fillStyle = '#FFFFFF'; for (let j = 0; j < 60; j++) { const x = q() * W, y = (q() * Hh * 0.8) - top * k * 0.02; ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + j)); ctx.fillRect(x, y, 1.6, 1.6); } ctx.globalAlpha = 1;
      for (let j = 0; j < 3; j++) { const y0 = Hh * (0.12 + j * 0.07) - top * k * 0.03; ctx.strokeStyle = ['rgba(120,255,200,.25)', 'rgba(150,200,255,.22)', 'rgba(200,140,255,.18)'][j]; ctx.lineWidth = 18 - j * 4; ctx.beginPath(); for (let x = -20; x <= W + 20; x += 10) ctx.lineTo(x, y0 + Math.sin(x * 0.012 + t * 0.4 + j) * 22); ctx.stroke(); } }
    else { const sy = Hh * 0.13 - top * k * 0.03, sx = W * 0.78, sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.38); sg.addColorStop(0, 'rgba(255,250,215,.95)'); sg.addColorStop(0.18, 'rgba(255,244,190,.55)'); sg.addColorStop(1, 'rgba(255,244,190,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, W, Hh); ctx.fillStyle = M.sol; ctx.beginPath(); ctx.arc(sx, sy, W * 0.06, 0, TAU); ctx.fill(); }
    // paisaje por trozos (parallax 0,42; empieza un poco por debajo de lo alto de la pantalla)
    const off = Hh * 0.18, yb0 = top * FB - off / k, i0 = Math.max(0, Math.floor(yb0 / TILE)), i1 = Math.floor((yb0 + Hh / k) / TILE);
    for (let i = i0; i <= i1; i++) { const c = tile(M, tr.fondo, i, W, k, dpr); ctx.drawImage(c, 0, (i * TILE - yb0) * k, W, TILE * k); }
    // humo del volcán (vivo)
    if (tr.fondo === 'volcan') { const vy = (10.5 - 5.6 - yb0) * k; if (vy > -Hh && vy < Hh) for (let j = 0; j < 6; j++) { const u = (t * 0.12 + j / 6) % 1; ctx.fillStyle = `rgba(90,70,80,${0.35 * (1 - u)})`; ctx.beginPath(); ctx.arc(W * 0.5 + Math.sin(u * 5 + j) * 20 * u, vy - u * Hh * 0.35, 18 + u * 50, 0, TAU); ctx.fill(); } }
    // cosas sueltas a 0,2 (delante del paisaje, detrás del recorrido)
    const q = rng(tr.fondo.length * 13), kind = M.sueltas;
    for (let j = 0; j < (kind === 'copos' || kind === 'chispas' ? 26 : 7); j++) { const bx = q() * W, by = q() * 70, sp = 0.5 + q();
      if (kind === 'copos' || kind === 'chispas') { const up = kind === 'chispas' ? -1 : 1, y = ((by * k + up * t * 22 * sp - top * k * 0.2) % (Hh + 40) + Hh + 40) % (Hh + 40) - 20, x = bx + Math.sin(t * sp + j) * 10; ctx.fillStyle = kind === 'copos' ? 'rgba(255,255,255,.85)' : 'rgba(255,170,60,.9)'; ctx.beginPath(); ctx.arc(x, y, kind === 'copos' ? 1.6 + sp : 1.2 + sp * 0.8, 0, TAU); ctx.fill(); continue; }
      const y = by * k * 0.6 - top * k * 0.2, x = ((bx + t * 6 * sp) % (W + 160)) - 80; if (y < -60 || y > Hh + 60) continue;
      if (kind === 'gaviotas' && j % 2) { ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 6, y, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.arc(x + 6, y, 6, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); continue; }
      cloud(ctx, x, y, (60 + sp * 40) * k / 50, (26 + sp * 14) * k / 50, kind === 'algodon' ? '#FFF2F8' : '#FFFFFF', kind === 'algodon' ? '#FFD3E6' : '#DDEEFA', 0.75); }
  }
  root.TQ_FONDOS = { draw, MUNDOS, P, cloud };
})(typeof window !== 'undefined' ? window : globalThis);
