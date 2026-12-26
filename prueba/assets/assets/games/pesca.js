/* =====================================================================
 * TinyQuit · Minijuego «Pesca con Tiny» v2 (primera persona) · 19 oct
 * ---------------------------------------------------------------------
 * API:  window.TQPesca = { mount(containerEl), unmount(), again() }
 *
 * Vas tú pescando desde el embarcadero; Tiny se sienta a tu lado con su
 * cañita y reacciona a todo. Todo lo que está en el mundo (caña, sedal,
 * corcho, peces, orilla) se calcula en 3D y se proyecta con una cámara
 * de verdad (ver proj()).
 *  1. Lanzar: mantén pulsado (la caña va hacia atrás por encima del hombro)
 *     y suelta en la franja dorada → «¡Lance perfecto!» (más lejos y
 *     mejores peces). Si aguantas de más, el brazo se cansa y pierde fuerza.
 *  2. Esperar: mordisqueos (¡no toques!) y la picada: toca rápido; si es
 *     al instante, «¡Enganche perfecto!».
 *  3. Pelea: mantén para recoger y suelta cuando la tensión sube al rojo.
 * 25 peces en 3 lugares; dependen del cebo (con %), del lugar y de la hora.
 * Desbloqueos largos (decenas de capturas) para que dure mucho.
 * Guarda en localStorage 'tq.pesca'. Avisa a la app con
 * {game:'pesca', ev:'catch', id, kg, nuevo, especies, total} y {ev:'play'}.
 * ===================================================================== */
(function (root) {
  'use strict';
  function TQT(s) { try { const d = root.TQ_TR; return (d && typeof d[s] === 'string' && d[s]) || s; } catch (e) { return s; } }
  function tf(s, a) { return TQT(s).replace('{a}', a); }
  function tqSend(o) { try { if (root.TQBridge && root.TQBridge.postMessage) root.TQBridge.postMessage(JSON.stringify(o)); } catch (e) { /* sin app */ } }
  const W = 360, LH = 640, KEY = 'tq.pesca', DAY = 480; // un día entero = 8 minutos
  // cámara: ojos a 2,2 m sobre el agua, mirando al frente; horizonte en HY
  const HY = 236, EYE = 2.2, FOC = 560, CX = 180, DECK = 1.1;
  const FD = '"Fredoka","Trebuchet MS",sans-serif';
  const INK = '#22324F', MUTED = '#6B7080';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
  const ease = (t) => t * t * (3 - 2 * t), easeOut = (t) => 1 - Math.pow(1 - t, 3);
  function proj(X, Y, Z) { const z = Math.max(.05, Z); return { x: CX + FOC * X / z, y: HY + FOC * (EYE - Y) / z, k: FOC / z }; }

  // ------------------------------------------------------------------ datos
  const RAR = {
    c: { name: 'Común', w: 1, stam: 1, col: '#5E9E7A', col2: '#7FC29A' },
    u: { name: 'Poco común', w: .38, stam: 1.4, col: '#3B8FD0', col2: '#6CB6EC' },
    r: { name: 'Raro', w: .11, stam: 1.95, col: '#E8833A', col2: '#F6AE62' },
    l: { name: 'Legendario', w: .03, stam: 2.5, col: '#D4A21C', col2: '#F2CF5B' } };
  // Desbloqueos largos (Jose: que dure mucho y cueste)
  const BAITS = [
    { id: 'lombriz', name: 'Lombriz' },
    { id: 'maiz', name: 'Maíz', need: ['trucha', 30] },
    { id: 'grillo', name: 'Grillo', need: ['carpa', 40] },
    { id: 'gamba', name: 'Gamba', need: ['perca', 50] },
    { id: 'cuchara', name: 'Cucharilla', need: ['bass', 25] },
    { id: 'mosca', name: 'Mosca', need: ['arroyo', 5] }, // 9.0: la cascada (se pesca recogiendo)
    { id: 'calamar', name: 'Calamar', need: ['robalo', 8] }, // V10: el delta → mar abierto
    { id: 'luminoso', name: 'Luminoso', need: ['linterna', 6] }]; // V10: la fosa abisal (brilla en la oscuridad)
  // V10: con 8 cebos ya no cabían en la barra: solo salen los que sirven en el lugar donde estás
  const baitsAt = (pl) => BAITS.filter((b) => FISH.some((f) => f.p === pl && f.b[b.id]));
  // lugares: se abren con especies del lugar anterior; cada uno pelea más fuerte
  const PLACES = [
    { id: 'lago', name: 'El lago', need: 0, str: 1 },
    { id: 'rio', name: 'El río', need: 7, from: 'lago', str: 1.15 },
    { id: 'mar', name: 'El muelle', need: 7, from: 'rio', str: 1.3 },
    { id: 'tropical', name: 'La laguna', need: 7, from: 'mar', str: 1.4 },
    { id: 'helado', name: 'El lago helado', need: 4, from: 'tropical', str: 1.5 },
    { id: 'pantano', name: 'El pantano', need: 4, from: 'helado', str: 1.65 },
    // 9.0: tres lugares nuevos (hoja de ruta: +3 por versión)
    { id: 'cascada', name: 'La cascada', need: 4, from: 'pantano', str: 1.8 },
    { id: 'fiordo', name: 'El fiordo', need: 4, from: 'cascada', str: 1.95 },
    { id: 'arrecife', name: 'El arrecife', need: 4, from: 'fiordo', str: 2.1 },
    // V10: los seis últimos (15 en total)
    { id: 'delta', name: 'El delta', need: 4, from: 'arrecife', str: 1.85 },
    { id: 'jardin', name: 'El jardín japonés', need: 4, from: 'delta', str: 1.7 },
    { id: 'altamar', name: 'Mar abierto', need: 4, from: 'jardin', str: 1.75 },
    { id: 'volcan', name: 'El volcán', need: 4, from: 'altamar', str: 1.7 },
    { id: 'auroras', name: 'Las auroras', need: 4, from: 'volcan', str: 1.75 },
    { id: 'abisal', name: 'La fosa abisal', need: 4, from: 'auroras', str: 1.8 }];
  // cañas: más lejos, aguantan más tensión y peces más grandes
  const RODS = [
    { id: 'bambu', name: 'Bambú', dist: 1, tens: 1, kg: 12, c: '#C9A35E', c2: '#8E6A34', need: 0 },
    { id: 'carbono', name: 'Carbono', dist: 1.2, tens: .8, kg: 40, c: '#3A4452', c2: '#1C222B', need: 15 },
    { id: 'maestra', name: 'Maestra', dist: 1.4, tens: .64, kg: 150, c: '#2F6AA6', c2: '#163A62', need: 30 },
    { id: 'titanio', name: 'Titanio', dist: 1.52, tens: .54, kg: 320, c: '#AEB8C4', c2: '#5E6A78', need: 47 }, // V10: al llegar al delta
    { id: 'leyenda', name: 'Leyenda', dist: 1.65, tens: .46, kg: 700, c: '#F2C53D', c2: '#A8741A', need: 60 }]; // V10: al llegar al volcán
  const DEMO = () => !root.TQ_APP; // en las demos TODO abierto (Jose, 19 oct)
  const FISH = [
    // —— El lago
    { id: 'trucha', p: 'lago', name: 'Trucha arcoíris', r: 'c', b: { lombriz: 5, maiz: 3, grillo: 3 }, kg: [.3, 2.5], st: 'dash', sh: 'fus', pat: 'band', c: ['#7F9C86', '#EEF1E6', '#F08AA0', '#8FA894'], t: 'any',
      cur: 'Su franja rosa brilla más cuando el agua está fría.' },
    { id: 'carpa', p: 'lago', name: 'Carpa', r: 'c', b: { lombriz: 3, maiz: 6 }, kg: [1, 12], st: 'dive', sh: 'deep', pat: 'scales', c: ['#A9803E', '#F1DFAE', '#C9984A', '#9A6F35'], t: 'any',
      cur: 'Puede vivir más de 40 años y reconoce a quien le da de comer.' },
    { id: 'perca', p: 'lago', name: 'Perca', r: 'c', b: { lombriz: 5, grillo: 3 }, kg: [.2, 1.5], st: 'zig', sh: 'fus', pat: 'vstripes', c: ['#7E9A4C', '#F2EBC8', '#3F5B2C', '#F0823C'], t: 'any',
      cur: 'Sus rayas verticales la esconden entre las cañas.' },
    { id: 'sol', p: 'lago', name: 'Pez sol', r: 'c', b: { lombriz: 4, grillo: 2 }, kg: [.05, .3], st: 'zig', sh: 'round', pat: 'sun', c: ['#4E9AA8', '#F4B24A', '#2F6E86', '#5AA3A0'], t: 'dia',
      cur: 'Cabe en la palma de la mano y tiene los colores de un atardecer.' },
    { id: 'tenca', p: 'lago', name: 'Tenca', r: 'u', b: { lombriz: 3, maiz: 2 }, kg: [.5, 3], st: 'calm', sh: 'deep', pat: 'none', c: ['#5D7442', '#C9C98C', '#E2493A', '#4C6235'], t: 'crep',
      cur: 'La llamaban «pez doctor»: se decía que curaba a los otros peces.' },
    { id: 'bass', p: 'lago', name: 'Black bass', r: 'u', b: { grillo: 5, cuchara: 4, lombriz: 1 }, kg: [.5, 4], st: 'jump', sh: 'fus', pat: 'blotch', c: ['#5F7A45', '#EAE7C7', '#33472A', '#6A824E'], t: 'any',
      cur: 'Le encanta saltar fuera del agua cuando lo pescan.' },
    { id: 'lucio', p: 'lago', name: 'Lucio', r: 'r', b: { grillo: 2, cuchara: 6, lombriz: .5 }, kg: [2, 15], st: 'dash', sh: 'long', pat: 'spots', c: ['#5E7B4E', '#E9E5C2', '#DCD48A', '#8E7A3F'], t: 'any',
      cur: 'Espera quieto como un tronco y ataca en una décima de segundo.' },
    { id: 'koi', p: 'lago', name: 'Carpa koi', r: 'r', b: { maiz: 3 }, kg: [2, 10], st: 'calm', sh: 'deep', pat: 'koi', c: ['#FBF6EE', '#FFFFFF', '#F06A3C', '#F7E9DA'], t: 'dia',
      cur: 'En Japón es el símbolo de la constancia: sube los ríos contra corriente.' },
    { id: 'esturion', p: 'lago', name: 'Esturión', r: 'l', b: { lombriz: .4, cuchara: .6 }, kg: [10, 60], st: 'dive', sh: 'long', pat: 'scutes', c: ['#6B7A86', '#D9DEE0', '#ECEFF0', '#5C6A75'], t: 'noche',
      cur: 'Ya nadaba en los ríos cuando vivían los dinosaurios.' },
    // —— El río
    { id: 'fario', p: 'rio', name: 'Trucha común', r: 'c', b: { lombriz: 4, grillo: 4 }, kg: [.2, 2], st: 'dash', sh: 'fus', pat: 'redspots', c: ['#8B7347', '#F2E3B6', '#D9452E', '#9A8051'], t: 'any',
      cur: 'Solo vive en aguas muy limpias: si la ves, el río está sano.' },
    { id: 'boga', p: 'rio', name: 'Boga', r: 'c', b: { maiz: 4, grillo: 2, lombriz: 2 }, kg: [.1, .6], st: 'calm', sh: 'fus', pat: 'none', c: ['#7F8F96', '#EEF2F2', '#B8C4C8', '#C9A37A'], t: 'any',
      cur: 'Nada en grupos que brillan bajo el agua como monedas.' },
    { id: 'barbo', p: 'rio', name: 'Barbo', r: 'c', b: { lombriz: 4, maiz: 4 }, kg: [.5, 5], st: 'dive', sh: 'barbel', pat: 'none', c: ['#9A8452', '#EDE1BE', '#B49A5E', '#C07A4B'], t: 'any',
      cur: 'Busca comida entre las piedras con sus cuatro bigotes.' },
    { id: 'gobio', p: 'rio', name: 'Gobio', r: 'c', b: { lombriz: 5 }, kg: [.02, .1], st: 'zig', sh: 'barbel', pat: 'dots', c: ['#8E8A6E', '#EFEBD7', '#5D5A45', '#A8A27E'], t: 'dia',
      cur: 'Es tan pequeño que cabe en una cucharilla de postre.' },
    { id: 'anguila', p: 'rio', name: 'Anguila', r: 'u', b: { lombriz: 3, gamba: 2 }, kg: [.3, 3], st: 'zig', sh: 'eel', pat: 'none', c: ['#5B5F3A', '#D8D2A2', '#6E7244', '#5B5F3A'], t: 'noche',
      cur: 'Nace en el mar de los Sargazos y cruza un océano entero para llegar aquí.' },
    { id: 'lucioperca', p: 'rio', name: 'Lucioperca', r: 'u', b: { grillo: 2, cuchara: 4, gamba: 1 }, kg: [1, 8], st: 'dash', sh: 'long', pat: 'vstripes', c: ['#7F8C78', '#EEEEDD', '#4D5A4A', '#8E9A84'], t: 'crep',
      cur: 'Ve muy bien con poca luz: por eso caza al atardecer.' },
    { id: 'salmon', p: 'rio', name: 'Salmón', r: 'r', b: { gamba: 3, cuchara: 4 }, kg: [3, 15], st: 'jump', sh: 'fus', pat: 'xdots', c: ['#7D93A6', '#F7E4DC', '#F2A08A', '#8496A4'], t: 'any',
      cur: 'Vuelve al mismo río en el que nació, aunque esté a miles de kilómetros.' },
    { id: 'siluro', p: 'rio', name: 'Siluro', r: 'l', b: { gamba: .8, cuchara: .3, lombriz: .25 }, kg: [20, 90], st: 'dive', sh: 'cat', pat: 'marble', c: ['#4E4B44', '#D6CDB5', '#6D695E', '#3E3B35'], t: 'noche',
      cur: 'Puede medir más que una persona y tiene más de cien mil dientes diminutos.' },
    // —— El muelle (mar)
    { id: 'sardina', p: 'mar', name: 'Sardina', r: 'c', b: { lombriz: 3, gamba: 3 }, kg: [.03, .12], st: 'zig', sh: 'fus', pat: 'shine', c: ['#4F7FA6', '#F2F6F8', '#9CC3DC', '#7FA4C0'], t: 'any',
      cur: 'Viaja en bancos de millones que se mueven como si fueran uno.' },
    { id: 'caballa', p: 'mar', name: 'Caballa', r: 'c', b: { gamba: 4, cuchara: 4, lombriz: 1 }, kg: [.2, 1], st: 'dash', sh: 'tuna', pat: 'waves', c: ['#2F8C88', '#F1F4F2', '#1C4E5C', '#5BA7A0'], t: 'any',
      cur: 'Nunca deja de nadar: necesita moverse para poder respirar.' },
    { id: 'dorada', p: 'mar', name: 'Dorada', r: 'u', b: { gamba: 5, lombriz: 2 }, kg: [.3, 3], st: 'calm', sh: 'deep', pat: 'brow', c: ['#8FA2AE', '#F2F4F4', '#E3B23C', '#8B9BA6'], t: 'any',
      cur: 'Lleva una ceja dorada entre los ojos; de ahí su nombre.' },
    { id: 'lubina', p: 'mar', name: 'Lubina', r: 'u', b: { gamba: 4, cuchara: 3, grillo: 1 }, kg: [.5, 6], st: 'dash', sh: 'fus', pat: 'shine', c: ['#6E8798', '#F1F4F6', '#B9C8D2', '#7D93A1'], t: 'crep',
      cur: 'Le encanta cazar justo donde rompen las olas.' },
    { id: 'globo', p: 'mar', name: 'Pez globo', r: 'r', b: { gamba: 2, lombriz: 1 }, kg: [.2, 1], st: 'calm', sh: 'puffer', pat: 'dots', c: ['#D7B46A', '#FBF3DE', '#7C5B2A', '#E0C27F'], t: 'dia',
      cur: 'Si se asusta, se hincha como un balón. ¡Y luego se le pasa!' },
    { id: 'rodaballo', p: 'mar', name: 'Rodaballo', r: 'r', b: { gamba: 2, lombriz: 1 }, kg: [1, 10], st: 'dive', sh: 'flat', pat: 'dots', c: ['#9C8A6A', '#E9DEC6', '#6E5E43', '#AD9C7C'], t: 'any',
      cur: 'Nace con un ojo a cada lado y luego uno se le muda al otro.' },
    { id: 'atun', p: 'mar', name: 'Atún rojo', r: 'l', b: { cuchara: 1, gamba: .3 }, kg: [30, 200], st: 'dash', sh: 'tuna', pat: 'finlets', c: ['#24456E', '#E9EEF2', '#F2C94C', '#3A5E86'], t: 'dia',
      cur: 'Puede nadar a 70 km/h, más rápido que un coche por la ciudad.' },
    { id: 'mola', fz: .84, p: 'mar', name: 'Pez luna', r: 'l', b: { gamba: .5 }, kg: [60, 300], st: 'calm', sh: 'mola', pat: 'none', c: ['#A9B5BD', '#E7ECEF', '#8E9AA3', '#9AA7B0'], t: 'any',
      cur: 'Es el pez con espinas más pesado del mundo y le encanta tomar el sol.' },
    // —— La laguna tropical
    { id: 'loro', p: 'tropical', name: 'Pez loro', r: 'c', b: { gamba: 4, maiz: 2, lombriz: 2 }, kg: [.5, 4], st: 'calm', sh: 'deep', pat: 'scales', c: ['#2FB7A0', '#BDF0E2', '#F27FB2', '#5FD0E8'], t: 'dia',
      cur: 'Muerde el coral y lo convierte en arena: muchas playas blancas son obra suya.' },
    { id: 'cirujano', p: 'tropical', name: 'Pez cirujano', r: 'u', b: { gamba: 3, maiz: 2 }, kg: [.3, 1.5], st: 'zig', sh: 'round', pat: 'none', c: ['#2F6FD0', '#7FB3F2', '#FFD23C', '#1F3F8A'], t: 'any',
      cur: 'Tiene una cuchilla en la cola, como un bisturí: de ahí su nombre.' },
    { id: 'barracuda', p: 'tropical', name: 'Barracuda', r: 'r', b: { cuchara: 5, gamba: 1 }, kg: [3, 25], st: 'dash', sh: 'long', pat: 'xdots', c: ['#7F96A6', '#EEF3F5', '#3E5566', '#9AB0BE'], t: 'any',
      cur: 'Le atraen las cosas que brillan: por eso la cucharilla le encanta.' },
    { id: 'vela', fz: .7, p: 'tropical', name: 'Pez vela', r: 'l', b: { cuchara: .8, gamba: .3 }, kg: [25, 90], st: 'jump', sh: 'tuna', pat: 'vstripes', c: ['#244E8F', '#E6EEF5', '#6FB3F0', '#2F65B0'], t: 'dia',
      cur: 'Es uno de los peces más rápidos del mar y cambia de color al cazar.' },
    // —— El lago helado
    { id: 'salvelino', p: 'helado', name: 'Salvelino', r: 'c', b: { lombriz: 4, grillo: 3, gamba: 2 }, kg: [.3, 4], st: 'dash', sh: 'fus', pat: 'redspots', c: ['#4F6E7A', '#F6B08A', '#F2E7C8', '#E8704A'], t: 'any',
      cur: 'Vive más al norte que ningún otro pez de agua dulce.' },
    { id: 'timalo', p: 'helado', name: 'Tímalo', r: 'u', b: { grillo: 4, lombriz: 2 }, kg: [.3, 2], st: 'zig', sh: 'fus', pat: 'dots', c: ['#7D8C9C', '#E9ECEF', '#3E4B58', '#9C6FB0'], t: 'dia',
      cur: 'Recién pescado huele a tomillo; su nombre en latín lo recuerda.' },
    { id: 'lota', p: 'helado', name: 'Lota', r: 'r', b: { lombriz: 3, gamba: 3 }, kg: [1, 8], st: 'dive', sh: 'cat', pat: 'marble', c: ['#6E6A4E', '#E3DDBC', '#8A855E', '#5C5940'], t: 'noche',
      cur: 'Es el único bacalao de agua dulce y prefiere el agua helada.' },
    { id: 'taimen', p: 'helado', name: 'Taimen', r: 'l', b: { cuchara: .8, gamba: .4 }, kg: [20, 70], st: 'dash', sh: 'long', pat: 'xdots', c: ['#5E6B5A', '#EAD9C6', '#3A4436', '#C9503A'], t: 'any',
      cur: 'Es el salmón más grande del mundo y puede vivir más de 50 años.' },
    // —— El pantano
    { id: 'gato', p: 'pantano', name: 'Pez gato', r: 'c', b: { lombriz: 4, maiz: 3, gamba: 2 }, kg: [.5, 6], st: 'calm', sh: 'cat', pat: 'none', c: ['#5A5A4E', '#D9D2B8', '#3E3E36', '#4A4A40'], t: 'any',
      cur: 'Tiene papilas del gusto por todo el cuerpo: saborea con la piel.' },
    { id: 'serpiente', p: 'pantano', name: 'Cabeza de serpiente', r: 'u', b: { grillo: 3, gamba: 2, cuchara: 2 }, kg: [1, 8], st: 'zig', sh: 'long', pat: 'blotch', c: ['#5F6A44', '#D8D3A8', '#2E3522', '#55603C'], t: 'crep',
      cur: 'Puede respirar aire y aguantar días fuera del agua si está húmedo.' },
    { id: 'pejelagarto', p: 'pantano', name: 'Pejelagarto', r: 'r', b: { cuchara: 3, gamba: 2 }, kg: [3, 40], st: 'dash', sh: 'long', pat: 'spots', c: ['#7A7A58', '#E8E1C2', '#3E3A2A', '#8A7A50'], t: 'any',
      cur: 'Su familia es tan antigua que ya existía con los dinosaurios.' },
    { id: 'arapaima', p: 'pantano', name: 'Arapaima', r: 'l', b: { gamba: .6, cuchara: .5, lombriz: .2 }, kg: [50, 200], st: 'dive', sh: 'long', pat: 'scales', c: ['#4E5C4E', '#E8C9A8', '#C9503A', '#B84A36'], t: 'noche',
      cur: 'Sube a respirar aire cada pocos minutos y puede pasar de los dos metros.' },
    // —— 9.0 · La cascada (cebo nuevo: mosca)
    { id: 'arroyo', p: 'cascada', name: 'Trucha de arroyo', r: 'c', b: { lombriz: 4, grillo: 4, mosca: 6 }, kg: [.2, 2.5], st: 'dash', sh: 'fus', pat: 'redspots', c: ['#5E6E4A', '#F2C08A', '#E8E2C2', '#D2553A'], t: 'crep',
      cur: 'En realidad es un salvelino: un pariente de la trucha que necesita agua muy fría y limpia.' },
    { id: 'degollada', p: 'cascada', name: 'Trucha degollada', r: 'u', b: { grillo: 3, mosca: 5, cuchara: 2 }, kg: [.5, 4], st: 'zig', sh: 'fus', pat: 'dots', c: ['#7A8A5E', '#F1E3C2', '#3E4A2E', '#E04A3A'], t: 'dia',
      cur: 'Debe su nombre a la raya roja que tiene bajo la mandíbula.' },
    { id: 'huchen', p: 'cascada', name: 'Salmón del Danubio', r: 'r', b: { cuchara: 4, mosca: 2, gamba: 1 }, kg: [3, 30], st: 'dive', sh: 'long', pat: 'xdots', c: ['#7B6A5C', '#EADBC8', '#4A3E36', '#C46A4A'], t: 'noche',
      cur: 'Solo vive en ríos de montaña de Europa central y puede pasar de metro y medio.' },
    { id: 'steelhead', p: 'cascada', name: 'Trucha steelhead', r: 'l', b: { mosca: .8, cuchara: .6 }, kg: [4, 20], st: 'jump', sh: 'fus', pat: 'band', c: ['#7FA0AE', '#EEF2F0', '#F08AA0', '#8FAAB8'], t: 'crep',
      cur: 'Es una trucha arcoíris que baja al mar y vuelve a su río para poner los huevos.' },
    // —— 9.0 · El fiordo
    { id: 'bacalao', p: 'fiordo', name: 'Bacalao', r: 'c', b: { gamba: 5, lombriz: 2, cuchara: 2 }, kg: [1, 15], st: 'dive', sh: 'barbel', pat: 'marble', c: ['#8C7E5A', '#EFE6CC', '#5E553C', '#A89A70'], t: 'any',
      cur: 'Tiene un bigote en la barbilla que le sirve para buscar comida en el fondo.' },
    { id: 'carbonero', p: 'fiordo', name: 'Carbonero', r: 'u', b: { cuchara: 4, gamba: 3 }, kg: [1, 12], st: 'dash', sh: 'fus', pat: 'none', c: ['#3E4E5A', '#DDE3E6', '#22303A', '#6A7A86'], t: 'dia',
      cur: 'Va en bancos enormes que persiguen a los pececillos por la costa de Noruega.' },
    { id: 'rape', p: 'fiordo', name: 'Rape', r: 'r', b: { gamba: 4, lombriz: 1 }, kg: [2, 30], st: 'calm', sh: 'angler', pat: 'blotch', c: ['#6A5A46', '#D8C8A8', '#3E3428', '#8A7860'], t: 'noche',
      cur: 'Lleva una «caña de pescar» en la cabeza con la que atrae a sus presas.' },
    { id: 'fletan', p: 'fiordo', name: 'Fletán', r: 'l', b: { gamba: .7, cuchara: .4 }, kg: [20, 140], st: 'dive', sh: 'flat', pat: 'marble', c: ['#5E5646', '#F2EEE2', '#3A3428', '#7A705C'], t: 'any',
      cur: 'Es el pez plano más grande del mundo y tiene los dos ojos en el mismo lado.' },
    // —— 9.0 · El arrecife (agua cristalina: se ven los peces de colores)
    { id: 'ballesta', p: 'arrecife', name: 'Pez ballesta', r: 'c', b: { gamba: 5, lombriz: 2 }, kg: [.3, 3], st: 'zig', sh: 'round', pat: 'dots', c: ['#2F6FB0', '#F2D24A', '#1E3E6E', '#E8823A'], t: 'dia',
      cur: 'Puede bloquear la espina de su lomo para quedarse encajado en una grieta.' },
    { id: 'pargo', p: 'arrecife', name: 'Pargo rojo', r: 'u', b: { gamba: 4, cuchara: 2 }, kg: [1, 12], st: 'dash', sh: 'deep', pat: 'scales', c: ['#D9504A', '#F6D2C2', '#A8322E', '#E8786A'], t: 'crep',
      cur: 'Puede vivir más de 50 años entre arrecifes y fondos de roca.' },
    { id: 'peto', p: 'arrecife', name: 'Peto', r: 'r', b: { cuchara: 5 }, kg: [5, 40], st: 'dash', sh: 'long', pat: 'vstripes', c: ['#2E5E8E', '#E6EEF4', '#18385A', '#6FA6D6'], t: 'dia',
      cur: 'Es uno de los peces más rápidos del mar: puede pasar de 70 km/h.' },
    { id: 'jurel', p: 'arrecife', name: 'Jurel gigante', r: 'l', b: { cuchara: .8, gamba: .4 }, kg: [10, 70], st: 'dash', sh: 'deep', pat: 'none', c: ['#5E6E7A', '#E2E8EC', '#2E3A44', '#8A9AA6'], t: 'any',
      cur: 'Caza en grupo y es tan fuerte que es de los peces más buscados por los pescadores.' },
    // —— V10 · El delta de manglares
    { id: 'gris', p: 'delta', name: 'Pargo de manglar', r: 'c', b: { gamba: 5, lombriz: 2 }, kg: [.3, 5], st: 'zig', sh: 'deep', pat: 'scales', c: ['#7A6A5E', '#F0D6C2', '#4A3A32', '#B0604A'], t: 'any',
      cur: 'De joven vive escondido entre las raíces de los manglares.' },
    { id: 'robalo', p: 'delta', name: 'Róbalo', r: 'c', b: { gamba: 4, cuchara: 3 }, kg: [.8, 14], st: 'dash', sh: 'fus', pat: 'none', c: ['#8E8A5A', '#F2F0E0', '#26261E', '#E8C84A'], t: 'crep',
      cur: 'Una línea negra le recorre todo el costado, de la cabeza a la cola.' },
    { id: 'macabi', p: 'delta', name: 'Macabí', r: 'u', b: { gamba: 4, mosca: 4 }, kg: [.5, 6], st: 'dash', sh: 'fus', pat: 'none', c: ['#9FB0A8', '#FAFCFA', '#5E7068', '#B9C8C2'], t: 'dia',
      cur: 'Lo llaman «fantasma»: brilla como un espejo y casi no se ve sobre la arena.' },
    { id: 'palometa', p: 'delta', name: 'Palometa', r: 'r', b: { gamba: 3, mosca: 2, calamar: 2 }, kg: [2, 25], st: 'calm', sh: 'deep', pat: 'none', c: ['#6E8494', '#F4F6F4', '#3A4A56', '#E8B45A'], t: 'dia',
      cur: 'Con su boca dura aplasta cangrejos y almejas enteros.' },
    { id: 'sabalo', p: 'delta', name: 'Sábalo', r: 'l', b: { gamba: .5, cuchara: .5, calamar: .7 }, kg: [25, 130], st: 'jump', sh: 'fus', pat: 'scales', c: ['#4E6E7E', '#F0F4F4', '#2E4450', '#7E98A4'], t: 'crep',
      cur: 'Sube a tragar aire a la superficie y da unos saltos enormes cuando pica.' },
    // —— V10 · El jardín japonés (una carpa koi de cada variedad)
    { id: 'kohaku', p: 'jardin', name: 'Koi kohaku', r: 'c', b: { maiz: 5, lombriz: 3 }, kg: [1, 9], st: 'calm', sh: 'barbel', pat: 'kohaku', c: ['#FDF6EE', '#FFFFFF', '#E2492F', '#F6E9E0'], t: 'any',
      cur: 'Blanca con manchas rojas: es la variedad de koi más famosa.' },
    { id: 'ogon', p: 'jardin', name: 'Koi ogon', r: 'c', b: { maiz: 4, grillo: 2 }, kg: [1, 10], st: 'calm', sh: 'barbel', pat: 'ogon', c: ['#E9AE2E', '#FFE9A0', '#B57A14', '#F7D26A'], t: 'dia',
      cur: 'Es de un solo color y brilla como si fuera de metal.' },
    { id: 'asagi', p: 'jardin', name: 'Koi asagi', r: 'u', b: { maiz: 3, lombriz: 3 }, kg: [1, 9], st: 'zig', sh: 'barbel', pat: 'asagi', c: ['#7F9CC0', '#F6E6DA', '#E0603A', '#E9825A'], t: 'crep',
      cur: 'Su lomo azul parece una red: es una de las variedades más antiguas.' },
    { id: 'sanke', p: 'jardin', name: 'Koi sanke', r: 'r', b: { maiz: 3, mosca: 1, grillo: 1 }, kg: [2, 11], st: 'dive', sh: 'barbel', pat: 'sanke', c: ['#FBF4EC', '#FFFFFF', '#DE4028', '#EFE6E0'], t: 'any',
      cur: 'Tres colores: blanco, rojo y pinceladas negras, como hechas con tinta.' },
    { id: 'tancho', p: 'jardin', name: 'Koi tancho', r: 'l', b: { maiz: .8, lombriz: .3 }, kg: [3, 14], st: 'dive', sh: 'barbel', pat: 'tancho', c: ['#FDFBF8', '#FFFFFF', '#E0321E', '#F2EDEA'], t: 'crep',
      cur: 'Su único círculo rojo, en la cabeza, recuerda a la grulla japonesa.' },
    // —— V10 · Mar abierto (desde el barco; cebo nuevo: calamar)
    { id: 'volador', p: 'altamar', name: 'Pez volador', r: 'c', b: { gamba: 5, mosca: 2, calamar: 1 }, kg: [.2, 1], st: 'jump', sh: 'fus', pat: 'none', c: ['#3E6EA8', '#EEF4F8', '#1E3E6E', '#A9CBE8'], t: 'any',
      cur: 'Salta del agua y planea con sus aletas durante decenas de metros.' },
    { id: 'bonito', p: 'altamar', name: 'Bonito', r: 'c', b: { cuchara: 4, calamar: 4 }, kg: [1, 7], st: 'dash', sh: 'tuna', pat: 'slant', c: ['#2F5E8A', '#EDF2F5', '#142E4A', '#5E86A8'], t: 'dia',
      cur: 'Tiene rayas oscuras e inclinadas en el lomo y nada siempre en grupo.' },
    { id: 'dorado', p: 'altamar', name: 'Dorado', r: 'u', b: { calamar: 4, cuchara: 3 }, kg: [2, 25], st: 'jump', sh: 'long', pat: 'mahi', c: ['#2FA07A', '#FFE36A', '#2E6EC8', '#3E8EE0'], t: 'dia',
      cur: 'Cambia de color en segundos y crece muy deprisa: vive solo unos cinco años.' },
    { id: 'opah', p: 'altamar', name: 'Pez real', r: 'r', b: { calamar: 4 }, kg: [15, 90], st: 'dive', sh: 'round', pat: 'opah', c: ['#5E6EA8', '#F2A08A', '#FFFFFF', '#E23E2E'], t: 'noche',
      cur: 'Es el único pez conocido que mantiene caliente todo su cuerpo.' },
    { id: 'espada', p: 'altamar', name: 'Pez espada', r: 'l', b: { calamar: .9 }, kg: [60, 450], st: 'jump', sh: 'tuna', pat: 'none', c: ['#3A4A66', '#D6DDE4', '#1E2A40', '#2E3C56'], t: 'noche',
      cur: 'De mayor no tiene dientes: se defiende y caza con su larga espada.' },
    // —— V10 · El volcán (aguas templadas)
    { id: 'cachorrito', p: 'volcan', name: 'Cachorrito', r: 'c', b: { lombriz: 5, maiz: 2 }, kg: [.01, .06], st: 'zig', sh: 'round', pat: 'vstripes', c: ['#4F8EC0', '#E9E2C0', '#2A4E7A', '#F2C24A'], t: 'any',
      cur: 'Es diminuto y aguanta aguas termales de más de 40 grados.' },
    { id: 'natron', p: 'volcan', name: 'Tilapia del natrón', r: 'c', b: { maiz: 4, lombriz: 3 }, kg: [.02, .12], st: 'zig', sh: 'deep', pat: 'none', c: ['#8E9A7A', '#F6DFA0', '#5E6A4A', '#F2A23E'], t: 'dia',
      cur: 'Vive junto a un volcán de Tanzania, en un agua caliente y muy salada donde casi ningún pez aguanta.' },
    { id: 'midas', p: 'volcan', name: 'Cíclido Midas', r: 'u', b: { lombriz: 3, grillo: 3, gamba: 2 }, kg: [.3, 1.6], st: 'calm', sh: 'round', pat: 'none', c: ['#F08A2E', '#FFD79A', '#D95E1A', '#F6A24E'], t: 'dia',
      cur: 'Vive en lagos dentro de volcanes de Nicaragua y tiene un gran chichón en la frente.' },
    { id: 'jaguar', p: 'volcan', name: 'Guapote jaguar', r: 'r', b: { gamba: 3, cuchara: 3, calamar: 1 }, kg: [.5, 4], st: 'dash', sh: 'deep', pat: 'jaguar', c: ['#B9AE7A', '#F2EACB', '#26221A', '#8A7E52'], t: 'crep',
      cur: 'Su piel tiene manchas como las de un jaguar y no hay dos iguales.' },
    { id: 'sarda', p: 'volcan', name: 'Tiburón sarda', r: 'l', b: { calamar: .8, gamba: .4 }, kg: [60, 220], st: 'dive', sh: 'fus', pat: 'none', c: ['#7E8A94', '#F0F2F2', '#4A545E', '#6E7A84'], t: 'noche',
      cur: 'Es un tiburón que puede vivir en agua dulce: sube por los ríos hasta los lagos.' },
    // —— V10 · Las auroras (lago del norte)
    { id: 'eperlano', p: 'auroras', name: 'Eperlano', r: 'c', b: { lombriz: 5, gamba: 3 }, kg: [.03, .2], st: 'zig', sh: 'fus', pat: 'shine', c: ['#8FA89A', '#F6FAF8', '#E2F0EA', '#C2D2CA'], t: 'any',
      cur: 'Recién pescado huele a pepino.' },
    { id: 'coregono', p: 'auroras', name: 'Corégono', r: 'c', b: { lombriz: 4, mosca: 4 }, kg: [.5, 5], st: 'calm', sh: 'fus', pat: 'none', c: ['#7E8E86', '#F4F6F2', '#4E5E58', '#9FB0A8'], t: 'dia',
      cur: 'Es pariente del salmón, con la boca pequeña y las escamas plateadas.' },
    { id: 'namaycush', p: 'auroras', name: 'Trucha de lago', r: 'u', b: { cuchara: 4, calamar: 2 }, kg: [1, 20], st: 'dive', sh: 'fus', pat: 'palespots', c: ['#4E5E52', '#EFE8D2', '#E9E6CE', '#D98A5A'], t: 'crep',
      cur: 'Crece muy despacio en el agua helada y puede vivir más de 40 años.' },
    { id: 'nelma', p: 'auroras', name: 'Nelma', r: 'r', b: { cuchara: 4 }, kg: [3, 25], st: 'dash', sh: 'long', pat: 'none', c: ['#8EA0B0', '#FAFCFC', '#5A6C7C', '#7E90A0'], t: 'noche',
      cur: 'Vive en los grandes ríos del Ártico y recorre cientos de kilómetros para poner sus huevos.' },
    { id: 'rojo', p: 'auroras', name: 'Salmón rojo', r: 'l', b: { mosca: .8, cuchara: .6 }, kg: [2, 7], st: 'jump', sh: 'deep', pat: 'none', c: ['#D23A2A', '#F0705A', '#4F7A4A', '#C2402E'], t: 'noche',
      cur: 'Es plateado en el mar y se vuelve rojo, con la cabeza verde, al volver a su río.' },
    // —— V10 · La fosa abisal (cebo nuevo: luminoso)
    { id: 'linterna', p: 'abisal', name: 'Pez linterna', r: 'c', b: { gamba: 4, calamar: 4, luminoso: 5 }, kg: [.01, .05], st: 'zig', sh: 'fus', pat: 'lights', c: ['#2E3A5E', '#8FA8D0', '#7FE8FF', '#5A6E9E'], t: 'any',
      cur: 'Lleva sus propias luces y sube a la superficie cada noche.' },
    { id: 'hacha', p: 'abisal', name: 'Pez hacha', r: 'c', b: { gamba: 3, luminoso: 5 }, kg: [.01, .04], st: 'calm', sh: 'deep', pat: 'belly', c: ['#4A5670', '#E3ECF6', '#8FF0FF', '#A9B8D0'], t: 'dia',
      cur: 'Enciende la barriga para que, desde abajo, no se vea su sombra.' },
    { id: 'granadero', p: 'abisal', name: 'Granadero', r: 'u', b: { calamar: 4, luminoso: 3 }, kg: [.5, 5], st: 'dive', sh: 'long', pat: 'none', c: ['#6A6470', '#C9C2C8', '#3A3640', '#8A828E'], t: 'any',
      cur: 'Su cola acaba en punta como la de un ratón y vive a miles de metros.' },
    { id: 'vibora', p: 'abisal', name: 'Pez víbora', r: 'r', b: { luminoso: 4, calamar: 1 }, kg: [.02, .1], st: 'dash', sh: 'long', pat: 'lights', c: ['#1E2A44', '#4A5E8A', '#7FF0D8', '#3A4E7A'], t: 'noche',
      cur: 'Sus colmillos son tan largos que no le caben dentro de la boca.' },
    { id: 'regaleco', p: 'abisal', name: 'Regaleco', r: 'l', b: { luminoso: .8, calamar: .3 }, kg: [40, 270], st: 'calm', sh: 'eel', pat: 'silver', c: ['#B9C8D6', '#F4F8FA', '#5E7086', '#E8402E'], t: 'noche',
      cur: 'Es el pez óseo más largo del mundo: puede llegar a los ocho metros.' },
    { id: 'celacanto', p: 'abisal', name: 'Celacanto', r: 'l', b: { luminoso: .6 }, kg: [25, 95], st: 'dive', sh: 'deep', pat: 'coela', c: ['#3E5580', '#8AA0C4', '#E6ECF4', '#334870'], t: 'any',
      cur: 'Se creía extinguido desde los dinosaurios hasta que apareció uno vivo en 1938.' }];
  const FBY = {}; FISH.forEach((f) => { FBY[f.id] = f; });
  const TAIL = { rape: 'round', fletan: 'trunc', gato: 'round', arapaima: 'round', lota: 'round', serpiente: 'round', cirujano: 'fork', tenca: 'round', gobio: 'round', siluro: 'round', rodaballo: 'round', globo: 'round', mola: 'trunc', anguila: 'none', esturion: 'shark', atun: 'lunate', caballa: 'lunate', lucio: 'round', bass: 'round', sol: 'round',
    kohaku: 'fork', cachorrito: 'round', natron: 'round', midas: 'round', jaguar: 'round', sarda: 'shark', granadero: 'none', celacanto: 'three', regaleco: 'none', bonito: 'lunate', espada: 'lunate', palometa: 'lunate', opah: 'lunate' };
  const STYLE = { calm: { str: .6, burst: .2 }, dash: { str: .75, burst: .6 }, zig: { str: .65, burst: .4 }, dive: { str: 1, burst: .3 }, jump: { str: .75, burst: .4, jump: 1 } };
  const TIMEN = { dia: 'Pica de día', noche: 'Pica de noche', crep: 'Pica al amanecer y al atardecer', any: 'Pica a cualquier hora' };
  const HH = { angler: .3, fus: .27, deep: .44, long: .16, eel: .11, round: .52, barbel: .27, cat: .24, tuna: .3, puffer: .62, flat: .5, mola: .55 };
  const lenM = (f, kg) => .42 * Math.cbrt(kg) * (f.sh === 'eel' ? 1.8 : f.sh === 'long' ? 1.3 : f.sh === 'mola' || f.sh === 'round' || f.sh === 'puffer' ? .75 : 1);

  // ------------------------------------------------------------------ guardado
  function load() { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(s) { try { root.localStorage.setItem(KEY, JSON.stringify({ n: s.n, best: s.best, bait: s.bait, place: s.place, tod: s.tod, perf: s.perf, rod: s.rodId, mus: s.mus, tut: s.tut })); } catch (e) { /* nada */ } }
  const species = (s, p) => Object.keys(s.n).filter((k) => s.n[k] > 0 && (!p || FBY[k].p === p)).length;
  const baitOpen = (s, b) => DEMO() || !b.need || (s.n[b.need[0]] || 0) >= b.need[1];
  const placeOpen = (s, p) => DEMO() || !p.need || species(s, p.from) >= p.need;
  const rodOpen = (s, r) => DEMO() || species(s) >= r.need;
  // 7.3: cómo se desbloquea cada cosa (se enseña siempre junto al candado)
  const delEs = (t) => t.replace(/ de el /g, ' del ');
  const placeNeedS = (p) => { const pf = PLACES.find((q) => q.id === p.from); return delEs(`${p.need} ${TQT('especies de')} ${TQT(pf ? pf.name : '').toLowerCase()}`); };
  const placeNeed = (p) => delEs(tf('Se abre con {a}', placeNeedS(p)));
  const rodNeed = (r) => tf('Se abre con {a}', `${r.need} ${TQT('especies')}`);
  const baitNeed = (s, b) => tf('Pesca {a} para conseguirlo', `${b.need[1]} × ${TQT(FBY[b.need[0]].name)}`) + ` (${s.n[b.need[0]] || 0}/${b.need[1]})`;
  const ROD = (s) => RODS.find((r) => r.id === s.rodId) || RODS[0];
  const PL = (s) => PLACES.find((p) => p.id === s.place) || PLACES[0];
  function createState() {
    const d = load();
    const s = { n: d.n || {}, best: d.best || {}, perf: d.perf || 0, rodId: d.rod || 'bambu', mus: root.TQ_MUS !== undefined ? root.TQ_MUS : d.mus !== false, menu: true, drag: 0, reelSpin: 0, tut: d.tut || 0, spots: [], px: 0, py: 0, baitSwing: 0, bait: d.bait || 'lombriz', place: d.place || 'lago', tod: typeof d.tod === 'number' ? d.tod : .16,
      phase: 'idle', t: 0, pw: 0, holding: false, toasts: [], parts: [], rings: [], book: null, card: null, pops: [],
      rod: { e: .42, ev: 0, yaw: -.04, bend: 0, bx: 0 }, cam: { z: 1, tz: 1, fx: CX, fy: 330 }, shake: 0,
      face: 'calm', faceT: 0, msg: '', msgT: 0, saveT: 0, jumpers: [], shadows: [], birds: [], flies: [], idleT: 0 };
    if (!placeOpen(s, PL(s))) s.place = 'lago';
    if (!baitOpen(s, BAITS.find((b) => b.id === s.bait) || BAITS[0])) s.bait = 'lombriz';
    initPlace(s); return s;
  }
  function initPlace(s) {
    if (!baitsAt(s.place).some((b) => b.id === s.bait)) { const ok = baitsAt(s.place).find((b) => baitOpen(s, b)); if (ok) s.bait = ok.id; } // V10: el cebo tiene que servir en este lugar
    s.shadows = []; s.spots = []; for (let i = 0; i < 3; i++) spawnSpot(s, true);
    s.flies = []; for (let i = 0; i < 18; i++) s.flies.push({ x: rnd(0, 360), y: rnd(200, 520), ph: rnd(0, 6), sp: rnd(.4, 1) });
    s.birds = []; s.jumpers = [];
  }

  // ------------------------------------------------------------------ hora del día (degradados cozy: cielo de 3 tonos, agua de 3 tonos)
  // [fase, cielo arriba, cielo medio, horizonte, agua lejos, agua cerca, luz, bruma]
  const SKY = [
    [0, '#6A7FB8', '#E7B4B8', '#FFD2A1', '#E9C3B4', '#3E5E86', .62, '#FFE2C8'],
    [.08, '#77B5E8', '#BFE0F5', '#FFF0D6', '#BFDCEB', '#2F6E92', .9, '#FFF3E2'],
    [.2, '#5FAEEA', '#A9D8F6', '#E8F6FF', '#A9D9EC', '#23688F', 1, '#EEF8FF'],
    [.5, '#5AA9E8', '#A4D4F5', '#E3F4FF', '#A3D5EA', '#21648B', 1, '#EAF6FF'],
    [.63, '#6BA2DC', '#C9DDEF', '#FFE6BF', '#D9D6C6', '#2B5F84', .92, '#FFEBD0'],
    [.72, '#3F659F', '#E59A8A', '#FFC07A', '#F0B28A', '#2E4B70', .72, '#FFD2A6'],
    [.79, '#25395F', '#7E6A8C', '#E79A7A', '#9A7E86', '#1E3456', .46, '#D99A86'],
    [.86, '#0D1738', '#1C2C55', '#33497A', '#293F68', '#0B1832', .26, '#2C4270'],
    [.96, '#0F1A3E', '#22355F', '#3E5584', '#2E4670', '#0C1A36', .3, '#3A5080'],
    [1, '#6A7FB8', '#E7B4B8', '#FFD2A1', '#E9C3B4', '#3E5E86', .62, '#FFE2C8']];
  function hx(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mixc(a, b, t) { const A = hx(a), B = hx(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); }
  function rgba(c, a) { const A = hx(c); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; }
  function sky(tod) {
    let i = 0; while (i < SKY.length - 2 && tod >= SKY[i + 1][0]) i++;
    const a = SKY[i], b = SKY[i + 1], t = ease(clamp((tod - a[0]) / (b[0] - a[0]), 0, 1));
    return { top: mixc(a[1], b[1], t), mid: mixc(a[2], b[2], t), hor: mixc(a[3], b[3], t), wf: mixc(a[4], b[4], t), wn: mixc(a[5], b[5], t), L: lerp(a[6], b[6], t), haze: mixc(a[7], b[7], t) };
  }
  const todKind = (t) => (t >= .08 && t < .66) ? 'dia' : (t >= .8 && t < .97) ? 'noche' : 'crep';
  function todName(t) { if (t >= .97 || t < .08) return 'Amanecer'; if (t < .3) return 'Mañana'; if (t < .5) return 'Mediodía'; if (t < .66) return 'Tarde'; if (t < .8) return 'Atardecer'; return 'Noche'; }
  const shade = (c, C, k) => mixc(c, '#0B1430', (1 - C.L) * (k == null ? .72 : k)); // oscurece con la noche

  // ------------------------------------------------------------------ sonido (WebAudio, muy suave)
  let AC = null;
  function ac() { if (root.TQ_NOSFX) return null; try { if (!AC) AC = new (root.AudioContext || root.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; }
  function tone(f0, f1, dur, vol, type, delay) {
    const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (delay || 0);
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, fc, delay) {
    const a = ac(); if (!a) return; const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); src.buffer = buf; f.type = 'lowpass'; f.frequency.value = fc; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(a.currentTime + (delay || 0));
  }
  function vib(p) { try { if (root.TQBridge) tqSend({ ev: 'vib', p }); else if (root.navigator && root.navigator.vibrate) root.navigator.vibrate(p); } catch (e) { /* nada */ } }
  // técnica de cada pez: 'fondo' (quieto) o 'recogida' (pica mientras recoges: le atrae el movimiento)
  const RECOGIDA = { lucio: 1, bass: 1, lucioperca: 1, salmon: 1, caballa: 1, lubina: 1, atun: 1, barracuda: 1, vela: 1, taimen: 1, pejelagarto: 1, serpiente: 1, degollada: 1, huchen: 1, steelhead: 1, carbonero: 1, peto: 1, jurel: 1, robalo: 1, macabi: 1, sabalo: 1, volador: 1, bonito: 1, dorado: 1, espada: 1, jaguar: 1, nelma: 1, rojo: 1, namaycush: 1, vibora: 1 };
  const tec = (f) => RECOGIDA[f.id] ? 'recogida' : 'fondo';
  const SFX = {
    plop: (far) => { tone(520, 180, .16, .1 * (1 - far * .6)); noise(.18, .06 * (1 - far * .6), 1400); },
    nib: () => tone(700, 560, .06, .04),
    bite: () => { tone(880, 880, .12, .08, 'triangle'); tone(1175, 1175, .16, .07, 'triangle', .09); },
    tick: () => tone(2400, 1800, .02, .018, 'square'),
    splash: () => noise(.35, .1, 1800),
    perfect: () => [784, 1047, 1319].forEach((f, i) => tone(f, f, .25, .06, 'triangle', i * .06)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .35, .07, 'triangle', i * .085)),
    lose: () => { tone(440, 300, .25, .06, 'triangle'); tone(330, 220, .35, .05, 'triangle', .16); },
    whoosh: () => noise(.32, .07, 3000), zip: () => { for (let i = 0; i < 8; i++) tone(3000 - i * 120, 2600 - i * 120, .015, .012, 'square', i * .035); } };

  // ------------------------------------------------------------------ utilidades de dibujo
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function ell(ctx, x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
  function padlock(ctx, x, y, k, col) { // 7.3: candado dibujado (los emojis no salen igual en todos los móviles)
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); const c = col || '#8A93A6'; ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-4, -3.5); ctx.arc(0, -3.5, 4, Math.PI, 0); ctx.lineTo(4, 0); ctx.stroke();
    rr(ctx, -6.5, -1, 13, 10.5, 3); ctx.fillStyle = c; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(0, 3.6, 1.6, 0, 7); ctx.fill(); ctx.restore(); }
  function fillRR(ctx, x, y, w, h, r, c) { rr(ctx, x, y, w, h, r); ctx.fillStyle = c; ctx.fill(); }
  function vgrad(ctx, y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
  function txt(ctx, s, x, y, size, color, weight, align) { ctx.font = `${weight || 600} ${size}px ${FD}`; ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y); }
  function wrap(ctx, text, maxW) { const w = String(text).split(' '), l = []; let line = ''; for (const x of w) { const t = line ? line + ' ' + x : x; if (ctx.measureText(t).width > maxW && line) { l.push(line); line = x; } else line = t; } if (line) l.push(line); return l; }
  function para(ctx, s, x, y, maxW, size, color, weight, lh) { ctx.font = `${weight || 500} ${size}px ${FD}`; const L = wrap(ctx, s, maxW); L.forEach((ln, i) => txt(ctx, ln, x, y + i * size * (lh || 1.3), size, color, weight || 500)); return L.length * size * (lh || 1.3); }
  const fmtKg = (kg) => (kg < 1 ? Math.round(kg * 1000) + ' g' : (kg < 10 ? kg.toFixed(2) : kg.toFixed(1)).replace('.', root.TQ_DEC || ',') + ' kg');
  // botón con degradado y canto (como en los otros juegos)
  function gbutton(ctx, x, y, w, h, c1, c2, edge, label, size) { fillRR(ctx, x, y + 4, w, h, h / 2, edge); rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = vgrad(ctx, y, y + h, [[0, c1], [1, c2]]); ctx.fill(); fillRR(ctx, x + h * .3, y + 3, w - h * .6, h * .32, h * .16, 'rgba(255,255,255,.25)'); txt(ctx, label, x + w / 2, y + h / 2 + 1, size || 17, '#fff', 700); }
  // NUBE DEL CIELO: una sola silueta (nunca círculos sueltos) con degradado de luz arriba y sombra abajo
  function skyCloud(ctx, x, y, w, h, seed, top, bot, alpha) {
    let sd = seed * 9301 + 49297; const R = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
    const n = 4 + Math.floor(R() * 2), pts = []; for (let i = 0; i <= n; i++) pts.push([x + w * i / n, y - h * (.35 + .65 * Math.sin(Math.PI * i / n)) * (.75 + .5 * R())]);
    ctx.beginPath(); ctx.moveTo(x, y);
    for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], my = Math.min(y0, y1) - h * (.25 + .2 * R()); ctx.bezierCurveTo(x0, my, x1, my, x1, y1 + (i < n - 1 ? h * .12 : 0)); }
    ctx.quadraticCurveTo(x + w * .5, y + h * .14, x, y); ctx.closePath();
    ctx.globalAlpha = alpha; ctx.fillStyle = vgrad(ctx, y - h * 1.1, y + h * .1, [[0, top], [.65, top], [1, bot]]); ctx.fill(); ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------------ PECES (lo más importante: bien dibujados)
  // Pez de lado mirando a la derecha, centrado en (x,y), largo len (cuerpo + cola).

  // 9.0 (Jose 30 nov): ANATOMÍA DE CADA ESPECIE. Cada pez se dibuja con SU forma (no una plantilla con manchas):
  // hh alto del cuerpo (× largo) · blunt cabeza roma · hump frente/lomo alto · pk dónde es más alto · bot vientre · ped pedúnculo
  // beak pico (parte del largo) · jaw: duck | big | huge | under | bill | parrot | snout · ex/ey ojo (× largo / × alto)
  // d aletas dorsales [x delante, largo, alto, espinosa] · an anales [x, largo, alto] · adip adiposa · p2 segundo dibujo
  // f rasgos: chin (barbilla) · barb2 · barb4 · barblong · lure (señuelo del rape) · spine (pez ballesta) · sail (vela)
  //           scutes (escudos junto a la cola) · white (borde blanco en las aletas) · teeth · scalpel (cirujano)
  // REGLA para peces nuevos: mirar fotos del pez real y rellenar su anatomía aquí (silueta, aletas, boca, dibujo); nunca copiar otro.
  const ANA = {
    trucha: { hh: 0.14, d: [[.07, .16, .11]], adip: 1, an: [[-.12, .12, .08]] },
    carpa: { hh: 0.19, hump: .18, pk: .02, d: [[.12, .44, .08]], an: [[-.14, .1, .09]], f: ['barb2'], blunt: .3 },
    perca: { hh: 0.17, hump: .28, pk: .1, d: [[.18, .2, .14, 1], [-.04, .15, .1]], an: [[-.12, .1, .09]], jaw: 'big' },
    sol: { hh: 0.3, d: [[.14, .44, .1, 1]], an: [[-.04, .22, .1]], blunt: .45 },
    tenca: { hh: 0.17, blunt: .32, d: [[.04, .14, .11]], an: [[-.14, .1, .09]], f: ['barb2'], ped: .26 },
    bass: { hh: 0.16, d: [[.16, .17, .12, 1], [-.03, .15, .1]], an: [[-.12, .1, .09]], jaw: 'big', ex: .36 },
    lucio: { hh: 0.09, beak: .08, jaw: 'duck', d: [[-.12, .12, .1]], an: [[-.12, .11, .09]], ex: .3 },
    koi: { hh: 0.18, hump: .12, d: [[.12, .44, .08]], an: [[-.14, .1, .09]], f: ['barb2'], blunt: .32 },
    esturion: { hh: 0.08, beak: .07, jaw: 'snout', d: [[-.14, .08, .09]], an: [[-.14, .07, .07]], f: ['barb4'], ex: .3 },
    fario: { hh: 0.14, d: [[.07, .16, .11]], adip: 1, an: [[-.12, .12, .08]] },
    boga: { hh: 0.12, my: .2, d: [[.06, .12, .13]], an: [[-.12, .1, .08]] },
    barbo: { hh: 0.12, beak: .03, jaw: 'snout', d: [[.08, .1, .14]], an: [[-.12, .08, .1]], f: ['barb4'] },
    gobio: { hh: 0.11, d: [[.06, .1, .1]], an: [[-.1, .08, .07]], f: ['barb2'], p2: 'rowdots' },
    lucioperca: { hh: 0.11, d: [[.16, .2, .12, 1], [-.06, .18, .09]], an: [[-.12, .12, .08]], jaw: 'big', ex: .37 },
    salmon: { hh: 0.14, d: [[.06, .15, .11]], adip: 1, an: [[-.12, .12, .08]] },
    siluro: { hh: 0.1, blunt: .45, d: [[.2, .05, .06]], an: [[.06, .58, .07]], f: ['barblong'], jaw: 'big', ex: .41, ey: -.25 },
    sardina: { hh: 0.1, d: [[.05, .12, .09]], an: [[-.16, .08, .05]], p2: 'rowdots' },
    caballa: { hh: 0.11, d: [[.2, .13, .09, 1], [-.04, .08, .07]], an: [[-.05, .07, .06]] },
    dorada: { hh: 0.2, hump: .38, pk: .04, blunt: .32, d: [[.16, .48, .08, 1]], an: [[-.06, .2, .08]] },
    lubina: { hh: 0.14, d: [[.15, .16, .12, 1], [-.04, .16, .1]], an: [[-.12, .12, .08]], jaw: 'big' },
    rodaballo: { hh: 0.4, p2: 'warts' },
    atun: { hh: 0.16, d: [[.14, .14, .12, 1], [-.06, .09, .17]], an: [[-.07, .08, .15]] },
    loro: { hh: 0.2, blunt: .45, hump: .2, jaw: 'parrot', d: [[.2, .52, .07]], an: [[-.04, .24, .07]] },
    cirujano: { hh: 0.3, d: [[.22, .62, .07]], an: [[.04, .38, .07]], f: ['scalpel'], pat: 'tang', ex: .3, ey: -.3 },
    barracuda: { hh: 0.07, beak: .06, jaw: 'under', d: [[.05, .06, .09, 1], [-.16, .06, .07]], an: [[-.16, .06, .06]], f: ['teeth'], pat: 'tbars' },
    vela: { hh: 0.1, beak: .13, jaw: 'bill', d: [[.34, .56, .42]], an: [[-.08, .08, .08]], f: ['sail'], ex: .26 },
    salvelino: { hh: 0.14, d: [[.07, .16, .11]], adip: 1, an: [[-.12, .12, .08]], f: ['white'] },
    timalo: { hh: 0.12, d: [[.16, .36, .22]], adip: 1, an: [[-.12, .1, .08]], my: .18 },
    lota: { hh: 0.1, d: [[.12, .1, .06], [.0, .42, .06]], an: [[-.02, .4, .06]], f: ['chin'], blunt: .35 },
    taimen: { hh: 0.1, d: [[.0, .13, .09]], adip: 1, an: [[-.14, .1, .07]], jaw: 'big' },
    gato: { hh: 0.12, blunt: .4, d: [[.18, .08, .13, 1]], adip: 1, an: [[-.06, .2, .08]], ex: .4 },
    serpiente: { hh: 0.09, blunt: .25, d: [[.22, .62, .06]], an: [[.02, .42, .05]], jaw: 'big', pat: 'snake' },
    pejelagarto: { hh: 0.065, beak: .17, jaw: 'beak', d: [[-.17, .07, .07]], an: [[-.17, .07, .07]], f: ['teeth'], ex: .25 },
    arapaima: { hh: 0.1, blunt: .25, d: [[-.08, .18, .08]], an: [[-.08, .18, .08]], pat: 'redtail' },
    arroyo: { hh: 0.14, d: [[.07, .16, .11]], adip: 1, an: [[-.12, .12, .08]], f: ['white'], pat: 'vermic' },
    degollada: { hh: 0.13, d: [[.07, .16, .11]], adip: 1, an: [[-.12, .12, .08]], p2: 'throat', pat: 'reardots' },
    huchen: { hh: 0.1, d: [[.0, .13, .09]], adip: 1, an: [[-.14, .1, .07]], jaw: 'big', blunt: .1 },
    steelhead: { hh: 0.13, d: [[.07, .16, .11]], adip: 1, an: [[-.12, .12, .08]], p2: 'backdots' },
    bacalao: { hh: 0.15, bot: 1, blunt: .3, d: [[.2, .12, .09], [.04, .15, .09], [-.14, .12, .08]], an: [[.0, .15, .07], [-.15, .12, .06]], f: ['chin'], p2: 'lateral' },
    carbonero: { hh: 0.13, d: [[.2, .12, .09], [.04, .15, .09], [-.14, .12, .08]], an: [[.0, .15, .07], [-.15, .12, .06]], p2: 'lateralS', pat: 'none' },
    rape: { hh: 0.17, blunt: .6, pk: .2, ped: .12, d: [[.0, .1, .06], [-.12, .12, .08]], an: [[-.13, .1, .06]], jaw: 'huge', f: ['lure', 'teeth'], ex: .3, ey: -.62 },
    fletan: { hh: 0.2, p2: 'warts' },
    ballesta: { hh: 0.27, blunt: .05, hump: .35, pk: .14, ped: .16, d: [[-.01, .32, .13]], an: [[-.01, .32, .13]], f: ['spine'], ex: .19, ey: -.38, pat: 'ylines' },
    pargo: { hh: 0.2, hump: .32, pk: .06, blunt: .25, d: [[.16, .48, .09, 1]], an: [[-.08, .18, .09]], jaw: 'big' },
    peto: { hh: 0.065, beak: .05, jaw: 'snout', d: [[.2, .44, .06]], an: [[-.1, .12, .05]], pat: 'tbars' },
    jurel: { hh: 0.21, hump: .4, pk: .1, blunt: .38, ped: .1, d: [[.16, .08, .07, 1], [.0, .26, .13]], an: [[-.02, .22, .12]], f: ['scutes'] },
    // V10
    gris: { hh: .18, hump: .2, pk: .08, d: [[.17, .46, .09, 1]], an: [[-.08, .16, .08]], jaw: 'big', p2: 'eyebar' },
    robalo: { hh: .13, beak: .05, jaw: 'under', d: [[.12, .13, .12, 1], [-.06, .13, .09]], an: [[-.08, .1, .08]], pat: 'none', p2: 'blackline' },
    macabi: { hh: .115, d: [[.08, .15, .12]], an: [[-.17, .06, .05]], p2: 'silver' },
    palometa: { hh: .27, hump: .3, blunt: .5, pk: .1, ped: .1, d: [[.06, .3, .16]], an: [[.02, .26, .15]], p2: 'goldbelly' },
    sabalo: { hh: .15, jaw: 'big', d: [[.0, .1, .13]], an: [[-.09, .16, .09]], f: ['filament'], ex: .37 },
    kohaku: { hh: .16, blunt: .3, d: [[.13, .32, .1]], an: [[-.13, .08, .08]], f: ['barb2'] },
    ogon: { hh: .17, blunt: .3, d: [[.13, .32, .1]], an: [[-.13, .08, .08]], f: ['barb2'] },
    asagi: { hh: .16, blunt: .28, d: [[.13, .32, .1]], an: [[-.13, .08, .08]], f: ['barb2'] },
    sanke: { hh: .165, blunt: .32, d: [[.13, .32, .11]], an: [[-.13, .08, .08]], f: ['barb2'] },
    tancho: { hh: .17, blunt: .34, d: [[.13, .32, .12]], an: [[-.13, .08, .09]], f: ['barb2'] },
    volador: { hh: .09, d: [[-.12, .12, .08]], an: [[-.14, .1, .05]], f: ['wings'], ex: .38 },
    bonito: { hh: .135, pk: .08, ped: .07, d: [[.16, .22, .09, 1], [-.08, .08, .08]], an: [[-.1, .08, .07]], p2: 'finlets' },
    dorado: { hh: .14, blunt: .7, hump: .9, pk: .24, ped: .12, d: [[.32, .56, .1]], an: [[.02, .28, .05]], ex: .34, ey: .05 },
    opah: { hh: .33, blunt: .35, pk: .04, ped: .08, bot: 1, d: [[.14, .1, .2], [.02, .24, .05]], an: [[-.02, .22, .05]], ex: .34, ey: -.1 },
    espada: { hh: .1, beak: .24, jaw: 'bill', pk: .02, ped: .09, d: [[.12, .1, .19]], an: [[-.1, .08, .08]], ex: .22, ey: -.1 },
    cachorrito: { hh: .2, blunt: .4, pk: .08, ped: .3, d: [[-.02, .14, .12]], an: [[-.06, .13, .11]], ex: .36 },
    natron: { hh: .17, d: [[.14, .44, .09, 1]], an: [[-.08, .18, .08]] },
    midas: { hh: .24, blunt: .5, hump: 1.05, pk: .2, ped: .2, d: [[.14, .44, .12, 1]], an: [[-.06, .2, .12]], ex: .32, ey: -.05 },
    jaguar: { hh: .18, hump: .15, d: [[.16, .46, .1, 1]], an: [[-.06, .2, .1]], jaw: 'big' },
    sarda: { hh: .135, blunt: .45, pk: .1, ped: .1, d: [[.12, .16, .17], [-.2, .06, .05]], an: [[-.2, .06, .05]], f: ['gills', 'pecs'], jaw: 'sharkm', ex: .38, ey: -.12 },
    eperlano: { hh: .085, d: [[.02, .12, .09]], adip: 1, an: [[-.1, .14, .06]], jaw: 'big' },
    coregono: { hh: .13, hump: .15, d: [[.07, .14, .12]], adip: 1, an: [[-.12, .11, .08]] },
    namaycush: { hh: .135, d: [[.06, .15, .1]], adip: 1, an: [[-.12, .11, .08]], jaw: 'big', f: ['white'] },
    nelma: { hh: .1, beak: .03, jaw: 'under', d: [[.05, .12, .11]], adip: 1, an: [[-.12, .11, .07]] },
    rojo: { hh: .19, hump: .75, pk: .1, ped: .13, d: [[.02, .14, .1]], adip: 1, an: [[-.13, .12, .08]], jaw: 'kype', p2: 'greenhead' },
    linterna: { hh: .115, blunt: .5, d: [[.06, .15, .1]], adip: 1, an: [[-.06, .15, .07]], ex: .38 },
    hacha: { hh: .27, blunt: .4, pk: .2, ped: .1, bot: 1.15, d: [[.03, .12, .1]], an: [[-.13, .12, .04]], ex: .37, ey: -.42, f: ['bigeye'] },
    granadero: { hh: .13, blunt: .4, pk: .24, ped: .02, d: [[.2, .1, .13], [.06, .4, .03]], an: [[.06, .42, .05]], f: ['chin', 'bigeye', 'rat'], ex: .37 },
    vibora: { hh: .065, blunt: .3, pk: .2, d: [[.24, .05, .16], [-.2, .06, .05]], an: [[-.2, .07, .05]], f: ['fangs'], ex: .4 },
    regaleco: { hh: .055, f: ['crest'] },
    celacanto: { hh: .185, blunt: .3, ped: .45, d: [[.14, .12, .12, 1], [-.12, .07, .1]], an: [[-.14, .07, .1]], jaw: 'big', f: ['lobes'] },
  };
  const AN = (f) => ANA[f.id] || {};
  function bodyPath(ctx, f, L, wig) {
    const s = f.sh, A = AN(f), hh = (A.hh || HH[s]) * L, nose = L * (.5 - (A.beak || 0)), tb = -L * (s === 'eel' ? .5 : s === 'mola' ? .3 : .3);
    ctx.beginPath();
    if (s === 'eel') {
      const up = [], dn = []; for (let i = 0; i <= 16; i++) { const t = i / 16, x = lerp(nose, tb, t), w = hh * (t < .1 ? .7 + t * 3 : 1 - t * .8), y = Math.sin(t * 5 + wig * 3) * hh * .8 * t; up.push([x, y - w]); dn.push([x, y + w * .9]); }
      ctx.moveTo(nose + L * .02, 0); up.forEach(([x, y]) => ctx.lineTo(x, y)); dn.reverse().forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); return { hh, nose, tb };
    }
    const blunt = A.blunt != null ? A.blunt : s === 'round' || s === 'puffer' || s === 'mola' ? .55 : s === 'deep' ? .35 : s === 'cat' || s === 'angler' ? .3 : .15;
    const top = hh * (s === 'flat' ? 1 : 1.04), bot = hh * (A.bot || (s === 'flat' ? .96 : s === 'deep' ? .9 : .82)), my = A.my != null ? hh * A.my : s === 'long' || s === 'cat' ? hh * .12 : hh * .05;
    const pk = L * (A.pk != null ? A.pk : .06), hump = A.hump || 0, ped = hh * (A.ped || .18);
    ctx.moveTo(nose, my);
    ctx.bezierCurveTo(nose, my - top * (.35 + blunt), nose - L * (.12 + blunt * .1), -top * (1 + hump), pk, -top);
    ctx.bezierCurveTo(pk - L * .18, -top, tb * .7, -hh * .55, tb, -ped);
    ctx.lineTo(tb, ped);
    ctx.bezierCurveTo(tb * .7, bot * .55, pk - L * .18, bot, pk, bot);
    ctx.bezierCurveTo(nose - L * (.12 + blunt * .1), bot, nose, my + bot * (.3 + blunt * .5), nose, my);
    ctx.closePath(); return { hh, nose, tb, top, bot, pk, ped };
  }

  // 9.0: boca, pico y rasgos propios de cada especie (también en la sombra cuando cambian la silueta)
  function feats(ctx, f, A, L, hh, nb, full, lw, c0, c2, c3, SIL, wig) {
    const F = A.f || [], ink = 'rgba(20,24,36,.55)', body = full ? mixc(c0, '#0E1A2A', .1) : SIL, light = full ? f.c[1] : SIL;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const jaw = A.jaw;
    if (jaw === 'beak' || jaw === 'bill' || jaw === 'under' || jaw === 'snout' || jaw === 'duck') { // pico / hocico por delante del cuerpo
      const bl = L * .5 - nb, my = hh * (jaw === 'snout' ? .0 : .06), th = jaw === 'bill' ? hh * .1 : jaw === 'duck' ? hh * .3 : jaw === 'snout' ? hh * .32 : hh * .22;
      ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(nb - L * .02, my - th * 1.6); ctx.quadraticCurveTo(nb + bl * .5, my - th * (jaw === 'duck' ? 1.1 : .9), L * .5, my - (jaw === 'bill' ? 0 : th * .2)); ctx.lineTo(L * .5 - (jaw === 'under' ? bl * .2 : 0), my + th * .15);
      ctx.quadraticCurveTo(nb + bl * .5, my + th * (jaw === 'snout' ? .4 : .9), nb - L * .02, my + th * 1.5); ctx.closePath(); ctx.fill();
      if (jaw === 'under') { ctx.beginPath(); ctx.moveTo(nb, my + th * .3); ctx.lineTo(L * .5 + L * .015, my + th * .25); ctx.lineTo(nb, my + th * 1.3); ctx.closePath(); ctx.fill(); }
      if (full && jaw !== 'snout') { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(L * .5 - L * .01, my); ctx.lineTo(nb - L * .03, my + th * .1); ctx.stroke(); }
      if (full && F.includes('teeth')) { ctx.fillStyle = '#FFFFFF'; for (let i = 1; i < 7; i++) { const x = lerp(nb, L * .49, i / 7); ctx.beginPath(); ctx.moveTo(x, my - th * .05); ctx.lineTo(x + L * .006, my + th * .45); ctx.lineTo(x + L * .012, my - th * .05); ctx.fill(); } }
      if (jaw === 'snout' && full) { ctx.strokeStyle = ink; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(nb + bl * .1, my + th * .9); ctx.quadraticCurveTo(nb + bl * .25, my + th * 1.25, nb + bl * .45, my + th * .8); ctx.stroke(); } // boca por debajo
    }
    if (jaw === 'big' && full) { ctx.strokeStyle = ink; ctx.lineWidth = lw * 1.2; ctx.beginPath(); ctx.moveTo(nb, hh * .08); ctx.quadraticCurveTo(nb - L * .06, hh * .3, nb - L * .14, hh * .22); ctx.stroke(); }
    if (jaw === 'huge') { // rape: boca enorme hacia arriba con dientes
      ctx.fillStyle = full ? '#3A2A22' : SIL; ctx.beginPath(); ctx.moveTo(nb + L * .01, -hh * .35); ctx.quadraticCurveTo(nb - L * .14, -hh * .05, nb - L * .2, -hh * .1); ctx.quadraticCurveTo(nb - L * .1, hh * .45, nb + L * .02, hh * .2); ctx.closePath(); ctx.fill();
      if (full) { ctx.fillStyle = '#F4F0E6'; for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(nb, nb - L * .17, u), y = lerp(-hh * .32, -hh * .1, u); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - L * .008, y + hh * .14); ctx.lineTo(x - L * .016, y); ctx.fill(); const y2 = lerp(hh * .18, -hh * .02, u); ctx.beginPath(); ctx.moveTo(x, y2); ctx.lineTo(x - L * .008, y2 - hh * .12); ctx.lineTo(x - L * .016, y2); ctx.fill(); } }
    }
    if (jaw === 'parrot' && full) { ctx.fillStyle = '#F2F0E8'; ctx.beginPath(); ctx.moveTo(L * .5, -hh * .02); ctx.quadraticCurveTo(L * .47, -hh * .2, L * .43, -hh * .14); ctx.lineTo(L * .43, hh * .14); ctx.quadraticCurveTo(L * .47, hh * .2, L * .5, hh * .02); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(90,90,80,.6)'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(L * .5, 0); ctx.lineTo(L * .43, 0); ctx.stroke(); }
    const barb = (x0, y0, x1, y1, w) => { ctx.strokeStyle = full ? mixc(c2, '#000', .15) : SIL; ctx.lineWidth = Math.max(.7, L * w); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + L * .03, (y0 + y1) / 2, x1, y1 + Math.sin(wig) * L * .005); ctx.stroke(); };
    if (F.includes('chin')) barb(nb - L * .05, hh * .32, nb - L * .07, hh * .32 + L * .07, .008);
    if (F.includes('barb2')) barb(nb - L * .01, hh * .1, nb + L * .02, hh * .1 + L * .05, .007);
    if (F.includes('barb4')) { const bx = jaw === 'snout' ? L * .5 - (L * .5 - nb) * .55 : nb; for (const k of [0, 1]) barb(bx - k * L * .03, hh * (jaw === 'snout' ? .15 : .12), bx - k * L * .03 + L * .01, hh * .15 + L * .06, .007); }
    if (F.includes('barblong')) { barb(nb - L * .02, -hh * .05, nb + L * .1, hh * .9, .012); barb(nb - L * .02, -hh * .02, nb - L * .08, hh * 1.1, .011); barb(nb - L * .04, hh * .3, nb - L * .02, hh * .75, .007); }
    if (F.includes('lure')) { ctx.strokeStyle = full ? mixc(c0, '#000', .3) : SIL; ctx.lineWidth = Math.max(.8, L * .009); ctx.beginPath(); ctx.moveTo(nb - L * .08, -hh * .9); ctx.quadraticCurveTo(nb + L * .02, -hh * 1.9, nb + L * .1, -hh * 1.25); ctx.stroke(); ctx.fillStyle = full ? '#FFE9A8' : SIL; ctx.beginPath(); ctx.ellipse(nb + L * .1, -hh * 1.2, L * .022, L * .018, .4, 0, 7); ctx.fill(); }
    if (jaw === 'kype') { ctx.fillStyle = full ? mixc(c2, '#0E1A2A', .15) : SIL; ctx.beginPath(); ctx.moveTo(nb - L * .05, -hh * .18); ctx.quadraticCurveTo(nb + L * .04, -hh * .1, nb + L * .035, hh * .22); ctx.quadraticCurveTo(nb + L * .012, hh * .06, nb - L * .05, hh * .12); ctx.fill(); if (full) { ctx.strokeStyle = ink; ctx.lineWidth = lw * 1.2; ctx.beginPath(); ctx.moveTo(nb, hh * .12); ctx.quadraticCurveTo(nb - L * .05, hh * .26, nb - L * .12, hh * .2); ctx.stroke(); } }
    if (jaw === 'sharkm' && full) { ctx.strokeStyle = ink; ctx.lineWidth = lw * 1.3; ctx.beginPath(); ctx.moveTo(L * .46, hh * .34); ctx.quadraticCurveTo(L * .39, hh * .5, L * .33, hh * .4); ctx.stroke(); }
    if (F.includes('gills') && full) { ctx.strokeStyle = ink; ctx.lineWidth = lw * 1.2; for (let i = 0; i < 5; i++) { const x = L * (.24 - i * .018); ctx.beginPath(); ctx.moveTo(x, -hh * .25); ctx.quadraticCurveTo(x - L * .012, 0, x, hh * .3); ctx.stroke(); } }
    if (F.includes('pecs')) { ctx.fillStyle = full ? mixc(c0, '#101828', .12) : SIL; ctx.beginPath(); ctx.moveTo(L * .2, hh * .45); ctx.quadraticCurveTo(L * .1, hh * 1.3, -L * .02, hh * 1.75); ctx.quadraticCurveTo(L * .02, hh, L * .08, hh * .6); ctx.closePath(); ctx.fill(); }
    if (F.includes('filament')) { ctx.strokeStyle = full ? c3 : SIL; ctx.lineWidth = Math.max(1, L * .012); ctx.beginPath(); ctx.moveTo(-L * .08, -hh * 1.05); ctx.quadraticCurveTo(-L * .16, -hh * 1.25, -L * .24, -hh * .95); ctx.stroke(); }
    if (F.includes('wings')) { // pez volador: alas (las pectorales) abiertas
      for (const [a, k] of [[1.2, .8], [.78, 1]]) { ctx.save(); ctx.translate(L * .2, -hh * .1); ctx.rotate(a + Math.sin(wig * 1.4) * .06); ctx.fillStyle = full ? rgba(c3, .82) : SIL; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-L * .16 * k, -L * .13, -L * .42 * k, -L * .05); ctx.quadraticCurveTo(-L * .3 * k, L * .02, -L * .3 * k, L * .035); ctx.quadraticCurveTo(-L * .12, L * .05, 0, L * .02); ctx.fill(); if (full) { ctx.strokeStyle = rgba(c0, .55); ctx.lineWidth = lw * .8; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * (.4 - i * .02) * k, -L * .055 + i * L * .017); ctx.stroke(); } } ctx.restore(); } }
    if (F.includes('fangs')) { ctx.fillStyle = full ? '#141C30' : SIL; ctx.beginPath(); ctx.moveTo(L * .5, -hh * .3); ctx.quadraticCurveTo(L * .42, -hh * .05, L * .34, 0); ctx.quadraticCurveTo(L * .43, hh * .9, L * .52, hh * 1.1); ctx.lineTo(L * .5, hh * .7); ctx.quadraticCurveTo(L * .44, hh * .3, L * .42, hh * .1); ctx.fill(); if (full) { ctx.fillStyle = '#F4FAFF'; for (const [x, y, h] of [[.49, -.25, 1.05], [.46, -.12, .8], [.43, -.02, .6]]) { ctx.beginPath(); ctx.moveTo(L * x, hh * y); ctx.lineTo(L * (x + .004), hh * (y + h)); ctx.lineTo(L * (x - .011), hh * y); ctx.fill(); } for (const [x, y, h] of [[.505, .95, 1.5], [.475, .75, .9]]) { ctx.beginPath(); ctx.moveTo(L * x, hh * y); ctx.lineTo(L * (x + .004), hh * (y - h)); ctx.lineTo(L * (x - .012), hh * y); ctx.fill(); } } }
    if (F.includes('crest')) { const rd = full ? c3 : SIL; ctx.strokeStyle = rd; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, L * .011); for (let i = 0; i < 6; i++) { const x = L * (.44 - i * .013); ctx.beginPath(); ctx.moveTo(x, -hh * .7); ctx.quadraticCurveTo(x + L * .0, -hh * 2.6, x - L * (.05 + i * .02), -hh * (3.6 - i * .35)); ctx.stroke(); } ctx.lineWidth = Math.max(1, L * .013); ctx.beginPath(); for (let i = 1; i < 15; i++) { const t = i / 16, x = lerp(L * .5, -L * .5, t), w = hh * (1 - t * .8), y = Math.sin(t * 5 + wig * 3) * hh * .8 * t - w; ctx.moveTo(x, y + hh * .1); ctx.lineTo(x - L * .012, y - hh * .5); ctx.moveTo(x - L * .026, y + hh * .1); ctx.lineTo(x - L * .038, y - hh * .42); } ctx.stroke(); ctx.lineWidth = Math.max(1, L * .007); ctx.beginPath(); ctx.moveTo(L * .34, hh * .7); ctx.quadraticCurveTo(L * .3, hh * 2.6, L * .2, hh * 3.2); ctx.stroke(); ctx.fillStyle = rd; ctx.beginPath(); ctx.arc(L * .2, hh * 3.2, L * .011, 0, 7); ctx.fill(); }
    if (F.includes('lobes')) { ctx.fillStyle = full ? mixc(c0, '#101828', .12) : SIL; for (const [x, y, a, k] of [[.17, .5, .6, 1.1], [.0, .8, .5, 1], [-.16, .62, .7, .8]]) { ctx.save(); ctx.translate(L * x, hh * y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-L * .02, 0); ctx.lineTo(-L * .018, L * .05 * k); ctx.quadraticCurveTo(-L * .06, L * .12 * k, 0, L * .13 * k); ctx.quadraticCurveTo(L * .05, L * .1 * k, L * .018, L * .05 * k); ctx.lineTo(L * .02, 0); ctx.fill(); ctx.restore(); } }
    if (F.includes('scalpel') && full) { ctx.fillStyle = '#FFD23C'; ctx.beginPath(); ctx.ellipse(-L * .27, 0, L * .03, L * .012, 0, 0, 7); ctx.fill(); }
    if (F.includes('scutes') && full) { ctx.fillStyle = rgba(mixc(c0, '#000', .25), .7); for (let i = 0; i < 9; i++) { const x = -L * .12 - i * L * .019; ctx.beginPath(); ctx.moveTo(x, -hh * .05); ctx.lineTo(x - L * .009, hh * .03); ctx.lineTo(x - L * .018, -hh * .05); ctx.fill(); } }
  }
  function finFill(ctx, c, edge, alpha) { ctx.globalAlpha = alpha; ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = edge; ctx.stroke(); }
  function rays(ctx, ox, oy, pts, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([x, y]) => { ctx.moveTo(ox, oy); ctx.lineTo(x, y); }); ctx.stroke(); }
  function drawFish(ctx, f, x, y, len, dir, wig, mode) {
    // mode: 'full' | 'shadow' (sombra en el agua) | 'unknown' (silueta del libro)
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(Math.sin(wig) * .04);
    const L = len, s = f.sh, A = AN(f), hh = (A.hh || HH[s]) * L, tb = -L * (s === 'eel' ? .5 : .3), [c0, c1, c2, c3] = f.c, full = mode === 'full';
    const pkx = L * (A.pk != null ? A.pk : .06), noseB = L * (.5 - (A.beak || 0)), pedH = hh * (A.ped || .18);
    // alto del lomo y del vientre en cada x (para apoyar las aletas en el cuerpo)
    const yTop = (x) => x >= pkx ? -hh * (1 + (A.hump || 0) * .3) * Math.sqrt(clamp(1 - ((x - pkx) / (noseB - pkx + 1e-6)) ** 2, 0, 1)) : -lerp(pedH, hh, Math.sin(clamp((x - tb) / (pkx - tb), 0, 1) * Math.PI / 2));
    const yBot = (x) => x >= pkx ? hh * .85 * Math.sqrt(clamp(1 - ((x - pkx) / (noseB - pkx + 1e-6)) ** 2, 0, 1)) : lerp(pedH, hh * .85, Math.sin(clamp((x - tb) / (pkx - tb), 0, 1) * Math.PI / 2));
    const finAt = (x0, len, h, spiky, down) => { // aleta con base pegada al cuerpo y radios
      const xs = [], N = 8; for (let i = 0; i <= N; i++) xs.push(x0 * L - len * L * i / N);
      const base = (x) => down ? yBot(x) * .92 : yTop(x) * .92, sg = down ? 1 : -1, H2 = h * L;
      ctx.beginPath(); ctx.moveTo(xs[0], base(xs[0]));
      for (let i = 0; i <= N; i++) { const u = i / N, prof = Math.sin(Math.PI * clamp(.12 + u * .95, 0, 1)) * (1 - u * .25) + (u < .2 ? .25 : 0), sp = spiky && i % 2 ? 1.12 : 1; ctx.lineTo(xs[i] - L * .01, base(xs[i]) + sg * H2 * prof * sp); }
      ctx.lineTo(xs[N], base(xs[N])); ctx.closePath(); finFill(ctx, fin, edge, finA);
      if (full) { ctx.strokeStyle = rgba(mixc(c3, '#000', .35), .38); ctx.lineWidth = lw * .7; ctx.beginPath(); for (let i = 1; i < N; i++) { const u = i / N, prof = Math.sin(Math.PI * clamp(.12 + u * .95, 0, 1)) * (1 - u * .25) + (u < .2 ? .25 : 0); ctx.moveTo(xs[i], base(xs[i])); ctx.lineTo(xs[i] - L * .01, base(xs[i]) + sg * H2 * prof * .95); } ctx.stroke(); }
      if (full && (A.f || []).includes('white')) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = lw * 1.6; ctx.beginPath(); ctx.moveTo(xs[0], base(xs[0])); ctx.lineTo(xs[0] - L * .012, base(xs[0]) + sg * H2 * .45); ctx.stroke(); }
    };
    const SIL = mode === 'shadow' ? 'rgba(8,26,44,.32)' : '#C5CBD4', edge = full ? rgba(mixc(c0, '#101828', .55), .55) : 'rgba(0,0,0,0)';
    const fin = full ? c3 : SIL, finA = full ? .9 : 1, lw = Math.max(.7, L / 110), tw = Math.sin(wig * 2) * .22, tail = TAIL[f.id] || (s === 'tuna' ? 'lunate' : 'fork');
    ctx.lineWidth = lw; ctx.lineJoin = 'round';
    // cola
    if (s !== 'eel') {
      const tl = L * (tail === 'trunc' ? .08 : tail === 'lunate' ? .24 : .22), th = hh * (tail === 'lunate' ? 1.25 : tail === 'round' ? .8 : tail === 'trunc' ? .9 : 1), bx = tb + L * .02;
      ctx.beginPath(); ctx.moveTo(bx, -hh * .14);
      if (tail === 'round') { ctx.bezierCurveTo(tb - tl * .5, -th + tw * L * .1, tb - tl * 1.15, -th * .5 + tw * L * .1, tb - tl, tw * L * .08); ctx.bezierCurveTo(tb - tl * 1.15, th * .5 + tw * L * .1, tb - tl * .5, th + tw * L * .1, bx, hh * .14); }
      else if (tail === 'trunc') { ctx.quadraticCurveTo(tb - tl * 1.6, -th * .2, tb - tl * .4, -th * .75); ctx.quadraticCurveTo(tb - tl * 1.4, 0, tb - tl * .4, th * .75); ctx.quadraticCurveTo(tb - tl * 1.6, th * .2, bx, hh * .14); }
      else if (tail === 'three') { ctx.lineTo(tb + tl * .2, -hh * .5); ctx.quadraticCurveTo(tb - tl * .5, -hh * .8, tb - tl * .7, -hh * .28 + tw * L * .08); ctx.lineTo(tb - tl * 1.15, tw * L * .1); ctx.lineTo(tb - tl * .7, hh * .28 + tw * L * .08); ctx.quadraticCurveTo(tb - tl * .5, hh * .8, tb + tl * .2, hh * .5); ctx.lineTo(bx, hh * .14); }
      else if (tail === 'none') { ctx.quadraticCurveTo(tb - tl * .5, -hh * .12, tb - tl * 1.25, tw * L * .1); ctx.quadraticCurveTo(tb - tl * .5, hh * .12, bx, hh * .1); }
      else if (tail === 'shark') { ctx.quadraticCurveTo(tb - tl * .6, -th * .5, tb - tl * 1.3, -th * 1.1 + tw * L * .1); ctx.quadraticCurveTo(tb - tl * .8, -th * .1, tb - tl * .7, th * .5 + tw * L * .1); ctx.quadraticCurveTo(tb - tl * .3, th * .2, bx, hh * .14); }
      else { const fork = tail === 'lunate' ? .75 : .42; ctx.quadraticCurveTo(tb - tl * .45, -th * .45, tb - tl * 1.05, -th + tw * L * .12); ctx.quadraticCurveTo(tb - tl * (1 - fork), tw * L * .1, tb - tl * 1.05, th + tw * L * .12); ctx.quadraticCurveTo(tb - tl * .45, th * .45, bx, hh * .14); }
      ctx.closePath(); finFill(ctx, fin, edge, finA);
      if (full) { const pts = []; for (let i = 0; i <= 6; i++) pts.push([tb - tl * (tail === 'round' ? .95 : .9), lerp(-th * .85, th * .85, i / 6) + tw * L * .1]); rays(ctx, tb + L * .01, 0, pts, rgba(mixc(c3, '#000', .35), .35), lw * .7); }
      // aleta dorsal (con radios)
      ctx.beginPath();
      if (s === 'mola') { ctx.moveTo(-L * .02, -hh * .82); ctx.quadraticCurveTo(-L * .02, -hh * 1.6, -L * .16, -hh * 1.75); ctx.lineTo(-L * .2, -hh * .66); ctx.closePath(); finFill(ctx, fin, edge, finA); ctx.beginPath(); ctx.moveTo(-L * .02, hh * .82); ctx.quadraticCurveTo(-L * .02, hh * 1.6, -L * .16, hh * 1.75); ctx.lineTo(-L * .2, hh * .66); ctx.closePath(); finFill(ctx, fin, edge, finA); }
      else if (s === 'flat') { ctx.moveTo(L * .38, -hh * .62); ctx.quadraticCurveTo(L * .05, -hh * 1.22, tb * .95, -hh * .3); ctx.lineTo(tb * .6, -hh * .55); ctx.closePath(); finFill(ctx, fin, edge, finA); ctx.beginPath(); ctx.moveTo(L * .28, hh * .7); ctx.quadraticCurveTo(L * .02, hh * 1.18, tb * .95, hh * .3); ctx.lineTo(tb * .6, hh * .5); ctx.closePath(); finFill(ctx, fin, edge, finA); }
      else if (A.d) { // 9.0: aletas de SU especie
        for (const [x0, len, h, sp] of A.d) { if ((A.f || []).includes('sail') && h > .3) { ctx.save(); ctx.globalAlpha = full ? .95 : 1; finAt(x0, len, h, 0, 0); ctx.restore(); if (full) { ctx.fillStyle = rgba(mixc(c3, '#0A1A3A', .5), .55); for (let i = 0; i < 18; i++) { const xx = x0 * L - len * L * (i % 9) / 9 - L * .02, yy = yTop(xx) - h * L * (.25 + .5 * ((i * 7) % 9) / 9) * Math.sin(Math.PI * (i % 9) / 9 + .2); ctx.beginPath(); ctx.arc(xx, yy, L * .008, 0, 7); ctx.fill(); } } } else finAt(x0, len, h, sp, 0); }
        if (A.adip) { const ax = tb + L * .1; ctx.beginPath(); ctx.moveTo(ax + L * .04, yTop(ax + L * .04) * .9); ctx.quadraticCurveTo(ax + L * .01, yTop(ax) - L * .05, ax - L * .02, yTop(ax - L * .02) * .9); ctx.closePath(); finFill(ctx, fin, edge, finA); }
        for (const [x0, len, h] of (A.an || [[-.08, .16, .07]])) finAt(x0, len, h, 0, 1);
        if (s !== 'angler') { ctx.beginPath(); ctx.moveTo(L * .12, yBot(L * .12) * .95); ctx.quadraticCurveTo(L * .07, yBot(L * .1) + L * .07, L * .0, yBot(0) * .95); ctx.closePath(); finFill(ctx, fin, edge, finA); }
        if ((A.f || []).includes('spine')) { ctx.strokeStyle = full ? mixc(c2, '#000', .2) : SIL; ctx.lineWidth = Math.max(1, L * .018); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(L * .15, yTop(L * .15) * .9); ctx.lineTo(L * .1, yTop(L * .15) - L * .14); ctx.stroke(); ctx.lineWidth = Math.max(.8, L * .01); ctx.beginPath(); ctx.moveTo(L * .1, yTop(L * .1) * .9); ctx.lineTo(L * .06, yTop(L * .1) - L * .07); ctx.stroke(); }
      }
      else {
        const dx = s === 'long' || s === 'cat' ? -L * .12 : L * .1, dl = s === 'long' ? L * .14 : s === 'cat' ? L * .1 : L * .3, dh = L * (s === 'deep' || s === 'round' ? .13 : s === 'tuna' ? .1 : .11);
        const spiky = f.pat === 'vstripes' || f.id === 'bass' || f.id === 'lubina' || f.id === 'lucioperca';
        ctx.moveTo(dx, -hh * .96); ctx.quadraticCurveTo(dx - dl * .2, -hh - dh * (spiky ? 1.1 : 1), dx - dl * .45, -hh - dh * .8); ctx.quadraticCurveTo(dx - dl * .8, -hh - dh * .5, dx - dl, -hh * .86); ctx.closePath(); finFill(ctx, fin, edge, finA);
        if (full) { const pts = []; for (let i = 0; i <= 6; i++) pts.push([dx - dl * i / 6, -hh - dh * (spiky && i % 2 ? 1.05 : .8) * Math.sin(Math.PI * (.15 + .7 * i / 6))]); rays(ctx, dx - dl * .5, -hh * .85, pts, rgba(mixc(c3, '#000', .35), .4), lw * .7); }
        if (s === 'tuna' || f.id === 'trucha' || f.id === 'fario' || f.id === 'salmon') { ctx.beginPath(); ctx.moveTo(tb * .55, -hh * .7); ctx.quadraticCurveTo(tb * .62, -hh * 1.02, tb * .72, -hh * .6); ctx.closePath(); finFill(ctx, fin, edge, finA); } // aleta adiposa
        // anal y pélvica
        ctx.beginPath(); ctx.moveTo(-L * .08, hh * .78); ctx.quadraticCurveTo(-L * .14, hh + L * .07, -L * .24, hh * .62); ctx.closePath(); finFill(ctx, fin, edge, finA);
        ctx.beginPath(); ctx.moveTo(L * .12, hh * .82); ctx.quadraticCurveTo(L * .07, hh + L * .07, L * .0, hh * .8); ctx.closePath(); finFill(ctx, fin, edge, finA);
      }
    }
    // cuerpo
    const B = bodyPath(ctx, f, L, wig);
    if (!full) { ctx.fillStyle = SIL; ctx.fill(); }
    else {
      ctx.fillStyle = vgrad(ctx, -hh, hh, [[0, mixc(c0, '#0E1A2A', .18)], [.35, c0], [.62, mixc(c0, c1, .7)], [1, c1]]); ctx.fill();
      ctx.save(); ctx.clip(); pattern(ctx, f, L, hh);
      // escamas muy sutiles y línea lateral
      if (s !== 'eel' && s !== 'cat' && s !== 'mola' && s !== 'puffer') { ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = lw * .8; const r = L * .035; for (let ix = 0; ix < 18; ix++) for (let iy = -6; iy <= 6; iy++) { ctx.beginPath(); ctx.arc(-L * .28 + ix * r * 1.25 + (iy & 1) * r * .6, iy * r * .95, r, -1.1, 1.1); ctx.stroke(); } }
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(L * .3, -hh * .2); ctx.quadraticCurveTo(0, -hh * .05, tb, hh * .02); ctx.stroke();
      // brillo y sombra de volumen
      const gl = ctx.createLinearGradient(0, -hh, 0, hh); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(.3, 'rgba(255,255,255,.28)'); gl.addColorStop(.45, 'rgba(255,255,255,0)'); gl.addColorStop(.85, 'rgba(0,0,0,0)'); gl.addColorStop(1, 'rgba(10,20,40,.18)');
      ctx.fillStyle = gl; ctx.fillRect(-L, -hh * 1.1, L * 2, hh * 2.2);
      const gr = ctx.createRadialGradient(L * .3, -hh * .1, 0, L * .3, -hh * .1, L * .5); gr.addColorStop(0, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(-L, -hh * 1.1, L * 2, hh * 2.2);
      ctx.restore(); ctx.strokeStyle = edge; ctx.lineWidth = lw * 1.2; bodyPath(ctx, f, L, wig); ctx.stroke();
    }
    feats(ctx, f, A, L, hh, noseB, full, lw, c0, c2, c3, SIL, wig); // 9.0: picos, bocas y barbillas (también en la sombra)
    if (mode !== 'shadow') {
      const ex = A.ex != null ? A.ex * L : s === 'eel' ? L * .42 : s === 'mola' ? L * .3 : s === 'round' || s === 'puffer' ? L * .28 : L * (.34 - (A.beak || 0)), ey = A.ey != null ? A.ey * hh : s === 'flat' ? -hh * .42 : s === 'round' || s === 'puffer' ? -hh * .22 : s === 'deep' ? -hh * .2 : -hh * .16;
      const er = Math.max(1.4, L * (s === 'puffer' ? .065 : s === 'eel' ? .022 : s === 'mola' ? .04 : s === 'angler' ? .03 : .042) * clamp((A.hh || HH[s]) / .2, .5, 1) * ((A.f || []).includes('bigeye') ? 1.5 : 1));
      if (full) {
        // agalla y aleta pectoral translúcida con radios
        if (s !== 'eel' && s !== 'mola') { ctx.strokeStyle = rgba(mixc(c0, '#101828', .5), .35); ctx.lineWidth = lw * 1.3; ctx.beginPath(); ctx.arc(L * (.3 - (A.beak || 0) * .7) - Math.min(hh * .55, L * .14), ey * .3, Math.min(hh * .62, L * .16), -.95, .95); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(L * .2, hh * .2); ctx.quadraticCurveTo(L * .08, hh * .5, L * .04, hh * .55); ctx.quadraticCurveTo(L * .09, hh * .3, L * .2, hh * .2); ctx.closePath(); finFill(ctx, c3, rgba(mixc(c3, '#000', .3), .5), .75);
        rays(ctx, L * .2, hh * .2, [[L * .05, hh * .53], [L * .08, hh * .45], [L * .11, hh * .37]], rgba(mixc(c3, '#000', .35), .45), lw * .6);
      }
      // ojo: esclerótica, iris dorado, pupila y brillo
      ctx.fillStyle = full ? '#FFFFFF' : '#AEB4BE'; ctx.beginPath(); ctx.arc(ex, ey, er * 1.3, 0, 7); ctx.fill();
      if (full) { ctx.fillStyle = f.id === 'tenca' ? '#D84A35' : f.id === 'lucioperca' ? '#C8D8E0' : '#E8B84A'; ctx.beginPath(); ctx.arc(ex + er * .1, ey, er * 1.0, 0, 7); ctx.fill(); }
      ctx.fillStyle = full ? '#141A28' : '#98A0AB'; ctx.beginPath(); ctx.arc(ex + er * .18, ey, er * .62, 0, 7); ctx.fill();
      if (full) { ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(ex + er * .45, ey - er * .4, er * .28, 0, 7); ctx.fill(); }
      if (s === 'flat') { ctx.fillStyle = full ? '#141A28' : '#98A0AB'; ctx.beginPath(); ctx.arc(ex - er * 3, ey - er * 1.5, er * .8, 0, 7); ctx.fill(); }
      if ((s === 'barbel' || s === 'cat') && !A.f) { ctx.strokeStyle = full ? mixc(c2, '#000', .1) : '#AEB4BE'; ctx.lineWidth = Math.max(.8, L / 80); ctx.lineCap = 'round'; ctx.beginPath(); const L2 = s === 'cat' ? .32 : .12; ctx.moveTo(L * .47, hh * .12); ctx.quadraticCurveTo(L * .56, hh * .6, L * (.5 - L2 * .3), hh * (.6 + L2 * 3)); ctx.moveTo(L * .48, 0); ctx.quadraticCurveTo(L * .62, hh * .3, L * .6, hh * (.4 + L2 * 2)); ctx.stroke(); }
      if (full && !A.jaw) { ctx.strokeStyle = 'rgba(20,24,36,.45)'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(L * .5, hh * .1); ctx.quadraticCurveTo(L * .45, hh * .2, L * .4, hh * .15); ctx.stroke(); }
      if (s === 'puffer' && full) { ctx.strokeStyle = rgba(mixc(c0, '#000', .3), .5); ctx.lineWidth = lw; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = hh * .95; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .9 + L * .02, Math.sin(a) * r * .9); ctx.lineTo(Math.cos(a) * r * 1.08 + L * .02, Math.sin(a) * r * 1.08); ctx.stroke(); } }
    }
    ctx.restore();
  }
  function pattern(ctx, f, L, hh, p2) {
    const A = AN(f); if (!p2 && A.p2) { pattern(ctx, f, L, hh, A.p2); ctx.fillStyle = f.c[2]; ctx.strokeStyle = f.c[2]; }
    const [c0, c1, c2] = f.c; const P = p2 || A.pat || f.pat; ctx.fillStyle = c2; ctx.strokeStyle = c2;
    let seed = 7; const R = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    if (P === 'band') { const g = ctx.createLinearGradient(0, -hh * .3, 0, hh * .25); g.addColorStop(0, rgba(c2, 0)); g.addColorStop(.5, rgba(c2, .85)); g.addColorStop(1, rgba(c2, 0)); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh * .3, L, hh * .55); ctx.fillStyle = 'rgba(40,50,40,.42)'; for (let i = 0; i < 34; i++) { ctx.beginPath(); ctx.arc(lerp(-L * .45, L * .35, R()), lerp(-hh, -hh * .15, R()), L * .011, 0, 7); ctx.fill(); } }
    else if (P === 'vstripes') { ctx.globalAlpha = .5; for (let i = 0; i < 6; i++) { const x = lerp(-L * .22, L * .26, i / 5); ctx.beginPath(); ctx.moveTo(x - L * .035, -hh); ctx.quadraticCurveTo(x + L * .01, -hh * .3, x - L * .005, hh * .3); ctx.lineTo(x - L * .03, hh * .3); ctx.quadraticCurveTo(x - L * .04, -hh * .3, x - L * .07, -hh); ctx.fill(); } ctx.globalAlpha = 1; }
    else if (P === 'scales') { ctx.globalAlpha = .28; ctx.lineWidth = Math.max(.8, L / 110); ctx.strokeStyle = '#5E4018'; const r = L * .05; for (let ix = 0; ix < 12; ix++) for (let iy = -4; iy < 5; iy++) { ctx.beginPath(); ctx.arc(-L * .28 + ix * r * 1.3 + (iy & 1) * r * .65, iy * r * 1.05, r, -1.25, 1.25); ctx.stroke(); } ctx.globalAlpha = 1; }
    else if (P === 'shine') { const g = ctx.createLinearGradient(0, -hh * .2, 0, hh * .2); g.addColorStop(0, rgba(c2, 0)); g.addColorStop(.5, rgba(c2, .75)); g.addColorStop(1, rgba(c2, 0)); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh * .2, L, hh * .4); }
    else if (P === 'spots' || P === 'dots' || P === 'redspots' || P === 'xdots') {
      const n = P === 'spots' ? 30 : 24; for (let i = 0; i < n; i++) { const x = lerp(-L * .42, L * .35, R()), y = lerp(-hh * .95, hh * (P === 'dots' ? .8 : .3), R()), r = L * (P === 'spots' ? .022 : .016);
        ctx.beginPath(); if (P === 'xdots') { ctx.lineWidth = Math.max(.8, L / 110); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke(); } else { ctx.ellipse(x, y, r * 1.35, r, 0, 0, 7); ctx.fill(); if (P === 'redspots') { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(.6, L / 160); ctx.stroke(); ctx.strokeStyle = c2; } } } }
    else if (P === 'blotch') { ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(L * .32, -hh * .05); for (let i = 0; i <= 10; i++) { const x = lerp(L * .32, -L * .3, i / 10); ctx.lineTo(x, -hh * (.18 + .1 * Math.sin(i * 1.9))); } for (let i = 10; i >= 0; i--) { const x = lerp(L * .32, -L * .3, i / 10); ctx.lineTo(x, hh * (.08 + .08 * Math.sin(i * 2.3))); } ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
    else if (P === 'koi') { ctx.fillStyle = c2; [[.16, -.45, .17, .5, .3], [-.1, -.6, .14, .42, -.2], [-.28, .05, .1, .32, .5]].forEach(([x, y, rx, ry, r]) => { ctx.beginPath(); ctx.ellipse(x * L, y * hh, rx * L, ry * hh * 2, r, 0, 7); ctx.fill(); }); ctx.fillStyle = '#2C2C34'; ctx.beginPath(); ctx.ellipse(-L * .04, -hh * .28, L * .035, hh * .14, .2, 0, 7); ctx.fill(); }
    else if (P === 'scutes') { ctx.fillStyle = c2; for (let i = 0; i < 11; i++) { const x = lerp(-L * .28, L * .34, i / 10); for (const yy of [-hh * .82, -hh * .1, hh * .55]) { ctx.beginPath(); ctx.moveTo(x, yy - L * .02); ctx.lineTo(x + L * .022, yy); ctx.lineTo(x, yy + L * .015); ctx.lineTo(x - L * .022, yy); ctx.fill(); } } }
    else if (P === 'sun') { ctx.globalAlpha = .65; ctx.strokeStyle = c2; ctx.lineWidth = L * .024; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-L * .28 + i * L * .1, -hh); ctx.quadraticCurveTo(-L * .23 + i * L * .1, 0, -L * .28 + i * L * .1, hh); ctx.stroke(); } ctx.globalAlpha = 1; ctx.fillStyle = '#E8603C'; ctx.beginPath(); ctx.ellipse(L * .22, -hh * .12, L * .045, L * .035, 0, 0, 7); ctx.fill(); }
    else if (P === 'waves') { ctx.strokeStyle = c2; ctx.lineWidth = L * .016; ctx.globalAlpha = .85; for (let i = 0; i < 10; i++) { const x = -L * .4 + i * L * .08; ctx.beginPath(); ctx.moveTo(x, -hh); ctx.quadraticCurveTo(x + L * .05, -hh * .6, x, -hh * .2); ctx.stroke(); } ctx.globalAlpha = 1; }
    else if (P === 'brow') { ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(L * .3, -hh * .48, L * .07, hh * .09, -.3, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(60,70,90,.2)'; ctx.lineWidth = L * .007; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-L * .4, -hh * .6 + i * hh * .24); ctx.lineTo(L * .25, -hh * .6 + i * hh * .24); ctx.stroke(); } }
    else if (P === 'finlets') { ctx.fillStyle = c2; for (let i = 0; i < 6; i++) { const x = -L * .1 - i * L * .035; ctx.beginPath(); ctx.moveTo(x, -hh * .62 + i * hh * .07); ctx.lineTo(x - L * .018, -hh * .82 + i * hh * .06); ctx.lineTo(x - L * .028, -hh * .56 + i * hh * .07); ctx.fill(); ctx.beginPath(); ctx.moveTo(x, hh * .6 - i * hh * .06); ctx.lineTo(x - L * .018, hh * .8 - i * hh * .05); ctx.lineTo(x - L * .028, hh * .52 - i * hh * .06); ctx.fill(); } const g = ctx.createLinearGradient(0, -hh * .15, 0, hh * .15); g.addColorStop(0, 'rgba(160,200,230,0)'); g.addColorStop(.5, 'rgba(170,210,240,.55)'); g.addColorStop(1, 'rgba(160,200,230,0)'); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh * .15, L, hh * .3); }
    else if (P === 'vermic') { ctx.strokeStyle = rgba(c2, .8); ctx.lineWidth = L * .011; for (let i = 0; i < 26; i++) { const x = lerp(-L * .3, L * .3, R()), y = lerp(-hh * .95, -hh * .3, R()); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L * .02, y - L * .02, x + L * .045, y + L * (R() - .5) * .03); ctx.stroke(); } ctx.fillStyle = '#E04A3A'; for (let i = 0; i < 12; i++) { const x = lerp(-L * .28, L * .25, R()), y = lerp(-hh * .3, hh * .25, R()); ctx.beginPath(); ctx.arc(x, y, L * .012, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(110,160,230,.9)'; ctx.lineWidth = L * .006; ctx.stroke(); } }
    else if (P === 'reardots') { ctx.fillStyle = 'rgba(30,30,24,.75)'; for (let i = 0; i < 40; i++) { const u = Math.pow(R(), .6), x = lerp(L * .25, -L * .45, u), y = lerp(-hh * .95, hh * .5, R()); ctx.beginPath(); ctx.arc(x, y, L * .009, 0, 7); ctx.fill(); } }
    else if (P === 'backdots') { ctx.fillStyle = 'rgba(30,40,40,.5)'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(lerp(-L * .45, L * .32, R()), lerp(-hh * .95, -hh * .35, R()), L * .008, 0, 7); ctx.fill(); } }
    else if (P === 'rowdots') { ctx.fillStyle = 'rgba(30,40,50,.55)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.arc(lerp(L * .25, -L * .25, i / 7), -hh * .2 + Math.sin(i) * hh * .05, L * .016, 0, 7); ctx.fill(); } }
    else if (P === 'throat') { ctx.fillStyle = '#E04A3A'; ctx.beginPath(); ctx.moveTo(L * .44, hh * .38); ctx.quadraticCurveTo(L * .34, hh * .62, L * .22, hh * .62); ctx.quadraticCurveTo(L * .33, hh * .5, L * .44, hh * .3); ctx.fill(); }
    else if (P === 'lateral' || P === 'lateralS') { ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = L * .012; ctx.beginPath(); ctx.moveTo(L * .32, -hh * .45); if (P === 'lateral') ctx.quadraticCurveTo(L * .05, -hh * .75, -L * .05, -hh * .2); else ctx.lineTo(-L * .05, -hh * .3); ctx.lineTo(-L * .45, -hh * .05); ctx.stroke(); if (P === 'lateral') { ctx.globalAlpha = .35; ctx.fillStyle = '#4A3E28'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(lerp(-L * .45, L * .35, R()), lerp(-hh, hh * .1, R()), L * .014, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; } }
    else if (P === 'warts') { ctx.globalAlpha = .45; ctx.fillStyle = mixc(c0, '#000', .35); for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(lerp(-L * .4, L * .38, R()), lerp(-hh * .9, hh * .9, R()), L * (.006 + R() * .01), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    else if (P === 'tbars') { ctx.globalAlpha = .7; for (let i = 0; i < 14; i++) { const x = lerp(L * .3, -L * .45, i / 13); ctx.beginPath(); ctx.moveTo(x, -hh); ctx.lineTo(x - L * .012, hh * .35); ctx.lineTo(x - L * .03, hh * .35); ctx.lineTo(x - L * .02, -hh); ctx.fill(); } ctx.globalAlpha = 1; }
    else if (P === 'ylines') { ctx.strokeStyle = rgba(c2, .9); ctx.lineWidth = L * .014; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(L * .4, -hh * .5 + i * hh * .25); ctx.quadraticCurveTo(L * .2, -hh * .55 + i * hh * .3, -L * .05, -hh * .2 + i * hh * .32); ctx.stroke(); } ctx.fillStyle = rgba(f.c[3], .9); ctx.beginPath(); ctx.ellipse(-L * .08, hh * .3, L * .14, hh * .28, -.2, 0, 7); ctx.fill(); }
    else if (P === 'tang') { ctx.fillStyle = '#16204A'; ctx.beginPath(); ctx.moveTo(L * .3, -hh * .55); ctx.quadraticCurveTo(0, -hh * .1, -L * .3, -hh * .2); ctx.quadraticCurveTo(-L * .1, -hh * .7, L * .3, -hh * .55); ctx.fill(); ctx.beginPath(); ctx.ellipse(-L * .02, -hh * .32, L * .1, hh * .12, .2, 0, 7); ctx.fillStyle = f.c[0]; ctx.fill(); ctx.fillStyle = '#FFD23C'; ctx.beginPath(); ctx.moveTo(-L * .24, -hh * .4); ctx.lineTo(-L * .32, 0); ctx.lineTo(-L * .24, hh * .4); ctx.closePath(); ctx.fill(); }
    else if (P === 'snake') { ctx.fillStyle = rgba(c2, .6); for (let i = 0; i < 9; i++) { const x = lerp(L * .3, -L * .4, i / 8); ctx.beginPath(); ctx.ellipse(x, -hh * .2 + (i % 2) * hh * .25, L * .045, hh * .3, .3, 0, 7); ctx.fill(); } }
    else if (P === 'redtail') { const g = ctx.createLinearGradient(-L * .05, 0, -L * .32, 0); g.addColorStop(0, rgba(c2, 0)); g.addColorStop(1, rgba(c2, .9)); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh, L * .5, hh * 2); ctx.globalAlpha = .3; ctx.lineWidth = Math.max(.8, L / 110); ctx.strokeStyle = '#3A2A20'; const r = L * .045; for (let ix = 0; ix < 14; ix++) for (let iy = -3; iy < 4; iy++) { ctx.beginPath(); ctx.arc(-L * .3 + ix * r * 1.3 + (iy & 1) * r * .65, iy * r * 1.05, r, -1.25, 1.25); ctx.stroke(); } ctx.globalAlpha = 1; }
    else if (P === 'eyebar') { ctx.strokeStyle = 'rgba(60,40,34,.5)'; ctx.lineWidth = L * .028; ctx.beginPath(); ctx.moveTo(L * .46, hh * .05); ctx.lineTo(L * .2, -hh * .75); ctx.stroke(); }
    else if (P === 'blackline') { ctx.strokeStyle = '#1E1E18'; ctx.lineWidth = L * .013; ctx.beginPath(); ctx.moveTo(L * .28, -hh * .2); ctx.quadraticCurveTo(0, -hh * .28, -L * .5, 0); ctx.stroke(); }
    else if (P === 'silver') { const g = ctx.createLinearGradient(0, -hh * .5, 0, hh * .6); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.45, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(210,225,235,.2)'); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh, L, hh * 2); ctx.fillStyle = 'rgba(70,90,110,.22)'; for (let i = 0; i < 12; i++) ctx.fillRect(lerp(-L * .4, L * .28, i / 11), -hh, L * .008, hh * .8); }
    else if (P === 'goldbelly') { const g = ctx.createRadialGradient(L * .12, hh * .55, 0, L * .12, hh * .55, L * .22); g.addColorStop(0, 'rgba(244,190,70,.85)'); g.addColorStop(1, 'rgba(244,190,70,0)'); ctx.fillStyle = g; ctx.fillRect(-L * .3, -hh * .2, L * .7, hh * 1.3); }
    else if (P === 'kohaku' || P === 'sanke') { ctx.fillStyle = c2; for (const [x, y, rx, ry, a] of [[.33, -.5, .08, .42, .1], [.14, -.6, .13, .55, .25], [-.12, -.55, .1, .5, -.2], [-.29, -.2, .05, .36, .3]]) { ctx.beginPath(); ctx.ellipse(x * L, y * hh, rx * L, ry * hh * 1.5, a, 0, 7); ctx.ellipse((x - .03) * L, (y + .32) * hh, rx * L * .6, ry * hh * .8, a + .5, 0, 7); ctx.fill(); } if (P === 'sanke') { ctx.fillStyle = '#23222A'; for (const [x, y, rx, ry, a] of [[.22, -.32, .03, .26, .5], [.02, -.62, .045, .3, -.3], [-.05, .1, .022, .16, .2], [-.2, -.5, .03, .3, .5]]) { ctx.beginPath(); ctx.ellipse(x * L, y * hh, rx * L, ry * hh, a, 0, 7); ctx.fill(); } } }
    else if (P === 'tancho') { ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(L * .37, -hh * .52, L * .052, L * .045, -.35, 0, 7); ctx.fill(); ctx.globalAlpha = .1; ctx.lineWidth = Math.max(.7, L / 130); ctx.strokeStyle = '#6A7A8E'; const r = L * .045; for (let ix = 0; ix < 12; ix++) for (let iy = -4; iy < 5; iy++) { ctx.beginPath(); ctx.arc(-L * .28 + ix * r * 1.2 + (iy & 1) * r * .6, iy * r * 1.05, r, -1.25, 1.25); ctx.stroke(); } ctx.globalAlpha = 1; }
    else if (P === 'ogon' || P === 'asagi') { const r = L * .043, A2 = P === 'asagi'; ctx.lineWidth = Math.max(.8, L / 105); ctx.strokeStyle = A2 ? 'rgba(240,246,255,.75)' : 'rgba(255,248,205,.65)'; for (let ix = 0; ix < 14; ix++) for (let iy = -5; iy < (A2 ? 1 : 4); iy++) { ctx.beginPath(); ctx.arc(-L * .32 + ix * r * 1.2 + (iy & 1) * r * .6, iy * r * 1.05, r, -1.25, 1.25); ctx.stroke(); } if (A2) { const g = ctx.createLinearGradient(0, hh * .1, 0, hh * .8); g.addColorStop(0, rgba(c2, 0)); g.addColorStop(1, rgba(c2, .85)); ctx.fillStyle = g; ctx.fillRect(-L * .4, hh * .1, L * .85, hh); ctx.fillStyle = 'rgba(238,244,250,.9)'; ctx.beginPath(); ctx.ellipse(L * .4, -hh * .3, L * .09, hh * .5, -.3, 0, 7); ctx.fill(); ctx.fillStyle = rgba(c2, .8); ctx.beginPath(); ctx.ellipse(L * .36, hh * .3, L * .05, hh * .22, 0, 0, 7); ctx.fill(); } else { const g = ctx.createLinearGradient(0, -hh, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh * .8, L, hh * .5); } }
    else if (P === 'slant') { ctx.strokeStyle = rgba(c2, .85); ctx.lineWidth = L * .013; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(L * (.28 - i * .02), -hh * (.95 - i * .15)); ctx.lineTo(-L * (.02 + i * .05), -hh * (.98 - i * .13)); ctx.stroke(); } }
    else if (P === 'mahi') { const g = ctx.createLinearGradient(0, -hh, 0, hh * .4); g.addColorStop(0, rgba(c2, .75)); g.addColorStop(1, rgba(c2, 0)); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh * 2, L, hh * 2.4); for (let i = 0; i < 46; i++) { ctx.fillStyle = i % 2 ? 'rgba(30,110,210,.75)' : 'rgba(20,80,90,.5)'; ctx.beginPath(); ctx.arc(lerp(-L * .42, L * .36, R()), lerp(-hh * .9, hh * .7, R()), L * (.006 + R() * .006), 0, 7); ctx.fill(); } }
    else if (P === 'opah') { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 44; i++) { ctx.beginPath(); ctx.arc(lerp(-L * .34, L * .36, R()), lerp(-hh * .9, hh * .85, R()), L * (.008 + R() * .005), 0, 7); ctx.fill(); } }
    else if (P === 'jaguar') { ctx.fillStyle = 'rgba(34,30,22,.85)'; for (let i = 0; i < 46; i++) { ctx.beginPath(); ctx.ellipse(lerp(-L * .42, L * .4, R()), lerp(-hh * .95, hh * .75, R()), L * (.012 + R() * .013), L * (.008 + R() * .008), R() * 3, 0, 7); ctx.fill(); } ctx.fillStyle = 'rgba(20,18,14,.8)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(L * (.22 - i * .09), -hh * .05, L * .022, hh * .16, .2, 0, 7); ctx.fill(); } }
    else if (P === 'palespots') { ctx.fillStyle = rgba(c2, .8); for (let i = 0; i < 44; i++) { ctx.beginPath(); ctx.ellipse(lerp(-L * .44, L * .38, R()), lerp(-hh * .92, hh * .4, R()), L * (.008 + R() * .008), L * .007, 0, 0, 7); ctx.fill(); } }
    else if (P === 'greenhead') { const g = ctx.createLinearGradient(L * .16, 0, L * .3, 0); g.addColorStop(0, rgba(c2, 0)); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(L * .16, -hh * 2, L * .4, hh * 4); }
    else if (P === 'lights' || P === 'belly') { const dot = (x, y, r) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.4); g.addColorStop(0, rgba(c2, .9)); g.addColorStop(1, rgba(c2, 0)); ctx.fillStyle = g; ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, r * .7, 0, 7); ctx.fill(); }; if (P === 'lights') { for (let i = 0; i < 13; i++) dot(lerp(L * .3, -L * .4, i / 12), hh * (.62 - Math.max(0, i - 6) * .07), L * .009); for (let i = 0; i < 5; i++) dot(lerp(L * .22, -L * .2, i / 4), hh * .1 * Math.sin(i * 2), L * .008); } else { const g = ctx.createLinearGradient(0, -hh * .5, 0, hh); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(240,250,255,.8)'); ctx.fillStyle = g; ctx.fillRect(-L * .5, -hh * .5, L, hh * 1.6); for (let i = 0; i < 9; i++) dot(lerp(L * .28, -L * .12, i / 8), hh * (.8 - Math.abs(i - 4) * .04), L * .013); } }
    else if (P === 'coela') { ctx.fillStyle = rgba(c2, .85); for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.ellipse(lerp(-L * .42, L * .34, R()), lerp(-hh * .85, hh * .75, R()), L * (.012 + R() * .014), L * (.009 + R() * .01), R() * 3, 0, 7); ctx.fill(); } ctx.globalAlpha = .28; ctx.strokeStyle = '#16233E'; ctx.lineWidth = Math.max(.8, L / 115); const r = L * .042; for (let ix = 0; ix < 13; ix++) for (let iy = -4; iy < 5; iy++) { ctx.beginPath(); ctx.arc(-L * .34 + ix * r * 1.25 + (iy & 1) * r * .62, iy * r * 1.05, r, -1.25, 1.25); ctx.stroke(); } ctx.globalAlpha = 1; }
    else if (P === 'marble') { ctx.globalAlpha = .38; ctx.fillStyle = '#2A2824'; for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.ellipse(lerp(-L * .45, L * .3, R()), lerp(-hh, 0, R()), L * .05, hh * .18, R() * 3, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  }
  // tamaño del pez para que quepa en una caja (cuenta cola y aletas)
  function fitLen(f, w, h) { const A = AN(f), hh = A.hh || HH[f.sh], tl = f.sh === 'eel' ? 0 : .24, fh = f.sh === 'mola' ? 1.75 : (A.f || []).includes('sail') ? 2.9 : (A.f || []).includes('lure') ? 2.1 : 1.3; return Math.min(w / (1 + tl + .04), h / (2 * hh * fh + .06)); }

  // ------------------------------------------------------------------ iconos de cebo
  function baitIcon(ctx, id, x, y, k, locked) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); if (locked) ctx.globalAlpha = .32; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (id === 'lombriz') { ctx.strokeStyle = '#E98B8F'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-10, 4); ctx.bezierCurveTo(-6, -8, -1, 8, 3, -2); ctx.quadraticCurveTo(6, -8, 10, -3); ctx.stroke(); ctx.strokeStyle = '#C96A70'; ctx.lineWidth = 1; for (let i = -6; i < 8; i += 4) { ctx.beginPath(); ctx.moveTo(i, -3); ctx.lineTo(i + 1, 3); ctx.stroke(); } }
    else if (id === 'maiz') { for (let i = 0; i < 3; i++) { const g = ctx.createRadialGradient(-8 + i * 7, i === 1 ? -4 : 0, 0, -7 + i * 7, i === 1 ? -2 : 2, 5); g.addColorStop(0, '#FFE58A'); g.addColorStop(1, '#F0B52C'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-7 + i * 7, i === 1 ? -2 : 2, 4.2, 5, 0, 0, 7); ctx.fill(); } }
    else if (id === 'grillo') { ctx.fillStyle = '#7A5A35'; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.5, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(9, -1, 3.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#5A3F22'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-2, 2); ctx.lineTo(-8, -7); ctx.lineTo(-13, 5); ctx.moveTo(11, -3); ctx.quadraticCurveTo(16, -10, 19, -8); ctx.stroke(); }
    else if (id === 'gamba') { ctx.strokeStyle = '#F28466'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 7, -2.6, 1.2); ctx.stroke(); ctx.strokeStyle = '#D9654A'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(-14, -9); ctx.moveTo(-6, -3); ctx.lineTo(-13, -4); ctx.stroke(); ctx.fillStyle = '#F28466'; ctx.beginPath(); ctx.moveTo(3, 7); ctx.lineTo(9, 11); ctx.lineTo(9, 4); ctx.fill(); }
    else if (id === 'mosca') { ctx.strokeStyle = '#8A8F96'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(3, 3, 5, .2, 2.6); ctx.stroke(); ctx.fillStyle = '#5A3E28'; ctx.beginPath(); ctx.ellipse(-2, -1, 6, 2.6, -.3, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(230,236,240,.9)'; ctx.beginPath(); ctx.ellipse(-3, -5, 5, 2.2, -.9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(1, -5.5, 4.5, 2, -.5, 0, 7); ctx.fill(); ctx.fillStyle = '#E8B84A'; ctx.fillRect(-8, -2, 2.5, 2.5); } // 9.0
    else if (id === 'calamar') { ctx.fillStyle = '#F2A0B0'; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(-6, -7, 2, -4); ctx.lineTo(2, 4); ctx.quadraticCurveTo(-6, 7, -13, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-9, -7); ctx.lineTo(-5, -4); ctx.lineTo(-5, 4); ctx.lineTo(-9, 7); ctx.fill(); ctx.strokeStyle = '#E07A90'; ctx.lineWidth = 1.8; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(4, i * 1.4); ctx.quadraticCurveTo(9, i * 3.2, 14, i * 2.2 + (i % 2) * 2); ctx.stroke(); } ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(2.4, -1.2, 2, 0, 7); ctx.fill(); ctx.fillStyle = '#22324F'; ctx.beginPath(); ctx.arc(2.8, -1.2, 1, 0, 7); ctx.fill(); }
    else if (id === 'luminoso') { const g = ctx.createRadialGradient(-1, 0, 1, -1, 0, 14); g.addColorStop(0, 'rgba(120,245,225,.75)'); g.addColorStop(1, 'rgba(120,245,225,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-1, 0, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#17B8A8'; ctx.beginPath(); ctx.ellipse(-1, 0, 8.5, 4.6, -.25, 0, 7); ctx.fill(); ctx.fillStyle = '#C8FFF2'; ctx.beginPath(); ctx.ellipse(-2, -1.2, 5, 1.8, -.25, 0, 7); ctx.fill(); ctx.strokeStyle = '#6E8A96'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(8, 4, 4.4, -.6, 2.4); ctx.stroke(); }
    else if (id === 'cuchara') { const g = ctx.createLinearGradient(-8, -8, 8, 8); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.5, '#B9C3CC'); g.addColorStop(1, '#E8EDF1'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(-2, 0, 9, 5.5, -.3, 0, 7); ctx.fill(); ctx.strokeStyle = '#8B97A2'; ctx.lineWidth = 1; ctx.stroke(); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(7, -3); ctx.lineTo(12, -6); ctx.stroke(); ctx.fillStyle = '#E8603C'; ctx.beginPath(); ctx.arc(-4, 1, 1.8, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ Tiny sentado a tu lado en el embarcadero
  function tinyBody(ctx, k, fill, shadow) { // una sola forma: rectángulo + 3 bultos en el mismo trazo
    const blob = (dy) => { ctx.beginPath(); [[-26, 6, 24], [0, -12, 30], [28, 4, 23]].forEach(([cx, cy, r]) => { ctx.moveTo(cx * k + r * k, (cy + dy) * k); ctx.arc(cx * k, (cy + dy) * k, r * k, 0, 7); });
      const x = -48 * k, y = dy * k, w = 96 * k, h = 36 * k, r = 18 * k; ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }; // OJO: sin beginPath dentro (si no, se pierden los bultos)
    blob(5); ctx.fillStyle = shadow; ctx.fill(); blob(0); ctx.fillStyle = fill; ctx.fill();
  }
  function tiny(ctx, s, x, y, C) {
    const k = 1.0, hop = s.face === 'happy' ? -Math.abs(Math.sin(s.t * 7)) * 6 : 0, br = Math.sin(s.t * 1.6) * 1.2;
    ctx.save(); ctx.translate(x, y + hop + br * .4);
    // su cañita, hacia el agua
    const tipx = 70, tipy = -78 + Math.sin(s.t * .9) * 2 - (s.face === 'alert' ? 10 : 0);
    ctx.strokeStyle = shade('#8A5E38', C); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(22, 10); ctx.quadraticCurveTo(48, -40, tipx, tipy); ctx.stroke();
    // cuerpo con degradado (luz arriba-izquierda)
    const g = ctx.createLinearGradient(-40, -40, 30, 40); g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, mixc('#E6EEF8', '#9AA9C6', 1 - C.L));
    tinyBody(ctx, k, g, rgba('#7C8FB4', .35));
    const f = s.face, ex = 13, ey = 4; ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round';
    if (f === 'calm' || f === 'sleep') { ctx.beginPath(); ctx.moveTo(-ex - 5, ey); ctx.quadraticCurveTo(-ex, ey + 4, -ex + 5, ey); ctx.moveTo(ex - 5, ey); ctx.quadraticCurveTo(ex, ey + 4, ex + 5, ey); ctx.stroke(); }
    else if (f === 'alert' || f === 'focus') { ctx.beginPath(); ctx.ellipse(-ex, ey, 3.4, 4.2, 0, 0, 7); ctx.ellipse(ex, ey, 3.4, 4.2, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-ex + 1.2, ey - 1.5, 1.3, 0, 7); ctx.arc(ex + 1.2, ey - 1.5, 1.3, 0, 7); ctx.fill(); }
    else if (f === 'happy') { ctx.beginPath(); ctx.moveTo(-ex - 5, ey + 2); ctx.quadraticCurveTo(-ex, ey - 5, -ex + 5, ey + 2); ctx.moveTo(ex - 5, ey + 2); ctx.quadraticCurveTo(ex, ey - 5, ex + 5, ey + 2); ctx.stroke(); }
    else if (f === 'sad') { ctx.beginPath(); ctx.moveTo(-ex - 5, ey - 1); ctx.lineTo(-ex + 4, ey + 2); ctx.moveTo(ex + 5, ey - 1); ctx.lineTo(ex - 4, ey + 2); ctx.stroke(); }
    ctx.fillStyle = INK; ctx.beginPath();
    if (f === 'happy') { ctx.moveTo(-6, ey + 10); ctx.quadraticCurveTo(0, ey + 18, 6, ey + 10); ctx.stroke(); }
    else if (f === 'alert') { ctx.ellipse(0, ey + 13, 3, 3.8, 0, 0, 7); ctx.fill(); }
    else if (f === 'sad') { ctx.moveTo(-5, ey + 15); ctx.quadraticCurveTo(0, ey + 11, 5, ey + 15); ctx.stroke(); }
    else { ctx.moveTo(-4, ey + 11); ctx.quadraticCurveTo(0, ey + 14, 4, ey + 11); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,143,192,.75)'; ctx.beginPath(); ctx.ellipse(-ex - 9, ey + 8, 5, 3.3, 0, 0, 7); ctx.ellipse(ex + 9, ey + 8, 5, 3.3, 0, 0, 7); ctx.fill();
    // gorro de pescador (con degradado)
    ctx.fillStyle = vgrad(ctx, -50, -24, [[0, '#FFD873'], [1, '#E9A93A']]); ctx.beginPath(); ctx.ellipse(-2, -27, 36, 8, -.06, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-24, -28); ctx.quadraticCurveTo(-22, -54, 0, -55); ctx.quadraticCurveTo(20, -54, 20, -29); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#D9822B'; ctx.fillRect(-23, -34, 43, 5); ctx.fillStyle = '#3B8FD0'; ctx.beginPath(); ctx.moveTo(14, -36); ctx.lineTo(24, -44); ctx.lineTo(20, -33); ctx.fill(); // plumita
    // bracito con la caña
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(26, 8, 10, 8, -.5, 0, 7); ctx.fill();
    if (s.phase === 'wait' && s.idleT > 9) { const a = .5 + .5 * Math.sin(s.t * 2); txt(ctx, 'z', 38, -60 - (s.t * 10 % 14), 12, rgba('#FFFFFF', a), 700); txt(ctx, 'z', 48, -72 - (s.t * 10 % 14), 9, rgba('#FFFFFF', a * .8), 700); }
    ctx.restore();
  }

  // ------------------------------------------------------------------ lógica
  // BANCOS DE PECES: sombras en sitios y distancias distintas; hay que lanzar donde están (Jose, 19 oct)
  function spawnSpot(s, first) {
    const kind = todKind(s.tod), pool = FISH.filter((f) => f.p === s.place && (f.t === 'any' || f.t === kind)); if (!pool.length) return;
    let tot = 0; const w = pool.map((f) => { const x = RAR[f.r].w * (f.r === 'l' ? .6 : 1); tot += x; return x; }); let r = Math.random() * tot, f = pool[0]; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { f = pool[i]; break; } }
    const maxZ = Math.min(58, 50 * ROD(s).dist * (s.place === 'rio' ? .82 : 1)), Z = rnd(11, maxZ), X = rnd(-.26, .26) * Z, n = f.r === 'l' ? 1 : f.r === 'r' ? 2 : Math.floor(rnd(3, 7));
    const m = []; for (let i = 0; i < n; i++) m.push({ dx: rnd(-1.4, 1.4), dz: rnd(-1.2, 1.2), ph: rnd(0, 6), v: rnd(.6, 1.2) });
    const cross = !first && Math.random() < .5, dir = Math.random() < .5 ? -1 : 1; // la mitad entran por un lado y cruzan
    s.spots.push({ f, X: cross ? -dir * Z * .42 : X, Z, vx: cross ? dir * rnd(.5, 1.6) * (f.r === 'c' ? 1 : .7) : rnd(-.25, .25), vz: rnd(-.15, .15), m, t: first ? rnd(0, 20) : cross ? 3 : 0, life: cross ? 999 : rnd(40, 75), cross, len: lenM(f, (f.kg[0] + f.kg[1]) / 2) });
  }
  function nearSpot(s, X, Z) { let best = null, bd = 1e9; for (const sp of s.spots) { const d = Math.hypot(sp.X - X, (sp.Z - Z) * .8); if (d < bd) { bd = d; best = sp; } } return bd < 6 ? best : null; }
  function pickFish(s, power, perfect) {
    const kind = todKind(s.tod), pool = []; let tot = 0;
    for (const f of FISH) {
      if (f.p !== s.place) continue; const bw = f.b[s.bait] || 0; if (!bw) continue;
      if (f.t !== 'any' && f.t !== kind) continue;
      const far = power + (perfect ? .35 : 0), boost = f.r === 'c' ? 1 - far * .3 : 1 + far * (f.r === 'l' ? 1.3 : .9);
      const w = bw * RAR[f.r].w * boost; pool.push([f, w]); tot += w;
    }
    let x = Math.random() * tot; for (const [f, w] of pool) { x -= w; if (x <= 0) return f; } return pool.length ? pool[0][0] : FBY.trucha;
  }
  function chances(s, place) {
    const kind = todKind(s.tod), out = {}; let tot = 0;
    for (const f of FISH) { if (f.p !== place) continue; const bw = f.b[s.bait] || 0; out[f.id] = 0; if (!bw || (f.t !== 'any' && f.t !== kind)) continue; out[f.id] = bw * RAR[f.r].w; tot += out[f.id]; }
    for (const k in out) out[k] = tot ? out[k] / tot : 0; return out;
  }
  function rollKg(f) { const u = Math.pow(Math.random(), 2.4); return f.kg[0] + (f.kg[1] - f.kg[0]) * u; }
  function setFace(s, f, t) { s.face = f; s.faceT = t || 0; }
  function toast(s, text, col) { s.toasts.push({ text, col: col || INK, t: 0 }); }
  function say(s, text, t) { s.msg = text; s.msgT = t || 1.6; }
  function fitTxt(ctx, str, x, y, size, maxW, color, weight, align) { let f = size; ctx.font = `${weight || 600} ${f}px ${FD}`; while (ctx.measureText(str).width > maxW && f > 7) { f -= .5; ctx.font = `${weight || 600} ${f}px ${FD}`; } txt(ctx, str, x, y, f, color, weight, align); }
  function pop(s, text, x, y, col) { s.pops.push({ text, x, y, col: col || '#FFD45C', t: 0 }); }
  function ring(s, X, Z, big) { s.rings.push({ X, Z, r: big ? .25 : .12, a: big ? .9 : .55, v: big ? 1.2 : .6 }); }
  function splash(s, X, Z, n, big) { for (let i = 0; i < n; i++) s.parts.push({ X: X + rnd(-.1, .1), Y: 0, Z: Z + rnd(-.1, .1), vx: rnd(-.8, .8) * (big ? 1.6 : 1), vy: rnd(1.2, 2.8) * (big ? 1.4 : 1), vz: rnd(-.6, .6), life: rnd(.5, .9), t: 0, r: rnd(.02, .05) }); ring(s, X, Z, true); }
  const CH = { T: 5, P0: .88, P1: .95 }; // carga muy lenta y tranquila (5,2 s): se puede lanzar cerquita o lejísimos; franja dorada = lance perfecto
  function startCast(s) { s.phase = 'charge'; s.pw = 0; s.pt = 0; setFace(s, 'focus'); s.idleT = 0; }
  function release(s) {
    if (s.phase !== 'charge') return;
    const p = s.pw, perfect = p >= CH.P0 && p <= CH.P1;
    const Z = (5 + p * 43) * ROD(s).dist * (perfect ? 1.18 : 1) * (s.place === 'rio' ? .82 : 1);
    s.cast = { p, perfect, Z, X: (s.aim || 0) * Z + rnd(-.02, .02) * Z, t: 0, dur: .55 + p * .55 }; s.phase = 'fly'; SFX.whoosh(); SFX.zip(); s.rod.ev = -9; s.shake = .25;
    if (perfect) { s.perf++; SFX.perfect(); pop(s, TQT('¡Lance perfecto!'), 250, 300, '#FFD45C'); s.flash = .5; }
    tqSend({ ev: 'play' });
  }
  function landed(s) {
    const c = s.cast; s.phase = 'wait'; s.bob = { X: c.X, Z: c.Z, dip: 0, under: 0 }; SFX.plop(clamp(c.Z / 60, 0, 1)); splash(s, c.X, c.Z, 7); setFace(s, 'calm'); s.idleT = 0;
    // ¿Has caído junto a un banco? Entonces es probable que pique uno de ellos (si le gusta tu cebo). Si no, solo de vez en cuando.
    const sp = nearSpot(s, c.X, c.Z); let f = null, wait = rnd(2, 5);
    if (sp && (sp.f.b[s.bait] || 0) > 0 && Math.random() < .85) f = Math.random() < .8 ? sp.f : pickFish(s, c.p, c.perfect);
    else if (Math.random() < (sp ? .4 : .35)) { f = pickFish(s, c.p, c.perfect); wait = rnd(6, 12); }
    s.hook = f ? { f, kg: rollKg(f), wait, nibs: tec(f) === 'recogida' ? 0 : Math.floor(rnd(0, 3.99)), nibT: 0, tt: 0, state: 'come', X: sp && f === sp.f ? sp.X : c.X + rnd(-5, 5), Z: sp && f === sp.f ? sp.Z : c.Z + rnd(-5, 6), idle: 0 } : { state: 'none', tt: 0 };
    if (c.perfect) vib(20);
  }
  function tapDuringWait(s) {
    const h = s.hook;
    if (s.phase === 'bite') { startFight(s, h.bt < .24); return; }
    if (h && h.state === 'nib') { s.phase = 'wait'; setFace(s, 'sad', 1.2); s.hook.state = 'gone'; s.hook.tt = 0; vib(8); return; }
  }
  function startFight(s, perfect) {
      const h = s.hook; s.phase = 'fight'; SFX.splash(); splash(s, s.bob.X, s.bob.Z, 10, true); setFace(s, 'alert'); vib(perfect ? [60, 30, 60, 30, 120] : [70, 40, 110]);
      if (perfect) { pop(s, TQT('¡Enganche perfecto!'), 180, 240, '#7FE3C8'); SFX.perfect(); }
      const R = RAR[h.f.r], St = STYLE[h.f.st], sizeK = (h.kg - h.f.kg[0]) / (h.f.kg[1] - h.f.kg[0] + 1e-6), rod = ROD(s), over = Math.max(0, h.kg - rod.kg) / rod.kg;
      const FZ = h.f.fz || 1; // V10 (Jose 25 dic): fuerza propia de un pez (pez vela y pez luna, un poco más flojos)
      s.fight = { T: perfect ? .18 : .4, prog: perfect ? .08 : 0, slack: 0, stam: R.stam * (1 + sizeK * .6) * (1 + over * .4) * FZ, str: St.str * FZ * (.85 + sizeK * .4) * PL(s).str * (h.f.r === 'l' ? 1.15 : 1) * (1 + Math.min(1.5, over) * .5),
        sizeK, burst: 0, kind: null, bt: rnd(.6, 1.6), jump: 0, X: s.bob.X, Z: s.bob.Z, Z0: s.bob.Z, D: .5, side: 0, ph: 0, tick: 0, jy: 0, miss: 0, maxMiss: { c: 3, u: 2, r: 2, l: 1 }[h.f.r], qte: null, qcd: 1.2, vt: 0 };
  }
  function lose(s, why) {
    s.phase = 'idle'; SFX.lose(); setFace(s, 'sad', 1.8);
    vib(220); say(s, why === 'snap' ? '¡Se ha roto el sedal! Suelta cuando la tensión llegue al rojo.' : why === 'qte' ? 'Se ha escapado… ¡sigue la flecha a tiempo!' : 'Se ha soltado… No dejes el sedal flojo tanto rato.', 2.8); s.hook = null; s.fight = null; s.bob = null;
  }
  function caught(s) {
    const f = s.hook.f, kg = s.hook.kg, id = f.id; SFX.splash(); splash(s, s.fight.X, s.fight.Z, 14, true); vib([30, 60, 30, 60, 90]);
    const isNew = !(s.n[id] > 0), rec = !isNew && kg > (s.best[id] || 0);
    const ob = BAITS.map((b) => baitOpen(s, b)), op = PLACES.map((p) => placeOpen(s, p)), or = RODS.map((r) => rodOpen(s, r));
    s.prevKg = s.best[id] || 0; s.n[id] = (s.n[id] || 0) + 1; if (kg > (s.best[id] || 0)) s.best[id] = kg;
    s.phase = 'lifted'; s.lift = { t: 0, f, kg, X: s.fight.X, Z: s.fight.Z }; setFace(s, 'happy');
    s.card = { f, kg, isNew, rec, t: 0, unlocks: [], big: !!root.TQBridge && (isNew || rec), prev: s.prevKg || 0 };
    BAITS.forEach((b, i) => { if (!ob[i] && baitOpen(s, b)) s.card.unlocks.push({ k: 'bait', b }); });
    PLACES.forEach((p, i) => { if (!op[i] && placeOpen(s, p)) s.card.unlocks.push({ k: 'place', p }); });
    RODS.forEach((r, i) => { if (!or[i] && rodOpen(s, r)) s.card.unlocks.push({ k: 'rod', r }); });
    if (species(s) === FISH.length && isNew) s.card.unlocks.push({ k: 'master' });
    s.fight = null; s.bob = null; save(s); s.drag = 0;
    tqSend({ game: 'pesca', ev: 'catch', id, r: f.r, lugar: s.place, kg: Math.round(kg * 1000) / 1000, nuevo: isNew, especies: species(s), total: Object.values(s.n).reduce((a, b) => a + b, 0) });
  }
  function update(s, dt) {
    s.t += dt; { const t0 = s.tod, seg = t0 >= .97 || t0 < .08 ? .11 : t0 < .66 ? .58 : t0 < .8 ? .14 : .17; s.tod = (t0 + dt * seg / 120) % 1; } s.saveT += dt; if (s.saveT > 10) { s.saveT = 0; save(s); }
    if (s.faceT > 0) { s.faceT -= dt; if (s.faceT <= 0) s.face = 'calm'; }
    if (s.msgT > 0) s.msgT -= dt; if (s.flash > 0) s.flash -= dt; if (s.shake > 0) s.shake -= dt;
    for (const p of s.parts) { p.t += dt; p.vy -= 9.8 * dt; p.X += p.vx * dt; p.Y += p.vy * dt; p.Z += p.vz * dt; if (p.Y < 0 && p.vy < 0) p.t = p.life; }
    s.parts = s.parts.filter((p) => p.t < p.life);
    for (const r of s.rings) { r.r += r.v * dt; r.a -= dt * .55; } s.rings = s.rings.filter((r) => r.a > 0);
    for (const p of s.pops) p.t += dt; s.pops = s.pops.filter((p) => p.t < 1.6);
    for (const sp of s.spots) { sp.t += dt; sp.X += sp.vx * dt; sp.Z = clamp(sp.Z + sp.vz * dt, 10, 60); if (!sp.cross && Math.abs(sp.X) > sp.Z * .3) sp.vx -= Math.sign(sp.X) * dt * .5; if (sp.cross && !sp.out && Math.abs(sp.X) > sp.Z * .4) { sp.out = 1; sp.life = sp.t; } for (const m of sp.m) m.ph += dt * 3 * m.v; if (Math.random() < dt * .25) ring(s, sp.X + rnd(-1, 1), sp.Z + rnd(-1, 1), false); }
    s.spots = s.spots.filter((sp) => sp.t < sp.life + 3); while (s.spots.length < 3) spawnSpot(s, false);
    if (s.baitSwing > 0) s.baitSwing -= dt;
    if (Math.random() < dt * .18 && s.spots.length) { const sp = s.spots[Math.floor(Math.random() * s.spots.length)]; s.jumpers.push({ X: sp.X + rnd(-1, 1), Z: sp.Z + rnd(-1, 1), t: 0, f: sp.f.r === 'l' ? FISH.filter((f) => f.p === s.place && f.r === 'c')[0] : sp.f }); } // saltos SOBRE los bancos: pistas de dónde lanzar
    for (const j of s.jumpers) { j.t += dt; if (j.t > .55 && !j.sp) { j.sp = 1; ring(s, j.X, j.Z, false); } } s.jumpers = s.jumpers.filter((j) => j.t < 1.4);
    if (Math.random() < dt * .5) ring(s, rnd(-14, 14), rnd(6, 40), false);
    if (todKind(s.tod) === 'dia' && s.birds.length < 3 && Math.random() < dt * .05) s.birds.push({ x: -20, y: rnd(60, 170), v: rnd(14, 26), ph: rnd(0, 6) });
    for (const b of s.birds) { b.x += b.v * dt; b.ph += dt * 8; } s.birds = s.birds.filter((b) => b.x < 400);
    for (const t of s.toasts) t.t += dt; s.toasts = s.toasts.filter((t) => t.t < 2.8);
    // caña: muelle amortiguado hacia su ángulo objetivo
    const R = s.rod; let te = .42, tb = 0;
    if (s.phase === 'charge') { s.pt += dt; const u = s.pt / CH.T; s.pw = u <= 1 ? u : Math.max(.35, 1 - (s.pt - CH.T * 1.15) * .5); if (u > 1.12 && !s.tired) { s.tired = 1; } te = lerp(.42, 1.95, clamp(s.pw, 0, 1)); }
    else s.tired = 0;
    if (s.phase === 'fly') te = .12; if (s.phase === 'wait') tb = s.holding ? .14 : 0; if (s.phase === 'bite') tb = R.bend; if (s.phase === 'fight') { const F = s.fight; te = .52 + F.T * .22 - (F.kind === 'down' ? .12 : 0); tb = clamp(F.T * (.75 + F.sizeK * .7) + (F.kind === 'down' ? .35 : 0) + (F.jump > 0 ? .3 : 0), 0, 1.7); } if (s.phase === 'lifted') { te = .9; tb = .5 + lenM(s.lift.f, s.lift.kg) * .4; }
    R.ev += ((te - R.e) * 160 - R.ev * 18) * dt; R.e += R.ev * dt; R.bend = lerp(R.bend, tb, dt * 8);
    const ty = (s.fight ? clamp(s.fight.X / s.fight.Z * .55, -.16, .16) : s.bob ? (s.holding && s.phase === 'wait' ? clamp(s.drag < 0 ? s.drag * .34 : s.drag * .2, -.34, .2) : clamp(s.bob.X / s.bob.Z * .5, -.16, .16)) : (s.aim || 0) * .6 - .02); R.yaw = lerp(R.yaw, ty, dt * (s.phase === 'fight' ? 1.6 : 3)); R.side = lerp(R.side || 0, s.fight ? clamp((s.fight.X / s.fight.Z - R.yaw) * 4, -1, 1) : 0, dt * 6);
    // cámara: se acerca suavemente al corcho cuando está lejos (como cuando enfocas la vista)
    const cam = s.cam, tgt = s.bob || s.fight;
    if (tgt && (s.phase === 'wait' || s.phase === 'bite' || s.phase === 'fight')) { const p = proj(tgt.X, 0, tgt.Z); cam.tz = 1 + clamp((tgt.Z - 10) / 40, 0, 1) * .75; cam.fx = lerp(cam.fx, p.x, dt * 2); cam.fy = lerp(cam.fy, p.y, dt * 2); }
    else if (s.phase === 'charge') { const pw = clamp(s.pw, 0, 1); cam.tz = 1 + pw * .09; cam.fx = lerp(cam.fx, CX + (s.aim || 0) * 120, dt * 2.5); cam.fy = lerp(cam.fy, 330 - pw * 40, dt * 2); } // al cargar, la vista mira un poquito hacia donde apuntas y hacia lo lejos
    else { cam.tz = 1; cam.fx = lerp(cam.fx, CX, dt * 2); cam.fy = lerp(cam.fy, 330, dt * 2); }
    cam.z = lerp(cam.z, cam.tz, dt * 1.5);
    if (s.book) return;
    if (s.phase === 'fly') { s.cast.t += dt; if (s.cast.t >= s.cast.dur) landed(s); }
    else if (s.phase === 'wait' || s.phase === 'bite') {
      const h = s.hook, b = s.bob; h.tt += dt; s.idleT += dt; b.dip = Math.max(0, b.dip - dt * 4); const rec = h.f && tec(h.f) === 'recogida';
      if (s.place === 'rio') b.X = Math.min(b.X + dt * .2, b.Z * .3); // la corriente arrastra el corcho (sin sacarlo de la vista)
      if (s.holding && s.phase === 'wait') { // RECOGER: el corcho viene hacia ti poco a poco (como el carrete de verdad)
        const v = 7; b.Z -= v * dt; b.X = clamp(b.X + (Math.sin(s.rod.yaw) * .8 * b.Z - b.X) * .35 * dt, -b.Z * .34, b.Z * .34); // la caña tira del sedal: el corcho va poco a poco hacia donde apunta b.X *= 1 - dt * .25; s.reelSpin += dt * 14; s.idleT = 0; s.rod.bend = Math.max(s.rod.bend, .12); s.reelT = (s.reelT || 0) + dt;
        if (s.reelT > .08) { s.reelT = 0; SFX.tick(); } if (Math.random() < dt * 6) ring(s, b.X, b.Z, false);
        if (h.state === 'nib') { h.state = 'gone'; h.tt = 0; setFace(s, 'sad', 1); vib(8); }
        else if (h.state === 'come' && rec) { const dx = b.X - h.X, dz = b.Z - h.Z, d = Math.hypot(dx, dz); if (d > .4) { const sp2 = 5 + 4 * Math.random(); h.X += dx / d * sp2 * dt; h.Z += dz / d * sp2 * dt; } else if (h.tt > 1) { s.phase = 'bite'; h.bt = 0; startFight(s, false); vib([90, 30, 120]); pop(s, TQT('¡Ha picado recogiendo!'), 180, 240, '#7FE3C8'); return; } }
        else if (h.state === 'come' && Math.random() < dt * .6) { h.tt = 0; h.wait = rnd(2.5, 6); }
        if (b.Z < 5.3) { s.phase = 'idle'; s.hook = null; s.bob = null; SFX.plop(0); s.baitSwing = .8; }
      }
      if (h.state === 'gone' && h.f) { h.X += dt * 3; if (h.tt > 4) { const sp = nearSpot(s, b.X, b.Z); if (sp && (sp.f.b[s.bait] || 0) > 0 && Math.random() < .6) { h.state = 'come'; h.tt = 0; h.f = sp.f; h.kg = rollKg(h.f); h.nibs = tec(h.f) === 'recogida' ? 0 : Math.floor(rnd(0, 3.99)); h.X = sp.X; h.Z = sp.Z; h.wait = rnd(3, 7); h.idle = 0; } else { h.state = 'none'; } } }
      if (h.state === 'none' || h.state === 'gone') { h.scan = (h.scan || 0) + dt; if (h.scan > .5) { h.scan = 0; const sp = nearSpot(s, b.X, b.Z); // al pasar junto a un banco (recogiendo o porque se acerca), alguno se interesa
          if (sp && (sp.f.b[s.bait] || 0) > 0 && (h.state === 'none' || h.tt > 3) && Math.random() < .45) { Object.assign(h, { state: 'come', f: sp.f, kg: rollKg(sp.f), tt: 0, wait: rnd(1.5, 3.5), nibs: tec(sp.f) === 'recogida' ? 0 : Math.floor(rnd(0, 3.99)), X: sp.X, Z: sp.Z, idle: 0, nibT: 0 }); } } }
      else if (rec && h.state === 'come') { if (!s.holding) { h.idle += dt; if (h.idle > 7) { h.state = 'gone'; h.tt = 0; } } else h.idle = 0; }
      else if (h.state === 'come') { const dx = b.X - h.X, dz = b.Z - h.Z, d = Math.hypot(dx, dz); if (h.tt > h.wait * .4 && d > .1) { const sp = 1.2 + 1.2 * Math.min(1, h.tt / 4); h.X += dx / d * sp * dt; h.Z += dz / d * sp * dt; } if (d < .3 && h.tt > h.wait) { h.state = h.nibs > 0 ? 'nib' : 'bite'; h.nibT = rnd(.4, .9); } }
      else if (h.state === 'nib') { h.nibT -= dt; if (h.nibT <= 0) { if (h.nibs > 0) { h.nibs--; b.dip = .5; SFX.nib(); ring(s, b.X, b.Z, false); h.nibT = rnd(.7, 1.5); s.rod.ev -= 2.5; s.rod.bend = Math.max(s.rod.bend, .25); vib(12); } else h.state = 'bite'; } }
      if (h.state === 'bite' && s.phase !== 'bite') { s.phase = 'bite'; h.bt = 0; h.win = { c: .95, u: .8, r: .66, l: .55 }[h.f.r]; SFX.bite(); setFace(s, 'alert'); splash(s, b.X, b.Z, 5); s.rod.ev -= 3; vib([70, 40, 110]); }
      if (s.phase === 'bite') { h.bt += dt; b.dip = 1; b.X += Math.sin(s.t * 9) * dt * .3; s.rod.bend = lerp(s.rod.bend, .55 + lenM(h.f, h.kg) * .2, dt * 10); if (h.bt > h.win) { s.phase = 'wait'; setFace(s, 'sad', 1.2); h.state = 'gone'; h.tt = 0; } }
    } else if (s.phase === 'fight') {
      const F = s.fight, St = STYLE[s.hook.f.st], reel = s.holding, rod = ROD(s); F.ph += dt;
      // cada pez tira a su manera: se aleja, se va al fondo, a los lados, salta…
      F.bt -= dt; if (F.bt <= 0) { F.burst = Math.random() < St.burst + .25 ? rnd(.6, 1) : 0;
        const st = s.hook.f.st; F.kind = !F.burst ? null : st === 'dive' ? (Math.random() < .7 ? 'down' : 'run') : st === 'zig' ? 'side' : st === 'dash' ? (Math.random() < .5 ? 'run' : 'side') : st === 'jump' ? (Math.random() < .45 && F.prog > .1 ? 'jump' : 'side') : 'side';
        F.side = F.kind === 'side' ? (st === 'zig' && Math.random() < .5 ? -(F.side || 1) : (F.side || (Math.random() < .5 ? -1 : 1))) : 0; F.bt = F.burst ? (st === 'calm' ? rnd(1.2, 2) : st === 'zig' ? rnd(.4, .8) : rnd(.6, 1.3)) : rnd(.6, 1.6);
        if (F.kind === 'jump') { F.jump = 1.1; SFX.splash(); vib([40, 30, 140]); } }
      const counter = 0; F.counter = 0;
      if (F.burst && !F.qte && F.kind !== 'jump' && F.qcd <= 0 && F.kind) { // al empezar un tirón: gesto contrario con tiempo
        const dir = F.kind === 'side' ? (F.side < 0 ? 'R' : 'L') : F.kind === 'down' ? 'U' : 'D';
        if (Math.random() < { c: .6, u: .75, r: .85, l: 1 }[s.hook.f.r]) { F.qte = { dir: Math.random() < .15 ? 'TAP' : dir, t: 0, win: { c: 1.5, u: 1.25, r: 1.05, l: .85 }[s.hook.f.r], taps: 0, ox: s.holding ? s.px : null, oy: s.py }; vib(25); }
      }
      F.qcd -= dt; F.vt -= dt; if (F.burst && F.vt <= 0) { F.vt = .35; vib(F.T > .85 ? 30 : 14); } // el pez se nota en la mano
      if (F.qte) { const Q = F.qte; Q.t += dt; let res = 0;
        if (Q.dir === 'TAP') { if (Q.taps >= 4) res = 1; }
        else if (Q.ox != null) { const dx = s.px - Q.ox, dy = s.py - Q.oy; if (Math.hypot(dx, dy) > 42) { const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'); res = d === Q.dir ? 1 : -1; } }
        if (!res && Q.t > Q.win) res = -1;
        if (res === 1) { F.qte = null; F.qcd = rnd(.8, 1.6); F.burst = 0; F.kind = null; F.bt = rnd(.8, 1.4); F.prog = Math.min(1, F.prog + .06); F.T = Math.max(0, F.T - .25); pop(s, TQT('¡Bien!'), 180, 330, '#7FE3C8'); vib(30); SFX.nib(); }
        else if (res === -1) { F.qte = null; F.qcd = rnd(.8, 1.6); F.miss++; F.str *= 1.05; pop(s, '✕', 180, 330, '#FF7A59'); vib([80, 40, 80]); if (F.miss >= F.maxMiss) { lose(s, 'qte'); return; } } }
      let pull = F.str * (.45 + F.burst * .95 + (s.hook.f.st === 'zig' ? Math.sin(F.ph * 5) * .22 : 0)) * (1 - .55 * counter);
      if (F.kind === 'down') pull *= 1.25;
      if (F.jump > 0) { F.jump -= dt; pull *= 1.7; F.jy = F.jump > .2 && F.jump < .95 ? Math.sin((F.jump - .2) / .75 * Math.PI) * (.8 + lenM(s.hook.f, s.hook.kg)) : 0; if (F.jump < .25 && !F.spl) { F.spl = 1; splash(s, F.X, F.Z, 10, true); } } else { F.jy = 0; F.spl = 0; }
      pull = Math.max(.1, pull);
      if (reel) { F.T += (.24 + .8 * pull) * rod.tens * dt; F.prog += dt * (.5 / F.stam) * (1.15 - .55 * pull) * (F.kind === 'down' ? .45 : 1) * (1 + counter * .5); s.reelSpin += dt * 16; F.tick -= dt; if (F.tick <= 0) { F.tick = .08; SFX.tick(); } }
      else { F.T -= (.55 - .12 * pull) * dt; F.prog -= dt * .09 * pull / F.stam; }
      if (F.kind === 'run' && F.burst) { F.Z0 = Math.min(F.Z0 + dt * 3.5 * F.burst, 75); if (!reel) F.T = Math.max(F.T, .15); } // se lleva sedal
      F.T = clamp(F.T, 0, 1.05); F.prog = clamp(F.prog, 0, 1);
      if (F.T < .06) F.slack += dt; else F.slack = Math.max(0, F.slack - dt * 2);
      F.D = lerp(F.D, F.kind === 'down' ? 2.2 + F.sizeK * 2 : .45, dt * 1.2); // profundidad
      F.Z = lerp(F.Z0, 5.2, F.prog); { const nx = lerp(F.X, F.side * (1.5 + F.Z * .1) + Math.sin(F.ph * .7) * (.35 + F.Z * .02), dt * (F.burst ? 1.3 : .45)); const vx = (nx - F.X) / Math.max(dt, 1e-3); if (Math.abs(vx) > .08) F.dir = vx > 0 ? 1 : -1; F.X = nx; }
      if (F.burst && Math.random() < dt * 8) ring(s, F.X, F.Z, false);
      if (F.T > .9 && F.vt <= 0) { F.vt = .25; vib(18); }
      if (F.T >= 1) lose(s, 'snap'); else if (F.slack > 2.2) lose(s, 'slack'); else if (F.prog >= 1) caught(s);
    } else if (s.phase === 'lifted') { s.lift.t += dt; if (s.lift.t > 1.15) { s.phase = 'card'; if (s.card && s.card.big) grande(s); else SFX.win(); } }
    if (s.card && s.phase === 'card') s.card.t += dt;
  }

  // ------------------------------------------------------------------ mundo (con «zoom» de la vista)
  function world(ctx, s, v, C) {
    const x0 = v.x0 - 200, x1 = v.x1 + 200, y0 = v.y0 - 200;
    // cielo en 3 tonos
    ctx.fillStyle = vgrad(ctx, y0, HY, [[0, C.top], [.55, C.mid], [1, C.hor]]); ctx.fillRect(x0, y0, x1 - x0, HY - y0 + 1);
    const night = clamp((.6 - C.L) / .32, 0, 1);
    if (night > 0) { for (let i = 0; i < 90; i++) { const sx = (i * 97.3) % 420 - 30, sy = v.y0 + ((i * 53.7) % (HY - 50 - v.y0)); const tw = .5 + .5 * Math.sin(s.t * 2 + i * 1.7); ctx.fillStyle = `rgba(255,252,235,${night * (.25 + .55 * tw)})`; const r = i % 9 === 0 ? 1.6 : .9; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill(); } }
    // sol o luna
    const dayT = (s.tod + .03) / .8; let lx = null, lc = null;
    if (dayT >= 0 && dayT <= 1) { lx = lerp(-20, 380, dayT); const ly = HY - 12 - Math.sin(dayT * Math.PI) * 190, low = 1 - Math.sin(dayT * Math.PI);
      const sg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 110); sg.addColorStop(0, rgba(mixc('#FFF4D6', '#FFB070', low), .7)); sg.addColorStop(.25, rgba('#FFE6B0', .22)); sg.addColorStop(1, 'rgba(255,220,160,0)'); ctx.fillStyle = sg; ctx.fillRect(lx - 110, ly - 110, 220, 220);
      ctx.fillStyle = mixc('#FFFBEA', '#FFC27A', low); ctx.beginPath(); ctx.arc(lx, ly, 15, 0, 7); ctx.fill(); lc = mixc('#FFF1C9', '#FFB070', low); }
    else { const nt = clamp(((s.tod - .77 + 1) % 1) / .26, 0, 1); lx = lerp(20, 340, nt); const ly = HY - 30 - Math.sin(nt * Math.PI) * 160;
      const mg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 70); mg.addColorStop(0, 'rgba(225,232,255,.4)'); mg.addColorStop(1, 'rgba(225,232,255,0)'); ctx.fillStyle = mg; ctx.fillRect(lx - 70, ly - 70, 140, 140);
      ctx.fillStyle = '#F6F2E2'; ctx.beginPath(); ctx.arc(lx, ly, 11, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(200,196,180,.5)'; ctx.beginPath(); ctx.arc(lx - 3, ly - 2, 2.4, 0, 7); ctx.arc(lx + 3, ly + 3, 1.6, 0, 7); ctx.fill(); lc = '#DCE4FF'; }
    // nubes: siluetas únicas con degradado
    const ct = mixc('#FFFFFF', C.mid, .15), cb = mixc(C.hor, C.top, .35), ca = .55 + .4 * C.L;
    [[40, 80, 120, 26, 3], [210, 120, 90, 20, 7], [300, 60, 70, 16, 11], [120, 168, 150, 22, 5]].forEach(([cx, cy, w, h, sd], i) => { const x = ((cx + s.t * (1.5 + i * .4)) % 520) - 100; skyCloud(ctx, x, cy, w, h, sd, ct, cb, ca * (i === 3 ? .7 : 1)); });
    ctx.strokeStyle = rgba('#2A3350', .55); ctx.lineWidth = 1.3; for (const b of s.birds) { const w = Math.sin(b.ph) * 3; ctx.beginPath(); ctx.moveTo(b.x - 6, b.y - w); ctx.quadraticCurveTo(b.x - 3, b.y - 3, b.x, b.y); ctx.quadraticCurveTo(b.x + 3, b.y - 3, b.x + 6, b.y - w); ctx.stroke(); }
    // tierra lejana + reflejo
    land(ctx, s, C, v, false);
    // agua: degradado lejos → cerca
    const WT = { tropical: ['#5FD6D0', '#138C9A', .55], helado: ['#B9CFE2', '#2E5070', .4], pantano: ['#6F8A5A', '#21361F', .6], cascada: ['#86CBD9', '#1F5E70', .5], fiordo: ['#4F7F9E', '#14324A', .55], arrecife: ['#58E6E2', '#0E8FA8', .65],
      delta: ['#7FD0B8', '#1F6E62', .6], jardin: ['#A9DCC8', '#2E7A72', .6], altamar: ['#3E8FD0', '#0E3A78', .7], volcan: ['#8FE0D0', '#2A8A8E', .6], auroras: ['#7FA8C8', '#14304E', .55], abisal: ['#3A4E8E', '#0A1238', .72] }[s.place], wf = WT ? mixc(C.wf, shade(WT[0], C), WT[2]) : C.wf, wn = WT ? mixc(C.wn, shade(WT[1], C), WT[2]) : C.wn;
    ctx.fillStyle = vgrad(ctx, HY, v.y1 + 200, [[0, mixc(wf, C.hor, .35)], [.18, wf], [.6, mixc(wf, wn, .7)], [1, wn]]); ctx.fillRect(x0, HY, x1 - x0, v.y1 + 400 - HY);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, HY, x1 - x0, 400); ctx.clip(); ctx.translate(0, 2 * HY); ctx.scale(1, -1); ctx.globalAlpha = .28; land(ctx, s, C, v, true); ctx.restore(); ctx.globalAlpha = 1;
    ctx.fillStyle = vgrad(ctx, HY - 6, HY + 14, [[0, rgba(C.haze, 0)], [.5, rgba(C.haze, .55)], [1, rgba(C.haze, 0)]]); ctx.fillRect(x0, HY - 6, x1 - x0, 20); // bruma en el horizonte
    // reflejo del sol/luna: columna de destellos que se estrecha con la distancia
    if (lx != null) { for (let i = 0; i < 40; i++) { const Z = 300 / (1 + i * .35), p = proj((lx - CX) * Z / FOC, 0, Z), w = (3 + 26 / (1 + i * .15)) * (.6 + .4 * Math.sin(s.t * 3 + i * 2.1)); ctx.fillStyle = rgba(lc, (.55 - i * .011) * (.6 + .4 * C.L)); ctx.fillRect(lx - w / 2 + Math.sin(s.t * 1.7 + i * 1.3) * (2 + i * .3), p.y, w, Math.max(1, .9 + i * .05)); } }
    // ondas: rayitas que se hacen grandes al acercarse (perspectiva)
    for (let i = 0; i < 46; i++) { const Z = 4 + Math.pow(i / 45, 2.2) * 160, p = proj(0, 0, Z), al = clamp(.08 + (1 - Z / 170) * .22, 0, .32); ctx.strokeStyle = `rgba(255,255,255,${al})`; ctx.lineWidth = Math.max(.6, p.k * .012);
      const step = 260 / (1 + Z * .08) + 20, off = ((s.t * (s.place === 'rio' ? 1.6 : .35) * p.k) + i * 47) % step; ctx.beginPath(); for (let x = x0 - step + off; x < x1; x += step) { const L2 = Math.max(4, p.k * .5); ctx.moveTo(x, p.y); ctx.quadraticCurveTo(x + L2 / 2, p.y - p.k * .02, x + L2, p.y); } ctx.stroke(); }
    if (LAND2[s.place]) OVER2(ctx, s, C, v); else places(ctx, s, C, v);
    // sombras de peces bajo la superficie
    for (const sp of s.spots) { const a = clamp(Math.min(sp.t / 3, (sp.life + 3 - sp.t) / 3), 0, 1); if (a <= 0) continue; ctx.globalAlpha = a; for (const m of sp.m) { const X = sp.X + m.dx + Math.sin(m.ph * .3) * .5, Z = sp.Z + m.dz + Math.cos(m.ph * .25) * .4, q = proj(X, -.25, Z); ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, .3); drawFish(ctx, sp.f, 0, 0, Math.max(5, sp.len * q.k), (sp.vx + Math.cos(m.ph * .3) * .45 * m.v) >= 0 ? 1 : -1, m.ph, 'shadow'); ctx.restore(); } ctx.globalAlpha = 1; }
    for (const j of s.jumpers) { if (j.t > .55) continue; const u = j.t / .55, p = proj(j.X, Math.sin(u * Math.PI) * .45, j.Z), L2 = .35 * p.k; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(lerp(-.9, .9, u)); drawFish(ctx, j.f, 0, 0, L2, 1, 0, 'full'); ctx.restore(); }
    // anillos
    for (const r of s.rings) { const p = proj(r.X, 0, r.Z); ctx.strokeStyle = `rgba(255,255,255,${r.a})`; ctx.lineWidth = Math.max(.7, p.k * .012); ctx.beginPath(); ctx.ellipse(p.x, p.y, r.r * p.k, r.r * p.k * EYE / r.Z * 1.0 + .5, 0, 0, 7); ctx.stroke(); }
    // pez enganchado, corcho, salpicaduras
    if (s.hook && s.hook.f && s.bob && (s.phase === 'wait' || s.phase === 'bite') && s.hook.state !== 'none' && Math.hypot(s.hook.X - s.bob.X, s.hook.Z - s.bob.Z) < 5) { const h = s.hook, p = proj(h.X, -.2, h.Z); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, .3); drawFish(ctx, h.f, 0, 0, Math.max(10, lenM(h.f, h.kg) * p.k), s.bob && h.X < s.bob.X ? 1 : -1, s.t * 5, 'shadow'); ctx.restore(); }
    if (s.phase === 'fight') { const F = s.fight, f = s.hook.f, p = proj(F.X, F.jy, F.Z), L2 = Math.max(10, lenM(f, s.hook.kg) * p.k); if (F.jy > .05) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(-.5 + (1.1 - F.jump) * 1.1); drawFish(ctx, f, 0, 0, L2, 1, s.t * 14, 'full'); ctx.restore(); } else { const q = proj(F.X, -.25, F.Z); ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, .32); drawFish(ctx, f, 0, 0, L2, F.dir || (F.side >= 0 ? 1 : -1), s.t * (F.burst ? 14 : 6), 'shadow'); ctx.restore(); } if (F.burst) { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - L2 * .6, p.y + 1); ctx.lineTo(p.x, p.y - 1); ctx.lineTo(p.x + L2 * .6, p.y + 1); ctx.stroke(); } }
    if (s.phase === 'fly') { const c = s.cast, u = c.t / c.dur, Z = lerp(3.2, c.Z, easeOut(u)), Y = 2.4 + Math.sin(u * Math.PI) * (3 + c.p * 7) - u * 2.4, p = proj(c.X * u, Y, Z); s.flyP = p; bobber(ctx, p.x, p.y, p.k, 0); }
    if (s.bob && (s.phase === 'wait' || s.phase === 'bite')) { const b = s.bob, bob = Math.sin(s.t * 2.2) * .015, p = proj(b.X, bob - b.dip * .08, b.Z); bobber(ctx, p.x, p.y, p.k, b.dip); s.bobP = p; }
    ctx.fillStyle = 'rgba(255,255,255,.9)'; for (const q of s.parts) { const p = proj(q.X, q.Y, q.Z); ctx.globalAlpha = 1 - q.t / q.life; ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(.8, q.r * p.k), 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
  }
  function bobber(ctx, x, y, k, dip) {
    const r = Math.max(2.4, .06 * k); ctx.save(); ctx.translate(x, y); if (dip > .9) ctx.globalAlpha = .55;
    ctx.fillStyle = vgrad(ctx, -r, r, [[0, '#FFFFFF'], [1, '#D9DEE6']]); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.1, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = vgrad(ctx, -r, 0, [[0, '#FF8A63'], [1, '#E8433A']]); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 1.2, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-r * .18, -r * 2.4, r * .36, r * 1.3);
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-r * .35, -r * .5, r * .25, r * .35, -.4, 0, 7); ctx.fill();
    ctx.restore();
  }
  function hills(ctx, x0, x1, base, amp, f, ph, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0, HY + 1); for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, base - amp * (.6 + .4 * Math.sin(x * f + ph)) - amp * .3 * Math.sin(x * f * 2.3 + ph * 2)); ctx.lineTo(x1, HY + 1); ctx.closePath(); ctx.fill(); }
  function pine(ctx, x, y, h, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + h * .26, y - h * .42); ctx.lineTo(x + h * .15, y - h * .44); ctx.lineTo(x + h * .34, y); ctx.lineTo(x - h * .34, y); ctx.lineTo(x - h * .15, y - h * .44); ctx.lineTo(x - h * .26, y - h * .42); ctx.closePath(); ctx.fill(); }
  // ---- paisaje con textura: crestas con ruido, sombra de ladera y nieve; árboles con volumen (lado con luz y lado en sombra)
  function n1(x) { const i = Math.floor(x), f = x - i, h = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }; const u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; }
  // MONTAÑAS bien hechas: silueta con ruido fractal (más quebrada arriba), luz desde la izquierda según la pendiente de cada columna
  // (la ladera que baja hacia la derecha queda en sombra), barrancos, y NIEVE que sigue la silueta: empieza en la cresta y baja hasta una
  // cota irregular, con lenguas por los barrancos; azulada en la sombra. Se pinta una vez en un lienzo aparte y se reutiliza.
  const RIDGE_CACHE = {};
  function ridge(ctx, x0, x1, base, peaks, rough, top, bot, snow, seed, C) {
    const hmax = Math.max(...peaks.map((q) => q[1])), L = clamp(C.L, 0, 1), key = [x0, x1, base, seed, top, bot, snow, Math.round(L * 20)].join('|');
    let E = RIDGE_CACHE[seed]; if (!E || E.key !== key) {
      const W = Math.ceil(x1 - x0) + 4, Hh = Math.ceil(hmax + rough + 12), cv = root.document.createElement('canvas'); cv.width = W * 2; cv.height = Hh * 2; const g = cv.getContext('2d'); g.scale(2, 2);
      const sm = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return lerp(a, b, h) + k * h * (1 - h); }; // máximo suave: los picos se funden sin «pinchos»
      const Hf = (x) => { let h = 0; for (const [px, ph, pw] of peaks) { const d = Math.abs(x - px) / pw; h = sm(h, ph * Math.max(0, 1 - d) ** 1.15, 10); }
        const k = h / hmax; return Math.max(0, h + ((n1(x * .045 + seed) - .5) * rough + (n1(x * .13 + seed * 2) - .5) * rough * .45 + (n1(x * .3 + seed * 3) - .5) * rough * .12) * (.35 + .65 * k)); };
      const hs = []; for (let x = 0; x <= W; x++) hs.push(Hf(x0 + x)); const Y = (i) => Hh - 6 - hs[clamp(i, 0, W)];
      // cuerpo con degradado (aire arriba → base)
      g.beginPath(); g.moveTo(0, Hh); for (let i = 0; i <= W; i++) g.lineTo(i, Y(i)); g.lineTo(W, Hh); g.closePath(); const gr = g.createLinearGradient(0, Hh - 6 - hmax, 0, Hh); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fill(); g.save(); g.clip();
      // luz/sombra por pendiente: columnas de 1 px con sombra que se difumina hacia abajo
      for (let i = 0; i < W; i++) { const sl = (hs[Math.min(W, i + 8)] - hs[Math.max(0, i - 8)]) / 16, sh = clamp(-sl * 2.2, 0, 1), li = clamp(sl * 2.2, 0, 1), y = Y(i), hh = hs[i];
        if (sh > .02) { const gg = g.createLinearGradient(0, y, 0, y + hh * .9); gg.addColorStop(0, `rgba(25,35,70,${.26 * sh})`); gg.addColorStop(1, 'rgba(25,35,70,0)'); g.fillStyle = gg; g.fillRect(i, y, 1, hh * .9); }
        if (li > .02) { g.fillStyle = `rgba(255,250,235,${.1 * li * (.4 + .6 * L)})`; g.fillRect(i, y, 1, hh * .5); } }
      // barrancos: vetas finas que bajan desde la cresta
      for (let k = 0; k < Math.round(W / 9); k++) { const i = Math.floor(n1(k * 2.9 + seed * 5) * W), hh = hs[i]; if (hh < hmax * .25) continue; let x = i, y = Y(i) + 2; g.strokeStyle = 'rgba(30,40,75,.13)'; g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (n1(k * 7 + j) - .5) * 4 + .6; y += hh * .09; g.lineTo(x, y); } g.stroke(); }
      // nieve que sigue la silueta
      if (snow) { const sLit = mixc(mixc('#FFFFFF', C.hor, .12), '#6F7FA8', (1 - L) * .75), sDark = mixc(mixc('#C8D5EC', C.hor, .1), '#56658E', (1 - L) * .75); for (let i = 0; i < W; i++) { const hh = hs[i], tg = n1((x0 + i) * .05 + seed * 6), line = hmax * snow * (1 + (n1((x0 + i) * .025 + seed * 4) - .5) * .28) - clamp((tg - .55) / .4, 0, 1) ** 2 * hmax * .2; if (hh <= line) continue;
          const sl = (hs[Math.min(W, i + 8)] - hs[Math.max(0, i - 8)]) / 16, sh = clamp(-sl * 2.2, 0, 1), y = Y(i);
          g.fillStyle = sh > .25 ? sDark : sLit; g.fillRect(i, y - .5, 1, hh - line + .5);
          if (sh > .25) { g.fillStyle = 'rgba(120,140,190,.12)'; g.fillRect(i, y, 1, (hh - line) * .7); } }
      }
      // bruma al pie
      const hz = g.createLinearGradient(0, Hh - 6 - hmax * .35, 0, Hh); hz.addColorStop(0, rgba(C.hor, 0)); hz.addColorStop(1, rgba(C.hor, .35)); g.fillStyle = hz; g.fillRect(0, 0, W, Hh); g.restore();
      E = RIDGE_CACHE[seed] = { key, cv, W, Hh };
    }
    ctx.drawImage(E.cv, x0, base + 6 - E.Hh, E.W, E.Hh);
  }
  function pineT(ctx, x, y, h, lit, dark, snowK) { // pino con lado de luz y lado de sombra; nieve distinta en cada uno
    const w = h * .34; ctx.fillStyle = dark; ctx.beginPath(); ctx.moveTo(x, y - h); for (let k = 0; k < 3; k++) { const yy = y - h + h * (k + 1) / 3; ctx.lineTo(x + w * (k + 1) / 3 + 1, yy); ctx.lineTo(x + w * (k + .4) / 3, yy - 1); } ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lit; ctx.beginPath(); ctx.moveTo(x, y - h); for (let k = 0; k < 3; k++) { const yy = y - h + h * (k + 1) / 3; ctx.lineTo(x - w * (k + 1) / 3 - 1, yy); ctx.lineTo(x - w * (k + .4) / 3, yy - 1); } ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    if (snowK) { ctx.fillStyle = 'rgba(255,255,255,.92)'; for (let k = 0; k < 3; k++) { if (n1(x * .9 + k * 7) > snowK) continue; const yy = y - h + h * k / 3, ww = w * (k + 1) / 3; ctx.beginPath(); ctx.moveTo(x, yy + 1); ctx.lineTo(x - ww * .8, yy + h / 3 * .85); ctx.quadraticCurveTo(x, yy + h / 3 * .55, x + ww * .7, yy + h / 3 * .8); ctx.closePath(); ctx.fill(); } }
  }
  function crown(ctx, x, y, rx, ry, lit, dark, seed) { // copa de árbol con bultos (una sola forma) y luz de arriba-izquierda
    ctx.beginPath(); const n = 9; for (let k = 0; k <= n; k++) { const a = Math.PI * 2 * k / n, r = 1 + (n1(k * 2.3 + seed) - .5) * .35, xx = x + Math.cos(a) * rx * r, yy = y + Math.sin(a) * ry * r; if (!k) ctx.moveTo(xx, yy); else { const am = a - Math.PI / n, rm = 1.12 + (n1(k * 3.1 + seed) - .5) * .3; ctx.quadraticCurveTo(x + Math.cos(am) * rx * rm, y + Math.sin(am) * ry * rm, xx, yy); } } ctx.closePath();
    const g = ctx.createRadialGradient(x - rx * .4, y - ry * .5, 1, x, y, Math.max(rx, ry) * 1.2); g.addColorStop(0, lit); g.addColorStop(1, dark); ctx.fillStyle = g; ctx.fill();
  }
  function palmT(ctx, x, y, h, dir, lit, dark, trunk) {
    const tx = x + dir * h * .22, ty = y - h; ctx.strokeStyle = trunk; ctx.lineWidth = Math.max(1.5, h * .06); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dir * h * .02, y - h * .55, tx, ty); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = .8; for (let k = 1; k < 8; k++) { const u = k / 8, px = lerp(x, tx, u * u * .9 + u * .1), py = lerp(y, ty, u); ctx.beginPath(); ctx.moveTo(px - h * .03, py); ctx.lineTo(px + h * .03, py - 1); ctx.stroke(); }
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * .5 + dir * .15, L = h * (.45 + (k % 2) * .12), ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .55 + L * .35;
      ctx.fillStyle = k % 2 ? dark : lit; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * L * .55, ty + Math.sin(a) * L * .5 - L * .18, ex, ey); ctx.quadraticCurveTo(tx + Math.cos(a) * L * .45, ty + Math.sin(a) * L * .3 + L * .05, tx, ty + 1); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(a) * L * .5, ty + Math.sin(a) * L * .4 - L * .08, ex, ey); ctx.stroke(); }
    ctx.fillStyle = '#6B4A2E'; ctx.beginPath(); ctx.arc(tx - 1.5, ty + 2, h * .03, 0, 7); ctx.arc(tx + 2, ty + 2.5, h * .028, 0, 7); ctx.fill();
  }
  function willow(ctx, x, y, h, lit, dark, t) { // sauce llorón: tronco, copa en cúpula y ramas que cuelgan (se reconoce)
    ctx.strokeStyle = dark; ctx.lineWidth = h * .07; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - h * .05, y - h * .4, x + h * .03, y - h * .62); ctx.stroke();
    crown(ctx, x, y - h * .74, h * .3, h * .2, lit, dark, x);
    ctx.lineWidth = Math.max(.8, h * .022); for (let k = -8; k <= 8; k++) { const sx = x + k * h * .045, sy = y - h * .7 + Math.abs(k) * h * .012, ln = h * (.5 + .25 * n1(k * 3 + x)); const g = ctx.createLinearGradient(0, sy, 0, sy + ln); g.addColorStop(0, lit); g.addColorStop(1, rgba(dark, .1)); ctx.strokeStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + Math.sin(t * .8 + k) * 2 + k * .6, sy + ln * .5, sx + Math.sin(t * .8 + k + .7) * 3 + k * 1.2, sy + ln); ctx.stroke(); }
  }
  // ================= V10 · LOS SEIS PAISAJES NUEVOS =================
  // LAND2 = la tierra lejana (se refleja en el agua) · OVER2 = lo que hay sobre el agua · FRONT2 = lo de muy cerca.
  // Cada uno se reconoce de un vistazo: manglar con flamencos, jardín con puente rojo, barco en alta mar, volcán, auroras y fosa.
  const nightK = (C) => clamp((.62 - C.L) / .34, 0, 1);
  function poly(ctx, col, p) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
  function halo(ctx, x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  function mangle(ctx, x, y, h, lit, dark, root, t) { // mangle: raíces en arco que entran en el agua y copa ancha en capas
    ctx.strokeStyle = root; ctx.lineCap = 'round'; for (let k = -4; k <= 4; k++) { ctx.lineWidth = Math.max(1, h * (.034 - Math.abs(k) * .003)); ctx.beginPath(); ctx.moveTo(x + k * h * .015, y - h * .36); ctx.quadraticCurveTo(x + k * h * .1, y - h * (.3 - Math.abs(k) * .012), x + k * h * .115, y + 1); ctx.stroke(); }
    ctx.lineWidth = h * .055; ctx.beginPath(); ctx.moveTo(x, y - h * .32); ctx.quadraticCurveTo(x + h * .03, y - h * .5, x - h * .01, y - h * .66); ctx.stroke(); ctx.lineWidth = h * .03; for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y - h * .46); ctx.quadraticCurveTo(x + d * h * .12, y - h * .52, x + d * h * .24, y - h * .64); ctx.stroke(); }
    const sw = Math.sin(t * .7 + x) * .8; crown(ctx, x - h * .27 + sw, y - h * .66, h * .2, h * .12, lit, dark, x); crown(ctx, x + h * .27 + sw, y - h * .68, h * .2, h * .125, lit, dark, x + 3); crown(ctx, x + sw, y - h * .82, h * .27, h * .19, lit, dark, x + 7); }
  function flamenco(ctx, x, y, h, col, leg, d, t) { ctx.strokeStyle = leg; ctx.lineWidth = Math.max(.8, h * .035); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h * .45); ctx.moveTo(x + d * h * .05, y - h * .42); ctx.lineTo(x + d * h * .12, y - h * .22); ctx.lineTo(x + d * h * .02, y - h * .18); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y - h * .54, h * .17, h * .1, -.15 * d, 0, 7); ctx.fill(); ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = h * .055; const n = Math.sin(t * .8 + x) * h * .02; ctx.beginPath(); ctx.moveTo(x + d * h * .13, y - h * .58); ctx.bezierCurveTo(x + d * h * .32, y - h * .62, x + d * h * .06, y - h * .84, x + d * h * .2, y - h * .96 + n); ctx.stroke(); ctx.beginPath(); ctx.arc(x + d * h * .22, y - h * .96 + n, h * .045, 0, 7); ctx.fill(); ctx.fillStyle = '#2E3540'; ctx.beginPath(); ctx.moveTo(x + d * h * .25, y - h * .98 + n); ctx.quadraticCurveTo(x + d * h * .34, y - h * .96 + n, x + d * h * .29, y - h * .86 + n); ctx.lineTo(x + d * h * .24, y - h * .92 + n); ctx.fill(); }
  function pagoda(ctx, x, y, h, A) { const n = 3; for (let k = 0; k < n; k++) { const w = h * (.42 - k * .09), y1 = y - k * h * .27; ctx.fillStyle = A('#F4E9D8'); ctx.fillRect(x - w * .34, y1 - h * .19, w * .68, h * .19); ctx.fillStyle = A('#C2452E'); for (const d of [-.32, 0, .27]) ctx.fillRect(x + w * d, y1 - h * .19, w * .06, h * .19); ctx.fillStyle = A('#3E4A5E'); ctx.beginPath(); ctx.moveTo(x - w * .74, y1 - h * .155); ctx.quadraticCurveTo(x - w * .4, y1 - h * .19, x - w * .26, y1 - h * .275); ctx.lineTo(x + w * .26, y1 - h * .275); ctx.quadraticCurveTo(x + w * .4, y1 - h * .19, x + w * .74, y1 - h * .155); ctx.quadraticCurveTo(x, y1 - h * .205, x - w * .74, y1 - h * .155); ctx.fill(); } ctx.strokeStyle = A('#D9A12E'); ctx.lineWidth = Math.max(1, h * .02); ctx.beginPath(); ctx.moveTo(x, y - h * .81); ctx.lineTo(x, y - h); ctx.stroke(); }
  function puente(ctx, x0, x1, y, hh, A) { const P = (u) => [lerp(x0, x1, u), y - Math.sin(u * Math.PI) * hh]; ctx.strokeStyle = A('#8E2E20'); ctx.lineWidth = 2; for (const u of [.2, .4, .6, .8]) { const [px, py] = P(u); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, y + 2); ctx.stroke(); } const arc = (dy, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i <= 20; i++) { const [px, py] = P(i / 20); i ? ctx.lineTo(px, py + dy) : ctx.moveTo(px, py + dy); } ctx.stroke(); }; arc(1, 4, A('#C23A26')); arc(-1.4, 1.4, A('#E8705A')); arc(-10, 1.8, A('#D2452E')); ctx.strokeStyle = A('#D2452E'); ctx.lineWidth = 1.4; for (let i = 0; i <= 12; i++) { const [px, py] = P(i / 12); ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 11); ctx.stroke(); } ctx.fillStyle = A('#F2C14E'); for (const u of [0, .33, .67, 1]) { const [px, py] = P(u); ctx.beginPath(); ctx.arc(px, py - 12, 1.7, 0, 7); ctx.fill(); } }
  function cumulo(ctx, x, y, w, h, top, bot, sd) { skyCloud(ctx, x, y, w, h, sd, top, bot, .92); }
  const LAND2 = {
    delta(ctx, s, C, refl, x0, x1, atm) {
      ridge(ctx, x0, x1, HY - 2, [[40, 26, 160], [230, 34, 150], [400, 24, 140]], 6, atm('#7FB08A', .4), atm('#9CC49A', .5), 0, 41, C);
      for (let k = -8; k < 40; k++) { const x = k * 13 + n1(k * 1.7) * 7; crown(ctx, x, HY - 9 - n1(k * 2.1) * 4, 9 + n1(k) * 4, 8 + n1(k * 3) * 3, atm('#8FC47E', .32), atm('#4E8A5E', .34), k); }
      ctx.fillStyle = vgrad(ctx, HY - 4, HY + 1, [[0, atm('#E9D9A8', .15)], [1, atm('#CDB882', .2)]]); ctx.beginPath(); ctx.moveTo(130, HY + 1); ctx.quadraticCurveTo(190, HY - 4, 262, HY + 1); ctx.fill();
      for (const [x, h] of [[-78, 104], [-22, 92], [30, 82], [78, 62], [112, 46], [268, 48], [304, 66], [352, 86], [412, 98], [470, 104]]) mangle(ctx, x, HY + 1, h, atm('#6FB866', .1), atm('#2F6E4A', .12), atm('#7A5A44', .14), s.t);
      for (const [x, h, d] of [[150, 15, 1], [163, 18, -1], [180, 14, 1], [206, 19, 1], [222, 15, -1], [237, 17, -1]]) flamenco(ctx, x, HY, h, atm('#FF8FA8', .06), atm('#D96A84', .1), d, s.t);
    },
    jardin(ctx, s, C, refl, x0, x1, atm) {
      const A = (c) => atm(c, .08);
      ridge(ctx, x0, x1, HY - 6, [[238, 122, 150]], 5, atm('#8FA0CC', .42), atm('#B9C6E2', .55), .62, 43, C);
      ridge(ctx, x0, x1, HY - 3, [[10, 44, 130], [150, 34, 120], [330, 46, 130]], 7, atm('#8FBF98', .3), atm('#A9CFA6', .36), 0, 44, C);
      for (let k = -7; k < 34; k++) { const x = k * 15 + n1(k * 1.9) * 7, r = 9 + n1(k * 1.3) * 5, c = k % 4; crown(ctx, x, HY - 11 - n1(k * 2.7) * 5, r, r * .84, atm(c === 1 ? '#8FC47E' : c === 3 ? '#F2A06A' : '#FFC4D8', .14), atm(c === 1 ? '#4F8F5A' : c === 3 ? '#C9643E' : '#E889AE', .16), k); }
      pagoda(ctx, 82, HY - 6, 78, A); 
      for (const [x, h] of [[26, 66], [132, 50], [330, 60], [392, 74], [-44, 74]]) { ctx.strokeStyle = A('#6B4A3E'); ctx.lineCap = 'round'; ctx.lineWidth = h * .07; ctx.beginPath(); ctx.moveTo(x, HY + 1); ctx.quadraticCurveTo(x - h * .06, HY - h * .3, x + h * .05, HY - h * .55); ctx.stroke(); for (const [a, b, q] of [[-.26, .62, .22], [.27, .6, .21], [0, .84, .28], [.08, .62, .2]]) crown(ctx, x + a * h, HY - b * h, q * h, q * h * .72, A('#FFD3E2'), A('#EE8FB4'), x + a * 9); }
      puente(ctx, 176, 296, HY + 1, 20, A);
      for (const x of [158, 312]) { ctx.fillStyle = A('#A9ABB0'); ctx.fillRect(x - 2, HY - 13, 4, 13); ctx.fillRect(x - 5, HY - 2, 10, 3); ctx.fillRect(x - 5, HY - 20, 10, 7); ctx.fillStyle = mixc('#FFE9A8', '#FFC24A', nightK(C)); ctx.fillRect(x - 3, HY - 18.5, 6, 4.4); poly(ctx, A('#8E9096'), [x - 8, HY - 20, x, HY - 26, x + 8, HY - 20]); if (C.L < .6 && !refl) halo(ctx, x, HY - 16, 18, '#FFD27A', .6); }
      ctx.fillStyle = vgrad(ctx, HY - 3, HY + 2, [[0, A('#A9C98A')], [1, A('#6E9A5E')]]); for (const [a, b] of [[x0, 178], [294, x1]]) ctx.fillRect(a, HY - 2.4, b - a, 4);
    },
    altamar(ctx, s, C, refl, x0, x1, atm) {
      const top = mixc('#FFFFFF', C.mid, .12), bot = mixc(C.hor, C.top, .3);
      if (!refl) for (const [x, y, w, h, sd] of [[-60, 40, 120, 26, 3], [6, 58, 96, 24, 6], [196, 46, 130, 28, 8], [250, 66, 88, 24, 4], [-90, 16, 190, 30, 5], [70, 14, 170, 26, 9], [210, 18, 200, 32, 11], [380, 16, 150, 28, 2]]) cumulo(ctx, x, HY - y + 14, w, h, top, bot, sd);
      poly(ctx, atm('#6E8AA8', .5), [262, HY + 1, 276, HY - 7, 288, HY - 14, 298, HY - 9, 312, HY - 12, 330, HY + 1]);
      const bx = ((s.t * 1.6 + 218) % 560) - 90, by = HY - 1; ctx.fillStyle = atm('#7A4E34', .12); ctx.beginPath(); ctx.moveTo(bx - 25, by - 8); ctx.lineTo(bx + 25, by - 9); ctx.quadraticCurveTo(bx + 20, by + 2, bx + 12, by + 2); ctx.lineTo(bx - 17, by + 2); ctx.fill(); ctx.strokeStyle = atm('#5A3E2A', .12); ctx.lineWidth = 1.6; for (const [dx, h] of [[-13, 36], [2, 44], [15, 33]]) { ctx.beginPath(); ctx.moveTo(bx + dx, by - 8); ctx.lineTo(bx + dx, by - h); ctx.stroke(); for (let k = 0; k < 3; k++) { const yy = by - h + 3 + k * (h - 13) / 3, w = 5 + k * 1.3; ctx.fillStyle = atm('#FFFDF2', .08); ctx.beginPath(); ctx.moveTo(bx + dx - w, yy); ctx.lineTo(bx + dx + w, yy); ctx.quadraticCurveTo(bx + dx + w + 3, yy + 5, bx + dx + w, yy + (h - 15) / 3); ctx.lineTo(bx + dx - w, yy + (h - 15) / 3); ctx.quadraticCurveTo(bx + dx - w + 3, yy + 5, bx + dx - w, yy); ctx.fill(); } }
    },
    volcan(ctx, s, C, refl, x0, x1, atm) {
      const nk = nightK(C), cx = 212, cy = HY - 142;
      ridge(ctx, x0, x1, HY - 4, [[-20, 72, 130], [90, 58, 110], [350, 66, 120], [440, 78, 110]], 10, atm('#6E8A74', .28), atm('#86A284', .34), 0, 47, C);
      if (!refl) for (let i = 0; i < 9; i++) { const u = (s.t * .045 + i / 9) % 1, r = 9 + u * 30; ctx.globalAlpha = Math.min(1, u * 5) * (1 - u) * .75; ell(ctx, cx + Math.sin(u * 5 + i) * 6 + u * 46, cy - 4 - u * 96, r, r * .74, mixc(mixc('#F4F1EE', '#8E8A92', .3 + u * .2), '#FF9A5A', nk * .5 * (1 - u))); ctx.globalAlpha = 1; }
      ctx.fillStyle = vgrad(ctx, cy, HY, [[0, atm('#6E5A58', .1)], [.55, atm('#7A6A62', .16)], [1, atm('#6E8468', .22)]]); ctx.beginPath(); ctx.moveTo(cx - 162, HY + 1); ctx.quadraticCurveTo(cx - 62, HY - 34, cx - 25, cy); ctx.quadraticCurveTo(cx - 12, cy + 8, cx - 3, cy + 5); ctx.quadraticCurveTo(cx + 10, cy + 10, cx + 24, cy - 3); ctx.quadraticCurveTo(cx + 66, HY - 38, cx + 172, HY + 1); ctx.fill();
      ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(30,20,40,.18)'; ctx.beginPath(); ctx.moveTo(cx + 24, cy - 6); ctx.quadraticCurveTo(cx + 4, HY - 60, cx + 40, HY + 1); ctx.lineTo(cx + 190, HY + 1); ctx.lineTo(cx + 190, cy - 6); ctx.fill(); ctx.strokeStyle = 'rgba(40,28,44,.16)'; ctx.lineWidth = 1.4; for (let i = 0; i < 17; i++) { const u = (i / 16 - .5) * 2; ctx.beginPath(); ctx.moveTo(cx + u * 23, cy + 6); ctx.quadraticCurveTo(cx + u * 44, HY - 70, cx + u * 150 + Math.sin(i * 3) * 9, HY + 2); ctx.stroke(); }
      const lv = (p, w) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (const [ww, c] of [[w * 2.1, rgba('#FF6A2A', .22 + nk * .3)], [w, '#F2592A'], [w * .4, '#FFD45C']]) { ctx.strokeStyle = c; ctx.lineWidth = ww; ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) ctx.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); ctx.stroke(); } }; lv([cx - 8, cy + 6, cx - 16, cy + 36, cx - 8, cy + 58, cx - 2, cy + 78, cx - 22, cy + 104], 3.4); lv([cx + 9, cy + 6, cx + 22, cy + 30, cx + 18, cy + 50, cx + 14, cy + 64, cx + 30, cy + 78], 2.6); ctx.restore();
      ell(ctx, cx - 1, cy + 3, 22, 3.6, '#F2592A'); ell(ctx, cx - 1, cy + 3, 13, 2, '#FFD45C'); halo(ctx, cx, cy, 46 + nk * 34, '#FF7A3A', .28 + nk * .42);
      if (!refl) for (let i = 0; i < 7; i++) { const u = (s.t * .5 + i / 7) % 1, a = (i - 3) * .24; ctx.fillStyle = rgba('#FFB04A', (1 - u)); ctx.beginPath(); ctx.arc(cx + Math.sin(a) * u * 70, cy - Math.sin(u * Math.PI) * 40 + u * 16, 1.8, 0, 7); ctx.fill(); }
      ctx.fillStyle = vgrad(ctx, HY - 5, HY + 1, [[0, atm('#5A5058', .12)], [1, atm('#3E3842', .14)]]); ctx.beginPath(); ctx.moveTo(x0, HY + 1); for (let x = x0; x <= x1; x += 12) ctx.lineTo(x, HY - 3 - n1(x * .06) * 4); ctx.lineTo(x1, HY + 1); ctx.fill();
      for (const [x, h, d] of [[6, 46, 1], [30, 36, -1], [-34, 52, 1], [66, 30, 1], [328, 34, -1], [352, 48, -1], [386, 40, 1], [430, 52, -1]]) palmT(ctx, x, HY, h, d, atm('#6FBE6A', .08), atm('#2F7A4A', .1), atm('#7A5A40', .1));
    },
    auroras(ctx, s, C, refl, x0, x1, atm) {
      const nk = Math.max(nightK(C), clamp((.8 - C.L) / .5, 0, .45));
      if (nk > .02) { ctx.save(); ctx.globalCompositeOperation = 'screen'; for (const [base, amp, c1, c2, sp, ph] of [[HY - 78, 26, '#4AF0A8', '#2AB8C8', .16, 0], [HY - 116, 22, '#7AF0C0', '#8A6AF0', .12, 2.2], [HY - 58, 18, '#58E8D0', '#E86AC8', .2, 4]]) { for (let x = x0; x < x1; x += 6) { const w = Math.sin(x * .013 + s.t * sp + ph) * amp + Math.sin(x * .031 + s.t * sp * 1.7 + ph) * amp * .4, yb = base + w, h = 62 + Math.sin(x * .05 + s.t * .5 + ph) * 18 + n1(x * .09 + s.t * .3) * 26, a = nk * (.3 + .3 * n1(x * .04 + s.t * .22 + ph)); const g = ctx.createLinearGradient(0, yb, 0, yb - h); g.addColorStop(0, rgba(c1, 0)); g.addColorStop(.12, rgba(c1, a)); g.addColorStop(.55, rgba(c2, a * .5)); g.addColorStop(1, rgba(c2, 0)); ctx.fillStyle = g; ctx.fillRect(x, yb - h, 6.6, h); } } ctx.restore(); }
      ridge(ctx, x0, x1, HY - 5, [[-10, 74, 120], [96, 92, 110], [216, 68, 120], [338, 104, 120], [440, 80, 110]], 13, atm('#7E92B8', .28), atm('#A6B6D2', .4), .3, 51, C);
      ridge(ctx, x0, x1, HY - 2, [[40, 24, 120], [190, 18, 130], [330, 26, 120]], 5, atm('#DDE6F2', .15), atm('#F2F6FB', .12), 0, 52, C);
      for (let k = -9; k < 54; k++) { const x = k * 8 + n1(k * 1.4) * 5; if (x > 246 && x < 306) continue; const h = 14 + n1(k * 2.3) * 18; pineT(ctx, x, HY + 1, h, atm('#4E7A72', .1), atm('#274A4A', .1), .35 + n1(k * 4.2) * .6); }
      const A = (c) => atm(c, .06); ctx.fillStyle = A('#A8402E'); ctx.fillRect(260, HY - 16, 28, 15); ctx.strokeStyle = 'rgba(60,20,16,.35)'; ctx.lineWidth = .8; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(260, HY - 16 + i * 3); ctx.lineTo(288, HY - 16 + i * 3); ctx.stroke(); } poly(ctx, A('#F4F8FC'), [255, HY - 15, 274, HY - 30, 293, HY - 15]); poly(ctx, A('#7E3626'), [262, HY - 15, 274, HY - 24.5, 286, HY - 15]); ctx.fillStyle = A('#5E5A60'); ctx.fillRect(281, HY - 32, 4, 9); ctx.fillStyle = '#FFE08A'; ctx.fillRect(264, HY - 12, 6, 6); ctx.fillRect(278, HY - 12, 6, 6); ctx.fillStyle = A('#5E2A1E'); ctx.fillRect(271.5, HY - 11, 5, 10);
      if (!refl) { if (C.L < .75) halo(ctx, 273, HY - 9, 30, '#FFD27A', .5); for (let i = 0; i < 4; i++) { const u = (s.t * .12 + i / 4) % 1; ell(ctx, 283 + Math.sin(u * 6) * 3 + u * 9, HY - 34 - u * 30, 2.4 + u * 6, 2 + u * 4, `rgba(240,245,252,${.6 * (1 - u)})`); } for (const [x, d] of [[126, 1], [146, 1], [172, -1]]) { const B = A('#8A6A52'); ctx.fillStyle = B; ctx.beginPath(); ctx.ellipse(x, HY - 7, 6, 3, 0, 0, 7); ctx.ellipse(x + d * 7, HY - 11, 2.6, 1.9, .4 * d, 0, 7); ctx.fill(); ctx.strokeStyle = B; ctx.lineWidth = 1.1; ctx.beginPath(); for (const q of [-4, -2.4, 2.4, 4]) { ctx.moveTo(x + q, HY - 5); ctx.lineTo(x + q, HY); } ctx.moveTo(x + d * 4, HY - 8); ctx.lineTo(x + d * 6, HY - 11); ctx.moveTo(x + d * 6, HY - 12); ctx.quadraticCurveTo(x + d * 3, HY - 17, x + d * 6, HY - 20); ctx.moveTo(x + d * 4.4, HY - 16); ctx.lineTo(x + d * 8, HY - 18); ctx.stroke(); } }
    },
    abisal(ctx, s, C, refl, x0, x1, atm) {
      const nk = nightK(C);
      if (!refl) for (const [x, w, h, sd] of [[-90, 170, 30, 4], [90, 190, 26, 9], [290, 180, 34, 6]]) cumulo(ctx, x, HY - 22, w, h, mixc('#E6E6F4', C.mid, .4), mixc(C.hor, C.top, .5), sd);
      const roca = (p, a, b, sd) => { let y0 = 1e9; for (let i = 1; i < p.length; i += 2) y0 = Math.min(y0, p[i]); ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fillStyle = vgrad(ctx, y0, HY, [[0, a], [1, b]]); ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(20,16,50,.2)'; ctx.lineWidth = 1.3; for (let i = 0; i < 22; i++) { const x = p[0] + (i - 2) * 8 + n1(i * 2 + sd) * 5; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + n1(i + sd) * 5 - 2, HY + 2); ctx.stroke(); } ctx.fillStyle = 'rgba(255,240,255,.12)'; for (let i = 0; i < 9; i++) ctx.fillRect(p[0] + i * 17 + n1(i + sd) * 6, y0, 4, 200); ctx.restore(); };
      const a1 = atm('#6E6A9E', .3), b1 = atm('#8A86B4', .4), a2 = atm('#4A4678', .1), b2 = atm('#5E5A8E', .16);
      roca([148, HY + 1, 154, HY - 44, 162, HY - 56, 172, HY - 52, 178, HY - 22, 184, HY + 1], a1, b1, 1); roca([232, HY + 1, 236, HY - 30, 243, HY - 38, 252, HY - 32, 256, HY + 1], a1, b1, 2);
      // arco de roca a la izquierda y agujas a la derecha
      roca([-60, HY + 1, -52, HY - 98, -30, HY - 118, 8, HY - 124, 46, HY - 116, 78, HY - 104, 96, HY - 84, 104, HY - 42, 110, HY + 1, 82, HY + 1, 76, HY - 40, 66, HY - 66, 48, HY - 78, 30, HY - 70, 20, HY - 42, 16, HY + 1], a2, b2, 3);
      roca([286, HY + 1, 292, HY - 66, 302, HY - 104, 311, HY - 116, 321, HY - 98, 330, HY - 48, 338, HY + 1], a2, b2, 4); roca([342, HY + 1, 348, HY - 84, 362, HY - 142, 376, HY - 150, 392, HY - 128, 410, HY - 60, 424, HY + 1], a2, b2, 5);
      for (const [x, y, r] of [[8, HY - 124, 11], [40, HY - 117, 8], [311, HY - 114, 6], [374, HY - 149, 9]]) crown(ctx, x, y, r, r * .5, atm('#7FC0A0', .1), atm('#3E7A70', .12), x);
      if (nk > .05) for (const [x, y, c] of [[-20, HY - 60, '#59F0E0'], [92, HY - 30, '#8A8AFF'], [306, HY - 40, '#59F0E0'], [366, HY - 70, '#B07AFF'], [388, HY - 22, '#59F0E0'], [34, HY - 96, '#8A8AFF']]) { const q = .6 + .4 * Math.sin(s.t * 1.4 + x); halo(ctx, x, y, 15, c, .55 * nk * q); poly(ctx, rgba(mixc(c, '#FFFFFF', .3), .9 * nk), [x - 3, y + 3, x - 4, y - 2, x, y - 7, x + 4, y - 2, x + 3, y + 3]); }
      if (!refl) for (const [x, w] of [[6, 14], [96, 12], [312, 22], [382, 34]]) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x, HY + 1.4, w + Math.sin(s.t * 1.6 + x) * 2, 1.8, 0, 0, 7); ctx.fill(); }
    },
  };
  function nenufar(ctx, C, X, Z, r, fl, lit, dk) { const p = proj(X, 0, Z), rx = r * p.k, ry = rx * EYE / Z * 1.1; ctx.fillStyle = vgrad(ctx, p.y - ry, p.y + ry, [[0, shade(lit, C)], [1, shade(dk, C)]]); ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, .35, 6.0); ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = Math.max(.6, rx * .02); for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(i) * rx * .85, p.y + Math.sin(i) * ry * .85); ctx.stroke(); } if (fl) { const q = rx * .3; for (const [k, n, c] of [[1, 7, fl[0]], [.62, 5, fl[1]]]) for (let i = 0; i < n; i++) { const a = -Math.PI * (.06 + .88 * i / (n - 1)); ctx.save(); ctx.translate(p.x, p.y - q * .15); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = shade(c, C, .5); ctx.beginPath(); ctx.ellipse(0, -q * .62 * k, q * .24, q * .62 * k, 0, 0, 7); ctx.fill(); ctx.restore(); } ell(ctx, p.x, p.y - q * .3, q * .2, q * .14, shade('#FFD45C', C, .5)); } }
  function OVER2(ctx, s, C, v) {
    const nk = nightK(C);
    if (s.place === 'delta') { for (const [X, Z, k] of [[-5.6, 11, 1.1], [6.4, 14, 1.25], [-9.5, 21, 1.4], [10.5, 26, 1.5]]) { const p = proj(X, 0, Z), h = 1.9 * k * p.k; ctx.fillStyle = 'rgba(10,50,40,.22)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, h * .55, h * .06, 0, 0, 7); ctx.fill(); mangle(ctx, p.x, p.y, h, shade('#7CC46E', C), shade('#2F7450', C), shade('#7E5C46', C), s.t); } { const p = proj(-3.1, 0, 12.5); flamenco(ctx, p.x, p.y, 1.15 * p.k, shade('#FF8FA8', C, .5), shade('#E0708A', C, .5), 1, s.t); const q = proj(3.6, 0, 16); flamenco(ctx, q.x, q.y, 1.15 * q.k, shade('#FFA3B8', C, .5), shade('#E0708A', C, .5), -1, s.t + 2); } }
    else if (s.place === 'jardin') { const F = [['#FFD0E0', '#FFF0F5'], ['#FFFFFF', '#FFE6EE']]; for (const [X, Z, r, f] of [[-3.1, 8.2, .55, 0], [-2.2, 9.6, .42, null], [3.3, 9, .56, 1], [4.4, 11, .5, null], [-5.6, 14, .7, 1], [2.2, 15.5, .55, 0], [6.2, 18, .8, 0], [-3.4, 19, .7, null], [-8.6, 24, 1, 0]]) nenufar(ctx, C, X, Z, r, f == null ? null : F[f], '#86C47A', '#4A8E58'); ctx.fillStyle = shade('#FFC4D8', C, .4); for (let i = 0; i < 26; i++) { const p = proj(((i * 3.7) % 16) - 8 + Math.sin(s.t * .2 + i) * .4, 0, 6.5 + (i * 2.9) % 24); ctx.beginPath(); ctx.ellipse(p.x, p.y, p.k * .05, p.k * .017, i, 0, 7); ctx.fill(); } }
    else if (s.place === 'altamar') { for (let i = 0; i < 9; i++) { const Z = 7 + ((i * 8 - s.t * 1.1) % 72 + 72) % 72, p0 = proj(0, 0, Z), a = clamp((Z - 7) / 6, 0, 1) * clamp((80 - Z) / 40, 0, 1); ctx.fillStyle = `rgba(8,40,90,${.16 * a})`; ctx.beginPath(); ctx.moveTo(v.x0 - 20, p0.y); for (let x = v.x0 - 20; x <= v.x1 + 20; x += 14) ctx.lineTo(x, p0.y - p0.k * (.06 + .05 * Math.sin(x * .02 + i * 2 + s.t * .3))); ctx.lineTo(v.x1 + 20, p0.y + p0.k * .05); ctx.lineTo(v.x0 - 20, p0.y + p0.k * .05); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${.4 * a})`; ctx.lineWidth = Math.max(.8, p0.k * .012); ctx.beginPath(); for (let x = v.x0 - 20; x <= v.x1 + 20; x += 14) { const y = p0.y - p0.k * (.06 + .05 * Math.sin(x * .02 + i * 2 + s.t * .3)); (Math.sin(x * .045 + i * 1.7) > .25) ? ctx.lineTo(x, y) : ctx.moveTo(x + 14, y); } ctx.stroke(); }
      const w = (s.t * .055 + .4) % 1, p = proj(-13, 0, 46), up = Math.sin(clamp(w * 1.6, 0, 1) * Math.PI); if (up > .02) { const k = p.k; ctx.save(); ctx.beginPath(); ctx.rect(p.x - 90, p.y - 90, 180, 90); ctx.clip(); ctx.fillStyle = vgrad(ctx, p.y - 2 * k, p.y, [[0, shade('#4E6A8E', C)], [1, shade('#2E4A6E', C)]]); ctx.beginPath(); ctx.ellipse(p.x, p.y + k * (.9 - up * .8), 2.8 * k, 1 * k, 0, 0, 7); ctx.fill(); ctx.restore(); if (w < .3) { const u = w / .3; ctx.strokeStyle = `rgba(255,255,255,${.85 * (1 - u)})`; ctx.lineWidth = Math.max(1, k * .12); for (const q of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(p.x + 1.2 * k, p.y - .8 * k); ctx.quadraticCurveTo(p.x + (1.2 + q * .3) * k, p.y - 3.2 * k * u - k, p.x + (1.2 + q * 1.1) * k, p.y - 2.6 * k * u - .6 * k); ctx.stroke(); } } } }
    else if (s.place === 'volcan') { for (const [X, Z, r] of [[-4.4, 10, .8], [4.8, 13, 1], [-7.6, 19, 1.3], [2.6, 23, 1], [8.5, 27, 1.5]]) { const p = proj(X, 0, Z), rx = r * p.k, ry = rx * EYE / Z * 1.4; ctx.fillStyle = vgrad(ctx, p.y - rx * .5, p.y + ry, [[0, shade('#6E6068', C)], [1, shade('#3A3240', C)]]); ctx.beginPath(); ctx.moveTo(p.x - rx, p.y); ctx.quadraticCurveTo(p.x - rx * .7, p.y - rx * .42, p.x - rx * .1, p.y - rx * .5); ctx.quadraticCurveTo(p.x + rx * .6, p.y - rx * .46, p.x + rx, p.y); ctx.quadraticCurveTo(p.x, p.y + ry, p.x - rx, p.y); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(.7, rx * .025); ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, rx * 1.08, ry * .8, 0, 0, Math.PI); ctx.stroke(); }
      for (const [X, Z] of [[-2.2, 11], [2.9, 15], [-6, 24], [6.5, 19], [.4, 30]]) { const p = proj(X, 0, Z); for (let i = 0; i < 5; i++) { const u = (s.t * .16 + i / 5 + X) % 1, uu = u < 0 ? u + 1 : u, r = p.k * (.34 + uu * .8); halo(ctx, p.x + Math.sin(uu * 5 + i) * p.k * .14, p.y - uu * p.k * 2.5, r, '#FFFFFF', .42 * Math.sin(uu * Math.PI) * (.45 + .55 * C.L)); } for (let i = 0; i < 5; i++) { const u = (s.t * .9 + i * .21) % 1; ctx.strokeStyle = `rgba(255,255,255,${.7 * (1 - u)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(p.x + Math.sin(i * 4) * p.k * .3, p.y + Math.cos(i * 4) * p.k * .04, p.k * .07 * (1 + u), p.k * .025 * (1 + u), 0, 0, 7); ctx.stroke(); } } }
    else if (s.place === 'auroras') { for (const [X, Z, r] of [[-4.6, 10, .8], [4.4, 12, 1], [-8.6, 20, 1.5], [7.4, 25, 1.3], [-1.6, 31, 1.1]]) { const p = proj(X, 0, Z), rx = r * p.k, ry = rx * EYE / Z * 1.1; ctx.fillStyle = shade('#A9C4DC', C, .5); ctx.beginPath(); ctx.ellipse(p.x, p.y + ry * .35, rx, ry, 0, 0, 7); ctx.fill(); ctx.fillStyle = vgrad(ctx, p.y - ry * 1.4, p.y + ry, [[0, shade('#FFFFFF', C, .35)], [1, shade('#DCE8F2', C, .4)]]); ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, 7); ctx.fill(); } if (nk > .05) for (let i = 0; i < 30; i++) { const Z = 9 + i * 2.2, p = proj(Math.sin(i * 2.4) * Z * .22, 0, Z), c = i % 3 ? '#5AF0B0' : '#8A7AF0'; ctx.fillStyle = rgba(c, .13 * nk); ctx.fillRect(p.x - p.k * .9 + Math.sin(s.t + i) * 3, p.y, p.k * 1.8, Math.max(1.2, p.k * .03)); } }
    else if (s.place === 'abisal') { const k = .3 + .7 * nk; for (let i = 0; i < 46; i++) { const Z = 7 + (i * 5.3) % 52, X = Math.sin(i * 7.1) * Z * .34, p = proj(X, 0, Z), q = .5 + .5 * Math.sin(s.t * 1.3 + i * 1.9), c = ['#59F0E0', '#7A9AFF', '#B07AFF'][i % 3]; halo(ctx, p.x, p.y, Math.max(3, p.k * .14), c, .55 * q * k); }
      for (const [X, Z, r, c, ph] of [[-2.8, 9.5, .42, '#FF9AE0', 0], [3.1, 11.5, .5, '#8AE8FF', 2], [-6, 17, .7, '#B08AFF', 4], [5.6, 20, .7, '#7AF0D0', 1], [.6, 26, .8, '#FF9AE0', 3]]) { const p = proj(X + Math.sin(s.t * .2 + ph) * .5, 0, Z), rx = r * p.k * (1 + Math.sin(s.t * 1.4 + ph) * .08), ry = rx * EYE / Z * 1.6; halo(ctx, p.x, p.y, rx * 2.2, c, .4 * k); ctx.fillStyle = rgba(c, .3 + .3 * k); ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, 7); ctx.fill(); ctx.strokeStyle = `rgba(255,255,255,${.3 + .3 * k})`; ctx.lineWidth = Math.max(.8, rx * .05); for (let i = 0; i < 6; i++) { const a = i * 1.047 + ph; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * rx * .8, p.y + Math.sin(a) * ry * .8); ctx.stroke(); } ctx.strokeStyle = rgba(c, .35 * k); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(p.x + i * rx * .34, p.y + ry * .6); ctx.quadraticCurveTo(p.x + i * rx * .5 + Math.sin(s.t * 1.5 + i + ph) * rx * .3, p.y + ry * 2.6, p.x + i * rx * .4, p.y + ry * 4.6); ctx.stroke(); } } }
  }
  function barandilla(ctx, s, v, C, z1) { // mar abierto: se pesca desde la proa de un barco
    const y = proj(0, DECK, z1).y; ctx.fillStyle = vgrad(ctx, y - 5, y + 9, [[0, shade('#FFFFFF', C)], [1, shade('#B9C6D4', C)]]); ctx.fillRect(v.x0, y - 4, v.x1 - v.x0, 11); ctx.fillStyle = shade('#E2503C', C); ctx.fillRect(v.x0, y + 7, v.x1 - v.x0, 4);
    for (const X of [-.66, -.47, .47, .66]) { const a = proj(X, DECK + .46, z1), w = 5.4; ctx.fillStyle = shade('#F4F7FA', C); ctx.fillRect(a.x - w / 2, a.y, w, y - a.y); ctx.fillStyle = 'rgba(80,100,130,.28)'; ctx.fillRect(a.x + w / 2 - 1.8, a.y, 1.8, y - a.y); } for (const h of [.46, .24]) for (const [a, b] of [[-3, -.47], [.47, 3]]) { const p = proj(a, DECK + h, z1), q = proj(b, DECK + h, z1); ctx.strokeStyle = shade('#F4F7FA', C); ctx.lineWidth = h > .3 ? 6 : 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
    const f = proj(.57, DECK + .2, z1); ctx.lineWidth = 9; ctx.strokeStyle = shade('#FFFFFF', C); ctx.beginPath(); ctx.arc(f.x, f.y, 19, 0, 7); ctx.stroke(); ctx.strokeStyle = shade('#E2503C', C); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(f.x, f.y, 19, i * 1.571 + .15, i * 1.571 + .8); ctx.stroke(); } }
  function FRONT2(ctx, s, v, C) {
    if (s.place === 'jardin') { const br = (x, y, d) => { ctx.strokeStyle = shade('#6B4A3E', C); ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + d * 46, y + 8, x + d * 92, y + 34); ctx.stroke(); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(x + d * 40, y + 8); ctx.quadraticCurveTo(x + d * 62, y - 4, x + d * 88, y - 2); ctx.moveTo(x + d * 62, y + 17); ctx.quadraticCurveTo(x + d * 66, y + 38, x + d * 60, y + 58); ctx.stroke(); for (let i = 0; i < 22; i++) { const u = i / 21, px = x + d * (12 + u * 86) + Math.sin(i * 5) * 9, py = y + 4 + u * 30 + Math.cos(i * 7) * 15; for (let k = 0; k < 5; k++) { const a = k * 1.257 + i; ell(ctx, px + Math.cos(a) * 3.6, py + Math.sin(a) * 3.6, 3.1, 3.1, shade(i % 3 ? '#FFC9DB' : '#FFE4EC', C, .5)); } ell(ctx, px, py, 1.7, 1.7, shade('#E8648E', C, .5)); } }; const top = (s.safe || v).y0; br(v.x0 - 8, top + 92, 1); br(v.x1 + 8, top + 128, -1);
      ctx.fillStyle = shade('#FFC4D8', C, .45); for (let i = 0; i < 24; i++) { const x = (i * 61.7 + s.t * (9 + i % 5 * 2) + Math.sin(s.t + i) * 14) % 400 - 20, y = (i * 47.3 + s.t * (16 + (i % 6) * 4)) % 660 - 20; ctx.save(); ctx.translate(x, y); ctx.rotate(s.t * .8 + i); ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 2 * Math.abs(Math.cos(s.t * 1.3 + i)) + .6, 0, 0, 7); ctx.fill(); ctx.restore(); } }
    else if (s.place === 'delta') { for (const side of [-1, 1]) for (let i = 0; i < 6; i++) { const bx = side < 0 ? v.x0 + 2 + i * 11 : v.x1 - 2 - i * 11, h = 120 + (i * 41 % 70); ctx.strokeStyle = shade(i % 2 ? '#7A5A44' : '#8E6A50', C); ctx.lineWidth = 7 - i * .7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx + side * -14, 570); ctx.quadraticCurveTo(bx + side * -10, 570 - h * .7, bx + side * 16, 570 - h); ctx.stroke(); } }
    else if (s.place === 'auroras') { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 34; i++) { const x = (i * 61.7 + s.t * (6 + i % 5 * 2)) % 400 - 20, y = (i * 37.3 + s.t * (16 + (i % 7) * 4)) % 700 - 30; ctx.beginPath(); ctx.arc(x, y, .9 + (i % 3) * .5, 0, 7); ctx.fill(); } }
    else if (s.place === 'volcan') { for (let i = 0; i < 16; i++) { const u = (s.t * .05 + i / 16) % 1, x = (i * 73) % 380 - 10 + Math.sin(s.t * .7 + i) * 12; ctx.fillStyle = i % 3 ? 'rgba(90,80,90,.35)' : rgba('#FFA04A', .7 * nightK(C) + .15); ctx.beginPath(); ctx.arc(x, 60 + u * 420, 1.3 + (i % 3) * .5, 0, 7); ctx.fill(); } }
  }
  function land(ctx, s, C, v, refl) {
    const x0 = v.x0 - 200, x1 = v.x1 + 200, atm = (c, k) => mixc(shade(c, C, .6), C.hor, k); // perspectiva aérea: lo lejano se funde con el cielo
    if (LAND2[s.place]) LAND2[s.place](ctx, s, C, refl, x0, x1, atm);
    else if (s.place === 'lago') {
      ridge(ctx, x0, x1, HY - 4, [[60, 118, 150], [190, 82, 120], [300, 132, 140], [420, 90, 120]], 14, atm('#8EA2C8', .38), atm('#A9B8D4', .5), .62, 1, C);
      ridge(ctx, x0, x1, HY - 2, [[-10, 62, 120], [130, 54, 110], [250, 66, 120], [370, 48, 110]], 10, atm('#6F8FA8', .25), atm('#7E9DAE', .32), 0, 4, C);
      ridge(ctx, x0, x1, HY, [[40, 26, 120], [200, 22, 130], [330, 30, 120]], 6, atm('#5E8A6E', .12), atm('#6B9476', .18), 0, 7, C);
      for (let k = -8; k < 52; k++) { const x = k * 8 + n1(k) * 5, h = 10 + n1(k * 2.7) * 9; pineT(ctx, x, HY + 1, h, atm(k % 3 ? '#4F8466' : '#5A8F6E', .12), atm('#2F5A45', .12), 0); }
    } else if (s.place === 'rio') {
      ridge(ctx, x0, x1, HY - 30, [[80, 70, 160], [260, 86, 170], [420, 60, 140]], 10, atm('#9FB3D0', .4), atm('#B3C4DA', .5), 0, 2, C);
      ridge(ctx, x0, x1, HY - 4, [[0, 44, 140], [170, 36, 130], [330, 50, 140]], 8, atm('#7DA670', .2), atm('#8AB27A', .25), 0, 5, C);
      const by = proj(0, 0, 70).y; ctx.fillStyle = vgrad(ctx, HY - 4, by, [[0, atm('#7DA267', .1)], [1, shade('#5E844C', C)]]); ctx.fillRect(x0, HY - 4, x1 - x0, by - HY + 4);
      for (let k = -4; k < 34; k++) { const x = k * 12 + n1(k * 1.9) * 6, h = 20 + n1(k * 2.3) * 12, yb = HY - 1; ctx.strokeStyle = atm('#EFEBE0', .08); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x + 1, yb - h); ctx.stroke(); ctx.strokeStyle = atm('#3A3A38', .1); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, yb - h * .3); ctx.lineTo(x, yb - h * .3 - 1.5); ctx.moveTo(x, yb - h * .55); ctx.lineTo(x, yb - h * .55 - 1.5); ctx.stroke();
        crown(ctx, x, yb - h - 2, 6 + n1(k) * 3, 9 + n1(k * 1.3) * 3, atm(k % 2 ? '#CDE38E' : '#B9D97C', .08), atm('#6F9A4A', .12), k); }
      if (!refl) { for (const [rx, rw] of [[40, 9], [150, 6], [260, 11], [330, 7]]) { ctx.fillStyle = vgrad(ctx, by - 4, by, [[0, shade('#B3B7BC', C)], [1, shade('#7E848B', C)]]); ctx.beginPath(); ctx.ellipse(rx, by, rw, 3.8, 0, Math.PI, 0); ctx.fill(); } }
    } else if (s.place === 'tropical') {
      ridge(ctx, x0, x1, HY - 2, [[260, 44, 110], [340, 30, 70]], 6, atm('#5EA27A', .2), atm('#7BBF8A', .28), 0, 3, C);
      ctx.fillStyle = vgrad(ctx, HY - 5, HY + 1, [[0, atm('#FFF2CF', .1)], [1, atm('#F0DBA8', .15)]]); ctx.beginPath(); ctx.moveTo(130, HY + 1); ctx.quadraticCurveTo(250, HY - 7, 400, HY - 2); ctx.lineTo(400, HY + 1); ctx.fill();
      for (const [px, h, d] of [[176, 30, 1], [204, 42, -1], [232, 36, 1], [270, 48, -1], [300, 38, 1], [336, 32, -1]]) palmT(ctx, px, HY - 1, h, d, atm('#58B060', .15), atm('#2F7A44', .18), atm('#9C7A50', .2));
      if (!refl) { const bx = ((s.t * 2.5) % 520) - 80; ctx.fillStyle = atm('#FFFFFF', .1); ctx.beginPath(); ctx.moveTo(bx, HY - 3); ctx.lineTo(bx, HY - 20); ctx.lineTo(bx + 10, HY - 3); ctx.fill(); }
    } else if (s.place === 'helado') {
      ridge(ctx, x0, x1, HY - 8, [[40, 128, 120], [170, 96, 110], [290, 140, 130], [420, 100, 110]], 16, atm('#8FA4C4', .3), atm('#B4C4DA', .45), .5, 9, C);
      ridge(ctx, x0, x1, HY - 3, [[-20, 70, 110], [110, 60, 100], [230, 76, 110], [360, 64, 110]], 10, atm('#7A93B2', .2), atm('#98AECA', .3), .7, 12, C);
      for (let k = -8; k < 52; k++) { const x = k * 8 + n1(k * 1.7) * 5, h = 11 + n1(k * 2.1) * 10; pineT(ctx, x, HY + 1, h, atm('#4E7468', .15), atm('#2C4A44', .15), .2 + n1(k * 4.2) * .6); }
    } else if (s.place === 'pantano') {
      ctx.fillStyle = vgrad(ctx, HY - 50, HY, [[0, rgba(C.haze, 0)], [1, rgba(C.haze, .5)]]); ctx.fillRect(x0, HY - 50, x1 - x0, 50);
      for (let k = -2; k < 11; k++) { const x = k * 44 + n1(k * 2.2) * 16, h = 54 + n1(k * 1.7) * 34; willow(ctx, x, HY + 1, h, atm(k % 2 ? '#7E9A5E' : '#6E8C52', .25), atm('#2F4426', .25), s.t); }
      for (const [x, h] of [[70, 40], [250, 52]]) { ctx.strokeStyle = atm('#4A3E32', .3); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, HY + 1); ctx.lineTo(x + 2, HY - h); ctx.moveTo(x + 1, HY - h * .6); ctx.lineTo(x + 12, HY - h * .8); ctx.moveTo(x + 2, HY - h * .8); ctx.lineTo(x - 9, HY - h); ctx.stroke(); } // tocones secos
    } else if (s.place === 'cascada') { // 9.0: valle de montaña con bosque de pinos y una cascada alta que cae al lago (espuma que se mueve)
      ridge(ctx, x0, x1, HY - 10, [[30, 150, 120], [180, 120, 120], [320, 160, 130]], 16, atm('#8EA2C0', .3), atm('#ABBCD6', .45), .45, 21, C);
      ridge(ctx, x0, x1, HY - 3, [[-30, 96, 110], [120, 118, 90], [260, 92, 110], [400, 104, 110]], 12, atm('#5E7E66', .18), atm('#6E8E72', .25), 0, 22, C);
      const fx = 182, ft = HY - 112, fb = HY - 2; ctx.fillStyle = vgrad(ctx, ft, fb, [[0, atm('#E8F4FA', .1)], [1, atm('#CDE6F0', .12)]]); ctx.beginPath(); ctx.moveTo(fx - 6, ft); ctx.lineTo(fx + 6, ft); ctx.lineTo(fx + 11, fb); ctx.lineTo(fx - 11, fb); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.2; for (let k = 0; k < 7; k++) { const xx = fx - 7 + k * 2.3, off = (s.t * 60 + k * 37) % 40; ctx.beginPath(); ctx.moveTo(xx, ft + off); ctx.lineTo(xx + (k - 3) * .6, Math.min(fb, ft + off + 22)); ctx.stroke(); }
      if (!refl) { ctx.fillStyle = 'rgba(255,255,255,.55)'; for (let k = 0; k < 9; k++) { const a = s.t * 2 + k; ctx.beginPath(); ctx.ellipse(fx + Math.sin(a) * 14, fb - 2 - Math.abs(Math.sin(a * 1.3)) * 4, 6 + (k % 3) * 2, 3, 0, 0, 7); ctx.fill(); } } // espuma
      for (let k = -8; k < 52; k++) { const x = k * 8 + n1(k * 1.3) * 5, h = 13 + n1(k * 2.9) * 12; if (Math.abs(x - fx) < 16) continue; pineT(ctx, x, HY + 1, h, atm(k % 3 ? '#3F7458' : '#4A805E', .12), atm('#24493A', .12), 0); }
    } else if (s.place === 'fiordo') { // 9.0: paredes de roca enormes a los dos lados que caen al agua, nieve arriba y casitas rojas en la orilla
      ridge(ctx, x0, x1, HY - 4, [[-60, 230, 90], [70, 120, 60], [290, 120, 60], [420, 240, 90]], 18, atm('#6E7A86', .2), atm('#8A96A2', .3), .55, 31, C);
      ridge(ctx, x0, x1, HY - 2, [[180, 70, 120]], 10, atm('#8FA0B4', .45), atm('#A9B8CA', .55), .3, 32, C);
      for (const [hx, hw] of [[62, 9], [76, 7], [300, 8], [312, 10]]) { ctx.fillStyle = atm('#B8402E', .2); ctx.fillRect(hx, HY - 7, hw, 6); ctx.fillStyle = atm('#3E3A3A', .2); ctx.beginPath(); ctx.moveTo(hx - 1, HY - 7); ctx.lineTo(hx + hw / 2, HY - 11); ctx.lineTo(hx + hw + 1, HY - 7); ctx.fill(); }
      if (!refl) { const bx = ((s.t * 2) % 520) - 80; ctx.fillStyle = atm('#E8EEF2', .1); ctx.fillRect(bx, HY - 6, 26, 4); ctx.fillStyle = atm('#B8402E', .15); ctx.fillRect(bx + 8, HY - 10, 9, 4); } // barco
    } else if (s.place === 'arrecife') { // 9.0: mar abierto turquesa, una isla de arena con palmeras y la barrera de coral rompiendo olas a lo lejos
      ctx.fillStyle = vgrad(ctx, HY - 4, HY + 1, [[0, atm('#FFF2CF', .1)], [1, atm('#F0DBA8', .15)]]); ctx.beginPath(); ctx.moveTo(220, HY + 1); ctx.quadraticCurveTo(280, HY - 6, 350, HY + 1); ctx.fill();
      for (const [px, h, d] of [[262, 26, 1], [284, 34, -1], [306, 28, 1]]) palmT(ctx, px, HY - 2, h, d, atm('#58B060', .15), atm('#2F7A44', .18), atm('#9C7A50', .2));
      if (!refl) { ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let k = 0; k < 14; k++) { const xx = -20 + k * 32 + Math.sin(s.t * .8 + k) * 6; ctx.fillRect(xx, HY + 3, 14 + (k % 3) * 5, 1.6); } } // olas en la barrera
    }
    else {
      ctx.fillStyle = vgrad(ctx, HY - 60, HY, [[0, atm('#B9A985', .3)], [1, atm('#8F9C80', .45)]]); ctx.beginPath(); ctx.moveTo(x0, HY + 1); ctx.lineTo(x0, HY - 40); ctx.quadraticCurveTo(40, HY - 64, 110, HY - 30); ctx.quadraticCurveTo(130, HY - 8, 160, HY + 1); ctx.fill();
      ctx.fillStyle = atm('#F4F1E8', .1); ctx.fillRect(56, HY - 98, 10, 44); ctx.fillStyle = atm('#E2574C', .15); ctx.fillRect(56, HY - 84, 10, 7); ctx.fillRect(56, HY - 70, 10, 7); ctx.fillStyle = atm('#3B4A63', .1); ctx.fillRect(54, HY - 106, 14, 8); ctx.beginPath(); ctx.moveTo(53, HY - 106); ctx.lineTo(61, HY - 112); ctx.lineTo(69, HY - 106); ctx.fill();
      if (!refl && C.L < .7) { const a = (Math.sin(s.t * 1.4) * .5 + .5) * (1 - C.L); const lg = ctx.createRadialGradient(61, HY - 102, 1, 61, HY - 102, 70); lg.addColorStop(0, `rgba(255,236,170,${a})`); lg.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = lg; ctx.fillRect(-10, HY - 172, 140, 140); }
      const bx = ((s.t * 3) % 520) - 80; ctx.fillStyle = atm('#FFFFFF', .15); ctx.beginPath(); ctx.moveTo(bx, HY - 3); ctx.lineTo(bx, HY - 24); ctx.lineTo(bx + 11, HY - 3); ctx.fill(); ctx.fillStyle = atm('#E9A93A', .15); ctx.beginPath(); ctx.moveTo(bx - 1, HY - 3); ctx.lineTo(bx - 1, HY - 18); ctx.lineTo(bx - 8, HY - 3); ctx.fill(); ctx.fillStyle = atm('#7A5634', .2); ctx.fillRect(bx - 9, HY - 3, 22, 3);
    }
  }
  function places(ctx, s, C, v) { // cosas sobre el agua, en perspectiva
    if (s.place === 'helado') { for (const [X, Z, r] of [[-4, 9, .9], [3.5, 12, 1.2], [-8, 20, 1.6], [7, 26, 1.4], [-2, 34, 1.1]]) { const p = proj(X, 0, Z), rx = r * p.k, ry = rx * EYE / Z * 1.1; ctx.fillStyle = vgrad(ctx, p.y - ry * 2, p.y + ry, [[0, shade('#FFFFFF', C, .4)], [1, shade('#C6DAEA', C, .5)]]); ctx.beginPath(); ctx.moveTo(p.x - rx, p.y); ctx.lineTo(p.x - rx * .7, p.y - ry * 1.6); ctx.lineTo(p.x + rx * .4, p.y - ry * 1.9); ctx.lineTo(p.x + rx, p.y - ry * .4); ctx.lineTo(p.x + rx * .8, p.y + ry * .6); ctx.lineTo(p.x - rx * .6, p.y + ry * .7); ctx.closePath(); ctx.fill(); } }
    if (s.place === 'pantano' || s.place === 'tropical') { const pads = s.place === 'pantano' ? [[-3, 8, .5], [-2, 9.5, .4], [3, 10, .55], [-5.5, 14, .6], [5, 7, .45], [1.5, 16, .5], [-1, 12, .35]] : []; for (const [X, Z, r] of pads) { const p = proj(X, 0, Z), rx = r * p.k, ry = rx * EYE / Z * 1.1; ctx.fillStyle = vgrad(ctx, p.y - ry, p.y + ry, [[0, shade('#7FA35A', C)], [1, shade('#4E7238', C)]]); ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, .35, 6.0); ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fill(); } }
    if (s.place === 'lago') { for (const [X, Z, r] of [[-3.2, 9, .6], [-2.4, 10.5, .45], [3.6, 12, .55], [-6, 18, .7], [5, 7.5, .5], [-4.6, 7, .4]]) { const p = proj(X, 0, Z), rx = r * p.k, ry = rx * EYE / Z * 1.1; ctx.fillStyle = vgrad(ctx, p.y - ry, p.y + ry, [[0, shade('#78B26A', C)], [1, shade('#4E8A48', C)]]); ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, .35, 6.0); ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fill(); if (r > .5) { ctx.fillStyle = shade('#F9C3D2', C, .5); ctx.beginPath(); ctx.ellipse(p.x - rx * .2, p.y - ry * .8, rx * .28, ry * 1.4, 0, 0, 7); ctx.fill(); ctx.fillStyle = shade('#FFE28A', C, .5); ctx.beginPath(); ctx.arc(p.x - rx * .2, p.y - ry * 1.2, Math.max(1, rx * .08), 0, 7); ctx.fill(); } } }
    if (s.place === 'mar') { for (let i = 0; i < 4; i++) { const p = proj(-30 + i * 22, 0, 120 + i * 30); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - 10, p.y); ctx.quadraticCurveTo(p.x, p.y - 1.5, p.x + 10, p.y); ctx.stroke(); } }
  }
  // ------------------------------------------------------------------ primer plano (sin zoom): juncos, embarcadero, Tiny, caña, sedal
  function foreground(ctx, s, v, C) {
    if (s.place === 'lago' || s.place === 'rio' || s.place === 'pantano') { // juncos a los lados, muy cerca
      for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { const bx = side < 0 ? v.x0 + 4 + i * 7 : v.x1 - 4 - i * 7, h = 150 + (i * 37 % 60), sway = Math.sin(s.t * .8 + i) * 5;
        ctx.strokeStyle = shade(i % 2 ? '#5F9A52' : '#78B05E', C); ctx.lineWidth = 3 + (i % 3); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(bx, 560); ctx.quadraticCurveTo(bx + sway * .5 + side * -8, 560 - h * .5, bx + sway - side * 14, 560 - h); ctx.stroke();
        if (i % 3 === 0 && s.place === 'lago') { ctx.fillStyle = vgrad(ctx, 560 - h, 560 - h + 26, [[0, shade('#8A5E36', C)], [1, shade('#6A4426', C)]]); ctx.beginPath(); ctx.ellipse(bx + sway - side * 13, 560 - h + 14, 3.6, 12, 0, 0, 7); ctx.fill(); } }
    }
    // embarcadero: tablones que se van al horizonte (en 3D)
    const z0 = .25, z1 = 2.05, X0 = -1.6, X1 = 1.6, pA = proj(X0, DECK, z1), pB = proj(X1, DECK, z1);
    ctx.fillStyle = vgrad(ctx, pA.y, v.y1, [[0, shade('#C6915C', C)], [1, shade('#8E5E36', C)]]); ctx.beginPath(); ctx.moveTo(pA.x, pA.y); ctx.lineTo(pB.x, pB.y); ctx.lineTo(proj(X1, DECK, z0).x, v.y1 + 40); ctx.lineTo(proj(X0, DECK, z0).x, v.y1 + 40); ctx.fill();
    ctx.strokeStyle = shade('#7A4E2C', C); ctx.lineWidth = 1.2; for (let i = -7; i <= 7; i++) { const X = i * .22, a = proj(X, DECK, z1), b = proj(X, DECK, z0); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,230,190,.12)'; ctx.lineWidth = 3; for (let i = -7; i <= 7; i++) { const X = i * .22 + .09, a = proj(X, DECK, z1), b = proj(X, DECK, z0); ctx.beginPath(); ctx.moveTo(a.x, a.y + 2); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.fillStyle = shade('#6E4628', C); ctx.fillRect(v.x0, pA.y - 1, v.x1 - v.x0, 4); // canto del tablón final
    if (s.place === 'helado') { ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 60; i++) { const x = (i * 61.7 + s.t * (12 + i % 5 * 3)) % 400 - 20, y = (i * 37.3 + s.t * (30 + (i % 7) * 6)) % 700 - 30; ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * .5, 0, 7); ctx.fill(); } }
    if (s.place === 'altamar') barandilla(ctx, s, v, C, z1); else for (const X of [-1.3, 1.3]) { const a = proj(X, DECK + .25, z1 - .05), b = proj(X, -.4, z1 - .05), w = .14 * a.k; ctx.fillStyle = vgrad(ctx, a.y, b.y, [[0, shade('#8A5A34', C)], [1, shade('#4A3020', C)]]); ctx.fillRect(a.x - w / 2, a.y, w, b.y - a.y); }
    FRONT2(ctx, s, v, C);
    tiny(ctx, s, 92, 505, C);
    { const tb = proj(-.02, Math.sin(s.t * 2) * .01, 6.8), tx = 162, ty = 427 + Math.sin(s.t * .9) * 2 - (s.face === 'alert' ? 10 : 0); ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx - 2, (ty + tb.y) / 2 + 12, tb.x, tb.y - 3); ctx.stroke(); bobber(ctx, tb.x, tb.y, 40, 0); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(tb.x, tb.y + 1, 7 + Math.sin(s.t * 2) * 1.5, 1.6, 0, 0, 7); ctx.stroke(); }
    rodAndLine(ctx, s, C);
  }
  // CAÑA en 3D: base cerca de la cámara (abajo a la derecha); al cargar se va hacia atrás por encima del hombro
  function rodPoints(s) {
    const R = s.rod, B = { X: .34, Y: 1.32, Z: .72 }, L = 2.75, e = R.e, yw = R.yaw, pts = [], side = R.side || 0;
    const D = { X: Math.sin(yw) * Math.cos(e), Y: Math.sin(e), Z: Math.cos(yw) * Math.cos(e) };
    for (let i = -3; i <= 20; i++) { const t = i / 20, bt = Math.max(0, t), b2 = bt * bt * (1.4 - .4 * bt); // la punta se dobla mucho más que la base
      pts.push({ X: B.X + D.X * L * t + R.bend * b2 * .5 * side, Y: B.Y + D.Y * L * t - R.bend * b2 * 1.05, Z: B.Z + D.Z * L * t - R.bend * b2 * .2, t }); }
    return pts;
  }
  function rodAndLine(ctx, s, C) {
    const pts = rodPoints(s), P = pts.filter((q) => q.Z > .12).map((q) => Object.assign(proj(q.X, q.Y, q.Z), { t: q.t }));
    if (P.length < 2) return; const shk = s.shake > 0 ? Math.sin(s.t * 80) * 2 * s.shake : 0, rod = ROD(s);
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], th = lerp(.026, .006, clamp(a.t, 0, 1)), w = Math.max(.9, th * a.k);
      ctx.strokeStyle = a.t < 0 ? shade('#C99A62', C, .5) : a.t < .12 ? shade('#2F3A44', C, .5) : shade(i % 2 && rod.id === 'bambu' ? rod.c2 : rod.c, C, .5); ctx.lineWidth = a.t < 0 ? w * 1.5 : w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a.x + shk, a.y); ctx.lineTo(b.x + shk, b.y); ctx.stroke();
      if (a.t >= 0) { ctx.strokeStyle = 'rgba(255,245,220,.38)'; ctx.lineWidth = Math.max(.5, w * .28); ctx.beginPath(); ctx.moveTo(a.x + shk - w * .25, a.y - w * .2); ctx.lineTo(b.x + shk - w * .25, b.y - w * .2); ctx.stroke(); }
      if (rod.id === 'maestra' && a.t > .1 && i % 3 === 0) { ctx.strokeStyle = '#E9C25A'; ctx.lineWidth = Math.max(.6, w * 1.15); ctx.beginPath(); ctx.moveTo(a.x + shk, a.y); ctx.lineTo(a.x + shk + (b.x - a.x) * .15, a.y + (b.y - a.y) * .15); ctx.stroke(); } }
    for (const t of [.3, .5, .68, .84]) { const q = P.find((p) => Math.abs(p.t - t) < .026); if (q) { ctx.strokeStyle = '#C9CED6'; ctx.lineWidth = Math.max(.6, q.k * .004); ctx.beginPath(); ctx.ellipse(q.x + shk, q.y + q.k * .012, Math.max(1, q.k * .01), Math.max(1, q.k * .012), 0, 0, 7); ctx.stroke(); } }
    // carrete: la manivela gira cuando recoges
    const r0 = P.find((p) => Math.abs(p.t - .05) < .03); if (r0) { const R = r0.k * .045, spin = s.reelSpin; ctx.save(); ctx.translate(r0.x + shk, r0.y + R * 1.3);
      ctx.fillStyle = vgrad(ctx, -R, R, [[0, '#7D8794'], [1, '#2E3540']]); ctx.beginPath(); ctx.ellipse(0, 0, R * .55, R, 0, 0, 7); ctx.fill(); ctx.fillStyle = vgrad(ctx, -R, R, [[0, '#E9EDF2'], [1, '#9AA4B0']]); ctx.beginPath(); ctx.ellipse(-R * .2, 0, R * .4, R * .8, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = R * .05; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(-R * .2, 0, R * .3, R * (.25 + i * .12), 0, -1.2, 1.2); ctx.stroke(); }
      ctx.strokeStyle = '#3A3F4B'; ctx.lineWidth = R * .15; ctx.beginPath(); ctx.moveTo(-R * .2, 0); ctx.lineTo(-R * .2 + Math.cos(spin) * R * .9, Math.sin(spin) * R * .9); ctx.stroke(); ctx.fillStyle = '#F2C14E'; ctx.beginPath(); ctx.arc(-R * .2 + Math.cos(spin) * R * .9, Math.sin(spin) * R * .9, R * .18, 0, 7); ctx.fill(); ctx.restore(); }
    // sedal: punta → donde entra en el agua (tenso = recto; flojo = comba) → bajo el agua hasta el pez
    const tip = P[P.length - 1]; let end = null, tens = 0, under = null;
    if (s.phase === 'fly' && s.flyP) end = s.zw(s.flyP);
    else if ((s.phase === 'wait' || s.phase === 'bite') && s.bobP) { end = s.zw(s.bobP); tens = s.phase === 'bite' ? .8 : s.holding ? .5 : 0; }
    else if (s.phase === 'fight') { const F = s.fight; end = s.zw(proj(F.X, F.jy > .05 ? F.jy : 0, F.Z)); tens = F.T; if (F.jy <= .05) under = s.zw(proj(F.X, -F.D, F.Z)); }
    if (end) { const sag = (1 - tens) * 44 + (s.phase === 'fly' ? 0 : 6); ctx.strokeStyle = tens > .82 && s.phase === 'fight' ? 'rgba(255,170,150,.95)' : 'rgba(255,255,255,.82)'; ctx.lineWidth = 1 + tens * .6; ctx.beginPath(); ctx.moveTo(tip.x + shk, tip.y); ctx.quadraticCurveTo(lerp(tip.x, end.x, .55), lerp(tip.y, end.y, .55) + sag, end.x, end.y - 1); ctx.stroke();
      if (under) { ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(end.x, end.y); ctx.lineTo(under.x, under.y); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${.5 + tens * .4})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(end.x, end.y, 6 + tens * 6, 2 + tens, 0, 0, 7); ctx.stroke(); } }
    else if (s.phase !== 'lifted') { const sw = Math.sin(s.t * 7) * s.baitSwing * 10, bx = tip.x + shk + Math.sin(s.t) * 2; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tip.x + shk, tip.y); ctx.lineTo(bx, tip.y + 34); ctx.lineTo(bx + sw, tip.y + 62); ctx.stroke(); bobber(ctx, bx, tip.y + 40, 50, 0);
      ctx.fillStyle = '#4A505A'; ctx.beginPath(); ctx.ellipse(bx + sw * .55, tip.y + 52, 2, 3, 0, 0, 7); ctx.fill(); // plomo
      ctx.strokeStyle = '#B9C1CC'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(bx + sw - 2.5, tip.y + 64, 3, 0, Math.PI); ctx.stroke(); baitIcon(ctx, s.bait, bx + sw, tip.y + 68, .62 + s.baitSwing * .5, false); }
  }
  // ------------------------------------------------------------------ interfaz
  // ------------------------------------------------------------------ interfaz: arriba TODOS los botones (lugar, hora, libro, sonido) con el mismo estilo; abajo solo caña + cebos
  const UI = { top: [], baits: [], rodB: null, card: { x: 70, y: 0, w: 220, h: 50 } };
  function pill(ctx, b, on) { rr(ctx, b.x, b.y + 2, b.w, b.h, b.h / 2); ctx.fillStyle = 'rgba(20,40,70,.12)'; ctx.fill(); rr(ctx, b.x, b.y, b.w, b.h, b.h / 2); ctx.fillStyle = on ? vgrad(ctx, b.y, b.y + b.h, [[0, '#FFFFFF'], [1, '#F1F5F9']]) : 'rgba(255,255,255,.88)'; ctx.fill(); }
  function todIcon(ctx, x, y, tod) { // iconos de verdad: amanecer, sol, atardecer y luna
    const k = tod >= .97 || tod < .08 ? 'dawn' : tod < .66 ? 'sun' : tod < .8 ? 'dusk' : 'moon';
    ctx.save(); ctx.translate(x, y);
    if (k === 'moon') { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.clip(); ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.arc(4.5, -3.5, 7, 0, 7, true); ctx.fillStyle = vgrad(ctx, -8, 8, [[0, '#FFF3C4'], [1, '#E9CF7A']]); ctx.fill('evenodd'); ctx.restore(); ctx.fillStyle = '#F2C14E'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 1.3 : 3.2; ctx.lineTo(8 + Math.cos(a) * r, -7 + Math.sin(a) * r); } ctx.fill(); }
    else { const half = k !== 'sun', col = k === 'sun' ? ['#FFE07A', '#F5A623'] : k === 'dawn' ? ['#FFD3A0', '#F39A6A'] : ['#FFB37A', '#E86A4A'];
      if (half) { ctx.beginPath(); ctx.rect(-12, -12, 24, 14); ctx.clip(); }
      ctx.fillStyle = vgrad(ctx, -7, 7, [[0, col[0]], [1, col[1]]]); ctx.beginPath(); ctx.arc(0, half ? 2 : 0, 6.5, 0, 7); ctx.fill();
      ctx.strokeStyle = col[1]; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, (half ? 2 : 0) + Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 11.5, (half ? 2 : 0) + Math.sin(a) * 11.5); ctx.stroke(); }
      if (half) { ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#5B8FC0'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-11, 3); ctx.lineTo(11, 3); ctx.moveTo(-7, 6.5); ctx.lineTo(7, 6.5); ctx.stroke(); } }
    ctx.restore();
  }
  function bookIcon(ctx, x, y) { ctx.save(); ctx.translate(x, y); rr(ctx, -11, -9, 22, 18, 3); ctx.fillStyle = vgrad(ctx, -9, 9, [[0, '#F6A25A'], [1, '#D9702C']]); ctx.fill(); ctx.fillStyle = '#FFF4E4'; ctx.fillRect(-9, -7, 8, 14); ctx.fillRect(1, -7, 8, 14); ctx.fillStyle = '#E8A770'; for (let i = 0; i < 3; i++) { ctx.fillRect(-7.5, -4 + i * 4, 5, 1); ctx.fillRect(2.5, -4 + i * 4, 5, 1); } ctx.restore(); }
  function rodIcon(ctx, rod, x, y, locked) { ctx.save(); ctx.translate(x, y); if (locked) ctx.globalAlpha = .32; ctx.strokeStyle = rod.c; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12, 10); ctx.quadraticCurveTo(0, -4, 13, -11); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = .8; ctx.beginPath(); ctx.moveTo(13, -11); ctx.lineTo(14, 2); ctx.stroke(); ctx.fillStyle = '#5E6874'; ctx.beginPath(); ctx.arc(-6, 8, 3.4, 0, 7); ctx.fill(); if (rod.id === 'maestra') { ctx.strokeStyle = '#E9C25A'; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.moveTo(-1, 2); ctx.lineTo(1, 1); ctx.moveTo(6, -4); ctx.lineTo(8, -5); ctx.stroke(); } ctx.restore(); }
  function music(s, on) { s.mus = on; s.playing = on; save(s); try { if (root.TQ_MUSIC) root.TQ_MUSIC(on); } catch (e) { /* nada */ } tqSend({ ev: 'music', on }); }
  function hud(ctx, s, C, v) {
    const q = s.safe || v, ty = q.y0 + 10, h = 38; UI.top = [];
    // 7.3: botón ≡ para volver al menú de la pesca (no a «Tengo ganas»)
    // V10 (Jose 25 dic): el menú y el sonido ya están en la barra de la app (nunca dos veces): lugar y hora se quedan con ese sitio, más grandes
    const pB = { x: 10, y: ty, w: 172, h, k: 'place' }, tB = { x: 190, y: ty, w: 110, h, k: 'time' }, bB = { x: 308, y: ty, w: 42, h, k: 'book' }; UI.top.push(pB, tB, bB);
    pill(ctx, pB, true); ctx.save(); ctx.translate(pB.x + 20, ty + 19.5); ctx.strokeStyle = '#17A89A'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); for (let k = 0; k < 2; k++) { ctx.moveTo(-7, -3 + k * 6); ctx.quadraticCurveTo(-3.5, -7 + k * 6, 0, -3 + k * 6); ctx.quadraticCurveTo(3.5, 1 + k * 6, 7, -3 + k * 6); } ctx.stroke(); ctx.restore();
    ctx.font = `700 15px ${FD}`; const pn = TQT(PL(s).name); const pn2 = ctx.measureText(pn).width > 114 ? pn.replace(/^(El|La) /, '') : pn; fitTxt(ctx, pn2.charAt(0).toUpperCase() + pn2.slice(1), pB.x + 34, ty + 19.5, 15, 114, INK, 700, 'left');
    ctx.fillStyle = MUTED; ctx.beginPath(); ctx.moveTo(pB.x + pB.w - 20, ty + 16); ctx.lineTo(pB.x + pB.w - 12, ty + 16); ctx.lineTo(pB.x + pB.w - 16, ty + 22); ctx.fill();
    pill(ctx, tB); todIcon(ctx, tB.x + 20, ty + 19, s.tod); fitTxt(ctx, TQT(todName(s.tod)), tB.x + 37, ty + 19.5, 14, tB.w - 46, INK, 600, 'left');
    pill(ctx, bB); bookIcon(ctx, bB.x + 20, ty + 19); rr(ctx, bB.x + 22, ty - 5, 24, 16, 8); ctx.fillStyle = '#17A89A'; ctx.fill(); txt(ctx, `${species(s)}`, bB.x + 34, ty + 3.5, 10, '#fff', 700);
    // mensajes / pelea
    const my = ty + 64;
    if (s.phase === 'fight') fightBar(ctx, s, my);
    else if (!s.menu) { const m = s.msgT > 0 ? s.msg : s.phase === 'idle' ? 'Mantén pulsado y suelta en el dorado' : s.phase === 'charge' ? (s.tired ? '¡Suelta ya! Se te cansa el brazo' : 'Suelta en la franja dorada') : s.phase === 'wait' && s.idleT > 9 && !s.holding && s.hook && s.hook.state === 'none' ? 'Lanza donde veas peces (mantén para recoger)' : '';
      if (m) { let fs = 14.5; ctx.font = `600 ${fs}px ${FD}`; while (ctx.measureText(TQT(m)).width > 300 && fs > 10.5) { fs -= .5; ctx.font = `600 ${fs}px ${FD}`; } const w = Math.min(336, ctx.measureText(TQT(m)).width + 34); rr(ctx, 180 - w / 2, my - 17, w, 34, 17); ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill(); txt(ctx, TQT(m), 180, my + 1, fs, INK, 600); } }
    if (s.phase === 'charge') { const x = 318, y0 = 300, hh = 170; fillRR(ctx, x - 9, y0 - 4, 18, hh + 8, 9, 'rgba(255,255,255,.85)'); ctx.fillStyle = 'rgba(255,212,92,.55)'; ctx.fillRect(x - 7, y0 + hh * (1 - CH.P1), 14, hh * (CH.P1 - CH.P0));
      const pw = clamp(s.pw, 0, 1); rr(ctx, x - 6, y0 + hh * (1 - pw), 12, hh * pw, 6); ctx.fillStyle = vgrad(ctx, y0 + hh, y0, [[0, '#5BC0A8'], [.6, '#9ED9A0'], [.86, '#FFD45C'], [1, '#FF7A59']]); ctx.fill();
      ctx.strokeStyle = '#E3A21A'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 8, y0 + hh * (1 - CH.P1), 16, hh * (CH.P1 - CH.P0)); txt(ctx, Math.round((5 + pw * 43) * ROD(s).dist) + ' m', x, y0 - 16, 12.5, '#fff', 700); }
    if (s.bob && (s.phase === 'wait' || s.phase === 'bite') && (s.idleT < 2.2 || s.holding) && s.bobP) { const p = s.zw(s.bobP); ctx.globalAlpha = s.holding ? 1 : clamp(2.2 - s.idleT, 0, 1); ctx.font = `700 14px ${FD}`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(34,50,79,.7)'; ctx.textAlign = 'center'; ctx.strokeText(Math.round(s.bob.Z) + ' m', p.x, p.y - 22); txt(ctx, Math.round(s.bob.Z) + ' m', p.x, p.y - 22, 14, '#FFFFFF', 700); ctx.globalAlpha = 1; }
    // abajo: caña + cebos, todos del mismo tamaño
    const BB = baitsAt(s.place), by = Math.min(q.y1, 700) - 74, gap = 5, bw = Math.min(50, Math.floor((338 - 77 - gap * (BB.length - 1)) / BB.length)); let bx = 16; UI.baits = []; // 9.0: el ancho se reparte entre todos los cebos (con la mosca ya no cabían)
    rr(ctx, 10, by - 5, 340, 60, 22); ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.fill();
    const rod = ROD(s); UI.rodB = { x: bx, y: by, w: 54, h: 50 }; rr(ctx, bx, by, 54, 50, 16); ctx.fillStyle = vgrad(ctx, by, by + 50, [[0, '#FFF6E4'], [1, '#FCE6C0']]); ctx.fill(); rodIcon(ctx, rod, bx + 27, by + 18, false); txt(ctx, TQT(rod.name), bx + 27, by + 40, 10, INK, 700); bx += 54 + gap + 2;
    ctx.fillStyle = 'rgba(34,50,79,.12)'; ctx.fillRect(bx - 4, by + 8, 1.5, 34);
    BB.forEach((b) => { const open = baitOpen(s, b), on = b.id === s.bait, r = { x: bx, y: by, w: bw, h: 50, b }; UI.baits.push(r);
      if (on) { rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.fillStyle = vgrad(ctx, r.y, r.y + r.h, [[0, '#E6F8F2'], [1, '#C9EFE2']]); ctx.fill(); }
      baitIcon(ctx, b.id, r.x + bw / 2, r.y + 18, 1, !open); fitTxt(ctx, open ? TQT(b.name) : `${s.n[b.need[0]] || 0}/${b.need[1]}`, r.x + bw / 2, r.y + 40, open ? 10 : 10.5, bw - 2, open ? INK : MUTED, on ? 700 : 600); bx += bw + gap; });
    if (s.flash > 0) { ctx.fillStyle = `rgba(255,230,150,${s.flash * .35})`; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    for (const q of s.pops) { const u = q.t / 1.6, a = Math.min(1, q.t * 6, (1.6 - q.t) * 2), sc = 1 + Math.max(0, .3 - q.t) * 2; ctx.save(); ctx.globalAlpha = a; ctx.translate(q.x, q.y - u * 50); ctx.scale(sc, sc); ctx.font = `700 22px ${FD}`; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(34,50,79,.6)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(q.text, 0, 0); ctx.fillStyle = q.col; ctx.fillText(q.text, 0, 0); ctx.restore(); }
    s.toasts.forEach((t, i) => { const a = Math.min(1, t.t * 4, (2.8 - t.t) * 2), y = (s.safe || v).y0 + 150 + i * 44; ctx.globalAlpha = a; ctx.font = `700 15px ${FD}`; const w = ctx.measureText(t.text).width + 40; fillRR(ctx, 180 - w / 2, y, w, 36, 18, t.col); txt(ctx, t.text, 180, y + 18.5, 15, '#fff', 700); ctx.globalAlpha = 1; });
  }
  function fightBar(ctx, s, y) {
    const F = s.fight; rr(ctx, 16, y - 26, 328, 74, 22); ctx.fillStyle = 'rgba(255,255,255,.93)'; ctx.fill();
    fitTxt(ctx, TQT(s.fight.jump > 0 ? '¡Salta! ¡Suelta!' : s.holding ? 'Recogiendo…' : 'Mantén para recoger'), 120, y - 10, 13, 190, s.fight.jump > 0 ? '#D9542F' : INK, 700);
    for (let i = 0; i < F.maxMiss; i++) { const x0 = 318 - i * 16; ctx.beginPath(); ctx.arc(x0, y - 10, 5.5, 0, 7); ctx.fillStyle = i < F.maxMiss - F.miss ? '#17A89A' : '#E3E7EC'; ctx.fill(); }
    const x = 32, w = 296, by = y + 4; fillRR(ctx, x, by, w, 14, 7, '#E7ECEF');
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#5BC0A8'); g.addColorStop(.6, '#F5C451'); g.addColorStop(.84, '#FF7A59'); g.addColorStop(1, '#E2413A');
    rr(ctx, x, by, Math.max(14, w * clamp(F.T, 0, 1)), 14, 7); ctx.fillStyle = g; ctx.fill();
    if (F.T > .82 && Math.sin(s.t * 30) > 0) { ctx.strokeStyle = '#E2413A'; ctx.lineWidth = 2; rr(ctx, x - 2, by - 2, w + 4, 18, 9); ctx.stroke(); }
    if (F.slack > .7) txt(ctx, TQT('¡Flojo!'), x + 26, by + 7.5, 10, MUTED, 700);
    ctx.fillStyle = 'rgba(34,50,79,.12)'; ctx.fillRect(x, by + 24, w - 40, 4); ctx.fillStyle = '#3B8FD0'; ctx.fillRect(x, by + 24, (w - 40) * F.prog, 4);
    txt(ctx, Math.max(0, Math.round(F.Z - 5)) + ' m', x + w, by + 26, 10.5, MUTED, 700, 'right');
  }
  function stamp(ctx, x, y, text, t, col) { const u = clamp(t / .45, 0, 1), sc = lerp(2.4, 1, easeOut(u)), a = Math.min(1, u * 1.6); ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(-.18); ctx.scale(sc, sc);
    ctx.strokeStyle = col; ctx.lineWidth = 3.4; rr(ctx, -66, -22, 132, 44, 10); ctx.stroke(); ctx.lineWidth = 1.4; rr(ctx, -60, -16, 120, 32, 7); ctx.stroke(); ctx.font = `700 24px ${FD}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(text, 0, 1.5);
    ctx.fillStyle = 'rgba(255,250,240,.85)'; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(((i * 53) % 130) - 65, ((i * 37) % 44) - 22, .8 + (i % 3) * .5, 0, 7); ctx.fill(); } ctx.restore(); } // textura de tinta (sin agujerear la tarjeta)
  // V10 (Jose 26 dic): especie nueva o tu mejor pieza → la pantalla final de la app, con el pez en grande (los repetidos siguen con su tarjeta rápida)
  const abre = (u) => u.k === 'bait' ? tf('¡Nuevo cebo: {a}!', TQT(u.b.name)) : u.k === 'place' ? tf('¡Nuevo lugar: {a}!', TQT(u.p.name)) : u.k === 'rod' ? tf('¡Nueva caña: {a}!', TQT(u.r.name)) : TQT('¡Libro completo! Eres maestro pescador');
  function grande(s) {
    const c = s.card, f = c.f, cv = root.document.createElement('canvas'); cv.width = 720; cv.height = 390; const g = cv.getContext('2d'); g.scale(2.6, 2.6); drawFish(g, f, 138 + (f.sh === 'eel' ? 0 : 7), 76, fitLen(f, 236, 124), 1, 0, 'full');
    tqSend({ game: 'pesca', ev: 'pez', name: TQT(f.name), kg: fmtKg(c.kg), prev: c.prev ? fmtKg(c.prev) : '', cm: Math.round(lenM(f, c.kg) * 100), r: f.r, rn: TQT(RAR[f.r].name), nuevo: c.isNew, rec: c.rec, esp: species(s), tot: FISH.length, abre: c.unlocks.map(abre), img: cv.toDataURL('image/png') });
  }
  function cardDraw(ctx, s, v) {
    const c = s.card, f = c.f, a = Math.min(1, c.t * 3), y0 = 110 + (1 - easeOut(a)) * 40;
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(12,22,42,.5)'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const h = 396 + c.unlocks.length * 30; fillRR(ctx, 30, y0 + 6, 300, h, 28, 'rgba(0,0,0,.14)'); rr(ctx, 30, y0, 300, h, 28); ctx.fillStyle = vgrad(ctx, y0, y0 + h, [[0, '#FFFFFF'], [1, '#FFF6E9']]); ctx.fill();
    const R = RAR[f.r]; rr(ctx, 130, y0 + 18, 100, 24, 12); ctx.fillStyle = vgrad(ctx, y0 + 18, y0 + 42, [[0, R.col2], [1, R.col]]); ctx.fill(); txt(ctx, TQT(R.name), 180, y0 + 30.5, 12.5, '#fff', 700);
    if (c.rec) { const u = clamp(c.t / .5, 0, 1); ctx.save(); ctx.translate(290, y0 + 30); ctx.rotate(.22 - (1 - u) * .8); ctx.scale(easeOut(u), easeOut(u)); rr(ctx, -40, -14, 80, 28, 14); ctx.fillStyle = vgrad(ctx, -14, 14, [[0, '#FF9A72'], [1, '#F2643F']]); ctx.fill(); txt(ctx, TQT('¡Récord!'), 0, 1, 13.5, '#fff', 700); ctx.restore(); }
    const gx = ctx.createRadialGradient(180, y0 + 118, 10, 180, y0 + 118, 130); gx.addColorStop(0, c.isNew ? 'rgba(255,200,90,.65)' : 'rgba(255,214,130,.5)'); gx.addColorStop(1, 'rgba(255,214,130,0)'); ctx.fillStyle = gx; ctx.fillRect(50, y0 + 46, 260, 150);
    for (let i = 0; i < (c.isNew ? 18 : 10); i++) { const an = i / (c.isNew ? 18 : 10) * 6.28 + c.t * .8, rr2 = 95 + Math.sin(c.t * 3 + i) * 8; ctx.fillStyle = `rgba(255,220,130,${.5 + .4 * Math.sin(c.t * 5 + i)})`; ctx.beginPath(); ctx.arc(180 + Math.cos(an) * rr2, y0 + 118 + Math.sin(an) * rr2 * .45, c.isNew ? 2.4 : 1.8, 0, 7); ctx.fill(); }
    drawFish(ctx, f, 180 + (f.sh === 'eel' ? 0 : 12), y0 + 120 + Math.sin(s.t * 2) * 3, fitLen(f, 230, 120) * (c.isNew ? 1 + .04 * Math.sin(c.t * 3) : 1), 1, s.t * 2, 'full');
    
    if (c.isNew && c.t > .35) stamp(ctx, 245, y0 + 158, TQT('¡NUEVO!'), c.t - .35, '#E8433A');
    txt(ctx, TQT(f.name), 180, y0 + 204, 26, INK, 700);
    txt(ctx, fmtKg(c.kg) + ' · ' + Math.round(lenM(f, c.kg) * 100) + ' cm' + (c.rec ? '  ·  ' + TQT('¡tu mejor pieza!') : ''), 180, y0 + 234, 16, '#E8833A', 700);
    para(ctx, TQT(f.cur), 180, y0 + 268, 252, 15, '#4A5068', 500, 1.35);
    let uy = y0 + 322; c.unlocks.forEach((u) => { rr(ctx, 50, uy - 13, 260, 26, 13); ctx.fillStyle = '#DDF3EC'; ctx.fill(); txt(ctx, u.k === 'bait' ? tf('¡Nuevo cebo: {a}!', TQT(u.b.name)) : u.k === 'place' ? tf('¡Nuevo lugar: {a}!', TQT(u.p.name)) : u.k === 'rod' ? tf('¡Nueva caña: {a}!', TQT(u.r.name)) : TQT('¡Libro completo! Eres maestro pescador'), 180, uy + 1, 13.5, '#1F7A5E', 700); uy += 30; });
    const B = UI.card; B.y = y0 + h - 68; gbutton(ctx, B.x, B.y, B.w, B.h, '#4FD1C1', '#17A89A', '#0F7F74', TQT(c.isNew ? 'Al libro de peces' : 'Seguir pescando'), 18);
    ctx.globalAlpha = 1;
  }
  function bookDraw(ctx, s, v) {
    const bk = s.book; bk.t = (bk.t || 0) + 1 / 60; const op = easeOut(clamp(bk.t / .35, 0, 1));
    ctx.fillStyle = `rgba(12,22,42,${.55 * op})`; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    ctx.save(); ctx.translate(180, 330); ctx.scale(lerp(.6, 1, op), lerp(.6, 1, op)); ctx.rotate((1 - op) * -.08); ctx.translate(-180, -330); ctx.globalAlpha = op;
    const qs = s.safe || v, top = Math.max(qs.y0 + 12, 10), bot = Math.min(qs.y1 - 12, 640); rr(ctx, 10, top, 340, bot - top, 26); ctx.fillStyle = vgrad(ctx, top, bot, [[0, '#FFFBF3'], [1, '#FFF1DD']]); ctx.fill();
    txt(ctx, TQT('Libro de peces'), 180, top + 26, 21, INK, 700); txt(ctx, tf('{a} especies', `${species(s)}/${FISH.length}`), 180, top + 48, 12.5, MUTED, 600);
    bk.close = { x: 304, y: top + 9, w: 36, h: 36 }; fillRR(ctx, 304, top + 9, 36, 36, 18, '#F0E6D4'); txt(ctx, '✕', 322, top + 28, 17, INK, 700);
    bk.tabs = []; [{ id: 'equipo', name: 'Equipo' }].concat(PLACES).forEach((p, i) => { const on = bk.place === p.id, w = 75, tx = 21 + (i % 4) * (w + 4), ty = top + 60 + Math.floor(i / 4) * 32; bk.tabs.push({ x: tx, y: ty, w, h: 28, p }); rr(ctx, tx, ty, w, 28, 14); ctx.fillStyle = on ? vgrad(ctx, ty, ty + 28, [[0, '#4FD1C1'], [1, '#17A89A']]) : '#F0E6D4'; ctx.fill(); ctx.font = `700 12px ${FD}`; const nm = TQT(p.name); const nm2 = ctx.measureText(nm).width > w - 10 ? nm.replace(/^(El|La) /, '') : nm; const lk = p.need && !placeOpen(s, p); if (lk) padlock(ctx, tx + 12, ty + 14, .72, on ? '#fff' : MUTED); fitTxt(ctx, nm2.charAt(0).toUpperCase() + nm2.slice(1), tx + w / 2 + (lk ? 7 : 0), ty + 14.5, 12, w - (lk ? 26 : 10), on ? '#fff' : lk ? MUTED : INK, 700); });
    const TR = Math.max(0, Math.ceil((PLACES.length + 1) / 4) - 2) * 32; // 9.0: con más lugares, las pestañas ocupan 3 filas
    if (bk.place === 'equipo') { bk.cells = []; let y = top + 134 + TR; txt(ctx, TQT('Cañas'), 30, y, 14, INK, 700, 'left'); y += 14;
      // V10: con 5 cañas y 8 cebos, de dos en dos (antes se salían del libro)
      const two = (L, hh, cell) => { L.forEach((q, i) => cell(q, 22 + (i % 2) * 161, y + Math.floor(i / 2) * (hh + 6), 155)); y += Math.ceil(L.length / 2) * (hh + 6); };
      const para2 = (t, x, yy, w, col, wt) => { let z = 10; ctx.font = `${wt} ${z}px ${FD}`; let L = wrap(ctx, t, w); while ((L.length > 2 || L.some((q) => ctx.measureText(q).width > w)) && z > 7.5) { z -= .5; ctx.font = `${wt} ${z}px ${FD}`; L = wrap(ctx, t, w); } L.slice(0, 2).forEach((q, i) => txt(ctx, q, x, yy + (L.length > 1 ? (i - .5) * z * 1.15 : 0), z, col, wt, 'left')); };
      two(RODS, 48, (r, x, yy, w) => { const open = rodOpen(s, r); rr(ctx, x, yy, w, 48, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.save(); ctx.beginPath(); ctx.rect(x, yy, 40, 48); ctx.clip(); ctx.translate(x + 20, yy + 24); ctx.scale(.72, .72); rodIcon(ctx, r, 0, 0, !open); ctx.restore(); fitTxt(ctx, TQT(r.name), x + 42, yy + 14, 13, w - 62, open ? INK : MUTED, 700, 'left'); para2(open ? `${TQT('Hasta')} ${Math.round(48 * r.dist)} m · ${TQT('aguanta')} ${r.kg} kg` : rodNeed(r), x + 42, yy + 33, w - 50, open ? '#17A89A' : '#E8833A', open ? 600 : 700); if (!open) padlock(ctx, x + w - 13, yy + 13, .72, MUTED); });
      y += 10; txt(ctx, TQT('Cebos'), 30, y, 14, INK, 700, 'left'); y += 14;
      const BD = { lombriz: 'Gusta a casi todos los peces de agua dulce.', maiz: 'Dulce y vistoso: carpas, bogas y koi.', grillo: 'Salta en la superficie: percas y black bass.', gamba: 'El cebo del mar y de los peces grandes.', cuchara: 'Brilla al recogerla: para los cazadores.', mosca: 'Se pesca recogiendo: truchas y salmones de río.', calamar: 'Para los gigantes de mar abierto.', luminoso: 'Brilla en lo más hondo: peces abisales.' };
      two(BAITS, 46, (b, x, yy, w) => { const open = baitOpen(s, b); rr(ctx, x, yy, w, 46, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill(); baitIcon(ctx, b.id, x + 21, yy + 23, .95, !open); fitTxt(ctx, TQT(b.name), x + 42, yy + 13, 12.5, w - 62, open ? INK : MUTED, 700, 'left'); para2(open ? TQT(BD[b.id]) : baitNeed(s, b), x + 42, yy + 32, w - 50, open ? '#4A5068' : '#E8833A', open ? 500 : 700); if (!open) padlock(ctx, x + w - 13, yy + 13, .72, MUTED); });
      ctx.restore(); ctx.globalAlpha = 1; return; }
    const list = FISH.filter((f) => f.p === bk.place), ch = chances(s, bk.place); bk.cells = [];
    const cw = 101, chh = 80, gx = 23, gy = top + 130 + TR;
    list.forEach((f, i) => { const x = gx + (i % 3) * (cw + 6), y = gy + Math.floor(i / 3) * (chh + 5), got = s.n[f.id] > 0, sel = bk.sel === f.id, an = bk.anim && bk.anim.id === f.id ? clamp((bk.t - .5) / .9, 0, 1) : 1; bk.cells.push({ x, y, w: cw, h: chh, f });
      rr(ctx, x, y, cw, chh, 15); ctx.fillStyle = sel ? '#DDF3EC' : '#FFFFFF'; ctx.fill(); if (got) fillRR(ctx, x + 8, y + 8, 8, 8, 4, RAR[f.r].col);
      ctx.save(); rr(ctx, x + 2, y + 2, cw - 4, 50, 13); ctx.clip(); const L = fitLen(f, cw - 22, 40);
      if (got && an < 1) { drawFish(ctx, f, x + cw / 2 + 5, y + 29, L, 1, 0, 'unknown'); ctx.globalAlpha = op * an; ctx.save(); ctx.translate(x + cw / 2 + 5, y + 29); ctx.scale(1 + (1 - an) * .6, 1 + (1 - an) * .6); drawFish(ctx, f, 0, 0, L, 1, 0, 'full'); ctx.restore(); ctx.globalAlpha = op; }
      else drawFish(ctx, f, x + cw / 2 + (f.sh === 'eel' ? 0 : 5), y + 29, L, 1, 0, got ? 'full' : 'unknown'); ctx.restore();
      if (bk.anim && bk.anim.id === f.id && bk.t > .5 && bk.t < 2.2) { const u = (bk.t - .5) / 1.7; for (let k = 0; k < 10; k++) { const a2 = k / 10 * 6.28 + u * 3; ctx.fillStyle = `rgba(255,200,80,${1 - u})`; ctx.beginPath(); ctx.arc(x + cw / 2 + Math.cos(a2) * (20 + u * 40), y + 29 + Math.sin(a2) * (12 + u * 24), 2.4, 0, 7); ctx.fill(); } ctx.strokeStyle = `rgba(255,190,60,${1 - u})`; ctx.lineWidth = 3; rr(ctx, x - 2, y - 2, cw + 4, chh + 4, 17); ctx.stroke(); }
      ctx.font = `700 12px ${FD}`; const nm = got ? TQT(f.name) : '???', fs = ctx.measureText(nm).width > cw - 10 ? 10 : 12; txt(ctx, nm, x + cw / 2, y + 58, fs, got ? INK : MUTED, 700);
      const pc = ch[f.id] > 0 ? Math.max(1, Math.round(ch[f.id] * 100)) + ' %' : '—'; txt(ctx, (got ? `×${s.n[f.id]} · ` : '') + pc, x + cw / 2, y + 71, 10.5, ch[f.id] > 0 ? '#17A89A' : MUTED, 700); });
    // ficha grande: dibujo del pez, curiosidad, récord, tamaño máximo
    const f = FBY[bk.sel] || list[0], dy = gy + Math.ceil(list.length / 3) * (chh + 5) + 2, got = s.n[f.id] > 0, dh = bot - dy - 30;
    if (dh > 90) { rr(ctx, 20, dy, 320, dh, 18); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      // 7.3: el texto nunca se sale de la ficha: se mide primero y el dibujo del pez se queda con lo que sobra
      const maxCm = Math.round(lenM(f, f.kg[1]) * 100), info = got ? `${TQT('Récord')}: ${fmtKg(s.best[f.id])} · ${TQT('Hasta')} ${maxCm} cm ${TQT('y')} ${fmtKg(f.kg[1])}` : `${TQT('Rareza')}: ${TQT(RAR[f.r].name)} · ${TQT('Hasta')} ${maxCm} cm`;
      const curT = got ? TQT(f.cur) : TQT('Aún no lo has pescado.'), tipT = `${TQT(TIMEN[f.t])} · ${TQT(tec(f) === 'recogida' ? 'Pica mientras recoges' : 'Pica con el cebo quieto')} · ${tf('Cebos: {a}', BAITS.filter((b) => f.b[b.id]).map((b) => TQT(b.name)).join(', '))}`;
      ctx.font = `500 12.5px ${FD}`; const curL = wrap(ctx, curT, 296).length; ctx.font = `600 11.5px ${FD}`; const tipL = wrap(ctx, tipT, 296).length;
      const need = (c1, t1) => 70 + (c1 ? curL * 16.25 + 4 : 0) + (t1 ? tipL * 14.95 + 2 : 0); let sc = true, stp = true;
      if (dh - need(1, 1) < 58) sc = false; if (!sc && dh - need(0, 1) < 46) stp = false;
      const big = Math.max(34, Math.min(120, dh - need(sc, stp)));
      ctx.save(); rr(ctx, 20, dy, 320, dh, 18); ctx.clip();
      ctx.save(); rr(ctx, 26, dy + 6, 308, big, 14); ctx.clip(); ctx.fillStyle = vgrad(ctx, dy, dy + big, [[0, '#EAF6FB'], [1, '#D3ECF5']]); ctx.fillRect(26, dy + 6, 308, big); drawFish(ctx, f, 180, dy + 6 + big / 2, fitLen(f, 250, big - 18), 1, s.t * 1.5, got ? 'full' : 'unknown'); ctx.restore();
      let ly = dy + big + 22; fitTxt(ctx, got ? TQT(f.name) : '???', 180, ly, 16, 296, INK, 700); ly += 20;
      fitTxt(ctx, info, 180, ly, 12, 300, '#E8833A', 700); ly += 18;
      if (sc) ly += para(ctx, curT, 180, ly, 296, 12.5, '#4A5068', 500, 1.3) + 4;
      if (stp) para(ctx, tipT, 180, ly + 2, 296, 11.5, '#17A89A', 600, 1.3);
      ctx.restore(); }
    const lockP = PLACES.find((q) => q.id === bk.place);
    if (lockP && lockP.need && !placeOpen(s, lockP)) { ctx.font = `700 11px ${FD}`; const lt = placeNeed(lockP), lw = Math.min(280, ctx.measureText(lt).width); padlock(ctx, 180 - lw / 2 - 9, bot - 14, .72, '#E8833A'); fitTxt(ctx, lt, 186, bot - 13, 11, 280, '#E8833A', 700); }
    else txt(ctx, tf('% con {a} a esta hora', TQT((BAITS.find((b) => b.id === s.bait) || BAITS[0]).name)), 180, bot - 13, 10.5, MUTED, 600);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function pickerDraw(ctx, s, v) { // elegir lugar
    ctx.fillStyle = 'rgba(12,22,42,.5)'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); const nC = PLACES.length > 10 ? 3 : 2, cwP = nC === 3 ? 96 : 142, stP = nC === 3 ? 101 : 150, xP = nC === 3 ? 31 : 34, rowsP = Math.ceil(PLACES.length / nC), hP = 70 + rowsP * 86, y0 = Math.max(16, Math.round((640 - hP) / 2)); rr(ctx, 20, y0, 320, hP, 26); ctx.fillStyle = vgrad(ctx, y0, y0 + hP, [[0, '#FFFFFF'], [1, '#FFF4E4']]); ctx.fill();
    txt(ctx, TQT('¿Dónde pescamos?'), 180, y0 + 30, 19, INK, 700); s.pickHits = [];
    PLACES.forEach((p, i) => { const x = xP + (i % nC) * stP, y = y0 + 56 + Math.floor(i / nC) * 86, open = placeOpen(s, p), on = p.id === s.place, b = { x, y, w: cwP, h: 78, p }; s.pickHits.push(b);
      rr(ctx, x, y, cwP, 78, 18); ctx.fillStyle = on ? vgrad(ctx, y, y + 78, [[0, '#4FD1C1'], [1, '#17A89A']]) : open ? '#FFFFFF' : '#F1ECE3'; ctx.fill();
      const n = species(s, p.id), tot = FISH.filter((f) => f.p === p.id).length; fitTxt(ctx, TQT(p.name), x + cwP / 2, y + 30, 14.5, cwP - 10, on ? '#fff' : open ? INK : MUTED, 700);
      if (!open) { padlock(ctx, x + cwP / 2, y + 13, .72, MUTED); fitTxt(ctx, placeNeedS(p), x + cwP / 2, y + 54, 11.5, cwP - 12, '#E8833A', 700); } else fitTxt(ctx, `${n}/${tot} ${TQT('especies')}`, x + cwP / 2, y + 54, 11.5, cwP - 12, on ? '#E8FFFA' : '#17A89A', 600); });
  }
  // V10: la miniatura de los lugares nuevos es el PROPIO paisaje del juego (se pinta una vez y se guarda)
  const PTH = {};
  function stub(place, tod) { return { t: 7, tod, place, spots: [], shadows: [], rings: [], parts: [], flies: Array.from({ length: 18 }, (_, i) => ({ x: (i * 67) % 360, y: 205 + (i * 97) % 150, ph: i, sp: .6 })), birds: [], jumpers: [], phase: 'idle', cam: { z: 1 } }; }
  function paisaje(ctx, place, tod, v) { const s = stub(place, tod); world(ctx, s, v, sky(tod)); }
  function placeThumb(ctx, id, x, y, w, h, night) {
    if (LAND2[id]) { const key = id + (night ? 'n' : 'd'); let T = PTH[key]; if (!T) { T = PTH[key] = root.document.createElement('canvas'); T.width = 420; T.height = 280; const c = T.getContext('2d'); const V = id === 'volcan' ? [1.17, 32, 178] : id === 'altamar' ? [1.75, 20, 92] : [1.4, 30, 118]; c.scale(V[0], V[0]); c.translate(-V[1], -(HY - V[2])); paisaje(c, id, night ? .88 : .3, { x0: 0, x1: 360, y0: 0, y1: 640 }); } ctx.save(); rr(ctx, x, y, w, h, 16); ctx.clip(); ctx.drawImage(T, x, y, w, h); ctx.restore(); return; }
    ctx.save(); rr(ctx, x, y, w, h, 16); ctx.clip(); const hy = y + h * .55, g = (y0, y1, st) => vgrad(ctx, y0, y1, st);
    const pal = { lago: ['#6FB6EE', '#E8F6FF', '#4FA7C7', '#1E5A7E'], rio: ['#7DB7E8', '#E6F4FF', '#5FA9C4', '#2A6A6E'], mar: ['#4E78B0', '#FFB98A', '#5C8CB8', '#1E3A5E'], tropical: ['#58B4F0', '#E2F6FF', '#5FD6D0', '#138C9A'], helado: ['#8FB8E6', '#F2F8FF', '#B9CFE2', '#3E6080'], pantano: ['#9DB6A0', '#F3E2C2', '#6F8A5A', '#2C4426'], cascada: ['#7FB8E8', '#EAF6FF', '#86CBD9', '#1F5E70'], fiordo: ['#7F9CC0', '#E4EEF8', '#4F7F9E', '#14324A'], arrecife: ['#4FB8F2', '#E2F8FF', '#58E6E2', '#0E8FA8'] }[id] || ['#6FB6EE', '#E8F6FF', '#4FA7C7', '#1E5A7E'];
    ctx.fillStyle = g(y, hy, [[0, pal[0]], [1, pal[1]]]); ctx.fillRect(x, y, w, h); ctx.fillStyle = g(hy, y + h, [[0, pal[2]], [1, pal[3]]]); ctx.fillRect(x, hy, w, h);
    const mt = (cx, mh, mw, c, snow) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(cx - mw, hy); ctx.lineTo(cx, hy - mh); ctx.lineTo(cx + mw, hy); ctx.fill(); if (snow) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(cx - mw * .28, hy - mh * .72); ctx.lineTo(cx, hy - mh); ctx.lineTo(cx + mw * .28, hy - mh * .72); ctx.lineTo(cx + mw * .1, hy - mh * .78); ctx.lineTo(cx - mw * .1, hy - mh * .74); ctx.fill(); } };
    if (id === 'lago' || id === 'helado') { mt(x + w * .3, h * .38, w * .3, id === 'helado' ? '#9FB4D2' : '#8EA2C8', true); mt(x + w * .7, h * .3, w * .28, id === 'helado' ? '#B4C6DE' : '#9AAED0', true); for (let k = 0; k < 14; k++) { const tx = x + k * w / 13, th = 6 + (k % 3) * 2; ctx.fillStyle = id === 'helado' ? '#3E5E5E' : '#3F6E55'; ctx.beginPath(); ctx.moveTo(tx, hy - th); ctx.lineTo(tx + 3, hy); ctx.lineTo(tx - 3, hy); ctx.fill(); if (id === 'helado') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(tx, hy - th); ctx.lineTo(tx + 1.4, hy - th * .55); ctx.lineTo(tx - 1.4, hy - th * .55); ctx.fill(); } } }
    else if (id === 'rio') { ctx.fillStyle = '#86AE78'; ctx.fillRect(x, hy - 10, w, 10); for (let k = 0; k < 9; k++) { const tx = x + 6 + k * w / 9; ctx.fillStyle = '#EDEAE0'; ctx.fillRect(tx, hy - 22, 1.5, 14); ell(ctx, tx, hy - 24, 5, 7, k % 2 ? '#B9D97C' : '#9CC46A'); } }
    else if (id === 'mar') { ctx.fillStyle = '#C8B48C'; ctx.beginPath(); ctx.moveTo(x, hy); ctx.quadraticCurveTo(x + w * .2, hy - h * .2, x + w * .45, hy); ctx.fill(); ctx.fillStyle = '#F4F1E8'; ctx.fillRect(x + w * .18, hy - h * .4, 6, h * .22); ctx.fillStyle = '#E2574C'; ctx.fillRect(x + w * .18, hy - h * .33, 6, 4); ell(ctx, x + w * .75, hy - h * .3, 9, 9, '#FFC27A'); }
    else if (id === 'tropical') { ctx.fillStyle = '#7BBF8A'; ctx.beginPath(); ctx.moveTo(x + w * .3, hy); ctx.quadraticCurveTo(x + w * .65, hy - h * .25, x + w, hy - h * .05); ctx.lineTo(x + w, hy); ctx.fill(); for (const tx of [.5, .62, .78]) { ctx.strokeStyle = '#8A6A44'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w * tx, hy); ctx.quadraticCurveTo(x + w * tx + 3, hy - 14, x + w * tx + 2, hy - 22); ctx.stroke(); ctx.fillStyle = '#3F8A52'; for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .65; ctx.beginPath(); ctx.moveTo(x + w * tx + 2, hy - 22); ctx.lineTo(x + w * tx + 2 + Math.cos(a) * 11, hy - 22 + Math.sin(a) * 11 + 6); ctx.lineTo(x + w * tx + 2, hy - 20); ctx.fill(); } } }
    else if (id === 'pantano') { for (let k = 0; k < 5; k++) { const tx = x + 10 + k * w / 4.5; ctx.fillStyle = '#3F5A3A'; ctx.fillRect(tx - 1.5, hy - 14, 3, 14); ell(ctx, tx, hy - 20, 13, 8, k % 2 ? '#6E8C52' : '#7E9A5E'); ctx.strokeStyle = 'rgba(110,140,80,.8)'; ctx.lineWidth = 1; for (let q = -3; q <= 3; q++) { ctx.beginPath(); ctx.moveTo(tx + q * 3, hy - 16); ctx.lineTo(tx + q * 3.4, hy - 4); ctx.stroke(); } } }
    else if (id === 'cascada') { mt(x + w * .25, h * .42, w * .28, '#7F95B4', true); mt(x + w * .75, h * .38, w * .3, '#8EA2C0', true); ctx.fillStyle = '#EAF6FC'; ctx.fillRect(x + w * .48, hy - h * .36, w * .06, h * .36); for (let k = 0; k < 10; k++) { const tx = x + k * w / 9; if (Math.abs(tx - (x + w * .51)) < 10) continue; ctx.fillStyle = '#3F7458'; ctx.beginPath(); ctx.moveTo(tx - 4, hy); ctx.lineTo(tx, hy - 12); ctx.lineTo(tx + 4, hy); ctx.fill(); } }
    else if (id === 'fiordo') { ctx.fillStyle = '#6E7A86'; ctx.beginPath(); ctx.moveTo(x, hy); ctx.lineTo(x, y + h * .1); ctx.lineTo(x + w * .3, hy); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + w, hy); ctx.lineTo(x + w, y + h * .12); ctx.lineTo(x + w * .7, hy); ctx.fill(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.moveTo(x, y + h * .1); ctx.lineTo(x + w * .08, y + h * .22); ctx.lineTo(x, y + h * .24); ctx.fill(); ctx.fillStyle = '#B8402E'; ctx.fillRect(x + w * .3, hy - 6, 7, 5); }
    else if (id === 'arrecife') { ctx.fillStyle = '#F0DBA8'; ctx.beginPath(); ctx.moveTo(x + w * .55, hy); ctx.quadraticCurveTo(x + w * .72, hy - 8, x + w * .9, hy); ctx.fill(); ctx.strokeStyle = '#9C7A50'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w * .7, hy - 3); ctx.lineTo(x + w * .72, hy - 18); ctx.stroke(); ell(ctx, x + w * .72, hy - 19, 9, 3, '#58B060'); for (const [fx, fy, c] of [[.25, .75, '#F2D24A'], [.4, .85, '#E8823A'], [.6, .8, '#2F6FB0']]) ell(ctx, x + w * fx, y + h * fy, 5, 2.5, c); }
    if (night) { ctx.fillStyle = 'rgba(10,22,58,.45)'; ctx.fillRect(x, y, w, h); }
    ctx.restore();
  }
  // carrusel: el elegido grande en el centro y los vecinos pequeños a los lados; se cambia deslizando o tocando
  // CARRUSEL tipo portadas (reutilizable en otros juegos): infinito, se arrastra con el dedo y se anima al soltar;
  // el elegido grande en el centro y UN vecino pequeño y más transparente a cada lado; todo recortado dentro de la tarjeta.
  function carousel(ctx, s, key, items, idx, y, h, drawItem) {
    const n = items.length, cx = 180, bw = h * 1.5, gap = bw * .78; s.car = s.car || {}; const C = s.car[key] || (s.car[key] = { pos: idx });
    let d = idx - C.pos; d -= Math.round(d / n) * n; C.pos += d * Math.min(1, 1 / 60 * 10); if (Math.abs(d) < .002) C.pos = idx; // se acerca al objetivo por el camino más corto
    const drag = s.carDown && s.carDown.key === key ? (s.carDown.x - s.carDown.cx) / gap : 0, pos = C.pos + drag;
    s.carRects = s.carRects || {}; s.carRects[key] = { y, h, n };
    ctx.save(); rr(ctx, 18, y - 6, 324, h + 12, 18); ctx.clip();
    const slots = []; for (let k = Math.floor(pos) - 2; k <= Math.floor(pos) + 2; k++) { const u = k - pos; if (Math.abs(u) > 1.7) continue; slots.push([u, ((k % n) + n) % n]); }
    slots.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])); // lo lejano primero, el del centro encima
    for (const [u, i] of slots) { const a = Math.min(1, Math.abs(u)), sc = 1 - .36 * a, w = bw * sc, hh = h * sc, x = cx + u * gap - w / 2;
      ctx.globalAlpha = 1 - .55 * a;
      rr(ctx, x, y + (h - hh) / 2 + 4, w, hh, 16); ctx.fillStyle = `rgba(20,30,50,${.12 * (1 - a)})`; ctx.fill();
      drawItem(ctx, items[i], x, y + (h - hh) / 2, w, hh, a < .5); }
    ctx.restore(); ctx.globalAlpha = 1;
    for (let i = 0; i < n; i++) { ctx.fillStyle = i === idx ? '#17A89A' : 'rgba(34,50,79,.2)'; ctx.beginPath(); ctx.arc(cx + (i - (n - 1) / 2) * 10, y + h + 12, i === idx ? 3.2 : 2.4, 0, 7); ctx.fill(); }
  }
  const TODS = [['Amanecer', .02], ['Día', .3], ['Atardecer', .71], ['Noche', .88]];
  const todIdx = (t) => { const n = todName(t); return n === 'Amanecer' ? 0 : n === 'Atardecer' ? 2 : n === 'Noche' ? 3 : 1; };
  function menuDraw(ctx, s, v) {
    ctx.fillStyle = vgrad(ctx, v.y0, v.y1, [[0, 'rgba(12,22,42,0)'], [1, 'rgba(12,22,42,.35)']]); ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const y = 92, h = 516; rr(ctx, 14, y + 6, 332, h, 28); ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fill(); rr(ctx, 14, y, 332, h, 28); ctx.fillStyle = vgrad(ctx, y, y + h, [[0, '#FFFFFF'], [1, '#FFF4E4']]); ctx.fill();
    txt(ctx, TQT('Pesca con Tiny'), 180, y + 30, 24, INK, 700);
    const tot = Object.values(s.n).reduce((a, b) => a + b, 0); let bestF = null, bk = 0; for (const k in s.best) if (s.best[k] > bk) { bk = s.best[k]; bestF = FBY[k]; }
    fitTxt(ctx, `${species(s)}/${FISH.length} ${TQT('especies')} · ${tot} ${TQT('capturas')}` + (bestF ? ` · ${TQT(bestF.name)} ${fmtKg(bk)}` : ''), 180, y + 56, 12.5, 300, MUTED, 600);
    s.carSel = s.carSel || {}; const pi = s.carSel.place != null ? s.carSel.place : PLACES.findIndex((q) => q.id === s.place), night = todIdx(s.tod) === 3;
    carousel(ctx, s, 'place', PLACES, pi, y + 72, 118, (c, p, x, yy, w, hh, big) => { placeThumb(ctx, p.id, x, yy, w, hh, night); const open = placeOpen(s, p); rr(ctx, x, yy + hh - (big ? 30 : 22), w, big ? 30 : 22, 0); ctx.save(); rr(ctx, x, yy, w, hh, 16); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(x, yy + hh - (big ? 30 : 22), w, 30); ctx.restore(); const n = species(s, p.id), tt = FISH.filter((f) => f.p === p.id).length; if (!open) { ctx.save(); rr(ctx, x, yy, w, hh, 16); ctx.clip(); ctx.fillStyle = 'rgba(236,232,224,.5)'; ctx.fillRect(x, yy, w, hh); ctx.restore(); padlock(ctx, x + w / 2, yy + (hh - (big ? 30 : 22)) / 2, big ? 2.1 : 1.4, '#6E7891'); } fitTxt(ctx, TQT(p.name) + (big && open ? `  ·  ${n}/${tt}` : ''), x + w / 2, yy + hh - (big ? 15 : 11), big ? 14 : 10, w - 12, open ? INK : MUTED, 700); if (big) { ctx.strokeStyle = '#17A89A'; ctx.lineWidth = 3; rr(ctx, x, yy, w, hh, 16); ctx.stroke(); } });
    const ti = todIdx(s.tod);
    carousel(ctx, s, 'tod', TODS, ti, y + 216, 82, (c, it, x, yy, w, hh, big) => { rr(ctx, x, yy, w, hh, 16); ctx.fillStyle = big ? vgrad(ctx, yy, yy + hh, [[0, '#4FD1C1'], [1, '#17A89A']]) : '#F2EEE6'; ctx.fill(); ctx.save(); ctx.translate(x + w / 2, yy + hh * .38); ctx.scale(big ? 1.3 : .9, big ? 1.3 : .9); todIcon(ctx, 0, 0, it[1]); ctx.restore(); fitTxt(ctx, TQT(it[0]), x + w / 2, yy + hh * .78, big ? 13 : 10, w - 8, big ? '#fff' : INK, 700); });
    const ri = s.carSel.rod != null ? s.carSel.rod : Math.max(0, RODS.findIndex((r) => r.id === s.rodId));
    carousel(ctx, s, 'rod', RODS, ri, y + 326, 72, (c, r, x, yy, w, hh, big) => { const open = rodOpen(s, r); rr(ctx, x, yy, w, hh, 16); ctx.fillStyle = big ? vgrad(ctx, yy, yy + hh, [[0, '#FFE7B8'], [1, '#FCD58C']]) : '#F2EEE6'; ctx.fill(); if (big) { ctx.save(); ctx.translate(x + w * .2, yy + hh / 2); ctx.scale(1.1, 1.1); rodIcon(ctx, r, 0, 0, !open); ctx.restore(); fitTxt(ctx, TQT(r.name), x + w * .65, yy + hh * .4, 14, w * .44, INK, 700); fitTxt(ctx, `${Math.round(48 * r.dist)} m · ${r.kg} kg`, x + w * .65, yy + hh * .68, 11, w * .44, MUTED, 600); } else { ctx.save(); ctx.translate(x + w / 2, yy + hh * .4); ctx.scale(.8, .8); rodIcon(ctx, r, 0, 0, !open); ctx.restore(); fitTxt(ctx, TQT(r.name), x + w / 2, yy + hh * .8, 9, w - 10, INK, 700); } if (!open) padlock(ctx, x + w - 16, yy + 16, big ? 1.1 : .8, '#6E7891'); });
    // 7.3: se ve todo (lugares y cañas bloqueados con candado) y, si el elegido está cerrado, cómo se abre
    const lp = PLACES[pi], lr = RODS[ri], lkT = !placeOpen(s, lp) ? placeNeed(lp) : !rodOpen(s, lr) ? rodNeed(lr) : ''; s.menuLocked = !!lkT;
    s.hintShake = Math.max(0, (s.hintShake || 0) - 1 / 60); const shx = Math.sin(s.hintShake * 40) * s.hintShake * 14;
    if (lkT) { ctx.font = `700 12px ${FD}`; const lw = Math.min(290, ctx.measureText(lkT).width); padlock(ctx, 180 + shx - lw / 2 - 10, y + 421, .8, '#E8833A'); fitTxt(ctx, lkT, 186 + shx, y + 422, 12, 290, '#E8833A', 700); }
    else txt(ctx, TQT('Desliza para cambiar'), 180, y + 422, 11, MUTED, 600);
    s.goB = { x: 80, y: y + 440, w: 200, h: 52 }; if (lkT) gbutton(ctx, s.goB.x, s.goB.y, s.goB.w, s.goB.h, '#D5DCE5', '#B9C3D0', '#98A3B3', TQT('Bloqueado'), 19); else gbutton(ctx, s.goB.x, s.goB.y, s.goB.w, s.goB.h, '#4FD1C1', '#17A89A', '#0F7F74', TQT('¡A pescar!'), 19);
  }
  const TUT = [['Lanza', 'Mantén pulsado y suelta en la franja dorada. Mueve el dedo a los lados para apuntar (a ojo: ¡cuesta pillarle el truco!).'], ['Busca los peces', 'Lanza cerca de las sombras o saltos. Al recoger, mueve el dedo a los lados para guiar el sedal hacia ellos.'], ['¡A pelear!', 'Cuando vibre fuerte, toca. Mantén para recoger, suelta si la tensión sube y desliza hacia donde marque la flecha.']];
  function tutDraw(ctx, s, v) { const [t, b] = TUT[s.tutStep], y = 200; ctx.fillStyle = 'rgba(12,22,42,.45)'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); rr(ctx, 40, y + 5, 280, 210, 26); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fill(); rr(ctx, 40, y, 280, 210, 26); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    txt(ctx, `${s.tutStep + 1}/3`, 180, y + 24, 12, MUTED, 700); txt(ctx, TQT(t), 180, y + 50, 20, INK, 700); para(ctx, TQT(b), 180, y + 80, 236, 13, '#4A5068', 500, 1.32);
    s.tutB = { x: 100, y: y + 146, w: 160, h: 44 }; gbutton(ctx, 100, y + 146, 160, 44, '#4FD1C1', '#17A89A', '#0F7F74', TQT(s.tutStep < 2 ? 'Siguiente' : '¡Vamos!'), 16); }
  // ------------------------------------------------------------------ marco
  let H = null;
  function draw(ctx, s) {
    const v = s.view, C = sky(s.tod), cam = s.cam, z = cam.z, ox = lerp(0, CX - cam.fx, (z - 1) / .75 * .7), oy = lerp(0, 330 - cam.fy, (z - 1) / .75 * .5);
    s.zw = (p) => ({ x: (p.x - cam.fx) * z + cam.fx + ox, y: (p.y - cam.fy) * z + cam.fy + oy }); // mundo → pantalla con el zoom
    ctx.save(); ctx.translate(cam.fx + ox, cam.fy + oy); ctx.scale(z, z); ctx.translate(-cam.fx, -cam.fy); world(ctx, s, v, C); ctx.restore();
    foreground(ctx, s, v, C);
    if (s.phase === 'lifted') { const u = clamp(s.lift.t / 1.0, 0, 1), f = s.lift.f, x = lerp(s.zw(proj(s.lift.X, 0, s.lift.Z)).x, 200, easeOut(u)), y = lerp(s.zw(proj(s.lift.X, 0, s.lift.Z)).y, 300, easeOut(u)), L2 = lerp(40, fitLen(f, 220, 130), easeOut(u)); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(s.t * 9) * .15 * (1 - u) - .1); drawFish(ctx, f, 0, 0, L2, 1, s.t * 8, 'full'); ctx.restore(); for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(200,235,255,.8)'; ctx.beginPath(); ctx.arc(x + Math.sin(i * 2.1) * L2 * .4, y + L2 * .2 + ((s.t * 120 + i * 30) % 80), 2, 0, 7); ctx.fill(); } }
    const nA = clamp((.85 - C.L) * .42, 0, .3); if (nA > 0) { ctx.fillStyle = `rgba(10,22,58,${nA})`; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    fireflies(ctx, s, C);
    if (s.phase === 'bite') { const k = 1 + Math.sin(s.t * 20) * .08; ctx.save(); ctx.translate(92, 380); ctx.scale(k, k); rr(ctx, -16, -16, 32, 32, 16); ctx.fillStyle = vgrad(ctx, -16, 16, [[0, '#FF9A72'], [1, '#F2643F']]); ctx.fill(); txt(ctx, '!', 0, 1, 24, '#fff', 700); ctx.restore(); }
    if (s.foto) return;
    hud(ctx, s, C, v);
    if (s.phase === 'fight' && s.fight.qte) { const Q = s.fight.qte, u = Q.t / Q.win, cx = 180, cy = 330, pop2 = 1 + Math.max(0, .12 - Q.t) * 3; ctx.save(); ctx.translate(cx, cy); ctx.scale(pop2, pop2);
      ctx.fillStyle = 'rgba(20,34,60,.28)'; ctx.beginPath(); ctx.arc(0, 0, 54, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 0, 54, 0, 7); ctx.stroke();
      ctx.strokeStyle = u > .7 ? '#FF7A59' : '#FFFFFF'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - u)); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.62)';
      if (Q.dir === 'TAP') { for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-21 + i * 14, 22, 4.5, 0, 7); ctx.fillStyle = i < Q.taps ? '#FFD45C' : 'rgba(255,255,255,.5)'; ctx.fill(); } ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(0, -6, 16 + Math.sin(s.t * 20) * 2, 0, 7); ctx.fill(); }
      else { const a = { R: 0, D: Math.PI / 2, L: Math.PI, U: -Math.PI / 2 }[Q.dir], sl = Math.sin(s.t * 9) * 5; ctx.rotate(a); ctx.translate(sl, 0); ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(4, -24); ctx.lineTo(4, -11); ctx.lineTo(-28, -11); ctx.lineTo(-28, 11); ctx.lineTo(4, 11); ctx.lineTo(4, 24); ctx.closePath(); ctx.fill(); }
      ctx.restore(); }
    if (s.menu) menuDraw(ctx, s, v);
    if (s.tutStep != null) tutDraw(ctx, s, v);
    if (s.phase === 'card' && s.card && !s.card.big) cardDraw(ctx, s, v);
    if (s.pick) pickerDraw(ctx, s, v);
    if (s.book) bookDraw(ctx, s, v);
  }
  function fireflies(ctx, s, C) { const n = clamp((.6 - C.L) / .3, 0, 1); if (n <= 0 || s.place === 'mar') return; for (const f of s.flies) { const x = f.x + Math.sin(s.t * f.sp + f.ph) * 14, y = f.y + Math.cos(s.t * f.sp * 1.3 + f.ph) * 8, a = n * (.5 + .5 * Math.sin(s.t * 3 * f.sp + f.ph)); const g = ctx.createRadialGradient(x, y, 0, x, y, 7); g.addColorStop(0, `rgba(250,255,170,${a})`); g.addColorStop(1, 'rgba(250,255,170,0)'); ctx.fillStyle = g; ctx.fillRect(x - 7, y - 7, 14, 14); } }
  function toL(e) { const r = H.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left - H.ox) / H.k, y: (e.clientY - r.top - H.oy) / H.k }; }
  const hit = (b, p, pad) => b && p.x >= b.x - (pad || 4) && p.x <= b.x + b.w + (pad || 4) && p.y >= b.y - (pad || 4) && p.y <= b.y + b.h + (pad || 4);
  function seguir(s) { const c = s.card; s.card = null; s.phase = 'idle'; setFace(s, 'calm'); if (c && c.isNew) s.book = { place: c.f.p, sel: c.f.id, anim: { id: c.f.id }, t: 0 }; }
  function onDown(e) {
    if (!H) return; e.preventDefault(); ac(); const s = H.s, p = toL(e);
    try { H.canvas.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
    if (s.book) { const bk = s.book; if (hit(bk.close, p, 8)) { s.book = null; return; } for (const t of bk.tabs) if (hit(t, p)) { bk.place = t.p.id; bk.sel = null; bk.anim = null; return; } for (const c of bk.cells) if (hit(c, p, 2)) { bk.sel = c.f.id; return; } return; }
    if (s.pick) { for (const b of s.pickHits || []) if (hit(b, p)) { if (placeOpen(s, b.p)) { if (s.place !== b.p.id) { s.place = b.p.id; initPlace(s); save(s); } if (s.carSel) delete s.carSel.place; /* 9.0 (Jose 8 dic): el menú de inicio sigue al lugar elegido arriba */ s.pick = false; } else { const pf = PLACES.find((q) => q.id === b.p.from); say(s, tf('Se abre con {a}', `${b.p.need} ${TQT('especies de')} ${TQT(pf.name).toLowerCase()}`), 2.4); } return; } s.pick = false; return; }
    if (s.phase === 'card' && s.card && s.card.big) return; // la pantalla final de la app está encima
    if (s.phase === 'card') { if (hit(UI.card, p, 8) && s.card.t > .4) { const c = s.card; s.card = null; s.phase = 'idle'; setFace(s, 'calm'); if (c.isNew) s.book = { place: c.f.p, sel: c.f.id, anim: { id: c.f.id }, t: 0 }; } return; }
    for (const b of UI.top) if (hit(b, p, 2)) { const calm = s.phase === 'idle';
      if (b.k === 'book') { if (calm) s.book = { place: s.place, sel: null, t: 0 }; else say(s, 'Termina de pescar para abrir el libro', 1.5); }
      else if (b.k === 'place') { if (calm) s.pick = true; else say(s, 'Termina de pescar para cambiar de lugar', 1.5); }
      else say(s, 'El día pasa solo: algunos peces solo salen a ciertas horas', 2.2);
      return; }
    if (s.tutStep != null) { if (hit(s.tutB, p, 6)) { s.tutStep++; if (s.tutStep > 2) { s.tutStep = null; s.tut = 1; save(s); } } return; }
    if (s.menu) { for (const key in s.carRects || {}) { const R = s.carRects[key]; if (p.y >= R.y - 6 && p.y <= R.y + R.h + 14) { s.carDown = { key, x: p.x, cx: p.x }; return; } }
      if (hit(s.goB, p, 6)) { if (s.menuLocked) { s.hintShake = .5; vib(25); return; } s.carSel = {}; s.menu = false; if (s.mus) music(s, true); if (!s.tut) s.tutStep = 0; } return; }
    if (s.phase === 'lifted' || s.phase === 'fly') return;
    const calm = s.phase === 'idle';
    if (hit(UI.rodB, p, 2)) { s.baitSwing = .8; if (!calm) { say(s, 'Cambia de caña cuando no estés pescando', 1.6); return; } const open = RODS.filter((r) => rodOpen(s, r)), i = open.findIndex((r) => r.id === s.rodId), nx = open[(i + 1) % open.length]; s.rodId = nx.id; save(s); say(s, tf('Caña de {a}', TQT(nx.name).toLowerCase()) + ` · ${TQT('hasta')} ${Math.round(48 * nx.dist)} m`, 1.8); const locked = RODS.find((r) => !rodOpen(s, r)); if (locked && open.length === 1) say(s, tf('La caña de {a} se consigue con', TQT(locked.name).toLowerCase()) + ` ${locked.need} ${TQT('especies')}`, 2.4); return; }
    for (const b of UI.baits) if (hit(b, p, 2)) { if (!calm) { say(s, 'Cambia de cebo cuando no estés pescando', 1.6); return; } if (baitOpen(s, b.b)) { s.bait = b.b.id; s.baitSwing = 1; save(s); vib(10); } else say(s, tf('Pesca {a} para conseguirlo', `${b.b.need[1]} × ${TQT(FBY[b.b.need[0]].name)}`), 2.4); return; }
    s.px = p.x; s.py = p.y;
    if (s.phase === 'fight' && s.fight.qte) { const Q = s.fight.qte; if (Q.dir === 'TAP') Q.taps++; else { Q.ox = p.x; Q.oy = p.y; } }
    s.holding = true; s.downX = p.x; s.drag = 0; s.aim0 = 0; s.aim = 0;
    if (s.phase === 'idle') startCast(s); else if (s.phase === 'wait' || s.phase === 'bite') tapDuringWait(s);
  }
  function onMove(e) { if (!H) return; const s = H.s, p = toL(e); s.px = p.x; s.py = p.y; if (s.carDown) { const now = performance.now(), cd = s.carDown, dtm = Math.max(1, now - (cd.lt || now - 16)); cd.v = (cd.v || 0) * .6 + ((p.x - cd.cx) / dtm) * .4; cd.lt = now; cd.cx = p.x; return; } if (s.holding) { s.drag = clamp((p.x - s.downX) / 70, -1, 1); if (s.phase === 'charge') s.aim = clamp(s.aim0 + (p.x - s.downX) / 260, -.28, .28); } }
  const wrapI = (i, n) => ((i % n) + n) % n; // carrusel infinito
  function carStep(s, key, d) { s.carSel = s.carSel || {};
    if (key === 'place') { const cur = s.carSel.place != null ? s.carSel.place : PLACES.findIndex((q) => q.id === s.place), i = wrapI(cur + d, PLACES.length), pl = PLACES[i]; s.carSel.place = i; if (placeOpen(s, pl) && pl.id !== s.place) { s.place = pl.id; initPlace(s); save(s); } if (d) vib(8); }
    else if (key === 'tod') { const i = wrapI(todIdx(s.tod) + d, 4); s.tod = TODS[i][1]; initPlace(s); vib(8); }
    else { const cur = s.carSel.rod != null ? s.carSel.rod : Math.max(0, RODS.findIndex((r) => r.id === s.rodId)), i = wrapI(cur + d, RODS.length); s.carSel.rod = i; if (rodOpen(s, RODS[i])) { s.rodId = RODS[i].id; save(s); } if (d) vib(8); } }
  function onUp(e) { if (!H) return; const s = H.s; if (s.carDown) { const p = toL(e), dx = p.x - s.carDown.x, C = s.car && s.car[s.carDown.key], gap = (s.carRects[s.carDown.key].h * 1.5) * .78; if (C) C.pos -= dx / gap; const fl = dx + clamp((s.carDown.lt && performance.now() - s.carDown.lt < 90 ? s.carDown.v || 0 : 0) * 220, -gap * 3, gap * 3), steps = Math.abs(dx) > 28 || Math.abs(fl) > 40 ? -Math.round(fl / gap) || (fl < 0 ? 1 : -1) : p.x < 92 ? -1 : p.x > 268 ? 1 : 0; /* 7.3: con inercia */ carStep(s, s.carDown.key, steps); s.carDown = null; return; } s.holding = false; s.drag = 0; if (s.phase === 'charge') release(s); }
  function resize() {
    if (!H) return; const c = H.container, cw = c.clientWidth || W; H.canvas.style.height = '0px';
    let ch = c.clientHeight; if (ch < 50) ch = (cw * LH) / W; const dpr = Math.min(2, root.devicePixelRatio || 1); /* 9.0: «va a tirones» → 2× como mucho */
    H.canvas.style.width = cw + 'px'; H.canvas.style.height = ch + 'px'; H.canvas.width = Math.round(cw * dpr); H.canvas.height = Math.round(ch * dpr);
    const F = root.TQ_FIT(cw, ch, W, LH, false); H.k = F.k; H.ox = F.ox; H.oy = F.oy; H.dpr = dpr; H.s.view = F.view; H.s.safe = F.safe; root.__tqResize = resize;
  }
  function frame(now) {
    if (!H) return; const dt = Math.min(0.05, Math.max(0, (now - (H.last || now)) / 1000)); H.last = now;
    if (root.TQ_PAUSE !== true) update(H.s, dt); /* 25 dic: el golf 3D deja una FUNCIÓN con ese nombre; con todo precargado la pesca se quedaba congelada en el móvil */
    const ctx = H.ctx; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, H.canvas.width, H.canvas.height);
    ctx.setTransform(H.k * H.dpr, 0, 0, H.k * H.dpr, H.ox * H.dpr, H.oy * H.dpr); draw(ctx, H.s);
    H.raf = root.requestAnimationFrame(frame);
  }
  function mount(el) {
    if (H) unmount();
    const canvas = document.createElement('canvas'); canvas.style.display = 'block'; canvas.style.touchAction = 'none'; canvas.setAttribute('aria-label', TQT('Pesca con Tiny'));
    el.appendChild(canvas);
    root.TQ_SETMUS = (on) => { if (H) music(H.s, on); }; // botón de música de la barra de la app
    H = { container: el, canvas, ctx: canvas.getContext('2d'), s: createState(), raf: 0, last: 0, k: 1, ox: 0, oy: 0, dpr: 1 };
    resize(); canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp); canvas.addEventListener('pointercancel', onUp);
    if (root.ResizeObserver) { H.ro = new root.ResizeObserver(resize); H.ro.observe(el); } else root.addEventListener('resize', resize);
    H.raf = root.requestAnimationFrame(frame);
  }
  function unmount() {
    if (!H) return; save(H.s); root.cancelAnimationFrame(H.raf);
    H.canvas.removeEventListener('pointerdown', onDown); H.canvas.removeEventListener('pointerup', onUp); H.canvas.removeEventListener('pointercancel', onUp);
    if (H.ro) H.ro.disconnect(); else root.removeEventListener('resize', resize);
    if (H.canvas.parentNode) H.canvas.parentNode.removeChild(H.canvas); H = null;
  }
  root.TQPesca = { mount, unmount, again: () => { if (!H) return; const s = H.s; if (s.phase === 'card' && s.card && s.card.big) { seguir(s); return; } s.phase = 'idle'; s.card = null; s.book = null; },
    foto: (ctx, K) => { if (!H) return false; H.s.foto = 1; try { ctx.setTransform(H.k * K, 0, 0, H.k * K, H.ox * K, H.oy * K); draw(ctx, H.s); } finally { H.s.foto = 0; } return true; }, FISH, BAITS, PLACES, drawFish, fitLen,
    RODS, paisaje, _debug: { get s() { return H && H.s; }, setTod: (t) => { if (H) H.s.tod = t; }, step: (dt) => H && update(H.s, dt), tap: () => H && tapDuringWait(H.s), release: () => H && release(H.s) } };
})(typeof window !== 'undefined' ? window : this);
