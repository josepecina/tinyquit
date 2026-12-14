/* =====================================================================
 * TinyQuit · Carrera de canicas · DATOS (canicas, temas y recorridos)
 * ---------------------------------------------------------------------
 * REGLA (Jose 8 dic, «tipo Fall Guys»): cada recorrido se siente COMPLETAMENTE distinto: su propio recorrido (orden,
 * forma y final), sus pruebas propias inspiradas en su mundo y su fondo. Una prueba se repite como mucho en 2 recorridos
 * de los 10 y nunca con el mismo dibujo. Nada de «siempre embudo + piruleta al final».
 * (Jose 9 dic, ronda 5 — 14 dic): SALIDA y FINAL distintos en cada recorrido (`salida.estilo` y la última prueba antes de
 * la meta, lo mide el bot) · los 5 primeros duran ~30 s y del 6 al 10 cada uno un poco más (hasta ~40 s) · carteles en
 * 1 de cada 3 recorridos (cielo, ahorro, feria) · «retener y soltar» SOLO en cielo y ahorro · cinta rápida como mucho en 2.
 * Las versiones cortas (~20-25 s) de los 5 primeros están en herramientas-juegos/copias/canicas_14dic_antes_CORTAS_para_videos
 * (para los VÍDEOS).
 * Unidades: metros, y hacia ABAJO. Ancho útil: x 0.3 … 7.3 (ancho 7.6). Estándares: canicas_bot.js → CANICAS_OK.
 * ===================================================================== */
(function (root) {
  'use strict';
  // 10 canicas, cada una con un DIBUJO distinto (no hay dos patrones iguales)
  const CANICAS = [
    { id: 'lava', name: 'Lava', c: ['#5A3A33', '#3A2420', '#1E1210'], pat: 'grietas', p: '#FF7A1F', pill: '#E0401F' },
    { id: 'oceano', name: 'Océano', c: ['#7FD8FF', '#2A7FE0', '#123E8C'], pat: 'olas', p: '#EFFCFF', pill: '#2A7FE0' },
    { id: 'menta', name: 'Menta', c: ['#B8F7D8', '#2FBF7E', '#137048'], pat: 'rayas', p: '#FFFFFF', pill: '#21A86B' },
    { id: 'galaxia', name: 'Galaxia', c: ['#8D6BFF', '#3A2399', '#120A3D'], pat: 'estrellas', p: '#FFF6B8', pill: '#5B3FD6' },
    { id: 'chicle', name: 'Chicle', c: ['#FFD0E6', '#F06BAE', '#A8236A'], pat: 'lunares', p: '#FFFFFF', pill: '#E0559C' },
    { id: 'limon', name: 'Limón', c: ['#FFF7A1', '#F2C200', '#9C7400'], pat: 'gajos', p: '#FFFFFF', pill: '#E0A800' },
    { id: 'gato', name: 'Ojo de gato', c: ['#F2FAFF', '#A9D3F0', '#5C8DB8'], pat: 'ojo', p: '#21B36B', pill: '#3E8E5E' },
    { id: 'arcoiris', name: 'Arcoíris', c: ['#FFFFFF', '#FFFFFF', '#7A6BB0'], pat: 'arcoiris', p: '', pill: 'arcoiris' },
    { id: 'perla', name: 'Perla', c: ['#FFFFFF', '#EDE3D4', '#A99A86'], pat: 'nacar', p: '#FFD9EC', pill: '#B98FB0' },
    { id: 'tiny', name: 'Tiny', c: ['#FFFFFF', '#D6E9F8', '#8FB3D4'], pat: 'tiny', p: '#22324F', pill: '#2E9BE6' },
  ];
  // Temas: raíles, marco, cómo se dibujan clavos y rebotadores, color de acento y su fondo (canicas_fondos.js)
  const TEMAS = {
    cielo: { fondo: 'cielo', rail: ['#FFFFFF', '#5DB8F2', '#2E7FC4'], raya: '#FFFFFF', marco: ['#FFFFFF', '#D6EBFA', '#8DB6D9'], clavo: 'estrella', bump: 'globo', dulces: ['#FFD84D', '#FF8FB0', '#7FD8FF', '#8EE6A6', '#B89BFF', '#FFB14D'], meta: '#22324F', acento: '#2E9BE6' },
    caramelo: { fondo: 'caramelo', rail: ['#FFFFFF', '#FF7FB3', '#C94E86'], raya: '#FFFFFF', marco: ['#FFE7C2', '#E8B97E', '#A8733D'], clavo: 'gominola', bump: 'macaron', dulces: ['#FF6FA8', '#7FD8FF', '#FFD84D', '#8EE6A6', '#B89BFF', '#FF9E5E'], meta: '#5A2E4A', acento: '#D0457F' },
    ahorro: { fondo: 'ahorro', rail: ['#FFF6D6', '#F2B705', '#B07A00'], raya: '#FFF1B8', marco: ['#FFF1D6', '#D9A35C', '#8E5B24'], clavo: 'moneda', bump: 'moneda', dulces: ['#F2B705', '#FF8FB0', '#5DB8F2', '#FFD84D', '#FF9E5E', '#8EE6A6'], meta: '#7A4A00', acento: '#D08A00' },
    hielo: { fondo: 'hielo', rail: ['#E9F8FF', '#4FA8DD', '#1F5F96'], raya: '#FFFFFF', marco: ['#FFFFFF', '#CFE9F7', '#5F8FB8'], clavo: 'hielo', bump: 'hielo', dulces: ['#BDEBFF', '#E3F6FF', '#9FDDF7', '#C9D9FF', '#E9F8FF', '#A8E6F2'], meta: '#2B3E6B', acento: '#3E8FC9' },
    volcan: { fondo: 'volcan', rail: ['#FFC27A', '#FF6A2B', '#9C2A10'], raya: '#FFE08A', marco: ['#6E5A54', '#4A3A36', '#2A1E1C'], clavo: 'roca', bump: 'roca', dulces: ['#FF7A1F', '#FFB14D', '#E0401F', '#FFD84D', '#C2452D', '#FF9E5E'], meta: '#2A1E1C', acento: '#E0561F' },
    juguetes: { fondo: 'juguetes', rail: ['#FFFFFF', '#5C7CFA', '#3A4FC0'], raya: '#FFD84D', marco: ['#FFF4E0', '#FFC98A', '#D9894A'], clavo: 'estrella', bump: 'globo', dulces: ['#FF6B6B', '#FFD84D', '#4FC3FF', '#4CD97B', '#B89BFF', '#FF9E5E'], meta: '#3A4FC0', acento: '#4F6BEA', mini: ['#CFE8FF', '#FF8A5C', '#5C7CFA'] },
    selva: { fondo: 'selva', rail: ['#E9FFD9', '#4CAF50', '#2E7D32'], raya: '#FFF3B0', marco: ['#D9C29A', '#A8865A', '#6E5232'], clavo: 'estrella', bump: 'globo', dulces: ['#FF6F91', '#FFD84D', '#4FC3FF', '#8EE6A6', '#FF9E5E', '#B89BFF'], meta: '#1E5E3A', acento: '#2E9E52', mini: ['#D8F7C8', '#3FAE5C', '#1E6E52'] },
    mar: { fondo: 'mar', rail: ['#FFF1DC', '#C98A4E', '#7A4E26'], raya: '#FFE9B8', marco: ['#E8C79A', '#B5874F', '#6E4A2A'], clavo: 'estrella', bump: 'globo', dulces: ['#FF6B6B', '#FFD84D', '#4FC3FF', '#FFFFFF', '#FF9E5E', '#8EE6A6'], meta: '#1E3E6B', acento: '#1F7FC9', mini: ['#BDEBFF', '#2F8FD8', '#F2D49B'] },
    espacio: { fondo: 'espacio', rail: ['#F2F0FF', '#8E7BFF', '#4A3AB0'], raya: '#BFF4FF', marco: ['#3A3470', '#2A2558', '#16123A'], clavo: 'estrella', bump: 'globo', dulces: ['#FFE97A', '#BFF4FF', '#FF8FD8', '#8EE6A6', '#FFB14D', '#B89BFF'], meta: '#16123A', acento: '#6B4BD6', mini: ['#2B2560', '#6B4BD6', '#FFE97A'] },
    feria: { fondo: 'feria', rail: ['#FFFFFF', '#FF6F91', '#C93A62'], raya: '#FFE14D', marco: ['#FFF0F5', '#FFC2D4', '#D9708F'], clavo: 'estrella', bump: 'globo', dulces: ['#FF5E7A', '#FFB13D', '#4FC3FF', '#8E7BFF', '#4CD97B', '#FFE14D'], meta: '#7A2A4A', acento: '#E0457A', mini: ['#FFE3F0', '#FF6F91', '#FFD84D'] },
  };
  const X0 = 0.3, X1 = 7.3;
  const ramp = (a, b, ex) => Object.assign({ t: 'rampa', a, b }, ex || {});
  const pegs = (y0, filas, ex) => Object.assign({ t: 'clavos', x0: X0, x1: X1, y0, filas, dy: 0.98, dx: 1.18, r: 0.17, rest: 0.5 }, ex || {});
  const fin = (yMeta) => [{ t: 'meta', y: yMeta }, { t: 'bandeja', a: [X0, yMeta + 1.2], b: [X1, yMeta + 2.8] }, { t: 'marco', x0: X0, x1: X1, y0: -0.6, y1: yMeta + 4.0 }];
  // HUECO para el cartel (Jose 8 dic: nada encima de los carteles): baja todo lo que hay por debajo de y una distancia d
  function hueco(P, Y, d) { const sh = (v) => (v >= Y ? v + d : v); P.forEach((q) => { for (const k of ['y', 'y0', 'y1', 'trig', 'ya', 'yb', 'cy']) if (typeof q[k] === 'number' && !(q.t === 'marco' && k === 'y0') && !(q.t === 'salida')) q[k] = sh(q[k]); for (const k of ['a', 'b', 'out']) if (q[k]) q[k] = [q[k][0], sh(q[k][1])]; if (q.p) q.p = q.p.map((p) => [p[0], sh(p[1])]); if (q.outs) q.outs = q.outs.map((p) => [p[0], sh(p[1])]); }); return P; }
  // salida (14 dic: cada recorrido en SU recipiente; si es estrecha, con sus paredes)
  function salida(estilo, x0, x1) { const P = [{ t: 'salida', x0: x0 == null ? X0 : x0, x1: x1 == null ? X1 : x1, y: 2.0, filas: 2, estilo }];
    if (x0 != null && x0 > X0 + 0.01) P.push({ t: 'linea', p: [[x0, -0.6], [x0, 2.05]] }); if (x1 != null && x1 < X1 - 0.01) P.push({ t: 'linea', p: [[x1, -0.6], [x1, 2.05]] }); return P; }
  // escalón en V (dos tejados que llevan al centro con un hueco de h m)
  // altura de una rampa en x (para colocar cosas justo encima)
  const yR = (r, x) => r.a[1] + (x - r.a[0]) / (r.b[0] - r.a[0]) * (r.b[1] - r.a[1]);
  // puerta de yoyós (juguetes): balda que acaba a media anchura y yoyós que suben y bajan en el hueco por donde caes (nunca aprietan contra nada)
  // n yoyós (r 0,42) separados 0,36 entre sí; 0,75 de la balda y 0,78 de la pared (cabe una canica: nunca te quedas rebotando para siempre)
  function yoyos(P, y, n, izq) { const fuera = 1.17 + (n - 1) * 1.2 + 0.42 + 0.78, E = izq ? X0 + fuera : X1 - fuera, xs = []; for (let i = 0; i < n; i++) xs.push(izq ? E - 1.17 - i * 1.2 : E + 1.17 + i * 1.2);
    P.push(izq ? ramp([X1, y], [E, y + 0.7]) : ramp([X0, y], [E, y + 0.7]));
    const cs = ['#FF6B6B', '#4FC3FF', '#FFD84D', '#4CD97B']; xs.forEach((x, i) => P.push({ t: 'yoyo', x, y: y + 1.05, A: 0.7, r: 0.42, P: 1.8, fase: i * 0.9, c: cs[i % 4] })); return y + 3.1; }
  // puerta batiente colgada justo encima de una rampa (deja 0,12 m: la canica la empuja con el centro)
  const puerta = (r, x) => ({ t: 'bisagra', estilo: 'puerta', x, y: yR(r, x) - 0.2 - 0.9, ang: Math.PI / 2, l: 0.9, lim: 1.3, T: 0.35, k: 3, dens: 0.45 });
  // COCHES DE CHOQUE (feria): una rampa que acaba a media anchura y, en el hueco por donde caes, un coche que va y viene de lado y
  // te choca (en los extremos deja 0,75 m: nunca aprieta contra nada). izq = la rampa baja hacia la izquierda.
  function choques(P, y, izq, Pp, fase, c) { const E = izq ? 3.9 : 3.7; P.push(izq ? ramp([X1, y], [E, y + 0.9]) : ramp([X0, y], [E, y + 0.9]));
    const lo = izq ? X0 + 0.75 + 0.55 : E + 0.75 + 0.55, hi = izq ? E - 0.75 - 0.55 : X1 - 0.75 - 0.55; P.push({ t: 'desliza', estilo: 'coche', x0: lo, x1: hi, y: y + 2.1, l: 1.1, P: Pp, fase: fase || 0, c }); return y + 3.3; }
  // lianas con racimo de cocos: van a la vez (nunca se juntan), el racimo pasa a 0,38 m de la rampa y lejos de las paredes
  const lianas = (r, xs, fase) => xs.map((x) => ({ t: 'pendulo', estilo: 'liana', x, y: yR(r, x) - 0.52 - 0.42 - 1.7, l: 1.7, amp: 0.42, c: 0, P: 2.6, fase: fase || 0 }));
  // escalera: escalones de ancho w que bajan h, con la huella INCLINADA 0,14 m (en un escalón plano la canica se para)
  function escalera(x0, y0, x1, n, h, estilo) { const p = [], w = (x1 - x0) / n; let x = x0, y = y0; p.push([x, y]); for (let i = 0; i < n; i++) { x += w; y += 0.14; p.push([x, y]); if (i < n - 1) { y += h; p.push([x, y]); } } return Object.assign({ t: 'linea', p }, estilo ? { estilo } : {}); }
  const vee = (y, h, d) => [{ t: 'linea', p: [[X0, y], [3.8 - h / 2, y + d], [3.8 - h / 2, y + d + 0.4]] }, { t: 'linea', p: [[X1, y], [3.8 + h / 2, y + d], [3.8 + h / 2, y + d + 0.4]] }];

  // 1 · EL CIELO DE TINY (TinyQuit). Salida: sobre un banco de nubes. Propias: escalera de nubes-Tiny, ráfagas que cambian
  // de lado, nube-Tiny grande que se traga y suelta en lluvia, molinillos de papel (uno grande y dos gemelos). Final: escalinata de nubes.
  function cielo() { const P = salida('nube');
    [[3.6, 0], [5.3, 1], [7.0, 0], [8.7, 1], [10.4, 0]].forEach(([y, o]) => (o ? [2.7, 4.9] : [1.6, 3.8, 6.0]).forEach((x) => P.push({ t: 'nube', x, y, r: 0.5 })));
    P.push({ t: 'zona', ef: 'viento', x0: X0, x1: X1, y0: 11.6, y1: 17.2, fx: 4.5, P: 2.2 });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 17.6, cx: 3.8, hueco: 0.95, y1: 19.0, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 19.4, w: 0.95, out: [3.8, 21.3], estilo: 'nube', lluvia: [1.9, 5.7], junta: 4, espera: 3.5 });
    P.push({ t: 'molino', x: 3.8, y: 24.0, r: 1.8, n: 6, w: 0.9, estilo: 'molinillo' });
    P.push({ t: 'zona', ef: 'viento', x0: X0, x1: X1, y0: 26.0, y1: 31.4, fx: 6.2, P: 1.5, fase: 0.8 });
    [[28.5, [1.6, 3.8, 6.0]], [30.2, [2.7, 4.9]]].forEach(([y, xs]) => xs.forEach((x) => P.push({ t: 'nube', x, y, r: 0.5 })));
    P.push(ramp([X0, 32.6], [6.0, 33.6]), ramp([X1, 35.6], [1.6, 36.7]), ramp([X0, 38.7], [6.0, 39.8]));
    // (14 dic) tramo nuevo para llegar a ~30 s: molinillos gemelos que giran al revés con viento entre medias
    P.push({ t: 'molino', x: 2.25, y: 42.4, r: 1.15, n: 5, w: 1.3, estilo: 'molinillo' }, { t: 'molino', x: 5.35, y: 42.4, r: 1.15, n: 5, w: -1.3, estilo: 'molinillo' });
    P.push({ t: 'zona', ef: 'viento', x0: X0, x1: X1, y0: 44.2, y1: 48.6, fx: 5.0, P: 1.8, fase: 0.3 }, ...[[45.4, [2.2, 5.4]], [47.2, [3.8]]].flatMap(([y, xs]) => xs.map((x) => ({ t: 'nube', x, y, r: 0.5 }))));
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 49.6, cx: 3.8, hueco: 0.95, y1: 51.2, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 51.6, w: 0.95, out: [3.8, 54.0], estilo: 'nube', lluvia: [1.0, 6.6], junta: 5, espera: 4 });
    P.push(ramp([X1, 55.6], [1.4, 56.8]), ramp([X0, 58.6], [6.2, 59.8]));
    [[1.7, 61.4], [3.4, 62.7], [5.1, 64.0], [5.9, 65.7], [4.4, 67.1], [2.8, 68.4], [1.7, 69.8]].forEach(([x, y]) => P.push({ t: 'nube', x, y, r: 0.48 }));
    P.push(ramp([X1, 71.6], [1.2, 72.8]));
    P.push(...fin(74.8)); hueco(P, 31.9, 2.8); P.push({ t: 'cartel', x: 3.8, y: 33.2, w: 4.6, marca: 'TinyQuit' }); return P; }

  // 2 · MONTAÑA DE CARAMELO. Salida: tarro de cristal estrecho. Propias: gominolas (clavos), río de chocolate (cintas rápidas),
  // piruleta-péndulo, bastones elásticos, barras de CHICLE (la barra es de chicle), esclusa de chocolate, macarons. Final: camino de chicle.
  function caramelo() { const P = salida('tarro', 1.9, 5.7);
    P.push(pegs(3.4, 6));
    P.push({ t: 'cinta', a: [X0, 9.6], b: [6.2, 10.5], v: 3.2, estilo: 'chocolate' }, { t: 'cinta', a: [X1, 11.8], b: [1.6, 12.7], v: 2.4, estilo: 'chocolate' });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 14.0, cx: 3.8, hueco: 1.0, y1: 15.4, cuello: 0.2 }, { t: 'pendulo', x: 5.25, y: 15.95, l: 1.7, amp: 0.8, c: 0.42, P: 2.4 }, ramp([X0, 18.4], [5.9, 19.4]));
    P.push(ramp([X1, 21.0], [1.5, 22.1]), { t: 'goma', a: [X0, 21.4], b: [X0, 23.0] }, ramp([X0, 23.8], [6.1, 24.9]),       { t: 'goma', a: [X1, 24.2], b: [X1, 25.8] }, ramp([X1, 26.6], [1.5, 27.7]), { t: 'zona', ef: 'pegajoso', x0: 3.2, x1: 5.4, y0: 26.2, y1: 27.6 });
    P.push({ t: 'esclusa', x0: X0, x1: X1, y: 29.4, v: 0.4, need: 6, wait: 2.2, trig: 28.3, estilo: 'chocolate' });
    P.push(...[[5.4, 31.4, 0.42], [3.0, 32.2, 0.42], [6.2, 33.6, 0.38], [4.2, 34.2, 0.38], [1.8, 33.9, 0.38]].map(([x, y, r]) => ({ t: 'rebotador', x, y, r })));
    P.push({ t: 'linea', p: [[X0, 35.6], [3.3, 37.0], [3.3, 37.4]] }, { t: 'linea', p: [[X1, 35.6], [4.3, 37.0], [4.3, 37.4]] }, { t: 'pendulo', x: 2.35, y: 37.95, l: 1.7, amp: 0.8, c: -0.42, P: 2.1, fase: 0.9 }, ramp([X1, 40.4], [1.7, 41.4]));
    P.push(ramp([X1, 43.0], [1.3, 44.2]), { t: 'zona', ef: 'pegajoso', x0: 3.2, x1: 5.0, y0: 42.6, y1: 44.1 }, ramp([X0, 45.8], [6.4, 47.0]), { t: 'zona', ef: 'pegajoso', x0: 2.2, x1: 4.0, y0: 45.4, y1: 46.9 });
    P.push(...fin(49.0)); return P; }

  // 3 · ISLA DEL AHORRO (TinySave). Salida: caja fuerte. Propias: tejados de casas, SAVY-HUCHA que se traga y escupe al azar
  // (la 2.ª junta 4), balanzas, cintas de monedas (una cuesta ARRIBA) y trampillas-caja. Final: cinta rápida de monedas.
  function ahorro() { const P = salida('caja');
    // tejados (14 dic, en vez de clavos: los clavos ya solo salen en caramelo y hielo)
    [[4.0, 0], [5.6, 1], [7.2, 0]].forEach(([y, o]) => (o ? [2.7, 4.9] : [1.6, 3.8, 6.0]).forEach((x) => P.push({ t: 'linea', p: [[x - 0.55, y + 0.35], [x, y], [x + 0.55, y + 0.35]] })));
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 8.1, cx: 3.8, hueco: 1.05, y1: 10.4, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 10.8, w: 1.05, out: [3.8, 13.6] }, { t: 'linea', p: [[1.4, 15.1], [3.8, 14.2], [6.2, 15.1]] });
    P.push({ t: 'subebaja', x: 1.9, y: 17.0, l: 1.5 }, { t: 'subebaja', x: 5.7, y: 17.0, l: 1.5 });
    P.push({ t: 'cinta', a: [X0, 19.9], b: [6.0, 20.7], v: 2.6 }, { t: 'cinta', a: [X1, 22.2], b: [1.3, 23.1], v: -0.8 }, { t: 'cinta', a: [X0, 24.6], b: [6.0, 25.4], v: 1.2 });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 27.0, cx: 3.8, hueco: 0.95, y1: 28.6, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 29.0, w: 0.95, out: [3.8, 31.8], lluvia: [1.8, 5.8], junta: 4, espera: 4 }, { t: 'linea', p: [[1.2, 33.3], [3.8, 32.4], [6.4, 33.3]] });
    P.push({ t: 'subebaja', x: 2.6, y: 35.2, l: 1.7 }, { t: 'subebaja', x: 5.0, y: 36.8, l: 1.7 });
    [[38.6, 1], [40.2, 0]].forEach(([y, o]) => (o ? [2.7, 4.9] : [1.6, 3.8, 6.0]).forEach((x) => P.push({ t: 'linea', p: [[x - 0.55, y + 0.35], [x, y], [x + 0.55, y + 0.35]] })));
    P.push({ t: 'trampilla', a: [X0, 42.9], b: [3.8, 43.2], P: 3.0, cerrada: 1.25, fase: 0.3, estilo: 'caja' }, { t: 'trampilla', a: [X1, 42.9], b: [3.8, 43.2], P: 3.0, cerrada: 1.25, fase: 0.3, estilo: 'caja' });
    P.push({ t: 'cinta', a: [X1, 47.4], b: [1.2, 48.2], v: 1.4 }, ramp([X0, 50.0], [6.3, 51.0]));
    P.push({ t: 'cinta', a: [X1, 53.0], b: [1.2, 53.9], v: 3.2 });
    P.push(...fin(56.0), { t: 'cartel', x: 3.8, y: 45.3, w: 4.6, marca: 'TinySave' }); return P; }

  // 4 · CASTILLO DE HIELO. Salida: dentro de un iglú. Propias: carámbanos (clavos de hielo), toboganes de hielo sin roce, copo
  // gigante, media tubería con agujero, BARRA DE HIELO que se raja y se rompe con la 3.ª canica, bobsleigh con muros de nieve,
  // copos gemelos. Final: bajada de trineo larga. Sin cartel (Jose 9 dic).
  function hielo() { const P = salida('iglu', 1.3, 6.3);
    P.push(pegs(3.4, 5, { estilo: 'hielo' }));
    P.push(ramp([X0, 9.0], [6.4, 10.6]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.4, y0: 8.4, y1: 10.6 }, ramp([X1, 12.2], [2.4, 13.5]), { t: 'zona', ef: 'hielo', x0: 2.4, x1: X1, y0: 11.6, y1: 13.5 });
    P.push({ t: 'molino', x: 3.8, y: 17.0, r: 1.6, n: 6, w: -1.3, estilo: 'copo' });
    P.push({ t: 'linea', p: [[X0, 20.0], [1.2, 21.6], [2.4, 22.4], [3.35, 22.6], [3.35, 23.2]] }, { t: 'linea', p: [[X1, 20.0], [6.4, 21.6], [5.2, 22.4], [4.25, 22.6], [4.25, 23.2]] }, { t: 'zona', ef: 'hielo', x0: X0, x1: X1, y0: 19.0, y1: 22.6 });
    P.push(pegs(24.8, 3, { estilo: 'hielo' }));
    P.push({ t: 'rompe', x0: X0, x1: X1, y: 28.6, need: 3, wait: 3.5 });
    P.push(ramp([X0, 30.8], [6.2, 32.2]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.2, y0: 30.2, y1: 32.2 }, { t: 'goma', a: [X1, 31.2], b: [X1, 32.8], estilo: 'nieve' }, ramp([X1, 33.8], [1.4, 35.2]), { t: 'zona', ef: 'hielo', x0: 1.4, x1: X1, y0: 33.2, y1: 35.2 },
      { t: 'goma', a: [X0, 34.2], b: [X0, 35.8], estilo: 'nieve' }, ramp([X0, 36.8], [6.2, 38.2]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.2, y0: 36.2, y1: 38.2 }, { t: 'goma', a: [X1, 37.2], b: [X1, 38.8], estilo: 'nieve' },
      ramp([X1, 39.8], [1.4, 41.2]), { t: 'zona', ef: 'hielo', x0: 1.4, x1: X1, y0: 39.2, y1: 41.2 }, { t: 'goma', a: [X0, 40.2], b: [X0, 41.8], estilo: 'nieve' });
    P.push(...vee(42.8, 1.8, 1.2), { t: 'molino', x: 2.45, y: 45.4, r: 0.95, n: 6, w: 1.9, estilo: 'copo' }, { t: 'molino', x: 5.15, y: 45.4, r: 0.95, n: 6, w: -1.9, estilo: 'copo' });
    P.push(ramp([X0, 48.2], [6.4, 49.8]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.4, y0: 47.6, y1: 49.8 }, ramp([X1, 51.6], [1.2, 53.2]), { t: 'zona', ef: 'hielo', x0: 1.2, x1: X1, y0: 51.0, y1: 53.2 });
    P.push(pegs(55.0, 2, { estilo: 'hielo' }));
    P.push(ramp([X0, 57.8], [6.4, 59.4]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.4, y0: 57.2, y1: 59.4 }, ramp([X1, 61.2], [1.2, 62.8]), { t: 'zona', ef: 'hielo', x0: 1.2, x1: X1, y0: 60.6, y1: 62.8 }, ramp([X0, 64.6], [6.4, 66.2]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.4, y0: 64.0, y1: 66.2 });
    P.push(...fin(68.2)); return P; }

  // 5 · EL VOLCÁN. Salida: cuenco de roca. Propias: lluvia de rocas, CRÁTER con géiser, suelo de géiseres por turnos, PEDRUSCOS
  // que bajan rodando, columnas de basalto. Final: cinta de lava que CAMBIA de sentido. (Sin boca de lava: Jose 9 dic.)
  function volcan() { const P = salida('roca');
    [[4.0, [1.6, 3.8, 6.0]], [5.8, [2.7, 4.9]], [7.6, [1.6, 3.8, 6.0]]].forEach(([y, xs]) => xs.forEach((x) => P.push({ t: 'rebotador', x, y, r: 0.42 })));
    P.push({ t: 'linea', p: [[X0, 11.6], [2.6, 13.5], [3.35, 13.85], [3.35, 14.4]] }, { t: 'linea', p: [[X1, 11.6], [5.0, 13.5], [4.25, 13.85], [4.25, 14.4]] }, { t: 'geiser', x: 3.8, y: 14.0, w: 1.6, h: 1.3, P: 1.1, on: 0.28, F: 28 });
    // pedrusco 1: rampa larga por la que baja rodando una roca enorme cada 3,4 s
    P.push(ramp([X0, 16.6], [6.4, 18.4]), { t: 'pedrusco', a: [0.9, 16.4], b: [6.3, 18.6], r: 0.75, dir: 1, P: 2.6 }, ramp([X1, 20.6], [1.2, 22.0]));
    P.push(ramp([X0, 24.5], [6.4, 25.5]), ...[[1.8, 0], [3.6, 0.6], [5.4, 1.2]].map(([x, f]) => ({ t: 'geiser', x, y: 24.5 + (x - X0) / 6.3 * 1.0, w: 1.1, h: 2.0, P: 1.5, on: 0.4, F: 34, fase: f })));
    // columnas de basalto: escalones hexagonales hacia los dos lados
    P.push(escalera(X1, 27.6, 3.9, 3, 0.5, 'basalto'), escalera(X0, 30.4, 3.7, 3, 0.5, 'basalto'));
    // pedrusco 2: al revés y más rápido
    P.push(ramp([X1, 38.0], [1.2, 39.6]), { t: 'pedrusco', a: [6.7, 37.8], b: [1.3, 39.8], r: 0.65, dir: -1, P: 2.3, fase: 1.1 }, ramp([X0, 41.8], [6.4, 43.0]));
    // cráter 3: el géiser sopla a destiempo (baraja justo antes del final)
    P.push({ t: 'linea', p: [[X0, 44.6], [2.6, 46.4], [3.35, 46.75], [3.35, 47.3]] }, { t: 'linea', p: [[X1, 44.6], [5.0, 46.4], [4.25, 46.75], [4.25, 47.3]] }, { t: 'geiser', x: 3.8, y: 46.9, w: 1.6, h: 1.3, P: 1.2, on: 0.3, F: 30, fase: 0.9 });
    P.push({ t: 'cinta', a: [X0, 49.2], b: [6.4, 50.0], v: 3.0, estilo: 'lava', cambia: 1.2 }, ramp([X1, 51.8], [1.3, 52.8]), { t: 'cinta', a: [X0, 54.4], b: [6.4, 55.2], v: 3.0, estilo: 'lava', cambia: 1.0, fase: 0.4 });
    P.push(...fin(57.2)); hueco(P, 36.5, -3.4); return P; }

  // 6 · FÁBRICA DE JUGUETES (14 dic). Salida: caja de juguetes a la IZQUIERDA. Propias: pasillo de PUÑOS DE MUELLE, YOYÓS que
  // suben y bajan, PLATAFORMA de bloques que cruza un hueco (si no está, caes al camino largo de abajo). Final: escalera de bloques.
  function juguetes() { const P = salida('juguetes', X0, 4.3);
    P.push(ramp([X0, 3.4], [5.8, 4.5])); /* hueco ancho: aquí llegan las 10 a la vez */
    // pasillo de pistones: pared en V que lleva a un pasillo vertical y puños que salen por turnos de cada lado
    P.push({ t: 'linea', p: [[X1, 5.8], [5.4, 7.0], [5.4, 15.2]] }, { t: 'linea', p: [[X0, 5.8], [2.2, 7.0], [2.2, 15.2]] });
    [[8.0, 1, 0], [9.6, -1, 0.45], [11.2, 1, 0.9], [12.8, -1, 1.35], [14.4, 1, 1.8]].forEach(([y, d, f]) => P.push({ t: 'piston', x: d > 0 ? 2.2 : 5.4, y, dir: d, L: 1.6, h: 0.55, P: 2.2, fase: f }));
    P.push(ramp([1.2, 16.6], [5.9, 17.9]), ramp([X1, 20.0], [1.2, 21.2])); /* hueco ancho: aquí llegan todas juntas (atasco en arco con 0,9 m) */
    // yoyós sobre una rampa larga
    yoyos(P, 22.6, 3, false); P.push(ramp([X1, 25.0], [1.2, 26.2]));
    // plataforma: el suelo tiene un hueco en medio; la plataforma va y viene. Si te pilla, cruzas; si no, caes al camino largo
    P.push(ramp([X1, 28.2], [4.9, 29.0]), { t: 'desliza', estilo: 'plataforma', x0: 3.2, x1: 4.4, y: 29.05, l: 1.7, P: 2.6, pend: -0.1 }, ramp([2.7, 29.1], [1.2, 29.7]));
    P.push(ramp([4.2, 30.6], [6.4, 31.6]));
    P.push(ramp([X1, 33.4], [1.2, 34.6]));
    // segundo pasillo de puños, más ancho y en zigzag
    // puños en las caídas: la rampa acaba a 1,5 m de la pared y el puño sale de esa pared por el hueco (en reposo deja 0,9 m libres)
    P.push(ramp([X0, 36.0], [5.8, 37.1]), { t: 'piston', x: X1, y: 37.9, dir: -1, L: 1.2, h: 0.5, P: 1.9 });
    yoyos(P, 39.0, 2, true); P.push(ramp([X0, 41.4], [5.8, 42.5]), { t: 'piston', x: X1, y: 43.3, dir: -1, L: 1.45, h: 0.55, P: 1.3, fase: 0.5 }, );
    // 2.ª plataforma: si te pilla, cruzas y te saltas medio final; si no, das la vuelta larga (baraja al final)
    P.push(ramp([X1, 44.6], [4.9, 45.4]), { t: 'desliza', estilo: 'plataforma', x0: 3.2, x1: 4.4, y: 45.45, l: 1.5, P: 2.9, fase: 0.6, pend: -0.1 }, ramp([2.7, 45.5], [1.2, 46.1]), ramp([2.4, 47.0], [6.2, 48.0]), ramp([X1, 49.6], [2.4, 50.5]));
    // FINAL: escalera de bloques de colores (de izquierda a derecha y vuelta)
    P.push(escalera(X1, 52.0, 1.3, 6, 0.32, 'bloques'), escalera(X0, 55.6, 6.3, 6, 0.32, 'bloques'));
    P.push(...fin(59.2)); hueco(P, 15.0, 14.4); [[16.0, -1, 2.25], [17.6, 1, 0.5], [19.2, -1, 0.95], [20.8, 1, 1.4], [22.4, -1, 1.85], [24.0, 1, 0.3], [25.6, -1, 0.75], [27.2, 1, 1.2], [28.8, -1, 1.65]].forEach(([y, d, f]) => P.push({ t: 'piston', x: d > 0 ? 2.2 : 5.4, y, dir: d, L: 1.6, h: 0.55, P: 2.2, fase: f })); return P; }

  // 7 · SELVA CON CASCADAS. Salida: sobre una rama a la DERECHA. Propias: CASCADAS que empujan, LIANAS con cocos que se
  // balancean, PUENTES COLGANTES que se mueven, HOJAS-TRAMPOLÍN que se doblan y lanzan. Final: río tranquilo hasta la meta.
  function selva() { const P = salida('rama', 3.3, X1);
    P.push(ramp([X1, 3.4], [1.9, 4.5])); /* hueco ancho: aquí llegan las 10 a la vez */
    // cascada 1: cae sobre una rampa y empuja hacia abajo y a la izquierda
    P.push(ramp([X0, 6.8], [5.6, 8.4]), { t: 'zona', ef: 'corriente', x0: 1.8, x1: 4.4, y0: 5.2, y1: 8.0, fx: 3, fy: 7 }, ramp([X1, 10.4], [1.6, 11.6]));
    // lianas sobre un pasillo
    { const r = ramp([X0, 14.0], [6.4, 15.8]); P.push(r, ...lianas(r, [3.0, 4.8])); }
    // puente colgante 1 (de izquierda a derecha, con comba)
    P.push({ t: 'linea', p: [[X1, 17.6], [6.0, 18.4]] }, ramp([X0, 19.4], [1.1, 19.9]), { t: 'puente', a: [1.1, 19.9], b: [6.3, 21.3], n: 9, comba: 0.22 });
    P.push(ramp([X1, 22.3], [4.3, 23.0]));
    // BIFURCACIÓN (baraja): caes sobre un pico; a la izquierda la cascada te baja rápido, a la derecha las hojas-trampolín te hacen dar vueltas
    P.push({ t: 'linea', p: [[1.8, 25.0], [3.8, 24.0], [5.8, 25.0]] }, { t: 'linea', p: [[3.8, 24.05], [3.8, 31.2]] }, { t: 'zona', ef: 'corriente', x0: X0, x1: 3.75, y0: 25.0, y1: 31.0, fx: 0, fy: 6 },
      ramp([X0, 26.6], [2.9, 27.4]), ramp([3.75, 28.6], [1.2, 29.4]),
      ...[[X1 - 0.05, 26.0, Math.PI - 0.45], [3.85, 28.2, 0.45], [X1 - 0.05, 30.2, Math.PI - 0.45]].map(([x, y, ang]) => ({ t: 'bisagra', estilo: 'hoja', x, y, ang, l: 2.4, T: 7, k: 12 })));
    // cascada 2: doble, en un pasillo en zigzag
    P.push(ramp([X0, 33.4], [6.2, 34.8]), { t: 'zona', ef: 'corriente', x0: 2.2, x1: 4.8, y0: 32.0, y1: 34.4, fx: 5, fy: 5 }, ramp([X1, 37.0], [1.4, 38.4]), { t: 'zona', ef: 'corriente', x0: 2.8, x1: 5.4, y0: 35.6, y1: 38.0, fx: -5, fy: 5 });
    // DIQUE de troncos: aguanta las canicas, cruje con cada una y se rompe con la 8.ª (baraja)
    // puente colgante 2 (al revés y más largo)
    P.push(ramp([X0, 40.6], [1.6, 41.4]), { t: 'linea', p: [[X1, 40.4], [6.6, 40.9]] }, { t: 'puente', a: [6.6, 40.9], b: [1.3, 42.8], n: 10, comba: 0.3 });
    P.push(ramp([X1, 48.2], [4.3, 48.9]), { t: 'linea', p: [[1.8, 50.9], [3.8, 49.9], [5.8, 50.9]] }, { t: 'linea', p: [[3.8, 49.95], [3.8, 55.6]] }, { t: 'zona', ef: 'corriente', x0: 3.85, x1: X1, y0: 50.9, y1: 55.4, fx: 0, fy: 6 }, ramp([X1, 52.2], [4.7, 53.0]),
      ...[[X0 + 0.05, 51.6, 0.45], [3.75, 53.6, Math.PI - 0.45]].map(([x, y, ang]) => ({ t: 'bisagra', estilo: 'hoja', x, y, ang, l: 2.4, T: 7, k: 12 })));
    // FINAL: río tranquilo (frena y arrastra) por una rampa larga hasta la meta
    P.push(ramp([X0, 57.2], [6.4, 59.0]), { t: 'zona', ef: 'agua', x0: X0, x1: 6.4, y0: 56.8, y1: 59.2, fx: 2.5 }, ramp([X1, 61.0], [1.2, 62.4]), { t: 'zona', ef: 'agua', x0: 1.2, x1: X1, y0: 60.6, y1: 62.6, fx: -4 });
    P.push(...fin(64.6)); hueco(P, 39.0, 3.4); P.push({ t: 'rompe', estilo: 'dique', x0: X0, x1: X1, y: 39.6, need: 8, wait: 5.5 }, ramp([X0, 41.0], [6.0, 41.8])); return P; }

  // 8 · BARCO PIRATA. Salida: barril en el centro. Propias: CUBIERTA que se balancea con el mar (sales por un lado o por el otro),
  // OLAS de tablones que empujan, REMOLINO que te da vueltas. Final: el tablón pirata.
  function mar() { const P = salida('barril', 1.9, 5.7);
    P.push({ t: 'cubierta', x: 3.8, y: 4.4, l: 5.0, amp: 0.32, P: 2.6 });
    P.push(ramp([X0, 6.6], [2.6, 7.6]), ramp([X1, 6.6], [5.0, 7.6]), ramp([2.2, 8.8], [5.8, 9.8]), ramp([X1, 11.6], [1.2, 12.8]));
    // olas: tablones que suben y bajan uno tras otro y empujan hacia la derecha
    P.push({ t: 'olas', x0: X0, x1: 6.5, ya: 14.6, yb: 15.6, A: 0.45, P: 1.4, n: 8 }, { t: 'linea', p: [[X0, 13.8], [X0 + 0.01, 15.0]] });
    P.push(ramp([X1, 17.8], [1.3, 19.0]));
    // ESCOTILLAS de la cubierta: se abren cuando hay 5 canicas esperando (o a los 2,4 s de llegar la primera): caen todas juntas (baraja)
    P.push({ t: 'trampilla', a: [X0, 21.0], b: [3.8, 21.3], P: 3.0, cerrada: 1.2, need: 5, wait: 2.4, zona: [0.3, 7.3, 21.3], estilo: 'escotilla' }, { t: 'trampilla', a: [X1, 21.0], b: [3.8, 21.3], P: 3.0, cerrada: 1.2, need: 5, wait: 2.4, zona: [0.3, 7.3, 21.3], estilo: 'escotilla' });
    P.push(ramp([X0, 27.4], [6.4, 28.6]));
    // cubierta 2 (más pequeña, balanceo rápido)
    P.push({ t: 'cubierta', x: 3.8, y: 31.4, l: 3.8, amp: 0.38, P: 1.9, fase: 0.6 }, { t: 'linea', p: [[3.8, 32.6], [3.8, 36.8]] }, ramp([X0, 33.2], [3.0, 33.9]), ramp([3.75, 34.6], [1.2, 35.4]), ramp([X0, 36.0], [3.0, 36.7]), ramp([X1, 33.2], [5.0, 34.2]), ramp([1.6, 37.6], [5.9, 38.4]));
    P.push({ t: 'olas', x0: 1.1, x1: X1, ya: 42.4 + 0.8, yb: 41.4 + 0.8, A: 0.45, P: 1.2, n: 8, k: -1 });
    // remolino: cuenco que gira y desagua por el centro (cada canica da un número distinto de vueltas)
    P.push({ t: 'linea', p: [[X0, 44.2], [1.0, 45.0], [2.3, 45.6], [3.35, 45.8], [3.35, 45.97]] }, { t: 'linea', p: [[X1, 44.2], [6.6, 45.0], [5.3, 45.6], [4.25, 45.8], [4.25, 45.97]] }, { t: 'zona', ef: 'remolino', x0: 0.8, x1: 6.8, y0: 43.9, y1: 45.9, cx: 3.8, cy: 44.9, giro: 9, hacia: 3, min: 0.2, max: 1.2 });
    P.push(ramp([X0, 47.8], [6.2, 48.6]), ramp([X1, 50.6], [1.4, 51.8]));
    P.push({ t: 'linea', p: [[X0, 53.6], [1.0, 55.8], [2.3, 57.0], [3.35, 57.3], [3.35, 57.9]] }, { t: 'linea', p: [[X1, 53.6], [6.6, 55.8], [5.3, 57.0], [4.25, 57.3], [4.25, 57.9]] }, { t: 'zona', ef: 'remolino', x0: 0.8, x1: 6.8, y0: 53.4, y1: 57.5, cx: 3.8, cy: 55.6, giro: -10, hacia: 3, min: 0.3, max: 2.2 });
    P.push(ramp([X1, 60.0], [1.3, 61.2]));
    // FINAL: el tablón (balanza pirata) sobre el agua
    P.push({ t: 'subebaja', estilo: 'tablon', x: 3.8, y: 63.8, l: 3.2 }, ramp([X0, 66.0], [2.2, 66.8]), ramp([X1, 66.0], [5.4, 66.8]));
    P.push(...fin(68.8)); hueco(P, 46.0, 2.0); hueco(P, 52.0, 4.4); P.push(...['X0', 'X1'].map((k) => ({ t: 'trampilla', a: [k === 'X0' ? X0 : X1, 52.6], b: [3.8, 52.9], P: 3.0, cerrada: 1.2, need: 5, wait: 2.4, zona: [0.3, 7.3, 52.9], estilo: 'escotilla' }))); return P; }

  // 9 · ESTACIÓN ESPACIAL. Salida: cápsula. Propias: INGRAVIDEZ (casi sin peso, a la deriva), ASTEROIDES en órbita, PORTALES
  // (entras y sales por uno de sus aros al azar), LÁSERES que se encienden y apagan. Final: aterrizaje a cámara lenta.
  function espacio() { const P = salida('capsula', 1.3, 6.3);
    P.push({ t: 'zona', ef: 'ingravidez', x0: X0, x1: X1, y0: 3.0, y1: 11.0, g: 0.16 }, { t: 'orbita', x: 3.8, y: 7.0, R: 2.1, n: 4, r: 0.45, w: 0.9 });
    P.push(ramp([X0, 12.2], [6.4, 13.6]), ramp([X1, 15.4], [1.2, 16.6]));
    // portal 1: al fondo de un cuenco; sales por la izquierda o por la derecha
    P.push(...vee(18.4, 1.2, 1.4), { t: 'portal', a: [3.8, 20.0], r: 0.5, outs: [[1.2, 22.4], [6.4, 22.4], [5.8, 14.4]] }, { t: 'linea', p: [[X0, 21.0], [X0 + 0.01, 22.0]] });
    P.push(ramp([X0, 23.6], [3.4, 24.4]), ramp([X1, 23.6], [4.2, 24.4]));
    // ESCLUSA DE AIRE: se cierra hasta que entran 6 (o pasan 2,5 s) y se abre de golpe
    // láseres en zigzag: encendidos te mandan al otro lado, apagados pasas recto
    P.push({ t: 'linea', p: [[X0, 25.6], [1.6, 26.4]] }, { t: 'linea', p: [[X1, 25.6], [6.0, 26.4]] }, { t: 'laser', a: [1.6, 27.4], b: [4.4, 28.6], P: 1.6, on: 0.5 }, { t: 'laser', a: [6.0, 29.4], b: [3.2, 30.6], P: 1.6, on: 0.5, fase: 0.8 }, { t: 'laser', a: [1.6, 31.4], b: [4.4, 32.6], P: 1.4, on: 0.5, fase: 0.3 }, { t: 'laser', a: [6.0, 33.4], b: [3.2, 34.6], P: 1.4, on: 0.5, fase: 1.0 });
    P.push(ramp([X0, 36.6], [6.4, 37.8]));
    // ingravidez 2 con dos órbitas
    P.push({ t: 'zona', ef: 'ingravidez', x0: X0, x1: X1, y0: 38.6, y1: 47.0, g: 0.19 }, { t: 'orbita', x: 2.3, y: 41.6, R: 1.3, n: 3, r: 0.38, w: -1.2 }, { t: 'orbita', x: 5.3, y: 44.4, R: 1.3, n: 3, r: 0.38, w: 1.2 });
    P.push(ramp([X1, 48.2], [1.2, 49.4]));
    // portal 2: tres salidas
    P.push(...vee(51.0, 1.2, 1.4), { t: 'portal', a: [3.8, 52.6], r: 0.5, outs: [[1.1, 55.0], [6.5, 55.0], [5.6, 47.6], [2.0, 47.4]] });
    P.push(ramp([X0, 56.6], [3.2, 57.4]), ramp([X1, 56.6], [4.4, 57.4]));
    P.push({ t: 'laser', a: [1.0, 58.6], b: [4.6, 60.0], P: 1.5, on: 0.55 }, { t: 'laser', a: [6.6, 61.0], b: [3.0, 62.4], P: 1.5, on: 0.55, fase: 0.7 });
    P.push(ramp([X0, 64.2], [6.4, 65.4]), ramp([X1, 67.4], [1.2, 68.6]));
    // FINAL: aterrizaje a cámara lenta (ingravidez hasta la meta)
    P.push({ t: 'zona', ef: 'ingravidez', x0: X0, x1: X1, y0: 69.4, y1: 75.6, g: 0.1 }, { t: 'orbita', x: 3.8, y: 72.6, R: 1.7, n: 3, r: 0.4, w: 1.0 });
    P.push(...fin(76.0)); hueco(P, 24.8, 3.0); P.push({ t: 'esclusa', x0: X0, x1: X1, y: 26.4, v: 0.4, need: 6, wait: 2.5, trig: 25.3, estilo: 'airlock' }); hueco(P, 11.2, 2.0); P.find((q) => q.t === 'zona' && q.y0 === 3.0).y1 = 13.0;
    hueco(P, 69.0, 3.6); P.push({ t: 'laser', a: [1.0, 69.6], b: [4.6, 71.0], P: 1.3, on: 0.5, fase: 0.2 }, { t: 'laser', a: [6.6, 71.6], b: [3.0, 72.6], P: 1.3, on: 0.5, fase: 0.9 }); return P; }

  // 10 · LA FERIA. Salida: taquilla de rayas. Propias: GLOBOS que explotan al tercer golpe, COCHES DE CHOQUE, PUERTAS
  // BATIENTES del tren de la bruja. Final: montaña rusa. Cartel de TinyQuit.
  function feria() { const P = salida('taquilla');
    [[4.0, [1.4, 3.0, 4.6, 6.2]], [5.6, [2.2, 3.8, 5.4]], [7.2, [1.4, 3.0, 4.6, 6.2]], [8.8, [2.2, 3.8, 5.4]]].forEach(([y, xs]) => xs.forEach((x) => P.push({ t: 'globo', x, y, r: 0.42, vidas: 3 })));
    P.push(ramp([X0, 11.0], [6.4, 12.4]), ramp([X1, 14.4], [1.2, 15.6]));
    // coches de choque sobre una pista que baja hacia la derecha
    choques(P, 17.0, false, 1.6, 0, '#FF5E7A'); choques(P, 20.3, true, 1.4, 0.5, '#4FC3FF'); P.push(ramp([X0, 23.0], [1.4, 23.3]));
    // puertas batientes: cuelgan sobre las rampas; las canicas las empujan y vuelven solas
    { const r1 = ramp([X0, 24.2], [6.4, 25.6]), r2 = ramp([X1, 27.6], [1.2, 29.0]); P.push(r1, puerta(r1, 2.6), puerta(r1, 4.8), r2, puerta(r2, 5.0), puerta(r2, 2.8)); }
    P.push(ramp([X0, 31.2], [6.4, 32.4]));
    [[34.2, [1.4, 3.0, 4.6, 6.2]], [35.8, [2.2, 3.8, 5.4]], [37.4, [1.4, 3.0, 4.6, 6.2]]].forEach(([y, xs]) => xs.forEach((x) => P.push({ t: 'globo', x, y, r: 0.42, vidas: 3 })));
    choques(P, 39.4, true, 1.3, 0.3, '#FFB13D'); { const r2 = ramp([X0, 43.2], [6.4, 44.6]), r3 = ramp([X1, 46.8], [1.2, 48.0]); P.push(r2, puerta(r2, 3.7), r3, puerta(r3, 4.0)); }
    // FINAL: montaña rusa (subidas y bajadas) de un lado a otro
    // (cada subida, más baja que la bajada anterior: nunca te quedas en un valle)
    P.push({ t: 'linea', estilo: 'rusa', p: [[X0, 50.0], [1.3, 51.4], [2.0, 51.62], [2.6, 51.68], [3.2, 51.95], [3.9, 52.6], [4.6, 52.82], [5.2, 52.88], [5.8, 53.1], [6.4, 53.7]] });
    P.push({ t: 'linea', estilo: 'rusa', p: [[X1, 55.0], [6.3, 56.4], [5.6, 56.62], [5.0, 56.68], [4.4, 56.95], [3.7, 57.6], [3.0, 57.82], [2.4, 57.88], [1.8, 58.1], [1.0, 58.7]] });
    // (14 dic) tramo nuevo antes de la montaña rusa: choques, puertas, globos y choques
    hueco(P, 49.8, 17.8); choques(P, 49.8, false, 1.5, 0.2, '#8E7BFF'); { const r = ramp([X1, 53.2], [1.2, 54.6]); P.push(r, puerta(r, 5.2), puerta(r, 3.0)); }
    [[56.9, [1.4, 3.0, 4.6, 6.2]], [58.5, [2.2, 3.8, 5.4]], [60.1, [1.4, 3.0, 4.6, 6.2]], [61.7, [2.2, 3.8, 5.4]]].forEach(([y, xs]) => xs.forEach((x) => P.push({ t: 'globo', x, y, r: 0.42, vidas: 3 })));
    choques(P, 63.4, false, 1.4, 0.6, '#4CD97B');
    P.push(...fin(60.4 + 17.8)); hueco(P, 29.6, 2.8); P.push({ t: 'cartel', x: 3.8, y: 31.0, w: 4.6, marca: 'TinyQuit' }); return P; }

  // 10 recorridos (Jose 8 dic): al empezar solo el 1.º; si gana TU canica se abre el siguiente.
  // dur = [mín, máx] de lo que tarda de media la 1.ª en llegar (Jose 9 dic: 1-5 ~30 s; 6-10 cada uno más largo, hasta ~40 s)
  const PISTAS = [
    { id: 'cielo', name: 'El cielo de Tiny', tema: 'cielo', marca: 'TinyQuit', oficial: true, ancho: 7.6, dur: [27, 34], piezas: cielo() },
    { id: 'caramelo', name: 'Montaña de caramelo', tema: 'caramelo', oficial: true, ancho: 7.6, dur: [27, 34], piezas: caramelo() },
    { id: 'ahorro', name: 'Isla del Ahorro', tema: 'ahorro', marca: 'TinySave', oficial: true, ancho: 7.6, dur: [27, 34], piezas: ahorro() },
    { id: 'hielo', name: 'Castillo de hielo', tema: 'hielo', oficial: true, ancho: 7.6, dur: [27, 34], piezas: hielo() },
    { id: 'volcan', name: 'El volcán', tema: 'volcan', oficial: true, ancho: 7.6, dur: [27, 34], piezas: volcan() },
    { id: 'juguetes', name: 'Fábrica de juguetes', tema: 'juguetes', oficial: true, ancho: 7.6, dur: [30, 34.5], piezas: juguetes() },
    { id: 'selva', name: 'Selva con cascadas', tema: 'selva', oficial: true, ancho: 7.6, dur: [32, 36.5], piezas: selva() },
    { id: 'mar', name: 'Barco pirata', tema: 'mar', oficial: true, ancho: 7.6, dur: [33, 37.5], piezas: mar() },
    { id: 'espacio', name: 'Estación espacial', tema: 'espacio', oficial: true, ancho: 7.6, dur: [35, 39.5], piezas: espacio() },
    { id: 'feria', name: 'La feria', tema: 'feria', marca: 'TinyQuit', oficial: true, ancho: 7.6, dur: [37, 41.5], piezas: feria() },
  ];
  root.TQCanicasDatos = { CANICAS, TEMAS, PISTAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TQCanicasDatos;
})(typeof window !== 'undefined' ? window : globalThis);
