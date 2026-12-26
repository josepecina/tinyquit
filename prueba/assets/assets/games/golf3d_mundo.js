/* Golf de leyenda · V10: los 24 últimos hoyos (22 → 45). Se carga ANTES de golf3d.js, que los añade a su lista.
   Aquí van: los datos de cada hoyo, las banderas, los paisajes de 360° (paso «pano») y las piezas nuevas (faro, ruinas, barca, mono…).
   Datos comprobados en webs de los campos y guías (24 dic 2026). Reglas de los números: ver lecciones-golf3d. */
(function () {
  'use strict';
  const L = 'HOYO DE LEYENDA · ';
  /* V10 (Jose 25 dic): el green del Extreme 19th con la forma de África de verdad. 128 radios (de −180° a 180°, en proporción a la elipse rx × rz) sacados de la costa real;
     el norte es el fondo del green. Sirve para cualquier forma: green.shape = lista de 128 números entre 0 y 1. */
  const AFRICA = [.884,.938,.983,.998,.997,.999,1.000,.999,.989,.963,.936,.922,.922,.911,.901,.894,.864,.832,.803,.779,.757,.736,.718,.702,.689,.661,.585,.553,.535,.520,.507,.495,.490,.506,.526,.533,.536,.539,.543,.549,.556,.565,.576,.588,.601,.611,.619,.619,.613,.607,.603,.600,.597,.595,.594,.595,.599,.605,.613,.624,.644,.671,.734,.885,.902,.879,.857,.826,.791,.761,.736,.714,.695,.684,.690,.707,.745,.789,.817,.823,.816,.808,.805,.818,.873,.891,.897,.920,.949,.968,.983,.990,.990,.988,.987,.978,.930,.854,.799,.723,.677,.619,.485,.426,.399,.378,.360,.352,.347,.342,.339,.336,.334,.328,.314,.299,.286,.275,.268,.271,.281,.305,.348,.366,.429,.655,.774,.836];
  const holes = [
    /* ---------- 22–27 ---------- */
    {
      // Extreme 19th, Legend Golf & Safari (Limpopo): par 3 de 361 m; salida en lo alto del monte Hanglip (solo se llega en helicóptero), unos 400 m por encima del green.
      id: 'extreme19', num: 19, par: 3, len: 361, name: 'El salto del Hanglip', course: 'Legend Golf & Safari', where: 'Limpopo · Sudáfrica', tag: L + 'ÁFRICA',
      info: 'Inspirado en el Extreme 19th de Legend Golf & Safari: el par 3 más loco del mundo. Se sale desde lo alto de una montaña a la que solo se llega en helicóptero. ¡Mira cómo cae! Y abajo, un green con la forma de África.', style: 'parkland', flag: 'za', trees: ['acacia', 'acacia', 'bush'], pano: 'hanglip', dry: 0.7, rockS: 1, rock: '#B5714E', dirt: ['#C98B5C', 0.32], incl: 0, camUp: 1.8, look: -0.07, teeRz: 3, fogK: 2.4, caida: 1,
      tee: { x: 0, z: 0 }, cup: { x: 3, z: -360 }, green: { x: 0, z: -356, rx: 22, rz: 27.5, shape: AFRICA, tilt: [0.004, -0.006], bank: 5, bumps: [[-7, -363, 0.14, 5], [6, -345, -0.08, 4]] },
      bunkers: [[-13.5, -346.5, 4.6, 3.6, 0.9], [19.5, -339, 2.2, 5, 0.9], [-1, -379.5, 9, 2.4, 0.9], [19.5, -368.5, 4, 3, 0.9], [-13, -331, 4, 2.2, 0.8]], /* golfo de Guinea, Madagascar, el Mediterráneo, Arabia y el Atlántico sur */ seaZ: null, fair: [[0, -205, 20], [0, -258, 22], [0, -298, 13]],
      bumps: [[0, 1, 142, 2500, 2700], [-150, -20, 105, 6000, 9000], [155, -10, 115, 6000, 9000], [0, -470, 12, 30000, 2600]], undul: [0.4, 0.3], bounds: [-150, 150, 40, -470],
      scenery: [['acacia', -34, -300, 7], ['acacia', 36, -322, 7], ['rock', -8, -96, 6], ['rock', 12, -110, 7]],
    },
    {
      // Nirwana Bali (Greg Norman, 1997), hoyo 7: par 3 de 214 yardas (~196 m) por encima del mar y de una playa, con el green en lo alto del acantilado y el templo de Tanah Lot a la izquierda.
      id: 'nirwana7', num: 7, par: 3, len: 196, name: 'El templo del mar', course: 'Nirwana Bali', where: 'Tanah Lot · Bali', tag: L + 'INDONESIA',
      info: 'Inspirado en el 7 de Nirwana Bali: un golpe largo por encima del mar hasta un green en lo alto del acantilado, con el templo de Tanah Lot a la izquierda. A la derecha hay sitio para respirar.', style: 'parkland', flag: 'id', trees: ['palm', 'palm', 'bush'], pano: 'tanahlot',
      ocean: { z: 80, y: -12 }, land: { abs: 1, drop: 17, edge: 5, rock: '#5E5349', polys: [[[8, 34, 34], [5, -14, 15]], [[95, 40, 78], [98, -110, 76], [78, -240, 68]], [[50, -196, 26], [2, -196, 21]]] },
      tee: { x: 0, z: 0 }, cup: { x: -1, z: -196 }, green: { x: 0, z: -195, rx: 10, rz: 10, tilt: [0.008, -0.004], bank: 3, bumps: [[4, -200, 0.1, 3.5], [-4, -190, -0.06, 3]] },
      bunkers: [[15, -188, 2.4, 4, 0.9], [13.5, -202, 2.4, 3.4, 0.9]], seaZ: null, fair: [[42, -110, 10], [36, -150, 10], [26, -178, 8]],
      bumps: [[0, 6, 1, 300, 300], [90, -100, 6, 1800, 14000]], undul: [0.25, 0.2], bounds: [-120, 150, 45, -270],
      scenery: [['palm', 24, 8, 7], ['palm', 40, -60, 8], ['palm', 58, -130, 8], ['palm', 40, -206, 7], ['palm', 28, -211, 7], ['rock', -14, -40, 7], ['rock', -8, -120, 6]],
    },
    {
      // Old Head of Kinsale, hoyo 4 «Razor's Edge»: par 4 de unas 427 yardas (~390 m) por el borde del acantilado, con el faro detrás.
      id: 'oldhead4', num: 4, par: 4, len: 390, name: 'El filo de la navaja', course: 'Old Head', where: 'Kinsale · Irlanda', tag: L + 'ACANTILADOS',
      info: 'Inspirado en el 4 de Old Head of Kinsale: toda la izquierda es un acantilado altísimo sobre el Atlántico y el faro te espera detrás del green. Aquí la derecha es tu amiga.', style: 'links', oaks: 0, gorse: 50, wild: ['tussock', 60], dry: 0.2, flag: 'ie', pano: 'kinsale', fogK: 1.5,
      ocean: { z: 80, y: -38 }, land: { abs: 1, drop: 42, edge: 9, rock: '#64605C', polys: [[[70, 40, 92], [66, -150, 84], [62, -300, 80], [36, -400, 54], [34, -445, 48]]] },
      tee: { x: 0, z: 0 }, cup: { x: 0, z: -389 }, green: { x: 1, z: -387, rx: 9, rz: 12, tilt: [0.008, -0.006], bank: 4, bumps: [[4, -393, 0.1, 3.4], [-3, -381, -0.06, 3]] },
      bunkers: [[14.5, -380, 2.4, 4, 1], [13.8, -394, 2.2, 3.4, 1], [28, -230, 3.4, 6, 0.9]], seaZ: null, fair: [[4, -50, 13], [8, -180, 17], [7, -290, 15], [3, -362, 10]],
      bumps: [[0, 8, 5, 900, 1600], [70, -200, 6, 1600, 30000]], undul: [0.25, 0.2], bounds: [-120, 150, 45, -520], scenery: [['faro', 32, -448, 9]],
    },
    {
      // Emirates Golf Club (Majlis), hoyo 8: par 4 de unas 434 yardas (~397 m) cuesta arriba y hacia la derecha, entre arena del desierto, con los rascacielos de Dubái detrás.
      id: 'emirates8', num: 8, par: 4, len: 397, name: 'El oasis de cristal', course: 'Emirates Golf Club · Majlis', where: 'Dubái · Emiratos Árabes', tag: L + 'DUBAI DESERT CLASSIC',
      info: 'Inspirado en el 8 del Majlis de Emirates: una calle verde en pleno desierto que sube hacia la derecha, con los rascacielos de Dubái detrás del green. Fuera de la calle, arena.', style: 'parkland', flag: 'ae', trees: ['palm', 'bush', 'palm'], pano: 'dubai', dirt: ['#E3C48E', 1], incl: 0,
      tee: { x: 0, z: 0 }, cup: { x: 47, z: -392 }, green: { x: 46, z: -390, rx: 12, rz: 11, tilt: [-0.004, -0.012], bank: 4, bumps: [[42, -396, 0.1, 3.6], [50, -384, -0.06, 3]] },
      bunkers: [[30, -386, 2.8, 5, 1], [62, -392, 2.6, 5, 1], [-18, -225, 3.5, 8, 0.9], [38, -262, 4, 7, 0.9]], seaZ: null, fair: [[0, -45, 14], [0, -170, 18], [10, -260, 17], [32, -340, 14], [41, -368, 10]],
      bumps: [[0, 6, 2.5, 400, 400], [50, -410, 9, 9000, 14000], [-60, -200, 5, 900, 5000], [75, -250, 5, 900, 3500]], undul: [0.45, 0.35], bounds: [-120, 150, 30, -470],
      scenery: [['palm', 66, -372, 7], ['palm', 24, -404, 7], ['palm', 70, -404, 8], ['palm', -24, -120, 7]],
    },
    {
      // Bro Hof Slott (Stadium, Robert Trent Jones Jr.), hoyo 15: par 5 a la orilla del lago Mälaren que gira casi 90° a la izquierda hacia un green rodeado de agua.
      id: 'brohof15', num: 15, par: 5, len: 500, name: 'La curva del lago', course: 'Bro Hof Slott · Stadium', where: 'Estocolmo · Suecia', tag: L + 'SCANDINAVIAN MASTERS',
      info: 'Inspirado en el 15 de Bro Hof Slott: un par 5 junto al lago Mälaren que al final gira de golpe a la izquierda, hacia un green metido en el agua. Se puede atajar por encima del lago… si te atreves.', style: 'parkland', flag: 'se', trees: ['fir', 'birch', 'pine'], pano: 'malaren', club: { style: 'butter', roof: 'hip', rc: 'slate', fl: 3, d: 16, pitch: 0.32, tower: true },
      ocean: { z: 80, y: -1.7 }, land: { abs: 1, drop: 4.5, edge: 3, rock: '#8C8A80', polys: [[[24, 40, 58], [28, -200, 52], [16, -330, 52], [0, -385, 40]], [[0, -385, 18], [-66, -396, 15], [-112, -401, 19]]] },
      tee: { x: 0, z: 0 }, cup: { x: -115, z: -402 }, green: { x: -114, z: -401, rx: 10, rz: 9.5, tilt: [0.012, 0.004], bank: 3, bumps: [[-118, -405, 0.1, 3.4], [-109, -397, -0.06, 3]] },
      bunkers: [[-98.6, -407, 2.2, 2.6, 0.8], [26, -190, 3.5, 8, 0.8], [14, -350, 4, 6, 0.8]], seaZ: null, fair: [[2, -40, 14], [6, -180, 18], [0, -300, 17], [-20, -374, 14], [-64, -396, 9], [-90, -400, 7]],
      bumps: [[0, 8, 3.5, 700, 1100], [60, -200, 3, 900, 30000]], undul: [0.2, 0.15], bounds: [-190, 110, 45, -480],
      scenery: [['club', 56, -330, 40], ['fir', 42, -80, 10], ['birch', 20, -412, 8], ['birch', -46, -404, 6]],
    },
    {
      // Mission Hills Haikou, Blackstone (Schmidt-Curley, 2010), hoyo 18: par 5 (~484 m) en diagonal, con un lago casi toda la derecha y lava negra alrededor.
      id: 'blackstone18', num: 18, par: 5, len: 484, name: 'La lava negra', course: 'Mission Hills · Blackstone', where: 'Haikou · Hainan, China', tag: L + 'VOLCÁN',
      info: 'Inspirado en el 18 del Blackstone de Mission Hills: un campo hecho sobre un mar de lava negra. El lago acompaña toda la derecha y se acerca justo donde más te apetece arriesgar.', style: 'parkland', flag: 'cn', trees: ['palm', 'oak', 'bush'], pano: 'haikou', dirt: ['#3E3A3C', 0.3], incl: 0, club: { style: 'hotel', roof: 'flat', fl: 6, d: 22 },
      tee: { x: 0, z: 0 }, cup: { x: 36, z: -470 }, green: { x: 35, z: -468, rx: 12, rz: 11, tilt: [0.008, -0.006], bank: 4, bumps: [[30, -473, 0.1, 3.6], [40, -462, -0.07, 3]] },
      bunkers: [[18.5, -462, 2.8, 5, 1], [34, -485, 6, 2.2, 0.9], [-26, -230, 4, 9, 0.9], [-22, -350, 4, 8, 0.9]], seaZ: null, fair: [[0, -35, 14], [-4, -160, 18], [-4, -290, 17], [8, -390, 15], [25, -440, 10]],
      lakes: [[86, -330, 38, 125, 0.8]], bumps: [[0, 8, 4, 700, 1200], [-60, -300, 4, 900, 30000]], undul: [0.25, 0.2], bounds: [-120, 160, 30, -550],
      scenery: [['club', -20, -525, 70], ['lava', -22, -110, 7], ['lava', 24, -150, 6], ['lava', -28, -290, 8], ['lava', 16, -500, 7], ['lava', 54, -486, 6], ['palm', 56, -500, 8]],
    },
    /* ---------- 28–33 ---------- */
    {
      // Sandy Lane, Green Monkey (Tom Fazio, 2004), hoyo 16: par 3 de 226 yardas (~207 m) cuesta abajo dentro de una antigua cantera; un búnker enorme con una isla de hierba en forma de mono.
      id: 'greenmonkey16', num: 16, par: 3, len: 207, name: 'El mono de hierba', course: 'Sandy Lane · Green Monkey', where: 'Saint James · Barbados', tag: L + 'CARIBE',
      info: 'Inspirado en el 16 del Green Monkey de Sandy Lane: un par 3 largo que baja a una antigua cantera, con un búnker enorme que tiene dentro un mono dibujado con hierba.', style: 'parkland', flag: 'bb', trees: ['palm', 'bush', 'palm'], pano: 'barbados', rockS: 1, rock: '#D8CCB0', incl: 0,
      tee: { x: 0, z: 0 }, cup: { x: -3, z: -206 }, green: { x: -2, z: -204, rx: 11, rz: 12, tilt: [0.006, -0.01], bank: 4, bumps: [[-6, -210, 0.1, 3.6], [3, -198, -0.06, 3]] },
      bunkers: [[22, -203, 9.5, 11, 0.9], [-17.5, -200, 2.6, 5, 0.9], [-5, -183.5, 4, 2, 0.8]], seaZ: null, fair: [[0, -120, 13], [0, -165, 14], [-1, -186, 9]],
      bumps: [[0, 10, 19, 900, 1500], [-92, -150, 27, 900, 16000], [96, -150, 29, 900, 16000], [0, -292, 27, 16000, 900]], undul: [0.25, 0.2], bounds: [-130, 130, 30, -310],
      scenery: [['mono', 22, -203, 15], ['palm', -26, -176, 7], ['palm', 38, -186, 7], ['palm', 36, -222, 7], ['palm', -24, -222, 8]],
    },
    {
      // Lofoten Links (Jeremy Turner), hoyo 2: par 3 de 138 m por encima de la playa hasta un green sobre las rocas, con el mar por tres lados y un búnker pequeño delante.
      id: 'lofoten2', num: 2, par: 3, len: 138, name: 'El sol de medianoche', course: 'Lofoten Links', where: 'Islas Lofoten · Noruega', tag: L + 'ÁRTICO',
      info: 'Inspirado en el 2 de Lofoten Links: por encima del mar hasta un green sobre las rocas, con agua por tres lados y un búnker pequeñito delante. En verano se juega hasta con el sol de medianoche.', style: 'links', oaks: 0, gorse: 0, wild: ['tussock', 30], dry: 0.15, flag: 'no', pano: 'lofoten',
      ocean: { z: 80, y: -3.4 }, land: { abs: 1, drop: 8, edge: 3, rock: '#8B8A88', polys: [[[-4, 34, 26], [0, -6, 13]], [[74, 40, 58], [72, -60, 44], [48, -120, 21], [10, -138, 15]], [[0, -137, 18.5], [2, -146, 16]]] },
      tee: { x: 0, z: 0 }, cup: { x: 1, z: -139 }, green: { x: 0, z: -138, rx: 8.5, rz: 9.5, tilt: [0.004, -0.01], bank: 3, tiers: [[-140, 0.22, 1.3]], bumps: [[-3, -134, -0.06, 2.8]] },
      bunkers: [[-0.5, -123.6, 2.4, 1.5, 0.9]], seaZ: null, fair: [[44, -92, 9], [36, -112, 8]],
      bumps: [[0, 5, 1.5, 260, 260]], undul: [0.3, 0.25], bounds: [-110, 130, 45, -215],
      scenery: [['rock', -14, -146, 7], ['rock', 15, -152, 7], ['rock', -11, -124, 6], ['rock', 12, -127, 5], ['rock', -18, 4, 7], ['rock', 40, -60, 8], ['rock', -6, -70, 7], ['rock', 9, -86, 6]],
    },
    {
      // Crans-sur-Sierre, hoyo 7: par 4 de 303 m que gira a la derecha por encima de una vaguada; se puede llegar de uno. Green «infinito» con los Alpes detrás, a unos 1.500 m de altura.
      id: 'crans7', num: 7, par: 4, len: 303, name: 'El balcón de los Alpes', course: 'Crans-sur-Sierre', where: 'Crans-Montana · Suiza', tag: L + 'EUROPEAN MASTERS',
      info: 'Inspirado en el 7 de Crans-sur-Sierre: un par 4 corto que gira a la derecha, con una vaguada en el atajo y un green que parece colgado delante de los Alpes. ¿Vas directo o por la calle?', style: 'parkland', flag: 'ch', trees: ['fir', 'fir', 'pine'], pano: 'crans', incl: 0, ob: 62,
      tee: { x: 0, z: 0 }, cup: { x: 25, z: -300 }, green: { x: 24, z: -298, rx: 9.5, rz: 11, tilt: [0.004, -0.008], bank: 4, bumps: [[20, -304, 0.1, 3.4], [28, -292, -0.06, 3]] },
      bunkers: [[24, -281.5, 4.5, 2, 1], [38, -294, 2.4, 4.5, 1], [10, -297, 2.4, 5, 0.9]], seaZ: null, fair: [[0, -40, 13], [-9, -130, 16], [-6, -210, 16], [10, -268, 11]],
      bumps: [[0, 4, 5, 500, 700], [36, -190, -13, 700, 3600], [24, -372, -26, 12000, 900], [-70, -180, 12, 900, 12000]], undul: [0.35, 0.3], bounds: [-120, 120, 30, -370],
      scenery: [['fir', -36, -90, 10], ['fir', -34, -170, 11], ['fir', -28, -250, 10]],
    },
    {
      // Royal St George's (Open Championship), hoyo 4: par 4 de 495 yardas (~453 m) con el «Himalaya», uno de los búnkeres más grandes y altos del Reino Unido, en la ladera de una duna a la derecha.
      id: 'stgeorges4', num: 4, par: 4, len: 450, name: 'El Himalaya', course: 'Royal St George\'s', where: 'Sandwich · Inglaterra', tag: L + 'OPEN',
      info: 'Inspirado en el 4 de Royal St George\'s: el «Himalaya», un búnker gigantesco en la ladera de una duna, vigila la derecha. O lo pasas por encima, o lo rodeas por la izquierda.', style: 'links', oaks: 0, gorse: 40, wild: ['tussock', 170], dry: 0.55, flag: 'eng', pano: 'sandwich',
      tee: { x: 0, z: 0 }, cup: { x: 3, z: -448 }, green: { x: 2, z: -446, rx: 12, rz: 14, raise: 0.8, tilt: [0.004, -0.01], bank: 5, bumps: [[-3, -453, 0.14, 4], [7, -439, -0.08, 3.4]] },
      bunkers: [[13, -199, 8, 6.5, 2.4], [-28, -250, 2.4, 2, 1.1], [17.5, -438, 2.4, 3.4, 1.2], [-13.8, -452, 2, 3, 1.1]], seaZ: null, fair: [[-2, -40, 13], [-10, -170, 16], [-10, -260, 16], [-2, -360, 15], [1, -424, 10]],
      bumps: [[13, -210, 11, 320, 170], [48, -120, 8, 300, 900], [-46, -150, 7, 260, 1200], [50, -310, 8, 320, 1500], [-46, -340, 8, 280, 1600], [0, -490, 5, 2000, 260]], undul: [0.6, 0.5], bounds: [-120, 120, 30, -520], scenery: [],
    },
    {
      // Llao Llao (Bariloche, Patagonia), hoyo 17: par 5 cuesta abajo entre lagos y los Andes; el hotel Llao Llao (Alejandro Bustillo, 1940) en su colina.
      id: 'llaollao17', num: 17, par: 5, len: 470, name: 'La Patagonia', course: 'Llao Llao', where: 'Bariloche · Argentina', tag: L + 'PATAGONIA',
      info: 'Inspirado en el 17 de Llao Llao: un par 5 cuesta abajo en plena Patagonia, entre lagos y montañas nevadas. La bola corre mucho: guarda el último golpe para el lago.', style: 'parkland', flag: 'ar', trees: ['fir', 'oak', 'pine'], pano: 'bariloche', incl: 0, club: { style: 'sand', roof: 'gable', rc: 'terra', fl: 4, d: 20, pitch: 0.5, tower: true },
      tee: { x: 0, z: 0 }, cup: { x: 1, z: -466 }, green: { x: 0, z: -464, rx: 11, rz: 11, tilt: [-0.01, 0.004], bank: 4, bumps: [[4, -469, 0.1, 3.6], [-4, -458, -0.06, 3]] },
      bunkers: [[16.5, -462, 2.8, 5, 0.9], [3, -481, 5, 2, 0.8], [24, -240, 4, 8, 0.8]], seaZ: null, fair: [[0, -30, 14], [6, -160, 18], [2, -290, 17], [0, -390, 15], [0, -438, 10]],
      lakes: [[-52, -446, 26, 40, 0.8]], bumps: [[0, 20, 22, 9000, 30000], [70, -250, 9, 900, 20000], [-80, -180, 9, 900, 9000]], undul: [0.25, 0.2], bounds: [-130, 120, 30, -540],
      scenery: [['club', 46, -512, 60], ['fir', 30, -150, 11], ['fir', -30, -250, 11]],
    },
    {
      // Costa Navarino, The Dunes (Bernhard Langer, 2010), hoyo 18: par 5 de 537 yardas (~491 m) de vuelta al mar Jónico, entre dunas y olivos.
      id: 'navarino18', num: 18, par: 5, len: 491, name: 'Los olivos del mar Jónico', course: 'Costa Navarino · The Dunes', where: 'Mesenia · Grecia', tag: L + 'GRECIA',
      info: 'Inspirado en el 18 de The Dunes, en Costa Navarino: un par 5 entre dunas y olivos, con el mar Jónico a la izquierda. Dos golpes buenos y tienes el eagle a tiro.', style: 'parkland', flag: 'gr', trees: ['olive', 'olive', 'bush'], pano: 'messinia', dry: 0.35, club: { style: 'stone', roof: 'hip', rc: 'terra', fl: 2, d: 16, pitch: 0.24 },
      ocean: { z: 80, y: -2.4 }, land: { abs: 1, drop: 5.5, edge: 6, rock: '#D9C69C', polys: [[[150, 40, 184], [146, -200, 184], [142, -380, 178], [136, -540, 172]]] },
      tee: { x: 0, z: 0 }, cup: { x: 3, z: -488 }, green: { x: 2, z: -486, rx: 11, rz: 11.5, tilt: [0.006, -0.008], bank: 4, bumps: [[-3, -491, 0.1, 3.6], [7, -480, -0.06, 3]] },
      bunkers: [[-14.6, -482, 2.4, 5, 0.9], [18.5, -480, 2.8, 5, 0.9], [27, -230, 4, 8, 0.8], [-20, -330, 3, 7, 0.8]], seaZ: null, fair: [[0, -35, 14], [6, -170, 18], [2, -300, 17], [0, -410, 15], [1, -460, 10]],
      bumps: [[0, 8, 5, 700, 1200], [46, -120, 5, 260, 1500], [50, -330, 5, 260, 1800]], undul: [0.22, 0.2], bounds: [-120, 120, 45, -560],
      scenery: [['club', 46, -530, 40], ['olive', 26, -90, 6], ['olive', 28, -160, 6], ['olive', 26, -390, 6], ['olive', 24, -508, 6]],
    },
    /* ---------- 34–39 ---------- */
    {
      // Royal Golf Dar Es Salam, recorrido rojo (Robert Trent Jones, 1971), hoyo 9: par 3 de 199 yardas (~182 m) a un green en una isla, en medio de un bosque de alcornoques.
      id: 'daressalam9', num: 9, par: 3, len: 182, name: 'La isla de los flamencos', course: 'Royal Golf Dar Es Salam', where: 'Rabat · Marruecos', tag: L + 'TROFEO HASSAN II',
      info: 'Inspirado en el 9 del recorrido rojo de Dar Es Salam: un green en una isla en medio de un bosque de alcornoques. Es más larga de lo que parece: mejor pasarse que quedarse corto.', style: 'parkland', flag: 'ma', trees: ['cork', 'cork', 'gum'], pano: 'rabat',
      tee: { x: 0, z: 0 }, cup: { x: 1, z: -183 }, green: { x: 0, z: -181, rx: 11, rz: 12.5, tilt: [0.005, -0.008], bank: 3, raise: 0.7, bumps: [[-4, -187, 0.09, 3.6], [4, -175, -0.06, 3]] },
      bunkers: [[-0.5, -166.4, 3, 1.3, 0.6]], seaZ: null, fair: [], lakes: [[0, -166, 48, 46, 0.7]], island: [0, -180.5, 14.5, 16.5],
      bumps: [[0, 6, 3, 500, 400]], undul: [0.2, 0.15], bounds: [-120, 120, 30, -290], teeRaise: 1.2,
      scenery: [['flamenco', -22, -150, 3], ['flamenco', -25, -154, 3], ['flamenco', -20, -157, 3], ['flamenco', 24, -146, 3], ['flamenco', 27, -150, 3], ['cork', -58, -120, 8], ['cork', 58, -130, 8]],
    },
    {
      // Cabo del Sol, Ocean Course (Jack Nicklaus, 1994), hoyo 18: par 4 de 430 yardas (~393 m) que gira de izquierda a derecha siguiendo la orilla del mar de Cortés.
      id: 'cabosol18', num: 18, par: 4, len: 393, name: 'El desierto y el mar', course: 'Cabo del Sol · Ocean', where: 'Los Cabos · México', tag: L + 'MAR DE CORTÉS',
      info: 'Inspirado en el 18 del Ocean Course de Cabo del Sol: a la izquierda, desierto y cactus gigantes; a la derecha, el mar de Cortés, que acompaña la curva hasta el green.', style: 'parkland', flag: 'mx', trees: ['cactus', 'bush', 'cactus'], pano: 'cabo', dirt: ['#DDBE93', 0.75], club: { style: 'stucco', roof: 'hip', rc: 'terra', fl: 2, d: 18, pitch: 0.2 },
      ocean: { z: 80, y: -3 }, land: { abs: 1, drop: 7, edge: 3, rock: '#B99A7E', polys: [[[-120, 40, 146], [-118, -150, 142], [-104, -280, 146], [-76, -380, 138], [-60, -450, 114]]] },
      tee: { x: 0, z: 0 }, cup: { x: 38, z: -388 }, green: { x: 37, z: -386, rx: 11, rz: 10, tilt: [0.01, -0.004], bank: 3, bumps: [[32, -390, 0.1, 3.4], [42, -381, -0.06, 3]] },
      bunkers: [[21, -388, 2.4, 5, 0.9], [36, -401, 5, 2, 0.8], [-22, -230, 4, 8, 0.8]], seaZ: null, fair: [[-2, -40, 14], [-4, -150, 17], [6, -250, 16], [24, -330, 14], [32, -362, 10]],
      bumps: [[0, 6, 4, 600, 900], [-70, -200, 10, 1200, 20000]], undul: [0.35, 0.3], bounds: [-120, 130, 45, -470],
      scenery: [['club', -30, -432, 44], ['cactus', -30, -90, 5], ['cactus', -26, -300, 5], ['rock', 28, -70, 7], ['rock', 34, -200, 7], ['rock', 58, -330, 8], ['palm', 12, -412, 7], ['palm', 50, -408, 7]],
    },
    {
      // Constance Lemuria (Praslin), hoyo 15: par 3 de 152 m muy cuesta abajo desde un balcón de granito, con la playa de Anse Georgette detrás.
      id: 'lemuria15', num: 15, par: 3, len: 152, name: 'El balcón de Anse Georgette', course: 'Lemuria', where: 'Praslin · Seychelles', tag: L + 'OCÉANO ÍNDICO',
      info: 'Inspirado en el 15 de Lemuria: desde un balcón de granito en la selva, la bola cae hacia un green junto a Anse Georgette, una de las playas más bonitas del mundo. Coge un palo menos.', style: 'parkland', flag: 'sc', trees: ['palm', 'bush', 'palm'], pano: 'praslin', rockS: 1, camUp: 1.6, look: -0.04, teeRz: 4,
      ocean: { z: 80, y: -2.2 }, land: { abs: 1, drop: 5, edge: 9, rock: '#EADFC6', polys: [[[0, 60, 170], [0, -90, 150], [0, -148, 52]]] },
      tee: { x: 0, z: 0 }, cup: { x: 0, z: -151 }, green: { x: 0, z: -149, rx: 9.5, rz: 10, tilt: [0.004, -0.008], bank: 4, bumps: [[-3, -153, 0.09, 3.2], [4, -145, -0.06, 2.8]] },
      bunkers: [[-14.6, -148, 2.4, 5, 0.8], [14.6, -152, 2.4, 4.4, 0.8], [3, -132.5, 4, 1.8, 0.8]], seaZ: null, fair: [[0, -100, 12], [0, -118, 12], [0, -132, 9]],
      bumps: [[0, 1, 46, 1500, 1700], [-85, -30, 38, 2200, 5000], [88, -20, 40, 2200, 5000]], undul: [0.25, 0.2], bounds: [-130, 130, 40, -240],
      scenery: [['granito', -12, -8, 9], ['granito', 13, -12, 10], ['granito', -24, -112, 9], ['granito', 26, -122, 9], ['granito', 20, -168, 8], ['palm', -18, -172, 8], ['palm', 10, -174, 8], ['palm', -28, -158, 8], ['palm', 28, -160, 8]],
    },
    {
      // The Club at Nine Bridges (Jeju), hoyo 8: par 4 de 353 yardas (~322 m) recto, estrecho y cuesta arriba; green larguísimo con lomas que parece tocar el cielo (el «Infinity Green»).
      id: 'ninebridges8', num: 8, par: 4, len: 322, name: 'El green del cielo', course: 'Nine Bridges', where: 'Jeju · Corea del Sur', tag: L + 'CJ CUP',
      info: 'Inspirado en el 8 de Nine Bridges: un par 4 corto y estrecho que sube hasta un green larguísimo, lleno de lomas, que parece tocar el cielo. Aquí manda el putter.', style: 'parkland', flag: 'kr', trees: ['jpine', 'pine', 'oak'], pano: 'jeju', incl: 0, wall: 33, club: { style: 'grey', roof: 'gable', rc: 'slate', fl: 2, d: 14 },
      tee: { x: 0, z: 0 }, cup: { x: 2, z: -322 }, green: { x: 0, z: -314, rx: 9.5, rz: 20, tilt: [0.004, -0.004], bank: 4, tiers: [[-318, 0.3, 1.6]], bumps: [[-3, -306, 0.22, 4], [4, -326, 0.2, 4]] },
      bunkers: [[-15, -306, 2.6, 6, 1.1], [15, -318, 2.6, 6, 1.1], [-18, -205, 3, 6, 0.9], [17, -170, 3, 5, 0.9]], seaZ: null, fair: [[0, -35, 12], [0, -140, 14], [0, -230, 14], [0, -286, 9]],
      bumps: [[0, -330, 13, 6000, 24000], [0, -410, -22, 16000, 1500]], undul: [0.35, 0.3], bounds: [-110, 110, 30, -400], scenery: [['jpine', -28, -80, 9], ['jpine', 26, -110, 9], ['jpine', -27, -262, 9]],
    },
    {
      // Anahita (Ernie Els, 2008), hoyo 18: par 5 que gira hacia la laguna; la laguna guarda la izquierda, unas ruinas de piedra la derecha y el green está rodeado de búnkeres.
      id: 'anahita18', num: 18, par: 5, len: 530, name: 'La laguna turquesa', course: 'Anahita', where: 'Costa este · Isla Mauricio', tag: L + 'OCÉANO ÍNDICO',
      info: 'Inspirado en el 18 de Anahita, de Ernie Els: la laguna guarda la izquierda, unas ruinas de piedra la derecha y el green está rodeado de búnkeres. Un final de postal.', style: 'parkland', flag: 'mu', trees: ['palm', 'palm', 'bush'], pano: 'mauricio', club: { style: 'cream', roof: 'hip', rc: 'slate', fl: 2, d: 18, pitch: 0.36 },
      ocean: { z: 80, y: -1.5 }, land: { abs: 1, drop: 4, edge: 4, rock: '#A79A82', polys: [[[90, 40, 120], [96, -200, 118], [84, -360, 116], [50, -480, 86], [40, -570, 74]]] },
      tee: { x: 0, z: 0 }, cup: { x: -5, z: -524 }, green: { x: -5, z: -522, rx: 12, rz: 11, tilt: [0.008, -0.006], bank: 4, bumps: [[-10, -527, 0.1, 3.8], [1, -516, -0.07, 3.2]] },
      bunkers: [[12.5, -518, 2.8, 5, 1], [11, -529, 2.6, 4, 1], [-3, -539, 6, 2, 0.9], [-9, -503.5, 4, 1.9, 0.9], [30, -230, 4, 8, 0.8]], seaZ: null, fair: [[2, -35, 14], [8, -170, 18], [6, -320, 18], [0, -430, 15], [-3, -492, 10]],
      bumps: [[0, 8, 4, 700, 1200], [80, -250, 4, 900, 40000]], undul: [0.25, 0.2], bounds: [-120, 130, 45, -600],
      scenery: [['ruina', 32, -410, 11], ['club', 42, -565, 44], ['palm', 28, -120, 8], ['palm', 30, -300, 8], ['palm', 24, -470, 8], ['palm', 16, -548, 8]],
    },
    {
      // Campo Olímpico de Río (Gil Hanse, Juegos de 2016), hoyo 18: par 5 de 571 yardas (~522 m), con la calle salpicada de búnkeres de arena natural.
      id: 'rio18', num: 18, par: 5, len: 522, name: 'La final olímpica', course: 'Campo Olímpico', where: 'Río de Janeiro · Brasil', tag: L + 'JUEGOS DE RÍO 2016',
      info: 'Inspirado en el 18 del Campo Olímpico de Río, donde se decidieron las medallas de 2016: un par 5 sobre arena natural, con búnkeres por toda la calle. Elige bien por dónde ir.', style: 'links', oaks: 12, gorse: 0, wild: ['bush', 170], flag: 'br', pano: 'rio', dirt: ['#E6D3A8', 0.42], club: { style: 'stucco', roof: 'flat', fl: 2, d: 18 },
      tee: { x: 0, z: 0 }, cup: { x: -2, z: -518 }, green: { x: -2, z: -515, rx: 12, rz: 13, tilt: [0.004, -0.01], bank: 5, tiers: [[-519, 0.24, 1.6]], bumps: [[-7, -509, 0.12, 4], [5, -511, -0.09, 3.4]] },
      bunkers: [[15.5, -508, 2.8, 5, 1.1], [-19, -512, 2.8, 5, 1.1], [2, -205, 3.5, 5, 1], [-13, -262, 4, 5, 1], [12, -345, 4, 6, 1], [-10, -418, 3.6, 5, 1]], seaZ: null, fair: [[0, -35, 16], [0, -170, 24], [0, -300, 24], [0, -420, 20], [-1, -488, 12]],
      bumps: [[0, 8, 5, 700, 1300], [50, -240, 4, 300, 3000], [-52, -340, 4, 300, 3000]], undul: [0.4, 0.35], bounds: [-130, 130, 30, -600], scenery: [['club', 34, -566, 56]],
    },
    /* ---------- 40–45 ---------- */
    {
      // Coeur d'Alene Resort (Idaho), hoyo 14: par 3 con el famoso green flotante: una isla de verdad que cambia de sitio cada día; se llega en barquita. Flores rojas y blancas.
      id: 'coeur14', num: 14, par: 3, len: 145, name: 'El green que flota', course: 'Coeur d\'Alene Resort', where: 'Idaho · Estados Unidos', tag: L + 'GREEN FLOTANTE',
      info: 'Inspirado en el 14 de Coeur d\'Alene: el green flota de verdad en el lago, cambia de distancia cada día y se llega en barquita. Solo vale una cosa: que tu bola también llegue.', style: 'parkland', flag: 'us', trees: ['fir', 'pine', 'fir'], pano: 'coeur',
      tee: { x: 0, z: 0 }, cup: { x: 1, z: -146 }, green: { x: 0, z: -145, rx: 10.5, rz: 9.5, tilt: [0.004, -0.006], bank: 2.5, raise: 0.7, bumps: [[-4, -149, 0.08, 3.2], [4, -141, -0.05, 2.8]] },
      bunkers: [[-3.5, -132.4, 3, 1.2, 0.5], [12.6, -139, 1.2, 1.6, 0.5]], seaZ: null, fair: [], lakes: [[0, -140, 72, 62, 0.8]], island: [0, -144.5, 14.8, 14],
      bumps: [[0, 6, 4, 500, 400]], undul: [0.18, 0.12], bounds: [-140, 140, 30, -270], teeRaise: 1,
      scenery: [['geranio', -11, -152, 3], ['geranio', -7.6, -155.6, 3], ['geranio', 0, -157, 3], ['geranio', 7.6, -155.6, 3], ['geranio', 11.6, -151, 3], ['barca', 21, -128, 5], ['barca', -40, -170, 6]],
    },
    {
      // Banff Springs (Stanley Thompson, 1928), hoyo 4 «Devil's Cauldron»: par 3 de 192 yardas (~175 m) desde un tee alto por encima de un lago glaciar, al pie del monte Rundle.
      id: 'banff4', num: 4, par: 3, len: 175, name: 'La caldera del diablo', course: 'Banff Springs', where: 'Banff · Canadá', tag: L + 'MONTAÑAS ROCOSAS',
      info: 'Inspirado en el 4 de Banff Springs, la «Caldera del diablo»: desde lo alto, por encima de un lago glaciar, hasta un green metido en un cuenco al pie de las Rocosas.', style: 'parkland', flag: 'ca', trees: ['fir', 'fir', 'fir'], pano: 'banff',
      tee: { x: 0, z: 0 }, cup: { x: -1, z: -175 }, green: { x: 0, z: -173, rx: 10, rz: 10.5, tilt: [0.003, -0.012], bank: 5, bumps: [[-4, -178, 0.1, 3.4], [4, -168, -0.06, 3]] },
      bunkers: [[-15.6, -170, 2.8, 4.6, 1], [15.8, -172, 2.8, 5, 1], [-8, -157.4, 3, 1.8, 0.9], [7, -157.2, 3, 1.8, 0.9], [2, -189, 5, 2, 0.9]], seaZ: null, fair: [],
      lakes: [[0, -98, 34, 36, 0.8]], bumps: [[0, 10, 17, 700, 700], [-70, -172, 12, 900, 2600], [72, -172, 12, 900, 2600], [0, -236, 13, 6000, 700]], undul: [0.2, 0.15], bounds: [-120, 120, 30, -260],
      scenery: [['granito', -20, -138, 7], ['granito', 22, -136, 6], ['rock', -12, -142, 5], ['fir', -27, -186, 11], ['fir', 27, -188, 11], ['fir', -16, -202, 11], ['fir', 14, -204, 11]],
    },
    {
      // Royal Porthcawl (Gales), hoyo 18: par 4 de 459 yardas (~420 m) cuesta abajo y recto hacia el mar. Desde todos los hoyos del campo se ve el mar.
      id: 'porthcawl18', num: 18, par: 4, len: 420, name: 'Cuesta abajo hacia el mar', course: 'Royal Porthcawl', where: 'Porthcawl · Gales', tag: L + 'WOMEN\'S OPEN',
      info: 'Inspirado en el 18 de Royal Porthcawl: baja recto hacia el mar, con el viento en la cara. Desde todos los hoyos de este campo se ve el agua… y aquí está justo detrás del green.', style: 'links', oaks: 0, gorse: 120, wild: ['tussock', 60], dry: 0.3, flag: 'wal', pano: 'porthcawl',
      ocean: { z: 80, y: -4 }, land: { abs: 1, drop: 8, edge: 5, rock: '#8F8A80', polys: [[[0, 60, 230], [0, -300, 210], [0, -396, 78]]] },
      tee: { x: 0, z: 0 }, cup: { x: 2, z: -417 }, green: { x: 1, z: -414, rx: 11, rz: 13, tilt: [0.005, 0.008], bank: 4, bumps: [[-4, -420, 0.1, 3.8], [6, -408, -0.07, 3.2]] },
      bunkers: [[-16, -406, 2.4, 3, 1.1], [16.4, -412, 2.4, 3.4, 1.1], [21, -225, 2.6, 2.4, 1], [-22, -262, 2.6, 2.4, 1]], seaZ: null, fair: [[0, -40, 14], [0, -170, 17], [0, -290, 16], [0, -390, 11]],
      bumps: [[0, 20, 13, 20000, 40000], [0, -300, 1.4, 900, 160]], undul: [0.5, 0.4], bounds: [-130, 130, 45, -520], scenery: [],
    },
    {
      // Red Mountain (Phuket, 2007), hoyo 8: par 4 corto desde un tee alto, con agua a los dos lados, en una antigua mina de estaño de tierra roja.
      id: 'redmountain8', num: 8, par: 4, len: 330, name: 'La mina roja', course: 'Red Mountain', where: 'Phuket · Tailandia', tag: L + 'SELVA',
      info: 'Inspirado en el 8 de Red Mountain: una antigua mina de estaño de tierra roja en plena selva. Desde un tee muy alto, la calle pasa entre dos lagos: aquí vale más ir recto que ir lejos.', style: 'parkland', flag: 'th', trees: ['palm', 'oak', 'bush'], pano: 'phuket', rockS: 1, rock: '#B9532F', dirt: ['#BC5B36', 0.24], incl: 0,
      tee: { x: 0, z: 0 }, cup: { x: 5, z: -326 }, green: { x: 4, z: -324, rx: 10.5, rz: 11, tilt: [0.006, -0.01], bank: 4, bumps: [[0, -329, 0.1, 3.4], [8, -318, -0.06, 3]] },
      bunkers: [[-11.4, -322, 2.6, 5, 1], [19.4, -326, 2.6, 5, 1], [4, -307.5, 4, 1.8, 0.9]], seaZ: null, fair: [[0, -75, 13], [2, -160, 14], [4, -240, 14], [4, -294, 10]],
      lakes: [[-46, -218, 22, 42, 0.8], [48, -176, 21, 44, 0.8]], bumps: [[0, 12, 24, 1500, 1500], [4, -398, 32, 1800, 700], [-92, -345, 30, 900, 2600], [96, -335, 28, 900, 2600]], undul: [0.22, 0.18], bounds: [-130, 130, 30, -410],
      scenery: [['palm', -24, -300, 8], ['palm', 28, -304, 8], ['palm', -18, -346, 8]],
    },
    {
      // Natadola Bay (Fiyi), hoyo 5: par 5 de 505 m que gira a la derecha; se sale muy cuesta abajo y luego toca subir hasta el green. El arrecife de coral a la izquierda.
      id: 'natadola5', num: 5, par: 5, len: 505, name: 'La montaña rusa de Fiyi', course: 'Natadola Bay', where: 'Viti Levu · Fiyi', tag: L + 'FIJI INTERNATIONAL',
      info: 'Inspirado en el 5 de Natadola Bay: la salida cae a lo bestia hacia el Pacífico y después toca subir hasta el green, siempre girando a la derecha. Una montaña rusa de par 5.', style: 'parkland', flag: 'fj', trees: ['palm', 'palm', 'bush'], pano: 'natadola', dry: 0.15, fogK: 1.35,
      ocean: { z: 80, y: -9 }, land: { abs: 1, drop: 13, edge: 7, rock: '#7E705E', polys: [[[130, 40, 162], [140, -200, 164], [160, -360, 166], [170, -560, 160]]] },
      tee: { x: 0, z: 0 }, cup: { x: 65, z: -486 }, green: { x: 64, z: -484, rx: 12, rz: 10, tilt: [-0.004, -0.014], bank: 5, bumps: [[59, -489, 0.12, 3.8], [69, -479, -0.07, 3.2]] },
      bunkers: [[47, -481, 2.6, 5, 1], [81, -486, 2.6, 5, 1], [62, -466.6, 5, 2, 0.9], [36, -240, 4, 8, 0.8]], seaZ: null, fair: [[0, -40, 14], [4, -180, 18], [18, -310, 16], [42, -410, 15], [58, -456, 10]],
      bumps: [[0, 14, 18, 1700, 3200], [66, -510, 17, 14000, 16000], [90, -180, 9, 900, 16000]], undul: [0.35, 0.3], bounds: [-120, 150, 45, -560],
      scenery: [['palm', -16, -110, 8], ['palm', 40, -200, 8], ['palm', 24, -470, 8], ['palm', 90, -470, 8]],
    },
    {
      // Ba Na Hills (Luke Donald, 2016), hoyo 14: par 5 de 608 yardas (~556 m) al pie de las montañas de Ba Na, con agua por toda la derecha y otra a la izquierda del green.
      id: 'banahills14', num: 14, par: 5, len: 556, name: 'El valle de Ba Na', course: 'Ba Na Hills', where: 'Da Nang · Vietnam', tag: L + 'VIETNAM',
      info: 'Inspirado en el 14 de Ba Na Hills, de Luke Donald: un par 5 enorme en un valle de selva, con agua por toda la derecha y, al final, también a la izquierda del green. La calle es tu casa.', style: 'parkland', flag: 'vn', trees: ['oak', 'palm', 'bush'], pano: 'bana', club: { style: 'butter', roof: 'hip', rc: 'terra', fl: 3, d: 18, pitch: 0.34 },
      tee: { x: 0, z: 0 }, cup: { x: 1, z: -552 }, green: { x: 0, z: -549, rx: 11.5, rz: 12, tilt: [-0.006, -0.008], bank: 4, bumps: [[-4, -555, 0.1, 3.8], [5, -543, -0.07, 3.2]] },
      bunkers: [[16.6, -546, 2.6, 5, 1], [2, -567, 6, 2, 0.9], [-24, -240, 4, 8, 0.9], [-22, -400, 4, 8, 0.9]], seaZ: null, fair: [[0, -35, 14], [-4, -180, 17], [-5, -330, 17], [-2, -450, 15], [0, -518, 10]],
      river: [[30, -90, 2.6], [27, -180, 3], [25, -280, 3.2], [26, -380, 3.2], [30, -470, 3.2], [36, -545, 3], [44, -600, 2.8]],
      lakes: [[-40, -532, 18, 28, 0.8]], bumps: [[0, 6, 2.5, 400, 400], [-86, -280, 16, 900, 60000], [92, -300, 18, 900, 60000]], undul: [0.22, 0.18], bounds: [-130, 130, 30, -630], scenery: [['club', 8, -606, 46], ['rock', 24, -140, 6], ['rock', 21, -330, 6]],
    },
  ];

  /* ---------------------------------------------------------------- banderas */
  function flag(c, g, w, h, starP) {
    const H = (cols) => { cols.forEach((k, i) => { g.fillStyle = k; g.fillRect(0, (i * h) / cols.length, w, h / cols.length + 1); }); return true; };
    const V = (cols) => { cols.forEach((k, i) => { g.fillStyle = k; g.fillRect((i * w) / cols.length, 0, w / cols.length + 1, h); }); return true; };
    const star = (x, y, r, n, ri, col) => { g.fillStyle = col; starP(g, x, y, r, n, ri); g.fill(); };
    const cross = (bg, a, b) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); for (const [k, t] of [[a, 0.24], [b, 0.12]]) if (k) { g.fillStyle = k; g.fillRect(0, h / 2 - (h * t) / 2, w, h * t); g.fillRect(w * 0.36 - (h * t) / 2, 0, h * t, h); } return true; };
    const disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    switch (c) {
      case 'id': return H(['#CE1126', '#FFFFFF']);
      case 'ie': return V(['#169B62', '#FFFFFF', '#FF883E']);
      case 'ae': H(['#00732F', '#FFFFFF', '#000000']); g.fillStyle = '#FF0000'; g.fillRect(0, 0, w * 0.27, h); return true;
      case 'se': return cross('#006AA7', '#FECC00', null);
      case 'no': return cross('#BA0C2F', '#FFFFFF', '#00205B');
      case 'cn': g.fillStyle = '#EE1C25'; g.fillRect(0, 0, w, h); star(w * 0.17, h * 0.27, h * 0.17, 5, 0.42, '#FFFF00'); for (const [x, y] of [[0.33, 0.1], [0.4, 0.2], [0.4, 0.35], [0.33, 0.45]]) star(w * x, h * y, h * 0.06, 5, 0.42, '#FFFF00'); return true;
      case 'bb': V(['#00267F', '#FFC726', '#00267F']); g.strokeStyle = '#000000'; g.lineWidth = h * 0.06; g.lineCap = 'round'; g.beginPath(); g.moveTo(w / 2, h * 0.24); g.lineTo(w / 2, h * 0.76); g.moveTo(w * 0.4, h * 0.3); g.quadraticCurveTo(w * 0.41, h * 0.58, w / 2, h * 0.58); g.quadraticCurveTo(w * 0.59, h * 0.58, w * 0.6, h * 0.3); g.stroke(); return true;
      case 'ch': g.fillStyle = '#DA291C'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFFFFF'; g.fillRect(w / 2 - h * 0.3, h * 0.4, h * 0.6, h * 0.2); g.fillRect(w / 2 - h * 0.1, h * 0.2, h * 0.2, h * 0.6); return true;
      case 'eng': g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.fillStyle = '#CE1124'; g.fillRect(0, h * 0.4, w, h * 0.2); g.fillRect(w / 2 - h * 0.1, 0, h * 0.2, h); return true;
      case 'ar': H(['#74ACDF', '#FFFFFF', '#74ACDF']); disc(w / 2, h / 2, h * 0.09, '#F6B40E'); star(w / 2, h / 2, h * 0.15, 16, 0.6, '#F6B40E'); return true;
      case 'gr': H(['#0D5EAF', '#FFFFFF', '#0D5EAF', '#FFFFFF', '#0D5EAF', '#FFFFFF', '#0D5EAF', '#FFFFFF', '#0D5EAF']); { const s = (h * 5) / 9; g.fillStyle = '#0D5EAF'; g.fillRect(0, 0, s, s); g.fillStyle = '#FFFFFF'; g.fillRect(0, s * 0.4, s, s * 0.2); g.fillRect(s * 0.4, 0, s * 0.2, s); } return true;
      case 'ma': g.fillStyle = '#C1272D'; g.fillRect(0, 0, w, h); g.strokeStyle = '#006233'; g.lineWidth = h * 0.045; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 0.8; const x = w / 2 + Math.cos(a) * h * 0.24, y = h / 2 + Math.sin(a) * h * 0.24; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); return true;
      case 'mx': V(['#006847', '#FFFFFF', '#CE1126']); g.strokeStyle = '#4E8A3E'; g.lineWidth = h * 0.03; g.beginPath(); g.arc(w / 2, h * 0.52, h * 0.12, 0.2, Math.PI - 0.2); g.stroke(); g.fillStyle = '#7A4A22'; g.beginPath(); g.ellipse(w / 2, h * 0.48, h * 0.08, h * 0.11, 0.4, 0, 7); g.fill(); return true; // escudo (simplificado)
      case 'sc': [['#003F87', 0, w / 3], ['#FCD856', w / 3, (2 * w) / 3], ['#D62828', (2 * w) / 3, w]].forEach(([k, a, b]) => { g.fillStyle = k; g.beginPath(); g.moveTo(0, h); g.lineTo(a, 0); g.lineTo(b, 0); g.fill(); }); g.fillStyle = '#D62828'; g.beginPath(); g.moveTo(0, h); g.lineTo(w, 0); g.lineTo(w, h / 3); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h / 3); g.lineTo(w, (2 * h) / 3); g.fill(); g.fillStyle = '#007A3D'; g.beginPath(); g.moveTo(0, h); g.lineTo(w, (2 * h) / 3); g.lineTo(w, h); g.fill(); return true;
      case 'kr': g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(0.55); { const r = h * 0.25; g.fillStyle = '#0047A0'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = '#CD2E3A'; g.beginPath(); g.arc(0, 0, r, Math.PI, 0); g.fill(); g.beginPath(); g.arc(-r / 2, 0, r / 2, 0, 7); g.fill(); g.fillStyle = '#0047A0'; g.beginPath(); g.arc(r / 2, 0, r / 2, 0, 7); g.fill(); } g.restore(); g.fillStyle = '#000000'; [[0.2, 0.22, -0.98, [0, 0, 0]], [0.8, 0.78, -0.98, [1, 1, 1]], [0.8, 0.22, 0.98, [1, 0, 1]], [0.2, 0.78, 0.98, [0, 1, 0]]].forEach(([x, y, r, b]) => { g.save(); g.translate(w * x, h * y); g.rotate(r); b.forEach((cut, i) => { const yy = (i - 1) * h * 0.07 - h * 0.022; if (cut) { g.fillRect(-h * 0.13, yy, h * 0.115, h * 0.044); g.fillRect(h * 0.015, yy, h * 0.115, h * 0.044); } else g.fillRect(-h * 0.13, yy, h * 0.26, h * 0.044); }); g.restore(); }); return true;
      case 'mu': return H(['#EA2839', '#1A206D', '#FFD500', '#00A551']);
      case 'br': g.fillStyle = '#009C3B'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFDF00'; g.beginPath(); g.moveTo(w * 0.08, h / 2); g.lineTo(w / 2, h * 0.1); g.lineTo(w * 0.92, h / 2); g.lineTo(w / 2, h * 0.9); g.fill(); disc(w / 2, h / 2, h * 0.23, '#002776'); g.strokeStyle = '#FFFFFF'; g.lineWidth = h * 0.045; g.beginPath(); g.arc(w * 0.42, h * 0.98, h * 0.52, -1.75, -0.82); g.stroke(); return true;
      case 'ca': g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h); g.fillStyle = '#D80621'; g.fillRect(0, 0, w / 4, h); g.fillRect((w * 3) / 4, 0, w / 4, h); { const P = [[0, -0.34], [0.07, -0.2], [0.15, -0.24], [0.11, -0.03], [0.21, -0.12], [0.24, -0.06], [0.33, -0.07], [0.29, 0.05], [0.33, 0.09], [0.17, 0.21], [0.19, 0.27], [0.02, 0.24], [0.02, 0.38]]; g.beginPath(); P.forEach(([x, y], i) => { const X = w / 2 + x * h, Y = h / 2 + y * h; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); P.slice().reverse().forEach(([x, y]) => g.lineTo(w / 2 - x * h, h / 2 + y * h)); g.fill(); } return true;
      case 'wal': H(['#FFFFFF', '#00AB39']); g.fillStyle = '#D30731'; g.save(); g.translate(w / 2, h / 2); g.scale(h / 100, h / 100); g.beginPath(); g.moveTo(-44, -8); g.quadraticCurveTo(-34, -26, -22, -20); g.quadraticCurveTo(-16, -10, -6, -8); g.quadraticCurveTo(-4, -34, 14, -38); g.quadraticCurveTo(12, -28, 26, -26); g.quadraticCurveTo(18, -18, 24, -6); g.quadraticCurveTo(38, -4, 36, -22); g.quadraticCurveTo(50, -8, 34, 8); g.quadraticCurveTo(28, 14, 30, 30); g.lineTo(20, 30); g.quadraticCurveTo(20, 16, 8, 14); g.lineTo(-8, 14); g.quadraticCurveTo(-10, 22, -6, 30); g.lineTo(-16, 30); g.quadraticCurveTo(-20, 16, -18, 8); g.quadraticCurveTo(-30, 8, -34, -2); g.closePath(); g.fill(); g.restore(); return true; // dragón (simplificado)
      case 'th': H(['#A51931', '#F4F5F8', '#2D2A4A', '#2D2A4A', '#F4F5F8', '#A51931']); return true;
      case 'fj': return 'fj';
      case 'vn': g.fillStyle = '#DA251D'; g.fillRect(0, 0, w, h); star(w / 2, h / 2, h * 0.3, 5, 0.4, '#FFFF00'); return true;
      case 'za': g.fillStyle = '#E03C31'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#001489'; g.fillRect(0, h / 2, w, h / 2); { const Y = (col, t) => { g.strokeStyle = col; g.lineWidth = h * t; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-h * 0.1, -h * 0.07); g.lineTo(w * 0.36, h / 2); g.lineTo(-h * 0.1, h * 1.07); g.moveTo(w * 0.33, h / 2); g.lineTo(w, h / 2); g.stroke(); }; Y('#FFFFFF', 0.33); g.fillStyle = '#FFB81C'; g.beginPath(); g.moveTo(0, h * 0.12); g.lineTo(w * 0.27, h / 2); g.lineTo(0, h * 0.88); g.fill(); g.fillStyle = '#000000'; g.beginPath(); g.moveTo(0, h * 0.2); g.lineTo(w * 0.215, h / 2); g.lineTo(0, h * 0.8); g.fill(); Y('#007749', 0.2); } return true;
      default: return false;
    }
  }

  /* ---------------------------------------------------------------- paisajes de 360° (a = 0 hacia el green; a > 0 a la derecha) */
  function pano(kind, P) {
    const { g, HZ, W, layer, mtn, at, haze, lowLand, sea, forest, town, spire, sqTower, bump, sn, angD, fr1 } = P, ab = Math.abs;
    const tower = (a, h, w, c, cap) => at(a, (x) => { const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, haze(c, 0.28)); gr.addColorStop(0.55, haze('#E4EEF6', 0.15)); gr.addColorStop(1, haze(c, 0.34)); g.fillStyle = gr; g.fillRect(x - w / 2, HZ - h, w, h + 3); g.fillStyle = 'rgba(70,100,130,.22)'; for (let y = HZ - h + 4; y < HZ; y += 5) g.fillRect(x - w / 2, y, w, 1.6); if (cap === 'aguja') { g.fillStyle = haze(c, 0.3); g.beginPath(); g.moveTo(x - w / 2, HZ - h); g.lineTo(x, HZ - h - 26); g.lineTo(x + w / 2, HZ - h); g.fill(); } if (cap === 'sesgo') { g.fillStyle = haze(c, 0.3); g.beginPath(); g.moveTo(x - w / 2, HZ - h); g.lineTo(x + w / 2, HZ - h - 12); g.lineTo(x + w / 2, HZ - h); g.fill(); } if (cap === 'arco') { g.fillStyle = haze(c, 0.3); g.beginPath(); g.arc(x, HZ - h, w / 2, Math.PI, 0); g.fill(); } });
    const velero = (a, k) => at(a, (x) => { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(x, HZ - 1); g.lineTo(x + 1, HZ - 16 * k); g.lineTo(x + 9 * k, HZ - 1); g.fill(); g.fillStyle = haze('#8A6A50', 0.3); g.fillRect(x - 4 * k, HZ - 1, 15 * k, 2.4 * k); });
    const pico = (c, w, h) => (a) => { const d = ab(angD(a, c)); return d < w ? (1 - d / w) ** 0.9 * h * (0.92 + 0.08 * ab(sn(a, 60, c))) : 0; };
    switch (kind) {
      case 'hanglip': // el bosque de Waterberg: mesetas de roca rojiza y sabana de acacias
        lowLand(haze('#B7B274', 0.4), haze('#A5A062', 0.28));
        mtn(haze('#A9826E', 0.5), (a) => { const v = 30 + 22 * sn(a, 2, 1) + 12 * sn(a, 5, 0.4); return Math.min(46, Math.max(0, v * 1.5)); });
        mtn(haze('#B0765A', 0.35), (a) => Math.min(78, bump(a, 180, 60) * 140) + Math.min(34, bump(a, -60, 16) * 60) + Math.min(38, bump(a, 58, 14) * 66));
        forest(-180, 180, 0, 9, [haze('#7E9A52', 0.25), haze('#93A85C', 0.3), haze('#6E8A48', 0.25)]); return true;
      case 'tanahlot': // el templo de Tanah Lot sobre su roca, el Índico, terrazas y palmeras
        lowLand(haze('#8DB56C', 0.42), haze('#7CA65C', 0.3)); sea(-179, 14, '#2A8FB8');
        layer(haze('#8AA0B4', 0.65), (a) => bump(a, -120, 24) * 16);
        at(-19, (x) => { g.fillStyle = haze('#5A5048', 0.25); g.beginPath(); g.moveTo(x - 58, HZ + 5); g.quadraticCurveTo(x - 52, HZ - 26, x - 34, HZ - 30); g.quadraticCurveTo(x, HZ - 38, x + 36, HZ - 28); g.quadraticCurveTo(x + 50, HZ - 18, x + 54, HZ + 5); g.fill(); g.fillStyle = haze('#4E8A4A', 0.2); for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x - 36 + k * 9, HZ - 33 - (k % 3) * 3, 7, 0, 7); g.fill(); }
          const meru = (mx, n, s) => { for (let k = 0; k < n; k++) { const w = (17 - k * 2.3) * s, y = HZ - 36 - k * 9 * s; g.fillStyle = haze('#6E4A34', 0.2); g.fillRect(mx - w * 0.28, y - 7 * s, w * 0.56, 8 * s); g.fillStyle = haze('#3E342E', 0.18); g.beginPath(); g.moveTo(mx - w * 0.72, y - 5 * s); g.lineTo(mx - w * 0.2, y - 11 * s); g.lineTo(mx + w * 0.2, y - 11 * s); g.lineTo(mx + w * 0.72, y - 5 * s); g.fill(); } }; meru(x - 12, 5, 1.05); meru(x + 14, 3, 0.95); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x - 62, HZ + 2, 124, 2.2); });
        layer(haze('#7FA868', 0.3), (a) => (ab(angD(a, 96)) < 84 ? 14 + 7 * ab(sn(a, 7, 1)) : 0)); forest(14, 178, 4, 13, [haze('#3E8A4A', 0.2), haze('#58A052', 0.22)]); forest(10, 178, 4, 20, [haze('#3B8346', 0.18), haze('#2F7440', 0.18)], 'palm'); return true;
      case 'kinsale': // el Atlántico por todas partes y la costa de Cork con sus acantilados y prados
        lowLand(haze('#93B87C', 0.42), haze('#80A76A', 0.3)); sea(-179, 179, '#2F6E92');
        layer(haze('#7F9A78', 0.45), (a) => bump(a, -112, 34) * (22 + 5 * sn(a, 11, 1)) + bump(a, 128, 34) * (24 + 6 * sn(a, 9, 0.3))); layer(haze('#6B665E', 0.4), (a) => bump(a, -112, 30) * 11 + bump(a, 128, 30) * 12); velero(-52, 1); velero(34, 0.8); return true;
      case 'dubai': // rascacielos de Dubái Marina y Media City sobre el desierto
        lowLand(haze('#E2C692', 0.35), haze('#D8B880', 0.22)); layer(haze('#DCC296', 0.35), (a) => 8 + 5 * sn(a, 5, 1) + 3 * sn(a, 14, 2));
        for (let k = 0; k < 30; k++) { const r = fr1(Math.sin(k * 7.3 + 2) * 991), r2 = fr1(Math.sin(k * 3.1) * 577); tower(-34 + k * 2.9, 58 + r * 66, 11 + r2 * 7, ['#7FA0BC', '#93AEC6', '#6E90AE', '#A8B4C0'][k % 4], ['', 'aguja', 'sesgo', '', 'arco'][k % 5]); }
        for (let k = 0; k < 12; k++) { const r = fr1(Math.sin(k * 5.7) * 731); tower(100 + k * 3.4, 26 + r * 32, 13, '#9FB0C0', ''); tower(-120 + k * 3, 20 + r * 24, 14, '#B4B0A6', ''); }
        forest(-60, 70, 0, 9, [haze('#5E9A54', 0.25), haze('#4E8A4C', 0.25)]); forest(-180, 180, 0, 15, [haze('#4E8A4C', 0.22)], 'palm'); return true;
      case 'malaren': // el lago Mälaren, bosques de abetos y el castillo blanco de Bro Hof
        lowLand(haze('#86B278', 0.42), haze('#74A266', 0.3)); sea(-178, 26, '#4E8FBC'); layer(haze('#8AA6A0', 0.6), (a) => 9 + 4 * sn(a, 5, 1));
        forest(-180, 180, 0, 11, [haze('#3E7048', 0.4), haze('#4E8054', 0.42)], 'pine'); forest(28, 180, 2, 18, [haze('#2F6240', 0.25), haze('#3E7248', 0.25), haze('#5E9A58', 0.25)], 'pine');
        at(48, (x) => { g.fillStyle = haze('#F4EEDF', 0.15); g.fillRect(x - 34, HZ - 40, 68, 38); for (const d of [-34, 34]) { g.fillRect(x + d - 7, HZ - 52, 14, 50); g.fillStyle = haze('#4E5A66', 0.2); g.beginPath(); g.moveTo(x + d - 9, HZ - 52); g.lineTo(x + d, HZ - 74); g.lineTo(x + d + 9, HZ - 52); g.fill(); g.fillStyle = haze('#F4EEDF', 0.15); } g.fillStyle = haze('#4E5A66', 0.2); g.beginPath(); g.moveTo(x - 32, HZ - 40); g.lineTo(x - 22, HZ - 54); g.lineTo(x + 22, HZ - 54); g.lineTo(x + 32, HZ - 40); g.fill(); g.fillStyle = 'rgba(70,90,120,.45)'; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) g.fillRect(x - 29 + i * 7, HZ - 35 + j * 11, 3, 5.5); }); velero(-60, 1); velero(-20, 0.8); return true;
      case 'haikou': // conos volcánicos bajos, selva y el gran hotel
        lowLand(haze('#7FAE6A', 0.42), haze('#6E9E5A', 0.3)); mtn(haze('#7C9684', 0.5), (a) => pico(-46, 26, 42)(a) + pico(68, 30, 50)(a) + pico(150, 34, 44)(a));
        forest(-180, 180, 0, 15, [haze('#3E8048', 0.22), haze('#549254', 0.25), haze('#2F6E40', 0.22)]); forest(-180, 180, 0, 20, [haze('#3B8346', 0.2)], 'palm'); for (const [a, h] of [[-13, 52], [-9, 66], [-5, 58]]) tower(a, h, 40, '#C6B79C', ''); return true;
      case 'barbados': // paredes de piedra coralina de la cantera, palmeras y el Caribe
        lowLand(haze('#8DBB72', 0.42), haze('#7CAB62', 0.3)); sea(120, 220, '#22A6C8');
        mtn(haze('#DDD0B2', 0.3), (a) => (ab(angD(a, 0)) < 100 ? Math.min(56, 44 + 14 * sn(a, 6, 1) + 9 * sn(a, 17, 0.3)) * Math.min(1, (100 - ab(angD(a, 0))) / 12) : 0)); layer(haze('#74A85C', 0.25), (a) => 0);
        forest(-100, 100, 44, 10, [haze('#4E9A50', 0.2), haze('#62A85A', 0.22)]); forest(-100, 100, 44, 17, [haze('#3B8346', 0.2)], 'palm'); forest(100, 260, 0, 13, [haze('#4E9A50', 0.22)], 'palm'); return true;
      case 'lofoten': // paredes afiladas de las Lofoten con nieve, el mar de Noruega y un pueblecito rojo
        lowLand(haze('#9DB188', 0.42), haze('#8AA076', 0.3)); sea(-179, 40, '#3A7FA0');
        mtn(haze('#74869A', 0.42), (a) => -7 * ab(sn(a, 43, 1)) + Math.max(pico(-64, 15, 74)(a), pico(-48, 11, 96)(a), pico(-31, 9, 92)(a), pico(-15, 8, 112)(a), pico(-2, 7, 84)(a), pico(13, 9, 124)(a), pico(28, 9, 96)(a), pico(46, 12, 88)(a), pico(62, 12, 112)(a), pico(78, 15, 92)(a), pico(98, 20, 118)(a), pico(122, 18, 86)(a), pico(150, 22, 98)(a), pico(-160, 24, 66)(a)), 62);
        layer(haze('#8FA67A', 0.32), (a) => (ab(angD(a, 104)) < 62 ? 12 + 6 * ab(sn(a, 9, 1)) : 0)); for (let k = 0; k < 9; k++) at(58 + k * 3.1, (x) => { g.fillStyle = haze(k % 3 ? '#B23A2E' : '#E8C25A', 0.15); g.fillRect(x, HZ - 12, 11, 10); g.fillStyle = haze('#F4F4F4', 0.1); g.beginPath(); g.moveTo(x - 1, HZ - 12); g.lineTo(x + 5.5, HZ - 18); g.lineTo(x + 12, HZ - 12); g.fill(); }); return true;
      case 'crans': // los Alpes nevados al otro lado del valle del Ródano
        lowLand(haze('#7FAE74', 0.45), haze('#6E9E62', 0.3)); mtn(haze('#9FB2CE', 0.55), (a) => Math.max(pico(-26, 9, 104)(a), pico(2, 8, 112)(a), pico(26, 9, 108)(a), pico(54, 10, 96)(a), pico(-52, 10, 90)(a), pico(84, 14, 88)(a), pico(110, 16, 80)(a), pico(-90, 16, 84)(a), 26 + 8 * sn(a, 9, 1)), 48);
        mtn(haze('#6E88AE', 0.36), (a) => Math.max(pico(-38, 13, 116)(a), pico(-11, 11, 138)(a), pico(13, 11, 158)(a), pico(37, 11, 126)(a), pico(66, 15, 112)(a), pico(-68, 15, 100)(a)) - 9 * ab(sn(a, 37, 1)) - 5 * ab(sn(a, 83, 2)), 70); layer(haze('#7C9A8E', 0.4), (a) => 34 + 9 * sn(a, 4, 1) + 6 * sn(a, 11, 2)); forest(-180, 180, 6, 14, [haze('#2F6248', 0.3), haze('#3E7254', 0.3)], 'pine');
        for (let k = 0; k < 14; k++) at(118 + k * 6.4, (x) => { const y = HZ - 14 - (k % 3) * 7; g.fillStyle = haze('#8A5A38', 0.18); g.fillRect(x, y - 9, 15, 10); g.fillStyle = haze('#5E3E2A', 0.2); g.beginPath(); g.moveTo(x - 3, y - 9); g.lineTo(x + 7.5, y - 16); g.lineTo(x + 18, y - 9); g.fill(); }); return true;
      case 'sandwich': // la bahía de Pegwell, los acantilados blancos de Ramsgate y dunas doradas
        lowLand(haze('#B4BC82', 0.42), haze('#A2AC70', 0.3)); sea(20, 130, '#4F8CAE'); layer(haze('#F6F4EA', 0.15), (a) => bump(a, 44, 20) * 15); layer(haze('#8CAA74', 0.35), (a) => bump(a, 44, 20) * 17 - 13 * bump(a, 44, 20));
        town(34, 54, 13, 8, [haze('#EDE6D8', 0.3), haze('#DDD3C2', 0.3)], [haze('#8A6A5E', 0.3)]); layer(haze('#B8B878', 0.28), (a) => 11 + 7 * ab(sn(a, 12, 1)) + 4 * ab(sn(a, 29, 2))); town(-150, -110, 3, 13, [haze('#C9A88C', 0.3), haze('#E4DCCB', 0.3)], [haze('#8E4E3E', 0.3)]); sqTower(-132, 3, 34, haze('#B8AE9C', 0.3), 8); return true;
      case 'bariloche': // los lagos Moreno y Nahuel Huapi, los Andes nevados y el hotel en su colina
        lowLand(haze('#7FA874', 0.42), haze('#6E9862', 0.3)); mtn(haze('#7C93B4', 0.45), (a) => Math.max(pico(-70, 16, 96)(a), pico(-40, 13, 122)(a), pico(-17, 10, 104)(a), pico(6, 13, 134)(a), pico(31, 14, 108)(a), pico(74, 22, 88)(a), pico(150, 34, 74)(a), pico(-120, 28, 80)(a), 30 + 8 * sn(a, 7, 1)) - 8 * ab(sn(a, 41, 1)), 70);
        sea(-70, 34, '#2F7FB4'); layer(haze('#4E7E62', 0.3), (a) => bump(a, -52, 18) * 26 + bump(a, 26, 14) * 24 + (ab(angD(a, 0)) > 66 ? 18 + 6 * sn(a, 5, 1) : 0)); forest(34, 290, 4, 15, [haze('#2F6248', 0.25), haze('#477A52', 0.25)], 'pine');
        at(26, (x) => { g.fillStyle = haze('#E9DCC0', 0.12); g.fillRect(x - 48, HZ - 46, 96, 24); g.fillStyle = haze('#A8452E', 0.15); g.beginPath(); g.moveTo(x - 52, HZ - 46); g.lineTo(x - 38, HZ - 60); g.lineTo(x + 38, HZ - 60); g.lineTo(x + 52, HZ - 46); g.fill(); g.beginPath(); g.moveTo(x - 12, HZ - 58); g.lineTo(x, HZ - 76); g.lineTo(x + 12, HZ - 58); g.fill(); g.fillStyle = 'rgba(70,90,110,.45)'; for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) g.fillRect(x - 44 + i * 7.6, HZ - 42 + j * 9, 3.4, 5); }); return true;
      case 'messinia': // el mar Jónico, colinas de olivos y la sierra del Taigeto a lo lejos
        lowLand(haze('#A8B27A', 0.42), haze('#96A268', 0.3)); sea(-179, 4, '#2F8FC4'); mtn(haze('#93A0B4', 0.6), (a) => (ab(angD(a, 96)) < 74 ? 40 + 20 * ab(sn(a, 4, 1)) + 9 * ab(sn(a, 13, 2)) : 0)); layer(haze('#98A876', 0.35), (a) => (ab(angD(a, 92)) < 88 ? 20 + 8 * sn(a, 5, 1) : 0));
        for (let k = 0; k < 90; k++) at(6 + k * 1.9, (x) => { const y = HZ - 5 - (k * 7) % 17; g.fillStyle = haze('#7E9468', 0.22); g.beginPath(); g.arc(x, y, 5.4, 0, 7); g.fill(); }); town(60, 78, 16, 9, [haze('#FFFFFF', 0.15), haze('#F4EADA', 0.18)], [haze('#C0694A', 0.22)]); velero(-44, 1); velero(-92, 0.8); return true;
      case 'rabat': // el bosque de alcornoques y eucaliptos de Dar Es Salam y el Atlántico Medio al fondo
        lowLand(haze('#8DB074', 0.42), haze('#7CA064', 0.3)); layer(haze('#93A6A0', 0.6), (a) => 15 + 6 * sn(a, 3, 1)); forest(-180, 180, 0, 26, [haze('#3E6E3E', 0.2), haze('#4E7E48', 0.24), haze('#5E8A50', 0.25)]); forest(-180, 180, 0, 15, [haze('#477A44', 0.18), haze('#5A8A4C', 0.2)]);
        at(24, (x) => { g.fillStyle = haze('#E4C49A', 0.18); g.fillRect(x - 7, HZ - 74, 14, 74); g.fillStyle = haze('#3E8A6A', 0.2); g.fillRect(x - 7, HZ - 66, 14, 5); g.fillStyle = haze('#E4C49A', 0.18); g.fillRect(x - 4, HZ - 86, 8, 12); g.beginPath(); g.arc(x, HZ - 86, 4, Math.PI, 0); g.fill(); }); return true;
      case 'cabo': // el mar de Cortés y las sierras áridas de Baja California
        lowLand(haze('#D8BE92', 0.38), haze('#CBAE80', 0.25)); sea(-6, 176, '#1F7FB4'); mtn(haze('#B08E7A', 0.45), (a) => (ab(angD(a, -88)) < 84 ? 46 + 26 * ab(sn(a, 5, 1)) + 12 * ab(sn(a, 17, 0.6)) : 0)); layer(haze('#C4A47C', 0.35), (a) => (ab(angD(a, -88)) < 86 ? 15 + 6 * ab(sn(a, 8, 2)) : 0)); layer(haze('#A89080', 0.45), (a) => bump(a, 24, 9) * 22 + bump(a, 14, 4) * 14);
        for (let k = 0; k < 30; k++) at(-166 + k * 5.2, (x) => { const h = 13 + (k * 5) % 9; g.strokeStyle = haze('#5E7E4E', 0.2); g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, HZ); g.lineTo(x, HZ - h); g.moveTo(x, HZ - h * 0.4); g.lineTo(x + 5, HZ - h * 0.45); g.lineTo(x + 5, HZ - h * 0.8); g.stroke(); }); velero(60, 1); return true;
      case 'praslin': // Anse Georgette: agua turquesa, islas verdes y selva
        lowLand(haze('#6EA85E', 0.4), haze('#5E9850', 0.28)); sea(-74, 74, '#19B0C6'); mtn(haze('#5E8E74', 0.5), (a) => bump(a, -24, 9) * 34 + bump(a, 22, 6) * 20 + bump(a, 33, 9) * 13); mtn(haze('#4E8A50', 0.3), (a) => (ab(angD(a, 180)) < 112 ? 62 + 16 * sn(a, 4, 1) + 8 * ab(sn(a, 13, 2)) : 0)); forest(74, 286, 24, 15, [haze('#3E8246', 0.2), haze('#58994E', 0.22)]); forest(74, 286, 10, 20, [haze('#3B8346', 0.2)], 'palm'); velero(4, 1); return true;
      case 'jeju': // el Hallasan, el monte más alto de Corea: ancho y suave, con pinares
        lowLand(haze('#7FAC70', 0.42), haze('#6E9C60', 0.3)); mtn(haze('#7F96AE', 0.5), (a) => { const d = ab(angD(a, 34)); return d < 74 ? 84 * Math.exp(-((d / 34) ** 1.6)) + 5 * ab(sn(a, 23, 1)) * Math.exp(-((d / 34) ** 2)) : 0; }, 74); layer(haze('#8AA68E', 0.45), (a) => 18 + 7 * sn(a, 5, 1) + 4 * sn(a, 13, 2) + bump(a, -70, 11) * 16 + bump(a, -110, 9) * 14); forest(-180, 180, 2, 18, [haze('#2F6242', 0.25), haze('#3E724A', 0.25)], 'pine'); forest(-180, 180, 0, 11, [haze('#C4663E', 0.3), haze('#5E9250', 0.25), haze('#D99A4A', 0.32)]); return true;
      case 'mauricio': // las montañas de Bambou, la laguna y la Isla de los Ciervos
        lowLand(haze('#83B86C', 0.42), haze('#72A85C', 0.3)); mtn(haze('#5E8A6E', 0.45), (a) => Math.max(pico(56, 12, 78)(a), pico(72, 9, 104)(a), pico(88, 14, 84)(a), pico(108, 12, 98)(a), pico(130, 20, 72)(a), pico(160, 24, 60)(a))); sea(-178, 28, '#16AEC8'); layer(haze('#5E9A62', 0.35), (a) => bump(a, -36, 13) * 9 + bump(a, -90, 18) * 8); forest(-46, -26, 6, 8, [haze('#3B8346', 0.28)], 'palm'); forest(28, 182, 0, 13, [haze('#4E9A50', 0.22), haze('#3E8A48', 0.22)]); forest(28, 182, 2, 20, [haze('#3B8346', 0.18)], 'palm'); velero(-14, 1); velero(-64, 0.9); return true;
      case 'rio': // la Pedra da Gávea, los morros, la laguna de Marapendi y los edificios de Barra da Tijuca
        lowLand(haze('#93B878', 0.42), haze('#82A868', 0.3)); mtn(haze('#6E8A8E', 0.48), (a) => 24 + 14 * ab(sn(a, 6, 1)) + bump(a, -58, 13) * 40 + bump(a, 82, 20) * 46);
        at(26, (x) => { g.fillStyle = haze('#8A8A84', 0.32); g.beginPath(); g.moveTo(x - 92, HZ + 2); g.quadraticCurveTo(x - 58, HZ - 40, x - 40, HZ - 96); g.lineTo(x - 34, HZ - 126); g.lineTo(x + 16, HZ - 124); g.quadraticCurveTo(x + 24, HZ - 90, x + 44, HZ - 66); g.quadraticCurveTo(x + 66, HZ - 30, x + 100, HZ + 2); g.fill(); g.fillStyle = haze('#4E8456', 0.35); g.beginPath(); g.moveTo(x - 92, HZ + 2); g.quadraticCurveTo(x - 58, HZ - 40, x - 42, HZ - 78); g.quadraticCurveTo(x, HZ - 66, x + 46, HZ - 62); g.quadraticCurveTo(x + 66, HZ - 30, x + 100, HZ + 2); g.fill(); });
        sea(-130, -96, '#4E94B4'); for (let k = 0; k < 26; k++) { const r = fr1(Math.sin(k * 5.1 + 1) * 811); tower(-40 + k * 2.1, 24 + r * 24, 13, ['#D9D4C8', '#C8CED4', '#E4DCCB'][k % 3], ''); } forest(-180, 180, 0, 12, [haze('#3E8048', 0.22), haze('#549254', 0.25)]); forest(-180, 180, 0, 15, [haze('#3B8346', 0.2)], 'palm'); return true;
      case 'coeur': // el lago Coeur d'Alene entre colinas de pinos y la torre del hotel
        lowLand(haze('#74A468', 0.42), haze('#639458', 0.3)); mtn(haze('#6E8E8A', 0.5), (a) => 40 + 15 * sn(a, 4, 1) + 9 * ab(sn(a, 11, 2))); mtn(haze('#54806A', 0.36), (a) => 22 + 10 * sn(a, 6, 2.2) + 4 * sn(a, 17, 1)); sea(-70, 70, '#3A82B4'); forest(-180, 180, 6, 15, [haze('#2F6242', 0.28), haze('#3E724A', 0.28)], 'pine'); tower(-42, 92, 30, '#C9B79C', 'sesgo'); tower(-37, 40, 46, '#D8C9AE', ''); velero(22, 1); velero(-12, 0.8); return true;
      case 'banff': // el monte Rundle, enorme, y el hotel Banff Springs como un castillo
        lowLand(haze('#6E9E66', 0.42), haze('#5E8E56', 0.3)); mtn(haze('#8A98AC', 0.48), (a) => Math.max(pico(-86, 26, 104)(a), pico(-52, 20, 118)(a), pico(104, 28, 116)(a), pico(150, 30, 108)(a), pico(-140, 34, 112)(a)), 78);
        mtn(haze('#76869C', 0.32), (a) => { const d = angD(a, 6); return d > -34 && d < 62 ? Math.max(0, d < 0 ? 158 * (1 + d / 34) : 158 - d * 1.7 - 12 * ab(sn(a, 14, 1))) : 0; }, 96); layer(haze('#4E7E62', 0.34), (a) => 26 + 9 * sn(a, 5, 1)); forest(-180, 180, 4, 24, [haze('#264E3A', 0.22), haze('#2F5E44', 0.24)], 'pine');
        at(-128, (x) => { g.fillStyle = haze('#B8A488', 0.15); g.fillRect(x - 44, HZ - 66, 88, 50); g.fillRect(x - 13, HZ - 92, 26, 70); g.fillStyle = haze('#4E6A5E', 0.18); for (const [d, w, y] of [[-32, 26, 66], [32, 26, 66], [0, 30, 92]]) { g.beginPath(); g.moveTo(x + d - w / 2, HZ - y); g.lineTo(x + d, HZ - y - 24); g.lineTo(x + d + w / 2, HZ - y); g.fill(); } g.fillStyle = 'rgba(60,70,90,.4)'; for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) g.fillRect(x - 40 + i * 7.6, HZ - 60 + j * 8.6, 3, 5); }); return true;
      case 'porthcawl': // el canal de Bristol, la costa de Exmoor enfrente y el pueblo de Porthcawl
        lowLand(haze('#A2B47E', 0.42), haze('#90A46C', 0.3)); sea(-96, 96, '#4E86A6'); layer(haze('#8FA2B4', 0.68), (a) => bump(a, -10, 40) * (15 + 5 * sn(a, 9, 1))); layer(haze('#93A8A0', 0.55), (a) => bump(a, 78, 16) * 16); town(-140, -100, 4, 15, [haze('#E9E4D8', 0.32), haze('#D9D2C2', 0.32), haze('#F2EEE4', 0.3)], [haze('#5F6670', 0.3), haze('#7A5E56', 0.3)]); layer(haze('#A6B278', 0.3), (a) => (ab(angD(a, 180)) < 84 ? 10 + 6 * ab(sn(a, 17, 1)) : 0)); forest(100, 260, 2, 6, [haze('#6E8F55', 0.25), haze('#D0B040', 0.3)]); velero(-34, 0.9); return true;
      case 'phuket': // colinas de selva con cicatrices rojas de la mina
        lowLand(haze('#6EA85E', 0.42), haze('#5E9850', 0.3)); mtn(haze('#6A9484', 0.5), (a) => 50 + 20 * sn(a, 3, 1) + 13 * ab(sn(a, 8, 2)) + 6 * ab(sn(a, 21, 1))); mtn(haze('#B8603E', 0.3), (a) => bump(a, -26, 8) * 46 + bump(a, 34, 10) * 50 + bump(a, 118, 12) * 40); mtn(haze('#4E8A50', 0.32), (a) => 24 + 10 * sn(a, 5, 2) + 6 * ab(sn(a, 14, 1))); forest(-180, 180, 0, 20, [haze('#347A40', 0.2), haze('#4A8E4A', 0.22), haze('#2B6A38', 0.2)]); forest(-180, 180, 4, 20, [haze('#2F7440', 0.2)], 'palm'); return true;
      case 'natadola': // el Pacífico con la espuma del arrecife y colinas verdes de Viti Levu
        lowLand(haze('#93BC70', 0.42), haze('#82AC60', 0.3)); sea(-179, 6, '#1C93C0'); at(-60, (x) => { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 700, HZ + 7, 1300, 2.6); }); layer(haze('#7FA892', 0.6), (a) => bump(a, -74, 13) * 12 + bump(a, -128, 20) * 14); mtn(haze('#7E9E84', 0.5), (a) => (ab(angD(a, 98)) < 78 ? 42 + 16 * sn(a, 4, 1) + 10 * ab(sn(a, 12, 2)) : 0)); layer(haze('#93B26C', 0.32), (a) => (ab(angD(a, 94)) < 88 ? 20 + 8 * sn(a, 6, 0.4) : 0)); forest(6, 180, 0, 13, [haze('#4E9A50', 0.22)]); forest(6, 180, 4, 20, [haze('#3B8346', 0.2)], 'palm'); return true;
      case 'bana': // la sierra de Ba Na, cubierta de selva, con nubes y el teleférico
        lowLand(haze('#74AC66', 0.42), haze('#639C56', 0.3)); mtn(haze('#7C9AA6', 0.55), (a) => 74 + 24 * sn(a, 2, 1) + 18 * ab(sn(a, 7, 2)) + 7 * ab(sn(a, 19, 1))); g.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 16; k++) at(-176 + k * 22.4, (x) => { g.beginPath(); g.ellipse(x, HZ - 58 - (k * 7) % 22, 62 + (k * 13) % 34, 7, 0, 0, 7); g.fill(); }); mtn(haze('#4E8660', 0.36), (a) => 40 + 15 * sn(a, 4, 2) + 9 * ab(sn(a, 11, 1)));
        g.strokeStyle = 'rgba(70,80,90,.55)'; g.lineWidth = 1.2; at(18, (x) => { g.strokeStyle = 'rgba(70,80,90,.55)'; g.beginPath(); g.moveTo(x - 150, HZ - 30); g.quadraticCurveTo(x, HZ - 64, x + 170, HZ - 108); g.stroke(); for (let k = 0; k < 5; k++) { const t = 0.12 + k * 0.19, X = (1 - t) ** 2 * (x - 150) + 2 * t * (1 - t) * x + t * t * (x + 170), Y = (1 - t) ** 2 * (HZ - 30) + 2 * t * (1 - t) * (HZ - 64) + t * t * (HZ - 108); g.fillStyle = k % 2 ? '#E8503C' : '#F4C23A'; g.fillRect(X - 3.6, Y + 3, 7.2, 6); } }); forest(-180, 180, 0, 20, [haze('#347A40', 0.2), haze('#4A8E4A', 0.22), haze('#2B6A38', 0.2)]); return true;
      default: return false;
    }
  }

  /* ---------------------------------------------------------------- piezas nuevas en 3D */
  function kit(K) {
    const { THREE, mergeParts, blobGeo, C3, jc, fr1 } = K, cyl = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n || 7);
    return {
      fir: { cy: 7, r: 2.1, mk: () => mergeParts([{ g: cyl(0.16, 0.3, 2.4, 6), p: [0, 1.2, 0], c: C3('#6E4E34') }, ...[[2.1, 3.1, 3.4], [1.75, 5.1, 3.2], [1.35, 7, 3], [0.95, 8.8, 2.7], [0.5, 10.4, 2]].map(([r, y, h], j) => ({ g: new THREE.ConeGeometry(r, h, 9), p: [0, y, 0], r: [0, j * 0.5, 0], c: jc(j % 2 ? '#2C6246' : '#356F50', 0.08) }))]) },
      birch: { cy: 6, r: 1.9, mk: () => mergeParts([{ g: cyl(0.12, 0.2, 6, 6), p: [0, 3, 0], c: (i) => C3(fr1(Math.sin(i * 5.3) * 713) < 0.22 ? '#4A4640' : '#F0ECE2') }, ...[[0, 6.8, 0, 1.6], [-0.8, 5.6, 0.4, 1.3], [0.9, 5.8, -0.3, 1.35], [0.1, 7.9, 0.1, 1.1], [0, 5, 0.9, 1]].map(([x, y, z, r], j) => ({ g: blobGeo(r, 1, 0.12, j * 1.7), p: [x, y, z], s: [0.95, 1.1, 0.95], c: jc(j % 2 ? '#8CC25A' : '#79B24E', 0.1) }))]) },
      olive: { cy: 3.1, r: 2, mk: () => mergeParts([{ g: cyl(0.26, 0.5, 1.7, 7), p: [0, 0.85, 0], r: [0, 0, 0.12], c: jc('#7E6E5A', 0.08) }, { g: cyl(0.13, 0.2, 1.5, 5), p: [0.5, 2, 0], r: [0, 0, -0.7], c: C3('#7E6E5A') }, { g: cyl(0.12, 0.18, 1.4, 5), p: [-0.6, 2, 0.1], r: [0, 0, 0.7], c: C3('#7E6E5A') }, ...[[0, 3.3, 0, 1.5], [-1.2, 2.8, 0.3, 1.2], [1.2, 2.9, -0.3, 1.25], [0.1, 2.8, 1.1, 1.1], [0, 2.8, -1.1, 1.1]].map(([x, y, z, r], j) => ({ g: blobGeo(r, 1, 0.13, j * 2.1), p: [x, y, z], s: [1.05, 0.78, 1], c: jc(j % 2 ? '#8FA47C' : '#7C9269', 0.1) }))]) },
      acacia: { cy: 4.6, r: 3, mk: () => mergeParts([{ g: cyl(0.16, 0.3, 3, 6), p: [0, 1.5, 0], c: C3('#6E5238') }, ...[-1, 0, 1, 2].map((k) => ({ g: cyl(0.07, 0.12, 2.6, 5), p: [Math.cos(k * 1.6) * 0.9, 3.7, Math.sin(k * 1.6) * 0.9], r: [Math.sin(k * 1.6) * 0.75, 0, -Math.cos(k * 1.6) * 0.75], c: C3('#6E5238') })), ...[[0, 4.9, 0, 2], [-1.7, 4.7, 0.4, 1.5], [1.7, 4.8, -0.4, 1.6], [0.3, 4.7, 1.7, 1.5], [-0.3, 4.7, -1.7, 1.5]].map(([x, y, z, r], j) => ({ g: blobGeo(r, 1, 0.1, j * 1.9), p: [x, y, z], s: [1.2, 0.26, 1.2], c: jc(j % 2 ? '#7E9A4A' : '#6C8A40', 0.1) }))]) },
      cactus: { cy: 2.6, r: 0.9, mk: () => { const c = jc('#5E8A52', 0.12), P = [{ g: cyl(0.3, 0.34, 4.4, 9), p: [0, 2.2, 0], c }, { g: blobGeo(0.31, 1, 0, 1), p: [0, 4.4, 0], c }]; for (const [a, y, h] of [[0, 1.7, 1.9], [2.2, 1.3, 2.3], [4.2, 2, 1.5]]) { const x = Math.cos(a) * 0.75, z = Math.sin(a) * 0.75; P.push({ g: cyl(0.2, 0.2, 0.8, 7), p: [x * 0.6, y, z * 0.6], r: [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4], c }, { g: cyl(0.2, 0.22, h, 8), p: [x, y + h / 2, z], c }, { g: blobGeo(0.21, 1, 0, 2), p: [x, y + h, z], c }); } return mergeParts(P); } },
      granito: { cy: 1.2, r: 1.6, mk: () => mergeParts([{ g: blobGeo(1.5, 2, 0.13, 3), p: [0, 0.9, 0], s: [1.15, 0.95, 1], c: jc('#A8A29A', 0.1) }, { g: blobGeo(1, 2, 0.12, 6), p: [1.4, 0.5, 0.6], s: [1, 0.85, 1], c: jc('#968F88', 0.1) }, { g: blobGeo(0.8, 1, 0.12, 8), p: [-1.2, 0.4, 0.7], c: jc('#B4AEA4', 0.1) }]) },
      lava: { cy: 0.7, r: 1.3, mk: () => mergeParts([{ g: blobGeo(1, 1, 0.3, 4), p: [0, 0.4, 0], s: [1.5, 0.85, 1.2], c: jc('#3C383C', 0.12) }, { g: blobGeo(0.7, 1, 0.32, 7), p: [1.2, 0.3, 0.5], c: jc('#4A4448', 0.12) }, { g: blobGeo(0.5, 0, 0.3, 9), p: [-1.2, 0.25, 0.4], c: jc('#2E2A2E', 0.12) }]) },
      geranio: { cy: 0.4, r: 1, mk: () => mergeParts([{ g: blobGeo(0.9, 1, 0.12, 2), p: [0, 0.35, 0], s: [1.6, 0.6, 1], c: (i) => { const q = fr1(Math.sin(i * 5.17) * 4127.9); return C3(q < 0.5 ? '#E23A3A' : q < 0.66 ? '#FFFFFF' : '#4E9A50'); } }]) },
      flamenco: { cy: 0.9, r: 0.5, mk: () => { const c = C3('#FF9DB4'), l = C3('#E07A94'); return mergeParts([{ g: cyl(0.025, 0.025, 1, 5), p: [0.06, 0.5, 0], c: l }, { g: cyl(0.025, 0.025, 1, 5), p: [-0.06, 0.5, 0.05], c: l }, { g: blobGeo(0.28, 1, 0.04, 1), p: [0, 1.15, 0], s: [0.8, 0.75, 1.35], c }, { g: cyl(0.04, 0.06, 0.7, 6), p: [0, 1.5, 0.42], r: [0.35, 0, 0], c }, { g: cyl(0.04, 0.04, 0.45, 6), p: [0, 1.95, 0.42], r: [-0.5, 0, 0], c }, { g: blobGeo(0.09, 1, 0, 1), p: [0, 2.14, 0.34], c }, { g: new THREE.ConeGeometry(0.045, 0.2, 5), p: [0, 2.05, 0.46], r: [2.4, 0, 0], c: C3('#2E3440') }]); } },
    };
  }
  // piezas sueltas (faro, ruinas, barca, el mono de hierba). Devuelve true si la ha puesto.
  function pieza(k, x, z, wd, K) {
    const { THREE, S, h, C3, building, HOLE } = K, M = (c) => new THREE.MeshLambertMaterial({ color: C3(c) }), put = (g, m, y, G, px, pz, ry) => { const q = new THREE.Mesh(g, m); q.position.set(px || 0, y, pz || 0); if (ry) q.rotation.y = ry; G.add(q); return q; };
    if (k === 'faro') { const G = new THREE.Group(), w = M('#FFFFFF'), n = M('#2A2E36'), r = [2.6, 2.4, 2.2, 2, 1.85]; for (let i = 0; i < 5; i++) put(new THREE.CylinderGeometry(r[i] - 0.17, r[i], 4.4, 20), i % 2 ? n : w, 2.2 + i * 4.4, G); put(new THREE.CylinderGeometry(2.5, 2.3, 0.4, 20), w, 22.1, G); put(new THREE.CylinderGeometry(1.25, 1.25, 2.3, 14), new THREE.MeshBasicMaterial({ color: 0xffefb0 }), 23.4, G); for (let i = 0; i < 8; i++) put(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 5), n, 23.4, G, Math.cos(i * 0.785) * 1.28, Math.sin(i * 0.785) * 1.28); put(new THREE.ConeGeometry(1.7, 1.6, 16), n, 25.3, G); G.position.set(x, h(x, z) - 0.3, z); S.add(G); building({ fl: 1, d: 7, roof: 'gable', style: 'stucco', x: x + 9, z: z + 4, w: 12, y: h(x + 9, z + 4) - 0.6, rot: 0.3, rc: 'slate' }); K.st.blds.push({ x, z, rot: 0, hw: 2.6, hd: 2.6, y0: h(x, z), wall: h(x, z) + 22, top: h(x, z) + 26, r: 6 }); return true; }
    if (k === 'ruina') { const G = new THREE.Group(), m = K.stoneMat(), y0 = h(x, z); const b = (px, pz, w, hh, d) => { const g = new THREE.BoxGeometry(w, hh, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.max(w, d) / 3, uv.getY(i) * hh / 2.6); put(g, m, hh / 2 - 0.5, G, px, pz); }; b(-4.5, 0, 0.9, 4.2, 8); b(4.5, -1.5, 0.9, 2.6, 5); b(-1.6, -4, 5, 3.4, 0.9); b(3, -4, 2, 1.8, 0.9); b(-2.6, 4, 3, 2.2, 0.9); b(0.4, 1, 1.7, 10.5, 1.7); /* chimenea de un antiguo ingenio de azúcar */ G.position.set(x, y0, z); G.rotation.y = -0.4; S.add(G); K.st.blds.push({ x, z, rot: -0.4, hw: 5, hd: 4.5, y0, wall: y0 + 4, top: y0 + 6, r: 8 }); return true; }
    if (k === 'barca') { const G = new THREE.Group(), s = new THREE.Shape(); s.moveTo(-0.9, -2); s.lineTo(0.9, -2); s.lineTo(0.95, 0.9); s.quadraticCurveTo(0.7, 2.2, 0, 2.8); s.quadraticCurveTo(-0.7, 2.2, -0.95, 0.9); const g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false }); g.rotateX(Math.PI / 2); put(g, M('#8A4E2C'), 0.62, G); put(new THREE.BoxGeometry(1.5, 0.08, 2.4), M('#D9B98A'), 0.66, G, 0, -0.6); for (const sx of [-0.75, 0.75]) for (const sz of [-1.7, 0.5]) put(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 5), M('#FFFFFF'), 1.45, G, sx, sz); put(new THREE.BoxGeometry(1.9, 0.1, 2.8), M('#E8503C'), 2.28, G, 0, -0.6); G.position.set(x, (HOLE._lv != null ? HOLE._lv : h(x, z)) - 0.18, z); G.rotation.y = x > 0 ? 0.7 : -1.1; G.scale.setScalar(wd / 4); S.add(G); return true; }
    if (k === 'mono') { // isla de hierba con forma de mono (silueta propia) sobre la arena del búnker
      const t = K.canvasTex(256, 256, (g) => { const c = '#4FA85A'; g.fillStyle = c; g.strokeStyle = c; g.lineCap = 'round'; g.beginPath(); g.arc(128, 66, 32, 0, 7); g.arc(92, 62, 14, 0, 7); g.arc(164, 62, 14, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, 138, 36, 50, 0, 0, 7); g.fill(); g.lineWidth = 19; g.beginPath(); g.moveTo(104, 112); g.quadraticCurveTo(56, 118, 44, 66); g.moveTo(152, 112); g.quadraticCurveTo(204, 122, 206, 168); g.stroke(); g.lineWidth = 23; g.beginPath(); g.moveTo(112, 176); g.quadraticCurveTo(88, 200, 92, 232); g.moveTo(146, 176); g.quadraticCurveTo(172, 198, 170, 232); g.stroke(); g.lineWidth = 11; g.beginPath(); g.moveTo(98, 164); g.bezierCurveTo(40, 190, 24, 150, 36, 128); g.stroke(); g.fillStyle = 'rgba(120,200,120,.55)'; g.beginPath(); g.ellipse(128, 140, 21, 32, 0, 0, 7); g.arc(128, 72, 19, 0, 7); g.fill(); });
      const g = new THREE.PlaneGeometry(wd, wd, 24, 24); g.rotateX(-Math.PI / 2); g.translate(x, 0, z); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, K.meshH(p.getX(i), p.getZ(i)) + 0.07); g.computeVertexNormals(); const q = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -3 })); S.add(q); return true; }
    return false;
  }
  window.G3_MUNDO = { holes, flag, pano, kit, pieza };
})();
