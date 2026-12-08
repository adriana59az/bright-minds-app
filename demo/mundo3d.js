/* Mundo 3D de Bright Minds Home
   Cada unidad es una isla-maqueta. Las bases del camino son los niveles.
   Usa variables globales de index.html: G, state, openLesson, sfx. */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { makeScene, sceneKind } from './escenas.js';

const host = document.getElementById('world3d');

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch (e) { return false; }
}

if (host && webglOK()) init();

function init() {
  const C = {
    dirt: 0xB9825A, dirtDark: 0x9A6743, grass: 0x8ED07E, grassSoon: 0xB8CDB4,
    sand: 0xF3DCA2, road: 0x6E7687, white: 0xffffff, ink: 0x1E2A5A,
    sun: 0xFFC93C, coral: 0xEF5B7F, sky: 0x3E95D8, lilac: 0xB9A3E8,
    tree: [0x6CC36A, 0x5AB25C, 0x8FD67C], trunk: 0x8A5A3B, wall: 0xFFF3DE, roof: 0xEF5B7F,
  };
  const ISLE_W = 15, ISLE_D = 12.5, TOP = 1.9, SPACING = 20;

  /* ---------- escena ---------- */
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.querySelector('.w3d-stage').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
  camera.position.set(0, 20, 17);

  scene.add(new THREE.HemisphereLight(0xEAF6FF, 0xC9E3B5, 1.9));
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.3);
  sunLight.position.set(9, 16, 8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  Object.assign(sunLight.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sunLight.shadow.bias = -0.0015;
  scene.add(sunLight, sunLight.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.13 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -2.6; floor.receiveShadow = true;
  scene.add(floor);

  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, {
    enableDamping: true, dampingFactor: 0.08, enablePan: false,
    minPolarAngle: 0.4, maxPolarAngle: 1.1,
    minAzimuthAngle: -0.9, maxAzimuthAngle: 0.9, rotateSpeed: 0.6,
  });

  /* ---------- utilidades ---------- */
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: !!o.flat, ...o.extra });
  function mesh(geo, material, { cast = true, receive = true } = {}) {
    const m = new THREE.Mesh(geo, material); m.castShadow = cast; m.receiveShadow = receive; return m;
  }
  function roundedRect(w, d, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  function slab(w, d, r, h, color, bevel = 0.18) {
    const g = new THREE.ExtrudeGeometry(roundedRect(w, d, r), { depth: h, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
    g.rotateX(-Math.PI / 2);
    return mesh(g, mat(color));
  }
  function canvasTex(draw, w = 256, h = 256) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const FONT = '"Baloo 2", system-ui, sans-serif';
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };

  /* ---------- piezas ---------- */
  function tree(x, z, purple = false) {
    const g = new THREE.Group();
    const h = 0.9 + rnd() * 0.5;
    const trunk = mesh(new THREE.CylinderGeometry(0.13, 0.18, h, 6), mat(C.trunk, { flat: true }));
    trunk.position.y = h / 2; g.add(trunk);
    const col = purple ? C.lilac : C.tree[Math.floor(rnd() * C.tree.length)];
    const puffs = purple ? 4 : 3;
    for (let i = 0; i < puffs; i++) {
      const r = 0.55 + rnd() * 0.3;
      const p = mesh(new THREE.IcosahedronGeometry(r, 1), mat(col, { flat: true }));
      p.position.set((rnd() - 0.5) * 0.6, h + 0.3 + i * 0.32, (rnd() - 0.5) * 0.6);
      g.add(p);
    }
    g.position.set(x, TOP, z); return g;
  }
  function school() {
    const g = new THREE.Group();
    const body = mesh(new THREE.BoxGeometry(2.8, 1.7, 2.2), mat(C.wall)); body.position.y = 0.85; g.add(body);
    const roof = mesh(new THREE.ConeGeometry(2.2, 1.1, 4), mat(C.roof, { flat: true }));
    roof.rotation.y = Math.PI / 4; roof.scale.set(1.05, 1, 0.82); roof.position.y = 2.25; g.add(roof);
    const door = mesh(new THREE.BoxGeometry(0.6, 0.95, 0.06), mat(C.sky)); door.position.set(0, 0.48, 1.11); g.add(door);
    [-0.95, 0.95].forEach(x => { const w = mesh(new THREE.BoxGeometry(0.55, 0.5, 0.06), mat(0xBFE3FA)); w.position.set(x, 1.05, 1.11); g.add(w); });
    const pole = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), mat(0xdddddd)); pole.position.set(1.1, 3.1, 0); g.add(pole);
    const flag = mesh(new THREE.BoxGeometry(0.55, 0.32, 0.03), mat(C.sun)); flag.position.set(1.38, 3.6, 0); g.add(flag);
    g.userData.flag = flag;
    return g;
  }
  function signBoard(text1, text2) {
    const g = new THREE.Group();
    const post = mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6), mat(C.trunk)); post.position.y = 0.7; g.add(post);
    const tex = canvasTex((x, w, h) => {
      x.fillStyle = '#B9773F'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#1E2A5A'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
      x.fillStyle = '#fff'; x.textAlign = 'center';
      x.font = `700 34px ${FONT}`; x.fillText(text1, w / 2, 56);
      let size = 60; x.font = `800 ${size}px ${FONT}`;
      while (x.measureText(text2).width > w - 40 && size > 28) { size -= 2; x.font = `800 ${size}px ${FONT}`; }
      x.fillText(text2, w / 2, 128);
    }, 512, 160);
    const board = mesh(new THREE.BoxGeometry(3.2, 1, 0.12), [mat(C.trunk), mat(C.trunk), mat(C.trunk), mat(C.trunk), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }), mat(C.trunk)]);
    board.position.y = 1.55; g.add(board);
    return g;
  }
  /* ---------- tema de cada isla según su unidad (animales, banderas, tiendas…) ---------- */
  const THEMES = [
    [/people and animals/i, { grass: 0xA6CF6A, deco: ['🦁', '🐘', '🦒', '🦓'] }],
    [/animal|toy|pet/i, { grass: 0x9BDB7C, deco: ['🐶', '🐱', '🐰', '🧸'] }],
    [/hello|english/i, { grass: C.grass, deco: ['👋', '🔤', '💬', '🔢'] }],
    [/classroom|school/i, { grass: 0x8ED39A, deco: ['✏️', '📚', '🎒', '🖍️'] }],
    [/family|body/i, { grass: 0x9FD98A, deco: ['👪', '❤️', '🏠', '😊'] }],
    [/routine|daily/i, { grass: 0x92D3A8, deco: ['⏰', '🪥', '🍳', '🛏️'] }],
    [/hobb|sport/i, { grass: 0x86CF7A, deco: ['⚽', '🎸', '🎨', '🏀'] }],
    [/neighbourhood|town|city/i, { grass: 0x9CCB8E, deco: ['🏪', '🚌', '🚦', '🏥'] }],
    [/happening/i, { grass: 0x8FD88C, deco: ['🪁', '🎠', '🎈', '📸'] }],
    [/yesterday|weekend/i, { grass: 0xA2D486, deco: ['📅', '📸', '🎡', '🍦'] }],
    [/planet|nature/i, { grass: 0x74C66A, deco: ['🌍', '🌋', '🐧', '🐋'] }],
    [/shopping|money/i, { grass: 0xA9D98C, deco: ['🛒', '💰', '🏷️', '🛍️'] }],
    [/life and experiences|experiences|travel|holiday/i, { grass: 0x95D57F, deco: ['✈️', '🧳', '🗺️', '📷'], flags: true }],
    [/future|plans/i, { grass: 0x8CCFA0, deco: ['🚀', '🔭', '⛅', '🌟'] }],
    [/health|wellbeing/i, { grass: 0x93DA8E, deco: ['🍎', '💪', '🩺', '🥦'] }],
    [/choices/i, { grass: 0x9AD39A, deco: ['🤔', '⚖️', '🎢', '🍕'] }],
    [/communication/i, { grass: 0x8DD1A0, deco: ['📱', '✉️', '☎️', '💬'] }],
    [/stor|opinion/i, { grass: 0xA0D492, deco: ['📖', '🏰', '🐉', '✨'] }],
    [/a2 key|exam/i, { grass: 0x8ED48E, deco: ['🏆', '🎓', '📝', '⭐'] }],
  ];
  const themeOf = t => (THEMES.find(([re]) => re.test(t)) || [0, { grass: C.grass, deco: ['⭐', '🎈', '📚', '🌈'] }])[1];
  const emojiTex = {};
  function decoSign(emoji, x, z) { // estampa redonda (blanca con borde tinta) con el dibujo del tema, sobre un poste
    const g = new THREE.Group();
    const post = mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 6), mat(C.trunk)); post.position.y = 0.55; g.add(post);
    const tex = emojiTex[emoji] || (emojiTex[emoji] = canvasTex((x, w, h) => {
      x.fillStyle = '#fff'; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 10, 0, Math.PI * 2); x.fill();
      x.lineWidth = 14; x.strokeStyle = '#1E2A5A'; x.stroke();
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '140px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      x.fillText(emoji, w / 2, h / 2 + 10);
    }));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex })); sp.scale.setScalar(1.45); sp.position.y = 1.75; g.add(sp);
    g.position.set(x, TOP, z); return g;
  }
  // Banderas de países (dibujadas, sin escudos ni marcas) para las islas de viajes y experiencias
  const FLAGS = {
    mx: (x, w, h) => { ['#2F8F4E', '#fff', '#D8343F'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * w / 3, 0, w / 3, h); }); x.fillStyle = '#8B5A2B'; x.beginPath(); x.arc(w / 2, h / 2, h / 8, 0, 7); x.fill(); },
    fr: (x, w, h) => { ['#2A4EA0', '#fff', '#D8343F'].forEach((c, i) => { x.fillStyle = c; x.fillRect(i * w / 3, 0, w / 3, h); }); },
    jp: (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#D8343F'; x.beginPath(); x.arc(w / 2, h / 2, h / 4, 0, 7); x.fill(); },
    br: (x, w, h) => { x.fillStyle = '#2F9E4E'; x.fillRect(0, 0, w, h); x.fillStyle = '#FFD13C'; x.beginPath(); x.moveTo(w / 2, 14); x.lineTo(w - 22, h / 2); x.lineTo(w / 2, h - 14); x.lineTo(22, h / 2); x.fill(); x.fillStyle = '#2A4EA0'; x.beginPath(); x.arc(w / 2, h / 2, h / 5, 0, 7); x.fill(); },
    ca: (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#D8343F'; x.fillRect(0, 0, w / 4, h); x.fillRect(w * 3 / 4, 0, w / 4, h); x.font = `${h * 0.5}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🍁', w / 2, h / 2 + 4); },
    us: (x, w, h) => { for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#fff' : '#D8343F'; x.fillRect(0, i * h / 7, w, h / 7 + 1); } x.fillStyle = '#2A4EA0'; x.fillRect(0, 0, w * 0.45, h * 4 / 7); },
  };
  const flagTex = {};
  function flagPole(code, x, z) {
    const g = new THREE.Group();
    const pole = mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), mat(0xdddddd)); pole.position.y = 1.2; g.add(pole);
    const tex = flagTex[code] || (flagTex[code] = canvasTex((c, w, h) => { FLAGS[code](c, w, h); c.strokeStyle = '#1E2A5A'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); }, 192, 128));
    const flag = mesh(new THREE.PlaneGeometry(1.1, 0.72), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.geometry.translate(0.55, 0, 0); flag.position.set(0.05, 2.0, 0); g.add(flag);
    g.userData.flag = flag; g.position.set(x, TOP, z); return g;
  }
  // Flecha que rebota encima de la base que le falta al niño
  function arrow() {
    const g = new THREE.Group();
    const head = mesh(new THREE.ConeGeometry(0.42, 0.6, 4), mat(C.coral, { flat: true })); head.rotation.x = Math.PI; head.rotation.y = Math.PI / 4; g.add(head);
    const tail = mesh(new THREE.BoxGeometry(0.26, 0.55, 0.26), mat(C.coral)); tail.position.y = 0.52; g.add(tail);
    const rim = mesh(new THREE.ConeGeometry(0.5, 0.7, 4), new THREE.MeshBasicMaterial({ color: C.ink, side: THREE.BackSide })); rim.rotation.x = Math.PI; rim.rotation.y = Math.PI / 4; g.add(rim);
    return g;
  }
  function cloud(x, y, z, s = 1) {
    const g = new THREE.Group();
    [[0, 0, 0, 0.9], [0.9, -0.1, 0.1, 0.7], [-0.9, -0.15, 0, 0.65], [0.3, 0.45, 0, 0.6]].forEach(([a, b, c, r]) => {
      const p = mesh(new THREE.IcosahedronGeometry(r, 1), mat(0xffffff, { flat: true }), { cast: true, receive: false });
      p.position.set(a, b, c); g.add(p);
    });
    g.position.set(x, y, z); g.scale.setScalar(s); return g;
  }
  function bri() {
    const g = new THREE.Group();
    const body = mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.05, 6), mat(C.sun, { flat: true })); body.position.y = 0.95; g.add(body);
    const band = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.16, 6), mat(0xB7C3D6, { flat: true })); band.position.y = 1.55; g.add(band);
    const eraser = mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.34, 12), mat(C.coral)); eraser.position.y = 1.8; g.add(eraser);
    const wood = mesh(new THREE.ConeGeometry(0.32, 0.55, 6), mat(0xF7DDB6, { flat: true })); wood.rotation.x = Math.PI; wood.position.y = 0.15; g.add(wood);
    const lead = mesh(new THREE.ConeGeometry(0.1, 0.17, 6), mat(C.ink)); lead.rotation.x = Math.PI; lead.position.y = -0.06; g.add(lead);
    const eyeM = mat(C.ink);
    [-0.12, 0.12].forEach(x => { const e = mesh(new THREE.SphereGeometry(0.055, 10, 8), eyeM); e.position.set(x, 1.12, 0.29); g.add(e); });
    const smile = mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), eyeM); smile.rotation.z = Math.PI; smile.position.set(0, 0.97, 0.3); g.add(smile);
    g.rotation.z = -0.15; g.scale.setScalar(0.9);
    return g;
  }
  /* El personaje del alumno en 3D: de bloques, con su ropa, peinado y extra */
  function mono3d(a) {
    const g = new THREE.Group();
    const CL = { red: 0xE5484D, orange: 0xF5A048, yellow: 0xFFC93C, green: 0x2F9E62, blue: 0x3E95D8, purple: 0x7E57C2, pink: 0xEF5B7F, black: 0x2A2F45, white: 0xF4F6FA, gray: 0x9AA3B8, brown: 0x8B5A2B };
    const HC = { black: 0x2B1B12, brown: 0x6B3F22, blonde: 0xF1D27A, red: 0xB4452B, blue: 0x3E95D8, pink: 0xEF5B7F };
    const box = (w, h, d, color, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); g.add(m); return m; };
    const skin = new THREE.Color(a.skin || '#F1C08F').getHex();
    const T = CL[a.topC] ?? CL.blue, B = CL[a.bottomC] ?? CL.blue, F = CL[a.shoesC] ?? CL.white, H = HC[a.hairC] ?? HC.brown;
    const dress = a.top === 'dress', longS = ['hoodie', 'sweater', 'jacket'].includes(a.top);
    // zapatos y piernas
    const shoeH = a.shoes === 'boots' ? 0.32 : 0.14;
    [-0.17, 0.17].forEach(x => {
      box(0.3, shoeH, 0.4, F, x, shoeH / 2, 0.04);
      const legC = dress || a.bottom === 'skirt' ? skin : B;
      box(0.28, 0.62 - shoeH, 0.28, legC, x, shoeH + (0.62 - shoeH) / 2, 0);
      if (!dress && a.bottom === 'shorts') box(0.29, 0.3, 0.29, B, x, 0.48, 0);
    });
    if (!dress && a.bottom === 'skirt') { const s = mesh(new THREE.CylinderGeometry(0.3, 0.48, 0.3, 4), mat(B)); s.rotation.y = Math.PI / 4; s.position.y = 0.52; g.add(s); }
    // torso y brazos
    box(0.66, 0.62, 0.36, T, 0, 0.93, 0);
    if (dress) { const s = mesh(new THREE.CylinderGeometry(0.4, 0.58, 0.42, 4), mat(T)); s.rotation.y = Math.PI / 4; s.position.y = 0.5; g.add(s); }
    if (a.top === 'jacket') box(0.16, 0.6, 0.02, CL.white, 0, 0.93, 0.18);
    [-0.45, 0.45].forEach(x => {
      box(0.22, 0.6, 0.24, longS ? T : skin, x, 0.92, 0);
      if (!longS && !dress) box(0.23, 0.22, 0.25, T, x, 1.11, 0);
    });
    // cabeza
    box(0.56, 0.52, 0.5, skin, 0, 1.52, 0);
    const eyeM = mat(C.ink);
    [-0.12, 0.12].forEach((x, i) => {
      const e = a.face === 'wink' && i === 1 ? mesh(new THREE.BoxGeometry(0.1, 0.025, 0.02), eyeM) : mesh(new THREE.SphereGeometry(0.045, 10, 8), eyeM);
      e.position.set(x, 1.56, 0.26); g.add(e);
    });
    if (a.face === 'surprised') { const m = mesh(new THREE.SphereGeometry(0.05, 10, 8), eyeM); m.position.set(0, 1.4, 0.26); g.add(m); }
    else { const smile = mesh(new THREE.TorusGeometry(a.face === 'big smile' ? 0.1 : 0.08, 0.02, 6, 12, Math.PI), eyeM); smile.rotation.z = Math.PI; smile.position.set(0, 1.45, 0.26); g.add(smile); }
    // pelo
    if (a.hair !== 'bald') {
      if (a.hair === 'curly') {
        [[-0.2, 1.82, 0.05], [0, 1.85, 0.05], [0.2, 1.82, 0.05], [-0.2, 1.82, -0.18], [0.2, 1.82, -0.18], [0, 1.85, -0.18], [-0.3, 1.68, -0.05], [0.3, 1.68, -0.05]]
          .forEach(([x, y, z]) => { const b = mesh(new THREE.SphereGeometry(0.15, 10, 8), mat(H)); b.position.set(x, y, z); g.add(b); });
      } else if (a.hair === 'spiky') {
        box(0.6, 0.12, 0.54, H, 0, 1.8, -0.01);
        [[-0.18, 0.1], [0, -0.05], [0.18, 0.1], [0, 0.2]].forEach(([x, z]) => { const c = mesh(new THREE.ConeGeometry(0.1, 0.24, 4), mat(H)); c.position.set(x, 1.95, z - 0.05); g.add(c); });
      } else {
        box(0.6, 0.14, 0.54, H, 0, 1.81, -0.01);
        box(0.6, 0.36, 0.1, H, 0, 1.64, -0.25);
        if (a.hair === 'long') { box(0.62, 0.6, 0.14, H, 0, 1.45, -0.26); [-0.3, 0.3].forEach(x => box(0.06, 0.55, 0.46, H, x, 1.5, -0.02)); }
        if (a.hair === 'pigtails') [-0.38, 0.38].forEach(x => box(0.16, 0.3, 0.16, H, x, 1.58, -0.1));
        if (a.hair === 'bun') { const b = mesh(new THREE.SphereGeometry(0.16, 10, 8), mat(H)); b.position.set(0, 1.96, -0.12); g.add(b); }
      }
    }
    // extras
    if (a.acc === 'cap') { box(0.62, 0.18, 0.56, C.coral, 0, 1.86, 0); box(0.5, 0.04, 0.28, C.coral, 0, 1.79, 0.36); }
    if (a.acc === 'crown') [-0.18, 0, 0.18].forEach(x => { const c = mesh(new THREE.ConeGeometry(0.1, 0.24, 4), mat(C.sun)); c.position.set(x, 2.0, 0); g.add(c); });
    if (a.acc === 'glasses') [-0.12, 0.12].forEach(x => { const r = mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 16), eyeM); r.position.set(x, 1.56, 0.27); g.add(r); });
    if (a.acc === 'headphones') { box(0.64, 0.06, 0.08, C.ink, 0, 1.84, 0); [-0.31, 0.31].forEach(x => box(0.08, 0.2, 0.2, C.sky, x, 1.55, 0)); }
    if (a.acc === 'bow') [-0.1, 0.1].forEach(x => { const c = mesh(new THREE.ConeGeometry(0.08, 0.16, 4), mat(C.coral)); c.rotation.z = x > 0 ? -Math.PI / 2 : Math.PI / 2; c.position.set(0.22 + x, 1.9, 0); g.add(c); });
    g.scale.setScalar(1.15);
    return g;
  }
  const padTex = {};
  function padTexture(kind, label) {
    const key = kind + label;
    if (padTex[key]) return padTex[key];
    const bg = { done: '#FFC93C', now: '#EF5B7F', open: '#FFFFFF', locked: '#D9DEE8', special: '#FFE7A0', specialDone: '#FFC93C' }[kind];
    const fg = { done: '#1E2A5A', now: '#FFFFFF', open: '#1E2A5A', locked: '#8892AA', special: '#1E2A5A', specialDone: '#1E2A5A' }[kind];
    const tx = canvasTex((x, w, h) => {
      x.fillStyle = bg; x.beginPath(); x.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2); x.fill();
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `800 ${kind === 'open' ? 130 : 120}px ${FONT}`;
      x.fillText(label, w / 2, h / 2 + 8);
    });
    return (padTex[key] = tx);
  }

  /* ---------- islas ---------- */
  const SK = { THREE, C: { ...C, green: 0x2F9E62 }, mesh, mat, canvasTex, FONT };
  const SCENE_STILL_T = 4.2;
  let sceneT0 = performance.now(); // la escena empieza desde el principio cada vez que el niño llega a la isla
  const world = new THREE.Group(); scene.add(world);
  let isles = [], pads = [], briObj = null, nowPad = null, focus = 0, flags = [], arrows = [];
  // El muñequito se para en la última base que resolvió (standPad); al resolver otra, salta hasta ella.
  let standPad = null, standId = null, hop = null, lastStand = null;
  const labelsEl = host.querySelector('.w3d-labels');

  function stopLayout(n) {
    const cols = [-5, -1.5, 2];
    const rows = Math.ceil(n / 3);
    const zs = Array.from({ length: rows }, (_, r) => -4 + r * (rows > 1 ? 6.2 / (rows - 1) : 0));
    const pts = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / 3), c = i % 3;
      const x = r % 2 === 0 ? cols[c] : cols[2 - c];
      pts.push(new THREE.Vector3(x, TOP + 0.02, zs[r]));
    }
    return pts;
  }

  function buildIsland(u, i) {
    const g = new THREE.Group(); g.position.x = i * SPACING;
    const soon = !u.pages.length;
    const dirt = slab(ISLE_W, ISLE_D, 1.8, 1.45, C.dirt); dirt.position.y = 0; g.add(dirt);
    const dirtBand = slab(ISLE_W - 0.3, ISLE_D - 0.3, 1.7, 0.4, C.dirtDark, 0.12); dirtBand.position.y = -0.35; g.add(dirtBand);
    const th = themeOf(u.t);
    const grass = slab(ISLE_W + 0.15, ISLE_D + 0.15, 1.85, 0.25, soon ? C.grassSoon : th.grass, 0.14); grass.position.y = 1.5; g.add(grass);

    // árboles en las orillas (la esquina de atrás a la derecha queda libre para la escena)
    seed = 11 + i * 17;
    [[-6.6, -5.2], [-6.6, 3.2, true]].concat(soon ? [[6.2, -5.3]] : []).forEach(([x, z, p]) => g.add(tree(x, z, p)));
    // adornos del tema: estampas con dibujos atrás (y banderas en las islas de viajes)
    if (!soon) {
      const spots = [[-6.7, -1.1], [-4.2, -5.6], [-1.3, -5.7], [1.6, -5.6]];
      if (th.flags) {
        ['mx', 'us', 'jp', 'br', 'fr', 'ca'].slice(0, 3).forEach((c, k) => { const f = flagPole(c, [-4.2, -1.3, 1.6][k], -5.8); g.add(f); flags.push(f.userData.flag); });
        g.add(decoSign(th.deco[0], -6.7, -1.1));
      } else spots.forEach(([x, z], k) => g.add(decoSign(th.deco[k % th.deco.length], x, z)));
    } else [[-6.7, -1.2], [6.5, 1.2], [3.4, -5.4], [-3.2, -5.5]].forEach(([x, z]) => g.add(tree(x, z)));

    const sign = signBoard(`Isla ${i + 1}`, u.t); sign.position.set(4.9, TOP, 3.4); sign.rotation.y = -0.3; g.add(sign);

    if (soon) {
      g.add(cloud(-2, TOP + 2.2, -0.5, 1.4), cloud(2.5, TOP + 2.8, 0.5, 1.2), cloud(0.5, TOP + 1.6, 2, 1));
      g.userData = { soon: true, title: u.t };
      return g;
    }
    // escena animada de la isla según su tema (rutina, alberca, bici, zoológico…)
    const scene3 = makeScene(sceneKind(u.t), SK);
    scene3.group.position.y = TOP; g.add(scene3.group);
    scene3.update(SCENE_STILL_T); // pose inicial, por si no se anima (otra isla o "reducir movimiento")
    g.userData.scene = scene3;

    // lección especial (opcional): una base dorada al final del camino
    const sp = typeof SPECIAL_BY !== 'undefined' ? SPECIAL_BY['g' + state.grade + 'u' + (i + 1)] : null;
    const stops = sp ? [...u.pages, sp] : u.pages;
    const pts = stopLayout(stops.length);
    if (pts.length > 1) {
      const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.3);
      const tube = mesh(new THREE.TubeGeometry(curve, 120, 0.36, 8, false), mat(C.sand), { cast: false });
      tube.scale.y = 0.18; tube.position.y = TOP * 0.82 + 0.05; g.add(tube);
    }
    const nowId = typeof window.nowPageId === 'function' ? window.nowPageId(state.grade) : null;
    const miss = typeof window.missingPages === 'function' ? window.missingPages(state.grade) : null, missing = miss ? miss.ids : [];
    const il = typeof window.isleLocked === 'function' ? window.isleLocked(state.grade, i) : 0; // isla cerrada hasta terminar la anterior
    stops.forEach((p, j) => {
      const done = !!state.done[p.id], trial = typeof pageTrialLocked === 'function' && pageTrialLocked(p), locked = !!(p.locked || !p.ex || trial || il);
      let kind = p.special && !trial && !il ? (done ? 'specialDone' : 'special') : done ? 'done' : locked ? 'locked' : 'open';
      if (kind === 'open' && p.id === nowId) { kind = 'now'; g.userData.hasNow = true; } // la que sigue de la última que terminó
      const label = { done: '✓', locked: '🔒', now: '▶', open: String(j + 1), special: '★', specialDone: '★' }[kind];
      const colors = { done: C.sun, now: C.coral, open: C.white, locked: 0xD9DEE8, special: 0xFFE7A0, specialDone: C.sun };
      const pad = new THREE.Group();
      const base = mesh(new THREE.CylinderGeometry(0.82, 0.9, 0.22, 32), mat(C.ink)); base.position.y = 0.11; pad.add(base);
      const top = mesh(new THREE.CylinderGeometry(0.72, 0.76, 0.32, 32), mat(colors[kind]));
      top.position.y = 0.38; pad.add(top);
      // número o símbolo en un plano plano encima: queda derecho viendo desde el frente
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: padTexture(kind, label), transparent: true, roughness: 0.7 }));
      face.rotation.x = -Math.PI / 2; face.position.y = 0.545; face.receiveShadow = true; pad.add(face);
      pad.position.copy(pts[j]);
      pad.userData = { page: p, locked, trial, il, kind, title: p.special ? '★ Especial +30' : p.t, j };
      top.userData.pad = pad; base.userData.pad = pad;
      pads.push(top, base);
      g.add(pad);
      if (kind === 'now') nowPad = pad;
      // flecha en la que sigue; si ya casi termina la isla (3 o menos), también en las que le faltan
      if (!locked && !done && !p.special && (kind === 'now' || (miss && miss.all && missing.includes(p.id)))) {
        const a = arrow(); a.scale.setScalar(1.3); a.position.set(pad.position.x, pad.position.y + 1.45, pad.position.z); a.userData.base = a.position.y; a.userData.pad = pad; g.add(a); arrows.push(a);
      }
      if (p.id === standId) standPad = pad;
    });
    g.userData.pts = pts;
    return g;
  }

  function clearWorld() {
    // También se liberan los dibujos (texturas) de cada isla: si no, la memoria de la tarjeta de video crece con cada
    // lección terminada y en celulares con poca memoria el mapa se pone negro. Las que se guardan para reusar se quedan.
    const keep = new Set([...Object.values(emojiTex), ...Object.values(flagTex), ...Object.values(padTex)]);
    world.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) [].concat(o.material).forEach(m => { if (m.map && !keep.has(m.map)) m.map.dispose(); m.dispose(); });
    });
    world.clear(); isles = []; pads = []; flags = []; arrows = []; nowPad = null; standPad = null; labelsEl.innerHTML = '';
  }

  function rebuild() {
    clearWorld();
    standId = typeof window.standPageId === 'function' ? window.standPageId(state.grade) : null;
    const units = G[state.grade].units;
    units.forEach((u, i) => { const g = buildIsland(u, i); isles.push(g); world.add(g); });
    const me = typeof window.myAvatar === 'function' ? window.myAvatar() : null;
    briObj = me ? mono3d(me) : bri(); world.add(briObj);
    const nowIsle = isles.findIndex(g => g.userData.hasNow);
    if (rebuild.grade !== state.grade) { focus = nowIsle >= 0 ? nowIsle : 0; rebuild.grade = state.grade; jump(); sceneT0 = performance.now(); }
    placeLabels(); updateNav();
    planHop();
  }

  /* Salto del muñequito: si resolvió una base nueva, brinca desde donde estaba, pasando por las bases de en medio */
  function planHop() {
    const at = standPad || nowPad; hop = null;
    if (!at) { lastStand = null; return; }
    world.updateMatrixWorld(true);
    const key = state.kid + '|' + state.grade, id = standPad ? standId : null;
    const here = { key, id, isle: isles.indexOf(at.parent), j: at.userData.j, pos: at.getWorldPosition(new THREE.Vector3()) };
    const before = lastStand; lastStand = here;
    if (!before || before.key !== key || before.id === id || still) return;
    let path = [before.pos.clone()];
    if (before.isle === here.isle && here.j > before.j + 1) { // pasa por cada base de en medio
      const g = isles[here.isle], pts = g.userData.pts;
      for (let j = before.j + 1; j < here.j; j++) path.push(pts[j].clone().add(g.position));
    }
    path.push(here.pos.clone());
    if (path.length > 6) path = [path[0], ...path.slice(-5)];
    hop = { path, t0: performance.now() + 450, seg: 520 };
    if (here.isle !== focus) goTo(here.isle);
  }

  /* ---------- etiquetas HTML ---------- */
  let labelEls = [];
  function placeLabels() {
    labelsEl.innerHTML = ''; labelEls = [];
    world.children.forEach(g => g.children.forEach(o => {
      if (o.userData && o.userData.page) {
        const d = document.createElement('div');
        d.className = 'w3d-lbl' + (o.userData.kind === 'now' ? ' now' : '');
        d.textContent = o.userData.title;
        labelsEl.appendChild(d); labelEls.push([o, d]);
      }
    }));
  }
  const v = new THREE.Vector3();
  function updateLabels() {
    const w = renderer.domElement.clientWidth, h = renderer.domElement.clientHeight;
    const compact = w < 600; // en celular solo se ve el nombre del nivel que sigue, para que no se encimen
    // Si una etiqueta (HTML, siempre encima del 3D) tapa al muñequito, se hace transparente para que se vea dónde está parado
    let mono = null;
    if (briObj && briObj.visible) {
      const f = briObj.position.clone().project(camera), hd = briObj.position.clone().setY(briObj.position.y + 2.3).project(camera);
      mono = { x: (f.x * 0.5 + 0.5) * w, y0: (-hd.y * 0.5 + 0.5) * h, y1: (-f.y * 0.5 + 0.5) * h + 6 };
    }
    labelEls.forEach(([o, d]) => {
      if (compact && o.userData.kind !== 'now') { d.style.display = 'none'; return; }
      o.getWorldPosition(v); v.y += 0.05; v.z += 1.05; v.project(camera);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      d.style.display = vis ? '' : 'none';
      if (vis) {
        const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
        d.style.transform = `translate(-50%,0) translate(${x}px,${y}px)`;
        d.classList.toggle('behind', !!mono && Math.abs(x - mono.x) < 50 && y + 18 > mono.y0 && y < mono.y1);
      }
    });
  }

  /* ---------- navegación entre islas ---------- */
  const navName = host.querySelector('.w3d-name');
  const prev = host.querySelector('.w3d-prev'), next = host.querySelector('.w3d-next');
  let fly = null;
  // Distancia para que la isla quepa a lo ancho (en celular vertical se aleja la cámara)
  const BASE_DIR = new THREE.Vector3(0, 20, 17).normalize();
  function fitDist() {
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    return Math.min(50, Math.max(26, 7.2 / half));
  }
  function jump() {
    const tx = focus * SPACING;
    controls.target.set(tx, 1.2, 0);
    camera.position.copy(controls.target).addScaledVector(BASE_DIR, fitDist());
    controls.update();
  }
  function goTo(i) {
    const units = G[state.grade].units;
    const was = focus;
    focus = Math.max(0, Math.min(units.length - 1, i));
    const from = controls.target.clone(), fromCam = camera.position.clone();
    const to = new THREE.Vector3(focus * SPACING, 1.2, 0), off = fromCam.clone().sub(from);
    fly = { t0: performance.now(), from, to, off };
    if (focus !== was) sceneT0 = performance.now(); // en la primera o la última isla no se reinicia la escena
    updateNav(); if (typeof sfx === 'function') sfx('tap');
  }
  function updateNav() {
    const units = G[state.grade].units, u = units[focus];
    navName.innerHTML = `<small>Isla ${focus + 1} de ${units.length}</small>${u.t}${u.pages.length ? '' : ' · <em>Muy pronto</em>'}`;
    prev.disabled = focus === 0; next.disabled = focus === units.length - 1;
  }
  prev.addEventListener('click', () => goTo(focus - 1));
  next.addEventListener('click', () => goTo(focus + 1));
  host.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') goTo(focus - 1); if (e.key === 'ArrowRight') goTo(focus + 1); });

  /* ---------- tocar una base ---------- */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let downAt = null, hover = null;
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(pads, false)[0];
    return hit ? hit.object.userData.pad : null;
  }
  renderer.domElement.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointermove', e => {
    hover = pick(e);
    renderer.domElement.style.cursor = hover && !hover.userData.locked ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
    const pad = pick(e); if (!pad) return;
    if (pad.userData.locked) { if (typeof sfx === 'function') sfx('bad'); if (pad.userData.trial && typeof trialGate === 'function') trialGate(); else if (pad.userData.il && window.isleLockToast) window.isleLockToast(pad.userData.il); return; }
    if (typeof sfx === 'function') sfx('tap');
    openLesson(pad.userData.page);
  });

  /* ---------- tamaño y animación ---------- */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const d = fitDist(); controls.minDistance = d * 0.55; controls.maxDistance = d * 1.3;
    if (!fly) { const off = camera.position.clone().sub(controls.target); camera.position.copy(controls.target).add(off.setLength(d)); }
  }
  new ResizeObserver(resize).observe(host);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();
  function loop() {
    requestAnimationFrame(loop);
    if (!host.offsetParent) return;
    const t = clock.getElapsedTime();
    if (fly) {
      const k = Math.min(1, (performance.now() - fly.t0) / 900), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      controls.target.lerpVectors(fly.from, fly.to, e);
      camera.position.copy(controls.target).add(fly.off);
      if (k === 1) {
        fly = null;
        // las islas que ya no se ven vuelven a su pose quieta (si no, se quedan congeladas a medio movimiento)
        isles.forEach((g, i) => { const sc = g.userData.scene; if (sc && i !== focus) sc.update(SCENE_STILL_T); });
      }
    }
    sunLight.position.set(controls.target.x + 9, 16, 8); sunLight.target.position.copy(controls.target);
    const at = standPad || nowPad;
    if (briObj && hop) {
      const k = Math.max(0, (performance.now() - hop.t0) / hop.seg), n = hop.path.length - 1, i = Math.min(n - 1, Math.floor(k)), f = Math.min(1, k - i);
      const a = hop.path[i], b = hop.path[i + 1];
      briObj.position.lerpVectors(a, b, f); briObj.position.y += 0.55 + Math.sin(f * Math.PI) * 1.6;
      briObj.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) * 0.6;
      if (k >= n) { hop = null; if (typeof sfx === 'function') sfx('tap'); }
    } else if (briObj && at) {
      at.getWorldPosition(v);
      briObj.position.set(v.x, v.y + 0.55 + (still ? 0 : Math.abs(Math.sin(t * 2.4)) * 0.18), v.z);
      briObj.rotation.y = still ? 0 : Math.sin(t * 1.6) * 0.3;
    } else if (briObj) briObj.visible = false;
    if (nowPad && !still) nowPad.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
    pads.forEach(m => { const p = m.userData.pad; if (p !== nowPad) p.scale.setScalar(p === hover && !p.userData.locked ? 1.08 : 1); });
    if (!still) flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i) * 0.35; });
    // La flecha va arriba de la cabeza del muñequito cuando él está en esa misma base (antes se encimaban)
    arrows.forEach((a, i) => {
      let base = a.userData.base;
      if (briObj && briObj.visible) {
        a.userData.pad.getWorldPosition(v);
        if (Math.hypot(briObj.position.x - v.x, briObj.position.z - v.z) < 1.3) base = Math.max(base, briObj.position.y + 3.0);
      }
      a.userData.cur = a.userData.cur == null || still ? base : a.userData.cur + (base - a.userData.cur) * 0.15;
      a.position.y = a.userData.cur + (still ? 0 : Math.abs(Math.sin(t * 3.5 + i * 0.6)) * 0.45); if (!still) a.rotation.y = t * 1.2;
    });
    // Escenas: se anima la isla que se ve (y las demás mientras la cámara viaja)
    if (!still) {
      const st = (performance.now() - sceneT0) / 1000;
      isles.forEach((g, i) => { const sc = g.userData.scene; if (sc && (i === focus || fly)) sc.update(st); });
    }
    controls.update();
    renderer.render(scene, camera);
    updateLabels();
  }
  resize(); loop();


  /* ---------- escena 3D del inicio ---------- */
  const heroHost = document.getElementById('hero3d');
  if (heroHost) initHero(heroHost);
  function initHero(el) {
    const r2 = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r2.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    r2.shadowMap.enabled = true; r2.shadowMap.type = THREE.PCFSoftShadowMap;
    r2.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(r2.domElement);
    const sc = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, 2, 0.1, 100);
    sc.add(new THREE.HemisphereLight(0xEAF6FF, 0xC9E3B5, 1.9));
    const L2 = new THREE.DirectionalLight(0xffffff, 2.3); L2.position.set(7, 13, 8); L2.castShadow = true;
    L2.shadow.mapSize.set(1024, 1024); Object.assign(L2.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); L2.shadow.bias = -0.0015;
    sc.add(L2);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.12 }));
    fl.rotation.x = -Math.PI / 2; fl.position.y = -2.2; fl.receiveShadow = true; sc.add(fl);

    // isla redonda con todo lo de la app: escuela, árboles, camino y tres bases
    const isle = new THREE.Group(); sc.add(isle);
    const disc = (r, h, color, y) => { const m = mesh(new THREE.CylinderGeometry(r, r * 0.96, h, 48), mat(color)); m.position.y = y; return m; };
    isle.add(disc(6.2, 1.5, C.dirt, 0.75), disc(5.9, 0.4, C.dirtDark, -0.15), disc(6.35, 0.3, C.grass, 1.6));
    seed = 5;
    [[-4.6, -2.2], [-2.4, -4.6, true], [4.4, 2.6], [1.2, -5.2], [-4.9, 2.2, true], [4.9, -2.4]].forEach(([x, z, p]) => isle.add(tree(x, z, p)));
    const sch = school(); sch.position.set(2.6, TOP - 0.15, -2.4); sch.rotation.y = -0.5; sch.scale.setScalar(0.85); isle.add(sch);
    const hp = [new THREE.Vector3(-3, TOP - 0.13, 1.4), new THREE.Vector3(0, TOP - 0.13, 2.6), new THREE.Vector3(3, TOP - 0.13, 1.2)];
    const curve = new THREE.CatmullRomCurve3(hp);
    const tube = mesh(new THREE.TubeGeometry(curve, 60, 0.36, 8, false), mat(C.sand), { cast: false });
    tube.scale.y = 0.18; tube.position.y = (TOP - 0.13) * 0.82 + 0.05; isle.add(tube);
    const heroPads = [['done', 'A'], ['now', '▶'], ['open', '3']].map(([kind, label], i) => {
      const g = new THREE.Group();
      const colors = { done: C.sun, now: C.coral, open: C.white };
      const base = mesh(new THREE.CylinderGeometry(0.82, 0.9, 0.22, 32), mat(C.ink)); base.position.y = 0.11; g.add(base);
      const top = mesh(new THREE.CylinderGeometry(0.72, 0.76, 0.32, 32), mat(colors[kind])); top.position.y = 0.38; g.add(top);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshStandardMaterial({ map: padTexture(kind, label), transparent: true }));
      face.rotation.x = -Math.PI / 2; face.position.y = 0.545; g.add(face);
      g.position.copy(hp[i]); isle.add(g); return g;
    });
    const b2 = bri(); b2.scale.setScalar(1.1); isle.add(b2);
    isle.add(cloud(-3.5, 6, -3, 0.9), cloud(4, 6.8, -1, 0.7));
    // nubes extra para llenar el recuadro alto (sin sombra, para no ensuciar el piso)
    [cloud(1, 7.4, -6.5, 0.7), cloud(-6, 3.5, 4, 0.6), cloud(6.5, 3, 4.5, 0.55)].forEach(c => { c.traverse(o => { o.castShadow = false; }); isle.add(c); });

    // La cámara se acomoda al tamaño del recuadro: la isla llena el ancho y,
    // si el recuadro es alto (columna derecha), se ve un poco más desde arriba.
    let dirty = true;
    function size() {
      const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
      r2.setSize(w, h, false); cam.aspect = w / h;
      const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)), half = tanV * cam.aspect;
      const tall = THREE.MathUtils.clamp((1.3 - cam.aspect) / 0.6, 0, 1);
      const d = Math.max((7.9 - tall * 0.9) / half, 7.4 / tanV);
      cam.position.copy(new THREE.Vector3(0, 9 + tall * 8, 15.5 - tall * 5).setLength(d));
      cam.lookAt(0, 2.2 - tall * 0.4, 0); cam.updateProjectionMatrix(); dirty = true;
    }
    new ResizeObserver(size).observe(el); size();

    // Bri va de base en base: brinca, espera y sigue.
    // Con "reducir movimiento" del sistema, se mueve suave: la isla se mece
    // despacio y Bri flota en su base, sin brincos. El botón pausa todo.
    let paused = false, t = 0, last = performance.now();
    const pauseBtn = document.getElementById('hero-pause');
    if (pauseBtn) {
      pauseBtn.hidden = false;
      pauseBtn.addEventListener('click', () => {
        paused = !paused;
        pauseBtn.textContent = paused ? '▶' : '❚❚';
        pauseBtn.setAttribute('aria-label', paused ? 'Reanudar animación' : 'Pausar animación');
        pauseBtn.setAttribute('aria-pressed', String(paused));
        dirty = true;
      });
    }
    const tmp = new THREE.Vector3();
    (function heroLoop(now) {
      requestAnimationFrame(heroLoop);
      const dt = Math.max(0, Math.min(0.1, ((now || performance.now()) - last) / 1000)); last = now || performance.now(); // nunca negativo: el primer cuadro puede traer una hora anterior
      if (!el.offsetParent) return;
      if (paused && !dirty) return;
      if (!paused) t += dt;
      dirty = false;
      if (still) {
        isle.rotation.y = Math.sin(t * 0.15) * 0.22;
        tmp.copy(hp[1]);
        b2.position.set(tmp.x, tmp.y + 0.6 + (Math.sin(t * 1.4) + 1) * 0.08, tmp.z);
        b2.rotation.y = Math.sin(t * 0.7) * 0.15;
        sch.userData.flag.rotation.y = Math.sin(t * 1.2) * 0.2;
      } else {
        isle.rotation.y = Math.sin(t * 0.25) * 0.45;
        const seg = (t / 1.4) % 3, i = Math.floor(seg), k = seg - i;
        const a = hp[i], b = hp[(i + 1) % 3];
        const move = Math.min(1, Math.max(0, (k - 0.55) / 0.45));
        tmp.lerpVectors(a, b, move);
        b2.position.set(tmp.x, tmp.y + 0.55 + Math.sin(move * Math.PI) * 1.4 + (move === 0 ? Math.abs(Math.sin(t * 6)) * 0.12 : 0), tmp.z);
        heroPads.forEach((p, j) => p.scale.setScalar(j === i && move === 0 ? 1 + Math.sin(t * 5) * 0.05 : 1));
        sch.userData.flag.rotation.y = Math.sin(t * 3) * 0.35;
      }
      r2.render(sc, cam);
    })();
    el.dataset.ready = '1';
    document.querySelector('.hero-scene')?.setAttribute('hidden', '');
  }

  window.World3D = { rebuild, goTo };
  host.dataset.ready = '1';
  if (typeof renderKid === 'function') renderKid();
}
