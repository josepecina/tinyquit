/* =====================================================================
 * TinyQuit · Carrera de canicas · DATOS (canicas, temas y recorridos)
 * ---------------------------------------------------------------------
 * REGLA (Jose 8 dic, «tipo Fall Guys»): cada recorrido se siente COMPLETAMENTE distinto: su propio recorrido (orden,
 * forma y final), sus pruebas propias inspiradas en su mundo y su fondo. Una prueba se repite como mucho en 2 mundos
 * de cada 10 y nunca con el mismo dibujo. Nada de «siempre embudo + piruleta al final».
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
    juguetes: { mini: ['#CFE8FF', '#FF8A5C', '#5C7CFA'] }, selva: { mini: ['#D8F7C8', '#3FAE5C', '#1E6E52'] },
    mar: { mini: ['#BDEBFF', '#2F8FD8', '#F2D49B'] }, espacio: { mini: ['#2B2560', '#6B4BD6', '#FFE97A'] }, feria: { mini: ['#FFE3F0', '#FF6F91', '#FFD84D'] },
  };
  const X0 = 0.3, X1 = 7.3;
  const ramp = (a, b, ex) => Object.assign({ t: 'rampa', a, b }, ex || {});
  const pegs = (y0, filas, ex) => Object.assign({ t: 'clavos', x0: X0, x1: X1, y0, filas, dy: 0.98, dx: 1.18, r: 0.17, rest: 0.5 }, ex || {});
  const fin = (yMeta) => [{ t: 'meta', y: yMeta }, { t: 'bandeja', a: [X0, yMeta + 1.2], b: [X1, yMeta + 2.8] }, { t: 'marco', x0: X0, x1: X1, y0: -0.6, y1: yMeta + 4.0 }];
  // HUECO para el cartel (Jose 8 dic: nada encima de los carteles): baja todo lo que hay por debajo de y una distancia d
  function hueco(P, Y, d) { const sh = (v) => (v >= Y ? v + d : v); P.forEach((q) => { for (const k of ['y', 'y0', 'y1', 'trig']) if (typeof q[k] === 'number' && !(q.t === 'marco' && k === 'y0')) q[k] = sh(q[k]); for (const k of ['a', 'b', 'out']) if (q[k]) q[k] = [q[k][0], sh(q[k][1])]; if (q.p) q.p = q.p.map((p) => [p[0], sh(p[1])]); }); return P; }
  const sal = { t: 'salida', x0: X0, x1: X1, y: 2.0, filas: 2 };

  // 1 · EL CIELO DE TINY (TinyQuit): aire, rebotes y viento. Propias: escalera de nubes-Tiny, ráfagas que cambian de lado,
  // molinillo gigante, escalinata de nubes. Final: prado largo.
  function cielo() { const P = [sal];
    [[3.6, 0], [5.3, 1], [7.0, 0], [8.7, 1], [10.4, 0]].forEach(([y, o]) => (o ? [2.7, 4.9] : [1.6, 3.8, 6.0]).forEach((x) => P.push({ t: 'nube', x, y, r: 0.5 })));
    P.push({ t: 'zona', ef: 'viento', x0: X0, x1: X1, y0: 11.6, y1: 17.2, fx: 4.5, P: 2.2 });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 17.6, cx: 3.8, hueco: 0.95, y1: 19.0, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 19.4, w: 0.95, out: [3.8, 21.3], estilo: 'nube', lluvia: [1.9, 5.7] });
    P.push({ t: 'molino', x: 3.8, y: 24.0, r: 1.8, n: 6, w: 0.9, estilo: 'molinillo' });
    P.push({ t: 'zona', ef: 'viento', x0: X0, x1: X1, y0: 26.0, y1: 31.4, fx: 6.2, P: 1.5, fase: 0.8 });
    [[28.5, [1.6, 3.8, 6.0]], [30.2, [2.7, 4.9]]].forEach(([y, xs]) => xs.forEach((x) => P.push({ t: 'nube', x, y, r: 0.5 })));
    P.push(ramp([X0, 32.6], [6.0, 33.6]), ramp([X1, 35.6], [1.6, 36.7]), ramp([X0, 38.7], [6.0, 39.8]));
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 41.0, cx: 3.8, hueco: 0.95, y1: 42.6, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 43.0, w: 0.95, out: [3.8, 45.4], estilo: 'nube', lluvia: [1.0, 6.6] });
    [[1.7, 46.6], [3.4, 47.9], [5.1, 49.2], [5.9, 50.9], [4.4, 52.3], [2.8, 53.6], [1.7, 55.0]].forEach(([x, y]) => P.push({ t: 'nube', x, y, r: 0.48 }));
    P.push(ramp([X1, 56.8], [1.0, 58.0]));
    P.push(...fin(60.0)); hueco(P, 31.9, 2.8); P.push({ t: 'cartel', x: 3.8, y: 33.2, w: 4.6, marca: 'TinyQuit' }); return P; }

  // 2 · MONTAÑA DE CARAMELO: pegajoso y dulce. Propias: río de chocolate (cintas rápidas), piruleta-péndulo bajo el embudo,
  // bastones de caramelo elásticos con CHICLE en las rampas, pinball de macarons y un último chicle justo antes de la meta.
  function caramelo() { const P = [sal];
    P.push(pegs(3.4, 6));
    P.push({ t: 'cinta', a: [X0, 9.6], b: [6.2, 10.5], v: 3.2, estilo: 'chocolate' }, { t: 'cinta', a: [X1, 11.8], b: [1.6, 12.7], v: 2.4, estilo: 'chocolate' });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 14.0, cx: 3.8, hueco: 1.0, y1: 15.4, cuello: 0.2 }, { t: 'pendulo', x: 5.25, y: 15.95, l: 1.7, amp: 0.8, c: 0.42, P: 2.4 }, ramp([X0, 18.4], [5.9, 19.4]));
    P.push(ramp([X1, 21.0], [1.5, 22.1]), { t: 'goma', a: [X0, 21.4], b: [X0, 23.0] }, ramp([X0, 23.8], [6.1, 24.9]), { t: 'zona', ef: 'pegajoso', x0: 2.0, x1: 4.6, y0: 23.3, y1: 24.8 },
      { t: 'goma', a: [X1, 24.2], b: [X1, 25.8] }, ramp([X1, 26.6], [1.5, 27.7]), { t: 'zona', ef: 'pegajoso', x0: 3.0, x1: 5.6, y0: 26.2, y1: 27.6 });
    P.push({ t: 'esclusa', x0: X0, x1: X1, y: 29.4, v: 0.4, need: 8, wait: 4, trig: 28.3, estilo: 'chocolate' });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 32.8, cx: 3.8, hueco: 1.0, y1: 34.2, cuello: 0.2 }, { t: 'pendulo', x: 2.35, y: 34.75, l: 1.7, amp: 0.8, c: -0.42, P: 2.1, fase: 0.9 }, ramp([X1, 37.2], [1.7, 38.2]));
    P.push(...[[5.4, 39.4, 0.42], [3.0, 40.2, 0.42], [6.2, 41.6, 0.38], [4.2, 42.2, 0.38], [1.8, 41.9, 0.38]].map(([x, y, r]) => ({ t: 'rebotador', x, y, r })));
    P.push(pegs(43.8, 2), ramp([X0, 46.4], [6.4, 47.7]), { t: 'zona', ef: 'pegajoso', x0: 3.6, x1: 6.0, y0: 46.4, y1: 47.7 }, ramp([X1, 49.2], [1.3, 50.4]));
    P.push(...fin(52.4), { t: 'cartel', x: 3.8, y: 31.1, w: 4.2 }); return P; }

  // 3 · ISLA DEL AHORRO (TinySave): Savy-huchas que se TRAGAN las canicas y las escupen al azar, balanzas, cintas de monedas
  // a distintas velocidades (una tira hacia ARRIBA) y la caja registradora que se abre. Final: cinta rápida a la meta.
  function ahorro() { const P = [sal];
    P.push(pegs(3.4, 4));
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 7.4, cx: 3.8, hueco: 0.95, y1: 9.0, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 9.4, w: 0.95, out: [3.8, 12.2] }, { t: 'linea', p: [[1.4, 13.7], [3.8, 12.8], [6.2, 13.7]] });
    P.push({ t: 'subebaja', x: 1.9, y: 15.6, l: 1.5 }, { t: 'subebaja', x: 5.7, y: 15.6, l: 1.5 });
    P.push({ t: 'cinta', a: [X0, 18.5], b: [6.0, 19.3], v: 2.6 }, { t: 'cinta', a: [X1, 20.8], b: [1.3, 21.7], v: -0.8 }, { t: 'cinta', a: [X0, 23.2], b: [6.0, 24.0], v: 1.2 });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 25.6, cx: 3.8, hueco: 0.95, y1: 27.2, cuello: 0.2 }, { t: 'hucha', x: 3.8, y: 27.6, w: 0.95, out: [3.8, 30.4], lluvia: [1.8, 5.8], junta: 4, espera: 4 }, { t: 'linea', p: [[1.2, 31.9], [3.8, 31.0], [6.4, 31.9]] });
    P.push(pegs(33.4, 4));
    P.push({ t: 'trampilla', a: [X0, 37.9], b: [3.8, 38.2], P: 3.0, cerrada: 1.25, fase: 0.3, estilo: 'caja' }, { t: 'trampilla', a: [X1, 37.9], b: [3.8, 38.2], P: 3.0, cerrada: 1.25, fase: 0.3, estilo: 'caja' });
    P.push({ t: 'cinta', a: [X0, 42.4], b: [6.6, 43.2], v: 3.0 }, ramp([X1, 44.6], [1.0, 45.6]));
    P.push(...fin(47.6), { t: 'cartel', x: 3.8, y: 40.3, w: 4.6, marca: 'TinySave' }); return P; }

  // 4 · CASTILLO DE HIELO: todo RESBALA. Propias: toboganes de hielo (sin roce), copo de nieve gigante, half-pipe de hielo
  // con un agujero en el centro, bobsleigh con muros de nieve elásticos, copos dobles. Final: rampa helada.
  function hielo() { const P = [sal];
    P.push(pegs(3.4, 5, { estilo: 'hielo' }));
    P.push(ramp([X0, 9.0], [6.4, 10.6]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.4, y0: 8.4, y1: 10.6 }, ramp([X1, 12.2], [2.4, 13.5]), { t: 'zona', ef: 'hielo', x0: 2.4, x1: X1, y0: 11.6, y1: 13.5 });
    P.push({ t: 'molino', x: 3.8, y: 17.0, r: 1.6, n: 6, w: -1.3, estilo: 'copo' });
    P.push({ t: 'linea', p: [[X0, 20.0], [1.2, 21.6], [2.4, 22.4], [3.35, 22.6], [3.35, 23.2]] }, { t: 'linea', p: [[X1, 20.0], [6.4, 21.6], [5.2, 22.4], [4.25, 22.6], [4.25, 23.2]] }, { t: 'zona', ef: 'hielo', x0: X0, x1: X1, y0: 19.0, y1: 22.6 });
    P.push(pegs(24.8, 3, { estilo: 'hielo' }));
    P.push({ t: 'esclusa', x0: X0, x1: X1, y: 28.0, v: 0.4, need: 7, wait: 4, trig: 26.9, estilo: 'hielo' });
    P.push(ramp([X0, 32.0], [6.2, 33.4]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.2, y0: 31.4, y1: 33.4 }, { t: 'goma', a: [X1, 32.4], b: [X1, 34.0], estilo: 'nieve' }, ramp([X1, 35.0], [1.4, 36.4]), { t: 'zona', ef: 'hielo', x0: 1.4, x1: X1, y0: 34.4, y1: 36.4 },
      { t: 'goma', a: [X0, 35.4], b: [X0, 37.0], estilo: 'nieve' }, ramp([X0, 38.0], [6.2, 39.4]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.2, y0: 37.4, y1: 39.4 });
    P.push({ t: 'embudo', x0: X0, x1: X1, y: 40.4, cx: 3.8, hueco: 1.8, y1: 41.6, cuello: 0.2 }, { t: 'molino', x: 2.45, y: 43.8, r: 0.95, n: 6, w: 1.9, estilo: 'copo' }, { t: 'molino', x: 5.15, y: 43.8, r: 0.95, n: 6, w: -1.9, estilo: 'copo' });
    P.push(ramp([X0, 46.6], [6.6, 48.2]), { t: 'zona', ef: 'hielo', x0: X0, x1: 6.6, y0: 46.0, y1: 48.2 });
    P.push(...fin(50.2), { t: 'cartel', x: 3.8, y: 29.7, w: 4.2 }); return P; }

  // 5 · EL VOLCÁN: explosivo. Propias: lluvia de rocas, CRÁTERES con géiser que lanza las canicas por los aires, cintas de
  // lava, suelo de géiseres que saltan por turnos. Final: segundo cráter y cinta de lava a la meta.
  function volcan() { const P = [sal];
    [[4.0, [1.6, 3.8, 6.0]], [5.8, [2.7, 4.9]], [7.6, [1.6, 3.8, 6.0]]].forEach(([y, xs]) => xs.forEach((x) => P.push({ t: 'rebotador', x, y, r: 0.42 })));
    P.push({ t: 'linea', p: [[X0, 10.0], [2.6, 11.9], [3.35, 12.25], [3.35, 12.8]] }, { t: 'linea', p: [[X1, 10.0], [5.0, 11.9], [4.25, 12.25], [4.25, 12.8]] }, { t: 'geiser', x: 3.8, y: 12.4, w: 1.6, h: 1.3, P: 1.1, on: 0.28, F: 28 });
    P.push({ t: 'cinta', a: [X0, 14.4], b: [6.4, 15.3], v: 2.8, estilo: 'lava' }, { t: 'cinta', a: [X1, 16.8], b: [1.2, 17.7], v: 2.8, estilo: 'lava' });
    P.push(ramp([X0, 20.5], [6.6, 21.5]), ...[[1.8, 0], [3.6, 0.6], [5.4, 1.2]].map(([x, f]) => ({ t: 'geiser', x, y: 20.5 + (x - X0) / 6.3 * 1.0, w: 1.1, h: 2.0, P: 1.5, on: 0.4, F: 34, fase: f })));
    P.push(pegs(23.8, 3, { estilo: 'roca' }), ...[[1.6, 27.0], [3.8, 27.6], [6.0, 27.0], [2.7, 28.9], [4.9, 28.9]].map(([x, y]) => ({ t: 'rebotador', x, y, r: 0.42 })));
    P.push({ t: 'linea', p: [[X0, 31.4], [2.6, 33.2], [3.35, 33.55], [3.35, 34.1]] }, { t: 'linea', p: [[X1, 31.4], [5.0, 33.2], [4.25, 33.55], [4.25, 34.1]] }, { t: 'hucha', estilo: 'crater', x: 3.8, y: 33.4, w: 0.9, out: [3.8, 33.3], lanza: [3.2, 8.5], junta: 4, espera: 5 });
    P.push({ t: 'cinta', a: [X0, 35.4], b: [6.4, 36.0], v: 2.6, estilo: 'lava', cambia: 1.6 }, ramp([X1, 37.8], [1.3, 38.8]));
    P.push(...fin(40.8)); hueco(P, 30.3, 2.2); P.push({ t: 'cartel', x: 3.8, y: 31.7, w: 4.4 }); return P; }

  // 10 recorridos (Jose 8 dic): al empezar solo el 1.º; si gana TU canica se abre el siguiente.
  const PISTAS = [
    { id: 'cielo', name: 'El cielo de Tiny', tema: 'cielo', marca: 'TinyQuit', oficial: true, ancho: 7.6, dur: [22, 62], piezas: cielo() },
    { id: 'caramelo', name: 'Montaña de caramelo', tema: 'caramelo', oficial: true, ancho: 7.6, dur: [22, 62], piezas: caramelo() },
    { id: 'ahorro', name: 'Isla del Ahorro', tema: 'ahorro', marca: 'TinySave', oficial: true, ancho: 7.6, dur: [22, 62], piezas: ahorro() },
    { id: 'hielo', name: 'Castillo de hielo', tema: 'hielo', oficial: true, ancho: 7.6, dur: [22, 62], piezas: hielo() },
    { id: 'volcan', name: 'El volcán', tema: 'volcan', oficial: true, ancho: 7.6, dur: [18, 62], piezas: volcan() },
    { id: 'juguetes', name: 'Fábrica de juguetes', tema: 'juguetes', pronto: true },
    { id: 'selva', name: 'Selva con cascadas', tema: 'selva', pronto: true },
    { id: 'mar', name: 'Barco pirata', tema: 'mar', pronto: true },
    { id: 'espacio', name: 'Estación espacial', tema: 'espacio', pronto: true },
    { id: 'feria', name: 'La feria', tema: 'feria', pronto: true },
  ];
  root.TQCanicasDatos = { CANICAS, TEMAS, PISTAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TQCanicasDatos;
})(typeof window !== 'undefined' ? window : globalThis);
