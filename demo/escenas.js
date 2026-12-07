/* Escenas animadas de cada isla del mapa 3D (Bright Minds Home)
   Cada unidad tiene su propia escena según su tema: en la isla de rutinas
   un niño se despierta, se levanta y barre; en la de pasatiempos uno se
   avienta a la alberca, otro toca la guitarra y otro pinta; en la del barrio
   pasa una bici… Todo es dibujo propio, de bloques, sin personajes conocidos.

   La escena ocupa la franja derecha de la isla (x 3.4 a 7.2, z -5.4 a 2.6)
   y la franja de enfrente (z 4 a 6). Las bases del camino quedan libres.
   makeScene(tipo, K) regresa { group, update(t) }: t son los segundos desde
   que el niño llegó a la isla, así la escena empieza desde el principio. */

/* Qué escena va con cada unidad (por el nombre de la unidad, en inglés) */
const KINDS = [
  [/people and animals/i, 'zoo'],
  [/animal|toy|pet/i, 'pets'],
  [/hello|english/i, 'hello'],
  [/classroom|school/i, 'classroom'],
  [/family|body/i, 'family'],
  [/about me|birthday/i, 'birthday'],
  [/house|home/i, 'house'],
  [/food|drink/i, 'food'],
  [/cloth|weather/i, 'weather'],
  [/routine|daily/i, 'routine'],
  [/hobb|sport/i, 'hobbies'],
  [/neighbourhood|town|city/i, 'town'],
  [/happening/i, 'park'],
  [/yesterday|weekend/i, 'fair'],
  [/planet|nature/i, 'planet'],
  [/shopping|money/i, 'shop'],
  [/life and experiences|travel|holiday/i, 'travel'],
  [/experiences/i, 'camp'],
  [/future|plans/i, 'rocket'],
  [/health|wellbeing/i, 'health'],
  [/choices/i, 'choices'],
  [/communication/i, 'mail'],
  [/stor|opinion/i, 'stories'],
  [/a2 key|exam/i, 'goal'],
];
export const sceneKind = title => (KINDS.find(([re]) => re.test(title)) || [0, 'hello'])[1];

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (x, a, b) => clamp((x - a) / (b - a));
const ease = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const mix = (a, b, k) => a + (b - a) * k;
const pong = x => { const f = ((x % 2) + 2) % 2; return f < 1 ? f : 2 - f; }; // 0→1→0

export function makeScene(kind, K) {
  const { THREE, C } = K;
  const cache = {};
  const M = (c, extra) => {
    const key = c + (extra ? JSON.stringify(extra) : '');
    return cache[key] || (cache[key] = K.mat(c, { extra }));
  };
  const root = new THREE.Group();

  /* ---------- piezas sencillas ---------- */
  const put = (m, x, y, z, p) => { m.position.set(x, y, z); (p || root).add(m); return m; };
  const box = (w, h, d, c, x = 0, y = 0, z = 0, p) => put(K.mesh(new THREE.BoxGeometry(w, h, d), M(c)), x, y, z, p);
  const cyl = (rt, rb, h, c, x = 0, y = 0, z = 0, p, s = 14) => put(K.mesh(new THREE.CylinderGeometry(rt, rb, h, s), M(c)), x, y, z, p);
  const ball = (r, c, x = 0, y = 0, z = 0, p) => put(K.mesh(new THREE.SphereGeometry(r, 14, 10), M(c)), x, y, z, p);
  const cone = (r, h, c, x = 0, y = 0, z = 0, p, s = 10) => put(K.mesh(new THREE.ConeGeometry(r, h, s), M(c)), x, y, z, p);
  const grp = (x = 0, y = 0, z = 0, p) => put(new THREE.Group(), x, y, z, p);
  const flatDisc = (r, c, x, y, z, p) => { const m = cyl(r, r, 0.04, c, x, y, z, p, 24); m.castShadow = false; return m; };

  // Letrero o globo de texto que mira siempre a la cámara
  const sprites = {};
  function bubble(text, { bg = '#ffffff', fg = '#1E2A5A', size = 1, round = true } = {}) {
    const key = text + bg + fg;
    const tex = sprites[key] || (sprites[key] = K.canvasTex((x, w, h) => {
      x.font = `800 72px ${K.FONT}`;
      x.fillStyle = bg; x.strokeStyle = '#1E2A5A'; x.lineWidth = 10;
      x.beginPath();
      if (round) x.roundRect(8, 8, w - 16, h - 16, 40); else x.rect(8, 8, w - 16, h - 16);
      x.fill(); x.stroke();
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      let s = 72; while (x.measureText(text).width > w - 50 && s > 30) { s -= 4; x.font = `800 ${s}px ${K.FONT}`; }
      x.fillText(text, w / 2, h / 2 + 4);
    }, 320, 160));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.set(2.1 * size, 1.05 * size, 1); root.add(sp); return sp;
  }
  // Símbolo suelto (nota musical, Zzz, estrella) sin recuadro
  function glyph(text, color = '#1E2A5A', size = 0.7) {
    const key = 'g' + text + color;
    const tex = sprites[key] || (sprites[key] = K.canvasTex((x, w, h) => {
      x.font = `800 170px ${K.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.lineWidth = 14; x.strokeStyle = '#ffffff'; x.strokeText(text, w / 2, h / 2 + 10);
      x.fillStyle = color; x.fillText(text, w / 2, h / 2 + 10);
    }));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.scale.setScalar(size); root.add(sp); return sp;
  }
  // Letrero pintado en una cara (para pizarrón, tienda, cubos con letras)
  function panel(w, h, draw, x, y, z, p, px = 256) {
    const tex = K.canvasTex(draw, px, Math.round(px * h / w));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    return put(m, x, y, z, p);
  }

  /* ---------- personajes de bloques con brazos y piernas que se mueven ---------- */
  const SKIN = [0xF1C08F, 0xC98B5B, 0x8D5A3B, 0xF6D2B0, 0xE0AC7E];
  const HAIR = [0x2B1B12, 0x6B3F22, 0x1A1010, 0xB4452B, 0xF1D27A];
  const SHIRT = [C.sky, C.coral, C.green, C.sun, 0x7E57C2, 0xF5A048];
  const PANTS = [C.ink, 0x3E5BA8, 0x2A2F45, 0x7E57C2, 0x2F9E62];
  const STYLES = ['short', 'long', 'curly', 'pigtails', 'bun', 'short'];
  let who = 0;
  function actor(o = {}) {
    const n = who++;
    const L = {
      skin: SKIN[n % 5], hair: HAIR[(n * 2) % 5], shirt: SHIRT[n % 6], pants: PANTS[(n + 1) % 5],
      shoes: 0xffffff, style: STYLES[n % 6], scale: 0.85, ...o,
    };
    const a = new THREE.Group();
    const tilt = grp(0, 0.62, 0, a);
    const leg = x => { const p = grp(x, 0, 0, tilt); box(0.26, 0.48, 0.26, L.pants, 0, -0.24, 0, p); box(0.28, 0.14, 0.38, L.shoes, 0, -0.55, 0.05, p); return p; };
    const legA = leg(-0.16), legB = leg(0.16);
    const hips = grp(0, 0, 0, tilt);
    box(0.62, 0.62, 0.34, L.shirt, 0, 0.31, 0, hips);
    if (L.skirt) { const s = cyl(0.3, 0.46, 0.34, L.skirt, 0, 0.02, 0, hips, 4); s.rotation.y = Math.PI / 4; }
    const arm = x => { const p = grp(x, 0.56, 0, hips); box(0.2, 0.42, 0.22, L.shirt, 0, -0.18, 0, p); box(0.19, 0.16, 0.21, L.skin, 0, -0.46, 0, p); return p; };
    const armA = arm(-0.42), armB = arm(0.42);
    const head = grp(0, 0.62, 0, hips);
    box(0.54, 0.5, 0.48, L.skin, 0, 0.27, 0, head);
    [-0.12, 0.12].forEach(x => ball(0.045, C.ink, x, 0.31, 0.245, head));
    const smile = put(K.mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 12, Math.PI), M(C.ink)), 0, 0.2, 0.245, head); smile.rotation.z = Math.PI;
    if (L.style === 'curly') {
      [[-0.2, 0.56, 0.05], [0, 0.59, 0.05], [0.2, 0.56, 0.05], [-0.2, 0.55, -0.17], [0.2, 0.55, -0.17], [0, 0.58, -0.17], [-0.29, 0.42, -0.05], [0.29, 0.42, -0.05]]
        .forEach(([x, y, z]) => ball(0.15, L.hair, x, y, z, head));
    } else if (L.style !== 'bald') {
      box(0.58, 0.13, 0.52, L.hair, 0, 0.56, -0.01, head);
      box(0.58, 0.34, 0.1, L.hair, 0, 0.38, -0.24, head);
      if (L.style === 'long') box(0.6, 0.55, 0.13, L.hair, 0, 0.2, -0.25, head);
      if (L.style === 'pigtails') [-0.36, 0.36].forEach(x => box(0.15, 0.28, 0.15, L.hair, x, 0.32, -0.1, head));
      if (L.style === 'bun') ball(0.15, L.hair, 0, 0.7, -0.12, head);
    }
    if (L.hat) cone(0.2, 0.42, L.hat, 0, 0.82, 0, head);
    if (L.cap) { box(0.6, 0.16, 0.54, L.cap, 0, 0.6, 0, head); box(0.46, 0.04, 0.26, L.cap, 0, 0.53, 0.36, head); }
    a.scale.setScalar(L.scale);
    a.userData = { tilt, hips, legA, legB, armA, armB, head, L };
    root.add(a);
    return a;
  }
  // Pose: ángulos de piernas (lA, lB), brazos hacia enfrente/atrás (aA, aB) y hacia los lados (sA, sB)
  function pose(a, { lA = 0, lB = 0, aA = 0, aB = 0, sA = 0, sB = 0, bend = 0, tilt = 0, head = 0, spread = 0 } = {}) {
    const u = a.userData;
    u.legA.rotation.set(lA, 0, -spread); u.legB.rotation.set(lB, 0, spread);
    u.armA.rotation.set(aA, 0, -sA); u.armB.rotation.set(aB, 0, sB);
    u.hips.rotation.x = bend; u.tilt.rotation.x = tilt; u.head.rotation.y = head;
  }
  const walkPose = (t, sp = 9, amp = 0.6, extra = {}) => { const s = Math.sin(t * sp) * amp; return { lA: s, lB: -s, aA: -s * 0.8, aB: s * 0.8, ...extra }; };
  function walk(a, t, sp = 9, amp = 0.6, extra) { pose(a, walkPose(t, sp, amp, extra)); a.userData.tilt.position.y = 0.62 + Math.abs(Math.sin(t * sp)) * 0.05; }
  function sit(a, seatY) { a.position.y = seatY - 0.62 * a.scale.y + 0.04; }
  // Caminar por una ruta de puntos [x, z]; u va de 0 a 1 según la distancia
  function along(pts, u) {
    if (!pts.L) { pts.L = [0]; for (let i = 1; i < pts.length; i++) pts.L.push(pts.L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
    const d = clamp(u) * pts.L[pts.L.length - 1];
    let i = 1; while (i < pts.length - 1 && pts.L[i] < d) i++;
    const a = pts[i - 1], b = pts[i], k = (d - pts.L[i - 1]) / ((pts.L[i] - pts.L[i - 1]) || 1);
    return { x: mix(a[0], b[0], k), z: mix(a[1], b[1], k), h: Math.atan2(b[0] - a[0], b[1] - a[1]) };
  }
  function goAlong(a, pts, u, t, back = false) {
    const p = along(pts, u); a.position.x = p.x; a.position.z = p.z; a.rotation.y = p.h + (back ? Math.PI : 0); walk(a, t);
  }
  // Ida y vuelta por una ruta (camina, voltea y regresa)
  function stroll(a, pts, t, period, offset = 0) {
    const f = (((t + offset) / period) % 2 + 2) % 2, back = f > 1;
    const u = back ? 2 - f : f;
    goAlong(a, pts, u, t, back);
  }

  /* ---------- objetos que se repiten ---------- */
  function tree(x, z, s = 1, c = 0x6CC36A, p) {
    const g = grp(x, 0, z, p);
    cyl(0.12, 0.16, 0.9, C.trunk, 0, 0.45, 0, g, 6);
    const top = put(K.mesh(new THREE.IcosahedronGeometry(0.6, 1), K.mat(c, { flat: true })), 0, 1.25, 0, g);
    put(K.mesh(new THREE.IcosahedronGeometry(0.45, 1), K.mat(c, { flat: true })), 0.25, 1.65, 0.05, g);
    g.scale.setScalar(s); g.userData.top = top; return g;
  }
  function house(x, z, w = 2.2, d = 1.8, wall = C.wall, roof = C.roof, p) {
    const g = grp(x, 0, z, p);
    box(w, 1.3, d, wall, 0, 0.65, 0, g);
    const r = cone(Math.max(w, d) * 0.78, 0.9, roof, 0, 1.75, 0, g, 4); r.rotation.y = Math.PI / 4; r.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    box(0.5, 0.8, 0.05, C.sky, 0, 0.4, d / 2 + 0.01, g);
    [-w / 2 + 0.45, w / 2 - 0.45].forEach(xx => box(0.4, 0.38, 0.05, 0xBFE3FA, xx, 0.85, d / 2 + 0.01, g));
    return g;
  }
  function balloon(x, z, c, h = 2.2) {
    const g = grp(x, 0, z);
    const s = box(0.02, h, 0.02, C.ink, 0, h / 2, 0, g); s.castShadow = false;
    const b = ball(0.32, c, 0, h + 0.28, 0, g); b.scale.y = 1.2;
    return g;
  }
  const water = (w, d, x, z, p) => { const m = box(w, 0.1, d, 0x5BC0EB, x, 0.02, z, p); m.material = M(0x5BC0EB, { roughness: 0.25, transparent: true, opacity: 0.92 }); m.castShadow = false; return m; };
  // Gotitas o chispas que suben/caen y se reinician
  function particles(n, c, r = 0.07) { return Array.from({ length: n }, () => ball(r, c)); }

  /* ======================= ESCENAS ======================= */
  const S = {};

  /* 1.º · Hello, English! Cubos que forman HELLO, un niño saluda y otro llega a saludar */
  S.hello = () => {
    const blocks = 'HELLO'.split('').map((ch, i) => {
      const b = box(0.66, 0.66, 0.66, [C.coral, C.sun, C.sky, C.green, 0x7E57C2][i], 3.9 + i * 0.75, 0.33, -4.2 + Math.abs(i - 2) * 0.25);
      panel(0.56, 0.56, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#1E2A5A'; x.font = `800 200px ${K.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, w / 2, h / 2 + 14); }, 0, 0, 0.335, b);
      return b;
    });
    const host = actor({ shirt: C.sun }); host.position.set(4.6, 0, -1.4); host.rotation.y = 0.3;
    const guest = actor({ shirt: C.green, style: 'pigtails' });
    const hi = bubble('Hello!', { size: 0.9 }), hi2 = bubble('Hi!', { size: 0.8, bg: '#FFC93C' });
    const bl = [balloon(6.7, -1.6, C.coral), balloon(6.4, -1.2, C.sky, 1.8), balloon(6.9, -1.0, C.sun, 2.5)];
    const kid = actor({ shirt: C.coral, style: 'long' });
    return t => {
      blocks.forEach((b, i) => { const k = (t * 1.6 - i * 0.35) % 3; b.position.y = 0.33 + (k > 0 && k < 1 ? Math.sin(k * Math.PI) * 0.45 : 0); });
      // el invitado llega caminando, se para, saludan los dos y se regresa
      const P = 10, f = t % P, path = [[6.2, 1.8], [5.6, -0.6]];
      if (f < 3) goAlong(guest, path, f / 3, t);
      else if (f < 7) { guest.position.set(5.6, 0, -0.6); pose(guest, { sB: 2.4 + Math.sin(t * 10) * 0.35 }); guest.rotation.y = -2.2; }
      else goAlong(guest, path, 1 - (f - 7) / 3, t, true);
      const waving = f > 2.6 && f < 7.4;
      pose(host, { sA: waving ? 2.4 + Math.sin(t * 10) * 0.35 : 0.1 });
      host.rotation.y = waving ? 0.9 : 0.3;
      hi.visible = waving; hi.position.set(4.6, 2.75, -1.4);
      hi2.visible = f > 3.4 && f < 7; hi2.position.set(5.8, 2.6, -0.4);
      bl.forEach((b, i) => { b.position.y = Math.sin(t * 1.5 + i) * 0.12; b.rotation.z = Math.sin(t + i) * 0.06; });
      stroll(kid, [[-5.6, 4.9], [1.8, 4.9]], t, 6);
      if (Math.abs(kid.position.x + 1.9) < 0.8) pose(kid, { ...walkPose(t), sB: 2.5 + Math.sin(t * 10) * 0.3 });
    };
  };

  /* 1.º · My classroom: salón sin techo, la maestra escribe en el pizarrón y un niño levanta la mano */
  S.classroom = () => {
    box(3.6, 0.06, 3.8, 0xF4E3C3, 5.3, 0.03, -2.9);
    box(3.6, 1.5, 0.16, C.wall, 5.3, 0.75, -4.75);
    box(0.16, 1.2, 3.8, C.wall, 7.05, 0.6, -2.9);
    const board = panel(2.2, 0.9, (x, w, h) => {
      x.fillStyle = '#2F6B4F'; x.fillRect(0, 0, w, h); x.strokeStyle = '#8A5A3B'; x.lineWidth = 16; x.strokeRect(0, 0, w, h);
    }, 5.0, 1.0, -4.66, null, 512);
    const chalk = ['A', 'B', 'C', 'a', 'b', 'c'].map((ch, i) => { const s = glyph(ch, '#ffffff', 0.42); s.position.set(4.2 + (i % 3) * 0.5, 1.2 - Math.floor(i / 3) * 0.38, -4.6); return s; });
    const teacher = actor({ scale: 1, shirt: 0x7E57C2, style: 'bun', skirt: 0x7E57C2 }); teacher.position.set(6.1, 0, -4.15);
    const kids = [[4.4, -2.4], [6.0, -2.4], [4.4, -1.0], [6.0, -1.0]].map(([x, z], i) => {
      box(0.9, 0.08, 0.6, 0xC98B5B, x, 0.62, z - 0.45); [-0.38, 0.38].forEach(dx => box(0.06, 0.6, 0.06, C.ink, x + dx, 0.3, z - 0.45));
      box(0.6, 0.06, 0.5, C.sky, x, 0.38, z + 0.1);
      const k = actor({ scale: 0.7 }); k.position.set(x, 0, z + 0.05); k.rotation.y = Math.PI; sit(k, 0.42);
      return k;
    });
    const bag = actor({ shirt: C.coral, style: 'pigtails' });
    const pack = box(0.45, 0.5, 0.2, C.sun, 0, 0.95, -0.28, bag);
    const q = bubble('?', { size: 0.6, bg: '#FFC93C' });
    return t => {
      const n = Math.floor((t * 1.2) % 7);
      chalk.forEach((c, i) => { c.visible = i < n; });
      pose(teacher, { aA: -1.9 + Math.sin(t * 9) * 0.25, sA: 0.3 + Math.sin(t * 5) * 0.2 });
      teacher.rotation.y = Math.PI + 0.5;
      kids.forEach((k, i) => pose(k, { lA: -Math.PI / 2, lB: -Math.PI / 2, aA: -0.9, aB: i === 1 && (t % 6) > 3 ? -3 : -0.9 }));
      q.visible = (t % 6) > 3.2; q.position.set(6.0, 2.2, -2.6);
      stroll(bag, [[-6, 5], [3.6, 5], [4.6, 2.2]], t, 7);
    };
  };

  /* 1.º · My family and body: la familia hace ejercicio frente a su casa */
  S.family = () => {
    house(5.3, -4.2, 2.6, 1.6);
    tree(3.7, -3.8, 0.8);
    const fam = [actor({ scale: 1.05, shirt: C.coral, style: 'long' }), actor({ scale: 0.7, shirt: C.sun, style: 'pigtails' }), actor({ scale: 1.1, shirt: C.sky, style: 'short' })];
    fam.forEach((a, i) => a.position.set(4.3 + i * 1.1, 0, -1.6 + (i === 1 ? 0.4 : 0)));
    const dog = pet(6.6, 0.6);
    const pair = [actor({ scale: 1, shirt: C.green }), actor({ scale: 0.65, shirt: 0x7E57C2, style: 'curly' })];
    const count = bubble('1, 2, 3!', { size: 0.8 });
    return t => {
      fam.forEach((a, i) => {
        const k = (Math.sin(t * 5 + i * 0.4) + 1) / 2;
        pose(a, { sA: 0.2 + k * 2.6, sB: 0.2 + k * 2.6, spread: k * 0.3 });
        a.position.y = Math.abs(Math.sin(t * 5 + i * 0.4)) * 0.15;
      });
      count.position.set(5.4, 2.9, -1.4); count.visible = (t % 4) < 2.4;
      dog.update(t, true);
      stroll(pair[0], [[-5.6, 4.7], [2, 4.7]], t, 6);
      stroll(pair[1], [[-5.6, 5.4], [2, 5.4]], t, 6);
    };
  };

  /* Perrito de bloques (lo usan varias islas) */
  function pet(x, z, col = 0xC98B5B) {
    const d = grp(x, 0, z);
    box(0.8, 0.4, 0.4, col, 0, 0.5, 0, d);
    const hd = grp(0.45, 0.75, 0, d); box(0.38, 0.36, 0.36, col, 0, 0, 0, hd); box(0.18, 0.14, 0.2, 0xF7DDB6, 0.24, -0.06, 0, hd);
    ball(0.035, C.ink, 0.19, 0.06, 0.12, hd); ball(0.035, C.ink, 0.19, 0.06, -0.12, hd); ball(0.05, C.ink, 0.33, -0.02, 0, hd);
    [-0.13, 0.13].forEach(zz => box(0.1, 0.22, 0.1, 0x6B3F22, -0.05, 0.2, zz, hd));
    const tail = grp(-0.4, 0.62, 0, d); box(0.08, 0.3, 0.08, col, 0, 0.15, 0, tail); tail.rotation.z = 0.6;
    const legs = [[0.28, 0.12], [0.28, -0.12], [-0.28, 0.12], [-0.28, -0.12]].map(([lx, lz]) => { const g = grp(lx, 0.32, lz, d); box(0.12, 0.32, 0.12, col, 0, -0.16, 0, g); return g; });
    d.userData = { tail, legs, hd };
    d.update = (t, still) => {
      tail.rotation.x = Math.sin(t * 14) * 0.6;
      legs.forEach((l, i) => { l.rotation.z = still ? 0 : Math.sin(t * 12 + (i % 2) * Math.PI) * 0.5; });
      if (still) hd.rotation.z = Math.sin(t * 3) * 0.1;
    };
    return d;
  }

  /* 1.º · Animals and toys: un niño avienta la pelota y el perrito va por ella; un trenecito pasa enfrente */
  S.pets = () => {
    const hut = grp(6.3, 0, -4.2);
    box(1.2, 0.9, 1.0, C.coral, 0, 0.45, 0, hut); const r = cone(0.95, 0.6, 0xB9773F, 0, 1.2, 0, hut, 4); r.rotation.y = Math.PI / 4; box(0.45, 0.5, 0.04, C.ink, 0, 0.3, 0.51, hut);
    const kid = actor({ shirt: C.sky }); kid.position.set(4.0, 0, -0.2); kid.rotation.y = 2.4;
    const dog = pet(0, 0); const ballM = ball(0.16, C.sun);
    const cat = grp(6.6, 0, 1.6); box(0.5, 0.3, 0.3, 0x9AA3B8, 0, 0.3, 0, cat); box(0.3, 0.3, 0.3, 0x9AA3B8, 0.3, 0.55, 0, cat);
    [-0.08, 0.08].forEach(zz => cone(0.07, 0.15, 0x9AA3B8, 0.32, 0.77, zz, cat, 4)); const ctail = box(0.06, 0.4, 0.06, 0x9AA3B8, -0.28, 0.5, 0, cat);
    // trenecito de juguete
    const train = grp(0, 0, 5);
    box(0.9, 0.5, 0.55, C.coral, 0, 0.35, 0, train); box(0.4, 0.4, 0.5, C.coral, -0.25, 0.75, 0, train); cyl(0.1, 0.12, 0.3, C.ink, 0.3, 0.75, 0, train);
    [[-1.1, C.sky], [-2.1, C.sun]].forEach(([dx, c]) => box(0.8, 0.45, 0.5, c, dx, 0.33, 0, train));
    const wheels = [];
    [0.25, -0.25, -0.85, -1.35, -1.85, -2.35].forEach(dx => [-0.28, 0.28].forEach(dz => { const w = cyl(0.13, 0.13, 0.06, C.ink, dx, 0.13, dz, train); w.rotation.x = Math.PI / 2; wheels.push(w); }));
    const smoke = particles(3, 0xffffff, 0.12);
    box(13, 0.04, 0.12, 0x8A5A3B, 0, 0.02, 4.82); box(13, 0.04, 0.12, 0x8A5A3B, 0, 0.02, 5.18);
    const teddy = grp(-6.2, 0, 3.4); ball(0.3, 0xB9773F, 0, 0.3, 0, teddy); ball(0.22, 0xB9773F, 0, 0.7, 0, teddy); [-0.15, 0.15].forEach(xx => ball(0.08, 0xB9773F, xx, 0.88, 0, teddy));
    return t => {
      const P = 6, f = t % P;
      const home = new THREE.Vector3(4.7, 0, -0.6), far = new THREE.Vector3(6.4, 0, -2.6);
      // 0-0.8 avienta, 0.8-2.2 vuela la pelota, el perro corre; 2.2-4 regresa con la pelota
      pose(kid, { aB: f < 0.8 ? -3 + f * 2 : -0.4 });
      if (f < 0.8) { ballM.position.set(4.3, 1.9 - f * 0.3, -0.3); }
      else if (f < 2.2) { const k = (f - 0.8) / 1.4; ballM.position.set(mix(4.3, far.x, k), 0.16 + Math.sin(k * Math.PI) * 2.2 + (1 - k) * 1.6, mix(-0.3, far.z, k)); }
      const run = f < 0.8 ? 0 : f < 2.5 ? (f - 0.8) / 1.7 : f < 4.5 ? 1 - (f - 2.5) / 2 : 0;
      dog.position.lerpVectors(home, far, ease(run));
      dog.rotation.y = f < 2.5 ? Math.atan2(-(far.z - home.z), far.x - home.x) : Math.atan2(-(home.z - far.z), home.x - far.x);
      dog.update(t, f < 0.8 || f > 4.5);
      if (f >= 2.2 && f < 4.5) { const p = dog.userData.hd.getWorldPosition(new THREE.Vector3()); root.worldToLocal(p); ballM.position.set(p.x, p.y - 0.12, p.z); ballM.position.add(new THREE.Vector3(0.3, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), dog.rotation.y)); }
      if (f >= 4.5) ballM.position.set(4.3, 1.3, -0.3);
      ctail.rotation.z = Math.sin(t * 2) * 0.4;
      const tx = ((t * 1.6) % 16) - 7;
      train.position.x = tx; train.scale.setScalar(clamp(Math.min(tx + 7, 8 - tx) * 1.5));
      wheels.forEach(w => { w.rotation.y = t * 8; });
      smoke.forEach((s, i) => { const k = ((t * 0.9 + i / 3) % 1); s.position.set(tx + 0.3 - k * 0.8, 1 + k * 1.2, 5); s.scale.setScalar((0.6 + k) * train.scale.x); });
    };
  };

  /* 2.º · All about me: fiesta de cumpleaños, soplan las velitas y saltan */
  S.birthday = () => {
    box(2.2, 0.1, 1.2, 0xffffff, 5.3, 0.8, -2.6); [-0.9, 0.9].forEach(dx => [-0.45, 0.45].forEach(dz => box(0.08, 0.8, 0.08, C.ink, 5.3 + dx, 0.4, -2.6 + dz)));
    cyl(0.45, 0.45, 0.3, 0xF7DDB6, 5.3, 1.0, -2.6); cyl(0.32, 0.32, 0.25, C.coral, 5.3, 1.27, -2.6);
    const flames = [-0.14, 0, 0.14].map(dx => { cyl(0.025, 0.025, 0.22, C.sky, 5.3 + dx, 1.5, -2.6, null, 6); const f = cone(0.05, 0.13, 0xFFB020, 5.3 + dx, 1.68, -2.6); f.material = M(0xFFB020, { emissive: 0xFF8A00, emissiveIntensity: 0.8 }); return f; });
    const bday = actor({ shirt: 0x7E57C2, style: 'curly', hat: C.sun }); bday.position.set(5.3, 0, -3.6);
    const guests = [[4.0, -2.4, C.sky], [6.6, -2.4, C.green]].map(([x, z, c]) => { const a = actor({ shirt: c, hat: C.coral, scale: 0.8 }); a.position.set(x, 0, z); a.rotation.y = x < 5 ? 1.3 : -1.3; return a; });
    const bl = [balloon(3.8, -4.4, C.coral), balloon(4.3, -4.6, C.sun, 2.6), balloon(6.8, -4.2, C.sky), balloon(6.5, -0.4, C.green, 1.9)];
    const hb = bubble('Happy birthday!', { size: 1.1, bg: '#FFC93C' });
    const confetti = Array.from({ length: 14 }, (_, i) => box(0.1, 0.02, 0.1, [C.coral, C.sun, C.sky, C.green][i % 4]));
    const dancers = [actor({ shirt: C.coral, style: 'long' }), actor({ shirt: C.sun })];
    return t => {
      const P = 7, f = t % P, blowing = f > 2 && f < 3, out = f > 2.6 && f < 6.4;
      pose(bday, { bend: blowing ? 0.35 : 0, sA: f > 3 && f < 6 ? 2.5 : 0.1, sB: f > 3 && f < 6 ? 2.5 : 0.1 });
      bday.position.y = f > 3 && f < 6 ? Math.abs(Math.sin(t * 7)) * 0.3 : 0;
      flames.forEach((fl, i) => { fl.visible = !out; fl.scale.set(1, 0.8 + Math.sin(t * 20 + i) * 0.25, 1); });
      guests.forEach((g, i) => pose(g, { aA: -1.2 + (f > 3 && f < 6 ? Math.sin(t * 14 + i) * 0.3 : 0), aB: -1.2 - (f > 3 && f < 6 ? Math.sin(t * 14 + i) * 0.3 : 0), sA: -0.25, sB: -0.25 }));
      hb.visible = out; hb.position.set(5.3, 3.0, -2.6);
      confetti.forEach((c, i) => { const k = ((t * 0.5 + i / 14) % 1); c.visible = out; c.position.set(4 + (i * 0.37) % 2.8, 3.2 - k * 3, -3.8 + (i * 0.53) % 2.6); c.rotation.set(t * 3 + i, t * 2, 0); });
      bl.forEach((b, i) => { b.position.y = Math.sin(t * 1.4 + i) * 0.12; });
      dancers.forEach((d, i) => { d.position.set(-3.5 + i * 3, Math.abs(Math.sin(t * 6 + i)) * 0.2, 5); d.rotation.y = t * 2 * (i ? -1 : 1); pose(d, { sA: 2.6 + Math.sin(t * 6) * 0.3, sB: 2.6 - Math.sin(t * 6) * 0.3 }); });
    };
  };

  /* 2.º · My house: casa de muñecas sin techo; ve la tele en el sillón, luego riega las plantas */
  S.house = () => {
    box(3.6, 0.06, 3.4, 0xE8D2B0, 5.3, 0.03, -3.0);
    box(3.6, 1.4, 0.14, 0xFFE7A0, 5.3, 0.7, -4.65); box(0.14, 1.4, 3.4, 0xFFE7A0, 7.05, 0.7, -3.0);
    box(0.14, 1.4, 1.3, 0xFFE7A0, 3.55, 0.7, -4.0);
    const sofa = grp(5.0, 0, -2.3); box(1.6, 0.4, 0.7, C.coral, 0, 0.3, 0, sofa); box(1.6, 0.5, 0.2, C.coral, 0, 0.7, -0.3, sofa); [-0.75, 0.75].forEach(dx => box(0.18, 0.55, 0.7, C.coral, dx, 0.4, 0, sofa));
    sofa.rotation.y = Math.PI;
    box(1.1, 0.5, 0.4, 0x8A5A3B, 5.0, 0.25, -4.25);
    const tv = box(1.0, 0.65, 0.08, C.ink, 5.0, 0.9, -4.2);
    const screen = panel(0.86, 0.52, (x, w, h) => { x.fillStyle = '#7FD0F5'; x.fillRect(0, 0, w, h); }, 5.0, 0.9, -4.15);
    const lamp = grp(6.6, 0, -4.2); cyl(0.04, 0.04, 1.2, C.ink, 0, 0.6, 0, lamp); cone(0.28, 0.35, C.sun, 0, 1.3, 0, lamp);
    const rug = flatDisc(0.7, C.sky, 5.0, 0.07, -3.3);
    const kid = actor({ shirt: C.green, style: 'pigtails' });
    const can = grp(0, 0, 0); box(0.3, 0.25, 0.22, C.sky, 0, 0, 0, can); const spout = box(0.06, 0.06, 0.3, C.sky, 0, 0.05, 0.25, can);
    const flowers = [[4.0, 0.8], [4.6, 1.2], [5.2, 0.8], [5.8, 1.2], [6.4, 0.8]].map(([x, z], i) => {
      const g = grp(x, 0, z); box(0.05, 0.5, 0.05, C.green, 0, 0.25, 0, g); ball(0.14, [C.coral, C.sun, 0x7E57C2][i % 3], 0, 0.55, 0, g); return g;
    });
    const drops = particles(5, 0x5BC0EB, 0.05);
    const mailbox = grp(-6.1, 0, 4.6); box(0.06, 0.8, 0.06, C.trunk, 0, 0.4, 0, mailbox); box(0.4, 0.3, 0.5, C.sky, 0, 0.9, 0, mailbox);
    [-4.6, -3.1, -1.6, 0.0, 1.6].forEach((x, i) => box(0.12, 0.5, 0.12, 0xffffff, x, 0.25, 5.6) && box(1.5, 0.08, 0.06, 0xffffff, x + 0.75, 0.38, 5.6));
    return t => {
      const P = 12, f = t % P;
      screen.material.color.setHSL((t * 0.4) % 1, 0.55, 0.75);
      can.visible = f > 4 && f < 9;
      if (f < 3.5) { kid.position.set(5.0, 0, -2.25); kid.rotation.y = Math.PI; sit(kid, 0.5); pose(kid, { lA: -Math.PI / 2, lB: -Math.PI / 2, aA: -0.4, aB: -0.4 + (f > 2 ? Math.sin(t * 8) * 0.3 : 0) }); }
      else if (f < 5.5) { goAlong(kid, [[5.0, -2.0], [4.4, -0.6], [4.3, 0.2]], (f - 3.5) / 2, t); }
      else if (f < 8.5) {
        const x = mix(4.3, 6.4, (f - 5.5) / 3); kid.position.set(x, 0, 0.1); kid.rotation.y = 0; pose(kid, { aB: -1.3 });
      } else goAlong(kid, [[6.4, 0.1], [4.4, -0.6], [5.0, -2.25]], (f - 8.5) / 3.5, t);
      if (can.visible) {
        const p = kid.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(p);
        can.position.set(p.x, p.y - 0.2, p.z + 0.4); can.rotation.x = 0.4;
      }
      drops.forEach((d, i) => { const k = ((t * 1.5 + i / 5) % 1); d.visible = f > 5.5 && f < 8.5; d.position.set(can.position.x + (i - 2) * 0.03, can.position.y - k * 0.9, can.position.z + 0.35); });
      flowers.forEach((fl, i) => { const near = f > 5.5 && f < 8.5 && Math.abs(fl.position.x - kid.position.x) < 0.5; fl.scale.setScalar(near ? 1.25 : 1); fl.rotation.z = Math.sin(t * 2 + i) * 0.08; });
    };
  };

  /* 2.º · Food and drinks: el cocinero voltea hot cakes y un niño lleva su charola */
  S.food = () => {
    box(1.4, 0.9, 0.8, 0xffffff, 4.4, 0.45, -4.1); box(1.45, 0.06, 0.85, C.ink, 4.4, 0.92, -4.1);
    [-0.3, 0.3].forEach(dx => flatDisc(0.16, 0x444444, 4.4 + dx, 0.96, -4.1));
    const pan = cyl(0.25, 0.22, 0.06, 0x2A2F45, 4.7, 1.02, -4.1); const handle = box(0.5, 0.04, 0.06, 0x2A2F45, 5.1, 1.03, -4.1);
    const cake = cyl(0.17, 0.17, 0.06, 0xE8B062, 4.7, 1.08, -4.1);
    box(1.4, 0.9, 0.8, 0xffffff, 6.3, 0.45, -4.1); box(1.45, 0.06, 0.85, C.coral, 6.3, 0.92, -4.1);
    [[5.9, C.coral], [6.2, C.sun], [6.5, C.green], [6.8, C.coral]].forEach(([x, c]) => ball(0.13, c, x, 1.07, -4.1));
    const chef = actor({ scale: 1.05, shirt: 0xffffff, pants: C.ink, style: 'short' }); chef.position.set(4.7, 0, -3.2); chef.rotation.y = Math.PI;
    const hat = cyl(0.26, 0.22, 0.4, 0xffffff, 0, 0.85, 0, chef.userData.head);
    const steam = particles(3, 0xffffff, 0.1);
    // mesa con platos
    box(2.0, 0.08, 1.2, C.sun, 5.4, 0.7, -1.2); [-0.85, 0.85].forEach(dx => [-0.45, 0.45].forEach(dz => box(0.08, 0.7, 0.08, C.ink, 5.4 + dx, 0.35, -1.2 + dz)));
    [[4.9, -1.2], [5.9, -1.2]].forEach(([x, z]) => { flatDisc(0.25, 0xffffff, x, 0.76, z); cyl(0.17, 0.17, 0.08, 0xE8B062, x, 0.8, z); });
    const glass = cyl(0.09, 0.08, 0.25, 0xFFFFFF, 5.4, 0.86, -1.0); const juice = cyl(0.08, 0.07, 0.18, 0xF5A048, 5.4, 0.84, -1.0);
    const eater = actor({ shirt: C.green, style: 'long', scale: 0.8 }); eater.position.set(4.9, 0, -0.4); eater.rotation.y = Math.PI; sit(eater, 0.45);
    box(0.5, 0.45, 0.45, C.trunk, 4.9, 0.22, -0.4);
    const waiter = actor({ shirt: C.coral, style: 'curly' });
    const tray = grp(0, 0, 0); box(0.7, 0.05, 0.45, 0xB7C3D6, 0, 0, 0, tray); cyl(0.08, 0.07, 0.25, 0xF5A048, -0.15, 0.13, 0, tray); ball(0.12, C.coral, 0.17, 0.12, 0, tray);
    const yum = bubble('Yummy!', { size: 0.8, bg: '#FFC93C' });
    return t => {
      const f = t % 2.4, up = f < 0.9 ? Math.sin(f / 0.9 * Math.PI) : 0;
      cake.position.set(4.7, 1.08 + up * 0.9, -4.1); cake.rotation.z = f < 0.9 ? (f / 0.9) * Math.PI : 0;
      pose(chef, { aB: -1.4 + (f < 0.3 ? -0.4 : 0), sB: -0.2, aA: -0.6 });
      pan.position.y = 1.02 + (f < 0.3 ? 0.08 : 0); handle.position.y = pan.position.y;
      steam.forEach((s, i) => { const k = ((t * 0.6 + i / 3) % 1); s.position.set(4.7 + Math.sin(t * 2 + i) * 0.1, 1.2 + k * 1.2, -4.1); s.scale.setScalar(0.5 + k); });
      pose(eater, { lA: -Math.PI / 2, lB: -Math.PI / 2, aA: -1.1, aB: -1.1 - Math.max(0, Math.sin(t * 3)) * 0.8 });
      juice.scale.y = 0.3 + pong(t * 0.15) * 0.7; glass.visible = true;
      yum.visible = (t % 5) > 3; yum.position.set(4.9, 2.4, -0.2);
      stroll(waiter, [[-5.8, 5], [2.5, 5]], t, 6);
      pose(waiter, { ...walkPose(t, 9, 0.6), aA: -1.5, aB: -1.5 });
      tray.position.copy(waiter.position).add(new THREE.Vector3(0, 1.05, 0).add(new THREE.Vector3(0, 0, 0.55).applyAxisAngle(new THREE.Vector3(0, 1, 0), waiter.rotation.y)));
      tray.rotation.y = waiter.rotation.y;
    };
  };

  /* 2.º · Clothes and weather: llueve y sale con paraguas; luego sale el sol y se tiende la ropa */
  S.weather = () => {
    [[3.8, -4.4], [6.8, -4.4]].forEach(([x, z]) => box(0.1, 1.8, 0.1, C.trunk, x, 0.9, z));
    box(3.0, 0.02, 0.02, C.ink, 5.3, 1.7, -4.4);
    const clothes = [[4.3, C.coral, 'shirt'], [5.0, C.sky, 'pants'], [5.7, C.sun, 'shirt'], [6.3, C.green, 'sock']].map(([x, c, k]) => {
      const g = grp(x, 1.7, -4.4);
      if (k === 'shirt') { box(0.5, 0.5, 0.04, c, 0, -0.3, 0, g); box(0.75, 0.16, 0.04, c, 0, -0.12, 0, g); }
      else if (k === 'pants') { box(0.45, 0.16, 0.04, c, 0, -0.1, 0, g); [-0.12, 0.12].forEach(dx => box(0.18, 0.55, 0.04, c, dx, -0.42, 0, g)); }
      else { box(0.16, 0.4, 0.04, c, 0, -0.22, 0, g); box(0.28, 0.12, 0.04, c, 0.06, -0.4, 0, g); }
      return g;
    });
    const cloudG = grp(5.3, 3.6, -1.8);
    [[0, 0, 0, 0.7], [0.7, -0.1, 0, 0.55], [-0.7, -0.1, 0, 0.55], [0.25, 0.35, 0, 0.5]].forEach(([x, y, z, r]) => { const m = put(K.mesh(new THREE.IcosahedronGeometry(r, 1), K.mat(0xB7C3D6, { flat: true })), x, y, z, cloudG); m.castShadow = false; });
    const sun = grp(5.3, 4.2, -1.5); ball(0.5, C.sun, 0, 0, 0, sun).material = M(C.sun, { emissive: 0xFFB020, emissiveIntensity: 0.5 });
    const rays = Array.from({ length: 8 }, (_, i) => { const r = box(0.1, 0.32, 0.1, C.sun, 0, 0, 0, sun); r.position.set(Math.cos(i * TAU / 8) * 0.75, Math.sin(i * TAU / 8) * 0.75, 0); r.rotation.z = i * TAU / 8 - Math.PI / 2; return r; });
    const rain = particles(16, 0x5BC0EB, 0.05);
    const kid = actor({ shirt: C.sun, pants: C.sky, style: 'long' });
    const umb = grp(0, 0, 0); const top = cone(0.75, 0.4, C.coral, 0, 0, 0, umb, 8); box(0.03, 1.1, 0.03, C.ink, 0, -0.5, 0, umb);
    const glasses = grp(0, 0.31, 0.26, kid.userData.head); [-0.12, 0.12].forEach(x => box(0.18, 0.1, 0.02, C.ink, x, 0, 0, glasses));
    const puddle = flatDisc(0.8, 0x5BC0EB, -2, 0.03, 5); puddle.scale.z = 0.6;
    const jumper = actor({ shirt: C.sun, shoes: C.green, style: 'curly', scale: 0.8 }); jumper.position.set(-2, 0, 5);
    const splash = particles(6, 0x5BC0EB, 0.07);
    const label = bubble("It's raining!", { size: 0.8 });
    return t => {
      const P = 12, f = t % P, raining = f < 6;
      cloudG.position.x = 5.3 + (raining ? 0 : Math.min(4, (f - 6) * 2));
      cloudG.visible = cloudG.position.x < 8.5;
      sun.scale.setScalar(raining ? 0.001 : clamp((f - 6.5) * 2));
      sun.rotation.z = t * 0.6;
      rain.forEach((d, i) => { const k = ((t * 1.8 + i / 16) % 1); d.visible = raining; d.position.set(4.3 + (i * 0.43) % 2.2, 3.2 - k * 3.2, -2.8 + (i * 0.67) % 2.4); d.scale.set(1, 2.2, 1); });
      stroll(kid, [[4.2, -0.2], [6.5, -0.4]], t, 3);
      umb.visible = raining; glasses.visible = !raining;
      umb.position.set(kid.position.x, 2.4, kid.position.z); umb.rotation.z = Math.sin(t * 3) * 0.08;
      if (raining) pose(kid, { ...walkPose(t), aB: -2.6 });
      clothes.forEach((c, i) => { c.rotation.x = Math.sin(t * (raining ? 2 : 4) + i) * (raining ? 0.15 : 0.35); });
      label.visible = (f > 1 && f < 5); label.position.set(5.3, 4.7, -1.8);
      const jf = (t * 1.2) % 1;
      jumper.position.y = Math.sin(jf * Math.PI) * 0.6; pose(jumper, { sA: 1.2, sB: 1.2, lA: -0.3 * Math.sin(jf * Math.PI), lB: -0.3 * Math.sin(jf * Math.PI) });
      splash.forEach((s, i) => { const a = i / 6 * TAU, k = jf < 0.3 ? jf / 0.3 : 0; s.visible = k > 0; s.position.set(-2 + Math.cos(a) * 0.6 * k, 0.1 + Math.sin(k * Math.PI) * 0.4, 5 + Math.sin(a) * 0.4 * k); });
    };
  };

  /* 3.º · My daily routine: dentro de la casa, se despierta con el despertador, se levanta, se estira,
     sale al porche y barre; luego regresa a su cama */
  S.routine = () => {
    // cuarto sin techo para ver adentro
    box(3.7, 0.08, 3.8, 0xE8D2B0, 5.3, 0.04, -3.0);
    box(3.7, 1.4, 0.14, 0xBFE3FA, 5.3, 0.7, -4.85);
    box(0.14, 1.4, 3.8, 0xBFE3FA, 7.1, 0.7, -3.0);
    box(0.14, 1.4, 1.6, 0xBFE3FA, 3.5, 0.7, -4.0);
    panel(0.9, 0.6, (x, w, h) => { x.fillStyle = '#7FD0F5'; x.fillRect(0, 0, w, h); x.fillStyle = '#FFC93C'; x.beginPath(); x.arc(w * 0.75, h * 0.35, h * 0.18, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.stroke(); }, 4.6, 0.95, -4.77);
    // reloj de pared con manecillas
    const clockG = grp(5.4, 1.05, -4.76); const face = cyl(0.25, 0.25, 0.04, 0xffffff, 0, 0, 0, clockG, 20); face.rotation.x = Math.PI / 2;
    const hand1 = grp(0, 0, 0.03, clockG); box(0.03, 0.18, 0.02, C.ink, 0, 0.09, 0, hand1);
    const hand2 = grp(0, 0, 0.03, clockG); box(0.04, 0.12, 0.02, C.coral, 0, 0.06, 0, hand2);
    // cama
    box(1.25, 0.35, 2.1, 0x8A5A3B, 6.25, 0.2, -3.6); box(1.15, 0.2, 2.0, 0xffffff, 6.25, 0.45, -3.6);
    box(1.3, 0.8, 0.12, 0x8A5A3B, 6.25, 0.45, -4.68); box(0.7, 0.14, 0.4, 0xFFF3DE, 6.25, 0.6, -4.3);
    const blanket = box(1.18, 0.08, 1.3, C.coral, 6.25, 0.6, -3.15);
    // buró con despertador
    box(0.5, 0.5, 0.5, C.sun, 5.25, 0.25, -4.45);
    const alarm = grp(5.25, 0.68, -4.45); const ab = cyl(0.14, 0.14, 0.1, C.coral, 0, 0, 0, alarm, 16); ab.rotation.x = Math.PI / 2; [-0.09, 0.09].forEach(x => ball(0.06, C.sun, x, 0.13, 0, alarm));
    // tapete y porche
    flatDisc(0.6, C.green, 4.6, 0.09, -2.4);
    box(3.7, 0.1, 1.6, 0xC9B79C, 5.3, 0.05, 0.1);
    const broomRest = grp(6.85, 0, 0.6); box(0.05, 1.3, 0.05, C.trunk, 0, 0.65, 0, broomRest); box(0.4, 0.3, 0.12, C.sun, 0, 0.1, 0, broomRest); broomRest.rotation.z = 0.25;
    const kid = actor({ shirt: C.sky, pants: C.sky, style: 'short', scale: 0.9 }); // piyama azul
    const broom = grp(0, -0.5, 0.15, kid.userData.armB); box(0.05, 1.2, 0.05, C.trunk, 0, -0.1, 0, broom); box(0.4, 0.28, 0.12, C.sun, 0, -0.8, 0, broom);
    broom.rotation.x = -0.6;
    const zzz = [glyph('z', '#1E2A5A', 0.4), glyph('Z', '#1E2A5A', 0.55)];
    const ring = glyph('!', '#EF5B7F', 0.6);
    const dust = particles(5, 0xD9C7A5, 0.09);
    const morning = bubble('Good morning!', { size: 0.85, bg: '#FFC93C' });
    const L = { x: 6.25, z: -3.25 };
    // vecino que pasa a la escuela por enfrente
    const nb = actor({ shirt: C.coral, style: 'pigtails', scale: 0.8 }); box(0.42, 0.48, 0.2, C.green, 0, 0.95, -0.28, nb);
    return t => {
      const P = 18, f = t % P;
      hand1.rotation.z = -t * 0.8; hand2.rotation.z = -t * 0.07;
      broom.visible = f > 8.3 && f < 12.6; broomRest.visible = !broom.visible;
      zzz.forEach((z, i) => { const k = ((t * 0.7 + i * 0.5) % 1); z.visible = f < 2.2; z.position.set(L.x + 0.2 + k * 0.4, 0.9 + k * 0.9 + i * 0.1, L.z - 1.1); z.material.opacity = 1 - k; });
      const ringing = f > 1.2 && f < 2.6;
      alarm.rotation.z = ringing ? Math.sin(t * 50) * 0.25 : 0; ring.visible = ringing; ring.position.set(5.25, 1.15, -4.45);
      kid.userData.tilt.position.y = 0.62;
      if (f < 2.2) { // dormido
        kid.position.set(L.x, 0.16, L.z); kid.rotation.y = 0; pose(kid, { tilt: -Math.PI / 2 }); blanket.visible = true;
      } else if (f < 3.0) { // se sienta
        const k = ease(seg(f, 2.2, 3.0)); kid.position.set(L.x, 0.16, L.z); pose(kid, { tilt: -Math.PI / 2 * (1 - k), lA: -Math.PI / 2 * k, lB: -Math.PI / 2 * k, aA: -0.3 * k, aB: -0.3 * k }); blanket.visible = k < 0.5;
      } else if (f < 3.8) { // gira y baja de la cama
        const k = ease(seg(f, 3.0, 3.8)); blanket.visible = false;
        kid.rotation.y = -Math.PI / 2 * k; kid.position.set(mix(L.x, L.x - 0.9, k), mix(0.16, 0, k), mix(L.z, L.z + 0.4, k));
        pose(kid, { lA: -Math.PI / 2 * (1 - k), lB: -Math.PI / 2 * (1 - k) });
      } else if (f < 5.0) { // se estira
        const k = Math.sin(seg(f, 3.8, 5.0) * Math.PI); kid.position.set(L.x - 0.9, 0, L.z + 0.4); kid.rotation.y = -Math.PI / 2 + seg(f, 3.8, 4.3) * Math.PI / 2;
        pose(kid, { sA: 2.9 * k, sB: 2.9 * k });
      } else if (f < 8.3) { // camina a la puerta y al porche
        goAlong(kid, [[L.x - 0.9, L.z + 0.4], [4.6, -2.0], [4.6, 0.1], [6.3, 0.3]], seg(f, 5.0, 8.3), t);
      } else if (f < 12.6) { // barre
        const s = Math.sin(t * 6);
        kid.position.set(mix(6.3, 4.4, seg(f, 8.3, 12.6)), 0, 0.3); kid.rotation.y = -Math.PI / 2 + s * 0.25;
        pose(kid, { ...walkPose(t, 6, 0.25), aA: -0.9 + s * 0.3, aB: -0.6 + s * 0.3, bend: 0.15 });
      } else if (f < 16.6) { // regresa a la cama
        goAlong(kid, [[4.4, 0.3], [4.6, -2.0], [L.x - 0.9, L.z + 0.4]], seg(f, 12.6, 16.2), t);
      } else { // se vuelve a acostar
        const k = ease(seg(f, 16.6, 17.6)); kid.rotation.y = -Math.PI / 2 * (1 - k);
        kid.position.set(mix(L.x - 0.9, L.x, k), mix(0, 0.16, k), mix(L.z + 0.4, L.z, k));
        pose(kid, { tilt: -Math.PI / 2 * k, lA: 0, lB: 0 }); blanket.visible = k > 0.9;
      }
      dust.forEach((d, i) => { const k = ((t * 1.4 + i / 5) % 1); d.visible = broom.visible; d.position.set(kid.position.x + 0.5 - k * 0.6, 0.15 + k * 0.4, kid.position.z + 0.3 + Math.sin(i) * 0.2); d.scale.setScalar(1 - k); });
      morning.visible = f > 3.8 && f < 6; morning.position.set(L.x - 0.9, 2.6, L.z + 0.5);
      stroll(nb, [[-5.8, 5], [2.8, 5]], t, 7);
    };
  };

  /* 3.º · My hobbies: se echa un clavado a la alberca, otro toca la guitarra y otra pinta */
  S.hobbies = () => {
    // alberca
    box(3.4, 0.25, 3.2, 0xffffff, 5.3, 0.12, -2.5);
    const pool = water(3.0, 2.8, 5.3, -2.5); pool.position.y = 0.2;
    const board = grp(5.3, 0, -4.4); box(0.5, 0.6, 0.5, 0xB7C3D6, 0, 0.3, -0.3, board); box(0.45, 0.07, 1.4, C.sky, 0, 0.64, 0.35, board);
    const ladder = grp(6.75, 0, -1.0); [-0.15, 0.15].forEach(dx => { const r = box(0.04, 0.9, 0.04, 0xB7C3D6, dx, 0.45, 0, ladder); }); box(0.34, 0.04, 0.04, 0xB7C3D6, 0, 0.6, 0, ladder);
    const ringF = flatDisc(0.3, 0xffffff, 0, 0.27, 0); ringF.scale.set(1, 1, 1); ringF.material = M(0xffffff, { transparent: true, opacity: 0.8 });
    const swimmer = actor({ shirt: C.coral, pants: C.coral, style: 'short', scale: 0.8 });
    const splash = particles(7, 0xffffff, 0.09);
    const floatie = put(K.mesh(new THREE.TorusGeometry(0.3, 0.1, 8, 16), M(C.sun)), 6.2, 0.28, -3.2); floatie.rotation.x = Math.PI / 2;
    // guitarrista
    const stool = cyl(0.28, 0.28, 0.5, C.trunk, -3.6, 0.25, 4.9);
    const gt = actor({ shirt: 0x7E57C2, style: 'curly', scale: 0.85 }); gt.position.set(-3.6, 0, 4.95); sit(gt, 0.5);
    const guitar = grp(0, 0.2, 0.32, gt.userData.hips); const body = cyl(0.26, 0.26, 0.1, 0xF5A048, -0.05, 0, 0, guitar, 16); body.rotation.x = Math.PI / 2; ball(0.07, C.ink, -0.05, 0, 0.05, guitar).scale.z = 0.3; box(0.6, 0.07, 0.04, 0x8A5A3B, 0.38, 0.12, 0, guitar).rotation.z = 0.3;
    guitar.rotation.z = -0.25;
    const notes = ['♪', '♫', '♪'].map(n => glyph(n, '#7E57C2', 0.5));
    // pintora
    const easel = grp(2.0, 0, 4.7); easel.rotation.y = -Math.PI / 4; [-0.3, 0.3].forEach(dx => { const l = box(0.06, 1.5, 0.06, C.trunk, dx, 0.75, 0, easel); l.rotation.z = dx * 0.2; });
    const canvasC = document.createElement('canvas'); canvasC.width = canvasC.height = 128;
    const cx = canvasC.getContext('2d'); const ctex = new THREE.CanvasTexture(canvasC); ctex.colorSpace = THREE.SRGBColorSpace;
    const canvasM = put(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.75), new THREE.MeshStandardMaterial({ map: ctex, roughness: 0.9 })), 0, 1.15, 0.06, easel);
    const painter = actor({ shirt: C.green, style: 'long', scale: 0.85 }); painter.position.set(1.35, 0, 5.35); painter.rotation.y = Math.PI * 0.75;
    const brush = grp(0, -0.5, 0.06, painter.userData.armB); box(0.04, 0.35, 0.04, C.trunk, 0, -0.1, 0, brush); box(0.05, 0.08, 0.05, C.coral, 0, -0.3, 0, brush);
    const palette = flatDisc(0.25, 0xF7DDB6, 0, 0, 0); palette.rotation.x = Math.PI / 2;
    let lastPaint = -1;
    function paintCanvas(n) {
      cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, 128, 128);
      const col = ['#3E95D8', '#2F9E62', '#FFC93C', '#EF5B7F'];
      if (n > 0) { cx.fillStyle = '#9BD3F5'; cx.fillRect(0, 0, 128, 70); }
      if (n > 1) { cx.fillStyle = col[1]; cx.fillRect(0, 70, 128, 58); }
      if (n > 2) { cx.fillStyle = col[2]; cx.beginPath(); cx.arc(95, 30, 16, 0, 7); cx.fill(); }
      if (n > 3) { cx.fillStyle = '#8A5A3B'; cx.fillRect(28, 50, 10, 40); cx.fillStyle = col[1]; cx.beginPath(); cx.arc(33, 45, 20, 0, 7); cx.fill(); }
      if (n > 4) { cx.fillStyle = col[3]; cx.beginPath(); cx.arc(70, 95, 8, 0, 7); cx.arc(88, 100, 8, 0, 7); cx.fill(); }
      cx.strokeStyle = '#1E2A5A'; cx.lineWidth = 8; cx.strokeRect(0, 0, 128, 128);
      ctex.needsUpdate = true;
    }
    return t => {
      const P = 11, f = t % P;
      swimmer.userData.tilt.position.y = 0.62;
      swimmer.position.y = 0; swimmer.rotation.x = 0;
      let splashK = -1;
      if (f < 2) { // camina sobre el trampolín
        goAlong(swimmer, [[5.3, -4.7], [5.3, -3.7]], f / 2, t); swimmer.position.y = 0.68;
      } else if (f < 2.6) { // se prepara
        swimmer.position.set(5.3, 0.68 + Math.sin(seg(f, 2, 2.6) * Math.PI * 2) * 0.12, -3.7); swimmer.rotation.y = 0; pose(swimmer, { sA: 2.8, sB: 2.8 });
      } else if (f < 3.4) { // clavado
        const k = seg(f, 2.6, 3.4); swimmer.position.set(5.3, 0.68 + Math.sin(k * Math.PI) * 1.3 - k * 0.9, mix(-3.7, -2.6, k));
        pose(swimmer, { sA: 3.0, sB: 3.0, tilt: k * 2.6 });
      } else if (f < 7.4) { // nada
        const k = seg(f, 3.4, 7.4); splashK = seg(f, 3.4, 4.0);
        swimmer.position.set(mix(5.0, 6.2, k), -0.35, mix(-3.0, -1.9, k)); swimmer.rotation.y = Math.atan2(1.2, 1.1);
        pose(swimmer, { tilt: Math.PI / 2, aA: Math.sin(t * 6) * 2.4 - 1.5, aB: -Math.sin(t * 6) * 2.4 - 1.5, lA: Math.sin(t * 12) * 0.3, lB: -Math.sin(t * 12) * 0.3 });
      } else if (f < 8.2) { // sale por la escalera
        const k = seg(f, 7.4, 8.2); swimmer.position.set(6.75, mix(-0.4, 0.25, k), mix(-1.5, -0.6, k)); swimmer.rotation.y = 0; pose(swimmer, { aA: -2.6 + Math.sin(t * 8) * 0.3, aB: -2.6 - Math.sin(t * 8) * 0.3 });
      } else { // regresa al trampolín
        goAlong(swimmer, [[6.75, -0.6], [7.1, -0.6], [7.1, -4.6], [5.3, -4.7]], seg(f, 8.2, 11), t); swimmer.position.y = f > 10.2 ? 0.68 * seg(f, 10.2, 10.6) : 0.25 * (1 - seg(f, 8.2, 8.5));
      }
      splash.forEach((s, i) => { const a = i / 7 * TAU; s.visible = splashK > 0 && splashK < 1; s.position.set(5.3 + Math.cos(a) * 0.5 * splashK, 0.3 + Math.sin(splashK * Math.PI) * 0.9, -2.5 + Math.sin(a) * 0.4 * splashK); });
      ringF.visible = splashK > 0 && splashK < 1; ringF.position.set(5.3, 0.27, -2.5); ringF.scale.setScalar(1 + splashK * 2.5);
      floatie.position.y = 0.28 + Math.sin(t * 2) * 0.03; floatie.rotation.z = t * 0.3;
      // guitarra
      pose(gt, { lA: -Math.PI / 2, lB: -Math.PI / 2, aA: -1.1, sA: -0.3, aB: -0.8 + Math.sin(t * 14) * 0.25, sB: -0.5 });
      gt.userData.head.rotation.z = Math.sin(t * 3) * 0.12;
      notes.forEach((n, i) => { const k = ((t * 0.5 + i / 3) % 1); n.position.set(-3.6 + Math.sin(t * 2 + i * 2) * 0.5, 1.7 + k * 1.6, 4.9); n.material.opacity = 1 - k; });
      // pintura
      const n = Math.floor((t / 1.6) % 7); if (n !== lastPaint) { paintCanvas(n); lastPaint = n; }
      pose(painter, { aB: -1.9 + Math.sin(t * 7) * 0.2, sB: Math.sin(t * 4) * 0.25, aA: -0.8 });
      const p = painter.userData.armA.getWorldPosition(new THREE.Vector3()); root.worldToLocal(p); palette.position.set(p.x, p.y - 0.35, p.z - 0.25);
    };
  };

  /* 3.º · My neighbourhood: calle con bici, camión, semáforo y tienditas */
  S.town = () => {
    const road = box(13.4, 0.05, 1.6, C.road, 0, 0.03, 5.0); road.castShadow = false;
    for (let k = -6; k <= 6; k += 1.6) box(0.7, 0.02, 0.1, 0xffffff, k, 0.06, 5.0).castShadow = false;
    [0, 1, 2, 3].forEach(i => box(0.25, 0.02, 1.4, 0xffffff, 3.5 + i * 0.45, 0.065, 5.0).castShadow = false);
    const shop = (x, z, wall, sign, c) => {
      const g = grp(x, 0, z); box(1.6, 1.5, 1.3, wall, 0, 0.75, 0, g);
      const aw = box(1.7, 0.1, 0.5, c, 0, 1.25, 0.8, g); aw.rotation.x = 0.35;
      box(0.45, 0.75, 0.04, C.sky, -0.35, 0.38, 0.66, g); box(0.55, 0.45, 0.04, 0xBFE3FA, 0.35, 0.65, 0.66, g);
      panel(1.4, 0.35, (xx, w, h) => { xx.fillStyle = '#fff'; xx.fillRect(0, 0, w, h); xx.fillStyle = '#1E2A5A'; xx.font = `800 64px ${K.FONT}`; xx.textAlign = 'center'; xx.textBaseline = 'middle'; xx.fillText(sign, w / 2, h / 2 + 4); }, 0, 1.68, 0.66, g, 400);
      return g;
    };
    shop(4.3, -4.0, 0xFFF3DE, 'BAKERY', C.coral); shop(6.2, -4.0, 0xE5F2FF, 'BOOKS', C.sky);
    const park = flatDisc(0.9, 0x74C66A, 5.3, 0.04, -1.3); tree(5.3, -1.3, 0.8);
    const light = grp(3.6, 0, 3.8); box(0.1, 1.6, 0.1, C.ink, 0, 0.8, 0, light); box(0.32, 0.8, 0.26, C.ink, 0, 1.9, 0, light);
    const bulbs = [[0xE5484D, 2.15], [0xFFC93C, 1.9], [0x2F9E62, 1.65]].map(([c, y]) => { const b = ball(0.09, c, 0, y, 0.14, light); b.material = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0 }); return b; });
    // bici con ciclista
    const bike = grp(0, 0, 4.65);
    const wheels = [-0.45, 0.45].map(dx => { const w = put(K.mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 18), M(C.ink)), dx, 0.32, 0, bike); return w; });
    box(0.9, 0.06, 0.06, C.coral, 0, 0.5, 0, bike).rotation.z = 0.1; box(0.06, 0.45, 0.06, C.coral, -0.15, 0.6, 0, bike); box(0.06, 0.5, 0.06, C.coral, 0.4, 0.6, 0, bike);
    box(0.3, 0.06, 0.18, C.ink, -0.15, 0.85, 0, bike); box(0.06, 0.06, 0.5, C.ink, 0.42, 0.88, 0, bike);
    const rider = actor({ shirt: C.sun, style: 'short', scale: 0.75, cap: C.coral }); bike.add(rider); rider.position.set(-0.05, 0.4, 0); rider.rotation.y = Math.PI / 2;
    // camión
    const bus = grp(0, 0, 5.4);
    box(2.0, 0.9, 0.75, C.sun, 0, 0.65, 0, bus); [-0.6, -0.1, 0.4].forEach(dx => box(0.4, 0.3, 0.77, 0xBFE3FA, dx, 0.85, 0, bus)); box(0.05, 0.3, 0.6, 0xBFE3FA, -1.0, 0.85, 0, bus);
    [-0.6, 0.6].forEach(dx => [-0.36, 0.36].forEach(dz => { const w = cyl(0.18, 0.18, 0.08, C.ink, dx, 0.2, dz, bus); w.rotation.x = Math.PI / 2; }));
    const walker = actor({ shirt: 0x7E57C2, style: 'bun', scale: 0.95 });
    const dog = pet(0, 0, 0xF1D27A); dog.scale.setScalar(0.6);
    return t => {
      const lc = Math.floor(t / 2.5) % 3; bulbs.forEach((b, i) => { b.material.emissiveIntensity = [2, 1, 0][lc] === i ? 1.2 : 0; b.material.color.setHex([0xE5484D, 0xFFC93C, 0x2F9E62][i]).multiplyScalar([2, 1, 0][lc] === i ? 1 : 0.35); });
      const bx = ((t * 1.7) % 15) - 7.2; bike.position.x = bx; bike.scale.setScalar(clamp(Math.min(bx + 7.2, 7.8 - bx) * 1.5));
      wheels.forEach(w => { w.rotation.z = -t * 6; });
      pose(rider, { lA: -1.1 + Math.sin(t * 8) * 0.45, lB: -1.1 - Math.sin(t * 8) * 0.45, aA: -1.2, aB: -1.2, bend: 0.25 });
      const ux = 7.2 - ((t * 1.2 + 6) % 15); bus.position.x = ux; bus.scale.setScalar(clamp(Math.min(ux + 7.2, 7.8 - ux) * 1.5));
      stroll(walker, [[3.9, 2.0], [6.8, 2.0], [6.8, -2.4]], t, 5);
      dog.position.set(walker.position.x + 0.6 * Math.cos(walker.rotation.y), 0, walker.position.z - 0.6 * Math.sin(walker.rotation.y));
      dog.rotation.y = walker.rotation.y - Math.PI / 2; dog.update(t);
    };
  };

  /* 3.º · People and animals: zoológico con jirafa que come, elefante que se echa agua y el cuidador */
  S.zoo = () => {
    for (let i = 0; i < 9; i++) box(0.08, 0.6, 0.08, C.trunk, 3.6 + i * 0.42, 0.3, -0.1);
    box(3.5, 0.06, 0.05, C.trunk, 5.3, 0.5, -0.1); box(3.5, 0.06, 0.05, C.trunk, 5.3, 0.25, -0.1);
    const tr = tree(4.0, -4.3, 1.3);
    // jirafa
    const gir = grp(4.6, 0, -3.0), gc = 0xF1C04F;
    box(1.0, 0.55, 0.45, gc, 0, 1.15, 0, gir);
    [[-0.35, -0.15], [-0.35, 0.15], [0.35, -0.15], [0.35, 0.15]].forEach(([x, z]) => box(0.12, 0.95, 0.12, gc, x, 0.47, z, gir));
    const neck = grp(-0.4, 1.3, 0, gir); box(0.2, 1.3, 0.2, gc, 0, 0.65, 0, neck); const ghead = grp(0, 1.35, 0, neck); box(0.45, 0.25, 0.25, gc, -0.12, 0, 0, ghead); [-0.08, 0.08].forEach(z => cyl(0.03, 0.03, 0.2, 0x8A5A3B, 0.02, 0.2, z, ghead, 6));
    ball(0.035, C.ink, -0.15, 0.05, 0.13, ghead); ball(0.035, C.ink, -0.15, 0.05, -0.13, ghead);
    [[0.2, 1.2], [-0.1, 1.1], [0.3, 1.0]].forEach(([x, y]) => box(0.16, 0.16, 0.47, 0xB9773F, x, y, 0, gir));
    gir.rotation.y = 0.5;
    // elefante
    const ele = grp(6.2, 0, -2.6), ec = 0x9AA3B8;
    box(1.2, 0.8, 0.8, ec, 0, 0.85, 0, ele);
    [[-0.4, -0.25], [-0.4, 0.25], [0.4, -0.25], [0.4, 0.25]].forEach(([x, z]) => box(0.22, 0.5, 0.22, ec, x, 0.25, z, ele));
    const ehead = grp(-0.7, 1.05, 0, ele); box(0.5, 0.55, 0.55, ec, 0, 0, 0, ehead); [-0.32, 0.32].forEach(z => box(0.1, 0.5, 0.35, 0xB7C3D6, 0.1, 0, z, ehead));
    ball(0.04, C.ink, -0.26, 0.1, 0.15, ehead); ball(0.04, C.ink, -0.26, 0.1, -0.15, ehead);
    const trunk = grp(-0.25, -0.1, 0, ehead); box(0.16, 0.55, 0.16, ec, 0, -0.27, 0, trunk);
    ele.rotation.y = -0.6;
    const spray = particles(8, 0x5BC0EB, 0.06);
    const pond = water(1.3, 0.9, 6.5, -4.3);
    // cuidador con cubeta
    const keeper = actor({ shirt: C.green, pants: 0xB9773F, cap: C.green, scale: 1 });
    const bucket = cyl(0.17, 0.13, 0.26, C.sky, 0, 0, 0);
    const monkey = grp(-6.2, 0, 3.6); box(0.35, 0.4, 0.3, 0x8B5A2B, 0, 1.4, 0, monkey); box(0.3, 0.28, 0.28, 0x8B5A2B, 0, 1.75, 0, monkey); box(0.2, 0.15, 0.05, 0xF7DDB6, 0, 1.72, 0.15, monkey);
    const marm = grp(0.2, 1.6, 0, monkey); box(0.1, 0.5, 0.1, 0x8B5A2B, 0, 0.25, 0, marm);
    return t => {
      const eat = (Math.sin(t * 0.9) + 1) / 2;
      neck.rotation.z = -0.15 - eat * 0.35; ghead.rotation.z = eat * 0.3;
      tr.userData.top.rotation.y = Math.sin(t) * 0.05;
      const sp = Math.max(0, Math.sin(t * 1.2));
      trunk.rotation.z = -sp * 2.2;
      spray.forEach((s, i) => { const k = ((t * 1.5 + i / 8) % 1); s.visible = sp > 0.7; const base = new THREE.Vector3(5.6, 1.9, -2.2); s.position.set(base.x + k * 0.9, base.y + Math.sin(k * Math.PI) * 0.9, base.z - k * 0.5 + (i % 3) * 0.1); });
      stroll(keeper, [[3.6, 1.2], [6.8, 1.2]], t, 5);
      pose(keeper, { ...walkPose(t), aB: -0.15 });
      const hp = keeper.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp); bucket.position.set(hp.x, hp.y - 0.55, hp.z);
      monkey.position.y = Math.abs(Math.sin(t * 3)) * 0.35; marm.rotation.z = Math.sin(t * 6) * 0.6 - 2.4;
    };
  };

  /* 4.º · What is happening? Parque: alguien se columpia, otro vuela un papalote y dos juegan fut */
  S.park = () => {
    const sw = grp(5.0, 0, -3.6);
    [-1.0, 1.0].forEach(dx => { const a = box(0.1, 2.1, 0.1, C.coral, dx, 1.0, -0.4, sw); a.rotation.x = 0.2; const b = box(0.1, 2.1, 0.1, C.coral, dx, 1.0, 0.4, sw); b.rotation.x = -0.2; });
    box(2.2, 0.1, 0.1, C.coral, 0, 2.05, 0, sw);
    const swing = grp(0, 2.0, 0, sw); [-0.25, 0.25].forEach(dx => box(0.03, 1.4, 0.03, C.ink, dx, -0.7, 0, swing)); box(0.6, 0.06, 0.3, C.sun, 0, -1.4, 0, swing);
    const swinger = actor({ shirt: C.sky, style: 'pigtails', scale: 0.7 }); swing.add(swinger); swinger.position.set(0, -1.82, 0.05); swinger.rotation.y = 0; root.remove(swinger);
    const sw2 = grp(0.2, 2.0, 0, sw); sw2.visible = false;
    // papalote
    const flyer = actor({ shirt: C.green, style: 'curly' }); flyer.position.set(6.6, 0, -0.6); flyer.rotation.y = Math.PI * 0.85;
    const kite = grp(0, 0, 0); const kb = box(0.7, 0.7, 0.04, C.coral, 0, 0, 0, kite); kb.rotation.z = Math.PI / 4; box(0.04, 0.9, 0.05, C.sun, 0, 0, 0.02, kite);
    const tail = [0, 1, 2].map(i => box(0.14, 0.14, 0.03, [C.sun, C.sky, C.green][i], 0, -0.55 - i * 0.25, 0, kite));
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0x1E2A5A })); root.add(line);
    // fut
    const goal = grp(-6.3, 0, 5); box(0.08, 1, 0.08, 0xffffff, 0, 0.5, -0.6, goal); box(0.08, 1, 0.08, 0xffffff, 0, 0.5, 0.6, goal); box(0.08, 0.08, 1.3, 0xffffff, 0, 1, 0, goal);
    const p1 = actor({ shirt: C.coral, style: 'short' }), p2 = actor({ shirt: C.sky, style: 'long' });
    p1.position.set(-4.6, 0, 5); p1.rotation.y = Math.PI / 2; p2.position.set(0.6, 0, 5); p2.rotation.y = -Math.PI / 2;
    const fball = ball(0.18, 0xffffff, 0, 0.18, 5);
    const sayP = bubble("I'm swinging!", { size: 0.8 });
    return t => {
      const s = Math.sin(t * 2.2) * 0.75; swing.rotation.x = s;
      pose(swinger, { lA: -Math.PI / 2 + s * 0.6, lB: -Math.PI / 2 + s * 0.6, aA: -2.8, aB: -2.8 });
      swinger.userData.tilt.rotation.x = 0;
      const kx = 6.0 + Math.sin(t * 0.8) * 1.0, ky = 4.6 + Math.sin(t * 1.6) * 0.4, kz = -3.5;
      kite.position.set(kx, ky, kz); kite.rotation.z = Math.sin(t * 1.6) * 0.3; tail.forEach((b, i) => { b.position.x = Math.sin(t * 3 + i) * 0.12; });
      pose(flyer, { aB: -2.2 + Math.sin(t * 1.6) * 0.2, aA: -0.3 });
      const hp = flyer.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp); hp.y -= 0.45;
      line.geometry.setFromPoints([hp, kite.position]);
      sayP.visible = (t % 6) < 3; sayP.position.set(5.0, 3.4, -3.2);
      const P = 2.4, f = (t % (P * 2)), right = f < P, k = (f % P) / P;
      fball.position.x = right ? mix(-4.2, 0.2, ease(k)) : mix(0.2, -4.2, ease(k)); fball.rotation.z = -fball.position.x * 2;
      pose(p1, { lA: !right && k > 0.85 ? -0.9 : right && k < 0.1 ? -0.9 : 0.1, aA: -0.3, aB: 0.3 });
      pose(p2, { lB: right && k > 0.85 ? -0.9 : !right && k < 0.1 ? -0.9 : 0.1, aA: 0.3, aB: -0.3 });
    };
  };

  /* 4.º · Yesterday and last weekend: feria con rueda de la fortuna, globos y helados */
  S.fair = () => {
    const wheel = grp(5.4, 2.4, -4.0);
    [-0.5, 0.5].forEach(dz => { const leg1 = box(0.12, 2.8, 0.12, C.ink, -0.8, -1.1, dz, wheel); leg1.rotation.z = -0.35; const leg2 = box(0.12, 2.8, 0.12, C.ink, 0.8, -1.1, dz, wheel); leg2.rotation.z = 0.35; });
    const spin = grp(0, 0, 0, wheel);
    const rim = put(K.mesh(new THREE.TorusGeometry(1.7, 0.07, 6, 30), M(C.coral)), 0, 0, 0.3, spin); put(K.mesh(new THREE.TorusGeometry(1.7, 0.07, 6, 30), M(C.coral)), 0, 0, -0.3, spin);
    for (let i = 0; i < 8; i++) { const sp = box(0.05, 3.4, 0.05, 0xffffff, 0, 0, 0.3, spin); sp.rotation.z = i * Math.PI / 8; }
    cyl(0.18, 0.18, 0.8, C.sun, 0, 0, 0, spin).rotation.x = Math.PI / 2;
    const cabins = Array.from({ length: 6 }, (_, i) => { const c = grp(0, 0, 0, wheel); box(0.5, 0.45, 0.5, [C.sun, C.sky, C.green, C.coral, 0x7E57C2, 0xF5A048][i], 0, -0.3, 0, c); box(0.04, 0.3, 0.04, C.ink, 0, 0, 0, c); return c; });
    // carrito de helados
    const cart = grp(4.2, 0, -0.6); box(1.2, 0.8, 0.7, 0xffffff, 0, 0.6, 0, cart); [-0.4, 0.4].forEach(dx => { const w = cyl(0.2, 0.2, 0.08, C.ink, dx, 0.2, 0.37, cart); w.rotation.x = Math.PI / 2; });
    box(0.05, 1.2, 0.05, C.ink, 0, 1.6, 0, cart); const um = cone(0.8, 0.35, C.coral, 0, 2.3, 0, cart, 8);
    const seller = actor({ shirt: 0xffffff, cap: C.coral, scale: 1 }); seller.position.set(4.2, 0, -1.4); seller.rotation.y = Math.PI;
    const bs = actor({ shirt: C.sun, style: 'bun', scale: 1 }); bs.position.set(6.6, 0, 0.6); bs.rotation.y = -0.6;
    const bal = [C.coral, C.sky, C.green, 0x7E57C2].map((c, i) => balloon(6.95 + (i % 2) * 0.3 - 0.15, 0.5 + Math.floor(i / 2) * 0.3 - 0.15, c, 2.4 + i * 0.15));
    const eaters = [actor({ shirt: C.green, style: 'pigtails', scale: 0.8 }), actor({ shirt: C.coral, style: 'curly', scale: 0.8 })];
    const cones = eaters.map(() => { const g = grp(); cone(0.1, 0.3, 0xE8B062, 0, 0, 0, g); ball(0.12, 0xF7A8C0, 0, 0.18, 0, g); g.rotation.x = Math.PI; return g; });
    cones.forEach(c => { c.children[0].rotation.x = Math.PI; c.rotation.x = 0; c.children[0].position.y = -0.05; c.children[1].position.y = 0.12; });
    const say = bubble('I went to the fair!', { size: 0.95 });
    return t => {
      spin.rotation.z = t * 0.5;
      cabins.forEach((c, i) => { const a = t * 0.5 + i * TAU / 6; c.position.set(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0); });
      bal.forEach((b, i) => { b.position.y = Math.sin(t * 1.5 + i) * 0.1; b.rotation.z = Math.sin(t + i) * 0.08; });
      pose(seller, { sA: (t % 4) < 1.2 ? 2.4 + Math.sin(t * 10) * 0.3 : 0.1 });
      pose(bs, { aB: -2.4 });
      eaters.forEach((e, i) => {
        stroll(e, [[-5.8, 4.8 + i * 0.6], [2.6, 4.8 + i * 0.6]], t, 6, i * 1.5);
        pose(e, { ...walkPose(t + i), aB: -1.5 + Math.max(0, Math.sin(t * 2 + i)) * -0.6 });
        const hp = e.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp);
        cones[i].position.copy(hp).add(new THREE.Vector3(0, -0.1, 0).add(new THREE.Vector3(0, 0, 0.4).applyAxisAngle(new THREE.Vector3(0, 1, 0), e.rotation.y)));
      });
      say.visible = (t % 7) < 3.5; say.position.set(-1.5, 2.6, 5.0);
    };
  };

  /* 4.º · Our planet: volcán con humo, una niña planta un árbol que crece y una ballena sale a echar agua */
  S.planet = () => {
    const vol = grp(5.6, 0, -4.0);
    const vc = cyl(0.35, 1.5, 1.8, 0x9A6743, 0, 0.9, 0, vol, 10); vc.material = K.mat(0x9A6743, { flat: true });
    cyl(0.36, 0.36, 0.06, 0xEF5B3F, 0, 1.82, 0, vol, 10);
    const smoke = particles(5, 0xD9DEE8, 0.25);
    const kid = actor({ shirt: C.green, style: 'long' }); kid.position.set(4.3, 0, -0.8); kid.rotation.y = Math.PI / 2;
    const sap = tree(5.3, -0.8, 1, 0x5AB25C);
    const mound = flatDisc(0.4, 0x8A5A3B, 5.3, 0.04, -0.8);
    const can = grp(0, 0, 0); box(0.3, 0.25, 0.22, C.sky, 0, 0, 0, can); box(0.06, 0.06, 0.3, C.sky, 0, 0.05, 0.25, can);
    const drops = particles(4, 0x5BC0EB, 0.05);
    const bins = [[C.sky, 'paper'], [C.sun, 'plastic'], [C.green, 'glass']].map(([c], i) => box(0.45, 0.6, 0.45, c, 6.1 + i * 0.5 - 0.5, 0.3, 1.4));
    const recy = actor({ shirt: C.sun, style: 'short', scale: 0.8 });
    const bottle = cyl(0.07, 0.07, 0.25, 0x7FD0F5, 0, 0, 0);
    // mar enfrente
    const sea = water(13.2, 1.7, 0, 5.0);
    const whale = grp(0, 0, 5.0); const wb = ball(0.5, 0x3E6FB0, 0, 0, 0, whale); wb.scale.set(1.8, 0.8, 1); const tailW = box(0.12, 0.4, 0.6, 0x3E6FB0, -0.95, 0.15, 0, whale); ball(0.05, C.ink, 0.6, 0.12, 0.38, whale); ball(0.05, C.ink, 0.6, 0.12, -0.38, whale);
    const spout = particles(6, 0xBFE3FA, 0.08);
    const peng = [-5.5, -4.8].map(x => { const p = grp(x, 0, 3.7); box(0.35, 0.5, 0.3, C.ink, 0, 0.3, 0, p); box(0.25, 0.35, 0.05, 0xffffff, 0, 0.27, 0.15, p); cone(0.06, 0.15, 0xF5A048, 0, 0.45, 0.2, p, 4).rotation.x = Math.PI / 2; return p; });
    const say = bubble('Save the planet!', { size: 0.9, bg: '#2F9E62', fg: '#ffffff' });
    return t => {
      smoke.forEach((s, i) => { const k = ((t * 0.35 + i / 5) % 1); s.position.set(5.6 + Math.sin(t + i) * 0.2 + k * 0.4, 2.0 + k * 2.2, -4.0); s.scale.setScalar(0.6 + k * 1.2); });
      const P = 9, f = t % P;
      sap.scale.setScalar(0.15 + ease(seg(f, 1, 6)) * 0.85);
      can.visible = f > 1 && f < 6;
      pose(kid, f > 1 && f < 6 ? { aB: -1.3, bend: 0.1 } : { bend: 0.4 * Math.sin(seg(f, 0, 1) * Math.PI), aA: -1, aB: -1 });
      const hp = kid.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp);
      can.position.set(hp.x + 0.35, hp.y - 0.25, hp.z); can.rotation.z = -0.4;
      drops.forEach((d, i) => { const k = ((t * 1.6 + i / 4) % 1); d.visible = can.visible; d.position.set(can.position.x + 0.3, can.position.y - k * 0.8, can.position.z + (i - 1.5) * 0.04); });
      // reciclar
      const r = t % 5;
      if (r < 2.5) { goAlong(recy, [[3.8, 2.4], [6.1, 2.1]], r / 2.5, t); bottle.visible = true; }
      else if (r < 3.2) { recy.position.set(6.1, 0, 2.1); recy.rotation.y = Math.PI; pose(recy, { aB: -2.2 }); bottle.visible = r < 2.9; }
      else { goAlong(recy, [[6.1, 2.1], [3.8, 2.4]], (r - 3.2) / 1.8, t); bottle.visible = false; }
      const bp = recy.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(bp); bottle.position.set(bp.x, bp.y - 0.5, bp.z);
      // ballena
      const wx = ((t * 0.8) % 14) - 7, up = Math.sin(t * 1.4);
      whale.position.set(wx, -0.25 + Math.max(0, up) * 0.35, 5.0); whale.rotation.z = Math.cos(t * 1.4) * 0.1; tailW.rotation.z = Math.sin(t * 4) * 0.4;
      whale.scale.setScalar(clamp(Math.min(wx + 7, 7 - wx) * 1.2));
      spout.forEach((s, i) => { const k = ((t * 1.3 + i / 6) % 1); s.visible = up > 0.3 && whale.scale.x > 0.5; s.position.set(wx + 0.2 + (i - 2.5) * 0.08 * k, 0.5 + Math.sin(k * Math.PI) * 1.0, 5.0); });
      peng.forEach((p, i) => { p.rotation.z = Math.sin(t * 5 + i) * 0.2; p.position.y = Math.abs(Math.sin(t * 5 + i)) * 0.1; });
      say.visible = (t % 8) > 4; say.position.set(5.3, 2.6, -0.8);
    };
  };

  /* 4.º · Shopping and money: puesto del mercado, la cliente empuja su carrito y paga con una moneda */
  S.shop = () => {
    const stall = grp(5.3, 0, -3.8);
    box(2.8, 0.9, 0.9, C.trunk, 0, 0.45, 0, stall);
    [-1.3, 1.3].forEach(dx => box(0.1, 2.2, 0.1, C.trunk, dx, 1.1, 0.4, stall));
    for (let i = 0; i < 7; i++) { const a = box(0.4, 0.08, 1.2, i % 2 ? 0xffffff : C.coral, -1.2 + i * 0.4, 2.2, 0.1, stall); a.rotation.x = 0.25; }
    [[-0.9, C.coral], [-0.3, C.sun], [0.3, C.green], [0.9, 0xF5A048]].forEach(([dx, c]) => { box(0.5, 0.2, 0.5, 0xB9773F, dx, 1.0, 0.1, stall); for (let j = 0; j < 3; j++) ball(0.1, c, dx - 0.12 + j * 0.12, 1.17, 0.1, stall); });
    panel(1.0, 0.35, (x, w, h) => { x.fillStyle = '#FFC93C'; x.fillRect(0, 0, w, h); x.fillStyle = '#1E2A5A'; x.font = `800 60px ${K.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$5', w / 2, h / 2 + 4); }, -0.2, 0.6, 0.46, stall, 300);
    const seller = actor({ shirt: 0xffffff, cap: C.green, scale: 1 }); seller.position.set(5.3, 0, -4.6);
    const shopper = actor({ shirt: 0x7E57C2, style: 'long', scale: 0.95 });
    const cart = grp(); box(0.6, 0.4, 0.45, 0xB7C3D6, 0, 0.55, 0, cart); box(0.05, 0.4, 0.45, 0xB7C3D6, -0.3, 0.85, 0, cart); [[-0.25, -0.18], [-0.25, 0.18], [0.25, -0.18], [0.25, 0.18]].forEach(([x, z]) => ball(0.07, C.ink, x, 0.08, z, cart)); box(0.04, 0.4, 0.04, 0xB7C3D6, 0, 0.3, 0, cart);
    const goods = [ball(0.12, C.coral, 0.1, 0.82, 0.08, cart), ball(0.12, C.sun, -0.1, 0.82, -0.08, cart), box(0.18, 0.26, 0.14, C.sky, 0.12, 0.85, -0.1, cart)];
    const coin = cyl(0.12, 0.12, 0.04, C.sun, 0, 0, 0); coin.material = M(C.sun, { metalness: 0.4, roughness: 0.3 });
    const thanks = bubble('Thank you!', { size: 0.8 }), price = bubble('How much?', { size: 0.8, bg: '#FFC93C' });
    const kid2 = actor({ shirt: C.coral, style: 'curly', scale: 0.75 });
    const bag = box(0.3, 0.35, 0.18, 0xF5A048);
    return t => {
      const P = 10, f = t % P;
      const path = [[3.9, 2.2], [3.9, -2.2], [5.3, -2.6]];
      if (f < 3) goAlong(shopper, path, f / 3, t);
      else if (f < 6) { shopper.position.set(5.3, 0, -2.6); shopper.rotation.y = Math.PI; pose(shopper, { aB: f > 4 && f < 5 ? -1.6 : -0.9, aA: -0.9 }); }
      else goAlong(shopper, [[5.3, -2.6], [6.7, -1.6], [6.7, 2.2], [3.9, 2.2]], (f - 6) / 4, t);
      if (f < 3 || f >= 6) pose(shopper, { ...walkPose(t), aA: -0.9, aB: -0.9 });
      cart.position.copy(shopper.position).add(new THREE.Vector3(0, 0, 0.75).applyAxisAngle(new THREE.Vector3(0, 1, 0), shopper.rotation.y)); cart.rotation.y = shopper.rotation.y + Math.PI / 2;
      goods.forEach((g, i) => { g.visible = f > 5 || i === 0; });
      const ck = seg(f, 4, 5); coin.visible = ck > 0 && ck < 1; coin.position.set(5.3, 1.3 + Math.sin(ck * Math.PI) * 0.8, mix(-2.4, -4.4, ck)); coin.rotation.x = ck * 12;
      price.visible = f > 3 && f < 4.2; price.position.set(5.0, 2.6, -2.4);
      thanks.visible = f > 5 && f < 6.5; thanks.position.set(5.6, 3.0, -4.6);
      pose(seller, { aA: -1, aB: f > 4.8 && f < 6 ? -2.2 : -1 });
      stroll(kid2, [[-5.8, 5], [2.4, 5]], t, 6); pose(kid2, { ...walkPose(t), aB: -0.2 });
      const hp = kid2.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp); bag.position.set(hp.x, hp.y - 0.45, hp.z);
    };
  };

  /* 5.º · My experiences: campamento con fogata, malvaviscos, muro para escalar y canoa en el río */
  S.camp = () => {
    const tent = grp(6.0, 0, -4.0);
    [-1, 1].forEach(sd => { const sdb = box(0.06, 1.45, 1.8, sd < 0 ? C.sun : 0xF5A048, sd * 0.48, 0.62, 0, tent); sdb.rotation.z = sd * 0.62; });
    const door = cone(0.42, 0.95, C.ink, 0, 0.47, 0.9, tent, 3); door.scale.z = 0.05;
    tent.rotation.y = 0.3;
    // fogata
    const fire = grp(5.2, 0, -1.6);
    [0, 1, 2].forEach(i => { const l = box(0.7, 0.12, 0.12, C.trunk, 0, 0.08, 0, fire); l.rotation.y = i * Math.PI / 3; });
    const fl = [[0, 0.45, 0.25, 0xF5A048], [0.12, 0.3, 0.16, C.sun], [-0.1, 0.32, 0.15, C.coral]].map(([dx, h, r, c]) => { const f = cone(r, h, c, dx, 0.15 + h / 2, 0, fire, 6); f.material = M(c, { emissive: c, emissiveIntensity: 0.6 }); return f; });
    const sparks = particles(4, C.sun, 0.04);
    const campers = [[4.2, -1.3, 1.3], [5.6, -0.5, 2.6]].map(([x, z, r], i) => {
      box(0.6, 0.35, 0.35, C.trunk, x, 0.18, z).rotation.y = r;
      const a = actor({ shirt: [C.coral, C.green][i], style: ['short', 'long'][i], scale: 0.8 }); a.position.set(x, 0, z); a.rotation.y = r; sit(a, 0.38); return a;
    });
    const stick = grp(0, -0.5, 0, campers[0].userData.armB); box(0.03, 0.03, 1.0, C.trunk, 0, 0, 0.45, stick); ball(0.08, 0xffffff, 0, 0, 0.95, stick);
    // muro para escalar
    const wall = grp(3.9, 0, -4.4); box(1.2, 2.8, 0.3, 0xB7C3D6, 0, 1.4, 0, wall);
    [[-0.3, 0.6], [0.3, 1.0], [-0.2, 1.5], [0.3, 1.9], [-0.25, 2.3], [0.2, 2.6]].forEach(([x, y], i) => ball(0.08, [C.coral, C.sun, C.green, C.sky][i % 4], x, y, 0.17, wall));
    const climber = actor({ shirt: C.sky, style: 'pigtails', scale: 0.75 });
    // río con canoa
    const river = water(13.2, 1.6, 0, 5.0);
    const canoe = grp(0, 0.1, 5.0); const hull = box(1.6, 0.25, 0.5, C.coral, 0, 0, 0, canoe); box(0.25, 0.25, 0.5, C.coral, 0.9, 0.08, 0, canoe).rotation.z = 0.4; box(0.25, 0.25, 0.5, C.coral, -0.9, 0.08, 0, canoe).rotation.z = -0.4;
    const rower = actor({ shirt: C.sun, cap: C.sky, scale: 0.7 }); canoe.add(rower); rower.position.set(0, 0.1 - 0.62 * 0.7 + 0.2, 0); rower.rotation.y = Math.PI / 2;
    const paddle = grp(0, 0.9, 0, canoe); box(0.04, 1.4, 0.04, C.trunk, 0, 0, 0, paddle); box(0.12, 0.3, 0.04, C.trunk, 0, -0.7, 0, paddle);
    const say = bubble('I have climbed a wall!', { size: 0.95 });
    return t => {
      fl.forEach((f, i) => { f.scale.set(1 + Math.sin(t * 17 + i) * 0.12, 0.8 + Math.abs(Math.sin(t * 11 + i * 2)) * 0.4, 1); });
      sparks.forEach((s, i) => { const k = ((t * 0.8 + i / 4) % 1); s.position.set(5.2 + Math.sin(t * 3 + i) * 0.25, 0.6 + k * 1.6, -1.6); s.material.opacity = 1 - k; });
      pose(campers[0], { lA: -Math.PI / 2, lB: -Math.PI / 2, aB: -1.3 + Math.sin(t * 1.5) * 0.1, aA: -0.4 });
      pose(campers[1], { lA: -Math.PI / 2, lB: -Math.PI / 2, aA: -1.2 + Math.sin(t * 6) * 0.15, aB: -1.2 - Math.sin(t * 6) * 0.15 });
      const P = 9, f = t % P, up = f < 4 ? f / 4 : f < 5 ? 1 : 1 - (f - 5) / 4;
      climber.position.set(3.9 + Math.sin(t * 3) * 0.12, up * 1.8, -4.05); climber.rotation.y = Math.PI;
      const c = f < 4 || f > 5 ? Math.sin(t * 6) : 0;
      pose(climber, { aA: -2.8 + c * 0.4, aB: -2.8 - c * 0.4, lA: -0.4 - c * 0.3, lB: -0.4 + c * 0.3 });
      if (f >= 4 && f < 5) pose(climber, { sA: 2.6, sB: 2.6 });
      say.visible = f > 3.6 && f < 6; say.position.set(3.9, 4.2, -4.0);
      const cx = ((t * 0.9) % 15) - 7.5; canoe.position.x = cx; canoe.scale.setScalar(clamp(Math.min(cx + 7.5, 7.5 - cx) * 1.2)); canoe.rotation.z = Math.sin(t * 2) * 0.04;
      paddle.rotation.x = Math.sin(t * 3) * 0.6; paddle.rotation.z = Math.cos(t * 3) * 0.5; paddle.position.z = Math.sin(t * 3) * 0.35;
      pose(rower, { lA: -Math.PI / 2, lB: -Math.PI / 2, aA: -1.3 + Math.sin(t * 3) * 0.3, aB: -1.3 - Math.sin(t * 3) * 0.3 });
    };
  };

  /* 5.º · My future plans: cohete que despega, astronauta que saluda y un niño que ve las estrellas */
  S.rocket = () => {
    const padB = cyl(1.0, 1.1, 0.25, 0xB7C3D6, 5.4, 0.12, -3.3, null, 16);
    const tower = grp(6.6, 0, -3.3); box(0.2, 3.4, 0.2, C.coral, 0, 1.7, 0, tower); for (let i = 0; i < 6; i++) box(0.5, 0.06, 0.06, C.coral, -0.25, 0.4 + i * 0.55, 0, tower);
    const rocket = grp(5.4, 0.25, -3.3);
    cyl(0.4, 0.4, 2.0, 0xffffff, 0, 1.2, 0, rocket, 16); cone(0.4, 0.8, C.coral, 0, 2.6, 0, rocket, 16);
    const win = cyl(0.17, 0.17, 0.05, C.sky, 0, 1.6, 0.39, rocket, 16); win.rotation.x = Math.PI / 2;
    [0, 1, 2].forEach(i => { const fin = box(0.05, 0.6, 0.45, C.coral, Math.cos(i * TAU / 3) * 0.4, 0.4, Math.sin(i * TAU / 3) * 0.4, rocket); fin.rotation.y = -i * TAU / 3; });
    const flame = cone(0.3, 0.9, C.sun, 0, -0.3, 0, rocket, 10); flame.rotation.x = Math.PI; flame.material = M(C.sun, { emissive: 0xFF8A00, emissiveIntensity: 1 });
    const smoke = particles(6, 0xE5E9F2, 0.3);
    const astro = actor({ shirt: 0xffffff, pants: 0xffffff, shoes: C.ink, style: 'bald', scale: 1 }); astro.position.set(4.0, 0, -1.2); astro.rotation.y = 0.5;
    const helmet = ball(0.42, 0xBFE3FA, 0, 0.3, 0, astro.userData.head); helmet.material = M(0xBFE3FA, { transparent: true, opacity: 0.45 });
    box(0.4, 0.5, 0.25, 0xB7C3D6, 0, 0.32, -0.27, astro.userData.hips);
    const count = bubble('3', { size: 0.7, bg: '#FFC93C' }); const cnt = ['3', '2', '1', 'GO!'].map(n => bubble(n, { size: 0.7, bg: '#FFC93C' })); count.visible = false;
    // telescopio y estrellas enfrente
    const tel = grp(-2.6, 0, 5.0); [-0.2, 0.2].forEach(dx => { const l = box(0.05, 0.9, 0.05, C.ink, dx, 0.45, 0, tel); l.rotation.z = dx; });
    const tube = cyl(0.12, 0.18, 1.1, C.sky, 0.3, 1.1, 0, tel); tube.rotation.z = -0.6;
    const gazer = actor({ shirt: 0x7E57C2, style: 'curly', scale: 0.8 }); gazer.position.set(-3.4, 0, 5.0); gazer.rotation.y = Math.PI / 2;
    const stars = [[3.6, 4.6], [4.4, 5.4], [7.0, 4.4], [6.6, 5.6]].map(([x, y]) => { const s = glyph('★', '#FFC93C', 0.5); s.position.set(x, y, -5.0); return s; });
    const planetS = ball(0.35, 0x7E57C2, 3.9, 3.6, -4.8); const ringP = put(K.mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 24), M(C.sun)), 3.9, 3.6, -4.8); ringP.rotation.x = 1.2;
    const dream = bubble('I want to be an astronaut!', { size: 1.0 });
    return t => {
      const P = 12, f = t % P;
      let y = 0.25; flame.visible = false;
      if (f < 3) { cnt.forEach((c, i) => { c.visible = Math.floor(f / 0.75) === i; c.position.set(5.4, 4.0, -3.0); }); }
      else cnt.forEach(c => { c.visible = false; });
      if (f >= 3 && f < 6) { const k = seg(f, 3, 6); y = 0.25 + k * k * 12; flame.visible = true; }
      else if (f >= 6 && f < 8) { y = 20; }
      else if (f >= 8 && f < 11) { const k = seg(f, 8, 11); y = 0.25 + (1 - ease(k)) * 12; flame.visible = true; }
      rocket.position.y = y; rocket.visible = y < 14;
      flame.scale.set(1, 0.8 + Math.sin(t * 30) * 0.25, 1);
      smoke.forEach((s, i) => { const k = ((t * 1.1 + i / 6) % 1); s.visible = (f > 2.6 && f < 4.5) || (f > 10.2 && f < 11.5); const a = i / 6 * TAU; s.position.set(5.4 + Math.cos(a) * k * 1.3, 0.35 + k * 0.3, -3.3 + Math.sin(a) * k * 1.0); s.scale.setScalar(0.5 + k); });
      pose(astro, { sB: 2.4 + Math.sin(t * 8) * 0.3 });
      astro.position.y = f > 3 && f < 5 ? Math.abs(Math.sin(t * 7)) * 0.25 : 0;
      pose(gazer, { bend: 0.15, aA: -1.3, aB: -1.4 });
      stars.forEach((s, i) => s.scale.setScalar(0.35 + Math.abs(Math.sin(t * 2 + i)) * 0.25));
      planetS.position.y = 3.6 + Math.sin(t) * 0.1; ringP.position.y = planetS.position.y; ringP.rotation.z = t * 0.3;
      dream.visible = (t % 8) > 4; dream.position.set(-3.4, 2.6, 5.0);
    };
  };

  /* 5.º · Health and wellbeing: saltar la cuerda, hacer ejercicio, comer fruta y correr en la pista */
  S.health = () => {
    const jumper = actor({ shirt: C.coral, style: 'pigtails', scale: 0.9 }); jumper.position.set(4.4, 0, -2.6);
    const rope = put(K.mesh(new THREE.TorusGeometry(0.75, 0.03, 6, 24, Math.PI), M(C.ink)), 4.4, 0.95, -2.6); rope.rotation.y = Math.PI / 2;
    const stretch = actor({ shirt: C.green, style: 'short', scale: 1 }); stretch.position.set(6.3, 0, -2.4);
    flatDisc(0.6, 0x7E57C2, 6.3, 0.03, -2.4).scale.z = 1.6;
    const bowl = grp(5.4, 0, -4.4); box(1.0, 0.8, 0.6, C.trunk, 0, 0.4, 0, bowl); cyl(0.4, 0.25, 0.2, 0xffffff, 0, 0.9, 0, bowl);
    [[-0.15, C.coral], [0.1, C.sun], [0.0, C.green], [0.2, 0xF5A048]].forEach(([dx, c], i) => ball(0.13, c, dx, 1.05 + (i > 1 ? 0.08 : 0), (i % 2) * 0.1 - 0.05, bowl));
    const bottle = cyl(0.1, 0.1, 0.35, C.sky, 6.0, 0.98, -4.4);
    const heart = glyph('♥', '#EF5B7F', 0.7);
    // pista
    const track = box(13.2, 0.04, 1.7, 0xE07A5F, 0, 0.03, 5.0); track.castShadow = false;
    [4.45, 5.0, 5.55].forEach(z => box(13.2, 0.02, 0.05, 0xffffff, 0, 0.06, z).castShadow = false);
    const runners = [actor({ shirt: C.sky, style: 'long', scale: 0.85 }), actor({ shirt: C.sun, style: 'curly', scale: 0.85 })];
    return t => {
      const j = (t * 2.2) % 1;
      jumper.position.y = Math.sin(j * Math.PI) * 0.35; rope.rotation.z = j * TAU;
      rope.position.y = 0.95 + jumper.position.y * 0.3;
      pose(jumper, { sA: 0.5, sB: 0.5, aA: -0.4, aB: -0.4, lA: -0.2 * Math.sin(j * Math.PI), lB: -0.2 * Math.sin(j * Math.PI) });
      const s = Math.sin(t * 2.5);
      pose(stretch, { sA: 1.5 + s * 1.3, sB: 1.5 - s * 1.3, bend: Math.max(0, -s) * 0.4 });
      stretch.position.y = 0;
      heart.position.set(5.4, 2.0 + Math.sin(t * 2) * 0.15, -4.4); heart.scale.setScalar(0.6 + Math.abs(Math.sin(t * 4)) * 0.15);
      runners.forEach((r, i) => {
        const x = ((t * (2.0 + i * 0.4) + i * 5) % 15) - 7.5; r.position.set(x, 0, 4.72 + i * 0.55); r.rotation.y = Math.PI / 2;
        walk(r, t * 1.4 + i, 9, 0.9); r.scale.setScalar(0.85 * clamp(Math.min(x + 7.5, 7.5 - x) * 1.5));
      });
    };
  };

  /* 5.º · Making choices: puesto de helados; la niña piensa, elige un sabor y se va feliz */
  S.choices = () => {
    const st = grp(5.4, 0, -3.8);
    box(2.4, 1.0, 0.9, 0xffffff, 0, 0.5, 0, st);
    const flavors = [0xF7A8C0, 0x8B5A2B, 0xFFE38A, 0x9EE0B0];
    flavors.forEach((c, i) => { box(0.42, 0.12, 0.42, 0xB7C3D6, -0.75 + i * 0.5, 1.06, 0.1, st); ball(0.17, c, -0.75 + i * 0.5, 1.14, 0.1, st).scale.y = 0.6; });
    [-1.1, 1.1].forEach(dx => box(0.08, 1.6, 0.08, C.ink, dx, 1.8, -0.3, st));
    panel(2.3, 0.5, (x, w, h) => { x.fillStyle = '#EF5B7F'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `800 72px ${K.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ICE CREAM', w / 2, h / 2 + 4); }, 0, 2.6, -0.3, st, 512);
    const seller = actor({ shirt: 0xffffff, cap: C.coral, scale: 1 }); seller.position.set(5.4, 0, -4.7);
    const kid = actor({ shirt: C.sky, style: 'bun', scale: 0.85 });
    const thinkB = bubble('?', { size: 0.55, bg: '#FFFFFF' });
    const opts = flavors.map(c => { const b = ball(0.18, c); return b; });
    const myCone = grp(); cone(0.12, 0.35, 0xE8B062, 0, 0, 0, myCone).rotation.x = Math.PI; const scoop = ball(0.16, flavors[0], 0, 0.2, 0, myCone);
    const says = ['strawberry', 'chocolate', 'vanilla', 'mint'].map(f => bubble("I'd like " + f + ', please!', { size: 1.0 }));
    // letrero de caminos enfrente
    const post = grp(-2, 0, 4.6); box(0.12, 2.0, 0.12, C.trunk, 0, 1.0, 0, post);
    const arrows = [['PARK', 0.4, 1.7, C.green], ['BEACH', -0.4, 1.3, C.sky]].map(([txt, dx, y, c]) => panel(1.2, 0.35, (x, w, h) => { x.fillStyle = '#' + c.toString(16).padStart(6, '0'); x.beginPath(); x.moveTo(0, 0); x.lineTo(w * 0.85, 0); x.lineTo(w, h / 2); x.lineTo(w * 0.85, h); x.lineTo(0, h); x.fill(); x.fillStyle = '#fff'; x.font = `800 58px ${K.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w * 0.45, h / 2 + 4); }, dx, y, 0.08, post, 300));
    arrows[1].rotation.y = Math.PI; arrows[1].position.z = -0.08;
    const walker = actor({ shirt: C.coral, style: 'long', scale: 0.85 });
    return t => {
      const P = 11, f = t % P, n = Math.floor(t / P);
      scoop.material = M(flavors[n % 4]);
      if (f < 2.5) goAlong(kid, [[4.0, 2.2], [5.4, -2.6]], f / 2.5, t);
      else if (f < 6.5) { kid.position.set(5.4, 0, -2.6); kid.rotation.y = Math.PI; pose(kid, f < 5 ? { aB: -2.4, head: Math.sin(t * 3) * 0.4 } : { aB: -1.4 }); }
      else goAlong(kid, [[5.4, -2.6], [6.6, 0], [4.0, 2.2]], (f - 6.5) / 4.5, t);
      thinkB.visible = f > 2.5 && f < 5; thinkB.position.set(5.4, 2.4, -2.5);
      opts.forEach((o, i) => { o.visible = thinkB.visible; const a = t * 1.2 + i * TAU / 4; o.position.set(5.4 + Math.cos(a) * 0.65, 2.4 + Math.sin(a) * 0.35, -2.5); });
      says.forEach((b, i) => { b.visible = i === n % 4 && f > 4.8 && f < 6.5; b.position.set(5.4, 3.1, -2.4); });
      myCone.visible = f > 5.6; if (f > 6.5) pose(kid, { ...walkPose(t), aB: -1.4 });
      const hp = kid.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp); myCone.position.set(hp.x, hp.y - 0.25, hp.z).add(new THREE.Vector3(0, 0, 0.3).applyAxisAngle(new THREE.Vector3(0, 1, 0), kid.rotation.y));
      pose(seller, { aA: -1.2, aB: f > 5 && f < 6 ? -1.8 : -1.0 });
      const wf = t % 8;
      if (wf < 3) goAlong(walker, [[-5.5, 5.4], [-2.4, 5.4]], wf / 3, t);
      else if (wf < 5) { walker.position.set(-2.4, 0, 5.4); walker.rotation.y = Math.PI; pose(walker, { head: Math.sin(t * 2.4) * 0.6, aB: -1.5 }); }
      else goAlong(walker, [[-2.4, 5.4], [2.5, 5.4]], (wf - 5) / 3, t);
    };
  };

  /* 6.º · My life and experiences: un avión le da la vuelta a la isla, maletas, globo terráqueo y banderas */
  S.travel = () => {
    const plane = grp();
    const body = cyl(0.25, 0.18, 2.0, 0xffffff, 0, 0, 0, plane, 12); body.rotation.z = Math.PI / 2;
    cone(0.25, 0.4, C.sky, 1.2, 0, 0, plane, 12).rotation.z = -Math.PI / 2;
    box(0.6, 0.05, 2.4, C.sky, 0.1, 0, 0, plane); box(0.35, 0.5, 0.05, C.coral, -0.9, 0.3, 0, plane); box(0.3, 0.05, 0.9, C.coral, -0.9, 0.05, 0, plane);
    [-0.3, 0.1, 0.5].forEach(dx => { const w = cyl(0.06, 0.06, 0.02, C.ink, dx, 0.08, 0.24, plane, 10); w.rotation.x = Math.PI / 2; });
    const trail = particles(5, 0xffffff, 0.15);
    // globo terráqueo
    const globe = grp(4.2, 0, -3.8); cyl(0.3, 0.4, 0.2, C.ink, 0, 0.1, 0, globe); box(0.06, 0.6, 0.06, C.ink, 0, 0.45, 0, globe);
    const gtex = K.canvasTex((x, w, h) => { x.fillStyle = '#3E95D8'; x.fillRect(0, 0, w, h); x.fillStyle = '#5AB25C'; [[40, 60, 40], [120, 90, 50], [200, 70, 35], [170, 170, 30], [60, 160, 28]].forEach(([cx, cy, r]) => { x.beginPath(); x.ellipse(cx, cy, r, r * 0.7, 0.4, 0, 7); x.fill(); }); }, 256, 256);
    const gb = put(new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshStandardMaterial({ map: gtex, roughness: 0.6 })), 0, 1.25, 0, globe); gb.castShadow = true;
    // maletas y viajero
    const traveler = actor({ shirt: C.coral, style: 'long', scale: 0.95, cap: C.sun });
    const bag = grp(); box(0.45, 0.6, 0.25, 0x7E57C2, 0, 0.3, 0, bag); box(0.04, 0.4, 0.04, C.ink, 0, 0.8, 0, bag); [0.15, -0.15].forEach(dx => ball(0.05, C.ink, dx, 0.03, 0, bag));
    const sign = grp(6.2, 0, -4.2); box(0.1, 1.6, 0.1, C.ink, 0, 0.8, 0, sign);
    panel(1.6, 0.45, (x, w, h) => { x.fillStyle = '#1E2A5A'; x.fillRect(0, 0, w, h); x.fillStyle = '#FFC93C'; x.font = `800 66px ${K.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✈ GATE 3', w / 2, h / 2 + 4); }, 0, 1.7, 0.06, sign, 400);
    const pile = [[6.6, -1.2, C.sun], [6.9, -0.9, C.green], [6.6, -0.6, C.sky]].map(([x, z, c], i) => box(0.5, 0.35 + i * 0.1, 0.3, c, x, 0.2 + i * 0.05, z));
    const cam = actor({ shirt: C.green, style: 'curly', scale: 0.8 }); cam.position.set(-3.0, 0, 5.0); cam.rotation.y = 0.3;
    const camera = box(0.3, 0.22, 0.15, C.ink, 0, 0.3, 0.35, cam.userData.head);
    const flash = glyph('✦', '#FFC93C', 0.8);
    const say = bubble("I've been to Japan!", { size: 0.95 });
    return t => {
      const a = t * 0.45, R = 4.2, cx = 3.5, cz = -2.5;
      plane.position.set(cx + Math.cos(a) * R, 6.2 + Math.sin(t * 0.9) * 0.4, cz + Math.sin(a) * R * 0.7);
      plane.rotation.set(0, Math.atan2(-Math.cos(a) * 0.7, -Math.sin(a)), 0); plane.rotateX(0.3);
      trail.forEach((s, i) => { const b = a - 0.16 * (i + 1); s.position.set(cx + Math.cos(b) * R, plane.position.y, cz + Math.sin(b) * R * 0.7); s.scale.setScalar(1 - i * 0.18); });
      gb.rotation.y = t * 0.8;
      stroll(traveler, [[3.8, 2.2], [3.8, -1.6], [5.6, -2.6]], t, 5);
      pose(traveler, { ...walkPose(t), aB: 0.4 });
      const hp = traveler.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp);
      bag.position.copy(hp).add(new THREE.Vector3(0, -1.2, 0)).add(new THREE.Vector3(0, 0, -0.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), traveler.rotation.y)); bag.position.y = 0; bag.rotation.y = traveler.rotation.y;
      pose(cam, { aA: -1.6, aB: -1.6, sA: -0.3, sB: -0.3 });
      flash.visible = (t % 3) < 0.2; flash.position.set(-3.0, 2.2, 5.4);
      say.visible = (t % 7) > 3.5; say.position.set(-3.0, 2.8, 5.0);
    };
  };

  /* 6.º · Everyday communication: el cartero deja una carta, el buzón levanta su bandera y una niña platica por teléfono */
  S.mail = () => {
    house(5.6, -4.0, 2.4, 1.5, 0xE5F2FF, C.sky);
    const mb = grp(4.0, 0, -1.6); box(0.08, 0.9, 0.08, C.trunk, 0, 0.45, 0, mb); box(0.4, 0.35, 0.6, C.coral, 0, 1.0, 0, mb);
    const flag = grp(0.22, 1.0, -0.1, mb); box(0.04, 0.35, 0.04, C.sun, 0, 0.17, 0, flag); box(0.04, 0.15, 0.2, C.sun, 0, 0.3, 0.1, flag);
    const post = actor({ shirt: C.sky, pants: C.ink, cap: C.sky, scale: 1.05 });
    const sack = box(0.35, 0.4, 0.2, 0xB9773F, 0, 0.32, -0.3, post.userData.hips);
    const letter = grp(); box(0.35, 0.24, 0.03, 0xffffff, 0, 0, 0, letter); box(0.08, 0.08, 0.035, C.coral, 0.1, 0.05, 0, letter);
    const reader = actor({ shirt: C.green, style: 'pigtails', scale: 0.8 });
    // banca con teléfono
    const bench = grp(-3.0, 0, 5.1); box(1.6, 0.1, 0.5, C.trunk, 0, 0.45, 0, bench); box(1.6, 0.4, 0.08, C.trunk, 0, 0.7, -0.22, bench); [-0.7, 0.7].forEach(dx => box(0.08, 0.45, 0.4, C.ink, dx, 0.22, 0, bench));
    const talker = actor({ shirt: 0x7E57C2, style: 'long', scale: 0.85 }); talker.position.set(-3.4, 0, 5.15); sit(talker, 0.5);
    const phone = box(0.08, 0.25, 0.04, C.ink, 0, -0.45, 0.1, talker.userData.armB);
    const friend = actor({ shirt: C.sun, style: 'short', scale: 0.85 }); friend.position.set(1.4, 0, 5.0); friend.rotation.y = -0.6;
    box(0.08, 0.25, 0.04, C.ink, 0, -0.45, 0.1, friend.userData.armA);
    const lines = [['Hi! How are you?', -3.4], ["I'm fine, thanks!", 1.4], ['See you later!', -3.4], ['Bye!', 1.4]].map(([s, x]) => { const b = bubble(s, { size: 0.9 }); b.position.set(x, 2.5, 5.0); return b; });
    const wifi = glyph('))', '#3E95D8', 0.5);
    return t => {
      const P = 12, f = t % P;
      const path = [[3.4, 2.4], [3.6, -1.2]];
      if (f < 3) { goAlong(post, path, f / 3, t); flag.rotation.x = 0; }
      else if (f < 4.5) { post.position.set(3.6, 0, -1.2); post.rotation.y = 0.9; pose(post, { aB: -1.5 }); flag.rotation.x = -Math.PI / 2 * seg(f, 4, 4.5); }
      else if (f < 7.5) { goAlong(post, path, 1 - (f - 4.5) / 3, t, true); flag.rotation.x = -Math.PI / 2; }
      else { post.position.set(3.4, 0, 2.6); post.visible = false; }
      post.visible = f < 7.5;
      // la niña sale, toma la carta y la lee
      const doorP = [5.6, -3.1];
      if (f < 7) { reader.visible = false; }
      else if (f < 8.6) { reader.visible = true; goAlong(reader, [doorP, [4.3, -1.4]], seg(f, 7, 8.6), t); }
      else { reader.position.set(4.3, 0, -1.4); reader.rotation.y = f < 9.2 ? -1.2 : 0.3; pose(reader, { aA: -1.4, aB: -1.4, head: 0 }); flag.rotation.x = f > 9.2 ? 0 : flag.rotation.x; }
      letter.visible = (f > 3.6 && f < 4.5) || f > 9.0;
      if (f < 4.5) { const hp = post.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp); letter.position.set(hp.x + 0.2, hp.y - 0.45, hp.z + 0.3); letter.rotation.set(0, 0, 0); }
      else { letter.position.set(4.3 + 0.15, 1.0, -1.0); letter.rotation.set(-0.5, 0.3, 0); }
      pose(talker, { lA: -Math.PI / 2, lB: -Math.PI / 2, aB: -2.9, sB: -0.4, aA: -0.4 });
      pose(friend, { aA: -2.9, sA: -0.4 });
      const li = Math.floor((t % 8) / 2); lines.forEach((b, i) => { b.visible = i === li; });
      wifi.position.set(-1.0, 1.8 + Math.sin(t * 3) * 0.1, 5.0); wifi.material.opacity = Math.abs(Math.sin(t * 3));
    };
  };

  /* 6.º · Stories and opinions: castillo, un dragoncito amigable que vuela y un niño que lee un cuento */
  S.stories = () => {
    const castle = grp(5.3, 0, -4.0);
    box(2.2, 1.4, 1.0, 0xD9DEE8, 0, 0.7, 0, castle);
    for (let i = 0; i < 5; i++) box(0.3, 0.3, 1.0, 0xD9DEE8, -0.9 + i * 0.45, 1.55, 0, castle);
    [-1.25, 1.25].forEach(dx => { cyl(0.42, 0.45, 2.2, 0xC9CFDC, dx, 1.1, 0, castle, 12); cone(0.55, 0.9, 0x7E57C2, dx, 2.65, 0, castle, 12); });
    const gate = box(0.6, 0.85, 0.05, C.trunk, 0, 0.42, 0.51, castle);
    const pennant = box(0.4, 0.25, 0.02, C.sun, 1.45, 3.15, 0, castle); box(0.03, 0.6, 0.03, C.ink, 1.25, 3.0, 0, castle);
    // dragoncito (diseño propio, de bloques)
    const dr = grp(), dc = 0x3FBFA0;
    box(1.0, 0.5, 0.5, dc, 0, 0, 0, dr); box(0.5, 0.45, 0.45, dc, 0.65, 0.25, 0, dr); box(0.3, 0.2, 0.38, 0xA8E6CF, 0.95, 0.18, 0, dr);
    [-0.12, 0.12].forEach(z => { ball(0.05, C.ink, 0.88, 0.36, z * 1.6, dr); cone(0.07, 0.2, C.sun, 0.6, 0.55, z * 1.4, dr, 6); });
    const wingA = grp(0, 0.2, 0.25, dr), wingB = grp(0, 0.2, -0.25, dr);
    box(0.6, 0.04, 0.8, C.coral, 0, 0, 0.4, wingA); box(0.6, 0.04, 0.8, C.coral, 0, 0, -0.4, wingB);
    const dtail = grp(-0.5, 0, 0, dr); box(0.6, 0.2, 0.2, dc, -0.3, 0, 0, dtail); cone(0.14, 0.25, C.coral, -0.65, 0, 0, dtail, 4).rotation.z = Math.PI / 2;
    // lector en su banca
    const bench = grp(4.6, 0, -0.6); box(1.4, 0.1, 0.5, C.trunk, 0, 0.45, 0, bench); [-0.6, 0.6].forEach(dx => box(0.08, 0.45, 0.4, C.ink, dx, 0.22, 0, bench));
    const reader = actor({ shirt: C.sun, style: 'curly', scale: 0.85 }); reader.position.set(4.6, 0, -0.55); sit(reader, 0.5);
    const book = grp(4.6, 1.05, -0.1); box(0.5, 0.04, 0.36, C.coral, 0, 0, 0, book); const pageG = grp(0, 0.03, 0, book); box(0.25, 0.01, 0.34, 0xffffff, 0.125, 0, 0, pageG);
    book.rotation.x = -0.6;
    const say = bubble('Once upon a time…', { size: 0.95 });
    const opinion = bubble('I think it\'s great!', { size: 0.9, bg: '#FFC93C' });
    const sparkles = [0, 1, 2, 3].map(() => glyph('✦', '#FFC93C', 0.4));
    const knight = actor({ shirt: 0xB7C3D6, pants: 0x9AA3B8, style: 'short', scale: 0.85, cap: 0x9AA3B8 });
    const sword = grp(0, -0.5, 0.1, knight.userData.armB); box(0.05, 0.6, 0.05, 0xD9DEE8, 0, -0.1, 0.25, sword).rotation.x = Math.PI / 2;
    return t => {
      const a = t * 0.6;
      dr.position.set(5.0 + Math.cos(a) * 2.0, 4.2 + Math.sin(t * 1.3) * 0.4, -2.4 + Math.sin(a) * 1.6);
      dr.rotation.y = -a - Math.PI / 2 + Math.PI; dr.rotation.z = Math.sin(t * 1.3) * 0.1;
      const w = Math.sin(t * 8) * 0.6; wingA.rotation.x = -w; wingB.rotation.x = w; dtail.rotation.y = Math.sin(t * 3) * 0.4;
      pennant.rotation.y = Math.sin(t * 3) * 0.3;
      pose(reader, { lA: -Math.PI / 2, lB: -Math.PI / 2, aA: -1.1, aB: -1.1, head: Math.sin(t * 0.8) * 0.15 });
      pageG.rotation.z = ((t * 0.6) % 1) * Math.PI;
      say.visible = (t % 8) < 3.5; say.position.set(4.6, 2.4, -0.4);
      opinion.visible = (t % 8) > 4.5; opinion.position.set(4.6, 2.4, -0.4);
      sparkles.forEach((s, i) => { const k = ((t * 0.5 + i / 4) % 1); s.position.set(4.6 + Math.cos(i * 1.7) * 0.5, 1.3 + k * 0.9, -0.1); s.material.opacity = 1 - k; });
      stroll(knight, [[-5.6, 5.0], [2.6, 5.0]], t, 7);
      pose(knight, { ...walkPose(t), aB: -1.2 + Math.sin(t * 3) * 0.3 });
    };
  };

  /* 6.º · A2 Key preparation: podio con trofeo, confeti y birretes que vuelan */
  S.goal = () => {
    const pod = [[5.3, 1.0, '1', C.sun], [4.2, 0.65, '2', 0xD9DEE8], [6.4, 0.45, '3', 0xF5A048]].map(([x, h, n, c]) => {
      const b = box(1.05, h, 0.9, c, x, h / 2, -2.8);
      panel(0.5, 0.4, (xx, w, hh) => { xx.fillStyle = '#1E2A5A'; xx.font = `800 120px ${K.FONT}`; xx.textAlign = 'center'; xx.textBaseline = 'middle'; xx.fillText(n, w / 2, hh / 2 + 8); }, 0, 0, 0.456, b, 128).material.transparent = true;
      return { x, h };
    });
    const winners = pod.map(({ x, h }, i) => { const a = actor({ shirt: [C.coral, C.sky, C.green][i], style: ['pigtails', 'short', 'curly'][i], scale: 0.85 }); a.position.set(x, h, -2.8); return a; });
    const trophy = grp(); cyl(0.2, 0.1, 0.3, C.sun, 0, 0.15, 0, trophy); cyl(0.06, 0.06, 0.15, C.sun, 0, -0.05, 0, trophy); box(0.25, 0.06, 0.2, C.sun, 0, -0.12, 0, trophy);
    trophy.traverse(o => { if (o.material) o.material = M(C.sun, { metalness: 0.5, roughness: 0.3, emissive: 0x806000, emissiveIntensity: 0.3 }); });
    const caps = [0, 1, 2].map(() => { const c = grp(); box(0.5, 0.05, 0.5, C.ink, 0, 0, 0, c); box(0.3, 0.15, 0.3, C.ink, 0, -0.08, 0, c); box(0.03, 0.25, 0.03, C.sun, 0.22, -0.1, 0.22, c); return c; });
    const confetti = Array.from({ length: 20 }, (_, i) => box(0.12, 0.02, 0.08, [C.coral, C.sun, C.sky, C.green, 0x7E57C2][i % 5]));
    const banner = panel(3.0, 0.55, (x, w, h) => { x.fillStyle = '#1E2A5A'; x.fillRect(0, 0, w, h); x.fillStyle = '#FFC93C'; x.font = `800 80px ${K.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WELL DONE!', w / 2, h / 2 + 6); }, 5.3, 2.9, -4.4, null, 512);
    [3.8, 6.8].forEach(x => box(0.08, 3.2, 0.08, C.ink, x, 1.6, -4.45));
    const stars = [glyph('★', '#FFC93C', 0.6), glyph('★', '#FFC93C', 0.5)];
    const grads = [actor({ shirt: C.ink, style: 'long', scale: 0.85 }), actor({ shirt: C.ink, style: 'short', scale: 0.85 })];
    const diplomas = grads.map(() => { const d = cyl(0.05, 0.05, 0.4, 0xffffff, 0, 0, 0, null, 8); d.rotation.z = Math.PI / 2; return d; });
    return t => {
      const j = Math.abs(Math.sin(t * 3));
      winners.forEach((w, i) => {
        w.position.y = pod[i].h + (i === 0 ? j * 0.3 : 0);
        if (i === 0) pose(w, { sB: 2.9, sA: 0.3 + j * 0.3 });
        else pose(w, { aA: -1.2 + Math.sin(t * 14 + i) * 0.3, aB: -1.2 - Math.sin(t * 14 + i) * 0.3, sA: -0.3, sB: -0.3 });
      });
      const hp = winners[0].userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(hp); trophy.position.set(hp.x + 0.1, hp.y + 0.55, hp.z); trophy.rotation.y = t;
      caps.forEach((c, i) => { const k = ((t * 0.45 + i / 3) % 1); c.position.set(4.0 + i * 1.3, 1.5 + Math.sin(k * Math.PI) * 2.8, -1.0); c.rotation.set(t * 3 + i, t * 2, 0); });
      confetti.forEach((c, i) => { const k = ((t * 0.35 + i / 20) % 1); c.position.set(3.7 + (i * 0.61) % 3.3, 4.2 - k * 4.2, -4 + (i * 0.37) % 3.6); c.rotation.set(t * 3 + i, t * 2 + i, 0); });
      banner.position.y = 2.9 + Math.sin(t * 2) * 0.03;
      stars.forEach((s, i) => { s.position.set(3.8 + i * 3, 3.4, -4.4); s.scale.setScalar(0.4 + Math.abs(Math.sin(t * 2 + i)) * 0.3); });
      grads.forEach((g, i) => {
        stroll(g, [[-5.8, 4.7 + i * 0.6], [2.5, 4.7 + i * 0.6]], t, 7, i * 2);
        pose(g, { ...walkPose(t + i), aB: -2.6 });
        const p = g.userData.armB.getWorldPosition(new THREE.Vector3()); root.worldToLocal(p); diplomas[i].position.set(p.x, p.y + 0.45, p.z);
      });
    };
  };

  const build = S[kind] || S.hello;
  const update = build();
  return { group: root, update, kind };
}
