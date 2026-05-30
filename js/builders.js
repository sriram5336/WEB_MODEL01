// Procedural Three.js builders for furniture placeholders.
// Each builder takes a product config and returns a THREE.Group.

import * as THREE from 'three';

// ---------- Material helpers ----------
function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness ?? 0.7,
    metalness: opts.metalness ?? 0.05,
    ...opts,
  });
}
const wood    = (c = 0x8b5a2b, r = 0.7) => mat(c, { roughness: r, metalness: 0.05 });
const fabric  = (c)                     => mat(c, { roughness: 0.95, metalness: 0    });
const metal   = (c = 0x9aa0a6)          => mat(c, { roughness: 0.3,  metalness: 0.85 });
const plastic = (c)                     => mat(c, { roughness: 0.5,  metalness: 0    });

// ---------- Geometry helpers ----------
function box(w, h, d, m) {
  const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  x.castShadow = x.receiveShadow = true;
  return x;
}
function cyl(r1, r2, h, m, seg = 24) {
  const x = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
  x.castShadow = x.receiveShadow = true;
  return x;
}

// ---------- Sofa ----------
export function buildSofa({ color }) {
  const g = new THREE.Group();
  const c = new THREE.Color(color);
  const fab  = fabric(c);
  const fabD = fabric(c.clone().multiplyScalar(0.85));
  const wd   = wood(0x2a1a0e);

  const base = box(2.4, 0.45, 0.95, fab);
  base.position.y = 0.275;
  g.add(base);

  const back = box(2.4, 0.7, 0.18, fab);
  back.position.set(0, 0.85, -0.385);
  g.add(back);

  for (const s of [-1, 1]) {
    const arm = box(0.18, 0.55, 0.95, fabD);
    arm.position.set(s * 1.11, 0.5, 0);
    g.add(arm);
  }
  for (let i = -1; i <= 1; i++) {
    const cu = box(0.7, 0.18, 0.78, fabD);
    cu.position.set(i * 0.74, 0.59, 0.04);
    g.add(cu);
  }
  for (const x of [-1.1, 1.1]) {
    for (const z of [-0.4, 0.4]) {
      const leg = box(0.06, 0.08, 0.06, wd);
      leg.position.set(x, 0.04, z);
      g.add(leg);
    }
  }
  return g;
}

// ---------- Bed ----------
export function buildBed({ color }) {
  const g = new THREE.Group();
  const wd      = wood(color, 0.6);
  const matFab  = fabric(0xf5f1e8);
  const pillow  = fabric(0xffffff);
  const sheet   = fabric(0xc7d2db);

  const frame = box(2.05, 0.3, 1.6, wd);
  frame.position.y = 0.15;
  g.add(frame);

  const matt = box(1.95, 0.22, 1.5, matFab);
  matt.position.y = 0.41;
  g.add(matt);

  const sht = box(1.96, 0.04, 1.51, sheet);
  sht.position.y = 0.54;
  g.add(sht);

  const head = box(2.05, 0.85, 0.08, wd);
  head.position.set(0, 0.65, -0.76);
  g.add(head);

  for (const x of [-0.55, 0.55]) {
    const p = box(0.5, 0.13, 0.3, pillow);
    p.position.set(x, 0.62, -0.55);
    g.add(p);
  }
  return g;
}

// ---------- Dining Table (single) ----------
function makeDiningTable(woodColor) {
  const g  = new THREE.Group();
  const wd = wood(woodColor, 0.55);

  const top = box(1.8, 0.05, 0.9, wd);
  top.position.y = 0.78;
  g.add(top);

  for (const x of [-0.78, 0.78]) {
    for (const z of [-0.35, 0.35]) {
      const leg = box(0.07, 0.78, 0.07, wd);
      leg.position.set(x, 0.39, z);
      g.add(leg);
    }
  }
  const stretcher = box(1.5, 0.05, 0.06, wd);
  stretcher.position.set(0, 0.2, 0);
  g.add(stretcher);
  return g;
}

// ---------- Dining Chair ----------
function makeDiningChair(woodColor, fabricColor = 0xe8e1d4) {
  const g  = new THREE.Group();
  const wd = wood(woodColor, 0.55);
  const f  = fabric(fabricColor);

  // seat
  const seat = box(0.42, 0.05, 0.42, f);
  seat.position.y = 0.47;
  g.add(seat);

  // seat frame top edge
  const frame = box(0.44, 0.04, 0.44, wd);
  frame.position.y = 0.44;
  g.add(frame);

  // backrest
  const back = box(0.42, 0.55, 0.04, wd);
  back.position.set(0, 0.74, -0.2);
  g.add(back);

  // back vertical slats (minimalist)
  for (const x of [-0.12, 0, 0.12]) {
    const slat = box(0.03, 0.52, 0.03, wd);
    slat.position.set(x, 0.74, -0.2);
    g.add(slat);
  }

  // legs
  for (const x of [-0.18, 0.18]) {
    for (const z of [-0.18, 0.18]) {
      const leg = box(0.04, 0.45, 0.04, wd);
      leg.position.set(x, 0.225, z);
      g.add(leg);
    }
  }
  return g;
}

// ---------- Dining Set (table + 6 chairs) ----------
export function buildDiningSet({ color }) {
  const g = new THREE.Group();
  g.add(makeDiningTable(color));

  // 3 chairs each side, facing the table
  const sideZ = 0.7;
  for (const z of [-sideZ, sideZ]) {
    for (let i = -1; i <= 1; i++) {
      const ch = makeDiningChair(color);
      ch.position.set(i * 0.6, 0, z);
      ch.rotation.y = z > 0 ? Math.PI : 0;
      g.add(ch);
    }
  }
  return g;
}

// ---------- Bookshelf ----------
export function buildShelf({ color }) {
  const g  = new THREE.Group();
  const wd = wood(color, 0.6);
  const W = 1.0, H = 1.85, D = 0.32, T = 0.04;

  // sides
  for (const x of [-W / 2, W / 2]) {
    const s = box(T, H, D, wd);
    s.position.set(x, H / 2, 0);
    g.add(s);
  }
  // shelves: bottom + 4 above
  for (let i = 0; i <= 4; i++) {
    const y = (i / 4) * (H - T);
    const sh = box(W, T, D, wd);
    sh.position.set(0, y + T / 2, 0);
    g.add(sh);
  }
  // back panel
  const back = box(W, H, T / 2, wd);
  back.position.set(0, H / 2, -D / 2 + T / 4);
  g.add(back);

  // decorative books — minimalist palette
  const bookColors = [0xd4d4d4, 0x4a5a6a, 0xa57e5d, 0x2a3340, 0xe6dac8, 0x8b7355];
  for (let row = 0; row < 4; row++) {
    let x = -W / 2 + 0.06;
    while (x < W / 2 - 0.06) {
      const w  = 0.04 + Math.random() * 0.04;
      const h  = 0.18 + Math.random() * 0.08;
      const c  = bookColors[Math.floor(Math.random() * bookColors.length)];
      const bk = box(w, h, 0.18, mat(c, { roughness: 0.85 }));
      bk.position.set(x + w / 2, row * ((H - T) / 4) + h / 2 + T, 0);
      g.add(bk);
      x += w + 0.005;
    }
  }
  return g;
}

// ---------- Coffee Table ----------
export function buildCoffee({ color }) {
  const g    = new THREE.Group();
  const wd   = wood(0x6b4226, 0.5);
  const met  = metal(color);

  // round wooden top
  const top = cyl(0.45, 0.45, 0.04, wd, 40);
  top.position.y = 0.42;
  g.add(top);

  // 4 angled metal legs forming an X-style frame
  const legGeo = new THREE.BoxGeometry(0.04, 0.55, 0.04);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(legGeo, met);
    leg.position.set(Math.cos(a) * 0.3, 0.22, Math.sin(a) * 0.3);
    leg.rotation.y = -a;
    leg.rotation.x = 0.18;
    leg.castShadow = leg.receiveShadow = true;
    g.add(leg);
  }
  // bottom ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.3, 0.012, 12, 40),
    met
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  ring.castShadow = true;
  g.add(ring);
  return g;
}

// ---------- Registry ----------
export const BUILDERS = {
  sofa:      buildSofa,
  bed:       buildBed,
  diningSet: buildDiningSet,
  shelf:     buildShelf,
  coffee:    buildCoffee,
};
