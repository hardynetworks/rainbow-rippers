// The 3D table: room, unicorn, pond, cards, seat cameras and every animation. Knows nothing about the rules.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
const RB = [0xff4f6d, 0xff9f1c, 0xffe14d, 0x5be37d, 0x3ec5ff, 0x9b6bff],
  LIME = 0xc6ff3d,
  PINK = 0xff3d8b;
const W = 0.92,
  H = 1.288,
  TH = 0.022,
  UP = new THREE.Vector3(0, 1, 0);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z),
  Q = (x, y, z, o = 'YXZ') => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, o));
const smooth = t => t * t * (3 - 2 * t),
  back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

export function createScene(stage, art, hooks) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.NeutralToneMapping;
  R.toneMappingExposure = 1.12;
  stage.prepend(R.domElement);
  const S = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(36, 1, 0.1, 160);
  S.add(cam);
  S.background = new THREE.Color(0x0e0a1c);
  const pm = new THREE.PMREMGenerator(R);
  S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  S.environmentIntensity = 0.42;
  const ctl = new OrbitControls(cam, R.domElement);
  Object.assign(ctl, { enableDamping: true, maxPolarAngle: 1.36, minDistance: 8, maxDistance: 34, enablePan: false, rotateSpeed: 0.6 });
  S.add(new THREE.HemisphereLight(0xe8dcff, 0x2a1840, 0.9));
  const key = new THREE.DirectionalLight(0xfff0dd, 2.3);
  key.position.set(-5, 16, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 40 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  S.add(key);
  const pl = (c, x, y, z, i) => {
    const l = new THREE.PointLight(c, i, 30, 1.6);
    l.position.set(x, y, z);
    S.add(l);
    return l;
  };
  pl(PINK, -11, 4, -7, 90);
  pl(0x3ec5ff, 11, 4, -7, 90);
  const M = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25, ...o });
  const glow = (color, i = 1.6) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: i });
  const mesh = (geo, mat, x = 0, y = 0, z = 0, parent = S) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const tex = (w, h, fn) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    fn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  /* ---------- room: a glass-walled loft above the city at dusk */
  const sky = tex(4096, 1024, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#120a2e');
    g.addColorStop(0.42, '#3a1a63');
    g.addColorStop(0.62, '#b03a7e');
    g.addColorStop(0.72, '#ff8a5c');
    g.addColorStop(0.78, '#2a1540');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    let q = 7;
    const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 160; i++) {
      x.fillStyle = `rgba(255,255,255,${r() * 0.8})`;
      x.fillRect(r() * w, r() * h * 0.4, 2, 2);
    }
    for (const [col, base, n] of [
      ['#5a2a6e', 0.56, 60],
      ['#2c1547', 0.62, 70],
      ['#170c2b', 0.7, 60],
    ])
      for (let i = 0; i < n; i++) {
        const bw = 40 + r() * 80,
          bx = r() * w,
          by = h * (base - r() * 0.16);
        x.fillStyle = col;
        x.fillRect(bx, by, bw, h - by);
        const far = col === '#5a2a6e';
          for (let a = bx + 8; a < bx + bw - 8; a += 12)
            for (let b = by + 10; b < h; b += 16)
              if (r() < (far ? 0.16 : 0.3)) {
                x.fillStyle = ['#ffd98a', '#ffe9c0', '#8fdcff', '#ff9ac6'][(r() * 4) | 0];
                x.globalAlpha = far ? 0.3 : 0.35 + r() * 0.5;
                x.fillRect(a, b, 5, 7);
                x.globalAlpha = 1;
              }
      }
    x.fillStyle = '#0b0716';
    for (let i = 0; i < 32; i++) x.fillRect(i * 128, 0, 9, h);
    x.fillRect(0, h * 0.34, w, 7);
  });
  const wall = mesh(new THREE.CylinderGeometry(34, 34, 26, 64, 1, true), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide }), 0, 6);
  wall.rotation.y = 0.4;
  const floorT = tex(1024, 1024, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 20, w / 2, w / 2, w / 2);
    g.addColorStop(0, '#5a2f78');
    g.addColorStop(0.35, '#33204f');
    g.addColorStop(1, '#150e26');
    x.fillStyle = g;
    x.fillRect(0, 0, w, w);
    x.strokeStyle = 'rgba(255,255,255,.035)';
    x.lineWidth = 2;
    for (let i = 0; i < w; i += 64) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, w);
      x.moveTo(0, i);
      x.lineTo(w, i);
      x.stroke();
    }
  });
  const floor = mesh(new THREE.CircleGeometry(34, 64), new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.35, metalness: 0.3 }), 0, -5.2);
  floor.rotation.x = -Math.PI / 2;
  const arch = new THREE.Group();
  S.add(arch);
  arch.position.set(0, -5.2, -13);
  RB.forEach((c, i) => mesh(new THREE.TorusGeometry(9.6 - i * 0.62, 0.2, 10, 90, Math.PI), glow(c, 1.25), 0, 0, 0, arch));

  /* ---------- table */
  const table = new THREE.Group();
  S.add(table);
  let RX = 8.4,
    RZ = 5.6;
  const topT = tex(1024, 1024, (x, w) => {
    const g = x.createRadialGradient(w / 2, w / 2, 40, w / 2, w / 2, w / 2);
    g.addColorStop(0, '#3b2a63');
    g.addColorStop(0.6, '#241a3f');
    g.addColorStop(1, '#191230');
    x.fillStyle = g;
    x.fillRect(0, 0, w, w);
    x.lineWidth = 3;
    [
      ['#c6ff3d', 0.455, 0.55],
      ['#ff3d8b', 0.445, 0.5],
    ].forEach(([c, r, a]) => {
      x.globalAlpha = a;
      x.strokeStyle = c;
      x.beginPath();
      x.arc(w / 2, w / 2, w * r, 0, 7);
      x.stroke();
    });
    x.globalAlpha = 1;
  });
  const top = mesh(
    new THREE.CylinderGeometry(1, 1, 0.34, 96),
    [M(0x2b2047, { roughness: 0.3 }), M(0xffffff, { map: topT, roughness: 0.5, clearcoat: 0.35 }), M(0x120c22)],
    0,
    -0.67,
    0,
    table,
  );
  top.receiveShadow = true;
  const rim = mesh(new THREE.TorusGeometry(1, 0.014, 12, 140), glow(LIME, 1.5), 0, -0.6, 0, table);
  rim.rotation.x = Math.PI / 2;
  const under = mesh(new THREE.CylinderGeometry(0.34, 0.5, 4.4, 40), M(0x1a1230), 0, -3, 0, table);
  const pool = mesh(
    new THREE.CircleGeometry(1.25, 48),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      map: tex(256, 256, (x, w) => {
        const g = x.createRadialGradient(128, 128, 10, 128, 128, 128);
        g.addColorStop(0, '#c6ff3d');
        g.addColorStop(1, '#000');
        x.fillStyle = g;
        x.fillRect(0, 0, w, w);
      }),
    }),
    0,
    -5.1,
    0,
    table,
  );
  pool.rotation.x = -Math.PI / 2;

  /* ---------- the pond with the draw pile */
  const POND = V3(2.15, -0.5, 0.1),
    pond = new THREE.Group();
  pond.position.copy(POND);
  S.add(pond);
  const water = mesh(
    new THREE.CylinderGeometry(1.32, 1.32, 0.05, 64),
    M(0x16b4e8, { roughness: 0.08, clearcoat: 1, emissive: 0x0a6fa8, emissiveIntensity: 0.55 }),
    0,
    0.03,
    0,
    pond,
  );
  water.receiveShadow = true;
  const pr = mesh(new THREE.TorusGeometry(1.36, 0.07, 14, 80), M(0xf6f2ff), 0, 0.05, 0, pond);
  pr.rotation.x = Math.PI / 2;
  pr.castShadow = true;
  const rings = [0, 1, 2].map(i => {
    const m = mesh(
      new THREE.TorusGeometry(0.8, 0.012, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xd8f7ff, transparent: true }),
      0,
      0.062,
      0,
      pond,
    );
    m.rotation.x = Math.PI / 2;
    m.userData.o = i / 3;
    return m;
  });

  /* ---------- cards */
  const shape = (() => {
    const s = new THREE.Shape(),
      a = W / 2,
      b = H / 2,
      r = 0.08;
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.quadraticCurveTo(a, -b, a, -b + r);
    s.lineTo(a, b - r);
    s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b);
    s.quadraticCurveTo(-a, b, -a, b - r);
    s.lineTo(-a, -b + r);
    s.quadraticCurveTo(-a, -b, -a + r, -b);
    return s;
  })();
  const faceG = new THREE.ShapeGeometry(shape, 6);
  {
    const p = faceG.attributes.position,
      u = faceG.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
  }
  const bodyG = new THREE.ExtrudeGeometry(shape, { depth: TH, bevelEnabled: false, curveSegments: 6 });
  bodyG.translate(0, 0, -TH / 2);
  const cardM = c => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = R.capabilities.getMaxAnisotropy();
    return new THREE.MeshStandardMaterial({
      map: t,
      roughness: 0.8,
      envMapIntensity: 0.35,
      emissive: 0xffffff,
      emissiveMap: t,
      emissiveIntensity: 0.16,
    });
  };
  // cards in my hand use an unlit copy, so they look exactly as printed
  const flat = new Map(),
    flatOf = m => {
      if (!flat.has(m)) flat.set(m, new THREE.MeshBasicMaterial({ map: m.map, toneMapped: false }));
      return flat.get(m);
    };
  const lit = (g, on) => {
    const t = g.userData.c.t;
    g.children[1].material = t < 0 ? backMat : on ? faceMs[t] : flatOf(faceMs[t]);
    g.userData.body.castShadow = on;
  };
  const faceMs = art.faces.map(cardM),
    backMat = cardM(art.back),
    edgeM = new THREE.MeshStandardMaterial({ color: 0xf3eefc, roughness: 0.6 });
  const cards = new Map();
  // Nobody but its holder knows a card in another player's hand, this screen included: it is a blank with a back on both sides.
  let blanks = 0;
  const blank = () => ({ id: `blank${blanks++}`, t: -1 });
  const know = (g, c) => {
    cards.delete(g.userData.c.id);
    g.userData.c = c;
    cards.set(c.id, g);
  };
  const hide = g => {
    if (g.userData.c.t >= 0) know(g, blank());
    g.children[1].material = backMat;
  };
  /** Take these cards out of a hand. Blanks turn into the cards the server just made public. */
  function take(s, list) {
    const ms = list.map(c => {
      const own = cards.get(c.id),
        m = own && s.hand.includes(own) ? own : s.hand.find(x => x.userData.c.t < 0) || fromPile(c);
      s.hand = s.hand.filter(x => x !== m);
      if (m !== own) know(m, c);
      return m;
    });
    return ms;
  }
  function makeCard(known) {
    const c = known || blank();
    const g = new THREE.Group(),
      b = mesh(bodyG, edgeM, 0, 0, 0, g);
    b.castShadow = true;
    b.receiveShadow = true;
    mesh(faceG, backMat, 0, 0, TH / 2 + 0.002, g);
    const k = mesh(faceG, backMat, 0, 0, -TH / 2 - 0.002, g);
    k.rotation.y = Math.PI;
    g.userData = { c, body: b };
    S.add(g);
    cards.set(c.id, g);
    return g;
  }
  const pileB = new THREE.Group();
  pond.add(pileB);
  const pileM = mesh(bodyG, edgeM, 0, 0, 0, pileB);
  pileM.rotation.x = Math.PI / 2;
  pileM.castShadow = true;
  const pileT = mesh(faceG, backMat, 0, 0, 0, pileB);
  pileT.rotation.x = -Math.PI / 2;
  let pileN = 52;
  function setPile(n) {
    pileN = n;
    const h = Math.max(0.001, n * 0.015);
    pileM.scale.z = h / TH;
    pileM.position.y = 0.07 + h / 2;
    pileT.position.y = 0.075 + h;
    pileB.visible = n > 0;
  }
  const pileTop = () => V3(POND.x, POND.y + 0.1 + pileN * 0.015, POND.z);

  /* ---------- the unicorn: a glossy vinyl toy on a turntable. Head is +x, business end is -x. */
  const uni = new THREE.Group(),
    UNI = V3(-1.35, -0.5, 0.1);
  uni.position.copy(UNI);
  S.add(uni);
  const base = mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.14, 64), M(0xf6f2ff), 0, 0.07, 0, uni);
  base.receiveShadow = base.castShadow = true;
  const baseR = mesh(new THREE.TorusGeometry(1.13, 0.03, 10, 80), glow(PINK, 1.8), 0, 0.13, 0, uni);
  baseR.rotation.x = Math.PI / 2;
  const spin = new THREE.Group();
  spin.position.y = 0.14;
  uni.add(spin);
  const bod = new THREE.Group();
  spin.add(bod);
  const white = M(0xffffff, { clearcoat: 1, roughness: 0.28 }),
    dark = M(0x120c22, { clearcoat: 1, roughness: 0.12 }),
    gold = M(0xffc52e, { metalness: 0.55, roughness: 0.22 });
  const sph = new THREE.SphereGeometry(1, 36, 28),
    cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);
  const put = (geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, par = bod) => {
    const m = mesh(geo, mat, x, y, z, par);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    return m;
  };
  put(sph, white, 0, 0.98, 0, 0.72, 0.47, 0.46);
  put(sph, white, -0.42, 1.02, 0, 0.42, 0.46, 0.47);
  put(sph, white, 0.42, 1.0, 0, 0.38, 0.43, 0.4);
  for (const [x, z] of [
    [0.42, 0.22],
    [0.42, -0.22],
    [-0.45, 0.24],
    [-0.45, -0.24],
  ]) {
    put(cap(0.13, 0.42), white, x, 0.42, z);
    put(new THREE.CylinderGeometry(0.145, 0.17, 0.16, 24), gold, x, 0.1, z);
  }
  const neck = put(cap(0.24, 0.55), white, 0.66, 1.42, 0);
  neck.rotation.z = -0.42;
  const head = new THREE.Group();
  head.position.set(0.88, 1.86, 0);
  bod.add(head);
  put(sph, white, 0, 0, 0, 0.36, 0.33, 0.3, head);
  const sn = put(cap(0.2, 0.26), white, 0.33, -0.12, 0, 1, 1, 1.05, head);
  sn.rotation.z = 1.25;
  put(sph, M(0xffc2dc), 0.52, -0.17, 0, 0.16, 0.17, 0.19, head);
  for (const z of [0.07, -0.07]) put(sph, dark, 0.665, -0.13, z, 0.025, 0.032, 0.022, head);
  const horn = new THREE.Group();
  horn.position.set(0.1, 0.28, 0);
  horn.rotation.z = -0.45;
  head.add(horn);
  put(new THREE.ConeGeometry(0.095, 0.72, 24), gold, 0, 0.34, 0, 1, 1, 1, horn);
  {
    const pts = [];
    for (let i = 0; i <= 70; i++) {
      const t = i / 70,
        r = 0.1 * (1 - t) + 0.004;
      pts.push(V3(Math.cos(t * 26) * r, t * 0.69, Math.sin(t * 26) * r));
    }
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.014, 6), M(0xfff1b8), 0, 0, 0, 1, 1, 1, horn);
  }
  for (const z of [0.17, -0.17]) {
    const e = put(new THREE.ConeGeometry(0.085, 0.26, 16), white, -0.08, 0.34, z, 1, 1, 1, head);
    e.rotation.x = z * 1.6;
  }
  for (const z of [1, -1]) {
    const l = put(new THREE.BoxGeometry(0.05, 0.17, 0.24), dark, 0.315, 0.06, z * 0.15, 1, 1, 1, head);
    l.rotation.y = -z * 0.45;
    const s = put(new THREE.BoxGeometry(0.012, 0.035, 0.12), glow(LIME, 1.4), 0.345, 0.1, z * 0.16, 1, 1, 1, head);
    s.rotation.set(z * 0.5, -z * 0.45, 0);
    put(new THREE.BoxGeometry(0.36, 0.045, 0.03), dark, 0.13, 0.09, z * 0.3, 1, 1, 1, head);
  }
  put(new THREE.BoxGeometry(0.05, 0.05, 0.12), dark, 0.335, 0.09, 0, 1, 1, 1, head);
  const maneP = [
    [0.02, 0.33],
    [-0.14, 0.3],
    [-0.27, 0.18],
    [-0.33, 0.02],
    [-0.4, -0.16],
    [-0.48, -0.34],
    [-0.56, -0.52],
  ];
  maneP.forEach(([x, y], i) => {
    for (const z of [-0.1, 0.1]) {
      const m = put(cap(0.1, 0.16), M(RB[(i + (z > 0 ? 0 : 1)) % 6]), x, y, z, 1, 1, 1, head);
      m.rotation.set(z * 2, 0, 0.7 + i * 0.12);
    }
  });
  const tail = new THREE.Group();
  tail.position.set(-0.8, 1.16, 0);
  bod.add(tail);
  RB.forEach((c, i) => {
    const z = (i - 2.5) * 0.055,
      k = Math.abs(i - 2.5) * 0.04;
    const t = put(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          V3(0, 0, z * 0.3),
          V3(-0.2, 0.2 - k, z),
          V3(-0.42, 0.1, z * 1.6),
          V3(-0.5, -0.25 - k, z * 2),
          V3(-0.66, -0.48, z * 2.6),
        ]),
        28,
        0.062,
        10,
      ),
      M(c),
      0,
      0,
      0,
      1,
      1,
      1,
      tail,
    );
    t.castShadow = true;
  });
  let aim = -0.6,
    aimNow = -0.6,
    puff = 0,
    tailUp = 0;
  const buttPos = () => {
    const v = V3(-1.0, 1.1, 0);
    return spin.localToWorld(v);
  };

  /* ---------- fish */
  const fish = new THREE.Group();
  S.add(fish);
  fish.visible = false;
  {
    const o = M(0xff8a1e, { clearcoat: 1 });
    put(sph, o, 0, 0, 0, 0.36, 0.23, 0.14, fish);
    for (const y of [0.1, -0.1]) {
      const f = put(new THREE.ConeGeometry(0.12, 0.32, 3), M(0xff4f6d), -0.42, y, 0, 1, 1, 0.35, fish);
      f.rotation.z = y > 0 ? 2.2 - Math.PI : 0.95;
      f.rotation.z = y > 0 ? -2.2 : -0.95;
    }
    const d = put(new THREE.ConeGeometry(0.12, 0.26, 3), M(0xff4f6d), 0, 0.25, 0, 1, 1, 0.3, fish);
    d.rotation.z = 0.5;
    for (const z of [0.12, -0.12]) {
      put(sph, white, 0.2, 0.06, z * 0.8, 0.07, 0.07, 0.05, fish);
      put(sph, dark, 0.23, 0.06, z * 1.12, 0.035, 0.035, 0.03, fish);
    }
    fish.scale.setScalar(1.5);
  }

  /* ---------- particles: gas puffs, drops, confetti */
  const parts = [];
  const puffG = new THREE.SphereGeometry(1, 14, 10),
    confG = new THREE.PlaneGeometry(0.13, 0.08);
  const puffMs = [LIME, 0xe2ff8f, 0x9be82a].map(
    c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: c, emissiveIntensity: 0.25, transparent: true, opacity: 0.85 }),
  );
  const dropM = M(0x9be8ff, { transparent: true, opacity: 0.9 }),
    confMs = [...RB, LIME, PINK].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  function part(geo, mat, pos, vel, life, s0, s1, grav, spinV = 0) {
    if (parts.length > 260) return;
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(pos);
    m.scale.setScalar(s0);
    S.add(m);
    parts.push({ m, v: vel, life, t: 0, s0, s1, grav, spinV });
  }
  const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
  function gas(pos, dir, n, pow) {
    for (let i = 0; i < n; i++)
      part(
        puffG,
        puffMs[i % 3],
        pos,
        dir
          .clone()
          .multiplyScalar(pow * (0.4 + Math.random()))
          .add(V3(rnd(0.7), Math.random() * 0.9, rnd(0.7))),
        0.8 + Math.random() * 0.7,
        0.08,
        0.2 + Math.random() * 0.26,
        0.5,
      );
  }
  const splash = (n = 22) => {
    for (let i = 0; i < n; i++) part(puffG, dropM, pileTop(), V3(rnd(2), 3 + Math.random() * 2.6, rnd(2)), 1, 0.05 + Math.random() * 0.05, 0.02, -9);
  };
  const confetti = (pos, n = 60) => {
    for (let i = 0; i < n; i++) part(confG, confMs[i % 8], pos, V3(rnd(3), 2 + Math.random() * 4, rnd(3)), 1.8 + Math.random(), 1, 0.8, -5, 8);
  };

  /* ---------- tweens */
  const tw = [];
  let speed = 1;
  const wait = ms => new Promise(ok => tw.push({ t0: clock, ms: ms * speed, fn() {}, ok }));
  const anim = (ms, fn, delay = 0) =>
    new Promise(ok => tw.push({ t0: clock + delay * speed, ms: (reduce ? Math.min(ms, 120) : ms) * speed, fn, ok }));
  /** Move a card inside its current parent. mid: a quaternion passed on the way, so faces show while flying. */
  function move(o, to, q, { sc = 1, ms = 520, lift = 0.8, delay = 0, mid = null, ease = smooth } = {}) {
    const f = o.position.clone(),
      fq = o.quaternion.clone(),
      fs = o.scale.x,
      id = (o.userData.mv = (o.userData.mv || 0) + 1);
    let started = false;
    return anim(
      ms,
      t => {
        if (o.userData.mv !== id) return;
        const e = ease(t);
        if (!started) started = true;
        o.position.lerpVectors(f, to, e);
        o.position.y += Math.sin(Math.PI * t) * lift;
        if (mid) t < 0.5 ? o.quaternion.slerpQuaternions(fq, mid, smooth(t * 2)) : o.quaternion.slerpQuaternions(mid, q, smooth(t * 2 - 1));
        else o.quaternion.slerpQuaternions(fq, q, e);
        o.scale.setScalar(fs + (sc - fs) * e);
      },
      delay,
    );
  }

  /* ---------- seats */
  let seats = [],
    me = 0,
    N = 0,
    portrait = false,
    picking = false,
    sel = -1,
    hover = -1,
    videoK = 1;
  const handG = new THREE.Group();
  cam.add(handG);
  function places(n) {
    RX = portrait ? 5.0 : n > 4 ? 9 : 8.2;
    RZ = portrait ? 7.4 : 5.7;
    table.scale.set(1, 1, 1);
    top.scale.set(RX, 1, RZ);
    rim.scale.set(RX, RZ, 4);
    pool.scale.set(RX, RZ, 1);
    under.scale.set(2.6, 1, 2.2);
    return Array.from({ length: n }, (_, i) => {
      const rel = (i - Math.max(0, me) + n) % n;
      let a;
      if (n === 2) a = [0, Math.PI][rel];
      else if (n === 3) a = [0, portrait ? 2.2 : 2.0, portrait ? -2.2 : -2.0][rel];
      else if (n === 4) a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][rel];
      else if (n === 5) a = [0, 1.25, 2.5, -2.5, -1.25][rel];
      else a = [0, 1.2, 2.2, Math.PI, -2.2, -1.2][rel];
      const x = -(RX - 1.1) * Math.sin(a),
        z = (RZ - 1.0) * Math.cos(a);
      return { pos: V3(x, -0.5, z), ry: Math.atan2(x / RX, z / RZ) };
    });
  }
  const sprite = (w, h, cw, ch) => {
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false }));
    s.renderOrder = 6;
    s.scale.set(w, h, 1);
    s.userData = { c, t, w, h };
    S.add(s);
    return s;
  };
  function build(n, meSeat) {
    cards.forEach(c => c.removeFromParent());
    cards.clear();
    seats.forEach(s => {
      s.vid.removeFromParent();
      s.plate.removeFromParent();
    });
    parts.splice(0).forEach(p => p.m.removeFromParent());
    tw.splice(0);
    setBridge();
    me = meSeat;
    N = n;
    sel = hover = -1;
    picking = false;
    portrait = stage.clientWidth < stage.clientHeight * 0.9;
    seats = places(n).map((p, i) => ({
      ...p,
      i,
      mine: i === me,
      hand: [],
      sets: [],
      vid: sprite(2.9, 2.27, 512, 400),
      plate: sprite(2.7, 0.5, 512, 95),
      txt: '',
    }));
    arrange();
    setPile(52);
    camTo = null;
    lastCard = -1e9; // draw the cameras on the very next frame
    view('seat', true);
  }
  function arrange() {
    const P = places(N),
      vk = videoK * (portrait ? 1.02 : 1) * (N > 4 && !portrait ? 0.95 : 1);
    seats.forEach((s, i) => {
      Object.assign(s, P[i]);
      const o = V3(Math.sin(s.ry), 0, Math.cos(s.ry));
      s.out = o;
      s.vid.scale.set(2.9 * vk, 2.27 * vk, 1);
      s.plate.scale.set(2.6, 0.482, 1).multiplyScalar(portrait ? 1.2 : 1);
      if (s.mine) {
        if (portrait) s.vid.position.set(-RX + 1.0, 0.6, RZ - 2.4);
        else s.vid.position.set(-RX + 1.5, 0.75, RZ - 0.6);
        s.plate.visible = false;
      } else {
        // A watcher has nobody's hand in front, so the nearest player's card drops down to where a hand would be.
        const near = me < 0 && o.z > 0.8;
        s.vid.position.copy(s.pos).addScaledVector(o, near ? 1.2 : 0.75).setY(near ? -1 : 1.75);
        s.plate.position
          .copy(s.pos)
          .addScaledVector(o, portrait && Math.abs(o.x) > 0.6 ? -1.9 : -0.75)
          .setY(near ? 1.1 : -0.2);
        s.plate.visible = true;
      }
    });
  }
  const fanSlot = (s, i, n) => {
    const k = i - (n - 1) / 2,
      st = Math.min(0.3, 2.1 / Math.max(n, 1)),
      d = Math.atan2(Math.sin(s.ry - Math.PI), Math.cos(s.ry - Math.PI)),
      yw = Math.abs(d) > 2.6 ? 0 : Math.PI + d * 0.42, // someone sitting right in front of a watcher holds their cards square to the camera
      sx = Math.cos(yw),
      sz = -Math.sin(yw);
    return {
      p: V3(s.pos.x + sx * k * st, 0.28 - Math.abs(k) * Math.abs(k) * 0.008, s.pos.z + sz * k * st).addScaledVector(s.out, i * -0.012),
      q: Q(-0.22, yw, -k * 0.055),
      sc: 0.86,
    };
  };
  function setSlot(s, i) {
    const per = s.mine ? 7 : portrait ? 3 : 4,
      col = i % per,
      row = Math.floor(i / per),
      sp = s.mine ? (portrait ? 0.92 : 1.0) : 0.78,
      inn = s.mine ? (portrait ? 2.6 : 1.7) : 1.7;
    const rowN = Math.min(per, 13 - row * per),
      kx = col - (per - 1) / 2;
    let b = s.pos.clone().addScaledVector(s.out, -inn);
    const side = Math.abs(s.out.x) > 0.8 && !portrait;
    if (s.mine && portrait) return V3(-1.5 + (i % 5) * 0.95, -0.46, b.z - Math.floor(i / 5) * 1.15);
    if (side) return V3(b.x - Math.sign(s.out.x) * row * 0.8, -0.46, b.z + kx * 1.06 + 0.1);
    return V3(b.x + kx * sp, -0.46, b.z + (s.mine ? 1 : 1) * row * 1.15 * (s.mine ? -1 : 1));
  }
  const setK = s => (s.mine ? (portrait ? 0.82 : 0.92) : 0.74);
  function layHand(s, o = {}) {
    if (s.mine) return layMine(o);
    const n = s.hand.length;
    return Promise.all(
      s.hand.map((c, i) => {
        const f = fanSlot(s, i, n);
        return move(c, f.p, f.q, { sc: f.sc, ms: 380, lift: 0, ...o }).then(() => {
          if (s.hand.includes(c)) hide(c);
        });
      }),
    );
  }
  /** My hand hangs off the camera so it is always big and easy to tap, whatever the table view is. */
  let handBox = { s: 1, y: 0 };
  function layMine(o = {}) {
    const s = seats[me],
      D = 5;
    if (!s) return;
    const vh = 2 * D * Math.tan((cam.fov * Math.PI) / 360),
      vw = vh * cam.aspect;
    s.hand.sort((a, b) => a.userData.c.t - b.userData.c.t || a.userData.c.id - b.userData.c.id);
    const groups = [];
    s.hand.forEach(c => {
      const g = groups[groups.length - 1];
      g && g[0].userData.c.t === c.userData.c.t ? g.push(c) : groups.push([c]);
    });
    const per = portrait ? 6 : 99,
      rows = Math.ceil(groups.length / per) || 1,
      sc = ((portrait ? (rows > 1 ? 0.145 : 0.185) : stage.clientHeight < 480 ? 0.33 : 0.236) * vh) / H;
    handBox = { s: sc, rows };
    stage.style.setProperty('--hand', `${(rows > 1 ? 0.33 : 0.255) * 100}%`); // where the hand ends, so the question sits right above it
    const jobs = [];
    for (let r = 0; r < rows; r++) {
      const gs = groups.slice(r * per, (r + 1) * per),
        dup = 0.17 * W * sc,
        wAll = gs.reduce((n, g) => n + (g.length - 1) * dup, 0),
        avail = vw * (portrait ? 0.9 : stage.clientHeight < 480 ? 0.46 : 0.56) - W * sc - wAll,
        gap = Math.min(W * sc * 1.06, avail / Math.max(1, gs.length - 1));
      let x = -((gs.length - 1) * gap + wAll) / 2;
      const y0 = -vh / 2 + H * sc * (0.5 + (rows - 1 - r) * 0.86) + vh * (portrait ? 0.018 : 0.03);
      gs.forEach((g, gi) => {
        const t = g[0].userData.c.t,
          up = t === sel ? H * sc * 0.2 : t === hover ? H * sc * 0.1 : 0;
        g.forEach((c, j) => {
          const k = gs.length > 1 ? gi / (gs.length - 1) - 0.5 : 0;
          if (c.parent !== handG) {
            handG.attach(c);
            lit(c, false);
          }
          jobs.push(
            move(c, V3(x, y0 + up - k * k * H * sc * 0.18, -D + (gi + r * 20) * 0.012 + j * 0.003), Q(0, 0, -k * 0.13), {
              sc,
              ms: 340,
              lift: 0,
              ...o,
            }),
          );
          if (j < g.length - 1) x += dup;
        });
        x += gap;
      });
    }
    return Promise.all(jobs);
  }
  const toWorld = c => {
    S.attach(c);
    lit(c, true);
  };
  const fromPile = c => {
    const m = makeCard(c);
    m.position.copy(pileTop());
    m.quaternion.copy(Q(Math.PI / 2, 0, 0));
    setPile(Math.max(0, pileN - 1));
    return m;
  };
  const camFace = () => cam.quaternion.clone();

  /* ---------- the moves */
  async function deal(list) {
    const jobs = [];
    list.forEach(({ seat, card }, k) => {
      jobs.push(
        (async () => {
          await wait(k * 55);
          const s = seats[seat],
            m = fromPile(card);
          s.hand.push(m);
          hooks.sound('deal');
          if (s.mine) {
            lit(m, true);
            await move(m, V3(s.pos.x, 0.6, s.pos.z), camFace(), { ms: 300, lift: 1 });
            await layMine({ ms: 260 });
          } else {
            const f = fanSlot(s, s.hand.length - 1, Math.max(5, s.hand.length));
            await move(m, f.p, f.q, { sc: f.sc, ms: 420, lift: 1.2 });
          }
        })(),
      );
    });
    await Promise.all(jobs);
    await Promise.all(seats.map(s => layHand(s)));
  }
  function aimAt(seat) {
    const s = seats[seat],
      dx = s.pos.x - UNI.x,
      dz = s.pos.z - UNI.z;
    let a = Math.atan2(dz, -dx);
    let d = (a - aim) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    aim += d;
    tailUp = 1;
    return wait(520);
  }
  function toot(n = 1) {
    puff = 1;
    const p = buttPos(),
      d = V3(-1, 0.15, 0).applyQuaternion(spin.getWorldQuaternion(new THREE.Quaternion()));
    gas(p, d, 10 + n * 9, 2.2 + n * 0.9);
    hooks.sound('toot', n);
    flashRim(LIME);
  }
  let bridgeM = null;
  function setBridge() {
    if (bridgeM) {
      bridgeM.removeFromParent();
      bridgeM.children.forEach(m => m.geometry.dispose());
      bridgeM = null;
    }
  }
  function bridge(a, b) {
    setBridge();
    const g = new THREE.Group();
    S.add(g);
    bridgeM = g;
    const side = b.clone().sub(a).cross(UP).normalize(),
      top = a
        .clone()
        .lerp(b, 0.5)
        .setY(Math.max(a.y, b.y) + 2.6);
    RB.forEach((c, i) => {
      const o = side.clone().multiplyScalar((i - 2.5) * 0.15),
        cv = new THREE.QuadraticBezierCurve3(a.clone().add(o), top.clone().add(o), b.clone().add(o)),
        m = new THREE.Mesh(
          new THREE.TubeGeometry(cv, 50, 0.06, 8),
          new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.7, transparent: true }),
        );
      m.geometry.setDrawRange(0, 0);
      g.add(m);
    });
    const n = g.children[0].geometry.index.count;
    anim(420, t => g.children.forEach(m => m.geometry.setDrawRange(0, Math.floor((n * t) / 48) * 48)));
    return {
      curve: t => new THREE.QuadraticBezierCurve3(a, top, b).getPoint(t),
      gone: () =>
        anim(420, t => {
          g.children.forEach(m => {
            m.material.opacity = 1 - t;
          });
          if (t === 1 && bridgeM === g) setBridge();
        }),
    };
  }
  const seatTop = s => (s.mine ? V3(s.pos.x, 0.4, s.pos.z + 0.4) : s.pos.clone().setY(0.7));
  async function give(from, to, list) {
    const a = seats[from],
      b = seats[to];
    toot(list.length);
    await wait(160);
    const br = bridge(seatTop(a), seatTop(b));
    await wait(260);
    const ms = take(a, list);
    ms.forEach(m => {
      toWorld(m);
    });
    layHand(a);
    await Promise.all(
      ms.map((m, i) => {
        const q0 = m.quaternion.clone(),
          p0 = m.position.clone(),
          s0 = m.scale.x;
        m.userData.mv = (m.userData.mv || 0) + 1;
        const id = m.userData.mv;
        return anim(
          980,
          t => {
            if (m.userData.mv !== id) return;
            const e = smooth(t),
              p = br.curve(e);
            p.y += 0.5;
            if (t < 0.2) p.lerpVectors(p0, p, t * 5);
            m.position.copy(p);
            m.quaternion.slerpQuaternions(q0, camFace(), Math.min(1, t * 4));
            m.scale.setScalar(s0 + (1.25 - s0) * Math.min(1, t * 4));
          },
          i * 130,
        );
      }),
    );
    hooks.sound('land');
    b.hand.push(...ms);
    br.gone();
    await layHand(b, { ms: 420 });
  }
  async function goFish(seat, card, lucky) {
    const s = seats[seat];
    puff = 0.35;
    gas(buttPos(), V3(0, 0.3, 0), 3, 0.6);
    hooks.sound('squeak');
    await wait(260);
    fish.visible = true;
    splash();
    hooks.sound('splash');
    const p0 = pileTop(),
      m = fromPile(card),
      dir = Math.sign(s.pos.x - POND.x || 1);
    const f = anim(900, t => {
      fish.position.set(p0.x + dir * (t - 0.5) * 1.8, p0.y - 0.3 + Math.sin(Math.PI * t) * 2.5, p0.z + 0.25);
      fish.rotation.set(0, dir > 0 ? 0 : Math.PI, (0.5 - t) * 2.6);
      if (t === 1) {
        fish.visible = false;
        splash(12);
      }
    });
    const show = lucky || s.mine;
    if (show) lit(m, true);
    await move(m, V3(p0.x, 2.7, p0.z), show ? camFace() : Q(Math.PI / 2, 0, 0), { ms: 560, lift: 0.2, sc: show ? 1.5 : 1 });
    if (lucky) {
      hooks.sound('lucky');
      confetti(V3(p0.x, 2.6, p0.z), 40);
      await wait(700);
    } else if (s.mine) await wait(420);
    await f;
    s.hand.push(m);
    await layHand(s, { ms: 480, lift: s.mine ? 0 : 0.5 });
  }
  async function laySet(seat, t, list) {
    const s = seats[seat],
      ms = take(s, list);
    ms.forEach(toWorld);
    layHand(s);
    hooks.sound('set');
    const ctr = V3(0, 3.1, 0.6),
      rad = portrait ? 1.0 : 1.35;
    await Promise.all(
      ms.map((m, i) =>
        move(m, V3(ctr.x + (i - 1.5) * rad, ctr.y - Math.abs(i - 1.5) * 0.12, ctr.z), camFace().multiply(Q(0, 0, -(i - 1.5) * 0.1)), {
          ms: 620,
          sc: 1.55,
          lift: 0.6,
          delay: i * 70,
          ease: back,
        }),
      ),
    );
    toot(4);
    confetti(ctr, 90);
    flashRim(RB[t % 6]);
    await wait(850);
    const at = setSlot(s, s.sets.length);
    s.sets.push({ t, ms });
    await Promise.all(
      ms.map((m, i) =>
        move(m, V3(at.x + (i - 1.5) * 0.035, at.y + i * 0.03, at.z + (i - 1.5) * 0.03), Q(-Math.PI / 2, 0, (i - 1.5) * -0.1), {
          ms: 600,
          sc: setK(s),
          lift: 0.8,
          delay: i * 60,
        }),
      ),
    );
    hooks.sound('land');
  }
  async function refill(seat, list) {
    const s = seats[seat];
    for (const c of list) {
      const m = fromPile(c);
      s.hand.push(m);
      hooks.sound('deal');
      layHand(s, { ms: 420, lift: s.mine ? 0 : 0.8 });
      await wait(130);
    }
    await wait(350);
  }
  /** Put a game in progress on the table with no animation (joining late, coming back, waking up a sleeping tab). */
  function snapshot(n, meSeat, state) {
    build(n, meSeat);
    setPile(state.pile);
    seats.forEach((s, i) => {
      const x = state.seats[i];
      (s.mine ? state.hand : Array(x.cards).fill(null)).forEach(c => {
        const m = makeCard(c);
        m.position.copy(s.pos);
        s.hand.push(m);
        if (s.mine) lit(m, true);
      });
      x.sets.forEach(t => {
        const ms = [0, 1, 2, 3].map(k => {
          const m = makeCard({ id: t * 4 + k, t });
          lit(m, true);
          return m;
        });
        s.sets.push({ t, ms });
      });
    });
    settle();
  }
  function settle() {
    seats.forEach(s => {
      layHand(s, { ms: 1 });
      s.sets.forEach((x, i) => {
        const at = setSlot(s, i);
        x.ms.forEach((m, j) =>
          move(m, V3(at.x + (j - 1.5) * 0.035, at.y + j * 0.03, at.z + (j - 1.5) * 0.03), Q(-Math.PI / 2, 0, (j - 1.5) * -0.1), {
            ms: 1,
            sc: setK(s),
            lift: 0,
          }),
        );
      });
    });
  }
  function party(winners) {
    let k = 0;
    const go = () => {
      if (k++ > 7) return;
      const s = seats[winners[k % winners.length]];
      confetti(s.pos.clone().setY(2), 34);
      toot(1 + (k % 4));
      aimAt(k % N);
      setTimeout(go, 700);
    };
    go();
    view('table');
  }
  let rimC = new THREE.Color(LIME),
    rimT = 0;
  function flashRim(c) {
    rimC.set(c);
    rimT = 1;
  }

  /* ---------- views: fit every camera card on screen, above my hand */
  let camTo = null,
    curView = 'seat',
    fitted = false;
  function view(k, now = false) {
    curView = k;
    if (!seats.length) return;
    const el = { seat: portrait ? 0.98 : 0.56, top: 1.5, table: 0.5 }[k],
      dir = V3(0, Math.sin(el), Math.cos(el)),
      short = stage.clientHeight < 480;
    const pts = [];
    seats.forEach(s => {
      const v = s.vid;
      const w = v.scale.x / 2,
        h = v.scale.y / 2;
      for (const a of [-1, 1]) pts.push([v.position, a * w, h], [v.position, a * w, -h]);
    });
    const lo = me < 0 ? -0.86 : k === 'table' ? -0.8 : portrait ? -0.4 : short ? -0.35 : -0.45,
      hi = portrait ? 0.8 : short ? 0.8 : 0.84,
      goal = me < 0 ? -0.5 : k === 'table' ? -0.6 : portrait ? -0.3 : short ? -0.85 : -0.42,
      front = V3(0, -0.6, RZ);
    const old = [cam.position.clone(), cam.quaternion.clone()],
      q = V3(0, 0, 0);
    let best = null,
      cost = 1e9;
    for (let d = 9; d < 40; d += 0.4)
      for (let tz = -4; tz <= 6; tz += 0.4) {
        const tg = V3(0, -0.3, tz);
        cam.position.copy(tg).addScaledVector(dir, d);
        cam.lookAt(tg);
        cam.updateMatrixWorld();
        q.copy(front).project(cam);
        const c = d * 0.3 + Math.abs(q.y - goal) * 7;
        if (c >= cost) continue;
        let ok = true;
        for (const [p, a, b] of pts) {
          q.copy(p).applyMatrix4(cam.matrixWorldInverse);
          q.x += a;
          q.y += b;
          q.applyMatrix4(cam.projectionMatrix);
          if (Math.abs(q.x) > 0.98 || q.y > hi || q.y < (p === seats[me]?.vid.position ? (portrait ? -0.4 : short ? -0.98 : -0.5) : lo)) {
            ok = false;
            break;
          }
        }
        if (ok) {
          best = { p: cam.position.clone(), t: tg };
          cost = c;
        }
      }
    best ||= { p: V3(0, 20, 20), t: V3(0, 0, 0) };
    cam.position.copy(old[0]);
    cam.quaternion.copy(old[1]);
    camTo = best;
    if (now) {
      cam.position.copy(best.p);
      ctl.target.copy(best.t);
      camTo = null;
      ctl.update();
    }
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    R.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = w < h * 0.9 ? 50 : 43;
    cam.updateProjectionMatrix();
    const pt = w < h * 0.9;
    if (seats.length) {
      portrait = pt;
      arrange();
      view(curView, true);
      settle();
    }
  }
  new ResizeObserver(resize).observe(stage);

  /* ---------- pointing */
  const ray = new THREE.Raycaster(),
    mp = new THREE.Vector2();
  ray.camera = cam;
  let down = null;
  function hit(e) {
    const b = R.domElement.getBoundingClientRect();
    mp.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    ray.setFromCamera(mp, cam);
    if (!seats.length) return null;
    const mine = seats[me] && ray.intersectObjects(seats[me].hand, true)[0];
    if (mine) return { type: mine.object.parent.userData.c.t };
    for (const s of seats) if (!s.mine && ray.intersectObjects([s.vid, s.plate, ...s.hand], true).length) return { seat: s.i };
    if (seats[me] && ray.intersectObjects([seats[me].vid]).length) return { self: 1 };
    if (ray.intersectObject(uni, true).length) return { uni: 1 };
    return null;
  }
  R.domElement.addEventListener(
    'pointerdown',
    e => {
      down = [e.clientX, e.clientY];
      const h = hit(e);
      if (h && 'type' in h) ctl.enabled = false;
    },
    true,
  );
  addEventListener('pointerup', e => {
    ctl.enabled = true;
    if (!down || e.target !== R.domElement) {
      down = null;
      return;
    }
    const far = Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7;
    down = null;
    if (far) return;
    const h = hit(e);
    if (!h) return;
    if (h.uni) {
      toot((1 + Math.random() * 3) | 0);
      return;
    }
    hooks.click(h);
  });
  R.domElement.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const h = hit(e),
      t = h && 'type' in h ? h.type : -1;
    if (t !== hover) {
      hover = t;
      layMine({ ms: 160 });
    }
    R.domElement.style.cursor = h && ('type' in h || h.uni || 'seat' in h) ? 'pointer' : 'grab';
  });
  ctl.addEventListener('start', () => {
    camTo = null;
  });

  /* ---------- loop */
  let clock = 0,
    last = performance.now(),
    lastCard = 0;
  const pv = V3(0, 0, 0);
  function frame(now) {
    requestAnimationFrame(frame);
    if (!stage.clientWidth) {
      last = now;
      return;
    }
    const dt = Math.min(100, now - last);
    last = now;
    clock += dt;
    const s = clock / 1000,
      d = dt / 1000;
    for (let i = 0; i < tw.length; i++) {
      const a = tw[i];
      if (clock < a.t0) continue;
      const t = Math.min(1, (clock - a.t0) / Math.max(1, a.ms));
      a.fn(t);
      if (t >= 1) {
        tw.splice(i--, 1);
        a.ok();
      }
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.t += d;
      const k = p.t / p.life;
      if (k >= 1) {
        p.m.removeFromParent();
        parts.splice(i, 1);
        continue;
      }
      p.v.y += p.grav * d;
      p.m.position.addScaledVector(p.v, d);
      if (p.grav > 0) p.v.multiplyScalar(1 - 1.8 * d);
      p.m.scale.setScalar(k < 0.55 ? p.s0 + (p.s1 - p.s0) * (k / 0.55) : p.s1 * (1 - (k - 0.55) / 0.45) + 0.001);
      if (p.spinV) {
        p.m.rotation.x += p.spinV * d;
        p.m.rotation.y += p.spinV * 0.7 * d;
      }
    }
    aimNow += (aim - aimNow) * Math.min(1, d * 7);
    spin.rotation.y = aimNow;
    puff = Math.max(0, puff - d * 1.8);
    tailUp = Math.max(0, tailUp - d * 0.35);
    const w = Math.sin(puff * 24) * puff;
    bod.scale.set(1 + w * 0.1, 1 - w * 0.09 + Math.sin(s * 2) * 0.008, 1 + w * 0.1);
    bod.position.y = Math.max(0, Math.sin(puff * Math.PI) * 0.32);
    head.rotation.z = Math.sin(s * 1.4) * 0.05 + puff * 0.3;
    tail.rotation.z = -tailUp * 0.95 - puff * 0.4 + Math.sin(s * 2.2) * 0.06;
    rings.forEach(m => {
      const t = (s * 0.28 + m.userData.o) % 1;
      m.scale.set(0.7 + t * 0.85, 0.7 + t * 0.85, 1);
      m.material.opacity = (1 - t) * 0.7;
    });
    rimT = Math.max(0, rimT - d * 0.7);
    rim.material.emissive.set(LIME).lerp(rimC, rimT);
    rim.material.emissiveIntensity = 1.3 + rimT * 1.6;
    arch.children.forEach((m, i) => {
      m.material.emissiveIntensity = 0.95 + Math.sin(s * 1.6 - i * 0.6) * 0.25;
    });
    if (camTo) {
      const k = Math.min(1, d * 4.5);
      cam.position.lerp(camTo.p, k);
      ctl.target.lerp(camTo.t, k);
      if (cam.position.distanceTo(camTo.p) < 0.02) camTo = null;
    }
    if (clock - lastCard > 66 && seats.length) {
      lastCard = clock;
      seats.forEach(q => {
        q.vid.visible = hooks.showVideo(q.i);
        if (q.vid.visible) {
          hooks.drawSeat(q.vid.userData.c.getContext('2d'), q.i, 512, 400, s);
          q.vid.userData.t.needsUpdate = true;
        }
        if (!q.mine) {
          const k = hooks.plate(q.i);
          if (k.key !== q.txt) {
            q.txt = k.key;
            hooks.drawPlate(q.plate.userData.c.getContext('2d'), k, 512, 95);
            q.plate.userData.t.needsUpdate = true;
          }
        }
      });
    }
    ctl.update();
    cam.updateMatrixWorld();
    if (seats.length)
      hooks.frame(i => {
        const q = seats[i];
        const f = dy => {
            pv.set(0, dy, 0).applyQuaternion(cam.quaternion).add(q.vid.position).project(cam);
            return ((1 - pv.y) / 2) * stage.clientHeight;
          },
          y0 = f(q.vid.scale.y / 2),
          y1 = f(-q.vid.scale.y / 2);
        return [((pv.x + 1) / 2) * stage.clientWidth, y0, y1];
      });
    R.render(S, cam);
  }
  resize();
  requestAnimationFrame(frame);
  /** low: no shadows and fewer pixels, for phones and older tablets. */
  function setQuality(t) {
    R.setPixelRatio(Math.min(devicePixelRatio, t === 'low' ? 1.25 : t === 'medium' ? 1.6 : 2));
    R.shadowMap.enabled = key.castShadow = t !== 'low';
    S.traverse(o => {
      if (o.material)
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          m.needsUpdate = true;
        });
    });
    resize();
  }
  return {
    build,
    snapshot,
    setQuality,
    handTypes: () => (seats[me] ? seats[me].hand.map(m => m.userData.c.t) : []),
    counts: () => seats.map(s => [s.hand.length, s.sets.length]),
    deal,
    aimAt,
    toot,
    give,
    goFish,
    laySet,
    refill,
    party,
    view,
    wait,
    resize,
    setPile,
    select(t) {
      sel = t;
      layMine({ ms: 200 });
    },
    setSpeed(v) {
      speed = v;
    },
    setVideo(k) {
      videoK = k;
      arrange();
      view(curView);
    },
    get portrait() {
      return portrait;
    },
    debug: { cam, ctl, S, cards, backMat, seats: () => seats },
  };
}
