/* =====================================================================
 * TinyQuit · Carrera de canicas · DATOS (canicas, temas y recorridos)
 * ---------------------------------------------------------------------
 * Un recorrido = una lista de TRAMOS (SEC) ya probados + el tramo PROPIO de su mundo (Jose 8 dic: «pruebas comunes
 * y una única de cada nivel, inspirada en su mundo») + su tema (colores, piezas dibujadas y fondo en canicas.js).
 * Unidades: metros, y hacia ABAJO. Ancho útil: x 0.3 … 7.3 (ancho 7.6). `m` = espejo (izquierda ↔ derecha).
 * Estándares que tiene que pasar cada recorrido: canicas_bot.js → CANICAS_OK (hoja-de-ruta-juegos § Canicas).
 * ===================================================================== */
(function (root) {
  'use strict';
  // 10 canicas: cada una con un DIBUJO distinto (Jose 8 dic: Lava y Océano eran las dos espirales)
  const CANICAS = [
    { id: 'lava', name: 'Lava', c: ['#5A3A33', '#3A2420', '#1E1210'], pat: 'grietas', p: '#FF7A1F' },
    { id: 'oceano', name: 'Océano', c: ['#7FD8FF', '#2A7FE0', '#123E8C'], pat: 'olas', p: '#EFFCFF' },
    { id: 'menta', name: 'Menta', c: ['#B8F7D8', '#2FBF7E', '#137048'], pat: 'rayas', p: '#FFFFFF' },
    { id: 'galaxia', name: 'Galaxia', c: ['#8D6BFF', '#3A2399', '#120A3D'], pat: 'estrellas', p: '#FFF6B8' },
    { id: 'chicle', name: 'Chicle', c: ['#FFD0E6', '#F06BAE', '#A8236A'], pat: 'lunares', p: '#FFFFFF' },
    { id: 'limon', name: 'Limón', c: ['#FFF7A1', '#F2C200', '#9C7400'], pat: 'gajos', p: '#FFFFFF' },
    { id: 'gato', name: 'Ojo de gato', c: ['#F2FAFF', '#A9D3F0', '#5C8DB8'], pat: 'ojo', p: '#21B36B' },
    { id: 'arcoiris', name: 'Arcoíris', c: ['#FFFFFF', '#FFFFFF', '#7A6BB0'], pat: 'arcoiris', p: '' },
    { id: 'perla', name: 'Perla', c: ['#FFFFFF', '#EDE3D4', '#A99A86'], pat: 'nacar', p: '#FFD9EC' },
    { id: 'tiny', name: 'Tiny', c: ['#FFFFFF', '#D6E9F8', '#8FB3D4'], pat: 'tiny', p: '#22324F' },
  ];
  // Temas: colores de raíles y piezas, cómo se dibujan clavos y rebotadores, y qué fondo lleva (FONDOS en canicas.js)
  const TEMAS = {
    cielo: { fondo: 'cielo', rail: ['#FFFFFF', '#5DB8F2', '#2E7FC4'], raya: '#FFFFFF', marco: ['#FFFFFF', '#CFE6F7', '#8DB6D9'], clavo: 'estrella', bump: 'globo',
      dulces: ['#FFD84D', '#FF8FB0', '#7FD8FF', '#8EE6A6', '#B89BFF', '#FFB14D'], meta: '#22324F', acento: '#2E9BE6', mini: ['#BFE6FF', '#8EE6A6', '#FFFFFF'] },
    caramelo: { fondo: 'caramelo', rail: ['#FFFFFF', '#FF7FB3', '#C94E86'], raya: '#FFFFFF', marco: ['#FFE7C2', '#E8B97E', '#A8733D'], clavo: 'gominola', bump: 'macaron',
      dulces: ['#FF6FA8', '#7FD8FF', '#FFD84D', '#8EE6A6', '#B89BFF', '#FF9E5E'], meta: '#5A2E4A', acento: '#C94E86', mini: ['#FFC9E3', '#F58DB8', '#64CFAE'] },
    ahorro: { fondo: 'ahorro', rail: ['#FFF6D6', '#F2B705', '#B07A00'], raya: '#FFF1B8', marco: ['#FFF1D6', '#D9A35C', '#8E5B24'], clavo: 'moneda', bump: 'moneda',
      dulces: ['#F2B705', '#1FA87A', '#FF8FB0', '#5DB8F2', '#FFD84D', '#FF9E5E'], meta: '#1E5A47', acento: '#1FA87A', mini: ['#BDEBFF', '#F7DFA0', '#1FA87A'] },
    // miniaturas de los que aún no existen (salen con candado en el menú)
    juguetes: { mini: ['#CFE8FF', '#FF8A5C', '#5C7CFA'] }, volcan: { mini: ['#FFD2A8', '#C2452D', '#4A2A2A'] },
    hielo: { mini: ['#E4F6FF', '#8CC8F0', '#FFFFFF'] }, selva: { mini: ['#D8F7C8', '#3FAE5C', '#1E6E52'] },
    mar: { mini: ['#BDEBFF', '#2F8FD8', '#F2D49B'] }, espacio: { mini: ['#2B2560', '#6B4BD6', '#FFE97A'] }, feria: { mini: ['#FFE3F0', '#FF6F91', '#FFD84D'] },
  };

  /* ---------- TRAMOS comunes (probados con el robot; cada uno devuelve sus piezas y su alto) ---------- */
  const X0 = 0.3, X1 = 7.3, MX = (x, m) => (m ? 7.6 - x : x), P2 = (p, m) => [MX(p[0], m), p[1]];
  const SEC = {
    // lluvia de clavos al tresbolillo (hueco ≥ 0,8 m también en diagonal)
    lluvia: (y, m, f = 7) => ({ h: (f - 1) * 0.98 + 1.2, p: [{ t: 'clavos', x0: X0, x1: X1, y0: y, filas: f, dy: 0.98, dx: 1.18, r: 0.17, rest: 0.5 }] }),
    // nubes saltarinas de Tiny (tramo PROPIO de El cielo de Tiny): rebotan más de lo que entran
    nubes: (y, m, f = 4) => { const p = []; for (let r = 0; r < f; r++) (r % 2 ? [2.7, 4.9] : [1.6, 3.8, 6.0]).forEach((x) => p.push({ t: 'nube', x: MX(x, m), y: y + 0.8 + r * 1.7, r: 0.5 })); return { h: (f - 1) * 1.7 + 2.4, p }; },
    // cinta de monedas (tramo PROPIO de la Isla del Ahorro): una rápida cuesta abajo y otra que tira hacia ARRIBA
    cintas: (y, m) => ({ h: 4.6, p: [{ t: 'cinta', a: P2([X0, y], m), b: P2([6.0, y + 0.9], m), v: 2.4 }, { t: 'cinta', a: P2([X1, y + 2.4], m), b: P2([1.3, y + 3.3], m), v: -0.8 }] }),
    embudoMolino: (y) => ({ h: 4.55, p: [{ t: 'embudo', x0: X0, x1: X1, y, cx: 3.8, hueco: 1.0, y1: y + 1.4, cuello: 0.3 }, { t: 'molino', x: 3.8, y: y + 3.2, r: 1.05, n: 4, w: 1.7 }] }),
    // bifurcación: izquierda sube-y-baja + zigzag; derecha trampilla doble + clavos + rebotador; tobogán que junta
    bifurca: (y, m) => { const p = [{ t: 'linea', p: [P2([1.4, y + 0.95], m), P2([3.8, y], m), P2([6.2, y + 0.95], m)] }, { t: 'linea', p: [[3.8, y], [3.8, y + 15.65]] },
      { t: 'subebaja', x: MX(2.05, m), y: y + 2.75, l: 1.5 }];
      [[X0, 4.45, 2.75], [3.8, 6.55, 1.35], [X0, 8.65, 2.75], [3.8, 10.75, 1.35], [X0, 12.85, 2.75]].forEach(([a, dy, bx]) => p.push({ t: 'rampa', a: P2([a, y + dy], m), b: P2([bx, y + dy + 0.8], m) }));
      p.push({ t: 'trampilla', a: P2([3.8, y + 2.55], m), b: P2([5.55, y + 2.85], m), P: 3.4, cerrada: 2.2, fase: 0.4 }, { t: 'trampilla', a: P2([X1, y + 2.55], m), b: P2([5.55, y + 2.85], m), P: 3.4, cerrada: 2.2, fase: 0.4 });
      p.push({ t: 'clavos', x0: m ? X0 : 3.8, x1: m ? 3.8 : X1, y0: y + 5.45, filas: 5, dx: 1.2, dy: 1.0, r: 0.17, rest: 0.5 }, { t: 'rampa', a: P2([X1, y + 10.75], m), b: P2([4.85, y + 11.65], m) }, { t: 'rebotador', x: MX(5.0, m), y: y + 13.55, r: 0.34 });
      p.push({ t: 'rampa', a: P2([X1, y + 16.55], m), b: P2([1.6, y + 17.85], m) }); return { h: 18.55, p }; },
    // embudo + péndulo que batea en el aire (nunca encima de una rampa) + rampa de salida
    embudoPendulo: (y, m) => ({ h: 6.2, p: [{ t: 'embudo', x0: X0, x1: X1, y, cx: 3.8, hueco: 1.0, y1: y + 1.4, cuello: 0.2 }, { t: 'pendulo', x: MX(5.25, m), y: y + 1.75, l: 1.7, amp: 0.8, c: m ? -0.42 : 0.42, P: 2.4 }, { t: 'rampa', a: P2([X0, y + 4.2], m), b: P2([5.9, y + 5.2], m) }] }),
    pinball: (y, m) => ({ h: 5.7, p: [{ t: 'rampa', a: P2([X1, y], m), b: P2([4.4, y + 0.7], m) }].concat([[2.2, 1.8, 0.42], [4.6, 2.6, 0.42], [1.4, 4.0, 0.38], [3.4, 4.6, 0.38], [5.8, 4.3, 0.38]].map(([x, dy, r]) => ({ t: 'rebotador', x: MX(x, m), y: y + dy, r }))) }),
    // ESCLUSA: retiene a todas hasta que llegan 8 (o pasan 5 s) y suelta de golpe → cualquiera remonta
    esclusa: (y) => ({ h: 7.5, p: [{ t: 'esclusa', x0: X0, x1: X1, y, v: 0.4, need: 8, wait: 5, trig: y - 4.8 }, { t: 'clavos', x0: X0, x1: X1, y0: y + 4.1, filas: 3, dx: 1.18, dy: 0.98, r: 0.17, rest: 0.5 }] }),
    zigzag: (y, m) => ({ h: 11.2, p: [{ t: 'rampa', a: P2([X0, y], m), b: P2([6.1, y + 1.1], m) }, { t: 'goma', a: P2([X1, y + 0.4], m), b: P2([X1, y + 2.0], m) }, { t: 'rampa', a: P2([X1, y + 2.8], m), b: P2([1.5, y + 3.9], m) },
      { t: 'goma', a: P2([X0, y + 3.2], m), b: P2([X0, y + 4.8], m) }, { t: 'rampa', a: P2([X0, y + 5.6], m), b: P2([6.1, y + 6.7], m) }, { t: 'rampa', a: P2([X1, y + 8.4], m), b: P2([1.5, y + 9.5], m) }] }),
    molinos: (y) => ({ h: 8.8, p: [{ t: 'embudo', x0: X0, x1: X1, y, cx: 3.8, hueco: 1.8, y1: y + 1.2, cuello: 0.2 }, { t: 'molino', x: 2.45, y: y + 3.2, r: 0.95, n: 3, w: 1.9 }, { t: 'molino', x: 5.15, y: y + 3.2, r: 0.95, n: 3, w: -1.9 }, { t: 'clavos', x0: X0, x1: X1, y0: y + 5.4, filas: 3, dx: 1.18, dy: 0.98, r: 0.17, rest: 0.5 }] }),
    // sprint final: rampas largas, embudo y un péndulo justo antes de la meta (¡foto finish!)
    sprint: (y, m) => ({ h: 13.8, fin: true, p: [{ t: 'rampa', a: P2([X0, y], m), b: P2([6.2, y + 1.2], m) }, { t: 'rampa', a: P2([X1, y + 2.8], m), b: P2([1.4, y + 4.0], m) }, { t: 'embudo', x0: X0, x1: X1, y: y + 5.2, cx: 3.8, hueco: 1.0, y1: y + 6.8, cuello: 0.3 },
      { t: 'pendulo', x: MX(2.35, m), y: y + 7.25, l: 1.7, amp: 0.8, c: m ? 0.42 : -0.42, P: 2.0, fase: 0.5 }, { t: 'meta', y: y + 9.8 }, { t: 'bandeja', a: [X0, y + 11], b: [X1, y + 12.6] }] }),
  };
  // monta un recorrido: salida + tramos en orden (cada uno empieza donde acaba el anterior) + marco + extras propios
  function montar(lista, extra) { const P = [{ t: 'salida', x0: X0, x1: X1, y: 2.0, filas: 2 }]; let y = 3.2;
    for (const [k, m, a] of lista) { const s = SEC[k](y, m, a); P.push(...s.p); y += s.h; }
    P.unshift({ t: 'marco', x0: X0, x1: X1, y0: -0.6, y1: y }); return P.concat(extra(P) || []); }
  const at = (P, t, i = 0) => P.filter((q) => q.t === t)[i];

  // 10 recorridos (Jose 8 dic): al empezar solo el 1.º; si gana TU canica se abre el siguiente. Orden de Jose:
  // 1.º el de TinyQuit, 2.º Montaña de caramelo, 3.º el de TinySave; los que aún no existen salen con candado.
  const PISTAS = [
    // EL CIELO DE TINY (TinyQuit): propio = nubes saltarinas (al principio y antes del sprint). Cartel grande de TinyQuit.
    { id: 'cielo', name: 'El cielo de Tiny', tema: 'cielo', marca: 'TinyQuit', oficial: true, ancho: 7.6, dur: [30, 62],
      piezas: montar([['nubes', 0, 4], ['embudoMolino'], ['bifurca', 1], ['embudoPendulo', 1], ['pinball', 1], ['esclusa'], ['zigzag', 0], ['molinos'], ['nubes', 1, 3], ['sprint', 0]],
        (P) => [{ t: 'cartel', x: 3.8, y: 6.0, w: 5.2, marca: 'TinyQuit' }, { t: 'cartel', x: 3.8, y: at(P, 'meta').y - 6, w: 5.2, marca: 'TinyQuit' }]) },
    // MONTAÑA DE CARAMELO: propio = chicle pegajoso en el zigzag (frena a la que pasa por encima)
    { id: 'caramelo', name: 'Montaña de caramelo', tema: 'caramelo', marca: 'TinyQuit', oficial: true, ancho: 7.6, dur: [32, 62],
      piezas: montar([['lluvia', 0, 7], ['embudoMolino'], ['bifurca', 0], ['embudoPendulo', 0], ['pinball', 0], ['esclusa'], ['zigzag', 0], ['molinos'], ['sprint', 0]],
        (P) => { const r = P.filter((q) => q.t === 'rampa' && q.a[0] === X0 && q.b[0] === 6.1)[1]; return [{ t: 'zona', ef: 'pegajoso', x0: 2.0, x1: 4.6, y0: r.a[1] - 0.6, y1: r.a[1] + 0.9 }, { t: 'cartel', x: 3.8, y: 6.2, w: 4.6 }]; }) },
    // ISLA DEL AHORRO (TinySave): propio = cintas de monedas (una rápida, otra que sube); cartel de TinySave
    { id: 'ahorro', name: 'Isla del Ahorro', tema: 'ahorro', marca: 'TinySave', oficial: true, ancho: 7.6, dur: [32, 62],
      piezas: montar([['lluvia', 0, 5], ['cintas', 0], ['embudoMolino'], ['bifurca', 1], ['embudoPendulo', 0], ['pinball', 0], ['esclusa'], ['zigzag', 1], ['molinos'], ['sprint', 1]],
        (P) => [{ t: 'cartel', x: 3.8, y: 5.4, w: 5.2, marca: 'TinySave' }, { t: 'cartel', x: 3.8, y: at(P, 'meta').y - 6, w: 5.2, marca: 'TinySave' }]) },
    { id: 'juguetes', name: 'Fábrica de juguetes', tema: 'juguetes', pronto: true },
    { id: 'volcan', name: 'El volcán', tema: 'volcan', pronto: true },
    { id: 'hielo', name: 'Castillo de hielo', tema: 'hielo', pronto: true },
    { id: 'selva', name: 'Selva con cascadas', tema: 'selva', pronto: true },
    { id: 'mar', name: 'Barco pirata', tema: 'mar', pronto: true },
    { id: 'espacio', name: 'Estación espacial', tema: 'espacio', pronto: true },
    { id: 'feria', name: 'La feria', tema: 'feria', pronto: true },
  ];
  root.TQCanicasDatos = { CANICAS, TEMAS, PISTAS, SEC };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TQCanicasDatos;
})(typeof window !== 'undefined' ? window : globalThis);
