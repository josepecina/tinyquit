/* =====================================================================
 * TinyQuit · Minijuego «Carrera de canicas» (9.0 F4 · gratis · Jose 7-8 dic)
 * ---------------------------------------------------------------------
 * API:  window.TQCanicas = { mount(el), unmount(), again() }   (+ Core para el robot de pruebas en Node)
 * Eliges tu canica entre 10 → cuenta atrás → corren todas con física de verdad (planck.js = Box2D: círculos
 * rígidos que chocan, ruedan y botan, nunca se montan una encima de otra) → podio → tarjeta común.
 * Piezas DEFINITIVAS y reutilizables: motor (Core), catálogo de piezas de pista, cámara que sigue a la primera,
 * barra de posiciones en vivo, cuenta atrás con compuerta, cartel de la marca, podio, sonidos y resultado.
 * Un recorrido nuevo = datos en canicas_pistas.js (no se toca este archivo).
 * Resultado: TQBridge.postMessage({game:'canicas', wait:1, pos, win, marble, track, ms, field}).
 * ===================================================================== */
(function (root) {
  'use strict';
  const PL = root.planck || (typeof require === 'function' ? require('./planck.min.js') : null);
  const DATA = root.TQCanicasDatos || (typeof require === 'function' ? require('./canicas_pistas.js') : null);
  function TQT(s) { try { const d = root.TQ_TR; return (d && typeof d[s] === 'string' && d[s]) || s; } catch (e) { return s; } }
  function tqSend(o) { try { if (root.TQBridge && root.TQBridge.postMessage) root.TQBridge.postMessage(JSON.stringify(o)); } catch (e) { /* sin app */ } }
  function vib(p) { try { if (root.TQBridge) tqSend({ ev: 'vib', p: p }); else if (root.navigator && root.navigator.vibrate) root.navigator.vibrate(p); } catch (e) { /* nada */ } }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FD = '"Fredoka","Trebuchet MS",sans-serif';
  const INK = '#22324F', MUTED = '#6B6F80';
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const ord = (n) => n + '.ª';

  /* ============================ MOTOR (Core) ============================ */
  // Física con sensación de canica de cristal: bota poco, rueda mucho, roza poco. Paso fijo de 1/120 s.
  const PHYS = { R: 0.32, G: 10, DT: 1 / 120, fr: 0.06, rest: 0.42, dens: 2.6, wallFr: 0.25, wallRest: 0.32, linDamp: 0.02, angDamp: 0.05 };
  // Catálogo de PIEZAS: cada una devuelve paredes (líneas) y, si hace falta, cuerpos que se mueven. Se amplía aquí
  // (molino, sube-y-baja, trampilla, péndulo, muelle, elevador…) y los recorridos solo las nombran.
  const PIEZAS = {
    marco: (p) => ({ walls: [[[p.x0, p.y0], [p.x0, p.y1]], [[p.x1, p.y0], [p.x1, p.y1]], [[p.x0, p.y1], [p.x1, p.y1]]] }),
    salida: (p) => ({ gate: [[p.x0, p.y], [p.x1, p.y]] }),
    rampa: (p) => ({ walls: [[p.a, p.b]] }),
    bandeja: (p) => ({ walls: [[p.a, p.b]] }),
    embudo: (p) => { const l = p.cx - p.hueco / 2, r = p.cx + p.hueco / 2, y2 = p.y1 + (p.cuello || 0);
      return { walls: [[[p.x0, p.y], [l, p.y1], [l, y2]], [[p.x1, p.y], [r, p.y1], [r, y2]]] }; },
    meta: () => ({}),
    cartel: () => ({}),
  };
  function pathInfo(cam) { const segs = []; let L = 0;
    for (let i = 0; i < cam.length - 1; i++) { const a = cam[i], b = cam[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); segs.push({ a, dx, dy, len, s0: L }); L += len; }
    return { segs, L }; }
  function project(P, x, y, from) { let best = null; // solo mira tramos cercanos al último: en zigzag el más cercano en línea recta puede ser el de abajo
    for (let i = Math.max(0, from - 1); i < Math.min(P.segs.length, from + 3); i++) { const s = P.segs[i]; const t = clamp(((x - s.a[0]) * s.dx + (y - s.a[1]) * s.dy) / (s.len * s.len), 0, 1);
      const px = s.a[0] + s.dx * t, py = s.a[1] + s.dy * t, d = Math.hypot(x - px, y - py); if (!best || d < best.d) best = { d, i, p: s.s0 + s.len * t }; }
    return best; }
  function build(track, seed, n, onHit) {
    const R = rng(seed), V = (x, y) => PL.Vec2(x, y);
    const world = new PL.World({ gravity: V(0, PHYS.G) });
    const ground = world.createBody(); let gate = null, meta = 1e9;
    const pen = track.piezas.find((q) => q.t === 'salida');
    for (const q of track.piezas) { const o = PIEZAS[q.t](q);
      for (const w of o.walls || []) ground.createFixture(PL.Chain(w.map((p) => V(p[0], p[1])), false), { friction: PHYS.wallFr, restitution: PHYS.wallRest });
      if (o.gate) { gate = world.createBody(); gate.createFixture(PL.Edge(V(o.gate[0][0], o.gate[0][1]), V(o.gate[1][0], o.gate[1][1])), { friction: PHYS.wallFr, restitution: 0.1 }); }
      if (q.t === 'meta') meta = q.y; }
    // salida: huecos en filas de 5, en orden al azar (cada carrera es distinta)
    const cols = 5, slots = [], w = pen.x1 - pen.x0;
    for (let r = 0; r < Math.ceil(n / cols); r++) for (let c = 0; c < cols; c++) slots.push([pen.x0 + w * (c + 0.5) / cols, pen.y - PHYS.R - 0.05 - r * (PHYS.R * 2 + 0.12)]);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    const P = pathInfo(track.camino), mar = [];
    for (let i = 0; i < n; i++) { const s = slots[i];
      const b = world.createBody({ type: 'dynamic', position: V(s[0] + (R() - 0.5) * 0.18, s[1]), bullet: true, linearDamping: PHYS.linDamp, angularDamping: PHYS.angDamp });
      b.createFixture(PL.Circle(PHYS.R), { density: PHYS.dens, friction: PHYS.fr, restitution: PHYS.rest }); b.setAngle(R() * 6.28); b.setUserData(i);
      mar.push({ i, b, seg: 0, prog: 0, done: false, t: 0, place: 0, lastP: 0, lastT: 0, stuck: 0 }); }
    if (onHit) world.on('post-solve', (c, imp) => { const v = imp && imp.normalImpulses ? imp.normalImpulses[0] : 0; if (v > 0.35) onHit(v); });
    return { world, gate, meta, P, mar, t: 0, go: false, acc: 0, order: [], track, R };
  }
  function open(race) { if (race.gate) { race.world.destroyBody(race.gate); race.gate = null; } race.go = true; race.t = 0;
    for (const m of race.mar) m.b.applyLinearImpulse(PL.Vec2((race.R() - 0.5) * 0.25, 0), m.b.getWorldCenter(), true); } // un empujoncito distinto a cada una: nada de carreras calcadas
  function step(race, dt) {
    race.acc = Math.min(race.acc + dt, 0.1);
    while (race.acc >= PHYS.DT) { race.world.step(PHYS.DT, 8, 3); race.acc -= PHYS.DT; if (race.go) race.t += PHYS.DT; }
    for (const m of race.mar) { const p = m.b.getPosition();
      const pr = project(race.P, p.x, p.y, m.seg); if (pr) { m.seg = pr.i; m.prog = Math.max(m.prog, pr.p); }
      if (!m.done && race.go && p.y > race.meta) { m.done = true; m.t = race.t; race.order.push(m.i); m.place = race.order.length; }
      if (race.go && !m.done) { if (m.prog > m.lastP + 0.15) { m.lastP = m.prog; m.lastT = race.t; } m.stuck = race.t - m.lastT; } }
  }
  // posiciones en vivo: las que han llegado por orden de llegada; el resto por lo que llevan recorrido
  function ranking(race) { const live = race.mar.filter((m) => !m.done).sort((a, b) => b.prog - a.prog); return race.order.map((i) => race.mar[i]).concat(live); }
  // carrera entera sin dibujar (robot de pruebas): duración, atascos y quién gana
  function simulate(track, seed, n, maxT) { const r = build(track, seed, n); step(r, 0.6); open(r); let stuck = 0;
    while (r.order.length < n && r.t < (maxT || 60)) { step(r, 1 / 30); for (const m of r.mar) if (m.stuck > 6) stuck = Math.max(stuck, m.stuck); }
    return { winner: r.order[0], first: r.mar[r.order[0]] ? r.mar[r.order[0]].t : -1, last: r.t, done: r.order.length, stuck }; }
  const Core = { PHYS, PIEZAS, build, open, step, ranking, simulate };

  /* ============================ DIBUJO ============================ */
  const SPR = {};
  // canica de cristal: color base con degradado, su dibujo (gira con la canica) y brillo fijo arriba a la izquierda
  function sprite(m, px) { const k = m.id + px; if (SPR[k]) return SPR[k];
    const c = document.createElement('canvas'), D = Math.ceil(px * 2); c.width = c.height = D; const g = c.getContext('2d'), r = D / 2;
    g.save(); g.beginPath(); g.arc(r, r, r - 0.5, 0, 7); g.clip();
    const gr = g.createRadialGradient(r * 0.7, r * 0.65, r * 0.1, r, r, r); gr.addColorStop(0, m.c[0]); gr.addColorStop(1, m.c[1]); g.fillStyle = gr; g.fillRect(0, 0, D, D);
    g.fillStyle = m.p; g.strokeStyle = m.p; g.lineCap = 'round';
    const P = m.pat;
    if (P === 'remolino' || P === 'ondas') { g.lineWidth = r * 0.22; g.globalAlpha = 0.85; for (let k2 = 0; k2 < (P === 'ondas' ? 3 : 2); k2++) { g.beginPath(); for (let a = 0; a < 7; a += 0.2) { const rr = r * (0.15 + a / 9), aa = a + k2 * Math.PI * (P === 'ondas' ? 0.66 : 1); g.lineTo(r + Math.cos(aa) * rr, r + Math.sin(aa) * rr); } g.stroke(); } }
    else if (P === 'rayas') { g.lineWidth = r * 0.2; g.globalAlpha = 0.8; for (let k2 = -2; k2 <= 2; k2++) { g.beginPath(); g.moveTo(r + k2 * r * 0.45 - r, 0); g.lineTo(r + k2 * r * 0.45 + r, D); g.stroke(); } }
    else if (P === 'estrellas') { const q = rng(7); for (let k2 = 0; k2 < 16; k2++) { g.globalAlpha = 0.5 + q() * 0.5; g.beginPath(); g.arc(q() * D, q() * D, r * (0.03 + q() * 0.07), 0, 7); g.fill(); } g.globalAlpha = 0.35; g.fillStyle = '#C79BFF'; g.beginPath(); g.ellipse(r, r, r * 0.9, r * 0.28, 0.6, 0, 7); g.fill(); }
    else if (P === 'lunares') { g.globalAlpha = 0.9; for (const [x, y, s] of [[0.5, 0.45, 0.18], [1.3, 0.7, 0.14], [0.8, 1.35, 0.16], [1.45, 1.4, 0.1], [0.35, 1.1, 0.09]]) { g.beginPath(); g.arc(x * r, y * r, s * r, 0, 7); g.fill(); } }
    else if (P === 'gajos') { g.lineWidth = r * 0.07; g.globalAlpha = 0.9; for (let a = 0; a < 6.28; a += 6.28 / 8) { g.beginPath(); g.moveTo(r, r); g.lineTo(r + Math.cos(a) * r, r + Math.sin(a) * r); g.stroke(); } g.beginPath(); g.arc(r, r, r * 0.12, 0, 7); g.fill(); }
    else if (P === 'ojo') { g.globalAlpha = 0.95; g.beginPath(); g.ellipse(r, r, r * 0.22, r * 0.9, 0, 0, 7); g.fill(); g.fillStyle = '#FFE14D'; g.globalAlpha = 0.6; g.beginPath(); g.ellipse(r, r, r * 0.1, r * 0.75, 0, 0, 7); g.fill(); }
    else if (P === 'arcoiris') { const cs = ['#FF6B6B', '#FFB13D', '#FFE14D', '#4CD97B', '#4DB8FF', '#9B7BFF']; g.lineWidth = r * 0.16; g.globalAlpha = 0.85; cs.forEach((cc, k2) => { g.strokeStyle = cc; g.beginPath(); g.arc(r, r * 1.5, r * (0.35 + k2 * 0.16), Math.PI, 0); g.stroke(); }); }
    else if (P === 'nacar') { g.globalAlpha = 0.45; const g2 = g.createLinearGradient(0, 0, D, D); g2.addColorStop(0, '#FFD9EC'); g2.addColorStop(0.5, '#D9F2FF'); g2.addColorStop(1, '#FFF2C2'); g.fillStyle = g2; g.fillRect(0, 0, D, D); }
    else if (P === 'tiny') { g.globalAlpha = 1; g.fillStyle = INK; g.beginPath(); g.arc(r - r * 0.28, r - r * 0.05, r * 0.09, 0, 7); g.arc(r + r * 0.28, r - r * 0.05, r * 0.09, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = r * 0.08; g.beginPath(); g.arc(r, r + r * 0.12, r * 0.16, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = 'rgba(255,143,192,.8)'; g.beginPath(); g.ellipse(r - r * 0.5, r + r * 0.15, r * 0.12, r * 0.07, 0, 0, 7); g.ellipse(r + r * 0.5, r + r * 0.15, r * 0.12, r * 0.07, 0, 0, 7); g.fill(); }
    g.restore(); SPR[k] = c; return c;
  }
  function drawMarble(ctx, m, x, y, rad, ang, me) {
    ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#1B2A44'; ctx.beginPath(); ctx.ellipse(x + rad * 0.15, y + rad * 0.95, rad * 0.8, rad * 0.22, 0, 0, 7); ctx.fill(); ctx.restore();
    const sp = sprite(m, Math.max(8, Math.round(rad * 2))); ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.drawImage(sp, -rad, -rad, rad * 2, rad * 2); ctx.restore();
    const hl = ctx.createRadialGradient(x - rad * 0.38, y - rad * 0.42, 0, x - rad * 0.38, y - rad * 0.42, rad * 0.75); hl.addColorStop(0, 'rgba(255,255,255,.85)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,70,.28)'; ctx.lineWidth = Math.max(1, rad * 0.08); ctx.beginPath(); ctx.arc(x, y, rad - ctx.lineWidth / 2, 0, 7); ctx.stroke();
    if (me) { ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = Math.max(2, rad * 0.16); ctx.beginPath(); ctx.arc(x, y, rad + ctx.lineWidth * 0.9, 0, 7); ctx.stroke(); }
  }
  function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function pill(ctx, x, y, w, h, fill, stroke) { rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); } }
  function txt(ctx, s, x, y, size, color, w, align) { ctx.font = `${w || 700} ${size}px ${FD}`; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function fitTxt(ctx, s, x, y, size, color, w, maxW) { let z = size; ctx.font = `${w || 700} ${z}px ${FD}`; while (ctx.measureText(s).width > maxW && z > size * 0.8) { z -= 0.5; ctx.font = `${w || 700} ${z}px ${FD}`; } txt(ctx, s, x, y, z, color, w); }
  function button(ctx, b, label, pressed, c1, c2, edge) { const off = pressed ? 4 : 0; rr(ctx, b.x, b.y + 6, b.w, b.h, b.h / 2); ctx.fillStyle = edge; ctx.fill();
    const g = ctx.createLinearGradient(0, b.y + off, 0, b.y + off + b.h); g.addColorStop(0, c1); g.addColorStop(1, c2); rr(ctx, b.x, b.y + off, b.w, b.h, b.h / 2); ctx.fillStyle = g; ctx.fill();
    fitTxt(ctx, label, b.x + b.w / 2, b.y + off + b.h / 2 + 1, 21, '#FFFFFF', 600, b.w - 28); }
  const hit = (b, p, pad) => b && p.x >= b.x - (pad || 0) && p.x <= b.x + b.w + (pad || 0) && p.y >= b.y - (pad || 0) && p.y <= b.y + b.h + (pad || 0);

  /* ============================ SONIDO ============================ */
  let AC = null, lastClick = 0;
  function ac() { try { if (!AC) AC = new (root.AudioContext || root.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } }
  function tone(f, d, vol, type) { if (!AC || !H || !H.s.snd) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* nada */ } }
  // choque de cristal: un «tic» agudo, más fuerte cuanto más fuerte el golpe (como mucho ~25 por segundo)
  function click(imp) { const now = Date.now(); if (now - lastClick < 40) return; lastClick = now; tone(2300 + Math.random() * 1400, 0.05, Math.min(0.07, 0.015 + imp * 0.02), 'triangle'); }

  /* ============================ JUEGO ============================ */
  let H = null;
  const KEY = 'tq.canicas';
  function load() { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { root.localStorage.setItem(KEY, JSON.stringify({ me: s.me, track: s.track, snd: s.snd })); } catch (e) { /* nada */ } }
  function createState() { const d = load();
    return { phase: 'menu', t: 0, me: clamp(d.me | 0, 0, 9), track: clamp(d.track | 0, 0, DATA.PISTAS.length - 1), snd: d.snd !== false, race: null, cam: -0.6, cd: 0, endT: 0, conf: [], pressed: null, ui: {}, rows: [] }; }
  function startRace(s) { tqSend({ ev: 'play' }); const tr = DATA.PISTAS[s.track];
    s.race = build(tr, (Date.now() ^ (Math.random() * 1e9)) >>> 0, DATA.CANICAS.length, click); step(s.race, 0.5); // se asientan detrás de la compuerta
    s.phase = 'cuenta'; s.cd = 0; s.cam = -0.6; s.endT = 0; s.conf = []; s.rows = DATA.CANICAS.map((_, i) => i); s.rowY = {}; save(s); }
  function finish(s) { const r = s.race, rank = ranking(r); const pos = rank.findIndex((m) => m.i === s.me) + 1;
    s.result = { pos, podium: rank.slice(0, 3).map((m) => m.i), ms: Math.round((r.mar[r.order[0]] ? r.mar[r.order[0]].t : r.t) * 1000) };
    s.phase = 'over'; s.t = 0; tqSend({ game: 'canicas', wait: 1, pos, win: pos === 1 ? 1 : 0, marble: DATA.CANICAS[s.me].id, track: DATA.PISTAS[s.track].id, ms: s.result.ms, field: r.mar.length });
    if (pos === 1) { vib([30, 40, 90]); [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => tone(f, 0.25, 0.08), k * 110)); for (let k = 0; k < 70; k++) s.conf.push({ x: Math.random(), y: -Math.random() * 0.3, v: 0.25 + Math.random() * 0.3, a: Math.random() * 6, c: ['#FF6B6B', '#FFE14D', '#4CD97B', '#4DB8FF', '#FF8FC0'][k % 5] }); }
    else vib(25); }
  function update(s, dt) { s.t += dt;
    if (s.phase === 'cuenta') { const before = Math.floor(s.cd / 0.8); s.cd += dt; const now = Math.floor(s.cd / 0.8); step(s.race, dt);
      if (now !== before && now < 3) { vib(12); tone(660, 0.12, 0.08); }
      if (s.cd >= 2.4) { open(s.race); s.phase = 'carrera'; vib(40); tone(990, 0.25, 0.09); } }
    else if (s.phase === 'carrera' || s.phase === 'fin') { step(s.race, dt); const r = s.race;
      if (s.phase === 'carrera' && r.order.length === 1 && !s.winT) { s.winT = r.t; vib([20, 30, 50]); tone(880, 0.18, 0.08); tone(1320, 0.3, 0.06); }
      if (s.phase === 'carrera' && (r.order.length === r.mar.length || (s.winT && r.t - s.winT > 6) || r.t > 90)) { s.phase = 'fin'; s.endT = 0; }
      if (s.phase === 'fin') { s.endT += dt; if (s.endT > 1.4) finish(s); } }
    if (s.phase === 'over') for (const c of s.conf) { c.y += c.v * dt; c.a += dt * 3; }
    // la barra de posiciones se reordena con suavidad
    if (s.race) { const rank = ranking(s.race); s.rowY = s.rowY || {}; rank.forEach((m, k) => { const y0 = s.rowY[m.i] == null ? k : s.rowY[m.i]; s.rowY[m.i] = y0 + (k - y0) * Math.min(1, dt * 8); }); s.rank = rank; }
  }
  function leaderY(s) { const r = s.race; let best = null; for (const m of r.mar) if (!m.done && (!best || m.prog > best.prog)) best = m; if (!best) best = r.mar[r.order[r.order.length - 1]]; return best.b.getPosition().y; }

  function drawScene(ctx, s, W, Hh) { const tr = DATA.PISTAS[s.track], T = DATA.TEMAS[tr.tema], k = W / tr.ancho, viewH = Hh / k;
    const top = s.cam;
    // cielo y colinas (se mueven más despacio que la pista: profundidad)
    const g = ctx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, T.cielo[0]); g.addColorStop(1, T.cielo[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    const par = (f, col, amp, base) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, Hh); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, base - top * k * f + Math.sin(x / W * 5 + f * 3) * amp); ctx.lineTo(W, Hh); ctx.fill(); };
    par(0.12, T.lejos, 18, Hh * 0.55); par(0.25, T.cerca, 14, Hh * 0.78);
    ctx.save(); ctx.translate(0, -top * k); ctx.scale(k, k);
    const meta = tr.piezas.find((q) => q.t === 'meta');
    // cartel de la marca (Jose 8 dic: publi suave mientras miras la carrera; cada app pone el suyo)
    for (const q of tr.piezas) if (q.t === 'cartel') { const br = root.TQ_APP || 'TinyQuit', w = q.w, h = w * 0.42;
      ctx.fillStyle = '#B9874D'; ctx.fillRect(q.x - 0.05, q.y - h * 0.1, 0.1, h * 1.2); rr(ctx, q.x - w / 2, q.y - h - h * 0.1, w, h, h * 0.3); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#E2D2BC'; ctx.lineWidth = 0.05; ctx.stroke();
      ctx.font = `700 ${h * 0.42}px ${FD}`; ctx.fillStyle = br === 'TinySave' ? '#E0559C' : '#6A4BEA'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(br, q.x, q.y - h * 0.6); }
    // meta: cuadros blancos y negros
    if (meta) { const n = 14, cw = tr.ancho / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? T.meta : '#FFFFFF'; ctx.fillRect(i * cw, meta.y - 0.12 + j * 0.12, cw, 0.12); } }
    // raíles: cada pared con volumen (sombra, cuerpo y brillo)
    const walls = []; for (const q of tr.piezas) { const o = PIEZAS[q.t](q); (o.walls || []).forEach((w) => walls.push([w, q.t === 'marco' ? T.marco : T.rail])); }
    const lay = (wd, off, idx) => { for (const [w, c] of walls) { ctx.strokeStyle = c[idx]; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); w.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + off) : ctx.moveTo(p[0], p[1] + off))); ctx.stroke(); } };
    lay(0.3, 0.08, 2); lay(0.26, 0, 1); lay(0.08, -0.06, 0);
    // compuerta de salida
    if (s.race && s.race.gate) { const pen = tr.piezas.find((q) => q.t === 'salida'); ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 0.16; ctx.setLineDash([0.4, 0.25]); ctx.beginPath(); ctx.moveTo(pen.x0, pen.y + 0.08); ctx.lineTo(pen.x1, pen.y + 0.08); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
    if (s.race) { const R = PHYS.R * k; for (const m of s.race.mar) { if (m.i === s.me) continue; const p = m.b.getPosition(); drawMarble(ctx, DATA.CANICAS[m.i], p.x * k, (p.y - top) * k, R, m.b.getAngle(), false); }
      const me = s.race.mar[s.me], p = me.b.getPosition(); drawMarble(ctx, DATA.CANICAS[s.me], p.x * k, (p.y - top) * k, R, me.b.getAngle(), true); }
    return { k, viewH };
  }
  function drawHud(ctx, s, W, Hh) { const r = s.race; if (!r) return; const rank = s.rank || ranking(r);
    // tu canica y su puesto, arriba a la izquierda
    const pos = rank.findIndex((m) => m.i === s.me) + 1; pill(ctx, 12, 12, 136, 44, 'rgba(255,255,255,.95)');
    drawMarble(ctx, DATA.CANICAS[s.me], 36, 34, 13, 0, false); txt(ctx, TQT('Tu canica'), 96, 26, 11, MUTED, 700); txt(ctx, ord(pos), 96, 44, 19, INK, 700);
    const sec = Math.max(0, r.t); pill(ctx, 156, 12, 74, 44, 'rgba(255,255,255,.95)'); txt(ctx, (sec).toFixed(1).replace('.', root.TQ_DEC || ',') + ' s', 193, 34, 16, INK, 700);
    // barra de posiciones en vivo (derecha): 1.ª arriba; la tuya con aro blanco
    const n = rank.length, step = clamp((Hh - 160) / n, 26, 40), x = W - 30, y0 = 78;
    pill(ctx, W - 54, y0 - 28, 48, step * (n - 1) + 56, 'rgba(255,255,255,.55)');
    for (const m of rank) { const yy = y0 + (s.rowY[m.i] || 0) * step; const mine = m.i === s.me;
      drawMarble(ctx, DATA.CANICAS[m.i], x, yy, mine ? 12 : 10, 0, mine); }
    txt(ctx, '1.ª', x, y0 - 18, 10, INK, 700);
    if (s.phase === 'cuenta') { const k2 = Math.floor(s.cd / 0.8), f = (s.cd % 0.8) / 0.8, lab = ['3', '2', '1'][k2] || TQT('¡Ya!'); const sc = 1.25 - f * 0.25;
      ctx.save(); ctx.translate(W / 2, Hh * 0.42); ctx.scale(sc, sc); ctx.globalAlpha = 1 - f * 0.3; txt(ctx, lab, 0, 4, 92, 'rgba(20,40,70,.25)', 700); txt(ctx, lab, 0, 0, 92, '#FFFFFF', 700); ctx.restore(); }
    if (s.phase === 'carrera' && r.t < 0.7) { ctx.globalAlpha = 1 - r.t / 0.7; txt(ctx, TQT('¡Ya!'), W / 2, Hh * 0.42, 80, '#FFFFFF', 700); ctx.globalAlpha = 1; }
    if (s.winT && (s.phase === 'carrera' || s.phase === 'fin')) { const w = DATA.CANICAS[r.order[0]]; const lab = r.order[0] === s.me ? TQT('¡Ha ganado tu canica!') : TQT('Gana') + ' ' + TQT(w.name); pill(ctx, W / 2 - 130, Hh - 86, 260, 52, 'rgba(255,255,255,.96)'); drawMarble(ctx, w, W / 2 - 100, Hh - 60, 14, 0, false); fitTxt(ctx, lab, W / 2 + 14, Hh - 59, 19, INK, 700, 196); }
  }
  function drawMenu(ctx, s, W, Hh) { const ui = s.ui = {}, cw = Math.min(W - 28, 380), cx = (W - cw) / 2, rad0 = Math.min(22, (cw - 40) / 5 * 0.36), ch = 34 + 28 + 34 + 36 + 2 * (rad0 * 2 + 34) + 14 + 56 + 30, cy = Math.max(16, (Hh - ch) / 2);
    ctx.fillStyle = 'rgba(255,255,255,.96)'; rr(ctx, cx, cy, cw, ch, 26); ctx.shadowColor = 'rgba(20,40,70,.18)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6; ctx.fill(); ctx.shadowColor = 'transparent';
    let y = cy + 34; fitTxt(ctx, TQT('Carrera de canicas'), W / 2, y, 26, INK, 700, cw - 40); y += 28; fitTxt(ctx, TQT('Elige tu canica: si gana, ¡ganas tú!'), W / 2, y, 14, MUTED, 600, cw - 40); y += 34;
    // recorrido (‹ nombre ›)
    const tr = DATA.PISTAS[s.track]; pill(ctx, cx + 20, y - 20, cw - 40, 40, '#F3EEFF'); fitTxt(ctx, TQT(tr.name), W / 2, y, 16, INK, 700, cw - 120);
    ui.prev = { x: cx + 20, y: y - 20, w: 44, h: 40 }; ui.next = { x: cx + cw - 64, y: y - 20, w: 44, h: 40 }; if (DATA.PISTAS.length > 1) { txt(ctx, '‹', cx + 42, y, 26, '#6A4BEA'); txt(ctx, '›', cx + cw - 42, y, 26, '#6A4BEA'); }
    y += 36; ui.cells = []; const cols = 5, gw = cw - 40, cell = gw / cols, rad = Math.min(22, cell * 0.36);
    DATA.CANICAS.forEach((m, i) => { const c = i % cols, r = Math.floor(i / cols), x = cx + 20 + cell * (c + 0.5), yy = y + r * (rad * 2 + 34) + rad; const sel = i === s.me;
      if (sel) { rr(ctx, x - cell / 2 + 3, yy - rad - 8, cell - 6, rad * 2 + 32, 16); ctx.fillStyle = '#EFEAFF'; ctx.fill(); ctx.strokeStyle = '#6A4BEA'; ctx.lineWidth = 2.5; ctx.stroke(); }
      drawMarble(ctx, m, x, yy, rad, 0, false); fitTxt(ctx, TQT(m.name), x, yy + rad + 13, 11, sel ? '#6A4BEA' : INK, 700, cell - 8);
      ui.cells.push({ x: x - cell / 2, y: yy - rad - 8, w: cell, h: rad * 2 + 32, i }); });
    y += 2 * (rad * 2 + 34) + 14; ui.go = { x: cx + 30, y, w: cw - 60, h: 56 };
    button(ctx, ui.go, TQT('¡A correr!'), s.pressed === 'go', '#FF9E5E', '#FF6B3D', '#D94A1F');
    ui.snd = { x: cx + cw - 50, y: cy + 12, w: 38, h: 38 }; pill(ctx, ui.snd.x, ui.snd.y, 38, 38, '#F3EEFF'); txt(ctx, s.snd ? '🔊' : '🔈', ui.snd.x + 19, ui.snd.y + 20, 16, INK, 400);
  }
  function drawOver(ctx, s, W, Hh) { const res = s.result, ui = s.ui = {}, cw = Math.min(W - 28, 370), ch = 400, cx = (W - cw) / 2, cy = Math.max(16, (Hh - ch) / 2), a = Math.min(1, s.t / 0.35);
    ctx.fillStyle = `rgba(20,40,70,${0.25 * a})`; ctx.fillRect(0, 0, W, Hh);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 30);
    ctx.fillStyle = '#FFFFFF'; rr(ctx, cx, cy, cw, ch, 26); ctx.fill();
    const won = res.pos === 1; fitTxt(ctx, won ? TQT('¡Ha ganado tu canica!') : TQT('Podio'), W / 2, cy + 38, 25, won ? '#E0A800' : INK, 700, cw - 40);
    // podio 2 · 1 · 3
    const base = cy + 230, pw = (cw - 60) / 3, hs = [96, 128, 72], order = [1, 0, 2], cols = ['#FFE07A', '#DCE3EE', '#F2C49B'];
    order.forEach((pi, k) => { const mi = res.podium[pi]; if (mi == null) return; const x = cx + 30 + k * pw, h = hs[k]; const m = DATA.CANICAS[mi];
      rr(ctx, x + 4, base - h, pw - 8, h, 12); ctx.fillStyle = cols[pi]; ctx.fill(); txt(ctx, ord(pi + 1), x + pw / 2, base - h + 24, 20, INK, 700);
      const bob = Math.sin(s.t * 3 + k) * 3; drawMarble(ctx, m, x + pw / 2, base - h - 26 + bob, 22, s.t * (pi === 0 ? 1.5 : 0.6), mi === s.me);
      fitTxt(ctx, TQT(m.name), x + pw / 2, base - h + 50, 12, INK, 700, pw - 12); });
    const me = DATA.CANICAS[s.me]; pill(ctx, cx + 24, base + 18, cw - 48, 52, '#F3EEFF'); drawMarble(ctx, me, cx + 52, base + 44, 15, 0, false);
    fitTxt(ctx, TQT('Tu canica') + ' (' + TQT(me.name) + '): ' + ord(res.pos), W / 2 + 14, base + 44, 17, INK, 700, cw - 110);
    ui.next = { x: cx + 30, y: cy + ch - 80, w: cw - 60, h: 56 }; button(ctx, ui.next, root.TQBridge ? TQT('Siguiente') : TQT('Otra vez'), s.pressed === 'next', '#FF9E5E', '#FF6B3D', '#D94A1F');
    ctx.restore();
    for (const c of s.conf) { ctx.fillStyle = c.c; ctx.save(); ctx.translate(c.x * W, c.y * Hh); ctx.rotate(c.a); ctx.fillRect(-4, -2, 8, 4); ctx.restore(); }
  }
  function frame(ts) { if (!H) return; const dt = Math.min(0.05, H.last ? (ts - H.last) / 1000 : 0); H.last = ts; const s = H.s, ctx = H.ctx, W = H.W, Hh = H.Hh;
    update(s, dt);
    ctx.setTransform(H.dpr, 0, 0, H.dpr, 0, 0);
    const tr = DATA.PISTAS[s.track], k = W / tr.ancho, viewH = Hh / k, mk = tr.piezas.find((q) => q.t === 'marco');
    // cámara: sigue a la primera (un poco por encima del centro, para ver lo que viene); en el menú, la salida
    const target = s.race && s.phase !== 'menu' ? leaderY(s) - viewH * 0.4 : -0.6;
    s.cam += (clamp(target, mk.y0, mk.y1 - viewH + 0.4) - s.cam) * Math.min(1, dt * 2.6);
    drawScene(ctx, s, W, Hh);
    if (s.phase === 'menu') drawMenu(ctx, s, W, Hh); else drawHud(ctx, s, W, Hh);
    if (s.phase === 'over') drawOver(ctx, s, W, Hh);
    H.raf = root.requestAnimationFrame(frame);
  }
  function toL(e) { const r = H.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onDown(e) { if (!H) return; ac(); const s = H.s, p = toL(e), ui = s.ui || {};
    if (s.phase === 'menu') { if (hit(ui.go, p, 4)) s.pressed = 'go'; else if (hit(ui.snd, p, 4)) { s.snd = !s.snd; save(s); }
      else if (DATA.PISTAS.length > 1 && hit(ui.prev, p)) { s.track = (s.track + DATA.PISTAS.length - 1) % DATA.PISTAS.length; vib(8); }
      else if (DATA.PISTAS.length > 1 && hit(ui.next, p)) { s.track = (s.track + 1) % DATA.PISTAS.length; vib(8); }
      else for (const c of ui.cells || []) if (hit(c, p)) { s.me = c.i; vib(10); tone(1200 + c.i * 90, 0.08, 0.05); save(s); } }
    else if (s.phase === 'over' && s.t > 0.6 && hit(ui.next, p, 4)) s.pressed = 'next'; }
  function onUp(e) { if (!H) return; const s = H.s, p = toL(e), ui = s.ui || {}, pr = s.pressed; s.pressed = null;
    if (pr === 'go' && hit(ui.go, p, 12)) { vib(20); startRace(s); }
    else if (pr === 'next' && hit(ui.next, p, 12)) { if (root.TQBridge) tqSend({ ev: 'next' }); else { s.phase = 'menu'; s.race = null; } } }
  function resize() { if (!H) return; const el = H.container, W = el.clientWidth || 360, Hh = el.clientHeight || 640, dpr = Math.min(2, root.devicePixelRatio || 1);
    H.W = W; H.Hh = Hh; H.dpr = dpr; H.canvas.width = Math.round(W * dpr); H.canvas.height = Math.round(Hh * dpr); H.canvas.style.width = W + 'px'; H.canvas.style.height = Hh + 'px'; }
  function mount(el) { if (H) unmount(); const canvas = document.createElement('canvas'); canvas.style.display = 'block'; canvas.style.touchAction = 'none'; canvas.setAttribute('aria-label', TQT('Carrera de canicas'));
    el.appendChild(canvas); H = { container: el, canvas, ctx: canvas.getContext('2d'), s: createState(), raf: 0, last: 0 };
    resize(); canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointerup', onUp);
    if (root.ResizeObserver) { H.ro = new root.ResizeObserver(resize); H.ro.observe(el); } else root.addEventListener('resize', resize);
    H.raf = root.requestAnimationFrame(frame); }
  function unmount() { if (!H) return; root.cancelAnimationFrame(H.raf); H.canvas.removeEventListener('pointerdown', onDown); H.canvas.removeEventListener('pointerup', onUp);
    if (H.ro) H.ro.disconnect(); else root.removeEventListener('resize', resize); if (H.canvas.parentNode) H.canvas.parentNode.removeChild(H.canvas); H = null; }
  root.TQCanicas = { mount, unmount, again: () => { if (H) { H.s.phase = 'menu'; H.s.race = null; } }, Core, _debug: { get s() { return H && H.s; }, start: () => H && startRace(H.s) } };
  if (typeof module !== 'undefined' && module.exports) module.exports = { Core };
})(typeof window !== 'undefined' ? window : globalThis);
