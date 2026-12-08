/* =====================================================================
 * TinyQuit · Carrera de canicas · DATOS (canicas, temas y recorridos)
 * ---------------------------------------------------------------------
 * Un recorrido NUEVO = una entrada en PISTAS (piezas del catálogo de canicas.js:
 * marco, salida, rampa, embudo, meta, bandeja, cartel…). El motor, la cámara, el
 * dibujo, el menú, la cuenta atrás, la barra de posiciones y el podio NO se tocan.
 * Unidades: metros, y hacia ABAJO. Ancho útil típico: 7 m.
 * ===================================================================== */
(function (root) {
  'use strict';
  // 10 canicas (Jose 7 dic): nombre, colores base y dibujo. Se pintan una vez a una imagen y luego solo se giran.
  const CANICAS = [
    { id: 'lava', name: 'Lava', c: ['#FF8A3D', '#D9361E'], pat: 'remolino', p: '#FFD34D' },
    { id: 'oceano', name: 'Océano', c: ['#5CC8FF', '#1E63C9'], pat: 'ondas', p: '#E8FBFF' },
    { id: 'menta', name: 'Menta', c: ['#9CF2C8', '#21A86B'], pat: 'rayas', p: '#FFFFFF' },
    { id: 'galaxia', name: 'Galaxia', c: ['#6B4BD6', '#1B1450'], pat: 'estrellas', p: '#FFF6B8' },
    { id: 'chicle', name: 'Chicle', c: ['#FFB8DA', '#E0559C'], pat: 'lunares', p: '#FFFFFF' },
    { id: 'limon', name: 'Limón', c: ['#FFF27A', '#E8B400'], pat: 'gajos', p: '#FFFFFF' },
    { id: 'gato', name: 'Ojo de gato', c: ['#E9F6FF', '#9FC7E6'], pat: 'ojo', p: '#2BB673' },
    { id: 'arcoiris', name: 'Arcoíris', c: ['#FFFFFF', '#DDE6F5'], pat: 'arcoiris', p: '' },
    { id: 'perla', name: 'Perla', c: ['#FFFDF6', '#E3D7C4'], pat: 'nacar', p: '#FFD9EC' },
    { id: 'tiny', name: 'Tiny', c: ['#FFFFFF', '#CFE3F5'], pat: 'tiny', p: '#22324F' },
  ];
  // Temas (colores de cielo, colinas, raíles y cartel). Cada recorrido elige uno.
  const TEMAS = {
    prueba: { cielo: ['#BFE8FF', '#FFF3DA'], lejos: '#CBE7F7', cerca: '#A8DDB5', rail: ['#FFFFFF', '#F2C6DE', '#C98AB0'], marco: ['#FFE7C2', '#E8B97E', '#B9874D'], meta: '#22324F' },
  };
  // Recorridos. «prueba» (Jose 8 dic): corto (≈12 s) para ver física, cámara, salida, barra, podio y tarjeta. No es oficial.
  const PISTAS = [
    { id: 'prueba', name: 'Pista de prueba', tema: 'prueba', oficial: false, ancho: 7.6,
      piezas: [
        { t: 'marco', x0: 0.3, x1: 7.3, y0: -0.6, y1: 20.2 },
        { t: 'salida', x0: 0.3, x1: 7.3, y: 2.0, filas: 2 },
        { t: 'cartel', x: 2.4, y: 5.4, w: 1.9 }, // colgado entre la 1.ª y la 2.ª rampa: se ve sin tapar a ninguna canica
        { t: 'rampa', a: [0.3, 3.0], b: [6.2, 4.1] },
        { t: 'rampa', a: [7.3, 5.5], b: [1.4, 6.6] },
        { t: 'rampa', a: [0.3, 8.0], b: [6.2, 9.1] },
        { t: 'rampa', a: [7.3, 10.5], b: [1.4, 11.6] },
        { t: 'embudo', x0: 0.3, x1: 7.3, y: 13.0, cx: 3.8, hueco: 1.0, y1: 15.6, cuello: 0.8 },
        { t: 'meta', y: 16.7 },
        { t: 'bandeja', a: [0.3, 17.8], b: [7.3, 19.2] },
      ],
      // centro del recorrido, en orden: sirve para saber quién va primera (barra de posiciones) y para la cámara
      camino: [[3.8, 1.2], [1.0, 3.3], [6.8, 4.4], [6.8, 5.8], [0.9, 6.9], [0.9, 8.2], [6.8, 9.4], [6.8, 10.8], [0.9, 11.9], [0.9, 13.2], [3.8, 15.8], [3.8, 16.9], [6.5, 18.8]],
    },
  ];
  root.TQCanicasDatos = { CANICAS, TEMAS, PISTAS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.TQCanicasDatos;
})(typeof window !== 'undefined' ? window : globalThis);
