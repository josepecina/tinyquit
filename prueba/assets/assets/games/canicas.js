/* =====================================================================
 * TinyQuit · Minijuego «Carrera de canicas» (9.0 F4 · gratis · Jose 7-8 dic)
 * ---------------------------------------------------------------------
 * API:  window.TQCanicas = { mount(el), unmount(), again() }   (+ Core para el robot de pruebas en Node)
 * Menú (carrusel de recorridos con candados + carrusel de canicas) → cuenta atrás → corren 10 canicas con física
 * de verdad (planck.js = Box2D) → podio → «Siguiente» → tarjeta común de la app.
 * 10 recorridos: al principio solo el 1.º; si gana TU canica se abre el siguiente (en la web de prueba, todo abierto).
 * Un recorrido nuevo = datos en canicas_pistas.js + su fondo en FONDOS (aquí). Estándares: canicas_bot.js → CANICAS_OK.
 * Resultado: TQBridge.postMessage({game:'canicas', wait:1, pos, win, marble, track, ms, field, unlocked}).
 * ===================================================================== */
(function (root) {
  'use strict';
  const PL = root.planck || (typeof require === 'function' ? require('./planck.min.js') : null);
  const DATA = root.TQCanicasDatos || (typeof require === 'function' ? require('./canicas_pistas.js') : null);
  function TQT(s) { try { const d = root.TQ_TR; return (d && typeof d[s] === 'string' && d[s]) || s; } catch (e) { return s; } }
  function tqSend(o) { try { if (root.TQBridge && root.TQBridge.postMessage) root.TQBridge.postMessage(JSON.stringify(o)); } catch (e) { /* sin app */ } }
  // vibración con nombre (texturas de la app: tick, click, press, thud, success, celebrate, error…); en el navegador, ms
  const VMS = { tick: 8, click: 12, press: 15, thud: 40, hitsoft: 10, success: [20, 40, 40], celebrate: [30, 40, 90], error: [30, 50, 30] };
  function vib(p) { try { if (root.TQBridge) tqSend({ ev: 'vib', p: p }); else if (root.navigator && root.navigator.vibrate) root.navigator.vibrate(VMS[p] || p); } catch (e) { /* nada */ } }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FD = '"Fredoka","Trebuchet MS",sans-serif';
  const INK = '#22324F', MUTED = '#6B6F80';
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Jose 8 dic: «5º», sin punto ni «ª» pequeña rara
  const ord = (n) => n + 'º';

  /* ============================ MOTOR (Core) ============================ */
  // Canica de cristal: bota poco, rueda mucho, roza poco. Paso fijo de 1/120 s → misma semilla = misma carrera.
  const PHYS = { R: 0.32, G: 10, DT: 1 / 120, fr: 0.06, rest: 0.42, dens: 2.6, wallFr: 0.25, wallRest: 0.32, linDamp: 0.02, angDamp: 0.05 };
  const TAU = Math.PI * 2;
  // posición de los clavos al tresbolillo: hueco ≥ 0,85 m (más que una canica) entre clavos y con las paredes
  function pegs(p) { const out = [], g = 0.85 + p.r, w = p.x1 - p.x0 - 2 * g, n = Math.max(1, Math.floor(w / p.dx + 1e-6) + 1), cx = (p.x0 + p.x1) / 2;
    for (let r = 0; r < p.filas; r++) { const m = r % 2 ? n - 1 : n; for (let i = 0; i < m; i++) out.push([cx + (i - (m - 1) / 2) * p.dx, p.y0 + r * p.dy, p.r]); }
    return out; }
  // apertura de la trampilla (0 cerrada … 1 abierta) a lo largo de su ciclo
  function trapOpen(p, T) { const u = ((T + (p.fase || 0)) % p.P + p.P) % p.P, c = p.cerrada, o = 0.25, cl = 0.5; // se abre de golpe y se cierra despacio
    if (u < c) return 0; if (u < c + o) return (u - c) / o; const back = p.P - cl; if (u < back) return 1; return 1 - (u - back) / cl; }
  // Catálogo de PIEZAS. Cada una da paredes (líneas), círculos fijos y/o cuerpos que se mueven (con su update).
  const PIEZAS = {
    marco: (p) => ({ walls: [[[p.x0, p.y0], [p.x0, p.y1]], [[p.x1, p.y0], [p.x1, p.y1]], [[p.x0, p.y1], [p.x1, p.y1]]] }),
    salida: (p) => ({ gate: [[p.x0, p.y], [p.x1, p.y]] }),
    rampa: (p) => ({ walls: [[p.a, p.b]] }),
    linea: (p) => ({ walls: [p.p] }),
    bandeja: (p) => ({ walls: [[p.a, p.b]] }),
    embudo: (p) => { const l = p.cx - p.hueco / 2, r = p.cx + p.hueco / 2, y2 = p.y1 + (p.cuello || 0);
      return { walls: [[[p.x0, p.y], [l, p.y1], [l, y2]], [[p.x1, p.y], [r, p.y1], [r, y2]]] }; },
    clavos: (p) => ({ circles: pegs(p).map((c) => [c[0], c[1], c[2], p.rest || 0.5]) }),
    rebotador: (p) => ({ circles: [[p.x, p.y, p.r, 0.95]], bump: true }),
    goma: (p) => ({ walls: [[p.a, p.b]], rest: 0.92 }),
    // molino: aspas que giran siempre a la misma velocidad (cuerpo cinemático)
    molino: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'kinematic', position: V(p.x, p.y) });
      for (let i = 0; i < p.n; i++) { const a = i * TAU / p.n; b.createFixture(PL.Box(p.r / 2, 0.07, V(Math.cos(a) * p.r / 2, Math.sin(a) * p.r / 2), a), { friction: 0.3, restitution: 0.3 }); }
      b.createFixture(PL.Circle(0.2), { friction: 0.3, restitution: 0.3 }); b.setAngularVelocity(p.w); return { b, p, up: () => {} }; } }),
    // sube-y-baja: tabla con eje en el centro; se inclina con el peso de las canicas (dinámica, con tope)
    subebaja: (p) => ({ mover: (W, V, ground) => { const b = W.createBody({ type: 'dynamic', position: V(p.x, p.y), angularDamping: 0.6 });
      b.createFixture(PL.Box(p.l / 2, 0.07), { density: 4, friction: 0.3, restitution: 0.2 });
      W.createJoint(PL.RevoluteJoint({ enableLimit: true, lowerAngle: -0.42, upperAngle: 0.42 }, ground, b, V(p.x, p.y))); return { b, p, up: () => {} }; } }),
    // trampilla: puerta con bisagra en «a» que se abre hacia abajo cada P segundos (retiene y suelta de golpe)
    trampilla: (p) => ({ mover: (W, V) => { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], L = Math.hypot(dx, dy), a0 = Math.atan2(dy, dx), sg = dx >= 0 ? 1 : -1;
      const b = W.createBody({ type: 'kinematic', position: V(p.a[0], p.a[1]), angle: a0 }); b.createFixture(PL.Box(L / 2, 0.07, V(L / 2, 0), 0), { friction: 0.3, restitution: 0.2 });
      return { b, p, up: (T, dt) => { const tg = a0 + sg * 1.35 * trapOpen(p, T + dt); b.setAngularVelocity((tg - b.getAngle()) / dt); } }; } }),
    // péndulo: piruleta colgada que va y viene (cinemático: nunca se para ni se lo llevan las canicas)
    pendulo: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'kinematic', position: V(p.x, p.y) }), ang = (T) => (p.c || 0) + p.amp * Math.sin(TAU * (T + (p.fase || 0)) / p.P);
      b.createFixture(PL.Box(0.05, p.l / 2, V(0, p.l / 2), 0), { friction: 0.2, restitution: 0.4 }); b.createFixture(PL.Circle(V(0, p.l), 0.42), { friction: 0.2, restitution: 0.55 });
      b.setAngle(ang(0)); return { b, p, up: (T, dt) => b.setAngularVelocity((ang(T + dt) - b.getAngle()) / dt) }; } }),
    // esclusa: dos compuertas (bisagra en cada pared) que retienen a todas y se abren de golpe cuando han llegado «need»
    // (o «wait» s después de la primera); luego se quedan abiertas para las rezagadas
    esclusa: (p) => ({ mover: (W, V) => { const cx = (p.x0 + p.x1) / 2, mk = (ax, sg) => { const L = Math.hypot(cx - ax, p.v), a0 = Math.atan2(p.v, cx - ax);
        const b = W.createBody({ type: 'kinematic', position: V(ax, p.y), angle: a0 }); b.createFixture(PL.Box(L / 2, 0.08, V(L / 2, 0), 0), { friction: 0.3, restitution: 0.15 }); return { b, a0, sg, L }; };
      const doors = [mk(p.x0, 1), mk(p.x1, -1)]; let openT = -1, first = -1;
      return { b: doors[0].b, b2: doors[1].b, doors, p, up: (T, dt, race) => { if (openT < 0 && race && race.go) { let n = 0; for (const m of race.mar) if (m.prog >= p.trig) n++;
          if (n > 0 && first < 0) first = T; if (n >= p.need || (first >= 0 && T - first > p.wait)) openT = T; }
        const u = openT < 0 ? 0 : Math.min(1, (T + dt - openT) / 0.3); for (const d of doors) d.b.setAngularVelocity((d.a0 + d.sg * 1.4 * u - d.b.getAngle()) / dt); }, isOpen: () => openT >= 0 }; } }),
    meta: () => ({}),
    cartel: () => ({}),
  };
  function build(track, seed, n, onHit) {
    const R = rng(seed), V = (x, y) => PL.Vec2(x, y);
    const world = new PL.World({ gravity: V(0, PHYS.G) });
    const ground = world.createBody(); let gate = null, meta = 1e9; const movers = [], bumps = [];
    const pen = track.piezas.find((q) => q.t === 'salida');
    for (const q of track.piezas) { const o = PIEZAS[q.t](q);
      for (const w of o.walls || []) ground.createFixture(PL.Chain(w.map((p) => V(p[0], p[1])), false), { friction: PHYS.wallFr, restitution: o.rest || PHYS.wallRest });
      for (const c of o.circles || []) { const f = ground.createFixture(PL.Circle(V(c[0], c[1]), c[2]), { friction: 0.1, restitution: c[3] }); if (o.bump) { const bm = { x: c[0], y: c[1], hit: -9 }; f.setUserData(bm); bumps.push(bm); } }
      if (o.mover) movers.push(o.mover(world, V, ground));
      if (o.gate) { gate = world.createBody(); gate.createFixture(PL.Edge(V(o.gate[0][0], o.gate[0][1]), V(o.gate[1][0], o.gate[1][1])), { friction: PHYS.wallFr, restitution: 0.1 }); }
      if (q.t === 'meta') meta = q.y; }
    // salida: huecos en filas de 5, en orden al azar (cada carrera es distinta)
    const cols = 5, slots = [], w = pen.x1 - pen.x0;
    for (let r = 0; r < Math.ceil(n / cols); r++) for (let c = 0; c < cols; c++) slots.push([pen.x0 + w * (c + 0.5) / cols, pen.y - PHYS.R - 0.05 - r * (PHYS.R * 2 + 0.12)]);
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    const mar = [];
    for (let i = 0; i < n; i++) { const s = slots[i];
      const b = world.createBody({ type: 'dynamic', position: V(s[0] + (R() - 0.5) * 0.18, s[1]), bullet: true, linearDamping: PHYS.linDamp, angularDamping: PHYS.angDamp });
      b.createFixture(PL.Circle(PHYS.R), { density: PHYS.dens, friction: PHYS.fr, restitution: PHYS.rest }); b.setAngle(R() * 6.28); b.setUserData(i);
      mar.push({ i, b, slot: slots.indexOf(s), prog: s[1], done: false, t: 0, place: 0, lastP: s[1], lastT: 0, stuck: 0 }); }
    const race = { world, gate, meta, mar, movers, bumps, t: 0, T: 0, go: false, acc: 0, order: [], track, R };
    world.on('post-solve', (c, imp) => { const v = imp && imp.normalImpulses ? imp.normalImpulses[0] : 0; if (v <= 0.35) return;
      const fa = c.getFixtureA(), fb = c.getFixtureB(), ua = fa.getUserData(), ub = fb.getUserData(), bm = (ua && ua.hit != null && ua) || (ub && ub.hit != null && ub);
      if (bm) bm.hit = race.T; if (onHit) onHit(v, fa.getBody().getUserData(), fb.getBody().getUserData()); });
    return race;
  }
  function open(race) { if (race.gate) { race.world.destroyBody(race.gate); race.gate = null; } race.go = true; race.t = 0;
    for (const m of race.mar) m.b.applyLinearImpulse(PL.Vec2((race.R() - 0.5) * 0.25, 0), m.b.getWorldCenter(), true); } // un empujoncito distinto a cada una
  function step(race, dt) {
    race.acc = Math.min(race.acc + dt, 0.1);
    while (race.acc >= PHYS.DT) { for (const mv of race.movers) mv.up(race.T, PHYS.DT, race); race.world.step(PHYS.DT, 8, 3); race.acc -= PHYS.DT; race.T += PHYS.DT; if (race.go) race.t += PHYS.DT; }
    // el recorrido siempre BAJA: lo recorrido = lo más abajo que ha llegado cada canica (vale también en las bifurcaciones)
    for (const m of race.mar) { const p = m.b.getPosition(); m.prog = Math.max(m.prog, p.y);
      if (!m.done && race.go && p.y > race.meta) { m.done = true; m.t = race.t; race.order.push(m.i); m.place = race.order.length; }
      // «atascada» = ni baja ni se mueve: si se aleja 0,3 m de donde estaba (aunque sea rebotando hacia arriba), no lo está
      if (race.go && !m.done) { if (m.ax == null || m.prog > m.lastP + 0.15 || Math.hypot(p.x - m.ax, p.y - m.ay) > 0.3) { m.lastP = m.prog; m.lastT = race.t; m.ax = p.x; m.ay = p.y; m.nudge = 0; } m.stuck = race.t - m.lastT;
        // anti-tapón (como la mesa que vibra en las carreras de verdad): si lleva 2,5 s sin bajar, un empujoncito de lado cada 0,5 s
        if (m.stuck > 2.5 && race.t - (m.nudge || 0) > 0.5) { m.nudge = race.t; m.b.applyLinearImpulse(PL.Vec2((race.R() - 0.5) * 0.9, -0.25), m.b.getWorldCenter(), true); } } }
  }
  // posiciones en vivo: las que han llegado por orden de llegada; el resto por lo que llevan recorrido
  function ranking(race) { const live = race.mar.filter((m) => !m.done).sort((a, b) => b.prog - a.prog); return race.order.map((i) => race.mar[i]).concat(live); }
  // carrera entera sin dibujar (robot de pruebas): duración, atascos, adelantamientos y quién gana
  function simulate(track, seed, n, maxT) { const r = build(track, seed, n); step(r, 0.6); open(r); let stuck = 0, leadCh = 0, lead = -1, nxt = 0, early = -1, escaped = 0;
    const mk = track.piezas.find((q) => q.t === 'marco');
    while (r.order.length < n && r.t < (maxT || 60)) { step(r, 1 / 30);
      for (const m of r.mar) { if (m.stuck > 6) stuck = Math.max(stuck, m.stuck); const p = m.b.getPosition(); if (p.x < mk.x0 - 0.05 || p.x > mk.x1 + 0.05 || p.y > mk.y1 + 0.5) escaped++; }
      if (r.t >= nxt) { nxt += 0.25; const L = ranking(r)[0].i; if (lead >= 0 && L !== lead) leadCh++; lead = L; if (early < 0 && r.t >= 8) early = L; } }
    const w = r.order[0];
    return { winner: w, first: r.mar[w] ? r.mar[w].t : -1, last: r.t, done: r.order.length, stuck, leadCh, early, escaped, slot: w != null ? r.mar[w].slot : -1, slots: r.mar.map((m) => m.slot), order: r.order.slice() }; }
  const Core = { PHYS, PIEZAS, build, open, step, ranking, simulate, pegs, trapOpen };

  /* ============================ DIBUJO: canicas ============================ */
  const SPR = {};
  // canica de cristal a ALTA resolución (px reales de pantalla × 2): nítida; el dibujo gira con la canica, el brillo no
  function sprite(m, px) { const D = Math.max(16, Math.ceil(px / 8) * 8), k = m.id + D; if (SPR[k]) return SPR[k];
    const c = (root.document || {}).createElement('canvas'); c.width = c.height = D; const g = c.getContext('2d'), r = D / 2;
    g.save(); g.beginPath(); g.arc(r, r, r, 0, 7); g.clip();
    const gr = g.createRadialGradient(r * 0.75, r * 0.7, r * 0.05, r, r, r * 1.02); gr.addColorStop(0, m.c[0]); gr.addColorStop(0.55, m.c[1]); gr.addColorStop(1, m.c[2]); g.fillStyle = gr; g.fillRect(0, 0, D, D);
    g.fillStyle = m.p; g.strokeStyle = m.p; g.lineCap = 'round'; g.lineJoin = 'round';
    const P = m.pat;
    if (P === 'remolino' || P === 'ondas') { const arms = P === 'ondas' ? 3 : 2; g.globalAlpha = 0.9;
      for (let k2 = 0; k2 < arms; k2++) { g.lineWidth = r * (P === 'ondas' ? 0.14 : 0.2); g.beginPath(); for (let a = 0; a < 7.5; a += 0.08) { const rr2 = r * (0.06 + a / 8.2), aa = a + k2 * TAU / arms; g.lineTo(r + Math.cos(aa) * rr2, r + Math.sin(aa) * rr2); } g.stroke(); }
      if (P === 'remolino') { g.globalAlpha = 0.55; g.fillStyle = '#FFF3A8'; g.beginPath(); g.arc(r * 0.8, r * 0.85, r * 0.16, 0, 7); g.fill(); } }
    else if (P === 'rayas') { g.globalAlpha = 0.85; g.lineWidth = r * 0.16; for (let k2 = -3; k2 <= 3; k2++) { g.beginPath(); g.moveTo(r + k2 * r * 0.42 - r, 0); g.lineTo(r + k2 * r * 0.42 + r, D); g.stroke(); } g.globalAlpha = 0.35; g.strokeStyle = '#0E6B42'; g.lineWidth = r * 0.05; for (let k2 = -3; k2 <= 3; k2++) { g.beginPath(); g.moveTo(r + k2 * r * 0.42 - r + r * 0.12, 0); g.lineTo(r + k2 * r * 0.42 + r + r * 0.12, D); g.stroke(); } }
    else if (P === 'estrellas') { g.globalAlpha = 0.55; const neb = g.createRadialGradient(r * 1.2, r * 0.8, 0, r * 1.2, r * 0.8, r * 0.9); neb.addColorStop(0, '#FF8FD8'); neb.addColorStop(1, 'rgba(255,143,216,0)'); g.fillStyle = neb; g.fillRect(0, 0, D, D);
      const neb2 = g.createRadialGradient(r * 0.6, r * 1.3, 0, r * 0.6, r * 1.3, r * 0.8); neb2.addColorStop(0, '#5CE1FF'); neb2.addColorStop(1, 'rgba(92,225,255,0)'); g.fillStyle = neb2; g.fillRect(0, 0, D, D);
      const q = rng(7); g.fillStyle = m.p; for (let k2 = 0; k2 < 26; k2++) { g.globalAlpha = 0.45 + q() * 0.55; g.beginPath(); g.arc(q() * D, q() * D, r * (0.02 + q() * 0.05), 0, 7); g.fill(); }
      g.globalAlpha = 1; for (const [x, y, s] of [[0.55, 0.6, 0.13], [1.4, 1.25, 0.1]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = (i % 2 ? 0.42 : 1) * s * r; g.lineTo(x * r + Math.cos(a) * rr2, y * r + Math.sin(a) * rr2); } g.fill(); } }
    else if (P === 'lunares') { g.globalAlpha = 0.95; for (const [x, y, s] of [[0.5, 0.45, 0.2], [1.3, 0.62, 0.15], [0.78, 1.32, 0.18], [1.5, 1.42, 0.12], [0.3, 1.05, 0.1], [1.05, 0.95, 0.08], [1.7, 0.95, 0.09]]) { g.beginPath(); g.arc(x * r, y * r, s * r, 0, 7); g.fill(); } }
    else if (P === 'gajos') { g.globalAlpha = 0.9; g.lineWidth = r * 0.08; g.beginPath(); g.arc(r, r, r * 0.86, 0, 7); g.stroke(); for (let a = 0; a < TAU; a += TAU / 8) { g.beginPath(); g.moveTo(r, r); g.lineTo(r + Math.cos(a) * r * 0.86, r + Math.sin(a) * r * 0.86); g.stroke(); } g.beginPath(); g.arc(r, r, r * 0.13, 0, 7); g.fill(); }
    else if (P === 'ojo') { g.globalAlpha = 0.95; const e = g.createLinearGradient(r * 0.75, 0, r * 1.25, 0); e.addColorStop(0, '#0F8A4F'); e.addColorStop(0.5, '#6BF0A8'); e.addColorStop(1, '#0F8A4F'); g.fillStyle = e; g.beginPath(); g.moveTo(r, 0); g.bezierCurveTo(r * 1.45, r * 0.5, r * 1.45, r * 1.5, r, D); g.bezierCurveTo(r * 0.55, r * 1.5, r * 0.55, r * 0.5, r, 0); g.fill(); g.fillStyle = '#FFE14D'; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(r, r, r * 0.07, r * 0.7, 0, 0, 7); g.fill(); }
    else if (P === 'arcoiris') { // Jose 8 dic: TODA arcoíris (no blanca con un arco en medio)
      const cs = ['#FF5E6C', '#FF9A3D', '#FFE14D', '#4FD98A', '#3FB8FF', '#7B6BFF', '#E36BFF'];
      if (g.createConicGradient) { const cg = g.createConicGradient(0.4, r, r); cs.concat([cs[0]]).forEach((cc, i) => cg.addColorStop(i / cs.length, cc)); g.fillStyle = cg; g.fillRect(0, 0, D, D); }
      else { const N = 84; for (let i = 0; i < N; i++) { const a0 = i / N * TAU, col = cs[Math.floor(i / N * cs.length)]; g.fillStyle = col; g.beginPath(); g.moveTo(r, r); g.arc(r, r, r * 1.1, a0, a0 + TAU / N + 0.02); g.fill(); } }
      g.globalAlpha = 0.5; g.strokeStyle = '#FFFFFF'; g.lineWidth = r * 0.07; for (let k2 = 0; k2 < 3; k2++) { g.beginPath(); for (let a = 0; a < 6; a += 0.08) { const rr2 = r * (0.05 + a / 6.5), aa = a + k2 * TAU / 3; g.lineTo(r + Math.cos(aa) * rr2, r + Math.sin(aa) * rr2); } g.stroke(); }
      g.globalAlpha = 1; const sh = g.createRadialGradient(r, r, r * 0.55, r, r, r); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(60,30,110,.35)'); g.fillStyle = sh; g.fillRect(0, 0, D, D); }
    else if (P === 'nacar') { g.globalAlpha = 0.6; const g2 = g.createLinearGradient(0, 0, D, D); g2.addColorStop(0, '#FFD9EC'); g2.addColorStop(0.35, '#D9F2FF'); g2.addColorStop(0.7, '#FFF2C2'); g2.addColorStop(1, '#E7DBFF'); g.fillStyle = g2; g.fillRect(0, 0, D, D); g.globalAlpha = 0.35; g.strokeStyle = '#FFFFFF'; g.lineWidth = r * 0.05; for (let k2 = 1; k2 < 5; k2++) { g.beginPath(); g.ellipse(r * 1.1, r * 0.9, r * 0.2 * k2, r * 0.14 * k2, 0.6, 0, 7); g.stroke(); } }
    else if (P === 'tiny') { g.globalAlpha = 1; g.fillStyle = INK; g.beginPath(); g.ellipse(r - r * 0.3, r - r * 0.05, r * 0.09, r * 0.12, 0, 0, 7); g.ellipse(r + r * 0.3, r - r * 0.05, r * 0.09, r * 0.12, 0, 0, 7); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(r - r * 0.27, r - r * 0.1, r * 0.035, 0, 7); g.arc(r + r * 0.33, r - r * 0.1, r * 0.035, 0, 7); g.fill();
      g.strokeStyle = INK; g.lineWidth = r * 0.075; g.beginPath(); g.arc(r, r + r * 0.12, r * 0.15, 0.25, Math.PI - 0.25); g.stroke(); g.fillStyle = 'rgba(255,143,192,.75)'; g.beginPath(); g.ellipse(r - r * 0.52, r + r * 0.18, r * 0.13, r * 0.08, 0, 0, 7); g.ellipse(r + r * 0.52, r + r * 0.18, r * 0.13, r * 0.08, 0, 0, 7); g.fill(); }
    // volumen: borde más oscuro (cristal) por dentro
    g.globalAlpha = 1; const rim = g.createRadialGradient(r, r, r * 0.62, r, r, r); rim.addColorStop(0, 'rgba(0,0,0,0)'); rim.addColorStop(1, 'rgba(10,20,50,.28)'); g.fillStyle = rim; g.fillRect(0, 0, D, D);
    g.restore(); SPR[k] = c; return c;
  }
  const HL = {};
  // brillo fijo (luz arriba a la izquierda) + reflejo pequeño abajo: no gira con la canica
  function gloss(px) { const D = Math.max(16, Math.ceil(px / 8) * 8); if (HL[D]) return HL[D]; const c = root.document.createElement('canvas'); c.width = c.height = D; const g = c.getContext('2d'), r = D / 2;
    const h = g.createRadialGradient(r * 0.62, r * 0.55, 0, r * 0.62, r * 0.55, r * 0.62); h.addColorStop(0, 'rgba(255,255,255,.95)'); h.addColorStop(0.35, 'rgba(255,255,255,.45)'); h.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = h; g.beginPath(); g.arc(r, r, r, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(r * 0.62, r * 0.5, r * 0.2, r * 0.11, -0.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = r * 0.07; g.beginPath(); g.arc(r, r, r * 0.8, 0.35, 1.25); g.stroke();
    g.strokeStyle = 'rgba(20,35,70,.35)'; g.lineWidth = Math.max(1, r * 0.06); g.beginPath(); g.arc(r, r, r - g.lineWidth / 2, 0, 7); g.stroke(); HL[D] = c; return c; }
  // Jose 8 dic: sin sombra (salía hasta en el aire) y sin el aro de «la tuya» durante la carrera
  function drawMarble(ctx, m, x, y, rad, ang) { const px = rad * 2 * (H ? H.dpr : 2) * 1.5;
    const sp = sprite(m, px); ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.drawImage(sp, -rad, -rad, rad * 2, rad * 2); ctx.restore();
    ctx.drawImage(gloss(px), x - rad, y - rad, rad * 2, rad * 2); }

  /* ============================ DIBUJO: utilidades ============================ */
  function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function card(ctx, x, y, w, h, r, fill) { ctx.save(); ctx.shadowColor = 'rgba(20,40,70,.2)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; rr(ctx, x, y, w, h, r); ctx.fillStyle = fill || '#FFFFFF'; ctx.fill(); ctx.restore(); }
  function pill(ctx, x, y, w, h, fill) { rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); }
  function txt(ctx, s, x, y, size, color, w, align) { ctx.font = `${w || 700} ${size}px ${FD}`; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  // texto dentro de su caja: baja hasta el 80 % y, si aun así no cabe, se desplaza de lado a lado (GUIA §0.15)
  function fitTxt(ctx, s, x, y, size, color, w, maxW, align) { let z = size; ctx.font = `${w || 700} ${z}px ${FD}`; while (ctx.measureText(s).width > maxW && z > size * 0.8) { z -= 0.5; ctx.font = `${w || 700} ${z}px ${FD}`; }
    const tw = ctx.measureText(s).width; if (tw <= maxW) { txt(ctx, s, x, y, z, color, w, align); return; }
    const t = H ? H.s.t : 0, sh = (tw - maxW) * (0.5 - 0.5 * Math.cos(t * 0.8)), x0 = align === 'left' ? x : x - maxW / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y - z, maxW, z * 2); ctx.clip(); txt(ctx, s, x0 - sh, y, z, color, w, 'left'); ctx.restore(); }
  function button(ctx, b, label, pressed, c1, c2, edge) { const off = pressed ? 5 : 0; rr(ctx, b.x, b.y + 7, b.w, b.h, b.h / 2); ctx.fillStyle = edge; ctx.fill();
    const g = ctx.createLinearGradient(0, b.y + off, 0, b.y + off + b.h); g.addColorStop(0, c1); g.addColorStop(1, c2); rr(ctx, b.x, b.y + off, b.w, b.h, b.h / 2); ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.25; rr(ctx, b.x + 14, b.y + off + 5, b.w - 28, b.h * 0.32, b.h * 0.16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.restore();
    fitTxt(ctx, label, b.x + b.w / 2, b.y + off + b.h / 2 + 1, 21, '#FFFFFF', 600, b.w - 32); }
  const hit = (b, p, pad) => b && p.x >= b.x - (pad || 0) && p.x <= b.x + b.w + (pad || 0) && p.y >= b.y - (pad || 0) && p.y <= b.y + b.h + (pad || 0);
  function lockIcon(ctx, x, y, s, col) { ctx.save(); ctx.fillStyle = col || '#FFFFFF'; ctx.strokeStyle = col || '#FFFFFF'; ctx.lineWidth = s * 0.16; ctx.beginPath(); ctx.arc(x, y - s * 0.2, s * 0.32, Math.PI, 0); ctx.stroke(); rr(ctx, x - s * 0.5, y - s * 0.2, s, s * 0.78, s * 0.16); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(x, y + s * 0.15, s * 0.1, 0, 7); ctx.fill(); ctx.restore(); }
  // nube de Tiny (una sola silueta: rectángulo + 3 círculos en el MISMO trazo)
  function tinyCloud(ctx, x, y, s, face) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(-0.9, 0.35); ctx.arc(-0.55, 0.05, 0.4, Math.PI * 0.8, Math.PI * 1.55); ctx.arc(0.02, -0.22, 0.52, Math.PI * 1.15, Math.PI * 1.95); ctx.arc(0.6, 0.08, 0.38, Math.PI * 1.45, Math.PI * 0.25); ctx.lineTo(0.75, 0.45); ctx.lineTo(-0.8, 0.45); ctx.closePath();
    const g = ctx.createLinearGradient(0, -0.75, 0, 0.45); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#DCEBF8'); ctx.fillStyle = g; ctx.fill();
    if (face) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(-0.2, 0.02, 0.06, 0.085, 0, 0, 7); ctx.ellipse(0.24, 0.02, 0.06, 0.085, 0, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0.02, 0.12, 0.1, 0.3, Math.PI - 0.3); ctx.stroke(); ctx.fillStyle = 'rgba(255,143,192,.7)'; ctx.beginPath(); ctx.ellipse(-0.42, 0.16, 0.09, 0.05, 0, 0, 7); ctx.ellipse(0.45, 0.16, 0.09, 0.05, 0, 0, 7); ctx.fill(); }
    ctx.restore(); }

  /* ============================ DIBUJO: fondo (Montaña de caramelo) ============================ */
  // Escena: bajamos por la cara de una montaña de pastel. Arriba, el cielo con montañas de nata a lo lejos; luego las capas
  // de bizcocho con nata que gotea, gominolas incrustadas y piruletas en las repisas; abajo, el lago de chocolate.
  // Todo con parallax: el cielo casi quieto, las montañas lejanas despacio, la pared de pastel a 0,55 y el recorrido a 1.
  const FONDO = {};
  function fondoCaramelo(tr, T) { if (FONDO[tr.id]) return FONDO[tr.id]; const q = rng(4242), mk = tr.piezas.find((p) => p.t === 'marco'), L = mk.y1 + 4;
    const peaks = [0, 1, 2].map((l) => { const pts = []; let x = -0.6; while (x < tr.ancho + 0.6) { pts.push([x, 0.9 + q() * 1.6 - l * 0.55]); x += 0.9 + q() * 1.3; } pts.push([x, 1.5]); return pts; });
    const clouds = []; for (let i = 0; i < 9; i++) clouds.push({ x: q() * tr.ancho, y: -1 + i * 3.2 + q() * 1.5, s: 0.55 + q() * 0.55 });
    // repisas de la pared de pastel (capa a 0,55): cada 5,5 m de pared una repisa con dulces apoyados encima
    const shelves = []; for (let y = 4.5; y < L * 0.6 + 8; y += 5.2 + q() * 1.2) { const side = q() < 0.5 ? 0 : 1, w = 2.2 + q() * 1.6, x = side ? tr.ancho - w + 0.2 : -0.2;
      const items = []; let ix = x + 0.35; while (ix < x + w - 0.35) { items.push({ x: ix, k: Math.floor(q() * 5), c: Math.floor(q() * 6), h: 0.7 + q() * 0.7 }); ix += 0.55 + q() * 0.5; } shelves.push({ y, x, w, items }); }
    const sprinkles = []; for (let i = 0; i < 260; i++) sprinkles.push({ x: q() * tr.ancho, y: q() * (L * 0.6 + 10), a: q() * 3, c: Math.floor(q() * 6) });
    const gems = []; for (let i = 0; i < 40; i++) gems.push({ x: q() * tr.ancho, y: 3 + q() * (L * 0.6 + 6), r: 0.18 + q() * 0.16, c: Math.floor(q() * 6) });
    return FONDO[tr.id] = { peaks, clouds, shelves, sprinkles, gems, L }; }
  const LAYERS = [['#F6D7B8', '#EBC29A'], ['#FFF4F8', '#FFE1EC'], ['#F7B6CF', '#EE97B9'], ['#FFF4F8', '#FFE1EC'], ['#C9A3E6', '#B48AD9'], ['#FFF4F8', '#FFE1EC']];
  function drawCandy(ctx, k, x, y, h, cols, kind, ci) { const c = cols[ci % cols.length];
    if (kind === 0) { // piruleta en espiral sobre su palo
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.07; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke(); const r = h * 0.32; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - h, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = r * 0.22; ctx.beginPath(); for (let a = 0; a < 9; a += 0.25) ctx.lineTo(x + Math.cos(a) * r * a / 9.5, y - h + Math.sin(a) * r * a / 9.5); ctx.stroke(); }
    else if (kind === 1) { // bastón de caramelo
      ctx.lineCap = 'round'; ctx.lineWidth = 0.16; ctx.strokeStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * 0.8); ctx.arc(x + 0.22, y - h * 0.8, 0.22, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = '#FF5E7E'; ctx.setLineDash([0.12, 0.12]); ctx.stroke(); ctx.setLineDash([]); }
    else if (kind === 2) { // árbol de algodón de azúcar (una sola silueta) sobre tronco de barquillo
      ctx.fillStyle = '#E8B97E'; ctx.fillRect(x - 0.06, y - h * 0.5, 0.12, h * 0.5); const r = h * 0.3, g = ctx.createLinearGradient(0, y - h - r, 0, y - h * 0.4); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, c); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x - r * 0.5, y - h * 0.62, r * 0.6, Math.PI * 0.6, Math.PI * 1.6); ctx.arc(x, y - h * 0.82, r * 0.75, Math.PI * 1.1, Math.PI * 1.9); ctx.arc(x + r * 0.5, y - h * 0.62, r * 0.6, Math.PI * 1.4, Math.PI * 0.4); ctx.closePath(); ctx.fill(); }
    else if (kind === 3) { // gominola grande
      const r = h * 0.32, g = ctx.createLinearGradient(0, y - r * 2, 0, y); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, c); g.addColorStop(1, c); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.quadraticCurveTo(x - r, y - r * 2.1, x, y - r * 2.1); ctx.quadraticCurveTo(x + r, y - r * 2.1, x + r, y); ctx.closePath(); ctx.fill(); }
    else { // cucurucho de helado
      const r = h * 0.26; ctx.fillStyle = '#E8B97E'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - r * 0.8, y - h * 0.6); ctx.lineTo(x + r * 0.8, y - h * 0.6); ctx.closePath(); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - h * 0.68, r, Math.PI * 0.95, Math.PI * 0.05); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#FF5E7E'; ctx.beginPath(); ctx.arc(x, y - h * 0.68 - r, r * 0.22, 0, 7); ctx.fill(); }
  }
  function drawBackdrop(ctx, s, tr, W, Hh, k, top) { const T = DATA.TEMAS[tr.tema], F = fondoCaramelo(tr), t = H ? H.s.t : 0;
    const g = ctx.createLinearGradient(0, 0, 0, Hh); g.addColorStop(0, T.cielo[0]); g.addColorStop(0.55, T.cielo[1]); g.addColorStop(1, T.cielo[2]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, Hh);
    // sol suave
    const sy = Hh * 0.16 - top * k * 0.04, sun = ctx.createRadialGradient(W * 0.78, sy, 0, W * 0.78, sy, W * 0.32); sun.addColorStop(0, 'rgba(255,250,210,.95)'); sun.addColorStop(0.25, 'rgba(255,244,184,.55)'); sun.addColorStop(1, 'rgba(255,244,184,0)'); ctx.fillStyle = sun; ctx.fillRect(0, 0, W, Hh);
    // nubes de algodón de azúcar (una silueta cada una), muy lejos
    for (const c of F.clouds) { const y = (c.y - top * 0.08) * k + Hh * 0.05, x = ((c.x + t * 0.05 * c.s) % (tr.ancho + 2) - 1) * k; if (y < -60 || y > Hh + 60) continue; ctx.save(); ctx.globalAlpha = 0.85; tinyCloud(ctx, x, y, c.s * k * 0.9, false); ctx.restore(); }
    // montañas de nata a lo lejos (3 capas)
    F.peaks.forEach((pts, l) => { const f = 0.06 + l * 0.07, base = Hh * (0.42 + l * 0.13) - top * k * f; if (base > Hh + 200 || base < -Hh) return; const c = T.montes[l];
      const gg = ctx.createLinearGradient(0, base - 2.6 * k, 0, base + Hh); gg.addColorStop(0, c[0]); gg.addColorStop(1, c[1]); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, Hh + 400);
      pts.forEach((p, i) => { const x = p[0] * k, y = base - p[1] * k; if (!i) ctx.lineTo(x, y); else { const pr = pts[i - 1], mx = (pr[0] + p[0]) / 2 * k; ctx.quadraticCurveTo(mx, base - Math.max(pr[1], p[1]) * k - 0.35 * k, x, y); } });
      ctx.lineTo(W, Hh + 400); ctx.closePath(); ctx.fill();
      // nata en las cumbres
      ctx.fillStyle = 'rgba(255,255,255,.85)'; pts.forEach((p, i) => { if (!i || p[1] < 1.6) return; const x = p[0] * k, y = base - p[1] * k; ctx.beginPath(); ctx.moveTo(x - 0.45 * k, y + 0.35 * k); ctx.quadraticCurveTo(x, y - 0.25 * k, x + 0.45 * k, y + 0.35 * k); ctx.quadraticCurveTo(x + 0.2 * k, y + 0.55 * k, x, y + 0.42 * k); ctx.quadraticCurveTo(x - 0.2 * k, y + 0.6 * k, x - 0.45 * k, y + 0.35 * k); ctx.fill(); }); });
    // pared de la montaña de pastel (parallax 0,55): empieza bajo la salida y llena el fondo hacia abajo
    const f = 0.55, wy = (y) => (y - top * f) * k + Hh * 0.38, wallTop = wy(2.2);
    if (wallTop < Hh) { // capas de bizcocho y nata
      let y = 2.2, li = 0; while (y < F.L) { const h = li % 2 ? 0.55 : 1.9, y0 = wy(y), y1 = wy(y + h); if (y1 > -20 && y0 < Hh + 20) { const c = LAYERS[li % LAYERS.length], gg = ctx.createLinearGradient(0, y0, 0, y1); gg.addColorStop(0, c[0]); gg.addColorStop(1, c[1]); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, y0);
          if (li % 2) { for (let x = 0; x <= W + 20; x += 18) ctx.lineTo(x, y0 + Math.sin(x * 0.05 + li) * 3); ctx.lineTo(W, y1 + 10); for (let x = W; x >= 0; x -= 14) { const d = (Math.sin(x * 0.13 + li * 1.7) + 1) * 0.5; ctx.lineTo(x, y1 + d * d * 0.55 * k); } }
          else { ctx.lineTo(W, y0); ctx.lineTo(W, y1); ctx.lineTo(0, y1); }
          ctx.closePath(); ctx.fill(); } y += h; li++; if (y0 > Hh + 40) break; }
      // borde de arriba: nata que cae como glaseado
      ctx.fillStyle = '#FFF8FB'; ctx.beginPath(); ctx.moveTo(0, wallTop - 10); for (let x = 0; x <= W; x += 10) { const d = (Math.sin(x * 0.09) + Math.sin(x * 0.031 + 2)) * 0.5 + 0.5; ctx.lineTo(x, wallTop + d * d * 0.8 * k); } ctx.lineTo(W, wallTop - 10); ctx.closePath(); ctx.fill();
      // virutas de colores y gominolas incrustadas
      for (const p of F.sprinkles) { const y = wy(p.y + 2.5); if (y < wallTop + 8 || y > Hh + 8 || y < -8) continue; ctx.save(); ctx.translate(p.x * k, y); ctx.rotate(p.a); ctx.fillStyle = T.dulces[p.c]; rr(ctx, -0.11 * k, -0.035 * k, 0.22 * k, 0.07 * k, 0.035 * k); ctx.fill(); ctx.restore(); }
      for (const gm of F.gems) { const y = wy(gm.y + 2.5); if (y < wallTop + 12 || y > Hh + 20 || y < -20) continue; const r = gm.r * k, x = gm.x * k; // caramelo envuelto (nunca redondo: no se confunde con una canica)
        ctx.save(); ctx.globalAlpha = 0.55; ctx.translate(x, y); ctx.rotate(gm.c * 0.7); ctx.fillStyle = T.dulces[gm.c]; ctx.beginPath(); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(-r * 1.5, -r * 0.6); ctx.lineTo(-r * 1.5, r * 0.6); ctx.closePath(); ctx.moveTo(r * 0.6, 0); ctx.lineTo(r * 1.5, -r * 0.6); ctx.lineTo(r * 1.5, r * 0.6); ctx.closePath(); ctx.fill();
        rr(ctx, -r * 0.75, -r * 0.5, r * 1.5, r, r * 0.4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; rr(ctx, -r * 0.5, -r * 0.35, r * 0.6, r * 0.22, r * 0.1); ctx.fill(); ctx.restore(); }
      // repisas de galleta con dulces apoyados (nada flota)
      for (const sh of F.shelves) { const y = wy(sh.y + 2.5); if (y < wallTop + 30 || y > Hh + 120 || y < -10) continue; const x = sh.x * k, w = sh.w * k;
        for (const it of sh.items) drawCandyAt(ctx, k, it, y, T);
        const gg = ctx.createLinearGradient(0, y, 0, y + 0.32 * k); gg.addColorStop(0, '#F3C98E'); gg.addColorStop(1, '#C98E4E'); ctx.fillStyle = gg; rr(ctx, x, y, w, 0.32 * k, 0.1 * k); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.moveTo(x, y + 2); for (let xx = x; xx <= x + w; xx += 8) { const d = (Math.sin(xx * 0.2) + 1) * 0.5; ctx.lineTo(xx, y + 2 + d * 0.18 * k); } ctx.lineTo(x + w, y - 2); ctx.lineTo(x, y - 2); ctx.closePath(); ctx.fill(); }
    }
    // lago de chocolate al final
    const lake = (F.L - 3 - top) * k; if (lake < Hh) { const gg = ctx.createLinearGradient(0, lake, 0, lake + 2 * k); gg.addColorStop(0, '#8A4B2E'); gg.addColorStop(1, '#5A2E1C'); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, lake); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, lake + Math.sin(x * 0.04 + t * 1.5) * 4); ctx.lineTo(W, Hh); ctx.lineTo(0, Hh); ctx.closePath(); ctx.fill(); }
  }
  function drawCandyAt(ctx, k, it, y, T) { ctx.save(); ctx.translate(it.x * k, y); ctx.scale(k, k); drawCandy(ctx, k, 0, 0, it.h, T.dulces, it.k, it.c); ctx.restore(); }

  // cartel de la marca (Jose 8 dic): con los colores de la app, el logo (Tiny + nombre) y DETRÁS del recorrido, de pie
  // sobre una repisa de la pared (no encima del recorrido ni flotando). Cada app pone el suyo con TQ_APP.
  const BRAND = { TinyQuit: ['Quit', '#2E9BE6', ['#EAF7FF', '#BFE3FF']], TinySave: ['Save', '#E0A800', ['#FFF8DD', '#FFE9A3']], TinyQuiz: ['Quiz', '#F28C28', ['#FFF1E2', '#FFD9B3']] };
  function drawCartel(ctx, q, k, top, Hh) { const f = 0.8, name = typeof root.TQ_APP === 'string' ? root.TQ_APP : 'TinyQuit', B = BRAND[name] || BRAND.TinyQuit;
    const w = q.w * k, h = w * 0.46, cx = q.x * k, cy = (q.y - top * f - (1 - f) * (q.y - 3)) * k; if (cy < -h * 2 || cy > Hh + h * 2) return;
    const x = cx - w / 2, y = cy - h / 2;
    // patas de bastón de caramelo hasta la repisa
    for (const px of [x + w * 0.18, x + w * 0.82]) { ctx.lineCap = 'round'; ctx.lineWidth = 0.18 * k; ctx.strokeStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(px, y + h); ctx.lineTo(px, y + h + 0.9 * k); ctx.stroke(); ctx.strokeStyle = '#FF5E7E'; ctx.setLineDash([0.14 * k, 0.14 * k]); ctx.stroke(); ctx.setLineDash([]); }
    const gy = y + h + 0.9 * k, gg = ctx.createLinearGradient(0, gy, 0, gy + 0.3 * k); gg.addColorStop(0, '#F3C98E'); gg.addColorStop(1, '#C98E4E'); ctx.fillStyle = gg; rr(ctx, x - 0.2 * k, gy, w + 0.4 * k, 0.3 * k, 0.1 * k); ctx.fill();
    // marco blanco con bombillas y panel con el cielo de la app
    card(ctx, x, y, w, h, 0.28 * k, '#FFFFFF');
    const pg = ctx.createLinearGradient(0, y, 0, y + h); pg.addColorStop(0, B[2][0]); pg.addColorStop(1, B[2][1]); const ins = 0.16 * k; rr(ctx, x + ins, y + ins, w - ins * 2, h - ins * 2, 0.18 * k); ctx.fillStyle = pg; ctx.fill();
    ctx.save(); rr(ctx, x + ins, y + ins, w - ins * 2, h - ins * 2, 0.18 * k); ctx.clip();
    ctx.fillStyle = '#8EE6A6'; ctx.beginPath(); ctx.ellipse(x + w * 0.25, y + h - ins, w * 0.4, h * 0.2, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#6CD48C'; ctx.beginPath(); ctx.ellipse(x + w * 0.8, y + h - ins, w * 0.35, h * 0.16, 0, Math.PI, 0); ctx.fill(); ctx.restore();
    const t = H ? H.s.t : 0; for (let i = 0; i < 14; i++) { const u = i / 14, bx = x + 0.07 * k + u * (w - 0.14 * k) + (w - 0.14 * k) / 28; for (const by of [y + 0.07 * k, y + h - 0.07 * k]) { ctx.fillStyle = (i + Math.floor(t * 3)) % 2 ? '#FFE14D' : '#FFF6C2'; ctx.beginPath(); ctx.arc(bx, by, 0.05 * k, 0, 7); ctx.fill(); } }
    tinyCloud(ctx, x + w * 0.2, y + h * 0.5, h * 0.36, true);
    ctx.font = `700 ${h * 0.3}px ${FD}`; const tw1 = ctx.measureText('Tiny').width, tw2 = ctx.measureText(B[0]).width, tx = x + w * 0.36 + (w * 0.6 - tw1 - tw2) / 2;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.lineWidth = h * 0.06; ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText('Tiny', tx, y + h * 0.5); ctx.fillStyle = INK; ctx.fillText('Tiny', tx, y + h * 0.5); ctx.strokeText(B[0], tx + tw1, y + h * 0.5); ctx.fillStyle = B[1]; ctx.fillText(B[0], tx + tw1, y + h * 0.5); }

  /* ============================ DIBUJO: recorrido ============================ */
  function strokePath(ctx, w) { ctx.beginPath(); w.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
  function drawTrack(ctx, s, tr, W, Hh, k, top) { const T = DATA.TEMAS[tr.tema], y0 = top - 1.5, y1 = top + Hh / k + 1.5, vis = (a, b) => Math.max(a, b) >= y0 && Math.min(a, b) <= y1, race = s.race, RT = race ? race.T : 0;
    ctx.save(); ctx.translate(0, -top * k); ctx.scale(k, k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const meta = tr.piezas.find((q) => q.t === 'meta');
    if (meta && vis(meta.y - 2, meta.y + 1)) { // meta: bandera de cuadros entre dos bastones
      const n = 16, cw = tr.ancho / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? T.meta : '#FFFFFF'; ctx.fillRect(i * cw, meta.y - 0.15 + j * 0.15, cw, 0.15); } }
    // paredes: marco de barquillo; raíles = tubos de caramelo con rayas
    for (const q of tr.piezas) { const o = PIEZAS[q.t](q); if (!o.walls) continue; const isM = q.t === 'marco', isG = q.t === 'goma';
      for (const w of o.walls) { const ys = w.map((p) => p[1]); if (!vis(Math.min(...ys), Math.max(...ys))) continue;
        if (isM) { ctx.strokeStyle = T.marco[2]; ctx.lineWidth = 0.38; strokePath(ctx, w); ctx.strokeStyle = T.marco[1]; ctx.lineWidth = 0.3; strokePath(ctx, w); ctx.strokeStyle = T.marco[0]; ctx.lineWidth = 0.1; ctx.setLineDash([0.3, 0.22]); strokePath(ctx, w); ctx.setLineDash([]); continue; }
        if (isG) { const fl = race && race.bumpG && race.bumpG[q.a[1]] && RT - race.bumpG[q.a[1]] < 0.2; ctx.strokeStyle = '#C24A2E'; ctx.lineWidth = 0.22; strokePath(ctx, w); ctx.strokeStyle = fl ? '#FFF6A0' : '#FFD84D'; ctx.lineWidth = 0.14; strokePath(ctx, w); continue; }
        ctx.strokeStyle = T.rail[2]; ctx.lineWidth = 0.28; ctx.save(); ctx.translate(0, 0.05); strokePath(ctx, w); ctx.restore();
        ctx.strokeStyle = T.rail[1]; ctx.lineWidth = 0.24; strokePath(ctx, w);
        ctx.strokeStyle = T.raya; ctx.lineWidth = 0.13; ctx.lineCap = 'butt'; ctx.setLineDash([0.16, 0.2]); strokePath(ctx, w); ctx.setLineDash([]); ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.05; ctx.save(); ctx.translate(0, -0.06); strokePath(ctx, w); ctx.restore(); } }
    // gominolas (clavos) y macarons (rebotadores)
    for (const q of tr.piezas) { const o = PIEZAS[q.t](q); if (!o.circles) continue;
      o.circles.forEach((c, i) => { if (!vis(c[1] - 1, c[1] + 1)) return; const col = T.dulces[(i + Math.round(c[1] * 3)) % T.dulces.length];
        if (o.bump) { const bm = race && race.bumps.find((b) => b.x === c[0] && b.y === c[1]), fl = bm && RT - bm.hit < 0.18, r = c[2] * (fl ? 1.12 : 1);
          ctx.fillStyle = 'rgba(90,40,70,.25)'; ctx.beginPath(); ctx.arc(c[0], c[1] + 0.05, r, 0, 7); ctx.fill();
          for (const [dy, sc] of [[-r * 0.32, 1], [r * 0.32, 1]]) { const gg = ctx.createLinearGradient(0, c[1] + dy - r * 0.6, 0, c[1] + dy + r * 0.6); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(0.3, col); gg.addColorStop(1, col); ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(c[0], c[1] + dy, r * sc, r * 0.58, 0, 0, 7); ctx.fill(); }
          ctx.fillStyle = '#FFF6E8'; ctx.fillRect(c[0] - r * 0.92, c[1] - r * 0.12, r * 1.84, r * 0.24);
          if (fl) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.arc(c[0], c[1], r * 1.35, 0, 7); ctx.stroke(); } return; }
        const r = c[2], gg = ctx.createRadialGradient(c[0] - r * 0.35, c[1] - r * 0.45, r * 0.1, c[0], c[1], r * 1.1); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(0.35, col); gg.addColorStop(1, col);
        ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(80,40,70,.25)'; ctx.lineWidth = 0.03; ctx.stroke(); }); }
    // piezas que se mueven (dibujadas desde su cuerpo físico: lo que se ve = lo que choca)
    if (race) for (const mv of race.movers) { const p = mv.p, b = mv.b, pos = b.getPosition(), a = b.getAngle(); if (!vis(pos.y - 2.5, pos.y + 2.5)) continue;
      ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(a);
      if (p.t === 'molino') { for (let i = 0; i < p.n; i++) { const aa = i * TAU / p.n; ctx.save(); ctx.rotate(aa); ctx.fillStyle = '#C94E86'; rr(ctx, 0, -0.09, p.r + 0.02, 0.18, 0.09); ctx.fill(); ctx.fillStyle = '#FFFFFF'; rr(ctx, 0, -0.07, p.r, 0.14, 0.07); ctx.fill(); ctx.fillStyle = '#FF7FB3'; for (let x = 0.15; x < p.r; x += 0.24) { ctx.beginPath(); ctx.moveTo(x, -0.07); ctx.lineTo(x + 0.1, -0.07); ctx.lineTo(x + 0.02, 0.07); ctx.lineTo(x - 0.08, 0.07); ctx.closePath(); ctx.fill(); } ctx.restore(); }
        const r = 0.34, gg = ctx.createRadialGradient(-0.1, -0.1, 0, 0, 0, r); gg.addColorStop(0, '#FFE3F0'); gg.addColorStop(1, '#FF7FB3'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.07; ctx.beginPath(); for (let t2 = 0; t2 < 12; t2 += 0.3) ctx.lineTo(Math.cos(t2) * r * t2 / 12.5, Math.sin(t2) * r * t2 / 12.5); ctx.stroke(); }
      else if (p.t === 'subebaja') { ctx.fillStyle = '#5A2E1C'; rr(ctx, -p.l / 2, -0.11, p.l, 0.22, 0.06); ctx.fill(); ctx.fillStyle = '#8A4B2E'; rr(ctx, -p.l / 2 + 0.03, -0.1, p.l - 0.06, 0.16, 0.05); ctx.fill(); ctx.strokeStyle = '#5A2E1C'; ctx.lineWidth = 0.025; for (let x = -p.l / 2 + p.l / 5; x < p.l / 2 - 0.01; x += p.l / 5) { ctx.beginPath(); ctx.moveTo(x, -0.1); ctx.lineTo(x, 0.06); ctx.stroke(); } }
      else if (p.t === 'trampilla') { const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]); ctx.fillStyle = '#C98E4E'; rr(ctx, 0, -0.1, L, 0.2, 0.07); ctx.fill(); ctx.fillStyle = '#F3C98E'; rr(ctx, 0.03, -0.09, L - 0.06, 0.13, 0.05); ctx.fill(); ctx.fillStyle = '#C98E4E'; for (let x = 0.25; x < L - 0.1; x += 0.35) { ctx.beginPath(); ctx.arc(x, -0.02, 0.03, 0, 7); ctx.fill(); } }
      else if (p.t === 'pendulo') { ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#C94E86'; ctx.lineWidth = 0.025; ctx.fillRect(-0.05, 0, 0.1, p.l); ctx.strokeRect(-0.05, 0, 0.1, p.l); const r = 0.42;
        ctx.fillStyle = '#C94E86'; ctx.beginPath(); ctx.arc(0, p.l, r + 0.05, 0, 7); ctx.fill(); for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FF7FB3'; ctx.beginPath(); ctx.moveTo(0, p.l); ctx.arc(0, p.l, r, i * TAU / 8, (i + 1) * TAU / 8); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = '#FFE14D'; ctx.beginPath(); ctx.arc(0, p.l, 0.1, 0, 7); ctx.fill(); }
      ctx.restore();
      // soportes (nada flota): eje del sube-y-baja sobre su pie y tornillo del péndulo/molino
      if (p.t === 'subebaja') { ctx.fillStyle = '#E8B97E'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 0.22, p.y + 0.42); ctx.lineTo(p.x + 0.22, p.y + 0.42); ctx.closePath(); ctx.fill(); }
      if (p.t === 'pendulo' || p.t === 'subebaja' || p.t === 'trampilla') { const hx = p.t === 'trampilla' ? p.a[0] : p.x, hy = p.t === 'trampilla' ? p.a[1] : p.y; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(hx, hy, 0.12, 0, 7); ctx.fill(); ctx.fillStyle = '#C94E86'; ctx.beginPath(); ctx.arc(hx, hy, 0.06, 0, 7); ctx.fill(); } }
    // compuerta de salida
    if (race && race.gate) { const pen = tr.piezas.find((q) => q.t === 'salida'); ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 0.16; ctx.setLineDash([0.4, 0.25]); strokePath(ctx, [[pen.x0, pen.y + 0.08], [pen.x1, pen.y + 0.08]]); ctx.setLineDash([]); }
    ctx.restore();
  }
  function drawScene(ctx, s, tr, W, Hh) { const k = W / tr.ancho, top = s.cam;
    drawBackdrop(ctx, s, tr, W, Hh, k, top);
    for (const q of tr.piezas) if (q.t === 'cartel') drawCartel(ctx, q, k, top, Hh);
    if (s.phase === 'menu') return { k }; // menú: el paisaje del juego, sin el recorrido detrás de las tarjetas
    drawTrack(ctx, s, tr, W, Hh, k, top);
    if (s.race) { const R = PHYS.R * k; for (const m of s.race.mar) { const p = m.b.getPosition(), y = (p.y - top) * k; if (y < -R * 2 || y > Hh + R * 2) continue; drawMarble(ctx, DATA.CANICAS[m.i], p.x * k, y, R, m.b.getAngle()); } }
  }
  // miniatura de un recorrido para el carrusel del menú (se pinta una vez)
  const MINI = {};
  function mini(i, w, h) { const key = i + ':' + w + 'x' + h; if (MINI[key]) return MINI[key]; const tr = DATA.PISTAS[i], dpr = H ? H.dpr : 2, c = root.document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
    if (tr.piezas) { const k = w / tr.ancho, fake = { t: 0, race: null, cam: 0.2 }; g.save(); g.scale(1, 1); drawBackdrop(g, fake, tr, w, h * 2.2, k * 0.62, 4); g.restore();
      g.save(); g.translate(w * 0.19, 0); drawTrack(g, fake, tr, w * 0.62, h, k * 0.62, 3.2); g.restore(); }
    else { const M = DATA.TEMAS[tr.tema].mini, gg = g.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, M[0]); gg.addColorStop(1, M[0]); g.fillStyle = gg; g.fillRect(0, 0, w, h);
      g.fillStyle = M[1]; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.25, h * 0.35, w * 0.5, h * 0.62); g.quadraticCurveTo(w * 0.75, h * 0.3, w, h * 0.55); g.lineTo(w, h); g.fill(); g.fillStyle = M[2]; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.4, h * 0.7, w, h * 0.82); g.lineTo(w, h); g.fill(); }
    return MINI[key] = c; }

  /* ============================ CARRUSEL (el estándar de las apps, GUIA §0.11 y §0.24) ============================ */
  // infinito, con inercia que frena sola, cartas planas, laterales al 0,72, imán; tocar una de un lado = centrarla y ELEGIRLA;
  // girarlo y que se pare = elegir la del centro. Lo bloqueado no se elige (se avisa de cómo se consigue).
  function Car(n, sel, onSettle) { return { n, pos: sel, target: sel, v: 0, drag: false, settled: sel, onSettle, x0: 0, p0: 0, moved: 0, hist: [] }; }
  const md = (i, n) => ((i % n) + n) % n;
  function carUpdate(c, dt) { if (c.drag) return; const d = c.target - c.pos; c.v += (d * 120 - c.v * 20) * dt; c.pos += c.v * dt;
    if (Math.abs(d) < 0.002 && Math.abs(c.v) < 0.02) { c.pos = c.target; c.v = 0; const k = md(Math.round(c.target), c.n); if (k !== c.settled) { c.settled = k; c.onSettle && c.onSettle(k); } } }
  function carDown(c, x) { c.drag = true; c.x0 = x; c.p0 = c.pos; c.moved = 0; c.hist = [[x, performanceNow()]]; c.v = 0; }
  function carMove(c, x, itemW) { if (!c.drag) return; c.moved = Math.max(c.moved, Math.abs(x - c.x0)); c.pos = c.p0 - (x - c.x0) / itemW; const prevK = Math.round(c.pos); if (prevK !== c.lastK) { c.lastK = prevK; vib('tick'); } c.hist.push([x, performanceNow()]); if (c.hist.length > 6) c.hist.shift(); }
  function carUp(c, x, itemW, cx) { if (!c.drag) return false; c.drag = false;
    if (c.moved < 8) { const d = Math.round((x - cx) / (itemW * 0.86)); c.target = Math.round(c.pos) + d; return d === 0 ? 'center' : 'side'; }
    const h = c.hist, a = h[0], b = h[h.length - 1], vel = b[1] > a[1] ? -(b[0] - a[0]) / itemW / ((b[1] - a[1]) / 1000) : 0; // cartas por segundo
    c.target = Math.round(c.pos + clamp(vel * 0.32, -6, 6)); c.v = vel * 0.6; return 'fling'; }
  function performanceNow() { return root.performance && root.performance.now ? root.performance.now() : Date.now(); }
  function carDraw(ctx, c, cx, cy, itemW, draw) { const base = Math.round(c.pos), list = [];
    for (let j = -3; j <= 3; j++) { const idx = base + j, d = idx - c.pos; if (Math.abs(d) > 2.6) continue; list.push([idx, d]); }
    list.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    for (const [idx, d] of list) { const ad = Math.min(1, Math.abs(d)), sc = 1 - 0.28 * ad, x = cx + d * itemW - d * 0.07 * itemW; ctx.save(); ctx.globalAlpha = clamp(1 - 0.28 * Math.abs(d), 0.35, 1); ctx.translate(x, cy); ctx.scale(sc, sc); draw(md(idx, c.n), Math.abs(d) < 0.5); ctx.restore(); } }

  /* ============================ SONIDO (sigue el sonido de la app: sin botón propio) ============================ */
  let AC = null, lastClick = 0;
  const sfxOn = () => root.TQ_SFX !== false;
  function ac() { try { if (!AC) AC = new (root.AudioContext || root.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } }
  function tone(f, d, vol, type) { if (!AC || !sfxOn()) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* nada */ } }
  // choque de cristal: «tic» agudo según el golpe (como mucho ~25 por segundo); si choca TU canica fuerte, vibra flojito
  function click(imp, a, b) { const now = Date.now(); if (H && H.s && (a === H.s.me || b === H.s.me) && imp > 1.2 && now - (H.lastHv || 0) > 140) { H.lastHv = now; vib('hitsoft'); }
    if (now - lastClick < 40) return; lastClick = now; tone(2300 + Math.random() * 1400, 0.05, Math.min(0.07, 0.015 + imp * 0.02), 'triangle'); }

  /* ============================ JUEGO ============================ */
  let H = null;
  const KEY = 'tq.canicas', NP = DATA.PISTAS.length, NC = DATA.CANICAS.length;
  function load() { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { root.localStorage.setItem(KEY, JSON.stringify({ me: s.me, track: s.track, unl: s.unl })); } catch (e) { /* nada */ } }
  // en la app: abiertos los que has ganado (empieza el 1.º); en la web de prueba (sin TQ_APP), todos los que existen
  const isOpen = (s, i) => !DATA.PISTAS[i].pronto && (!root.TQ_APP || i < s.unl);
  function createState() { const d = load();
    const s = { phase: 'menu', t: 0, me: clamp(d.me | 0, 0, NC - 1), track: d.track === -1 ? -1 : clamp(d.track | 0, 0, NP - 1), unl: clamp(d.unl | 0 || 1, 1, NP), race: null, cam: -0.6, cd: 0, endT: 0, conf: [], pressed: null, ui: {}, toast: null, play: 0 };
    if (s.track >= 0 && !isOpen(s, s.track)) s.track = 0;
    // carrusel de recorridos: carta 0 = «Aleatorio», 1…10 = recorridos
    s.cT = Car(NP + 1, s.track + 1, (k) => { if (k === 0 || isOpen(s, k - 1)) { s.track = k - 1; save(s); vib('tick'); } else vib('tick'); });
    s.cM = Car(NC, s.me, (k) => { s.me = k; save(s); vib('tick'); tone(1200 + k * 90, 0.08, 0.05); });
    return s; }
  function pickTrack(s) { if (s.track >= 0) return s.track; const open = []; for (let i = 0; i < NP; i++) if (isOpen(s, i)) open.push(i); return open[Math.floor(Math.random() * open.length)] || 0; }
  function startRace(s) { tqSend({ ev: 'play' }); s.cur = pickTrack(s); const tr = DATA.PISTAS[s.cur];
    s.race = build(tr, (Date.now() ^ (Math.random() * 1e9)) >>> 0, NC, click); s.race.bumpG = {}; step(s.race, 0.5); // se asientan detrás de la compuerta
    s.phase = 'cuenta'; s.cd = 0; s.cam = -0.6; s.endT = 0; s.conf = []; s.winT = 0; s.result = null; s.slot = {}; save(s); } // 8 dic: winT se reiniciaba mal → se quedaba en «¡Ya!» al repetir
  function finish(s) { const r = s.race, rank = ranking(r); const pos = rank.findIndex((m) => m.i === s.me) + 1; let unlocked = '';
    // Jose 8 dic: si gana TU canica en el último recorrido abierto, se abre el siguiente
    if (pos === 1 && s.cur === s.unl - 1 && s.unl < NP) { s.unl++; unlocked = DATA.PISTAS[s.unl - 1].id; save(s); }
    s.result = { pos, podium: rank.slice(0, 3).map((m) => m.i), ms: Math.round((r.mar[r.order[0]] ? r.mar[r.order[0]].t : r.t) * 1000), unlocked };
    s.phase = 'over'; s.t0 = s.t; tqSend({ game: 'canicas', wait: 1, pos, win: pos === 1 ? 1 : 0, marble: DATA.CANICAS[s.me].id, track: DATA.PISTAS[s.cur].id, ms: s.result.ms, field: r.mar.length, unlocked });
    s.conf = []; const nC = pos === 1 ? 90 : 26; for (let k = 0; k < nC; k++) s.conf.push({ x: Math.random(), y: -Math.random() * 0.4, v: 0.18 + Math.random() * 0.3, a: Math.random() * 6, w: (Math.random() - 0.5) * 0.3, c: ['#FF6B6B', '#FFE14D', '#4CD97B', '#4DB8FF', '#FF8FC0', '#B89BFF'][k % 6] });
    if (pos === 1) { vib('celebrate'); [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => tone(f, 0.25, 0.08), k * 110)); } else if (pos <= 3) { vib('success'); tone(784, 0.2, 0.06); } else vib('click'); }
  function update(s, dt) { s.t += dt; carUpdate(s.cT, dt); carUpdate(s.cM, dt); if (s.toast && s.t - s.toast.t > 2.6) s.toast = null;
    if (s.phase === 'cuenta') { const before = Math.floor(s.cd / 0.8); s.cd += dt; const now = Math.floor(s.cd / 0.8); step(s.race, dt);
      if (now !== before && now < 3) { vib('tick'); tone(660, 0.12, 0.08); }
      if (s.cd >= 2.4) { open(s.race); s.phase = 'carrera'; vib('thud'); tone(990, 0.25, 0.09); } }
    else if (s.phase === 'carrera' || s.phase === 'fin') { step(s.race, dt); const r = s.race;
      for (const q of DATA.PISTAS[s.cur].piezas) if (q.t === 'goma') { /* destello de la goma al rebotar */ for (const m of r.mar) { const p = m.b.getPosition(); if (Math.abs(p.x - q.a[0]) < 0.45 && p.y > q.a[1] && p.y < q.b[1]) r.bumpG[q.a[1]] = r.T; } }
      if (s.phase === 'carrera' && r.order.length >= 1 && !s.winT) { s.winT = r.t; vib('success'); tone(880, 0.18, 0.08); tone(1320, 0.3, 0.06); }
      if (s.phase === 'carrera' && (r.order.length === r.mar.length || (s.winT && r.t - s.winT > 6) || r.t > 120)) { s.phase = 'fin'; s.endT = 0; }
      if (s.phase === 'fin') { s.endT += dt; if (s.endT > 1.4) finish(s); } }
    if (s.phase === 'over') for (const c of s.conf) { c.y += c.v * dt; c.a += dt * 3; c.x += c.w * dt; if (c.y > 1.1) { c.y = -0.05; c.x = Math.random(); } }
    if (s.race) s.rank = ranking(s.race);
  }
  function leaderY(s) { const r = s.race; let best = null; for (const m of r.mar) if (!m.done && (!best || m.prog > best.prog)) best = m; if (!best) best = r.mar[r.order[r.order.length - 1]]; return best.b.getPosition().y; }

  // Marcador (Jose 8 dic): arriba a la izquierda las 3 primeras (1º 2º 3º) y una 4.ª casilla con TU canica y su puesto.
  // Sin la columna de la derecha. Al lado, el tiempo de carrera.
  function drawHud(ctx, s, W, Hh) { const r = s.race; if (!r) return; const rank = s.rank || ranking(r), pos = rank.findIndex((m) => m.i === s.me) + 1;
    const cw = 44, gap = 6, pad = 10, x0 = 12, y0 = 12, h = 64, w = pad * 2 + cw * 4 + gap * 3 + 8;
    card(ctx, x0, y0, w, h, 20, 'rgba(255,255,255,.97)');
    const slots = [rank[0], rank[1], rank[2], r.mar[s.me]], labs = [ord(1), ord(2), ord(3), ord(pos)];
    slots.forEach((m, k) => { const x = x0 + pad + k * (cw + gap) + (k === 3 ? 8 : 0) + cw / 2;
      if (k === 3) { rr(ctx, x - cw / 2 - 2, y0 + 6, cw + 4, h - 12, 14); ctx.fillStyle = '#FFF1E6'; ctx.fill(); ctx.strokeStyle = 'rgba(34,50,79,.12)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - cw / 2 - 7, y0 + 12); ctx.lineTo(x - cw / 2 - 7, y0 + h - 12); ctx.stroke(); }
      txt(ctx, labs[k], x, y0 + 19, 13, k === 3 ? '#E8622C' : ['#C99400', '#8A94A6', '#B9743A'][k], 700);
      if (m) drawMarble(ctx, DATA.CANICAS[m.i], x, y0 + 43, 13, 0); });
    const tx = x0 + w + 8, sec = Math.max(0, r.t); card(ctx, tx, y0, 78, h, 20, 'rgba(255,255,255,.97)'); txt(ctx, TQT('Tiempo'), tx + 39, y0 + 19, 11, MUTED, 600); txt(ctx, sec.toFixed(1).replace('.', root.TQ_DEC || ',') + ' s', tx + 39, y0 + 43, 17, INK, 700);
    if (s.phase === 'cuenta') { const k2 = Math.floor(s.cd / 0.8), f = (s.cd % 0.8) / 0.8, lab = ['3', '2', '1'][k2] || TQT('¡Ya!'), sc = 1.25 - f * 0.25;
      ctx.save(); ctx.translate(W / 2, Hh * 0.42); ctx.scale(sc, sc); ctx.globalAlpha = 1 - f * 0.3; txt(ctx, lab, 0, 5, 96, 'rgba(120,40,80,.25)', 700); txt(ctx, lab, 0, 0, 96, '#FFFFFF', 700); ctx.restore(); }
    if (s.phase === 'carrera' && r.t < 0.7) { ctx.save(); ctx.globalAlpha = 1 - r.t / 0.7; txt(ctx, TQT('¡Ya!'), W / 2, Hh * 0.42 + 5, 84, 'rgba(120,40,80,.25)', 700); txt(ctx, TQT('¡Ya!'), W / 2, Hh * 0.42, 84, '#FFFFFF', 700); ctx.restore(); }
    if (s.winT && (s.phase === 'carrera' || s.phase === 'fin')) { const w2 = DATA.CANICAS[r.order[0]]; const lab = r.order[0] === s.me ? TQT('¡Ha ganado tu canica!') : TQT('Gana') + ' ' + TQT(w2.name); const bw = Math.min(W - 32, 300);
      card(ctx, W / 2 - bw / 2, Hh - 84, bw, 56, 28, 'rgba(255,255,255,.97)'); drawMarble(ctx, w2, W / 2 - bw / 2 + 32, Hh - 56, 16, s.t * 2); fitTxt(ctx, lab, W / 2 + 20, Hh - 55, 19, INK, 700, bw - 84); }
  }

  // MENÚ (Jose 8 dic): arriba el carrusel de recorridos (miniatura con su fondo, candado en medio si está cerrado, «Aleatorio»)
  // y debajo el carrusel de canicas para elegir la tuya. Tarjetas opacas sobre el fondo del propio juego.
  function drawMenu(ctx, s, W, Hh) { const ui = s.ui = {}, cw = Math.min(W - 24, 420), cx = (W - cw) / 2, sc = clamp((Hh - 40) / 600, 0.78, 1.1);
    const tH = Math.round(66 * sc), rH = Math.round(196 * sc), mH = Math.round(160 * sc), bH = 56, gap = 14, total = tH + rH + mH + bH + 7 + gap * 3; let y = Math.max(12, (Hh - total) / 2);
    card(ctx, cx, y, cw, tH, 22); fitTxt(ctx, TQT('Carrera de canicas'), W / 2, y + tH * 0.38, 24 * Math.min(1, sc), INK, 700, cw - 40); fitTxt(ctx, TQT('Elige tu canica: si gana, ¡ganas tú!'), W / 2, y + tH * 0.72, 13.5, MUTED, 600, cw - 40); y += tH + gap;
    // recorridos
    card(ctx, cx, y, cw, rH, 22); txt(ctx, TQT('Recorrido'), cx + 18, y + 20, 14, '#C94E86', 700, 'left');
    const thW = Math.round(150 * sc), thH = Math.round(98 * sc), ty = y + 34 + thH / 2; ui.cT = { x: cx, y: y + 30, w: cw, h: rH - 30, cx: W / 2, itemW: thW + 18 };
    ctx.save(); rr(ctx, cx, y, cw, rH, 22); ctx.clip();
    carDraw(ctx, s.cT, W / 2, ty, thW + 18, (k, cen) => { const i = k - 1, op = i < 0 || isOpen(s, i), x = -thW / 2, yy = -thH / 2;
      ctx.save(); ctx.shadowColor = 'rgba(20,40,70,.22)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3; rr(ctx, x, yy, thW, thH, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, x, yy, thW, thH, 16); ctx.clip();
      if (i < 0) { const gg = ctx.createLinearGradient(0, yy, 0, yy + thH); gg.addColorStop(0, '#FFE3F0'); gg.addColorStop(1, '#E7DBFF'); ctx.fillStyle = gg; ctx.fillRect(x, yy, thW, thH); // dado
        ctx.save(); ctx.rotate(-0.18); rr(ctx, -24, -24, 48, 48, 12); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#C94E86'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#C94E86'; for (const [dx, dy] of [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]]) { ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, 7); ctx.fill(); } ctx.restore(); }
      else { ctx.drawImage(mini(i, thW, thH), x, yy, thW, thH); if (!op) { ctx.fillStyle = 'rgba(60,50,90,.42)'; ctx.fillRect(x, yy, thW, thH); ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill(); lockIcon(ctx, 0, 2, 22, '#6B6F80'); } }
      ctx.restore();
      if (cen && op) { rr(ctx, x - 3, yy - 3, thW + 6, thH + 6, 19); ctx.strokeStyle = '#FF7FB3'; ctx.lineWidth = 4; ctx.stroke(); } });
    ctx.restore();
    const ci = md(Math.round(s.cT.pos), NP + 1), ti = ci - 1, nm = ti < 0 ? TQT('Aleatorio') : TQT(DATA.PISTAS[ti].name), sub = ti < 0 ? TQT('Uno de los que tienes abiertos') : isOpen(s, ti) ? (ti + 1) + ' / ' + NP : DATA.PISTAS[ti].pronto ? TQT('Próximamente') : TQT('Gana con tu canica en el anterior para abrirlo');
    fitTxt(ctx, nm, W / 2, y + rH - 40, 17, INK, 700, cw - 40); fitTxt(ctx, sub, W / 2, y + rH - 18, 12.5, MUTED, 600, cw - 40); y += rH + gap;
    // canicas
    card(ctx, cx, y, cw, mH, 22); txt(ctx, TQT('Tu canica'), cx + 18, y + 20, 14, '#C94E86', 700, 'left');
    const mr = Math.round(32 * sc), my = y + 38 + mr; ui.cM = { x: cx, y: y + 30, w: cw, h: mH - 30, cx: W / 2, itemW: mr * 2 + 34 };
    ctx.save(); rr(ctx, cx, y, cw, mH, 22); ctx.clip();
    carDraw(ctx, s.cM, W / 2, my, mr * 2 + 34, (k, cen) => { if (cen) { ctx.beginPath(); ctx.arc(0, 0, mr + 7, 0, 7); ctx.fillStyle = '#FFE8F2'; ctx.fill(); ctx.strokeStyle = '#FF7FB3'; ctx.lineWidth = 3; ctx.stroke(); }
      drawMarble(ctx, DATA.CANICAS[k], 0, 0, mr, cen ? Math.sin(s.t * 1.5) * 0.35 : 0); });
    ctx.restore();
    fitTxt(ctx, TQT(DATA.CANICAS[md(Math.round(s.cM.pos), NC)].name), W / 2, y + mH - 22, 17, INK, 700, cw - 40); y += mH + gap;
    // botón
    const locked = ti >= 0 && !isOpen(s, ti); ui.go = { x: cx + 26, y, w: cw - 52, h: bH }; ui.locked = locked;
    if (locked) button(ctx, ui.go, TQT('Bloqueado'), s.pressed === 'go', '#C9CEDB', '#AEB5C6', '#8D95A8'); else button(ctx, ui.go, TQT('¡A correr!'), s.pressed === 'go', '#FF9E5E', '#FF6B3D', '#D94A1F');
    if (s.toast) { const a = Math.min(1, (s.t - s.toast.t) / 0.2, (2.6 - (s.t - s.toast.t)) / 0.3), tw = Math.min(W - 32, 340); ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); card(ctx, W / 2 - tw / 2, Hh - 74, tw, 50, 25, INK); fitTxt(ctx, s.toast.s, W / 2, Hh - 49, 14, '#FFFFFF', 600, tw - 32); ctx.restore(); }
  }
  // FINAL (Jose 8 dic: podio más bonito): podio con volumen, medallas, rayos detrás de la 1.ª, «Has quedado 5º»
  function drawOver(ctx, s, W, Hh) { const res = s.result, ui = s.ui = {}, t = s.t - s.t0, a = Math.min(1, t / 0.35), cw = Math.min(W - 24, 390), ch = Math.min(Hh - 24, 470), cx = (W - cw) / 2, cy = Math.max(12, (Hh - ch) / 2);
    ctx.fillStyle = `rgba(40,20,60,${0.3 * a})`; ctx.fillRect(0, 0, W, Hh);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 30);
    card(ctx, cx, cy, cw, ch, 28); const won = res.pos === 1;
    fitTxt(ctx, won ? TQT('¡Ha ganado tu canica!') : TQT('Podio'), W / 2, cy + 38, 25, won ? '#E09A00' : INK, 700, cw - 40); // tu puesto va una sola vez, abajo
    const base = cy + ch * 0.6, pw = (cw - 48) / 3, hs = [ch * 0.2, ch * 0.27, ch * 0.15], order = [1, 0, 2], top = [['#E3E8F2', '#B9C3D6'], ['#FFE680', '#F2B705'], ['#F7C9A0', '#D9894B']];
    // rayos girando detrás de la 1.ª
    const wx = cx + 24 + pw * 1.5, wy = base - hs[1] - 30; ctx.save(); ctx.translate(wx, wy); ctx.rotate(t * 0.4); ctx.fillStyle = 'rgba(255,214,80,.22)'; for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-9, -cw * 0.42); ctx.lineTo(9, -cw * 0.42); ctx.closePath(); ctx.fill(); } ctx.restore();
    order.forEach((pi, k) => { const mi = res.podium[pi]; if (mi == null) return; const x = cx + 24 + k * pw, h = hs[k] * Math.min(1, t / 0.6 + 0.2), m = DATA.CANICAS[mi], c = top[k];
      const gg = ctx.createLinearGradient(0, base - h, 0, base); gg.addColorStop(0, c[0]); gg.addColorStop(1, c[1]); rr(ctx, x + 4, base - h, pw - 8, h, 12); ctx.fillStyle = gg; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.55)'; rr(ctx, x + 4, base - h, pw - 8, 10, 6); ctx.fill();
      // medalla con el número
      const my2 = base - h + 30; ctx.beginPath(); ctx.arc(x + pw / 2, my2, 15, 0, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = c[1]; ctx.lineWidth = 3; ctx.stroke(); txt(ctx, String(pi + 1), x + pw / 2, my2 + 1, 16, INK, 700);
      const bob = Math.sin(s.t * 3 + k) * 3, rad = pi === 0 ? 26 : 21; drawMarble(ctx, m, x + pw / 2, base - h - rad - 4 + bob, rad, s.t * (pi === 0 ? 1.5 : 0.6));
      if (mi === s.me) { txt(ctx, TQT('Tú'), x + pw / 2, base - h - rad * 2 - 16 + bob, 12, '#E8622C', 700); }
      fitTxt(ctx, TQT(m.name), x + pw / 2, Math.min(base - 14, my2 + 30), 12, INK, 700, pw - 14); });
    ctx.fillStyle = '#F1E7DA'; rr(ctx, cx + 18, base - 2, cw - 36, 8, 4); ctx.fill();
    // tu canica
    const me = DATA.CANICAS[s.me], ry = base + 22; rr(ctx, cx + 20, ry, cw - 40, 54, 27); ctx.fillStyle = '#FFF1E6'; ctx.fill(); drawMarble(ctx, me, cx + 50, ry + 27, 17, 0);
    fitTxt(ctx, TQT('Tu canica') + ': ' + TQT(me.name), cx + 76, ry + 18, 13, MUTED, 600, cw - 170, 'left'); fitTxt(ctx, TQT('Has quedado') + ' ' + ord(res.pos), cx + 76, ry + 37, 17, INK, 700, cw - 170, 'left');
    let by = cy + ch - 76;
    if (res.unlocked) { const tr2 = DATA.PISTAS.find((p) => p.id === res.unlocked), ly = ry + 64; rr(ctx, cx + 20, ly, cw - 40, 36, 18); ctx.fillStyle = '#E9FBF1'; ctx.fill(); fitTxt(ctx, (tr2.pronto ? TQT('Siguiente recorrido: muy pronto') : TQT('¡Nuevo recorrido!') + ' ' + TQT(tr2.name)), W / 2, ly + 18, 13.5, '#1E8E5A', 700, cw - 70); }
    ui.next = { x: cx + 28, y: by, w: cw - 56, h: 56 }; button(ctx, ui.next, root.TQBridge ? TQT('Siguiente') : TQT('Otra vez'), s.pressed === 'next', '#FF9E5E', '#FF6B3D', '#D94A1F');
    ctx.restore();
    for (const c of s.conf) { ctx.fillStyle = c.c; ctx.save(); ctx.translate(c.x * W, c.y * Hh); ctx.rotate(c.a); ctx.fillRect(-4, -2, 8, 4); ctx.restore(); }
  }
  function frame(ts) { if (!H) return; H.raf = root.requestAnimationFrame(frame); // 8 dic: el siguiente fotograma se pide ANTES de dibujar: un fallo ya no congela el juego
    const dt = Math.min(0.05, H.last ? Math.max(0, ts - H.last) / 1000 : 0); H.last = ts; const s = H.s, ctx = H.ctx, W = H.W, Hh = H.Hh;
    try { update(s, dt);
      ctx.setTransform(H.dpr, 0, 0, H.dpr, 0, 0);
      const tr = DATA.PISTAS[s.phase === 'menu' ? 0 : s.cur], k = W / tr.ancho, viewH = Hh / k, mk = tr.piezas.find((q) => q.t === 'marco');
      // cámara: sigue a la primera (un poco por encima del centro, para ver lo que viene); en el menú, quieta arriba
      const target = s.race && s.phase !== 'menu' ? leaderY(s) - viewH * 0.4 : -0.6;
      s.cam += (clamp(target, mk.y0, mk.y1 - viewH + 0.4) - s.cam) * Math.min(1, dt * 2.6);
      drawScene(ctx, s, tr, W, Hh);
      if (s.phase === 'menu') drawMenu(ctx, s, W, Hh); else drawHud(ctx, s, W, Hh);
      if (s.phase === 'over') drawOver(ctx, s, W, Hh);
    } catch (e) { if (!H.err) { H.err = 1; try { console.error('canicas', e); } catch (e2) { /* nada */ } } } }
  function toL(e) { const r = H.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function onDown(e) { if (!H) return; ac(); const s = H.s, p = toL(e), ui = s.ui || {}; H.down = p;
    if (s.phase === 'menu') { if (hit(ui.go, p, 4)) { s.pressed = 'go'; vib('press'); } else if (hit(ui.cT, p)) { H.drag = 'cT'; carDown(s.cT, p.x); } else if (hit(ui.cM, p)) { H.drag = 'cM'; carDown(s.cM, p.x); } }
    else if (s.phase === 'over' && s.t - s.t0 > 0.6 && hit(ui.next, p, 4)) { s.pressed = 'next'; vib('press'); } }
  function onMove(e) { if (!H || !H.drag) return; const s = H.s, p = toL(e), ui = s.ui || {}; carMove(s[H.drag], p.x, ui[H.drag].itemW); }
  function onUp(e) { if (!H) return; const s = H.s, p = toL(e), ui = s.ui || {}, pr = s.pressed; s.pressed = null;
    if (H.drag) { const which = H.drag, c = s[which]; H.drag = null; const res = carUp(c, p.x, ui[which].itemW, ui[which].cx);
      if (res === 'center' || res === 'side') { vib('click'); if (which === 'cT') { const k = md(Math.round(c.target), NP + 1); if (k > 0 && !isOpen(s, k - 1)) { vib('error'); s.toast = { s: DATA.PISTAS[k - 1].pronto ? TQT('Próximamente') : TQT('Gana con tu canica en el anterior para abrirlo'), t: s.t }; } } }
      return; }
    if (pr === 'go' && hit(ui.go, p, 12)) { if (ui.locked) { vib('error'); s.toast = { s: TQT('Elige un recorrido abierto'), t: s.t }; } else { vib('thud'); startRace(s); } }
    else if (pr === 'next' && hit(ui.next, p, 12)) { vib('click'); if (root.TQBridge) tqSend({ ev: 'next' }); else { s.phase = 'menu'; s.race = null; } } }
  function resize() { if (!H) return; const el = H.container, W = el.clientWidth || 360, Hh = el.clientHeight || 640, dpr = Math.min(3, root.devicePixelRatio || 1);
    H.W = W; H.Hh = Hh; H.dpr = dpr; H.canvas.width = Math.round(W * dpr); H.canvas.height = Math.round(Hh * dpr); H.canvas.style.width = W + 'px'; H.canvas.style.height = Hh + 'px'; for (const k in MINI) delete MINI[k]; }
  function mount(el) { if (H) unmount(); const canvas = document.createElement('canvas'); canvas.style.display = 'block'; canvas.style.touchAction = 'none'; canvas.setAttribute('aria-label', TQT('Carrera de canicas'));
    el.appendChild(canvas); H = { container: el, canvas, ctx: canvas.getContext('2d'), s: createState(), raf: 0, last: 0 };
    resize(); canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
    if (root.ResizeObserver) { H.ro = new root.ResizeObserver(resize); H.ro.observe(el); } else root.addEventListener('resize', resize);
    H.raf = root.requestAnimationFrame(frame); }
  function unmount() { if (!H) return; root.cancelAnimationFrame(H.raf); H.canvas.removeEventListener('pointerdown', onDown); H.canvas.removeEventListener('pointermove', onMove); H.canvas.removeEventListener('pointerup', onUp); H.canvas.removeEventListener('pointercancel', onUp);
    if (H.ro) H.ro.disconnect(); else root.removeEventListener('resize', resize); if (H.canvas.parentNode) H.canvas.parentNode.removeChild(H.canvas); H = null; }
  root.TQCanicas = { mount, unmount, again: () => { if (H) { H.s.phase = 'menu'; H.s.race = null; } }, Core, _debug: { get s() { return H && H.s; }, start: () => H && startRace(H.s) } };
  if (typeof module !== 'undefined' && module.exports) module.exports = { Core };
})(typeof window !== 'undefined' ? window : globalThis);
