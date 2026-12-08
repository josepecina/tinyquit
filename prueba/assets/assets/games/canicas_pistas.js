/* =====================================================================
 * TinyQuit · Carrera de canicas · DATOS (canicas, temas y recorridos)
 * ---------------------------------------------------------------------
 * Un recorrido NUEVO = una entrada en PISTAS con piezas del catálogo de canicas.js
 * (marco, salida, rampa, linea, clavos, molino, subebaja, trampilla, pendulo,
 * rebotador, goma, embudo, meta, bandeja, cartel). El motor, la cámara, el dibujo,
 * el menú, la cuenta atrás, el marcador y el podio NO se tocan.
 * Unidades: metros, y hacia ABAJO. Ancho útil: x 0.3 … 7.3 (ancho 7.6).
 * Estándares que tiene que pasar cada recorrido: canicas_bot.js → CANICAS_OK
 * (hoja-de-ruta-juegos § Canicas · «Estándares de un recorrido»).
 * ===================================================================== */
(function (root) {
  'use strict';
  // 10 canicas (Jose 7-8 dic). Se pintan una vez a alta resolución (nítidas en cualquier pantalla) y luego solo se giran.
  const CANICAS = [
    { id: 'lava', name: 'Lava', c: ['#FFB14D', '#E0401F', '#8E1B0E'], pat: 'remolino', p: '#FFE36B' },
    { id: 'oceano', name: 'Océano', c: ['#7FD8FF', '#2A7FE0', '#123E8C'], pat: 'ondas', p: '#EFFCFF' },
    { id: 'menta', name: 'Menta', c: ['#B8F7D8', '#2FBF7E', '#137048'], pat: 'rayas', p: '#FFFFFF' },
    { id: 'galaxia', name: 'Galaxia', c: ['#8D6BFF', '#3A2399', '#120A3D'], pat: 'estrellas', p: '#FFF6B8' },
    { id: 'chicle', name: 'Chicle', c: ['#FFD0E6', '#F06BAE', '#A8236A'], pat: 'lunares', p: '#FFFFFF' },
    { id: 'limon', name: 'Limón', c: ['#FFF7A1', '#F2C200', '#9C7400'], pat: 'gajos', p: '#FFFFFF' },
    { id: 'gato', name: 'Ojo de gato', c: ['#F2FAFF', '#A9D3F0', '#5C8DB8'], pat: 'ojo', p: '#21B36B' },
    { id: 'arcoiris', name: 'Arcoíris', c: ['#FFFFFF', '#FFFFFF', '#7A6BB0'], pat: 'arcoiris', p: '' },
    { id: 'perla', name: 'Perla', c: ['#FFFFFF', '#EDE3D4', '#A99A86'], pat: 'nacar', p: '#FFD9EC' },
    { id: 'tiny', name: 'Tiny', c: ['#FFFFFF', '#D6E9F8', '#8FB3D4'], pat: 'tiny', p: '#22324F' },
  ];
  // Temas: colores del cielo, capas de fondo, raíles y piezas. El dibujo del fondo de cada tema va en canicas.js (FONDOS).
  const TEMAS = {
    caramelo: {
      cielo: ['#FFC9E3', '#FFE3D1', '#FFF6E6'], sol: '#FFF4B8',
      montes: [['#E9B8F2', '#D79BE8'], ['#FFB3D1', '#F58DB8'], ['#9EE6CF', '#64CFAE']],
      rail: ['#FFFFFF', '#FF7FB3', '#C94E86'], raya: '#FFFFFF', marco: ['#FFE7C2', '#E8B97E', '#A8733D'],
      dulces: ['#FF6FA8', '#7FD8FF', '#FFD84D', '#8EE6A6', '#B89BFF', '#FF9E5E'], meta: '#5A2E4A',
      mini: ['#FFC9E3', '#F58DB8', '#64CFAE'],
    },
    // miniaturas de los recorridos que aún no existen (salen con candado en el menú)
    juguetes: { mini: ['#CFE8FF', '#FF8A5C', '#5C7CFA'] }, volcan: { mini: ['#FFD2A8', '#C2452D', '#4A2A2A'] },
    hielo: { mini: ['#E4F6FF', '#8CC8F0', '#FFFFFF'] }, selva: { mini: ['#D8F7C8', '#3FAE5C', '#1E6E52'] },
    mar: { mini: ['#BDEBFF', '#2F8FD8', '#F2D49B'] }, espacio: { mini: ['#2B2560', '#6B4BD6', '#FFE97A'] },
    desierto: { mini: ['#FFE9C2', '#E3A45C', '#B5683A'] }, feria: { mini: ['#FFE3F0', '#FF6F91', '#FFD84D'] },
    nubes: { mini: ['#DDF2FF', '#FFFFFF', '#8FC8F0'] },
  };

  /* ---------- Montaña de caramelo (1.er recorrido oficial · Jose 8 dic: «muy emocionante») ----------
   * 1 Salida → 2 Lluvia de gominolas (clavos) → 3 Embudo → 4 Molino de piruleta → 5 BIFURCACIÓN:
   *   izquierda = sube-y-baja de chocolate + zigzag; derecha = trampilla de galleta + gominolas →
   * 6 Tobogán → 7 Embudo con péndulo que batea → 8 Pinball de macarons → 9 ESCLUSA (retiene a todas y suelta de golpe)
   * → 10 Zigzag con gomas elásticas → 11 Molinos dobles → 12 Sprint final con péndulo → Meta. Lo aleatorio: la salida, los choques y las piezas que se mueven. */
  function caramelo() {
    const P = [];
    const X0 = 0.3, X1 = 7.3, add = (o) => P.push(o);
    add({ t: 'marco', x0: X0, x1: X1, y0: -0.6, y1: 86.6 });
    add({ t: 'salida', x0: X0, x1: X1, y: 2.0, filas: 2 });
    // 2 · Lluvia de gominolas: clavos al tresbolillo (hueco ≥ 0,8 m también en diagonal: si no, se encajan)
    add({ t: 'clavos', x0: X0, x1: X1, y0: 3.2, filas: 7, dy: 0.98, dx: 1.18, r: 0.17, rest: 0.5 });
    // 3 · Embudo al centro
    add({ t: 'embudo', x0: X0, x1: X1, y: 10.3, cx: 3.8, hueco: 1.0, y1: 11.7, cuello: 0.3 });
    // 4 · Molino de piruleta: reparte a izquierda o derecha
    add({ t: 'molino', x: 3.8, y: 13.5, r: 1.05, n: 4, w: 1.7 });
    // 5 · Bifurcación: tejado y pared central
    add({ t: 'linea', p: [[1.4, 15.8], [3.8, 14.85], [6.2, 15.8]] });
    add({ t: 'linea', p: [[3.8, 14.85], [3.8, 30.5]] });
    //   izquierda (x 0.3…3.8): sube-y-baja de chocolate + zigzag corto
    add({ t: 'subebaja', x: 2.05, y: 17.6, l: 1.5 });
    add({ t: 'rampa', a: [X0, 19.3], b: [2.75, 20.1] });
    add({ t: 'rampa', a: [3.8, 21.4], b: [1.35, 22.2] });
    add({ t: 'rampa', a: [X0, 23.5], b: [2.75, 24.3] });
    add({ t: 'rampa', a: [3.8, 25.6], b: [1.35, 26.4] });
    add({ t: 'rampa', a: [X0, 27.7], b: [2.75, 28.5] });
    //   derecha (x 3.8…7.3): trampilla doble de galleta que retiene y suelta de golpe + gominolas
    add({ t: 'trampilla', a: [3.8, 17.4], b: [5.55, 17.7], P: 3.4, cerrada: 2.2, fase: 0.4 });
    add({ t: 'trampilla', a: [X1, 17.4], b: [5.55, 17.7], P: 3.4, cerrada: 2.2, fase: 0.4 });
    add({ t: 'clavos', x0: 3.8, x1: X1, y0: 20.3, filas: 5, dx: 1.2, dy: 1.0, r: 0.17, rest: 0.5 });
    add({ t: 'rampa', a: [X1, 25.6], b: [4.85, 26.5] });
    add({ t: 'rebotador', x: 5.0, y: 28.4, r: 0.34 });
    // 6 · Tobogán: junta las dos ramas
    add({ t: 'rampa', a: [X1, 31.4], b: [1.6, 32.7] });
    // 7 · Embudo + péndulo de piruleta que batea a las canicas al caer (en el aire: nunca hace tapón)
    add({ t: 'embudo', x0: X0, x1: X1, y: 33.4, cx: 3.8, hueco: 1.0, y1: 34.8, cuello: 0.2 });
    add({ t: 'pendulo', x: 5.25, y: 35.15, l: 1.7, amp: 0.8, c: 0.42, P: 2.4 });
    add({ t: 'rampa', a: [X0, 37.6], b: [5.9, 38.6] });
    // 8 · Pinball de macarons
    add({ t: 'rampa', a: [X1, 39.6], b: [4.4, 40.3] });
    add({ t: 'rebotador', x: 2.2, y: 41.4, r: 0.42 });
    add({ t: 'rebotador', x: 4.6, y: 42.2, r: 0.42 });
    add({ t: 'rebotador', x: 1.4, y: 43.6, r: 0.38 });
    add({ t: 'rebotador', x: 3.4, y: 44.2, r: 0.38 });
    add({ t: 'rebotador', x: 5.8, y: 43.9, r: 0.38 });
    // 9 · ESCLUSA: dos compuertas de galleta retienen a TODAS hasta que llegan 8 (o pasan 5 s) y se abren de golpe:
    //   la carrera se vuelve a decidir (Jose 8 dic: «si la tuya sale quinta, queda quinta» → aquí cualquiera remonta)
    add({ t: 'esclusa', x0: X0, x1: X1, y: 45.3, v: 0.4, need: 8, wait: 5, trig: 40.5 });
    add({ t: 'clavos', x0: X0, x1: X1, y0: 49.4, filas: 3, dx: 1.18, dy: 0.98, r: 0.17, rest: 0.5 });
    // 10 · Zigzag con gomas elásticas en los extremos (rebotan y pueden adelantar)
    add({ t: 'rampa', a: [X0, 52.8], b: [6.1, 53.9] });
    add({ t: 'goma', a: [X1, 53.2], b: [X1, 54.8] });
    add({ t: 'rampa', a: [X1, 55.6], b: [1.5, 56.7] });
    add({ t: 'goma', a: [X0, 56.0], b: [X0, 57.6] });
    add({ t: 'rampa', a: [X0, 58.4], b: [6.1, 59.5] });
    add({ t: 'rampa', a: [X1, 61.2], b: [1.5, 62.3] });
    // 11 · Molinos dobles que giran al revés
    add({ t: 'embudo', x0: X0, x1: X1, y: 64.0, cx: 3.8, hueco: 1.8, y1: 65.2, cuello: 0.2 });
    add({ t: 'molino', x: 2.45, y: 67.2, r: 0.95, n: 3, w: 1.9 });
    add({ t: 'molino', x: 5.15, y: 67.2, r: 0.95, n: 3, w: -1.9 });
    add({ t: 'clavos', x0: X0, x1: X1, y0: 69.4, filas: 3, dx: 1.18, dy: 0.98, r: 0.17, rest: 0.5 });
    // 12 · Sprint final: dos rampas largas, embudo y un último péndulo justo antes de la meta (¡foto finish!)
    add({ t: 'rampa', a: [X0, 72.8], b: [6.2, 74.0] });
    add({ t: 'rampa', a: [X1, 75.6], b: [1.4, 76.8] });
    add({ t: 'embudo', x0: X0, x1: X1, y: 78.0, cx: 3.8, hueco: 1.0, y1: 79.6, cuello: 0.3 });
    add({ t: 'pendulo', x: 2.35, y: 80.05, l: 1.7, amp: 0.8, c: -0.42, P: 2.0, fase: 0.5 });
    add({ t: 'meta', y: 82.6 });
    add({ t: 'bandeja', a: [X0, 83.8], b: [X1, 85.4] });
    // cartel de la marca: en el FONDO (detrás del recorrido), dos veces
    add({ t: 'cartel', x: 3.8, y: 6.2, w: 4.6, fondo: 1 });
    add({ t: 'cartel', x: 3.8, y: 54.0, w: 4.6, fondo: 1 });
    return P;
  }

  // 10 recorridos (Jose 8 dic): al principio solo está abierto el 1.º; si gana TU canica, se abre el siguiente.
  // Los que aún no existen salen con candado y «Próximamente».
  const PISTAS = [
    { id: 'caramelo', name: 'Montaña de caramelo', tema: 'caramelo', oficial: true, ancho: 7.6, dur: [32, 62], piezas: caramelo() },
    { id: 'juguetes', name: 'Fábrica de juguetes', tema: 'juguetes', pronto: true },
    { id: 'volcan', name: 'El volcán', tema: 'volcan', pronto: true },
    { id: 'hielo', name: 'Castillo de hielo', tema: 'hielo', pronto: true },
    { id: 'selva', name: 'Selva con cascadas', tema: 'selva', pronto: true },
    { id: 'mar', name: 'Barco pirata', tema: 'mar', pronto: true },
    { id: 'espacio', name: 'Estación espacial', tema: 'espacio', pronto: true },
    { id: 'desierto', name: 'Cañón del desierto', tema: 'desierto', pronto: true },
    { id: 'feria', name: 'La feria', tema: 'feria', pronto: true },
    { id: 'nubes', name: 'Castillo en las nubes', tema: 'nubes', pronto: true },
  ];
  root.TQCanicasDatos = { CANICAS, TEMAS, PISTAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TQCanicasDatos;
})(typeof window !== 'undefined' ? window : globalThis);
