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
  const INK = '#22324F'; // Jose 8 dic: nada de gris claro en ningún texto (tinta o el color del mundo)
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Jose 8 dic: «5º», sin punto ni «ª» pequeña rara
  // Ordinal según el idioma (en alemán «1.», en inglés «1st»…)
  const ord = (n) => { const L = root.TQ_LANG || 'es'; if (L === 'en') { const d = n % 10, h = n % 100; return n + (h > 10 && h < 14 ? 'th' : d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th'); } if (L === 'fr') return n + (n === 1 ? 're' : 'e'); if (L === 'nl') return n + 'e'; if (L === 'it') return n + 'ª'; if (/^(de|pl|tr)$/.test(L)) return n + '.'; if (L === 'ru') return n + '-й'; if (L === 'ja') return n + '位'; if (L === 'zh') return '第' + n; if (L === 'id') return 'ke-' + n; if (/^(hi|ar|bn|vi|ko|pa|mr)$/.test(L)) return '#' + n; return n + 'º'; };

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
      // (14 dic) con `need` (escotillas del barco): se abre cuando esperan `need` canicas encima (o pasan `wait` s desde la primera), 1,4 s abierta y vuelve a cerrar
      const st = { b, p, t0: -1, first: -1, n: 0, up: (T, dt, race) => { let u; if (!p.need) u = trapOpen(p, T + dt);
        else { if (st.t0 < 0 && race && race.go) { const [zx0, zx1, zy] = p.zona; let n = 0; for (const m of race.mar) { if (m.held || m.done) continue; const q = m.b.getPosition(); if (q.x > zx0 && q.x < zx1 && q.y > zy - 0.9 && q.y < zy + 0.05) n++; } st.n = n; if (n && st.first < 0) st.first = T; if (n >= p.need || (st.first >= 0 && T - st.first > p.wait)) st.t0 = T; }
          const k = st.t0 < 0 ? -1 : T + dt - st.t0; u = k < 0 ? 0 : k < 0.25 ? k / 0.25 : k < 1.4 ? 1 : k < 1.9 ? 1 - (k - 1.4) / 0.5 : 0; if (k >= 1.9) { st.t0 = -1; st.first = -1; } }
        const tg = a0 + sg * 1.35 * u; b.setAngularVelocity((tg - b.getAngle()) / dt); } }; return st; } }),
    // péndulo: piruleta colgada que va y viene (cinemático: nunca se para ni se lo llevan las canicas)
    pendulo: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'kinematic', position: V(p.x, p.y) }), ang = (T) => (p.c || 0) + p.amp * Math.sin(TAU * (T + (p.fase || 0)) / p.P);
      b.createFixture(PL.Box(0.05, p.l / 2, V(0, p.l / 2), 0), { friction: 0.2, restitution: 0.4 }); b.createFixture(PL.Circle(V(0, p.l), 0.42), { friction: 0.2, restitution: 0.55 });
      b.setAngle(ang(0)); return { b, p, up: (T, dt) => b.setAngularVelocity((ang(T + dt) - b.getAngle()) / dt) }; } }),
    // esclusa: dos compuertas (bisagra en cada pared) que retienen a todas y se abren de golpe cuando han llegado «need»
    // (o «wait» s después de la primera); luego se quedan abiertas para las rezagadas
    esclusa: (p) => ({ mover: (W, V) => { const cx = (p.x0 + p.x1) / 2, mk = (ax, sg) => { const L = Math.hypot(cx - ax, p.v), a0 = Math.atan2(p.v, cx - ax);
        const b = W.createBody({ type: 'kinematic', position: V(ax, p.y), angle: a0 }); b.createFixture(PL.Box(L / 2, 0.08, V(L / 2, 0), 0), { friction: 0.3, restitution: 0.15 }); return { b, a0, sg, L }; };
      const doors = [mk(p.x0, 1), mk(p.x1, -1)]; let openT = -1, first = -1;
      const mvE = { b: doors[0].b, b2: doors[1].b, doors, p, n: 0, up: (T, dt, race) => { if (openT < 0 && race && race.go) { let n = 0; for (const m of race.mar) if (m.prog >= p.trig) n++;
          if (n > 0 && first < 0) first = T; mvE.n = n; if (n >= p.need || (first >= 0 && T - first > p.wait)) openT = T; }
        const u = openT < 0 ? 0 : Math.min(1, (T + dt - openT) / 0.3); for (const d of doors) d.b.setAngularVelocity((d.a0 + d.sg * 1.4 * u - d.b.getAngle()) / dt); }, isOpen: () => openT >= 0 }; return mvE; } }),
    // zona con efecto (no choca): «pegajoso» = chicle que frena; «hielo» = resbala (casi sin roce ni frenado)
    zona: () => ({}),
    // cinta transportadora: pared que arrastra a la canica (velocidad v, + hacia b); puede llevarlas cuesta arriba
    cinta: (p) => ({ walls: [[p.a, p.b]], cinta: p.v }),
    // nube saltarina (TinyQuit): rebota MÁS de lo que entra y se aplasta al golpe
    nube: (p) => ({ circles: [[p.x, p.y, p.r, 0.88]], bump: true, nube: true }),
    // géiser (volcán): cada P segundos sopla hacia ARRIBA durante «on» y lanza lo que tenga encima (con un poco de lado)
    geiser: () => ({}),
    // hucha (TinySave): Savy se TRAGA la canica que cae por su ranura y la escupe al rato por abajo, a un lado al azar
    hucha: () => ({}),
    meta: () => ({}),
    cartel: () => ({}),
    /* —— 14 dic: piezas nuevas (recorridos 6-10 y repaso de 1-5). Cada una sale como mucho en 2 recorridos (canicas_bot.js lo mide). —— */
    // pistón (juguetes): puño de muelle que sale de la pared de golpe, aguanta y vuelve despacio (dibujo: piston)
    // (14 dic) el cuerpo es el puño + la barra entera (se mete por detrás de la pared): nada puede quedarse detrás del puño y aplastarse
    piston: (p) => ({ mover: (W, V) => { const hh = (p.h || 0.5) / 2, hb = (p.L + 0.6) / 2, b = W.createBody({ type: 'kinematic', position: V(p.x + p.dir * (0.05 - hb), p.y) });
      b.createFixture(PL.Box(hb, hh), { friction: 0.2, restitution: 0.55 });
      const ext = (T) => { const u = ((T + (p.fase || 0)) % p.P + p.P) % p.P; if (u < 0.16) return p.L * u / 0.16; if (u < 0.46) return p.L; if (u < 1.25) return p.L * (1 - (u - 0.46) / 0.79); return 0; };
      return { b, p, ext, up: (T, dt) => { const tx = p.x + p.dir * (0.05 + ext(T + dt) - hb); /* en reposo, el puño queda metido en la pared: nada se apoya encima */ b.setLinearVelocity(V((tx - b.getPosition().x) / dt, 0)); } }; } }),
    // desliza: pieza que va y viene de lado a lado. estilo 'plataforma' (juguetes: tabla de bloques que cruza un hueco) o 'coche' (feria: coche de choque)
    desliza: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'kinematic', position: V((p.x0 + p.x1) / 2, p.y) }), coche = p.estilo === 'coche';
      if (coche) b.createFixture(PL.Box(p.l / 2, 0.22, V(0, -0.22), 0), { friction: 0.2, restitution: 0.85 }); else b.createFixture(PL.Box(p.l / 2, 0.09), { friction: 0.7, restitution: 0.1 });
      const X = (T) => (p.x0 + p.x1) / 2 + (p.x1 - p.x0) / 2 * Math.sin(TAU * (T + (p.fase || 0)) / p.P), Y = (x) => p.y + (x - (p.x0 + p.x1) / 2) * (p.pend || 0);
      b.setPosition(V(X(0), Y(X(0)))); b.setAngle(Math.atan(p.pend || 0)); return { b, p, up: (T, dt) => { const q = b.getPosition(), x = X(T + dt); b.setLinearVelocity(V((x - q.x) / dt, (Y(x) - q.y) / dt)); } }; } }),
    // yoyó (juguetes): sube y baja colgado de su cuerda (dibujo: yoyo)
    yoyo: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'kinematic', position: V(p.x, p.y) }); b.createFixture(PL.Circle(p.r), { friction: 0.1, restitution: 0.45 });
      const Y = (T) => p.y + p.A * Math.sin(TAU * (T + (p.fase || 0)) / p.P); b.setPosition(V(p.x, Y(0)));
      return { b, p, Y, up: (T, dt) => b.setLinearVelocity(V(0, (Y(T + dt) - b.getPosition().y) / dt)) }; } }),
    // puente colgante (selva): tablas sueltas unidas con cuerda, con comba; se balancea con las canicas (dibujo: puente)
    puente: (p) => ({ mover: (W, V, ground) => { const n = p.n || 9, pts = [];
      for (let i = 0; i <= n; i++) { const u = i / n; pts.push([p.a[0] + (p.b[0] - p.a[0]) * u, p.a[1] + (p.b[1] - p.a[1]) * u + (p.comba || 0.7) * 4 * u * (1 - u)]); }
      const segs = []; let prev = ground;
      for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0), b = W.createBody({ type: 'dynamic', position: V((x0 + x1) / 2, (y0 + y1) / 2), angle: Math.atan2(y1 - y0, x1 - x0), angularDamping: 2, linearDamping: 0.6 });
        b.createFixture(PL.Box(L / 2, 0.07), { density: 1.4, friction: 0.5, restitution: 0.1 }); b.mediaL = L / 2; W.createJoint(PL.RevoluteJoint({}, prev, b, V(x0, y0))); segs.push(b); prev = b; }
      W.createJoint(PL.RevoluteJoint({}, prev, ground, V(pts[n][0], pts[n][1]))); return { b: segs[0], segs, p, up: () => {} }; } }),
    // bisagra con muelle: tabla que se dobla con el golpe y vuelve sola. estilo 'hoja' (selva: hoja-trampolín que lanza) o 'puerta' (feria: puertas batientes del tren de la bruja)
    bisagra: (p) => ({ mover: (W, V, ground) => { const b = W.createBody({ type: 'dynamic', position: V(p.x, p.y), angle: p.ang, angularDamping: 1.2 });
      b.createFixture(PL.Box(p.l / 2, 0.07, V(p.l / 2, 0), 0), { density: p.dens || 1.5, friction: 0.4, restitution: 0.35 });
      const j = W.createJoint(PL.RevoluteJoint({ enableLimit: true, lowerAngle: -(p.lim || 0.7), upperAngle: p.lim || 0.7, enableMotor: true, maxMotorTorque: p.T || 25, motorSpeed: 0 }, ground, b, V(p.x, p.y)));
      return { b, p, up: () => j.setMotorSpeed(-(b.getAngle() - p.ang) * (p.k || 16)) }; } }),
    // olas (mar): tablones que suben y bajan uno detrás de otro: la ola empuja a las canicas hacia delante (dibujo: olas)
    olas: (p) => ({ mover: (W, V) => { const n = p.n || 7, w = (p.x1 - p.x0) / n, bs = [], yb = (i) => p.ya + (p.yb - p.ya) * i / (n - 1);
      for (let i = 0; i < n; i++) { const b = W.createBody({ type: 'kinematic', position: V(p.x0 + w * (i + 0.5), yb(i)), angle: Math.atan2(p.yb - p.ya, (p.x1 - p.x0) * (n - 1) / n) }); b.createFixture(PL.Box(w / 2 * 0.96, 0.1), { friction: 0.5, restitution: 0.25 }); bs.push(b); }
      const Y = (i, T) => yb(i) - p.A * (0.5 + 0.5 * Math.sin(TAU * ((T + (p.fase || 0)) / p.P - i / n * (p.k || 1))));
      return { b: bs[0], bs, p, w, up: (T, dt) => bs.forEach((b, i) => b.setLinearVelocity(V(0, (Y(i, T + dt) - b.getPosition().y) / dt))) }; } }),
    // cubierta (mar): la cubierta del barco se balancea sola con el mar: según caes, sales por un lado o por el otro (dibujo: cubierta)
    cubierta: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'kinematic', position: V(p.x, p.y) }); b.createFixture(PL.Box(p.l / 2, 0.11), { friction: 0.5, restitution: 0.2 });
      const A = (T) => p.amp * Math.sin(TAU * (T + (p.fase || 0)) / p.P); b.setAngle(A(0));
      return { b, p, up: (T, dt) => b.setAngularVelocity((A(T + dt) - b.getAngle()) / dt) }; } }),
    // láser (espacio): barrera desviadora que se enciende y se apaga: encendida te manda al otro lado, apagada pasas recto (dibujo: laser)
    laser: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'static' }); b.createFixture(PL.Edge(V(p.a[0], p.a[1]), V(p.b[0], p.b[1])), { friction: 0.05, restitution: 0.45 });
      const on = (T) => ((T + (p.fase || 0)) % p.P + p.P) % p.P < p.P * (p.on || 0.5), st = { b, p, on, est: true, up: (T) => { const o = on(T); if (o !== st.est) { st.est = o; b.setActive(o); } } }; return st; } }),
    // asteroides en órbita (espacio): rocas que giran alrededor de un planetita sin brazos (dibujo: orbita)
    orbita: (p) => ({ mover: (W, V) => { const bs = [], P2 = (i, T) => { const a = p.w * T + i * TAU / p.n; return [p.x + Math.cos(a) * p.R, p.y + Math.sin(a) * p.R]; };
      for (let i = 0; i < p.n; i++) { const b = W.createBody({ type: 'kinematic', position: V(...P2(i, 0)) }); b.createFixture(PL.Circle(p.r), { friction: 0.2, restitution: 0.6 }); bs.push(b); }
      return { b: bs[0], bs, p, up: (T, dt) => bs.forEach((b, i) => { const [x, y] = P2(i, T + dt), q = b.getPosition(); b.setLinearVelocity(V((x - q.x) / dt, (y - q.y) / dt)); }) }; } }),
    // pedrusco (volcán): una roca enorme baja rodando por la rampa cada P s y arrastra lo que pilla; al final se hunde en la lava (dibujo: pedrusco)
    pedrusco: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'dynamic', position: V(p.a[0], p.a[1] - p.r - 0.05), bullet: true, angularDamping: 0.05 }); b.createFixture(PL.Circle(p.r), { density: 6, friction: 0.6, restitution: 0.1 });
      const st = { b, p, vivo: true, ciclo: -1, up: (T, dt, race) => { const c = Math.floor((T + (p.fase || 0)) / p.P), sx = p.a[0], sy = p.a[1] - p.r - 0.05, libre = !race || race.mar.every((m) => m.held || Math.hypot(m.b.getPosition().x - sx, m.b.getPosition().y - sy) > p.r + 0.45); if (c !== st.ciclo && libre) { st.ciclo = c; /* (14 dic) solo aparece si su sitio está libre: nunca encima de una canica */ b.setActive(true); st.vivo = true; b.setPosition(V(p.a[0], p.a[1] - p.r - 0.05)); b.setLinearVelocity(V(p.dir * 0.8, 0)); b.setAngularVelocity(0); }
        if (st.vivo) { const q = b.getPosition(); if ((p.dir > 0 ? q.x > p.b[0] : q.x < p.b[0]) || q.y > p.b[1] + 0.6) { /* (Jose 14 dic) no desaparece de golpe: su dibujo sigue rodando hasta salir de la pantalla */ const v = b.getLinearVelocity(); st.sale = { x: q.x, y: q.y, vx: Math.abs(v.x) < 1.6 ? p.dir * 1.6 : v.x, vy: Math.min(v.y, 1), a: b.getAngle(), w: b.getAngularVelocity() || p.dir * 3, T }; st.vivo = false; b.setActive(false); } } } }; return st; } }),
    // barra de hielo (castillo): aguanta las canicas y se resquebraja con cada una que llega; con la 3.ª se ROMPE y ya no vuelve (dibujo: rompe)
    rompe: (p) => ({ mover: (W, V) => { const b = W.createBody({ type: 'static' }); b.createFixture(PL.Edge(V(p.x0, p.y), V(p.x1, p.y)), { friction: 0.35, restitution: 0.12 });
      const st = { b, p, n: 0, roto: -1, ids: new Set(), first: -1, up: (T, dt, race) => { if (st.roto >= 0 || !race || !race.go) return;
        for (const m of race.mar) { if (m.held || m.done) continue; const q = m.b.getPosition(); if (q.y > p.y - 0.8 && q.y < p.y && q.x > p.x0 && q.x < p.x1 && !st.ids.has(m.i)) { st.ids.add(m.i); if (st.first < 0) st.first = T; } }
        st.n = st.ids.size; if (st.n >= (p.need || 3) || (st.first >= 0 && T - st.first > (p.wait || 3.5))) { st.roto = T; b.setActive(false); } } }; return st; } }),
    // globos (feria): rebotan fuerte y EXPLOTAN al tercer golpe (dibujo: globo)
    globo: (p) => ({ circles: [[p.x, p.y, p.r, 0.9]], bump: true, globo: p.vidas || 3 }),
    // portal (espacio): entras por un aro y sales por uno de sus aros de salida AL AZAR, con la misma velocidad (no espera: es al momento)
    portal: () => ({}),
  };
  const inZ = (z, x, y) => x >= z.x0 && x <= z.x1 && y >= z.y0 && y <= z.y1;
  const vientoDir = (q, T) => (Math.floor((T + (q.fase || 0)) / q.P) % 2 ? -1 : 1);
  const geiserU = (q, T) => ((T + (q.fase || 0)) % q.P + q.P) % q.P, geiserOn = (q, T) => geiserU(q, T) < q.on;
  function build(track, seed, n, onHit) {
    const R = rng(seed), V = (x, y) => PL.Vec2(x, y);
    const world = new PL.World({ gravity: V(0, PHYS.G) });
    const ground = world.createBody(); let gate = null, meta = 1e9; const movers = [], bumps = [];
    const pen = track.piezas.find((q) => q.t === 'salida');
    for (const q of track.piezas) { const o = PIEZAS[q.t](q);
      for (const w of o.walls || []) { const f = ground.createFixture(PL.Chain(w.map((p) => V(p[0], p[1])), false), { friction: o.cinta ? 0.9 : PHYS.wallFr, restitution: o.rest || PHYS.wallRest }); if (o.cinta) { const d = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]); f.setUserData({ cinta: o.cinta, cambia: q.cambia, fase: q.fase || 0, ux: (q.b[0] - q.a[0]) / d, uy: (q.b[1] - q.a[1]) / d }); } }
      for (const c of o.circles || []) { const f = ground.createFixture(PL.Circle(V(c[0], c[1]), c[2]), { friction: 0.1, restitution: c[3] }); if (o.bump) { const bm = { x: c[0], y: c[1], hit: -9, nube: !!o.nube, vidas: o.globo || 0, golpes: 0, f }; f.setUserData(bm); bumps.push(bm); } }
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
    const race0 = { T: 0 }, race = race0; Object.assign(race, { world, gate, meta, mar, movers, bumps, t: 0, T: 0, go: false, acc: 0, order: [], track, R, zonas: track.piezas.filter((q) => q.t === 'zona'), viento: track.piezas.filter((q) => q.ef === 'viento'), geiser: track.piezas.filter((q) => q.t === 'geiser'), fz: track.piezas.filter((q) => q.t === 'zona' && ['corriente', 'agua', 'ingravidez', 'remolino'].includes(q.ef)), portal: track.piezas.filter((q) => q.t === 'portal'), globos: [], hucha: track.piezas.filter((q) => q.t === 'hucha') });
    // cinta: arrastra la canica en la dirección de la cinta (velocidad tangencial del contacto)
    world.on('pre-solve', (c) => { const fa = c.getFixtureA(), fb = c.getFixtureB(), ua = fa.getUserData(), ub = fb.getUserData(), cu = (ua && ua.cinta && ua) || (ub && ub.cinta && ub); if (!cu) return;
      const n = c.getWorldManifold(null).normal, tx = -n.y, ty = n.x, dot = tx * cu.ux + ty * cu.uy; c.setTangentSpeed((cu === ua ? -1 : 1) * Math.sign(dot || 1) * cu.cinta * cintaSig(cu, race0.T)); });
    world.on('post-solve', (c, imp) => { const v = imp && imp.normalImpulses ? imp.normalImpulses[0] : 0; if (v <= 0.35) return;
      const fa = c.getFixtureA(), fb = c.getFixtureB(), ua = fa.getUserData(), ub = fb.getUserData(), bm = (ua && ua.hit != null && ua) || (ub && ub.hit != null && ub);
      if (bm) { bm.hit = race.T; if (bm.vidas) bm.golpes++; // nube: además de rebotar, empuja un poco de lado (nunca bota en el mismo sitio para siempre)
        if (bm.nube) { const mb = (ua && ua.hit != null) ? fb.getBody() : fa.getBody(); if (mb.isDynamic()) mb.applyLinearImpulse(PL.Vec2((race.R() - 0.5) * 0.7, 0), mb.getWorldCenter(), true); } }
      if (onHit) onHit(v, fa.getBody().getUserData(), fb.getBody().getUserData()); });
    return race;
  }
  function open(race) { if (race.gate) { race.world.destroyBody(race.gate); race.gate = null; } race.go = true; race.t = 0;
    for (const m of race.mar) m.b.applyLinearImpulse(PL.Vec2((race.R() - 0.5) * 0.25, 0), m.b.getWorldCenter(), true); } // un empujoncito distinto a cada una
  // fuerzas de las zonas (viento, géiser): en CADA paso de física (Box2D borra las fuerzas después de cada paso)
  // cinta de lava que CAMBIA de sentido cada P s (volcán): quien llega en mal momento vuelve atrás
  function cintaSig(cu, T) { return cu.cambia ? (Math.floor((T + cu.fase) / cu.cambia) % 2 ? -1 : 1) : 1; }
  function fuerzas(race) { if (!race.viento.length && !race.geiser.length && !race.fz.length) return; for (const m of race.mar) { if (m.done || m.held) continue; const p = m.b.getPosition();
      for (const q of race.viento) if (inZ(q, p.x, p.y)) m.b.applyForceToCenter(PL.Vec2(q.fx * vientoDir(q, race.T), 0), true);
      /* 14 dic: zonas nuevas. corriente (cascada: empuja con fx, fy) · agua (río: frena y arrastra) · ingravidez (espacio: casi sin peso, flota a la deriva) · remolino (mar: gira alrededor de su centro) */
      for (const q of race.fz) if (inZ(q, p.x, p.y)) { const ms = m.b.getMass();
        if (q.ef === 'corriente' || q.ef === 'agua') m.b.applyForceToCenter(PL.Vec2((q.fx || 0) * ms, (q.fy || 0) * ms), true);
        else if (q.ef === 'ingravidez') m.b.applyForceToCenter(PL.Vec2(Math.sin(race.T * 1.3 + m.i * 1.7) * 1.6 * ms, -PHYS.G * (1 - (q.g || 0.22)) * ms), true);
        else if (q.ef === 'remolino') { if (m.remQ !== q) { m.remQ = q; m.remT = race.T; m.remMax = (q.min || 0.4) + race.R() * ((q.max || 4) - (q.min || 0.4)); } if (race.T - m.remT > m.remMax) continue; /* (14 dic) da vueltas un rato (cada canica un tiempo AL AZAR) y luego se va por el desagüe: nunca para siempre */ const dx = p.x - q.cx, dy = p.y - q.cy, d = Math.hypot(dx, dy) || 1; m.b.applyForceToCenter(PL.Vec2((-dy / d * q.giro - dx / d * (q.hacia || 2)) * ms, (dx / d * q.giro - dy / d * (q.hacia || 2)) * ms), true); } }
      for (const q of race.geiser) if (geiserOn(q, race.T) && p.x > q.x - q.w / 2 && p.x < q.x + q.w / 2 && p.y > q.y - q.h && p.y < q.y + 0.1) m.b.applyForceToCenter(PL.Vec2(((m.i + Math.floor((race.T + (q.fase || 0)) / q.P)) % 2 ? 1 : -1) * q.F * (0.2 + (m.i % 3) * 0.05), -q.F), true);
    } }
  function step(race, dt) {
    race.acc = Math.min(race.acc + dt, 0.1);
    while (race.acc >= PHYS.DT) { for (const mv of race.movers) mv.up(race.T, PHYS.DT, race); fuerzas(race); race.world.step(PHYS.DT, 8, 3); for (const bm of race.bumps) if (bm.vidas && bm.golpes >= bm.vidas && !bm.pop) { bm.pop = race.T; bm.f.getBody().destroyFixture(bm.f); } race.acc -= PHYS.DT; race.T += PHYS.DT; if (race.go) race.t += PHYS.DT; }
    // boca de lava (junta): espera a que haya varias dentro (o pasa el tiempo) y las escupe en orden AL AZAR → se juntan y se barajan
    for (const q of race.hucha) if (q.junta) { const ins = race.mar.filter((m) => m.held && m.held.q === q && m.held.t === 1e9); if (ins.length && (ins.length >= q.junta || race.T - Math.min(...ins.map((m) => m.held.cap)) > q.espera)) { const ord = ins.map((m) => [race.R(), m]).sort((a, b) => a[0] - b[0]); ord.forEach(([, m], j) => { m.held.t = race.T + 0.3 + j * 0.45 + race.R() * 0.3; }); } }
    // el recorrido siempre BAJA: lo recorrido = lo más abajo que ha llegado cada canica (vale también en las bifurcaciones)
    const mk0 = race.mk || (race.mk = race.track.piezas.find((q) => q.t === 'marco'));
    for (const m of race.mar) { let p = m.b.getPosition(); if (!m.held && mk0 && (p.x < mk0.x0 - 0.05 || p.x > mk0.x1 + 0.05)) { race.rescates = (race.rescates || 0) + 1; (race.dondeSale || (race.dondeSale = [])).push(p.y.toFixed(1)); const v = m.b.getLinearVelocity(); m.b.setPosition(PL.Vec2(clamp(p.x, mk0.x0 + 0.4, mk0.x1 - 0.4), p.y)); m.b.setLinearVelocity(PL.Vec2(-v.x * 0.3, v.y)); p = m.b.getPosition(); } m.prog = Math.max(m.prog, p.y);
      if (m.held) { if (race.T >= m.held.t) { const h = m.held; m.held = null; m.b.setPosition(PL.Vec2(h.lluvia ? h.lluvia[0] + race.R() * (h.lluvia[1] - h.lluvia[0]) : h.out[0], h.out[1])); m.b.setLinearVelocity(h.lanza ? PL.Vec2((race.R() - 0.5) * 2 * h.lanza[0], -h.lanza[1] * (0.85 + race.R() * 0.3)) : PL.Vec2((race.R() < 0.5 ? -1 : 1) * (1.6 + race.R() * 1.6), 0.5)); if (h.lanza) race.erup = { t: race.T, x: h.out[0], y: h.out[1] }; m.b.setAngularVelocity(0); m.b.setActive(true); m.lastT = race.t; } continue; }
      if (race.zonas.length) { let z = null; for (const q of race.zonas) if (q.ef !== 'viento' && inZ(q, p.x, p.y)) z = q; const ef = z ? z.ef : ''; if (ef !== m.ef) { m.ef = ef; m.b.setLinearDamping(ef === 'pegajoso' ? 2.6 : ef === 'agua' ? 1.3 : ef === 'ingravidez' ? 0.5 : ef === 'hielo' ? 0 : PHYS.linDamp); m.b.setAngularDamping(ef === 'pegajoso' ? 3 : ef === 'hielo' ? 0 : PHYS.angDamp); m.b.getFixtureList().setFriction(ef === 'hielo' ? 0.004 : PHYS.fr); } }
      for (const q of race.portal) if (race.go && Math.hypot(p.x - q.a[0], p.y - q.a[1]) < q.r && race.T - (m.tp || -9) > 0.6) { const o = q.outs[Math.floor(race.R() * q.outs.length)], v = m.b.getLinearVelocity(); m.tp = race.T; m.b.setPosition(PL.Vec2(o[0], o[1])); m.b.setLinearVelocity(PL.Vec2(v.x * 0.6 + (race.R() - 0.5) * 1.2, Math.max(0.5, v.y * 0.6))); (race.tpFx || (race.tpFx = [])).push({ t: race.T, x: o[0], y: o[1], q }); }
      /* (14 dic) la boca de Savy/de la nube traga desde un poco más arriba: si dos canicas se atascan en arco en el cuello, se las traga igual */
      for (const q of race.hucha) if (Math.abs(p.x - q.x) < q.w / 2 + (q.lanza ? 0 : 0.15) && p.y - q.y < 0.3 && q.y - p.y < (q.lanza ? 0.3 : 0.9) && race.go && !(q.lanza && m.lanzada)) { if (q.lanza) m.lanzada = 1; m.held = { q, cap: race.T, t: q.junta ? 1e9 : race.T + 0.6 + race.R() * ( q.lluvia ? 4.6 : 4.2), out: q.out, lluvia: q.lluvia, lanza: q.lanza }; q.got = race.T; m.b.setActive(false); }
      if (!m.done && race.go && p.y > race.meta) { m.done = true; m.t = race.t; race.order.push(m.i); m.place = race.order.length; }
      // «atascada» = ni baja ni se mueve: si se aleja 0,3 m de donde estaba (aunque sea rebotando hacia arriba), no lo está
      if (race.go && !m.done) { if (m.ax == null || m.prog > m.lastP + 0.15 || Math.hypot(p.x - m.ax, p.y - m.ay) > 0.3) { m.lastP = m.prog; m.lastT = race.t; m.ax = p.x; m.ay = p.y; m.nudge = 0; } m.stuck = race.t - m.lastT;
        // anti-tapón (como la mesa que vibra en las carreras de verdad): si lleva 2,5 s sin bajar, un empujoncito de lado cada 0,5 s
        if (m.stuck > 2.5 && race.t - (m.nudge || 0) > 0.5) { m.nudge = race.t; m.b.applyLinearImpulse(PL.Vec2((race.R() - 0.5) * 0.9, -0.25), m.b.getWorldCenter(), true); } } }
  }
  // posiciones en vivo: las que han llegado por orden de llegada; el resto por lo que llevan recorrido
  function ranking(race) { const live = race.mar.filter((m) => !m.done).sort((a, b) => b.prog - a.prog); return race.order.map((i) => race.mar[i]).concat(live); }
  // carrera entera sin dibujar (robot de pruebas): duración, atascos, adelantamientos y quién gana
  function simulate(track, seed, n, maxT) { const r = build(track, seed, n); step(r, 0.6); open(r); let stuck = 0, leadCh = 0, lead = -1, nxt = 0, early = -1, escaped = 0; const leads = [];
    const mk = track.piezas.find((q) => q.t === 'marco');
    while (r.order.length < n && r.t < (maxT || 60)) { step(r, 1 / 30);
      for (const m of r.mar) { if (m.stuck > 6) stuck = Math.max(stuck, m.stuck); const p = m.b.getPosition(); if (p.x < mk.x0 - 0.05 || p.x > mk.x1 + 0.05 || p.y > mk.y1 + 0.5) escaped++; }
      if (r.t >= nxt) { nxt += 0.25; const L = ranking(r)[0].i; if (lead >= 0 && L !== lead) leadCh++; lead = L; leads.push(L); } }
    // (8 dic) «la que va 1.ª al 30 % de la carrera» (antes a los 8 s fijos: no valía para recorridos cortos)
    if (r.order.length) early = leads[Math.min(leads.length - 1, Math.floor(r.mar[r.order[0]].t * 0.3 / 0.25))];
    const w = r.order[0]; if (r.rescates) escaped += r.rescates;
    return { winner: w, first: r.mar[w] ? r.mar[w].t : -1, last: r.t, done: r.order.length, stuck, leadCh, early, escaped, slot: w != null ? r.mar[w].slot : -1, slots: r.mar.map((m) => m.slot), order: r.order.slice() }; }
  const Core = { PHYS, PIEZAS, build, open, step, ranking, simulate, pegs, trapOpen, vientoDir, geiserOn, cartelLayout: (q, M) => cartelLayout(q, M) };

  /* ============================ DIBUJO: canicas ============================ */
  const SPR = {};
  // canica de cristal a ALTA resolución (px reales de pantalla × 2): nítida; el dibujo gira con la canica, el brillo no
  function sprite(m, px) { const D = Math.max(16, Math.ceil(px / 8) * 8), k = m.id + D; if (SPR[k]) return SPR[k];
    const c = (root.document || {}).createElement('canvas'); c.width = c.height = D; const g = c.getContext('2d'), r = D / 2;
    g.save(); g.beginPath(); g.arc(r, r, r, 0, 7); g.clip();
    const gr = g.createRadialGradient(r * 0.75, r * 0.7, r * 0.05, r, r, r * 1.02); gr.addColorStop(0, m.c[0]); gr.addColorStop(0.55, m.c[1]); gr.addColorStop(1, m.c[2]); g.fillStyle = gr; g.fillRect(0, 0, D, D);
    g.fillStyle = m.p; g.strokeStyle = m.p; g.lineCap = 'round'; g.lineJoin = 'round';
    const P = m.pat;
    if (P === 'grietas') { // Lava (Jose 8 dic: sin espiral): roca oscura con grietas de magma que brillan
      g.lineCap = 'round'; const q = rng(11); for (let k2 = 0; k2 < 7; k2++) { let x = q() * D, y = q() * D; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (q() - 0.5) * r * 0.8; y += (q() - 0.5) * r * 0.8; g.lineTo(x, y); }
        g.strokeStyle = '#FFB14D'; g.lineWidth = r * 0.16; g.globalAlpha = 0.45; g.stroke(); g.strokeStyle = m.p; g.lineWidth = r * 0.08; g.globalAlpha = 1; g.stroke(); g.strokeStyle = '#FFF0A0'; g.lineWidth = r * 0.025; g.stroke(); } }
    else if (P === 'olas') { // Océano (sin espiral): olas en franjas con espuma
      for (let k2 = 0; k2 < 6; k2++) { const yy = r * 0.15 + k2 * r * 0.34; g.globalAlpha = 0.9; g.strokeStyle = k2 % 2 ? m.p : '#9FE3FF'; g.lineWidth = r * (k2 % 2 ? 0.09 : 0.14); g.beginPath(); for (let x = -2; x <= D + 2; x += 2) g.lineTo(x, yy + Math.sin(x / r * 3.2 + k2) * r * 0.09); g.stroke(); } }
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

  /* ============================ DIBUJO: fondos de cada mundo ============================ */
  // Jose 8 dic: «fondo de nivel», con mimo. Bajamos por un mundo vertical: arriba el cielo y lo lejano; luego TERRAZAS
  // (salientes desde los lados o islas en el cielo) con cosas de ese mundo apoyadas encima; abajo, el suelo del final.
  // Parallax con lógica: cielo casi quieto, lejos 0,08-0,2, terrazas 0,32 (lejanas, más claras) y 0,55 (cercanas), recorrido 1.
  // Cada terraza se pinta UNA vez en su propia imagen (caché) y luego solo se copia: va fluido en cualquier móvil.
  const lerpC = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  function cloudPath(g, x, y, w, h) { // UNA silueta de nube (bultos en el mismo trazo; nunca círculos sueltos)
    g.beginPath(); g.moveTo(x - w * 0.5, y); g.bezierCurveTo(x - w * 0.62, y - h * 0.55, x - w * 0.3, y - h * 0.8, x - w * 0.16, y - h * 0.62);
    g.bezierCurveTo(x - w * 0.08, y - h * 1.12, x + w * 0.26, y - h * 1.1, x + w * 0.24, y - h * 0.62); g.bezierCurveTo(x + w * 0.42, y - h * 0.8, x + w * 0.62, y - h * 0.5, x + w * 0.5, y); g.closePath(); }
  function cloud(g, x, y, w, h, c0, c1, a) { g.save(); g.globalAlpha = a == null ? 1 : a; cloudPath(g, x, y, w, h); const gr = g.createLinearGradient(0, y - h, 0, y); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fill(); g.restore(); }
  function face(g, x, y, s) { g.fillStyle = INK; g.beginPath(); g.ellipse(x - s * 0.2, y, s * 0.055, s * 0.075, 0, 0, 7); g.ellipse(x + s * 0.2, y, s * 0.055, s * 0.075, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = s * 0.04; g.lineCap = 'round'; g.beginPath(); g.arc(x, y + s * 0.08, s * 0.08, 0.3, Math.PI - 0.3); g.stroke(); g.fillStyle = 'rgba(255,143,192,.75)'; g.beginPath(); g.ellipse(x - s * 0.36, y + s * 0.12, s * 0.08, s * 0.045, 0, 0, 7); g.ellipse(x + s * 0.36, y + s * 0.12, s * 0.08, s * 0.045, 0, 0, 7); g.fill(); }
  // montañas lejanas: picos de verdad (ladera con luz y ladera en sombra) y su remate (nieve o nata que gotea)
  function peaks(g, W, base, k, seed, c, cap, hMax) { const q = rng(seed), pts = []; let x = -0.8; while (x < W / k + 0.8) { pts.push([x, hMax * (0.55 + q() * 0.45)]); x += 1.4 + q() * 1.8; }
    g.fillStyle = c[1]; g.beginPath(); g.moveTo(0, base + 400); pts.forEach(([px, ph], i) => { const xx = px * k, yy = base - ph * k, w = (1.1 + (i % 3) * 0.35) * k; g.lineTo(xx - w, base); g.lineTo(xx - w * 0.12, yy + 0.1 * k); g.quadraticCurveTo(xx, yy - 0.12 * k, xx + w * 0.12, yy + 0.1 * k); g.lineTo(xx + w, base); }); g.lineTo(W, base + 400); g.closePath(); g.fill();
    pts.forEach(([px, ph], i) => { const xx = px * k, yy = base - ph * k, w = (1.1 + (i % 3) * 0.35) * k; g.fillStyle = c[0]; g.beginPath(); g.moveTo(xx - w * 0.12, yy + 0.1 * k); g.quadraticCurveTo(xx, yy - 0.12 * k, xx + w * 0.05, yy + 0.05 * k); g.lineTo(xx - w * 0.15, base); g.lineTo(xx - w, base); g.closePath(); g.fill();
      if (cap) { const cw = w * 0.34, cy = yy + ph * k * 0.28; g.fillStyle = cap; g.beginPath(); g.moveTo(xx - w * 0.12, yy + 0.1 * k); g.quadraticCurveTo(xx, yy - 0.12 * k, xx + w * 0.12, yy + 0.1 * k); g.lineTo(xx + cw, cy);
        for (let j = 0; j < 4; j++) { const t1 = 1 - (j + 0.5) / 4, dx = xx - cw + 2 * cw * t1; g.quadraticCurveTo(dx + cw * 0.12, cy + (j % 2 ? 0.25 : 0.55) * k, dx, cy); } g.lineTo(xx - cw, cy); g.closePath(); g.fill(); } }); }
  function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = (i % 2 ? 0.45 : 1) * r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); }
  // FONDO del mundo: paisaje compuesto por capas en canicas_fondos.js (TQ_FONDOS), con parallax
  const MIMG = {}; function mascotaImg(n) { if (MIMG[n]) return MIMG[n]; const M = root.TQ_MASCOTAS && root.TQ_MASCOTAS[n]; if (!M || !root.Image) return null; const im = new root.Image(); im.src = M.src; return MIMG[n] = im; }
  function drawBackdrop(ctx, s, tr, W, Hh, k, top) { const T = DATA.TEMAS[tr.tema], mk = tr.piezas.find((p) => p.t === 'marco');
    if (root.TQ_FONDOS) root.TQ_FONDOS.draw(ctx, { fondo: T.fondo, L: mk.y1 }, W, Hh, k, top, H ? H.s.t : 0, H ? H.dpr : 2); else { ctx.fillStyle = '#BFE6FF'; ctx.fillRect(0, 0, W, Hh); } }

  // CARTEL de la marca (Jose 8 dic): con el LOGO OFICIAL (imagen de canicas_marca.js, nunca redibujado), los colores de
  // la app, DETRÁS del recorrido y de pie sobre su repisa. En los mundos de cada app, su marca; en los demás, la de la app.
  const BRAND = { TinyQuit: ['#2E9BE6', ['#EAF7FF', '#CFEAFF']], TinySave: ['#1FA87A', ['#F1FFF7', '#D3F5E4']] }, LOGO = {};
  function logoImg(n) { if (LOGO[n]) return LOGO[n]; const M = root.TQ_MARCAS && root.TQ_MARCAS[n]; if (!M || !root.Image) return null; const im = new root.Image(); im.src = M.src; return LOGO[n] = im; }
  // CARTEL de la marca (Jose 8 dic): va en el recorrido (sin parallax) en un hueco donde NO hay piezas (lo comprueba el bot), colgado de
  // una barra entre las paredes; dentro, el FONDO típico de la app (TinyQuit: cielo azul y colinas verdes · TinySave: playa) y el logo oficial
  // 14 dic (Jose 9 dic: «la placa queda MÁS ALTA que su fondo, te pasa un montón»): medidas en una función pura, centrada por
  // construcción; canicas_bot.js comprueba que el centro de la placa = el centro del fondo (± 1 %).
  function cartelLayout(q, M) { const w = q.w, h = w * 0.42, x = q.x - w / 2, y = q.y - h / 2, ins = 0.12, iw = w - ins * 2, ih = h - ins * 2, mw = iw * 0.78, mh = ih * 0.62, sc = Math.min(mw / M.w, mh / M.h), lw = M.w * sc, lh = M.h * sc;
    return { card: [x, y, w, h], inner: [x + ins, y + ins, iw, ih], logo: [q.x - lw / 2, q.y - lh / 2, lw, lh], placa: [q.x - lw / 2 - 0.16, q.y - lh / 2 - 0.1, lw + 0.32, lh + 0.2] }; }
  function drawCartel(ctx, q, k, top, Hh) { const name = q.marca || (typeof root.TQ_APP === 'string' ? root.TQ_APP : 'TinyQuit'), B = BRAND[name] || BRAND.TinyQuit, im = logoImg(name);
    const w = q.w * k, h = w * 0.42, cx = q.x * k, cy = (q.y - top) * k; if (cy < -h * 2 || cy > Hh + h * 2) return;
    const x = cx - w / 2, y = cy - h / 2, by = y - 0.42 * k, T = DATA.TEMAS[DATA.PISTAS[H && H.s.cur != null ? H.s.cur : 0].tema] || {};
    // barra y cuerdas
    ctx.fillStyle = (T.marco && T.marco[2]) || '#8FA3BC'; rr(ctx, 0.1 * k, by - 0.07 * k, 7.4 * k, 0.14 * k, 0.07 * k); ctx.fill(); ctx.strokeStyle = '#22324F'; ctx.lineWidth = 0.035 * k; for (const px of [x + w * 0.18, x + w * 0.82]) { ctx.beginPath(); ctx.moveTo(px, by); ctx.lineTo(px, y + 0.1 * k); ctx.stroke(); ctx.fillStyle = '#22324F'; ctx.beginPath(); ctx.arc(px, by, 0.06 * k, 0, 7); ctx.fill(); }
    card(ctx, x, y, w, h, 0.3 * k, B[0]); const ins = 0.12 * k, ix = x + ins, iy = y + ins, iw = w - ins * 2, ih = h - ins * 2;
    ctx.save(); rr(ctx, ix, iy, iw, ih, 0.2 * k); ctx.clip();
    if (name === 'TinySave') { // playa: cielo, mar, arena (como el fondo de Hoy en TinySave)
      let g = ctx.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#7FD3F7'); g.addColorStop(0.55, '#CDEFFF'); g.addColorStop(0.56, '#3FB6E0'); g.addColorStop(0.72, '#7FD8EA'); g.addColorStop(0.73, '#FBE7B5'); g.addColorStop(1, '#EFCF8C'); ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
      ctx.fillStyle = 'rgba(255,255,255,.6)'; for (let i = 0; i < 6; i++) { rr(ctx, ix + iw * (0.08 + i * 0.16), iy + ih * (0.6 + (i % 2) * 0.06), iw * 0.07, 0.03 * k, 0.02 * k); ctx.fill(); } }
    else { // TinyQuit: cielo azul y colinas verdes (el fondo de la app)
      let g = ctx.createLinearGradient(0, iy, 0, iy + ih); g.addColorStop(0, '#5DB2EE'); g.addColorStop(1, '#CDEBFF'); ctx.fillStyle = g; ctx.fillRect(ix, iy, iw, ih);
      ctx.fillStyle = '#9ADF92'; ctx.beginPath(); ctx.moveTo(ix, iy + ih); ctx.lineTo(ix, iy + ih * 0.78); ctx.quadraticCurveTo(ix + iw * 0.25, iy + ih * 0.6, ix + iw * 0.55, iy + ih * 0.8); ctx.quadraticCurveTo(ix + iw * 0.8, iy + ih * 0.64, ix + iw, iy + ih * 0.74); ctx.lineTo(ix + iw, iy + ih); ctx.fill();
      ctx.fillStyle = '#5FBF6C'; ctx.beginPath(); ctx.moveTo(ix, iy + ih); ctx.lineTo(ix, iy + ih * 0.9); ctx.quadraticCurveTo(ix + iw * 0.45, iy + ih * 0.76, ix + iw, iy + ih * 0.92); ctx.lineTo(ix + iw, iy + ih); ctx.fill(); }
    ctx.restore();
    // logo oficial sobre una placa blanca suave (que se lea encima del paisaje)
    if (im && im.complete && im.naturalWidth) { const Lc = cartelLayout(q, root.TQ_MARCAS[name]), X = (v) => v * k, Yv = (v) => (v - top) * k; ctx.fillStyle = 'rgba(255,255,255,.9)'; rr(ctx, X(Lc.placa[0]), Yv(Lc.placa[1]), X(Lc.placa[2]), X(Lc.placa[3]), 0.22 * k); ctx.fill(); ctx.drawImage(im, X(Lc.logo[0]), Yv(Lc.logo[1]), X(Lc.logo[2]), X(Lc.logo[3])); }
    const t = H ? H.s.t : 0; for (let i = 0; i < 14; i++) { const bx = x + 0.07 * k + (i + 0.5) * (w - 0.14 * k) / 14; ctx.fillStyle = (i + Math.floor(t * 3)) % 2 ? '#FFE14D' : '#FFFFFF'; ctx.beginPath(); ctx.arc(bx, y + 0.06 * k, 0.04 * k, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(bx, y + h - 0.06 * k, 0.04 * k, 0, 7); ctx.fill(); } }

  /* ============================ DIBUJO: piezas nuevas (14 dic) ============================ */
  // Todas con degradados y volumen (estilo cozy de la app). Lo que se mueve se pinta desde su cuerpo físico: lo que se ve = lo que choca.
  const NUEVAS = ['piston', 'desliza', 'yoyo', 'puente', 'bisagra', 'olas', 'cubierta', 'laser', 'orbita', 'pedrusco', 'rompe'];
  function gradV(ctx, y0, y1, a, b) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  // (Jose 14 dic) agua de la selva: chorros que caen hasta la rampa y una lámina de agua que corre POR la rampa (como el chicle: el agua está en la pista)
  function aguaPista(ctx, tr, q, RT) { ctx.save(); ctx.lineCap = 'round';
    const rp = tr.piezas.find((p) => p.t === 'rampa' && Math.max(p.a[0], p.b[0]) > q.x0 && Math.min(p.a[0], p.b[0]) < q.x1 && Math.max(p.a[1], p.b[1]) >= q.y0 - 0.2 && Math.min(p.a[1], p.b[1]) <= q.y1 + 0.4);
    const yy = rp ? (x) => rp.a[1] + (x - rp.a[0]) / (rp.b[0] - rp.a[0]) * (rp.b[1] - rp.a[1]) : null;
    if (q.ef === 'corriente') { const n = 4, w = q.x1 - q.x0;
      /* (Jose 14 dic, 2.ª) SIN repisa: parecía una plataforma en la que las canicas deberían chocar. El chorro entra DESDE FUERA de la pantalla
         por la pared (del lado del que empuja; si no empuja de lado, la pared más cercana), sale en horizontal y cae en curva hasta la rampa. */
      const fromL = q.fx > 0 || (!q.fx && (q.x0 + q.x1) / 2 < (tr.ancho || 7.6) / 2), wx = fromL ? -0.4 : (tr.ancho || 7.6) + 0.4;
      for (let i = 0; i < n; i++) { const x = q.x0 + (i + 0.5) * w / n + Math.sin(i * 2.1) * 0.12, yb = yy && x >= Math.min(rp.a[0], rp.b[0]) && x <= Math.max(rp.a[0], rp.b[0]) ? yy(x) - 0.12 : q.y1, x2 = x + (q.fx || 0) * 0.04 * (yb - q.y0) / 2, ys = q.y0 - 0.25 - i * 0.14;
        const g = ctx.createLinearGradient(0, ys, 0, yb); g.addColorStop(0, 'rgba(170,230,255,.8)'); g.addColorStop(0.25, 'rgba(150,220,250,.65)'); g.addColorStop(1, 'rgba(90,190,240,.75)');
        ctx.strokeStyle = g; ctx.lineWidth = 0.2 + (i % 2) * 0.06; ctx.beginPath(); ctx.moveTo(wx, ys); ctx.bezierCurveTo((wx + x) / 2, ys, x2, ys + (yb - ys) * 0.25, x2, yb); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.05; ctx.setLineDash([0.18, 0.42]); ctx.lineDashOffset = -RT * 3.2 - i * 0.3; ctx.beginPath(); ctx.moveTo(wx, ys); ctx.bezierCurveTo((wx + x) / 2, ys, x2, ys + (yb - ys) * 0.25, x2, yb); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 3; k++) { const ph = (RT * 2.4 + i * 0.7 + k * 0.33) % 1; ctx.globalAlpha = 1 - ph; ctx.beginPath(); ctx.arc(x2 + (k - 1) * 0.16 * (0.5 + ph), yb - ph * 0.3, 0.05 + 0.03 * (1 - ph), 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } }
    if (yy) { const x0 = Math.max(q.x0 - (q.ef === 'agua' ? 0 : 0.6), Math.min(rp.a[0], rp.b[0])), x1 = Math.min(q.x1 + (q.ef === 'agua' ? 0 : 0.6), Math.max(rp.a[0], rp.b[0])), baja = rp.b[1] > rp.a[1] ? Math.sign(rp.b[0] - rp.a[0]) : Math.sign(rp.a[0] - rp.b[0]), dir = q.fx ? Math.sign(q.fx) : baja;
      const path = (off) => { ctx.beginPath(); for (let x = x0; x <= x1 + 0.001; x += 0.1) ctx.lineTo(x, yy(x) - off + Math.sin(x * 4 - RT * 5 * dir) * 0.02); };
      ctx.strokeStyle = 'rgba(70,180,235,.8)'; ctx.lineWidth = 0.2; path(0.13); ctx.stroke();
      ctx.strokeStyle = 'rgba(170,235,255,.9)'; ctx.lineWidth = 0.07; path(0.2); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.05; ctx.setLineDash([0.14, 0.36]); ctx.lineDashOffset = -RT * 2.6 * dir; path(0.15); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k < 5; k++) { const u = ((k * 0.21 + RT * 0.55 * dir) % 1 + 1) % 1, x = x0 + u * (x1 - x0); ctx.beginPath(); ctx.arc(x, yy(x) - 0.3 - Math.abs(Math.sin(RT * 6 + k)) * 0.08, 0.035, 0, TAU); ctx.fill(); } }
    ctx.restore(); }
  function drawNuevas(ctx, tr, race, RT, vis, T) {
    // —— zonas: cascada (corriente), río (agua), ingravidez, remolino ——
    for (const q of tr.piezas) if (q.t === 'zona' && vis(q.y0, q.y1)) {
      if (q.ef === 'corriente' || q.ef === 'agua') { /* dibujo: zona-corriente (cascada) · dibujo: zona-agua (río) — (Jose 14 dic) sin rectángulos: el agua va SOBRE la pista */ aguaPista(ctx, tr, q, RT); }
      else if (q.ef === 'ingravidez') { /* dibujo: zona-ingravidez */ ctx.save(); const w = q.x1 - q.x0; ctx.fillStyle = gradV(ctx, q.y0, q.y1, 'rgba(150,120,255,.10)', 'rgba(120,220,255,.20)'); rr(ctx, q.x0, q.y0, w, q.y1 - q.y0, 0.3); ctx.fill();
        ctx.strokeStyle = 'rgba(190,170,255,.55)'; ctx.lineWidth = 0.04; ctx.setLineDash([0.2, 0.16]); rr(ctx, q.x0 + 0.05, q.y0 + 0.05, w - 0.1, q.y1 - q.y0 - 0.1, 0.28); ctx.stroke(); ctx.setLineDash([]);
        for (let i = 0; i < 16; i++) { const x = q.x0 + ((i * 0.47) % w), y = q.y1 - ((i * 0.61 + RT * 0.5) % (q.y1 - q.y0)); ctx.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(RT * 2 + i)); ctx.fillStyle = i % 2 ? '#BFF4FF' : '#E2D6FF'; star(ctx, x, y, 0.06 + (i % 3) * 0.02); } ctx.restore(); }
      else if (q.ef === 'remolino') { /* dibujo: zona-remolino */ ctx.save(); ctx.translate(q.cx, q.cy); const R0 = Math.min(q.x1 - q.x0, q.y1 - q.y0) / 2; const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, R0); gg.addColorStop(0, 'rgba(20,70,130,.55)'); gg.addColorStop(1, 'rgba(60,170,220,.15)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, R0, 0, TAU); ctx.fill();
        ctx.rotate(-RT * Math.sign(q.giro) * 1.6); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineCap = 'round'; for (let k = 0; k < 3; k++) { ctx.lineWidth = 0.05; ctx.beginPath(); for (let a = 0; a < 7; a += 0.15) { const r = R0 * (1 - a / 7.5); ctx.lineTo(Math.cos(a + k * TAU / 3) * r, Math.sin(a + k * TAU / 3) * r * Math.sign(q.giro)); } ctx.stroke(); } ctx.restore(); } }
    // —— portales (espacio): aro de entrada violeta, aros de salida naranjas; destello al salir ——
    for (const q of tr.piezas) if (q.t === 'portal') { /* dibujo: portal */ const ring = (x, y, r, c0, c1, sp) => { if (!vis(y - 1, y + 1)) return; ctx.save(); ctx.translate(x, y); const gg = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.25); gg.addColorStop(0, 'rgba(20,10,50,.9)'); gg.addColorStop(0.6, c1); gg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, TAU); ctx.fill();
        ctx.rotate(RT * sp); ctx.lineWidth = 0.09; for (let k = 0; k < 4; k++) { ctx.strokeStyle = k % 2 ? c0 : '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, r * (0.65 + k * 0.1), k, k + 3.6); ctx.stroke(); } ctx.restore(); };
      ring(q.a[0], q.a[1], q.r, '#B79BFF', 'rgba(120,80,255,.55)', 2.4); for (const o of q.outs) ring(o[0], o[1], 0.42, '#FFB04D', 'rgba(255,140,40,.45)', -2.4); }
    if (race && race.tpFx) for (const f of race.tpFx) { const u = (RT - f.t) / 0.45; if (u > 1 || u < 0) continue; ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = '#FFE9A8'; ctx.lineWidth = 0.08; ctx.beginPath(); ctx.arc(f.x, f.y, 0.3 + u * 0.7, 0, TAU); ctx.stroke(); ctx.restore(); }
    // —— globos (feria): globo con brillo, nudo y cuerda; al explotar, estallido de trocitos ——
    for (const q of tr.piezas) if (q.t === 'globo' && vis(q.y - 1, q.y + 1.5)) { /* dibujo: globo */ const bm = race && race.bumps.find((b) => b.x === q.x && b.y === q.y), cols = ['#FF5E7A', '#FFB13D', '#4FC3FF', '#8E7BFF', '#4CD97B'], c = cols[Math.round(q.x * 3 + q.y) % cols.length];
      if (bm && bm.pop) { const u = (RT - bm.pop) / 0.4; if (u < 1) { ctx.save(); ctx.globalAlpha = 1 - u; ctx.strokeStyle = c; ctx.lineWidth = 0.07; for (let i = 0; i < 9; i++) { const a = i * TAU / 9; ctx.beginPath(); ctx.moveTo(q.x + Math.cos(a) * q.r * (0.6 + u), q.y + Math.sin(a) * q.r * (0.6 + u)); ctx.lineTo(q.x + Math.cos(a) * q.r * (1 + u * 1.6), q.y + Math.sin(a) * q.r * (1 + u * 1.6)); ctx.stroke(); } ctx.restore(); } continue; }
      const sq = bm ? Math.max(0, 1 - (RT - bm.hit) / 0.2) * 0.12 : 0, dmg = bm ? bm.golpes : 0; ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1 + sq, 1 - sq);
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.moveTo(0, q.r * 1.05); ctx.quadraticCurveTo(0.12, q.r * 1.5, 0, q.r * 2.1); ctx.stroke();
      const gg = ctx.createRadialGradient(-q.r * 0.35, -q.r * 0.4, q.r * 0.1, 0, 0, q.r * 1.1); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(0.3, c); gg.addColorStop(1, lerpC(c, '#000000', 0.25)); ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(0, 0, q.r * 0.95, q.r * 1.05, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = lerpC(c, '#000000', 0.2); ctx.beginPath(); ctx.moveTo(-0.07, q.r * 1.0); ctx.lineTo(0.07, q.r * 1.0); ctx.lineTo(0, q.r * 1.12); ctx.closePath(); ctx.fill();
      if (dmg) { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 0.025; for (let i = 0; i < dmg; i++) { ctx.beginPath(); ctx.arc(q.r * 0.25 - i * 0.12, q.r * 0.2, 0.08, 0.5, 2.6); ctx.stroke(); } }
      ctx.restore(); }
    if (!race) return;
    // —— piezas que se mueven (desde su cuerpo físico) ——
    for (const mv of race.movers) { const p = mv.p; if (!NUEVAS.includes(p.t)) continue;
      if (p.t === 'piston') { /* dibujo: piston — muelle en zigzag + guante de juguete */ const pos0 = mv.b.getPosition(), hb = (p.L + 0.6) / 2, face = pos0.x + p.dir * hb, pos = { x: face - p.dir * 0.3, y: pos0.y }; if (!vis(pos.y - 1, pos.y + 1)) continue; const hx = pos.x - p.dir * 0.3, n = 7, hh = (p.h || 0.5) / 2;
        ctx.save(); ctx.strokeStyle = '#9AA8C0'; ctx.lineWidth = 0.07; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(p.x, pos.y); for (let i = 1; i <= n; i++) ctx.lineTo(p.x + (hx - p.x) * i / n, pos.y + (i % 2 ? -0.16 : 0.16)); ctx.lineTo(hx, pos.y); ctx.stroke(); ctx.strokeStyle = '#DDE6F2'; ctx.lineWidth = 0.025; ctx.stroke();
        ctx.fillStyle = gradV(ctx, pos.y - hh, pos.y + hh, '#FF8A80', '#D8344A'); rr(ctx, pos.x - 0.3, pos.y - hh, 0.6, hh * 2, 0.22); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.4)'; rr(ctx, pos.x - 0.22, pos.y - hh + 0.06, 0.32, 0.1, 0.05); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; rr(ctx, pos.x - p.dir * 0.36 - 0.05, pos.y - hh * 0.7, 0.1, hh * 1.4, 0.05); ctx.fill(); ctx.fillStyle = '#4A5A78'; rr(ctx, p.x - (p.dir > 0 ? 0 : 0.2), pos.y - 0.3, 0.2, 0.6, 0.06); ctx.fill(); ctx.restore(); continue; }
      if (p.t === 'desliza') { /* dibujo: desliza — plataforma de bloques o coche de choque */ const pos = mv.b.getPosition(); if (!vis(pos.y - 1, pos.y + 1)) continue; ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(mv.b.getAngle());
        if (p.estilo === 'coche') { const L = p.l, col = p.c || '#FF5E7A'; ctx.fillStyle = 'rgba(20,20,40,.2)'; rr(ctx, -L / 2, -0.02, L, 0.06, 0.03); ctx.fill(); ctx.fillStyle = '#2E2E44'; rr(ctx, -L / 2 - 0.04, -0.2, L + 0.08, 0.18, 0.09); ctx.fill(); ctx.fillStyle = gradV(ctx, -0.5, -0.1, lerpC(col, '#FFFFFF', 0.35), col); rr(ctx, -L / 2 + 0.06, -0.48, L - 0.12, 0.34, 0.14); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(ctx, -L / 2 + 0.14, -0.44, L * 0.45, 0.07, 0.035); ctx.fill(); ctx.strokeStyle = '#2E2E44'; ctx.lineWidth = 0.04; ctx.beginPath(); ctx.moveTo(0, -0.48); ctx.lineTo(0, -1.0); ctx.stroke(); ctx.fillStyle = '#FFE14D'; ctx.beginPath(); ctx.arc(0, -1.02, 0.06, 0, TAU); ctx.fill(); }
        else { const L = p.l, cs = ['#FF6B6B', '#FFD84D', '#4FC3FF', '#4CD97B'], n = Math.max(2, Math.round(L / 0.5)); for (let i = 0; i < n; i++) { const x = -L / 2 + i * L / n; ctx.fillStyle = cs[i % 4]; rr(ctx, x + 0.01, -0.1, L / n - 0.02, 0.2, 0.04); ctx.fill(); ctx.fillStyle = lerpC(cs[i % 4], '#FFFFFF', 0.4); for (const sx of [0.3, 0.7]) { ctx.beginPath(); ctx.arc(x + L / n * sx, -0.12, 0.05, Math.PI, 0); ctx.fill(); } } }
        ctx.restore(); continue; }
      if (p.t === 'yoyo') { /* dibujo: yoyo */ const pos = mv.b.getPosition(); if (!vis(pos.y - 2, pos.y + 1)) continue; const top = p.y - p.A - 1.1; ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(p.x, top); ctx.lineTo(pos.x, pos.y); ctx.stroke(); ctx.fillStyle = '#4A5A78'; ctx.beginPath(); ctx.arc(p.x, top, 0.07, 0, TAU); ctx.fill();
        ctx.translate(pos.x, pos.y); ctx.rotate(RT * 6); const c = p.c || '#4FC3FF'; ctx.fillStyle = gradV(ctx, -p.r, p.r, lerpC(c, '#FFFFFF', 0.4), lerpC(c, '#000000', 0.2)); ctx.beginPath(); ctx.arc(0, 0, p.r, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.62, 0, TAU); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.2, 0, TAU); ctx.fill(); ctx.strokeStyle = lerpC(c, '#000000', 0.3); ctx.lineWidth = 0.03; for (let a = 0; a < TAU; a += TAU / 6) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * p.r * 0.25, Math.sin(a) * p.r * 0.25); ctx.lineTo(Math.cos(a) * p.r * 0.55, Math.sin(a) * p.r * 0.55); ctx.stroke(); } ctx.restore(); continue; }
      if (p.t === 'puente') { /* dibujo: puente colgante — tablas de madera y cuerdas */ const ys = mv.segs.map((b) => b.getPosition().y); if (!vis(Math.min(...ys) - 1, Math.max(...ys) + 1)) continue; ctx.save();
        const ends = mv.segs.map((b) => { const q = b.getPosition(); return [q.x, q.y, b.getAngle(), b.mediaL || 0.4]; });
        ctx.strokeStyle = '#7A5230'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(p.a[0], p.a[1] - 0.45); ends.forEach(([x, y]) => ctx.lineTo(x, y - 0.4)); ctx.lineTo(p.b[0], p.b[1] - 0.45); ctx.stroke();
        for (const [x, y, a, L] of ends) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = gradV(ctx, -0.08, 0.1, '#D9A066', '#9C6B3C'); rr(ctx, -L, -0.08, L * 2 - 0.03, 0.17, 0.04); ctx.fill(); ctx.strokeStyle = '#7A5230'; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-L * 0.6, 0); ctx.lineTo(L * 0.5, 0); ctx.stroke(); ctx.strokeStyle = '#7A5230'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(0, -0.08); ctx.lineTo(0, -0.4); ctx.stroke(); ctx.restore(); }
        for (const e of [p.a, p.b]) { ctx.fillStyle = gradV(ctx, e[1] - 0.8, e[1] + 0.2, '#A8784C', '#6E4A2A'); rr(ctx, e[0] - 0.09, e[1] - 0.75, 0.18, 0.85, 0.05); ctx.fill(); } ctx.restore(); continue; }
      if (p.t === 'bisagra') { /* dibujo: bisagra — hoja-trampolín de la selva o puerta batiente de la feria */ const pos = mv.b.getPosition(), a = mv.b.getAngle(); if (!vis(pos.y - 1.5, pos.y + 1.5)) continue; ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(a);
        if (p.estilo === 'puerta') { const L = p.l; ctx.save(); ctx.rotate(-a); ctx.fillStyle = '#4A2A9C'; rr(ctx, -0.42, -0.2, 0.84, 0.16, 0.06); ctx.fill(); ctx.fillStyle = '#FFE14D'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-0.3 + i * 0.2, -0.12, 0.035, 0, TAU); ctx.fill(); } ctx.restore(); ctx.fillStyle = gradV(ctx, -0.1, 0.1, '#7A4BD6', '#4A2A9C'); rr(ctx, 0, -0.12, L, 0.24, 0.08); ctx.fill(); ctx.fillStyle = '#FFE14D'; for (let x = 0.25; x < L - 0.1; x += 0.4) star(ctx, x, 0, 0.07); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(L - 0.18, 0, 0.09, 0, TAU); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(L - 0.2, -0.02, 0.025, 0, TAU); ctx.arc(L - 0.14, -0.02, 0.025, 0, TAU); ctx.fill(); }
        else { const L = p.l; ctx.fillStyle = gradV(ctx, -0.25, 0.2, '#7EE07A', '#2E9E52'); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(L * 0.4, -0.32, L, -0.02); ctx.quadraticCurveTo(L * 0.5, 0.2, 0, 0.06); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#D8FFD0'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.moveTo(0.05, 0.01); ctx.quadraticCurveTo(L * 0.5, -0.1, L * 0.95, -0.02); ctx.stroke(); for (let x = 0.3; x < L - 0.2; x += 0.3) { ctx.beginPath(); ctx.moveTo(x, -0.06 + x * 0.0); ctx.lineTo(x + 0.15, -0.18); ctx.stroke(); } }
        ctx.restore(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(pos.x, pos.y, 0.07, 0, TAU); ctx.fill(); ctx.fillStyle = '#4A5A78'; ctx.beginPath(); ctx.arc(pos.x, pos.y, 0.035, 0, TAU); ctx.fill(); continue; }
      if (p.t === 'olas') { /* dibujo: olas — cada tablón es la cresta de una ola con espuma */ if (!vis(Math.min(p.ya, p.yb) - 1.5, Math.max(p.ya, p.yb) + 1)) continue; const w = mv.w; ctx.save();
        mv.bs.forEach((b, i) => { const q = b.getPosition(); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(b.getAngle()); ctx.translate(-q.x, -q.y); ctx.fillStyle = gradV(ctx, q.y - 0.1, q.y + 1.4, '#4FC3F7', 'rgba(30,110,180,.0)'); rr(ctx, q.x - w / 2, q.y - 0.1, w, 1.4, 0.06); ctx.fill(); ctx.fillStyle = gradV(ctx, q.y - 0.12, q.y + 0.1, '#FFFFFF', '#BDEBFF'); ctx.beginPath(); ctx.moveTo(q.x - w / 2, q.y + 0.1); ctx.quadraticCurveTo(q.x - w * 0.2, q.y - 0.2, q.x + w / 2, q.y - 0.06); ctx.lineTo(q.x + w / 2, q.y + 0.1); ctx.closePath(); ctx.fill(); ctx.restore(); }); ctx.restore(); continue; }
      if (p.t === 'cubierta') { /* dibujo: cubierta del barco */ const pos = mv.b.getPosition(); if (!vis(pos.y - 2, pos.y + 2)) continue; ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(mv.b.getAngle()); const L = p.l;
        ctx.fillStyle = gradV(ctx, 0.05, 0.75, '#8A5530', '#5A3418'); ctx.beginPath(); ctx.moveTo(-L / 2, 0.08); ctx.lineTo(L / 2, 0.08); ctx.quadraticCurveTo(L / 2 - 0.2, 0.7, L / 2 - 0.9, 0.75); ctx.lineTo(-L / 2 + 0.9, 0.75); ctx.quadraticCurveTo(-L / 2 + 0.2, 0.7, -L / 2, 0.08); ctx.fill();
        ctx.strokeStyle = 'rgba(255,230,190,.35)'; ctx.lineWidth = 0.03; for (const yy of [0.3, 0.52]) { ctx.beginPath(); ctx.moveTo(-L / 2 + 0.2, yy); ctx.lineTo(L / 2 - 0.2, yy); ctx.stroke(); } ctx.fillStyle = '#FFE08A'; for (let x = -L / 2 + 0.9; x < L / 2 - 0.8; x += 0.9) { ctx.beginPath(); ctx.arc(x, 0.42, 0.09, 0, TAU); ctx.fill(); }
        ctx.fillStyle = gradV(ctx, -0.11, 0.11, '#E8B67E', '#B57A45'); rr(ctx, -L / 2, -0.11, L, 0.22, 0.05); ctx.fill(); ctx.strokeStyle = 'rgba(90,52,24,.5)'; ctx.lineWidth = 0.02; for (let x = -L / 2 + 0.45; x < L / 2; x += 0.45) { ctx.beginPath(); ctx.moveTo(x, -0.1); ctx.lineTo(x, 0.1); ctx.stroke(); } ctx.restore();
        ctx.fillStyle = '#5A3418'; ctx.beginPath(); ctx.moveTo(p.x - 0.25, p.y + 0.9); ctx.lineTo(p.x, p.y + 0.12); ctx.lineTo(p.x + 0.25, p.y + 0.9); ctx.closePath(); ctx.fill(); continue; }
      if (p.t === 'laser') { /* dibujo: laser — dos emisores y el rayo (encendido) o puntitos (apagado) */ if (!vis(Math.min(p.a[1], p.b[1]) - 1, Math.max(p.a[1], p.b[1]) + 1)) continue; const on = mv.est, u = (((RT + (p.fase || 0)) % p.P) + p.P) % p.P / p.P; ctx.save(); ctx.lineCap = 'round';
        if (on) { ctx.strokeStyle = 'rgba(255,60,120,.35)'; ctx.lineWidth = 0.28; strokePath(ctx, [p.a, p.b]); ctx.strokeStyle = '#FF4F8B'; ctx.lineWidth = 0.1; strokePath(ctx, [p.a, p.b]); ctx.strokeStyle = '#FFE1EC'; ctx.lineWidth = 0.035; strokePath(ctx, [p.a, p.b]); }
        else { ctx.strokeStyle = 'rgba(255,120,170,.45)'; ctx.lineWidth = 0.04; ctx.setLineDash([0.06, 0.18]); strokePath(ctx, [p.a, p.b]); ctx.setLineDash([]); }
        for (const e of [p.a, p.b]) { ctx.fillStyle = gradV(ctx, e[1] - 0.18, e[1] + 0.18, '#E6ECF5', '#8796B0'); ctx.beginPath(); ctx.arc(e[0], e[1], 0.17, 0, TAU); ctx.fill(); ctx.fillStyle = on ? '#FF4F8B' : `rgba(255,79,139,${0.25 + 0.5 * u})`; ctx.beginPath(); ctx.arc(e[0], e[1], 0.08, 0, TAU); ctx.fill(); } ctx.restore(); continue; }
      if (p.t === 'orbita') { /* dibujo: orbita — planetita en el centro, órbita punteada y asteroides con cráteres */ if (!vis(p.y - p.R - 1, p.y + p.R + 1)) continue; ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 0.03; ctx.setLineDash([0.1, 0.14]); ctx.beginPath(); ctx.arc(p.x, p.y, p.R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        const pg = ctx.createRadialGradient(p.x - 0.15, p.y - 0.15, 0.05, p.x, p.y, 0.45); pg.addColorStop(0, '#FFD98A'); pg.addColorStop(1, '#E0702F'); ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(p.x, p.y, 0.42, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,200,.8)'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.ellipse(p.x, p.y, 0.72, 0.18, -0.3, 0, TAU); ctx.stroke();
        mv.bs.forEach((b, i) => { const q = b.getPosition(); ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(RT * 1.2 + i); const r = p.r; ctx.fillStyle = gradV(ctx, -r, r, '#B9B3C9', '#6E6782'); ctx.beginPath(); for (let k = 0; k < 9; k++) { const a = k * TAU / 9, rr2 = r * (0.86 + ((k * 7 + i * 3) % 5) * 0.04); ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(60,50,80,.35)'; for (const [cx, cy, cr] of [[-0.3, -0.2, 0.22], [0.3, 0.25, 0.16], [0.15, -0.35, 0.1]]) { ctx.beginPath(); ctx.arc(cx * r, cy * r, cr * r, 0, TAU); ctx.fill(); } ctx.restore(); }); ctx.restore(); continue; }
      if (p.t === 'pedrusco') { /* dibujo: pedrusco — roca con grietas de lava que gira */ let px, py, pa; if (mv.vivo) { const pos = mv.b.getPosition(); px = pos.x; py = pos.y; pa = mv.b.getAngle(); } else if (mv.sale && RT - mv.sale.T < 3) { const g = mv.sale, d = RT - g.T; px = g.x + g.vx * d; py = g.y + g.vy * d + 2.2 * d * d; pa = g.a + g.w * d; } else continue; if (!vis(py - 1.5, py + 1.5)) continue; ctx.save(); ctx.translate(px, py); ctx.rotate(pa); const r = p.r;
        ctx.fillStyle = gradV(ctx, -r, r, '#7A5E56', '#2E201D'); ctx.beginPath(); for (let k = 0; k < 11; k++) { const a = k * TAU / 11, rr2 = r * (0.9 + ((k * 5) % 3) * 0.05); ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); } ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#FF7A1F'; ctx.lineWidth = 0.07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.1); ctx.lineTo(-r * 0.1, r * 0.1); ctx.lineTo(r * 0.3, -r * 0.3); ctx.moveTo(-r * 0.1, r * 0.1); ctx.lineTo(0, r * 0.6); ctx.stroke(); ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 0.025; ctx.stroke(); ctx.restore(); continue; }
      if (p.t === 'rompe') { /* dibujo: rompe — barra de HIELO que se raja con cada canica y se rompe a la 3.ª */ if (!vis(p.y - 1, p.y + 3)) continue; ctx.save(); const L = p.x1 - p.x0;
        if (mv.roto < 0 && p.estilo === 'dique') { const n = Math.round(L / 0.9); for (let k = 0; k < n; k++) { const x = p.x0 + k * L / n, w = L / n; ctx.fillStyle = gradV(ctx, p.y - 0.16, p.y + 0.18, '#B5844F', '#6E4A2A'); rr(ctx, x + 0.02, p.y - 0.16, w - 0.04, 0.34, 0.15); ctx.fill(); ctx.fillStyle = '#E8C89A'; ctx.beginPath(); ctx.ellipse(x + w - 0.08, p.y + 0.01, 0.07, 0.15, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#8A5A30'; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.ellipse(x + w - 0.08, p.y + 0.01, 0.035, 0.08, 0, 0, TAU); ctx.stroke(); }
          ctx.strokeStyle = '#3E2A18'; ctx.lineWidth = 0.035; const q = rng(Math.round(p.y * 10)); for (let k = 0; k < mv.n * 2; k++) { const x = p.x0 + 0.4 + q() * (L - 0.8); ctx.beginPath(); ctx.moveTo(x, p.y - 0.15); ctx.lineTo(x + 0.08, p.y); ctx.lineTo(x - 0.04, p.y + 0.15); ctx.stroke(); }
          if (mv.n) { ctx.fillStyle = '#2E7D32'; rr(ctx, (p.x0 + p.x1) / 2 - 0.32, p.y + 0.24, 0.64, 0.32, 0.16); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = '700 0.24px ' + FD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(mv.n + '/' + (p.need || 3), (p.x0 + p.x1) / 2, p.y + 0.41); } }
        else if (mv.roto >= 0 && p.estilo === 'dique') { const u = (RT - mv.roto) / 1.0; if (u < 1) for (let k = 0; k < 8; k++) { const x = p.x0 + (k + 0.5) * L / 8, y = p.y + u * u * 5 + (k % 3) * 0.2; ctx.save(); ctx.globalAlpha = 1 - u; ctx.translate(x, y); ctx.rotate(u * (k % 2 ? 4 : -4)); ctx.fillStyle = '#8A5A30'; rr(ctx, -0.4, -0.12, 0.8, 0.24, 0.12); ctx.fill(); ctx.restore(); } }
        else if (mv.roto < 0) { ctx.fillStyle = gradV(ctx, p.y - 0.14, p.y + 0.16, '#F2FCFF', '#8CCBEA'); rr(ctx, p.x0, p.y - 0.13, L, 0.27, 0.08); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; rr(ctx, p.x0 + 0.1, p.y - 0.1, L - 0.2, 0.06, 0.03); ctx.fill();
          ctx.strokeStyle = '#3E7FB0'; ctx.lineWidth = 0.03; ctx.lineJoin = 'round'; const q = rng(Math.round(p.y * 10)); for (let k = 0; k < mv.n * 2; k++) { let x = p.x0 + 0.4 + q() * (L - 0.8), y = p.y - 0.12; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 3; j++) { x += (q() - 0.5) * 0.3; y += 0.09; ctx.lineTo(x, y); } ctx.stroke(); }
          if (mv.n) { ctx.fillStyle = '#3E7FB0'; rr(ctx, (p.x0 + p.x1) / 2 - 0.32, p.y + 0.22, 0.64, 0.32, 0.16); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = '700 0.24px ' + FD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(mv.n + '/' + (p.need || 3), (p.x0 + p.x1) / 2, p.y + 0.39); } }
        else { const u = (RT - mv.roto) / 0.9; if (u < 1) { const q = rng(7); for (let k = 0; k < 14; k++) { const x = p.x0 + q() * L, y = p.y + u * u * 4 + q() * 0.2, a = q() * 6 + u * 5; ctx.save(); ctx.globalAlpha = 1 - u; ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = k % 2 ? '#E6F7FF' : '#9FD4EF'; ctx.beginPath(); ctx.moveTo(-0.12, 0); ctx.lineTo(0, -0.09); ctx.lineTo(0.13, 0.04); ctx.closePath(); ctx.fill(); ctx.restore(); } } }
        ctx.restore(); continue; }
    }
  }

  // SALIDAS DISTINTAS (Jose 9 dic: «comienzos y finales distintos en cada recorrido»): cada mundo empieza en SU recipiente.
  // El suelo es la compuerta: al dar la salida se abre en dos hojas hacia abajo. dibujo: salida
  function drawSalida(ctx, tr, race, RT) { const pen = tr.piezas.find((q) => q.t === 'salida'), e = pen.estilo; if (!e) return; const x0 = pen.x0, x1 = pen.x1, w = x1 - x0, cx = (x0 + x1) / 2, y = pen.y, top = y - 1.75;
    const abierta = race && !race.gate, u = abierta ? clamp(race.t / 0.35, 0, 1) : 0;
    ctx.save();
    if (e === 'nube') { for (let i = 0; i < 7; i++) { const bx = x0 + (i + 0.5) * w / 7; ctx.fillStyle = gradV(ctx, y - 0.2, y + 0.5, '#FFFFFF', '#D6EAF8'); ctx.beginPath(); ctx.arc(bx - u * (bx < cx ? 0.6 : -0.6), y + 0.18 + u * 0.4, 0.42, Math.PI, 0); ctx.fill(); } }
    else if (e === 'tarro') { ctx.fillStyle = 'rgba(255,255,255,.28)'; rr(ctx, x0 - 0.1, top, w + 0.2, 1.9, 0.35); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.08; rr(ctx, x0 - 0.1, top, w + 0.2, 1.9, 0.35); ctx.stroke(); ctx.fillStyle = gradV(ctx, top - 0.35, top, '#FF8FC0', '#D0457F'); rr(ctx, x0 - 0.25, top - 0.35, w + 0.5, 0.38, 0.12); ctx.fill(); ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x0 + 0.2 + i * (w - 0.4) / 5, top - 0.16, 0.06, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#FFFFFF'; rr(ctx, cx - 0.9, top + 0.5, 1.8, 0.45, 0.2); ctx.fill(); ctx.fillStyle = '#D0457F'; ctx.font = '700 0.28px ' + FD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', cx, top + 0.73); }
    else if (e === 'caja') { ctx.fillStyle = gradV(ctx, top, y, 'rgba(150,170,190,.55)', 'rgba(90,110,130,.55)'); rr(ctx, x0 - 0.1, top, w + 0.2, 1.95, 0.2); ctx.fill(); ctx.strokeStyle = '#5A6A80'; ctx.lineWidth = 0.1; rr(ctx, x0 - 0.1, top, w + 0.2, 1.95, 0.2); ctx.stroke(); for (const xx of [x0 + 0.25, x1 - 0.25]) for (const yy of [top + 0.25, y - 0.2]) { ctx.fillStyle = '#C9D3DE'; ctx.beginPath(); ctx.arc(xx, yy, 0.07, 0, TAU); ctx.fill(); }
      ctx.save(); ctx.translate(x1 - 0.7, top + 0.55); ctx.rotate(RT * 0.8); ctx.fillStyle = gradV(ctx, -0.3, 0.3, '#F2D06B', '#B88A1A'); ctx.beginPath(); ctx.arc(0, 0, 0.3, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7A5A00'; ctx.lineWidth = 0.03; for (let a = 0; a < TAU; a += TAU / 10) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 0.2, Math.sin(a) * 0.2); ctx.lineTo(Math.cos(a) * 0.28, Math.sin(a) * 0.28); ctx.stroke(); } ctx.restore(); }
    else if (e === 'iglu') { ctx.fillStyle = 'rgba(235,248,255,.6)'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0, top + 0.9); ctx.quadraticCurveTo(cx, top - 1.1, x1, top + 0.9); ctx.lineTo(x1, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(150,200,230,.8)'; ctx.lineWidth = 0.04; for (let k2 = 1; k2 < 4; k2++) { const yy = top + 0.9 - 0.25 + k2 * 0.42; ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke(); } }
    else if (e === 'roca') { ctx.fillStyle = gradV(ctx, top, y + 0.3, 'rgba(90,60,55,.55)', 'rgba(50,30,28,.75)'); ctx.beginPath(); ctx.moveTo(x0 - 0.1, y + 0.2); for (let i = 0; i <= 10; i++) ctx.lineTo(x0 + i * w / 10, top + 0.2 + (i % 2) * 0.25); ctx.lineTo(x1 + 0.1, y + 0.2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = `rgba(255,140,50,${0.5 + 0.3 * Math.sin(RT * 3)})`; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.moveTo(x0 + 0.4, y - 0.1); ctx.lineTo(x0 + 1.2, y - 0.5); ctx.lineTo(x0 + 1.8, y - 0.3); ctx.moveTo(x1 - 0.5, y - 0.15); ctx.lineTo(x1 - 1.3, y - 0.6); ctx.stroke(); }
    else if (e === 'juguetes') { const cs = ['#FF6B6B', '#FFD84D', '#4FC3FF', '#4CD97B']; for (let i = 0; i < 8; i++) { ctx.fillStyle = cs[i % 4]; ctx.globalAlpha = 0.55; ctx.fillRect(x0 - 0.1 + i * (w + 0.2) / 8, top, (w + 0.2) / 8, 1.95); } ctx.globalAlpha = 1; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.1; rr(ctx, x0 - 0.1, top, w + 0.2, 1.95, 0.15); ctx.stroke();
      ctx.save(); ctx.translate(x0 - 0.1, top); ctx.rotate(-0.35 - u * 0.4); ctx.fillStyle = gradV(ctx, -0.3, 0, '#FF8A5C', '#E0562F'); rr(ctx, 0, -0.3, w + 0.2, 0.3, 0.1); ctx.fill(); ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 5; i++) star(ctx, 0.6 + i * (w - 0.8) / 4, -0.15, 0.08); ctx.restore(); }
    else if (e === 'rama') { ctx.fillStyle = '#4FA84A'; for (let i = 0; i < 9; i++) { ctx.save(); ctx.translate(x0 + i * w / 8, top + 0.1 + (i % 2) * 0.15); ctx.rotate((i % 2 ? 0.5 : -0.5)); ctx.beginPath(); ctx.ellipse(0, 0, 0.42, 0.16, 0, 0, TAU); ctx.fill(); ctx.restore(); } }
    else if (e === 'barril') { ctx.fillStyle = gradV(ctx, top, y, 'rgba(170,110,60,.55)', 'rgba(110,70,35,.6)'); rr(ctx, x0 - 0.1, top, w + 0.2, 1.95, 0.5); ctx.fill(); ctx.strokeStyle = '#4A5260'; ctx.lineWidth = 0.12; for (const yy of [top + 0.35, y - 0.35]) { ctx.beginPath(); ctx.moveTo(x0 - 0.1, yy); ctx.lineTo(x1 + 0.1, yy); ctx.stroke(); } ctx.strokeStyle = 'rgba(70,40,20,.35)'; ctx.lineWidth = 0.03; for (let i = 1; i < 9; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * w / 9, top + 0.05); ctx.lineTo(x0 + i * w / 9, y - 0.05); ctx.stroke(); } }
    else if (e === 'capsula') { ctx.fillStyle = gradV(ctx, top, y, 'rgba(230,236,245,.45)', 'rgba(150,165,190,.55)'); rr(ctx, x0 - 0.1, top - 0.3, w + 0.2, 2.25, 0.9); ctx.fill(); ctx.strokeStyle = '#E6ECF5'; ctx.lineWidth = 0.12; rr(ctx, x0 - 0.1, top - 0.3, w + 0.2, 2.25, 0.9); ctx.stroke(); ctx.fillStyle = '#FF4F8B'; for (const xx of [x0 + 0.35, x1 - 0.35]) { ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(RT * 4 + xx)); ctx.beginPath(); ctx.arc(xx, top, 0.08, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    else if (e === 'taquilla') { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#FF6F91'; ctx.beginPath(); ctx.moveTo(x0 - 0.1 + i * (w + 0.2) / 8, top - 0.3); ctx.lineTo(x0 - 0.1 + (i + 1) * (w + 0.2) / 8, top - 0.3); ctx.lineTo(x0 - 0.1 + (i + 1) * (w + 0.2) / 8, top + 0.1); ctx.quadraticCurveTo(x0 - 0.1 + (i + 0.5) * (w + 0.2) / 8, top + 0.32, x0 - 0.1 + i * (w + 0.2) / 8, top + 0.1); ctx.closePath(); ctx.fill(); }
      for (let i = 0; i < 9; i++) { ctx.fillStyle = ['#FFE14D', '#FFFFFF'][(i + Math.floor(RT * 3)) % 2]; ctx.beginPath(); ctx.arc(x0 + i * w / 8, top - 0.42, 0.06, 0, TAU); ctx.fill(); } }
    // suelo = compuerta (dos hojas que se abren hacia abajo)
    if (e !== 'nube' && u < 1) { const c = { tarro: ['#FFD6E7', '#D0457F'], caja: ['#C9D3DE', '#5A6A80'], iglu: ['#F2FCFF', '#8CCBEA'], roca: ['#7A5E56', '#3A2A26'], juguetes: ['#FFD84D', '#E0A800'], rama: ['#A8784C', '#6E4A2A'], barril: ['#B57A45', '#6E4A2A'], capsula: ['#E6ECF5', '#7E8CA6'], taquilla: ['#FFB0C4', '#FF6F91'] }[e] || ['#FFFFFF', '#AAAAAA'];
      for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd < 0 ? x0 : x1, y + 0.08); ctx.rotate(sd < 0 ? u * 1.4 : -u * 1.4); ctx.fillStyle = gradV(ctx, -0.1, 0.12, c[0], c[1]); rr(ctx, sd < 0 ? 0 : -w / 2, -0.1, w / 2, 0.2, 0.06); ctx.fill(); ctx.restore(); } }
    ctx.restore(); }

  /* ============================ DIBUJO: recorrido (piezas con el estilo de cada mundo) ============================ */
  function strokePath(ctx, w) { ctx.beginPath(); w.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
  function drawPeg(ctx, T, x, y, r, col, est) { const st = est || T.clavo;
    if (st === 'hielo') { ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.lineTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#7FC4EA'; ctx.lineWidth = 0.03; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r * 0.7, y); ctx.lineTo(x + r * 0.7, y); ctx.moveTo(x, y - r * 0.7); ctx.lineTo(x, y + r * 0.7); ctx.stroke(); return; }
    if (st === 'roca') { ctx.fillStyle = '#4A3632'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(x - r * 0.5, y - r * 0.3); ctx.lineTo(x, y + r * 0.1); ctx.lineTo(x + r * 0.4, y - r * 0.2); ctx.stroke(); return; }
    if (st === 'moneda') { const gg = ctx.createLinearGradient(x - r, y - r, x + r, y + r); gg.addColorStop(0, '#FFF1A8'); gg.addColorStop(1, '#D99A00'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#B07A00'; ctx.lineWidth = 0.03; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, 7); ctx.stroke(); return; }
    if (st === 'estrella') { const gg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(1, '#FFD84D'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.fillStyle = '#F2A900'; star(ctx, x, y, r * 0.6); return; }
    const gg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.1); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(0.35, col); gg.addColorStop(1, col); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(80,40,70,.25)'; ctx.lineWidth = 0.03; ctx.stroke(); }
  function drawBump(ctx, T, c, col, fl) { const [x, y] = c, r = c[2] * (fl ? 1.12 : 1), st = T.bump;
    if (st === 'hielo') { ctx.fillStyle = 'rgba(30,70,110,.2)'; ctx.beginPath(); ctx.arc(x, y + 0.05, r, 0, 7); ctx.fill(); const gg = ctx.createLinearGradient(x - r, y - r, x + r, y + r); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(1, '#8FD0F2'); ctx.fillStyle = gg; ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + 0.2; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(x - r * 0.5, y - r * 0.55, r * 0.35, r * 0.12); }
    else if (st === 'roca') { const gg = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); gg.addColorStop(0, '#7A5E56'); gg.addColorStop(1, '#3A2826'); ctx.fillStyle = gg; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9, q = 0.85 + ((i * 37) % 10) / 50; ctx.lineTo(x + Math.cos(a) * r * q, y + Math.sin(a) * r * q); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = fl ? '#FFE08A' : '#FF7A1F'; ctx.lineWidth = 0.04; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.2); ctx.lineTo(x - r * 0.1, y + r * 0.15); ctx.lineTo(x + r * 0.5, y - r * 0.1); ctx.stroke(); }
    else if (st === 'moneda') { const gg = ctx.createLinearGradient(x - r, y - r, x + r, y + r); gg.addColorStop(0, '#FFF1A8'); gg.addColorStop(1, '#D99A00'); ctx.fillStyle = '#9C6A00'; ctx.beginPath(); ctx.arc(x, y + 0.06, r, 0, 7); ctx.fill(); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFF6C2'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, 7); ctx.stroke(); ctx.fillStyle = '#FFF6C2'; star(ctx, x, y, r * 0.32); }
    else if (st === 'globo') { ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.03; ctx.beginPath(); ctx.moveTo(x, y + r); ctx.quadraticCurveTo(x + 0.12, y + r + 0.3, x, y + r + 0.5); ctx.stroke(); const gg = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(0.3, col); gg.addColorStop(1, col); ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.04, 0, 0, 7); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 0.06, y + r + 0.06); ctx.lineTo(x + 0.06, y + r + 0.06); ctx.lineTo(x, y + r - 0.02); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(90,40,70,.25)'; ctx.beginPath(); ctx.arc(x, y + 0.05, r, 0, 7); ctx.fill(); for (const dy of [-r * 0.32, r * 0.32]) { const gg = ctx.createLinearGradient(0, y + dy - r * 0.6, 0, y + dy + r * 0.6); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(0.3, col); gg.addColorStop(1, col); ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(x, y + dy, r, r * 0.58, 0, 0, 7); ctx.fill(); } ctx.fillStyle = '#FFF6E8'; ctx.fillRect(x - r * 0.92, y - r * 0.12, r * 1.84, r * 0.24); }
    if (fl) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 0.06; ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, 7); ctx.stroke(); } }
  function drawTrack(ctx, s, tr, W, Hh, k, top) { const T = DATA.TEMAS[tr.tema], y0 = top - 1.5, y1 = top + Hh / k + 1.5, vis = (a, b) => Math.max(a, b) >= y0 && Math.min(a, b) <= y1, race = s.race, RT = race ? race.T : 0, tab = [T.marco[2], T.marco[1], T.marco[0]];
    ctx.save(); ctx.translate(0, -top * k); ctx.scale(k, k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const meta = tr.piezas.find((q) => q.t === 'meta');
    if (meta && vis(meta.y - 2, meta.y + 1)) { const n = 16, cw = tr.ancho / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? T.meta : '#FFFFFF'; ctx.fillRect(i * cw, meta.y - 0.15 + j * 0.15, cw, 0.15); } }
    // zonas (dibujo: zona): CHICLE bien visible (masa rosa gruesa con hilos y burbujas) · HIELO (brillo azul encima del raíl) · VIENTO (rachas que se mueven hacia donde sopla)
    for (const q of tr.piezas) if (q.t === 'zona' && vis(q.y0, q.y1)) { const rp = tr.piezas.find((p) => (p.t === 'rampa') && Math.min(p.a[1], p.b[1]) <= q.y1 && Math.max(p.a[1], p.b[1]) >= q.y0 - 0.2), yy = rp ? (x) => rp.a[1] + (x - rp.a[0]) / (rp.b[0] - rp.a[0]) * (rp.b[1] - rp.a[1]) : () => q.y1;
      if (q.ef === 'pegajoso') { /* (14 dic) el chicle ya no va encima: ES el raíl; se pinta después de las paredes */ }
      else if (q.ef === 'hielo' && rp) { const x0 = Math.max(q.x0, Math.min(rp.a[0], rp.b[0])), x1 = Math.min(q.x1, Math.max(rp.a[0], rp.b[0])); ctx.strokeStyle = 'rgba(220,245,255,.95)'; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.moveTo(x0, yy(x0) - 0.14); ctx.lineTo(x1, yy(x1) - 0.14); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; for (let x = x0 + 0.4; x < x1; x += 0.9) star(ctx, x, yy(x) - 0.2, 0.05 + 0.03 * Math.abs(Math.sin(RT * 3 + x))); }
      else if (q.ef === 'viento') { const d = vientoDir(q, RT), n = 14; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineCap = 'round'; ctx.lineWidth = 0.05; for (let i = 0; i < n; i++) { const y = q.y0 + (i + 0.5) * (q.y1 - q.y0) / n, len = 0.6 + (i % 3) * 0.3, x = q.x0 + ((((i * 1.37 + RT * 3.2 * d) % 7) + 7) % 7); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + d * len * 0.5, y - 0.12, x + d * len, y); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,255,255,.85)'; rr(ctx, 3.1, q.y0 - 0.02, 1.4, 0.34, 0.17); ctx.fill(); ctx.fillStyle = '#2E9BE6'; ctx.beginPath(); const ax = 3.8 + d * 0.45; ctx.moveTo(ax, q.y0 + 0.15); ctx.lineTo(ax - d * 0.22, q.y0 + 0.03); ctx.lineTo(ax - d * 0.22, q.y0 + 0.27); ctx.closePath(); ctx.fill(); ctx.fillRect(3.8 - d * 0.4 - (d < 0 ? 0.45 : 0), q.y0 + 0.11, 0.45, 0.08); } }
    // paredes: marco y raíles del color del mundo; goma elástica; cinta transportadora
    for (const q of tr.piezas) { const o = PIEZAS[q.t](q); if (!o.walls) continue; const isM = q.t === 'marco', isG = q.t === 'goma';
      for (const w of o.walls) { const ys = w.map((p) => p[1]); if (!vis(Math.min(...ys), Math.max(...ys))) continue;
        if (isM) { if (w[0][0] === w[1][0]) { const xx = w[0][0], gx = ctx.createLinearGradient(xx < 3 ? -0.5 : xx, 0, xx < 3 ? xx : 8.1, 0); gx.addColorStop(0, T.marco[xx < 3 ? 2 : 1]); gx.addColorStop(1, T.marco[xx < 3 ? 1 : 2]); ctx.fillStyle = gx; ctx.fillRect(xx < 3 ? -0.5 : xx, Math.max(y0, Math.min(w[0][1], w[1][1])), xx < 3 ? xx + 0.5 : 8.1 - xx, Math.min(y1, Math.max(w[0][1], w[1][1])) - Math.max(y0, Math.min(w[0][1], w[1][1]))); } ctx.strokeStyle = T.marco[2]; ctx.lineWidth = 0.38; strokePath(ctx, w); ctx.strokeStyle = T.marco[1]; ctx.lineWidth = 0.3; strokePath(ctx, w); ctx.strokeStyle = T.marco[0]; ctx.lineWidth = 0.1; ctx.setLineDash([0.3, 0.22]); strokePath(ctx, w); ctx.setLineDash([]); continue; }
        if (isG) { const fl = race && race.bumpG && race.bumpG[q.a[1]] && RT - race.bumpG[q.a[1]] < 0.2, nv = q.estilo === 'nieve'; ctx.strokeStyle = nv ? '#9FC8E6' : '#FFFFFF'; ctx.lineWidth = 0.28; strokePath(ctx, w); ctx.strokeStyle = nv ? (fl ? '#FFFFFF' : '#EAF6FF') : (fl ? '#FFF6A0' : '#FF5E7E'); ctx.lineWidth = 0.2; strokePath(ctx, w); if (!nv) { ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.2; ctx.lineCap = 'butt'; ctx.setLineDash([0.14, 0.14]); strokePath(ctx, w); ctx.setLineDash([]); ctx.lineCap = 'round'; } continue; }
        // (14 dic) escaleras con estilo: bloques de juguete, columnas de basalto, montaña rusa con pilares
        if (q.t === 'linea' && q.estilo && vis(Math.min(...ys) - 1, Math.max(...ys) + 3)) { const P2 = w, cs = ['#FF6B6B', '#FFD84D', '#4FC3FF', '#4CD97B', '#B89BFF'];
          if (q.estilo === 'bloques' || q.estilo === 'basalto') for (let i = 0; i + 1 < P2.length; i++) { const [ax, ay] = P2[i], [bx, by] = P2[i + 1]; if (Math.abs(by - ay) > 0.3) continue; const x0 = Math.min(ax, bx), ww = Math.abs(bx - ax), yt = Math.max(ay, by) + 0.08;
            if (q.estilo === 'bloques') { const c = cs[i % 5]; ctx.fillStyle = gradV(ctx, yt, yt + 0.5, lerpC(c, '#FFFFFF', 0.25), c); rr(ctx, x0 + 0.03, yt, ww - 0.06, 0.5, 0.06); ctx.fill(); ctx.fillStyle = lerpC(c, '#FFFFFF', 0.45); for (const f of [0.3, 0.7]) { ctx.beginPath(); ctx.arc(x0 + ww * f, yt - 0.02, 0.07, Math.PI, 0); ctx.fill(); } }
            else { ctx.fillStyle = gradV(ctx, yt, yt + 1.2, '#4A3632', '#22161A'); ctx.beginPath(); ctx.moveTo(x0 + 0.05, yt); ctx.lineTo(x0 + ww - 0.05, yt); ctx.lineTo(x0 + ww - 0.12, yt + 1.2); ctx.lineTo(x0 + 0.12, yt + 1.2); ctx.closePath(); ctx.fill(); ctx.strokeStyle = `rgba(255,122,31,${0.5 + 0.3 * Math.sin(RT * 2 + i)})`; ctx.lineWidth = 0.035; ctx.beginPath(); ctx.moveTo(x0 + ww * 0.35, yt + 0.1); ctx.lineTo(x0 + ww * 0.45, yt + 0.6); ctx.lineTo(x0 + ww * 0.4, yt + 1.1); ctx.stroke(); } }
          if (q.estilo === 'rusa') { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.06; for (let i = 1; i + 1 < P2.length; i++) { const [px, py] = P2[i]; ctx.beginPath(); ctx.moveTo(px, py + 0.12); ctx.lineTo(px, py + 1.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(px - 0.25, py + 1.4); ctx.lineTo(px + 0.25, py + 1.4); ctx.stroke(); } } }
        if (q.t === 'cinta') { const cs = q.estilo === 'chocolate' ? ['#4A2414', '#7A4428', '#B8784A'] : q.estilo === 'lava' ? ['#3A1A10', '#C2452D', '#FFD08A'] : ['#2C3A55', '#47587A', '#F2B705']; ctx.strokeStyle = cs[0]; ctx.lineWidth = 0.34; strokePath(ctx, w); ctx.strokeStyle = cs[1]; ctx.lineWidth = 0.24; strokePath(ctx, w); ctx.strokeStyle = cs[2]; ctx.lineWidth = 0.08; ctx.setLineDash([0.18, 0.22]); ctx.lineDashOffset = -RT * q.v * (q.b[0] > q.a[0] ? 1 : 1); strokePath(ctx, w); ctx.setLineDash([]); ctx.lineDashOffset = 0;
          for (const p of w) { ctx.fillStyle = '#C9D6E6'; ctx.beginPath(); ctx.arc(p[0], p[1], 0.15, 0, 7); ctx.fill(); ctx.fillStyle = '#47587A'; ctx.beginPath(); ctx.arc(p[0], p[1], 0.05, 0, 7); ctx.fill(); } continue; }
        ctx.strokeStyle = T.rail[2]; ctx.lineWidth = 0.28; ctx.save(); ctx.translate(0, 0.05); strokePath(ctx, w); ctx.restore();
        ctx.strokeStyle = T.rail[1]; ctx.lineWidth = 0.24; strokePath(ctx, w);
        ctx.strokeStyle = T.raya; ctx.lineWidth = 0.13; ctx.lineCap = 'butt'; ctx.setLineDash([0.16, 0.2]); strokePath(ctx, w); ctx.setLineDash([]); ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.05; ctx.save(); ctx.translate(0, -0.06); strokePath(ctx, w); ctx.restore(); } }
    // CHICLE (Jose 9 dic): en ese tramo la propia barra ES de chicle (rosa, gruesa, con brillo, hilos que cuelgan y burbujas); dibujo: zona
    for (const q of tr.piezas) if (q.t === 'zona' && q.ef === 'pegajoso' && vis(q.y0, q.y1)) { const rp = tr.piezas.find((p) => p.t === 'rampa' && Math.min(p.a[1], p.b[1]) <= q.y1 && Math.max(p.a[1], p.b[1]) >= q.y0 - 0.2); if (!rp) continue;
      const yy = (x) => rp.a[1] + (x - rp.a[0]) / (rp.b[0] - rp.a[0]) * (rp.b[1] - rp.a[1]), x0 = Math.max(q.x0, Math.min(rp.a[0], rp.b[0])), x1 = Math.min(q.x1, Math.max(rp.a[0], rp.b[0]));
      ctx.lineCap = 'round'; ctx.strokeStyle = '#B8306F'; ctx.lineWidth = 0.42; strokePath(ctx, [[x0, yy(x0) + 0.04], [x1, yy(x1) + 0.04]]);
      ctx.strokeStyle = '#F06BAE'; ctx.lineWidth = 0.36; strokePath(ctx, [[x0, yy(x0)], [x1, yy(x1)]]);
      ctx.strokeStyle = '#FFA6D0'; ctx.lineWidth = 0.13; strokePath(ctx, [[x0 + 0.05, yy(x0 + 0.05) - 0.08], [x1 - 0.05, yy(x1 - 0.05) - 0.08]]);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.04; strokePath(ctx, [[x0 + 0.15, yy(x0 + 0.15) - 0.12], [x0 + (x1 - x0) * 0.45, yy(x0 + (x1 - x0) * 0.45) - 0.12]]);
      ctx.strokeStyle = '#E0559C'; ctx.lineWidth = 0.05; for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.5) { const L = 0.25 + 0.25 * Math.abs(Math.sin(x * 3.1)) + 0.06 * Math.sin(RT * 2 + x); ctx.beginPath(); ctx.moveTo(x, yy(x) + 0.12); ctx.quadraticCurveTo(x + 0.04, yy(x) + 0.12 + L * 0.6, x - 0.01, yy(x) + 0.12 + L); ctx.stroke(); ctx.fillStyle = '#E0559C'; ctx.beginPath(); ctx.arc(x - 0.01, yy(x) + 0.14 + L, 0.045, 0, TAU); ctx.fill(); }
      for (let x = x0 + 0.5; x < x1 - 0.2; x += 1.1) { const u = ((RT * 0.5 + x * 0.37) % 1), r = 0.05 + u * 0.16; ctx.fillStyle = `rgba(255,190,225,${0.85 * (1 - u * u)})`; ctx.beginPath(); ctx.arc(x, yy(x) - 0.18 - r, r, 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - u)})`; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.arc(x - r * 0.3, yy(x) - 0.18 - r * 1.3, r * 0.4, 3.6, 4.8); ctx.stroke(); } }
    // clavos, rebotadores y nubes saltarinas
    for (const q of tr.piezas) { const o = PIEZAS[q.t](q); if (!o.circles) continue;
      o.circles.forEach((c, i) => { if (o.globo || !vis(c[1] - 1, c[1] + 1)) return; const col = T.dulces[(i + Math.round(c[1] * 3)) % T.dulces.length], bm = o.bump && race && race.bumps.find((b) => b.x === c[0] && b.y === c[1]), fl = bm && RT - bm.hit < 0.18;
        if (o.nube) { const sq = bm ? Math.max(0, 1 - (RT - bm.hit) / 0.25) : 0, im = mascotaImg('tiny'), M = root.TQ_MASCOTAS && root.TQ_MASCOTAS.tiny; ctx.save(); ctx.translate(c[0], c[1] + c[2] * 0.9); ctx.scale(1 + sq * 0.14, 1 - sq * 0.2); // Tiny de verdad (la del logo): las nubes que NO hacen nada van sin cara
          if (im && im.complete && im.naturalWidth) { const w2 = c[2] * 2.5, h2 = w2 * M.h / M.w; ctx.drawImage(im, -w2 / 2, -h2, w2, h2); } else { cloud(ctx, 0, 0, c[2] * 2.5, c[2] * 1.5, '#FFFFFF', '#CFE4F7'); face(ctx, 0, -c[2] * 0.62, c[2] * 1.3); } ctx.restore(); return; }
        if (o.bump) { drawBump(ctx, T, c, col, fl); return; }
        drawPeg(ctx, T, c[0], c[1], c[2], col, q.estilo); }); }
    // piezas que se mueven: se dibujan desde su cuerpo físico (lo que se ve = lo que choca), con los colores del mundo
    if (race) for (const mv of race.movers) { const p = mv.p, b = mv.b; if (NUEVAS.includes(p.t)) continue; const pos = b.getPosition(), a = b.getAngle(); if (!vis(pos.y - 2.5, pos.y + 2.5)) continue;
      if (p.t === 'esclusa') { /* dibujo: esclusa */ for (const d of mv.doors) { const dp = d.b.getPosition(); ctx.save(); ctx.translate(dp.x, dp.y); ctx.rotate(d.b.getAngle()); if (p.estilo === 'chocolate') { ctx.fillStyle = '#4A2414'; rr(ctx, 0, -0.13, d.L, 0.26, 0.06); ctx.fill(); ctx.fillStyle = '#7A4428'; for (let x = 0.04; x < d.L - 0.1; x += 0.42) { rr(ctx, x, -0.11, 0.38, 0.2, 0.05); ctx.fill(); } } else if (p.estilo === 'airlock') { ctx.fillStyle = gradV(ctx, -0.14, 0.14, '#E6ECF5', '#8796B0'); rr(ctx, 0, -0.14, d.L, 0.28, 0.06); ctx.fill(); ctx.save(); rr(ctx, 0.05, -0.06, d.L - 0.1, 0.12, 0.03); ctx.clip(); for (let x = -0.2; x < d.L; x += 0.3) { ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.moveTo(x, 0.08); ctx.lineTo(x + 0.15, 0.08); ctx.lineTo(x + 0.3, -0.08); ctx.lineTo(x + 0.15, -0.08); ctx.fill(); ctx.fillStyle = '#22324F'; ctx.beginPath(); ctx.moveTo(x + 0.15, 0.08); ctx.lineTo(x + 0.3, 0.08); ctx.lineTo(x + 0.45, -0.08); ctx.lineTo(x + 0.3, -0.08); ctx.fill(); } ctx.restore(); ctx.fillStyle = mv.n ? '#FF4F8B' : '#4CD97B'; ctx.beginPath(); ctx.arc(d.L - 0.15, -0.2, 0.07, 0, 7); ctx.fill(); } else if (p.estilo === 'hielo') { ctx.fillStyle = 'rgba(190,232,252,.95)'; rr(ctx, 0, -0.13, d.L, 0.26, 0.05); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.03; ctx.beginPath(); for (let x = 0.3; x < d.L; x += 0.7) { ctx.moveTo(x, -0.1); ctx.lineTo(x + 0.15, 0.02); ctx.lineTo(x + 0.05, 0.1); } ctx.stroke(); } else { ctx.fillStyle = tab[0]; rr(ctx, 0, -0.11, d.L, 0.22, 0.08); ctx.fill(); ctx.fillStyle = tab[1]; rr(ctx, 0.03, -0.1, d.L - 0.06, 0.15, 0.06); ctx.fill(); } ctx.restore(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(dp.x, dp.y, 0.13, 0, 7); ctx.fill(); ctx.fillStyle = T.rail[1]; ctx.beginPath(); ctx.arc(dp.x, dp.y, 0.06, 0, 7); ctx.fill(); }
        continue; }
      ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(a);
      if (p.t === 'molino' && p.estilo === 'copo') { // dibujo: molino (copo de nieve)
        ctx.strokeStyle = '#FFFFFF'; ctx.lineCap = 'round'; for (let i = 0; i < p.n; i++) { ctx.save(); ctx.rotate(i * TAU / p.n); ctx.lineWidth = 0.16; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.r, 0); ctx.stroke(); ctx.lineWidth = 0.08; for (const f of [0.45, 0.72]) { ctx.beginPath(); ctx.moveTo(p.r * f, 0); ctx.lineTo(p.r * f + 0.2, -0.2); ctx.moveTo(p.r * f, 0); ctx.lineTo(p.r * f + 0.2, 0.2); ctx.stroke(); } ctx.restore(); } ctx.fillStyle = '#BFE8FC'; ctx.beginPath(); ctx.arc(0, 0, 0.24, 0, 7); ctx.fill(); }
      else if (p.t === 'molino' && p.estilo === 'molinillo') { for (let i = 0; i < p.n; i++) { ctx.save(); ctx.rotate(i * TAU / p.n); ctx.fillStyle = T.dulces[i % T.dulces.length]; ctx.beginPath(); ctx.moveTo(0.1, 0); ctx.lineTo(p.r, -0.08); ctx.quadraticCurveTo(p.r * 0.75, -0.55, 0.25, -0.12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.05; ctx.stroke(); ctx.restore(); } ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 0.22, 0, 7); ctx.fill(); ctx.fillStyle = '#FFD84D'; ctx.beginPath(); ctx.arc(0, 0, 0.1, 0, 7); ctx.fill(); }
      else if (p.t === 'molino') { for (let i = 0; i < p.n; i++) { const aa = i * TAU / p.n; ctx.save(); ctx.rotate(aa); ctx.fillStyle = T.rail[2]; rr(ctx, 0, -0.09, p.r + 0.02, 0.18, 0.09); ctx.fill(); ctx.fillStyle = '#FFFFFF'; rr(ctx, 0, -0.07, p.r, 0.14, 0.07); ctx.fill(); ctx.fillStyle = T.rail[1]; for (let x = 0.15; x < p.r; x += 0.24) { ctx.beginPath(); ctx.moveTo(x, -0.07); ctx.lineTo(x + 0.1, -0.07); ctx.lineTo(x + 0.02, 0.07); ctx.lineTo(x - 0.08, 0.07); ctx.closePath(); ctx.fill(); } ctx.restore(); }
        const r = 0.34, gg = ctx.createRadialGradient(-0.1, -0.1, 0, 0, 0, r); gg.addColorStop(0, '#FFFFFF'); gg.addColorStop(1, T.rail[1]); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 0.07; ctx.beginPath(); for (let t2 = 0; t2 < 12; t2 += 0.3) ctx.lineTo(Math.cos(t2) * r * t2 / 12.5, Math.sin(t2) * r * t2 / 12.5); ctx.stroke(); }
      else if (p.t === 'subebaja' && p.estilo === 'tablon') { /* dibujo: subebaja (tablón pirata con clavos) */ ctx.fillStyle = gradV(ctx, -0.12, 0.12, '#D9A066', '#8A5530'); rr(ctx, -p.l / 2, -0.12, p.l, 0.24, 0.04); ctx.fill(); ctx.strokeStyle = 'rgba(90,52,24,.55)'; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-p.l / 2 + 0.1, 0.02); ctx.lineTo(p.l / 2 - 0.1, -0.02); ctx.stroke(); ctx.fillStyle = '#5A3418'; for (const x of [-p.l / 2 + 0.12, p.l / 2 - 0.12]) for (const y of [-0.06, 0.06]) { ctx.beginPath(); ctx.arc(x, y, 0.025, 0, TAU); ctx.fill(); } }
      else if (p.t === 'subebaja') { /* dibujo: subebaja */ ctx.fillStyle = tab[0]; rr(ctx, -p.l / 2, -0.11, p.l, 0.22, 0.06); ctx.fill(); ctx.fillStyle = tab[1]; rr(ctx, -p.l / 2 + 0.03, -0.1, p.l - 0.06, 0.16, 0.05); ctx.fill(); ctx.strokeStyle = tab[0]; ctx.lineWidth = 0.025; for (let x = -p.l / 2 + p.l / 5; x < p.l / 2 - 0.01; x += p.l / 5) { ctx.beginPath(); ctx.moveTo(x, -0.1); ctx.lineTo(x, 0.06); ctx.stroke(); } }
      else if (p.t === 'trampilla') { // dibujo: trampilla
        const L = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]); if (p.estilo === 'escotilla') { ctx.fillStyle = gradV(ctx, -0.14, 0.14, '#D9A066', '#8A5530'); rr(ctx, 0, -0.14, L, 0.28, 0.05); ctx.fill(); ctx.strokeStyle = 'rgba(90,52,24,.6)'; ctx.lineWidth = 0.02; for (let x = 0.3; x < L; x += 0.3) { ctx.beginPath(); ctx.moveTo(x, -0.13); ctx.lineTo(x, 0.13); ctx.stroke(); } ctx.fillStyle = '#4A5260'; for (const x of [0.25, L - 0.35]) { rr(ctx, x, -0.15, 0.1, 0.3, 0.02); ctx.fill(); } ctx.fillStyle = '#C9A24A'; ctx.beginPath(); ctx.arc(L * 0.55, 0, 0.07, 0, 7); ctx.fill(); } else if (p.estilo === 'caja') { ctx.fillStyle = '#2E7A5A'; rr(ctx, 0, -0.14, L, 0.28, 0.06); ctx.fill(); ctx.fillStyle = '#F2B705'; for (let x = 0.2; x < L - 0.2; x += 0.5) { ctx.beginPath(); ctx.arc(x, 0, 0.08, 0, 7); ctx.fill(); } } else { ctx.fillStyle = tab[0]; rr(ctx, 0, -0.1, L, 0.2, 0.07); ctx.fill(); ctx.fillStyle = tab[1]; rr(ctx, 0.03, -0.09, L - 0.06, 0.13, 0.05); ctx.fill(); } }
      else if (p.t === 'pendulo' && p.estilo === 'liana') { /* dibujo: pendulo (liana de la selva con racimo de cocos) */ ctx.strokeStyle = '#3E8A3A'; ctx.lineWidth = 0.09; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); for (let y = 0; y <= p.l; y += 0.2) ctx.lineTo(Math.sin(y * 5) * 0.05, y); ctx.stroke();
        ctx.fillStyle = '#5FBF4F'; for (let y = 0.3; y < p.l - 0.2; y += 0.45) { ctx.save(); ctx.translate(0, y); ctx.rotate(y % 0.9 < 0.45 ? 0.7 : -0.7); ctx.beginPath(); ctx.ellipse(0.14, 0, 0.16, 0.06, 0, 0, TAU); ctx.fill(); ctx.restore(); }
        for (const [dx, dy] of [[-0.18, 0.02], [0.18, 0.02], [0, 0.22], [0, -0.16]]) { const gg = ctx.createRadialGradient(dx - 0.06, p.l + dy - 0.07, 0.02, dx, p.l + dy, 0.24); gg.addColorStop(0, '#B07A4A'); gg.addColorStop(1, '#5A3A20'); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(dx, p.l + dy, 0.22, 0, TAU); ctx.fill(); }
        ctx.fillStyle = '#FF6F91'; ctx.beginPath(); ctx.arc(0.05, p.l - 0.05, 0.1, 0, TAU); ctx.fill(); ctx.fillStyle = '#FFE14D'; ctx.beginPath(); ctx.arc(0.05, p.l - 0.05, 0.04, 0, TAU); ctx.fill(); }
      else if (p.t === 'pendulo') { /* dibujo: pendulo */ ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = T.rail[2]; ctx.lineWidth = 0.025; ctx.fillRect(-0.05, 0, 0.1, p.l); ctx.strokeRect(-0.05, 0, 0.1, p.l); const r = 0.42;
        ctx.fillStyle = T.rail[2]; ctx.beginPath(); ctx.arc(0, p.l, r + 0.05, 0, 7); ctx.fill(); for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : T.rail[1]; ctx.beginPath(); ctx.moveTo(0, p.l); ctx.arc(0, p.l, r, i * TAU / 8, (i + 1) * TAU / 8); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = '#FFE14D'; ctx.beginPath(); ctx.arc(0, p.l, 0.1, 0, 7); ctx.fill(); }
      ctx.restore();
      if (p.t === 'subebaja') { ctx.fillStyle = tab[1]; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 0.22, p.y + 0.42); ctx.lineTo(p.x + 0.22, p.y + 0.42); ctx.closePath(); ctx.fill(); }
      if (p.t === 'pendulo' || p.t === 'subebaja' || p.t === 'trampilla') { const hx = p.t === 'trampilla' ? p.a[0] : p.x, hy = p.t === 'trampilla' ? p.a[1] : p.y; ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(hx, hy, 0.12, 0, 7); ctx.fill(); ctx.fillStyle = T.rail[1]; ctx.beginPath(); ctx.arc(hx, hy, 0.06, 0, 7); ctx.fill(); } }
    // dibujo: geiser — boca de roca con brillo que crece y chorro de lava cuando sopla
    for (const q of tr.piezas) if (q.t === 'geiser' && vis(q.y - 3, q.y + 1)) { const on = race && geiserOn(q, RT), u = race ? (((RT + (q.fase || 0)) % q.P) + q.P) % q.P / q.P : 0;
      ctx.fillStyle = '#3A2420'; rr(ctx, q.x - 0.42, q.y - 0.08, 0.84, 0.2, 0.08); ctx.fill(); ctx.fillStyle = `rgba(255,${on ? 210 : 120},60,${on ? 0.95 : 0.25 + u * 0.5})`; rr(ctx, q.x - 0.28, q.y - 0.06, 0.56, 0.1, 0.05); ctx.fill();
      if (on) { const gg = ctx.createLinearGradient(0, q.y - q.h, 0, q.y); gg.addColorStop(0, 'rgba(255,240,170,0)'); gg.addColorStop(0.4, 'rgba(255,170,60,.65)'); gg.addColorStop(1, 'rgba(255,90,30,.9)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(q.x - 0.28, q.y - 0.05); ctx.quadraticCurveTo(q.x - q.w * 0.35, q.y - q.h * 0.6, q.x - 0.1, q.y - q.h); ctx.lineTo(q.x + 0.1, q.y - q.h); ctx.quadraticCurveTo(q.x + q.w * 0.35, q.y - q.h * 0.6, q.x + 0.28, q.y - 0.05); ctx.closePath(); ctx.fill(); } }
    // dibujo: hucha — Savy (o una nube grande de Tiny) se traga las canicas por arriba y las suelta por abajo
    // dibujo: hucha estilo crater — BOCA DE LAVA: se traga la canica, burbujea y la ESCUPE hacia arriba
    for (const q of tr.piezas) if (q.t === 'hucha' && q.estilo === 'crater' && vis(q.y - 1, q.y + 1)) { const dentro = race ? race.mar.filter((m) => m.held && m.held.lanza && Math.abs(m.held.out[1] - q.out[1]) < 0.01).length : 0, pul = 0.5 + 0.5 * Math.sin(RT * 6);
      const gg = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, 0.7); gg.addColorStop(0, '#FFF0A0'); gg.addColorStop(0.45, '#FF8A1F'); gg.addColorStop(1, 'rgba(224,64,31,0)'); ctx.fillStyle = gg; ctx.beginPath(); ctx.ellipse(q.x, q.y + 0.1, 0.75, 0.42 + pul * 0.08 * (dentro ? 1 : 0.3), 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#FFE08A'; for (let j = 0; j < 4; j++) { const u = ((RT * (dentro ? 1.6 : 0.7) + j / 4) % 1); ctx.globalAlpha = 1 - u; ctx.beginPath(); ctx.arc(q.x + Math.sin(j * 2.1) * 0.3, q.y + 0.1 - u * 0.5, 0.05 + u * 0.05, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      const e = race && race.erup && Math.abs(race.erup.y - q.out[1]) < 0.01 ? Math.max(0, 1 - (RT - race.erup.t) / 0.45) : 0; if (e) { ctx.fillStyle = `rgba(255,150,40,${0.8 * e})`; ctx.beginPath(); ctx.moveTo(q.x - 0.3, q.y); ctx.lineTo(q.x - 0.08, q.y - 2.4 * (1 - e * 0.4)); ctx.lineTo(q.x + 0.08, q.y - 2.4 * (1 - e * 0.4)); ctx.lineTo(q.x + 0.3, q.y); ctx.fill(); }
      if (dentro) { ctx.fillStyle = '#E0401F'; rr(ctx, q.x + 0.55, q.y - 0.55, 0.5, 0.36, 0.18); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = '700 0.26px ' + FD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(dentro), q.x + 0.8, q.y - 0.37); } }
    for (const q of tr.piezas) if (q.t === 'hucha' && q.estilo !== 'crater' && vis(q.y - 1, q.out[1] + 1)) { const nube = q.estilo === 'nube', im = mascotaImg(nube ? 'tiny' : 'savy'), M = root.TQ_MASCOTAS && root.TQ_MASCOTAS[nube ? 'tiny' : 'savy'], dentro = race ? race.mar.filter((m) => m.held && Math.abs(m.held.out[1] - q.out[1]) < 0.01).length : 0, sh = dentro ? Math.sin(RT * 30) * 0.04 : 0, gulp = race && q.got ? Math.max(0, 1 - (RT - q.got) / 0.25) : 0;
      const h2 = clamp(Math.abs(q.out[1] - q.y) - 0.1, 1.2, 2.6), w2 = M ? h2 * M.w / M.h : h2; /* 9 dic: Savy salió boca abajo y grande (out por encima de y tras mover el recorrido): alto siempre positivo y con tope */ ctx.save(); ctx.translate(q.x + sh, q.y + 0.05 + h2); ctx.scale(1 + gulp * 0.08, 1 - gulp * 0.06); if (im && im.complete && im.naturalWidth) ctx.drawImage(im, -w2 / 2, -h2, w2, h2); ctx.restore();
      if (dentro) { ctx.fillStyle = '#FF7A45'; rr(ctx, q.x + w2 * 0.28, q.y + 0.1, 0.5, 0.36, 0.18); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.font = '700 0.26px ' + FD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(dentro), q.x + w2 * 0.28 + 0.25, q.y + 0.29); } }
    drawNuevas(ctx, tr, race, RT, vis, T);
    if (vis(-1, 3)) drawSalida(ctx, tr, race, RT);
    if (race && race.gate && !tr.piezas.find((q) => q.t === 'salida').estilo) { const pen = tr.piezas.find((q) => q.t === 'salida'); ctx.strokeStyle = '#FF8A3D'; ctx.lineWidth = 0.16; ctx.setLineDash([0.4, 0.25]); strokePath(ctx, [[pen.x0, pen.y + 0.08], [pen.x1, pen.y + 0.08]]); ctx.setLineDash([]); }
    ctx.restore();
  }
  /* 9.0 F8: en pantallas anchas (iPad tumbado) el recorrido no se estira: va centrado y se ve igual de alto; S = zona segura */
  const SAFE = () => root.TQ_SAFE || { t: 0, r: 0, b: 0, l: 0 }, kOf = (W, Hh, tr) => Math.min(W / tr.ancho, Hh / (tr.ancho * 1.3));
  function drawScene(ctx, s, tr, W, Hh) { const k = kOf(W, Hh, tr), top = s.cam - SAFE().t / k, dx = (W - tr.ancho * k) / 2;
    drawBackdrop(ctx, s, tr, W, Hh, k, top); ctx.save(); ctx.translate(dx, 0); s.dx = dx;
    for (const q of tr.piezas) if (q.t === 'cartel') drawCartel(ctx, q, k, top, Hh);
    if (s.phase === 'menu') { ctx.restore(); return { k }; } // menú: el paisaje del juego, sin el recorrido detrás de la tarjeta
    drawTrack(ctx, s, tr, W, Hh, k, top);
    if (s.race) { const R = PHYS.R * k; for (const m of s.race.mar) { if (m.held) continue; const p = m.b.getPosition(), y = (p.y - top) * k; if (y < -R * 2 || y > Hh + R * 2) continue; drawMarble(ctx, DATA.CANICAS[m.i], p.x * k, y, R, m.b.getAngle()); } }
    ctx.restore(); }
  // miniatura de un recorrido para el carrusel del menú: su fondo con su primer tramo (se pinta una vez)
  const MINI = {};
  function mini(i, w, h) { const key = i + ':' + w + 'x' + h; if (MINI[key]) return MINI[key]; const tr = DATA.PISTAS[i], dpr = H ? H.dpr : 2, c = root.document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr);
    if (tr.piezas) { const k = w / tr.ancho, fake = { t: 0, race: null, cam: 1.2, phase: 'mini' }; drawBackdrop(g, fake, tr, w, h, k, 30); drawTrack(g, fake, tr, w, h, k, 2.6); }
    else { const M = DATA.TEMAS[tr.tema].mini, gg = g.createLinearGradient(0, 0, 0, h); gg.addColorStop(0, M[0]); gg.addColorStop(1, '#FFFFFF'); g.fillStyle = gg; g.fillRect(0, 0, w, h);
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
  // (Jose 9 dic: «a veces el sonido se queda pillado») el contexto de audio se SUSPENDE solo (al bloquear, cambiar de app, llamada;
  // en iPhone pasa a «interrupted») y antes solo se reanudaba al tocar el menú. Ahora: se reanuda en cada sonido y al volver a la
  // página; si se ha cerrado, se crea otro; y nunca hay más de 24 osciladores sonando a la vez (los choques se saltan).
  let VIVOS = 0;
  function ac() { try { if (!AC || AC.state === 'closed') AC = new (root.AudioContext || root.webkitAudioContext)(); if (AC.state !== 'running') AC.resume().catch(() => {}); } catch (e) { AC = null; } }
  if (root.document && root.document.addEventListener) { root.document.addEventListener('visibilitychange', () => { if (!root.document.hidden && AC) ac(); }); root.addEventListener && root.addEventListener('pageshow', () => AC && ac()); }
  function tone(f, d, vol, type) { if (!AC || !sfxOn()) return; if (AC.state !== 'running') { ac(); if (!AC || AC.state !== 'running') return; } if (VIVOS > 24) return; try { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; VIVOS++; o.onended = () => { VIVOS = Math.max(0, VIVOS - 1); }; o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) { /* nada */ } }
  // choque de cristal: «tic» agudo según el golpe (como mucho ~25 por segundo); si choca TU canica fuerte, vibra flojito
  // Jose 8 dic: cada choque de CUALQUIER canica vibra un poquito (agradable, como máximo ~20 veces por segundo);
  // los golpes fuertes, un poco más. En la web casi no se nota (el navegador no hace vibraciones tan finas); en el móvil sí.
  function click(imp) { const now = Date.now(); if (now - (H ? H.lastHv || 0 : 0) > 50 && H) { H.lastHv = now; vib(imp > 1.5 ? 'hitsoft' : 'tick'); }
    if (now - lastClick < 40) return; lastClick = now; tone(2300 + Math.random() * 1400, 0.05, Math.min(0.07, 0.015 + imp * 0.02), 'triangle'); }

  /* ============================ JUEGO ============================ */
  let H = null;
  const KEY = 'tq.canicas', NP = DATA.PISTAS.length, NC = DATA.CANICAS.length;
  function load() { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { root.localStorage.setItem(KEY, JSON.stringify({ me: s.me, track: s.track, unl: s.unl })); } catch (e) { /* nada */ } }
  // en la app: abiertos los que has ganado (empieza el 1.º); en la web de prueba (sin TQ_APP), todos los que existen
  const isOpen = (s, i) => !DATA.PISTAS[i].pronto && (!root.TQ_APP || i < s.unl);
  const RETK = 'tq.canicas.ret', setRet = (k) => { try { root.localStorage.setItem(RETK, JSON.stringify({ k, t: Date.now() })); } catch (e) { /* nada */ } }, getRet = () => { try { const o = JSON.parse(root.localStorage.getItem(RETK) || 'null'); return o && Date.now() - o.t < 180000 ? o.k : null; } catch (e) { return null; } };
  function createState() { const d = load();
    const s = { phase: 'menu', t: 0, me: clamp(d.me | 0, 0, NC - 1), track: d.track === -1 ? -1 : clamp(d.track | 0, 0, NP - 1), unl: clamp(d.unl | 0 || 1, 1, NP), race: null, cam: -0.6, cd: 0, endT: 0, conf: [], pressed: null, ui: {}, toast: null, play: 0 };
    // Jose 8 dic: al entrar sale el ÚLTIMO recorrido que tienes abierto (en la web de prueba, el último que existe)
    // (Jose 14 dic) al entrar: el último abierto; con TODOS abiertos, «Aleatorio» · al volver al menú (antes de 3 min): el que acabas de jugar, o el nuevo si lo has abierto
    let todos = true; for (let i = 0; i < NP; i++) if (!DATA.PISTAS[i].pronto && !isOpen(s, i)) todos = false;
    s.track = todos ? -1 : 0; if (!todos) for (let i = 0; i < NP; i++) if (isOpen(s, i)) s.track = i;
    const rt = getRet(); if (rt === -1 || (rt !== null && rt >= 0 && rt < NP && isOpen(s, rt))) s.track = rt;
    // carrusel de recorridos: carta 0 = «Aleatorio», 1…10 = recorridos
    s.cT = Car(NP + 1, s.track + 1, (k) => { if (k === 0 || isOpen(s, k - 1)) { s.track = k - 1; save(s); vib('tick'); } else vib('tick'); });
    s.cM = Car(NC, s.me, (k) => { s.me = k; save(s); vib('tick'); tone(1200 + k * 90, 0.08, 0.05); });
    return s; }
  // (Jose 9 dic: pulsó rápido y salió el ANTERIOR) se juega lo que se VE marcado = adonde va el carrusel, no lo último que se paró
  function syncSel(s) { const k = md(Math.round(s.cT.target), NP + 1); if (k === 0 || isOpen(s, k - 1)) s.track = k - 1; s.me = md(Math.round(s.cM.target), NC); }
  function toMenu(s) { s.phase = 'menu'; s.race = null; const rt = getRet(); if (rt === -1 || (rt !== null && rt >= 0 && rt < NP && isOpen(s, rt))) { s.track = rt; s.cT = Car(NP + 1, rt + 1, s.cT.onSettle); } }
  function pickTrack(s) { if (s.track >= 0) return s.track; const open = []; for (let i = 0; i < NP; i++) if (isOpen(s, i)) open.push(i); return open[Math.floor(Math.random() * open.length)] || 0; }
  // (Jose 9 dic: Savy no estaba cargado al empezar) las imágenes se piden al abrir el juego y la cuenta atrás ESPERA a que estén
  function imgs() { const L = []; for (const n of ['tiny', 'savy']) { const im = mascotaImg(n); if (im) L.push(im); } for (const n of ['TinyQuit', 'TinySave']) { const im = logoImg(n); if (im) L.push(im); } if (root.TQ_FONDOS && root.TQ_FONDOS.imgs) L.push(...root.TQ_FONDOS.imgs()); return L; }
  const listo = () => imgs().every((im) => im.complete && im.naturalWidth);
  function startRace(s) { syncSel(s); setRet(s.track); tqSend({ ev: 'play' }); s.cur = pickTrack(s); const tr = DATA.PISTAS[s.cur];
    s.race = build(tr, (Date.now() ^ (Math.random() * 1e9)) >>> 0, NC, click); s.race.bumpG = {}; step(s.race, 0.5); // se asientan detrás de la compuerta
    s.phase = 'cuenta'; s.espera = 0; s.cd = 0; s.cam = -0.6; s.endT = 0; s.conf = []; s.winT = 0; s.result = null; s.slot = {}; save(s); } // 8 dic: winT se reiniciaba mal → se quedaba en «¡Ya!» al repetir
  function finish(s) { const r = s.race, rank = ranking(r); const pos = rank.findIndex((m) => m.i === s.me) + 1; let unlocked = '';
    // Jose 8 dic: si gana TU canica en el último recorrido abierto, se abre el siguiente
    if (pos === 1 && s.cur === s.unl - 1 && s.unl < NP) { s.unl++; unlocked = DATA.PISTAS[s.unl - 1].id; save(s); setRet(s.unl - 1); }
    s.result = { pos, podium: rank.slice(0, 3).map((m) => m.i), ms: Math.round((r.mar[r.order[0]] ? r.mar[r.order[0]].t : r.t) * 1000), unlocked };
    s.phase = 'over'; s.t0 = s.t; tqSend({ game: 'canicas', wait: 1, pos, win: pos === 1 ? 1 : 0, marble: DATA.CANICAS[s.me].id, track: DATA.PISTAS[s.cur].id, ms: s.result.ms, field: r.mar.length, unlocked });
    s.conf = []; const nC = pos === 1 ? 90 : 26; for (let k = 0; k < nC; k++) s.conf.push({ x: Math.random(), y: -Math.random() * 0.4, v: 0.18 + Math.random() * 0.3, a: Math.random() * 6, w: (Math.random() - 0.5) * 0.3, c: ['#FF6B6B', '#FFE14D', '#4CD97B', '#4DB8FF', '#FF8FC0', '#B89BFF'][k % 6] });
    if (pos === 1) { vib('celebrate'); [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => tone(f, 0.25, 0.08), k * 110)); } else if (pos <= 3) { vib('success'); tone(784, 0.2, 0.06); } else vib('click'); }
  function update(s, dt) { s.t += dt; if (s.pausa) return; carUpdate(s.cT, dt); carUpdate(s.cM, dt); if (s.toast && s.t - s.toast.t > 2.6) s.toast = null;
    if (s.phase === 'cuenta' && !listo() && s.cd === 0 && (s.espera = (s.espera || 0) + dt) < 4) { step(s.race, dt); return; }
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

  // Marcador (Jose 8 dic): centrado en la pantalla (mismo aire a izquierda y derecha) · 3 primeras con su color
  // (oro, plata, bronce) y una 4.ª casilla con TU canica y su puesto en naranja · al lado solo el tiempo, grande.
  const MEDAL = [['#FFE680', '#E0A800'], ['#EEF2F8', '#A8B4C8'], ['#FFD7B0', '#C9773A']];
  function ordPill(ctx, x, y, n, c0, c1) { const w = 30, h = 18; const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2); g.addColorStop(0, c0); g.addColorStop(1, c1); pill(ctx, x - w / 2, y - h / 2, w, h, g); txt(ctx, ord(n), x, y + 0.5, 11.5, INK, 700); }
  function drawHud(ctx, s, W, Hh) { const r = s.race; if (!r) return; const rank = s.rank || ranking(r), pos = rank.findIndex((m) => m.i === s.me) + 1;
    // cuenta atrás (Jose 8 dic): se oscurece todo mientras dura y se aclara de golpe con el «¡Ya!»
    const dim = s.phase === 'cuenta' ? Math.min(1, s.cd / 0.25) : s.phase === 'carrera' && r.t < 0.45 ? 1 - r.t / 0.45 : 0;
    if (dim > 0) { ctx.fillStyle = `rgba(16,22,44,${0.5 * dim})`; ctx.fillRect(-999, -999, W + 1998, Hh + 1998); }
    const cw = 42, gap = 6, pad = 10, h = 66, w1 = pad * 2 + cw * 4 + gap * 3 + 10, w2 = 84, total = w1 + 8 + w2, x0 = Math.round((W - total) / 2), y0 = 12;
    card(ctx, x0, y0, w1, h, 20, 'rgba(255,255,255,.97)');
    const slots = [rank[0], rank[1], rank[2], r.mar[s.me]];
    slots.forEach((m, k) => { const x = x0 + pad + k * (cw + gap) + (k === 3 ? 10 : 0) + cw / 2;
      if (k === 3) { rr(ctx, x - cw / 2 - 3, y0 + 5, cw + 6, h - 10, 14); ctx.fillStyle = '#FFF1E6'; ctx.fill(); }
      if (m) drawMarble(ctx, DATA.CANICAS[m.i], x, y0 + 24, 14, 0);
      if (k < 3) ordPill(ctx, x, y0 + 50, k + 1, MEDAL[k][0], MEDAL[k][1]); else ordPill(ctx, x, y0 + 50, pos, '#FFB27A', '#FF7A45'); });
    const tx = x0 + w1 + 8, sec = Math.max(0, r.t); const tgr = ctx.createLinearGradient(0, y0, 0, y0 + h); tgr.addColorStop(0, '#FF9E5E'); tgr.addColorStop(1, '#FF6B3D'); card(ctx, tx, y0, w2, h, 20, tgr); fitTxt(ctx, sec.toFixed(1).replace('.', root.TQ_DEC || ',') + ' s', tx + w2 / 2, y0 + h / 2 + 1, 21, '#FFFFFF', 700, w2 - 16);
    if (s.phase === 'cuenta' || (s.phase === 'carrera' && r.t < 0.7)) { const ya = s.phase !== 'cuenta', k2 = Math.floor(s.cd / 0.8), f = ya ? r.t / 0.7 : (s.cd % 0.8) / 0.8, lab = ya ? TQT('¡Ya!') : ['3', '2', '1'][k2] || '1', sc = ya ? 1 + f * 0.25 : 1.2 - Math.min(1, f * 3) * 0.2, R0 = 74;
      ctx.save(); ctx.translate(W / 2, Hh * 0.42); ctx.scale(sc, sc); ctx.globalAlpha = ya ? 1 - f : 1;
      if (ya) { ctx.font = '700 64px ' + FD; const tw = ctx.measureText(lab).width + 56; const g = ctx.createLinearGradient(0, -48, 0, 48); g.addColorStop(0, '#6FE39A'); g.addColorStop(1, '#22B866'); card(ctx, -tw / 2, -48, tw, 96, 48, g); txt(ctx, lab, 0, 2, 64, '#FFFFFF', 700); }
      else { ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 18; const g = ctx.createLinearGradient(0, -R0, 0, R0); g.addColorStop(0, '#FF9E5E'); g.addColorStop(1, '#FF6B3D'); ctx.beginPath(); ctx.arc(0, 0, R0, 0, TAU); ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 6; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(0, 0, R0 + 12, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - f)); ctx.stroke(); txt(ctx, lab, 0, 4, 92, '#FFFFFF', 700); }
      ctx.restore(); }
    // aviso de abajo: dorado y brillante si gana TU canica; blanco si gana otra
    if (s.winT && (s.phase === 'carrera' || s.phase === 'fin')) { const w2c = DATA.CANICAS[r.order[0]], mine = r.order[0] === s.me, lab = mine ? TQT('¡Ha ganado tu canica!') : TQT('Gana') + ' ' + TQT(w2c.name), bw = Math.min(W - 32, 310), bx = W / 2 - bw / 2, by = Hh - 86, a2 = Math.min(1, (r.t - s.winT) / 0.25);
      ctx.save(); ctx.globalAlpha = a2; ctx.translate(0, (1 - a2) * 30);
      if (mine) { const g = ctx.createLinearGradient(0, by, 0, by + 58); g.addColorStop(0, '#FFE680'); g.addColorStop(1, '#F2B705'); card(ctx, bx, by, bw, 58, 29, g); ctx.save(); rr(ctx, bx, by, bw, 58, 29); ctx.clip(); const sh = ((s.t * 0.6) % 1.6 - 0.3) * bw; const gs = ctx.createLinearGradient(bx + sh - 40, 0, bx + sh + 40, 0); gs.addColorStop(0, 'rgba(255,255,255,0)'); gs.addColorStop(0.5, 'rgba(255,255,255,.7)'); gs.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gs; ctx.fillRect(bx, by, bw, 58); ctx.restore();
        ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 4; i++) { const a = s.t * 2 + i * 1.6; star(ctx, bx + bw * (0.12 + i * 0.26) + Math.cos(a) * 6, by - 6 + Math.sin(a) * 4, 5); } }
      else card(ctx, bx, by, bw, 58, 29, 'rgba(255,255,255,.97)');
      drawMarble(ctx, w2c, bx + 33, by + 29, 17, s.t * 2); fitTxt(ctx, lab, W / 2 + 18, by + 30, 19, INK, 700, bw - 90); ctx.restore(); }
  }

  // MENÚ (Jose 8 dic): UNA sola tarjeta vertical con todo: título · recorrido (carrusel) · tu canica (carrusel) · «¡A correr!».
  // Sin gris claro en ningún texto. El recorrido que sale al entrar = el último que tienes abierto.
  // pastilla con texto centrado (mide el texto)
  function tagPill(ctx, lab, x, y, size, bg, fg, padX, h) { ctx.font = '700 ' + size + 'px ' + FD; const w = ctx.measureText(lab).width + padX * 2; pill(ctx, x - w / 2, y - h / 2, w, h, bg); txt(ctx, lab, x, y + 1, size, fg, 700); return w; }
  function marblePill(ctx, c, y0, h) { if (c.pill === 'arcoiris') { const g = ctx.createLinearGradient(-60, 0, 60, 0); ['#FF6B6B', '#FFB13D', '#F2C200', '#4CD97B', '#3FA9F5', '#9B6BFF'].forEach((col, i) => g.addColorStop(i / 5, col)); return g; } return c.pill || '#FF7A45'; }
  // (14 dic, feedback 9 dic) Todo se coloca de ARRIBA ABAJO midiendo, contando el borde de la carta marcada (5 px) y los
  // márgenes de seguridad de la GUIA §0.3/§0.15: nada se pisa. La tarjeta es más grande y con más aire.
  // la tarjeta SIEMPRE cabe en la pantalla (360×600 incluido): si no cabe, se encoge todo a la vez (escala y huecos) hasta que quepa
  function menuLayout(W, Hh) { const cw = Math.min(W - 24, 440); let sc = clamp((Hh - 36) / 720, 0.5, 1.12), L;
    for (let k = 0; k < 40; k++) { const g = clamp(sc, 0.62, 1), pad = Math.round(22 * g), lab = 26, gL = Math.round(14 * g), st = 6, thW = Math.round(160 * sc), thH = Math.round(104 * sc), nmH = 32, subH = 18, gN = Math.round(10 * g), mr = Math.round(30 * sc), bH = 56;
      const tH = Math.round(30 * Math.min(1, sc)) + 26, secR = lab + gL + st + thH + st + gN + nmH + 6 + subH, secM = lab + gL + st + mr * 2 + 16 + st + gN + nmH, gap = Math.round(20 * g);
      const ch = pad + tH + gap + secR + gap + secM + gap + 4 + bH + 7 + pad; L = { cw, sc, pad, lab, gL, st, thW, thH, nmH, subH, gN, mr, bH, tH, secR, secM, gap, ch, cx: (W - cw) / 2, cy: Math.max(12, (Hh - ch) / 2) };
      if (ch <= Hh - 24 || sc <= 0.5) break; sc -= 0.02; }
    return L; }
  function drawMenu(ctx, s, W, Hh) { const ui = s.ui = {}, L = menuLayout(W, Hh), cw = L.cw, cx = L.cx;
    const ci = md(Math.round(s.cT.drag ? s.cT.pos : s.cT.target), NP + 1), ti = ci - 1, T = DATA.TEMAS[DATA.PISTAS[Math.max(0, ti)].tema], AC = T.acento || '#C94E86';
    card(ctx, cx, L.cy, cw, L.ch, 28); let y = L.cy + L.pad;
    fitTxt(ctx, TQT('Carrera de canicas'), W / 2, y + 14, 25 * Math.min(1, L.sc), INK, 700, cw - 48); fitTxt(ctx, TQT('Elige tu canica: si gana, ¡ganas tú!'), W / 2, y + L.tH - 9, 14, AC, 600, cw - 48); y += L.tH + L.gap / 2;
    const sep = (yy) => { ctx.fillStyle = 'rgba(34,50,79,.08)'; ctx.fillRect(cx + 22, yy, cw - 44, 1.5); };
    sep(y); y += L.gap / 2;
    // —— recorrido ——
    tagPill(ctx, TQT('Recorrido'), W / 2, y + L.lab / 2, 13, lerpC(AC, '#FFFFFF', 0.86), AC, 14, L.lab); y += L.lab + L.gL;
    const ty = y + L.st + L.thH / 2; ui.cT = { x: cx, y: y, w: cw, h: L.thH + L.st * 2, cx: W / 2, itemW: L.thW + 22 };
    ctx.save(); ctx.beginPath(); ctx.rect(cx + 3, y, cw - 6, L.thH + L.st * 2); ctx.clip();
    carDraw(ctx, s.cT, W / 2, ty, L.thW + 22, (k, cen) => { const i = k - 1, op = i < 0 || isOpen(s, i), x = -L.thW / 2, yy = -L.thH / 2, thW = L.thW, thH = L.thH;
      ctx.save(); ctx.shadowColor = 'rgba(20,40,70,.22)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2; rr(ctx, x, yy, thW, thH, 16); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.restore();
      ctx.save(); rr(ctx, x, yy, thW, thH, 16); ctx.clip();
      if (i < 0) { const gg = ctx.createLinearGradient(0, yy, 0, yy + thH); gg.addColorStop(0, '#FFE3F0'); gg.addColorStop(1, '#DCEBFF'); ctx.fillStyle = gg; ctx.fillRect(x, yy, thW, thH);
        ctx.save(); ctx.rotate(-0.18); rr(ctx, -24, -24, 48, 48, 12); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#C94E86'; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = '#C94E86'; for (const [dx, dy] of [[-12, -12], [12, -12], [0, 0], [-12, 12], [12, 12]]) { ctx.beginPath(); ctx.arc(dx, dy, 4.5, 0, 7); ctx.fill(); } ctx.restore(); }
      else { ctx.drawImage(mini(i, thW, thH), x, yy, thW, thH); if (!op) { ctx.fillStyle = 'rgba(60,50,90,.42)'; ctx.fillRect(x, yy, thW, thH); ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill(); lockIcon(ctx, 0, 2, 20, INK); } }
      ctx.restore();
      if (cen && op) { rr(ctx, x - 3, yy - 3, thW + 6, thH + 6, 19); ctx.strokeStyle = AC; ctx.lineWidth = 4; ctx.stroke(); } });
    ctx.restore(); y += L.thH + L.st * 2 + L.gN;
    const nm = ti < 0 ? TQT('Aleatorio') : TQT(DATA.PISTAS[ti].name), sub = ti < 0 ? TQT('Uno de los que tienes abiertos') : isOpen(s, ti) ? (ti + 1) + ' / ' + NP : DATA.PISTAS[ti].pronto ? TQT('Próximamente') : TQT('Gana con tu canica en el anterior para abrirlo');
    if (ti < 0) tagPill(ctx, nm, W / 2, y + L.nmH / 2, 16, INK, '#FFFFFF', 18, L.nmH); else { const g = ctx.createLinearGradient(0, y, 0, y + L.nmH); g.addColorStop(0, lerpC(AC, '#FFFFFF', 0.15)); g.addColorStop(1, AC); tagPill(ctx, nm, W / 2, y + L.nmH / 2, 16, g, '#FFFFFF', 18, L.nmH); }
    y += L.nmH + 6; fitTxt(ctx, sub, W / 2, y + L.subH / 2, 12.5, AC, 600, cw - 48); y += L.subH + L.gap / 2;
    sep(y); y += L.gap / 2;
    // —— tu canica ——
    tagPill(ctx, TQT('Tu canica'), W / 2, y + L.lab / 2, 13, '#FFF1E6', '#E2551F', 14, L.lab); y += L.lab + L.gL;
    const mr = L.mr, rowH = mr * 2 + 16 + L.st * 2, my = y + rowH / 2; ui.cM = { x: cx, y: y, w: cw, h: rowH, cx: W / 2, itemW: mr * 2 + 36 };
    ctx.save(); ctx.beginPath(); ctx.rect(cx + 3, y, cw - 6, rowH); ctx.clip();
    carDraw(ctx, s.cM, W / 2, my, mr * 2 + 36, (k, cen) => { if (cen) { ctx.beginPath(); ctx.arc(0, 0, mr + 7, 0, 7); ctx.fillStyle = '#FFF1E6'; ctx.fill(); ctx.strokeStyle = '#FF7A45'; ctx.lineWidth = 3; ctx.stroke(); }
      drawMarble(ctx, DATA.CANICAS[k], 0, 0, mr, cen ? Math.sin(s.t * 1.5) * 0.35 : 0); });
    ctx.restore(); y += rowH + L.gN;
    { const c = DATA.CANICAS[md(Math.round(s.cM.drag ? s.cM.pos : s.cM.target), NC)], light = c.pill === '#FFFFFF' || c.pill === 'blanco'; ctx.save(); if (light) { ctx.shadowColor = 'rgba(20,40,70,.18)'; ctx.shadowBlur = 6; } tagPill(ctx, TQT(c.name), W / 2, y + L.nmH / 2, 16, marblePill(ctx, c), light ? INK : '#FFFFFF', 18, L.nmH); ctx.restore(); } y += L.nmH + L.gap + 4;
    const locked = ti >= 0 && !isOpen(s, ti); ui.go = { x: cx + 26, y, w: cw - 52, h: L.bH }; ui.locked = locked;
    if (locked) button(ctx, ui.go, TQT('Bloqueado'), s.pressed === 'go', '#C9CEDB', '#AEB5C6', '#8D95A8'); else button(ctx, ui.go, TQT('¡A correr!'), s.pressed === 'go', '#FF9E5E', '#FF6B3D', '#D94A1F');
    if (s.toast) { const a = Math.min(1, (s.t - s.toast.t) / 0.2, (2.6 - (s.t - s.toast.t)) / 0.3), tw = Math.min(W - 32, 340); ctx.save(); ctx.globalAlpha = clamp(a, 0, 1); card(ctx, W / 2 - tw / 2, Hh - 74, tw, 50, 25, INK); fitTxt(ctx, s.toast.s, W / 2, Hh - 49, 14, '#FFFFFF', 600, tw - 32); ctx.restore(); }
  }
  // FINAL (Jose 8 dic): título en su cinta de color · podio con las canicas arriba y medallas pequeñas · rayos SIEMPRE
  // dentro de la tarjeta (recortados) · tu canica y su puesto · aviso de recorrido nuevo en su caja · «Siguiente».
  // Todo se coloca de arriba abajo midiendo: nada se pisa (la tarjeta crece con lo que lleva).
  function drawOver(ctx, s, W, Hh) { const res = s.result, ui = s.ui = {}, t = s.t - s.t0, a = Math.min(1, t / 0.35), won = res.pos === 1, T = DATA.TEMAS[DATA.PISTAS[s.cur].tema];
    const cw = Math.min(W - 24, 390), pad = 18, titH = 46, podH = 190, rowH = 54, unlH = res.unlocked ? 48 : 0, btnH = 56, gap = 14;
    const ch = pad + titH + gap + podH + gap + rowH + (unlH ? gap + unlH : 0) + gap + 4 + btnH + 7 + pad, cx = (W - cw) / 2, cy = Math.max(12, (Hh - ch) / 2);
    ctx.fillStyle = `rgba(40,20,60,${0.3 * a})`; ctx.fillRect(-999, -999, W + 1998, Hh + 1998);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 30);
    card(ctx, cx, cy, cw, ch, 28); ctx.save(); rr(ctx, cx, cy, cw, ch, 28); ctx.clip(); // todo lo de dentro, recortado por la tarjeta
    let y = cy + pad;
    { // RAYOS (Jose 8 dic): lo primero que se pinta (todo lo demás va delante), llenan TODA la tarjeta y salen de detrás de la ganadora
      const pw0 = (cw - 60) / 3, bse = cy + pad + titH + gap + podH - 26, wx0 = cx + 30 + pw0 * 1.5, wy0 = bse - 86 - 30, L = Math.hypot(cw, ch) * 1.1; ctx.save(); ctx.translate(wx0, wy0); ctx.rotate(t * 0.25);
      for (let i = 0; i < 16; i++) { ctx.rotate(TAU / 16); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.11, -L); ctx.lineTo(L * 0.11, -L); ctx.closePath(); ctx.fillStyle = i % 2 ? (won ? 'rgba(255,214,80,.30)' : 'rgba(255,214,80,.22)') : (won ? 'rgba(255,236,160,.18)' : 'rgba(255,236,160,.10)'); ctx.fill(); } ctx.restore(); }
    const tw = Math.min(cw - 48, 300), tg = ctx.createLinearGradient(0, y, 0, y + titH); if (won) { tg.addColorStop(0, '#FFE680'); tg.addColorStop(1, '#F2B705'); } else { tg.addColorStop(0, lerpC(T.acento || '#C94E86', '#FFFFFF', 0.2)); tg.addColorStop(1, T.acento || '#C94E86'); }
    pill(ctx, W / 2 - tw / 2, y, tw, titH, tg); fitTxt(ctx, won ? TQT('¡Ha ganado tu canica!') : TQT('Podio'), W / 2, y + titH / 2 + 1, 22, won ? INK : '#FFFFFF', 700, tw - 36); y += titH + gap;
    // podio: 2 · 1 · 3; las canicas encima de su escalón, medalla pequeña en el escalón y el nombre debajo
    const base = y + podH - 26, pw = (cw - 60) / 3, hs = [62, 86, 46], order = [1, 0, 2];
    order.forEach((pi, k) => { const mi = res.podium[pi]; if (mi == null) return; const x = cx + 30 + k * pw, h = hs[k] * Math.min(1, t / 0.6 + 0.2), m = DATA.CANICAS[mi], c = MEDAL[pi];
      const gg = ctx.createLinearGradient(0, base - h, 0, base); gg.addColorStop(0, c[0]); gg.addColorStop(1, c[1]); rr(ctx, x + 4, base - h, pw - 8, h, 12); ctx.fillStyle = gg; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.5)'; rr(ctx, x + 4, base - h, pw - 8, 9, 5); ctx.fill();
      const my2 = base - h + 22; ctx.beginPath(); ctx.arc(x + pw / 2, my2, 11, 0, 7); ctx.fillStyle = '#FFFFFF'; ctx.fill(); txt(ctx, String(pi + 1), x + pw / 2, my2 + 1, 12, INK, 700);
      const bob = Math.sin(s.t * 3 + k) * 3, rad = pi === 0 ? 27 : 22; drawMarble(ctx, m, x + pw / 2, base - h - rad - 3 + bob, rad, s.t * (pi === 0 ? 1.5 : 0.6));
      if (mi === s.me) { pill(ctx, x + pw / 2 - 18, base - h - rad * 2 - 26 + bob, 36, 18, '#FF7A45'); txt(ctx, TQT('Tú'), x + pw / 2, base - h - rad * 2 - 16.5 + bob, 11.5, '#FFFFFF', 700); }
      fitTxt(ctx, TQT(m.name), x + pw / 2, base + 13, 12.5, INK, 700, pw - 10); });
    y += podH + gap;
    const me = DATA.CANICAS[s.me]; rr(ctx, cx + 20, y, cw - 40, rowH, rowH / 2); ctx.fillStyle = '#FFF1E6'; ctx.fill(); drawMarble(ctx, me, cx + 48, y + rowH / 2, 17, 0);
    fitTxt(ctx, TQT('Tu canica') + ': ' + TQT(me.name), cx + 74, y + 18, 13, INK, 600, cw - 170, 'left'); fitTxt(ctx, TQT('Has quedado') + ' ' + ord(res.pos), cx + 74, y + 37, 17, INK, 700, cw - 170, 'left'); y += rowH;
    if (unlH) { y += gap; const tr2 = DATA.PISTAS.find((p) => p.id === res.unlocked); rr(ctx, cx + 20, y, cw - 40, unlH, unlH / 2); ctx.fillStyle = '#E9FBF1'; ctx.fill(); fitTxt(ctx, (tr2.pronto ? TQT('Has abierto el siguiente recorrido: llega muy pronto') : TQT('¡Nuevo recorrido!') + ' ' + TQT(tr2.name)), W / 2, y + unlH / 2 + 1, 14, '#167A4C', 700, cw - 76); y += unlH; }
    y += gap + 4; ui.next = { x: cx + 28, y, w: cw - 56, h: btnH }; button(ctx, ui.next, root.TQBridge ? TQT('Siguiente') : TQT('Otra vez'), s.pressed === 'next', '#FF9E5E', '#FF6B3D', '#D94A1F');
    ctx.restore(); ctx.restore();
    for (const c of s.conf) { ctx.fillStyle = c.c; ctx.save(); ctx.translate(c.x * W, c.y * Hh); ctx.rotate(c.a); ctx.fillRect(-4, -2, 8, 4); ctx.restore(); }
  }
  function frame(ts) { if (!H) return; H.raf = root.requestAnimationFrame(frame); // 8 dic: el siguiente fotograma se pide ANTES de dibujar: un fallo ya no congela el juego
    const dt = Math.min(0.05, H.last ? Math.max(0, ts - H.last) / 1000 : 0); H.last = ts; const s = H.s, ctx = H.ctx, W = H.W, Hh = H.Hh;
    try { update(s, dt);
      ctx.setTransform(H.dpr, 0, 0, H.dpr, 0, 0);
      const tr = DATA.PISTAS[s.phase === 'menu' ? (s.track >= 0 && DATA.PISTAS[s.track].piezas ? s.track : 0) : s.cur], k = kOf(W, Hh, tr), S = SAFE(), viewH = (Hh - S.t - S.b) / k, mk = tr.piezas.find((q) => q.t === 'marco');
      // cámara: sigue a la primera (un poco por encima del centro, para ver lo que viene); en el menú, quieta arriba
      const target = s.race && s.phase !== 'menu' ? leaderY(s) - viewH * 0.4 : -0.6;
      s.cam += (clamp(target, mk.y0, mk.y1 - viewH + 0.4) - s.cam) * Math.min(1, dt * 2.6); if (s.fijaCam != null) s.cam = s.fijaCam;
      drawScene(ctx, s, tr, W, Hh);
      ctx.save(); ctx.translate(S.l, S.t); const Ws = W - S.l - S.r, Hs = Hh - S.t - S.b;
      if (s.phase === 'menu') drawMenu(ctx, s, Ws, Hs); else drawHud(ctx, s, Ws, Hs);
      if (s.phase === 'over') drawOver(ctx, s, Ws, Hs); ctx.restore();
    } catch (e) { if (!H.err) { H.err = 1; try { console.error('canicas', e); } catch (e2) { /* nada */ } } } }
  function toL(e) { const r = H.canvas.getBoundingClientRect(); return { x: e.clientX - r.left - SAFE().l, y: e.clientY - r.top - SAFE().t }; }
  function onDown(e) { if (!H) return; ac(); const s = H.s, p = toL(e), ui = s.ui || {}; H.down = p;
    if (s.phase === 'menu') { if (hit(ui.go, p, 4)) { s.pressed = 'go'; vib('press'); } else if (hit(ui.cT, p)) { H.drag = 'cT'; carDown(s.cT, p.x); } else if (hit(ui.cM, p)) { H.drag = 'cM'; carDown(s.cM, p.x); } }
    else if (s.phase === 'over' && s.t - s.t0 > 0.6 && hit(ui.next, p, 4)) { s.pressed = 'next'; vib('press'); } }
  function onMove(e) { if (!H || !H.drag) return; const s = H.s, p = toL(e), ui = s.ui || {}; carMove(s[H.drag], p.x, ui[H.drag].itemW); }
  function onUp(e) { if (!H) return; const s = H.s, p = toL(e), ui = s.ui || {}, pr = s.pressed; s.pressed = null;
    if (H.drag) { const which = H.drag, c = s[which]; H.drag = null; const res = carUp(c, p.x, ui[which].itemW, ui[which].cx);
      if (res === 'center' || res === 'side') { vib('click'); if (which === 'cT') { const k = md(Math.round(c.target), NP + 1); if (k > 0 && !isOpen(s, k - 1)) { vib('error'); s.toast = { s: DATA.PISTAS[k - 1].pronto ? TQT('Próximamente') : TQT('Gana con tu canica en el anterior para abrirlo'), t: s.t }; } } }
      return; }
    if (pr === 'go' && hit(ui.go, p, 12)) { if (ui.locked) { vib('error'); s.toast = { s: TQT('Elige un recorrido abierto'), t: s.t }; } else { vib('thud'); startRace(s); } }
    else if (pr === 'next' && hit(ui.next, p, 12)) { vib('click'); if (root.TQBridge) tqSend({ ev: 'next' }); else toMenu(s); } }
  function resize() { if (!H) return; root.__tqResize = resize; const el = H.container, W = el.clientWidth || 360, Hh = el.clientHeight || 640, dpr = Math.min(3, root.TQ_DPR || root.devicePixelRatio || 1);
    H.W = W; H.Hh = Hh; H.dpr = dpr; H.canvas.width = Math.round(W * dpr); H.canvas.height = Math.round(Hh * dpr); H.canvas.style.width = W + 'px'; H.canvas.style.height = Hh + 'px'; for (const k in MINI) delete MINI[k]; }
  function mount(el) { if (H) unmount(); const canvas = document.createElement('canvas'); canvas.style.display = 'block'; canvas.style.touchAction = 'none'; canvas.setAttribute('aria-label', TQT('Carrera de canicas'));
    el.appendChild(canvas); H = { container: el, canvas, ctx: canvas.getContext('2d'), s: createState(), raf: 0, last: 0 };
    resize(); imgs(); canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
    if (root.ResizeObserver) { H.ro = new root.ResizeObserver(resize); H.ro.observe(el); } else root.addEventListener('resize', resize);
    H.raf = root.requestAnimationFrame(frame); }
  function unmount() { if (!H) return; root.cancelAnimationFrame(H.raf); H.canvas.removeEventListener('pointerdown', onDown); H.canvas.removeEventListener('pointermove', onMove); H.canvas.removeEventListener('pointerup', onUp); H.canvas.removeEventListener('pointercancel', onUp);
    if (H.ro) H.ro.disconnect(); else root.removeEventListener('resize', resize); if (H.canvas.parentNode) H.canvas.parentNode.removeChild(H.canvas); H = null; }
  root.TQCanicas = { foto: (ctx, K) => { if (!H) return false; ctx.setTransform(K, 0, 0, K, 0, 0); drawScene(ctx, H.s, DATA.PISTAS[H.s.cur], H.W, H.Hh); return true; }, mount, unmount, again: () => { if (H) toMenu(H.s); }, Core, _debug: { get s() { return H && H.s; }, start: () => H && startRace(H.s), ver: (i, t, cam) => { if (!H) return; const s = H.s; s.cur = i; s.race = build(DATA.PISTAS[i], 1234, NC, null); s.race.bumpG = {}; step(s.race, 0.5); open(s.race); for (let k = 0; k < t * 30; k++) step(s.race, 1 / 30); s.phase = 'carrera'; s.pausa = true; s.fijaCam = cam == null ? -0.6 : cam; s.winT = 0; } } };
  if (typeof module !== 'undefined' && module.exports) module.exports = { Core };
})(typeof window !== 'undefined' ? window : globalThis);
