/* Cosmic Conquest — Aether Front
   models.js — low-poly model factory. (v2)
   - Tag every bone with userData.boneName at build time.
   - buildUnit/buildTower clones the cache and rebuilds the bones map by userData.boneName.
*/
(() => {
'use strict';

const Models = (window.Models = {
  cache: new Map(),

  toonMat(color, opts = {}) {
    const c = new THREE.Color(color);
    const m = new THREE.MeshToonMaterial({
      color: c, emissive: opts.emissive || 0x000000, emissiveIntensity: opts.emissiveI || 0,
      gradientMap: this._gradient(),
    });
    m.userData.light = opts.light || 1.0;
    return m;
  },

  _gradient() {
    if (this._grad) return this._grad;
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 1;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#444'; ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = '#aaa'; ctx.fillRect(1, 0, 1, 1);
    ctx.fillStyle = '#fff'; ctx.fillRect(2, 0, 1, 1);
    ctx.fillStyle = '#fff'; ctx.fillRect(3, 0, 1, 1);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    this._grad = tex;
    return tex;
  },

  outline(geometry, scale = 1.04) {
    const m = new THREE.MeshBasicMaterial({ color: 0x05060d, side: THREE.BackSide });
    const out = new THREE.Mesh(geometry, m);
    out.scale.setScalar(scale);
    out.renderOrder = -1;
    return out;
  },

  // Build a group from a list of {mesh, name?} — adds the mesh + its outline to the group, and
  // tags the mesh with userData.boneName so we can rebuild the bone map on clone.
  _addToGroup(g, mesh, name) {
    if (name) mesh.userData.boneName = name;
    g.add(mesh);
    g.add(this.outline(mesh.geometry));
  },

  box(w, h, d) { return new THREE.BoxGeometry(w, h, d); },
  cyl(rt, rb, h, seg) { return new THREE.CylinderGeometry(rt, rb, h, seg || 8); },
  sph(r, ws, hs) { return new THREE.SphereGeometry(r, ws || 8, hs || 6); },
  cone(r, h, seg) { return new THREE.ConeGeometry(r, h, seg || 6); },

  // ───────────────────────── UNIT BUILDERS ─────────────────────────
  // Each builder returns a THREE.Group with:
  //   .userData.bones (Object3D map keyed by bone name — set at build time, recomputed on clone)

  // === HUMAN ===
  unit_human_trooper() {
    const p = Factions.palette.human;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.34, 0.32, 0.34), '#94a3b8'), 'head', { y: 0.78 });
    this._addToGroup(g, this._mesh(this.box(0.36, 0.10, 0.05), p.main, { em: p.main, ei: 0.5 }), 'visor', { y: 0.80, z: 0.16 });
    this._addToGroup(g, this._mesh(this.box(0.42, 0.5, 0.28), p.deep), 'torso', { y: 0.42 });
    this._addToGroup(g, this._mesh(this.box(0.36, 0.18, 0.05), p.main, { em: p.main, ei: 0.3 }), null, { y: 0.52, z: 0.15 });
    this._addToGroup(g, this._mesh(this.box(0.14, 0.45, 0.14), p.deep), 'armL', { x: -0.30, y: 0.42 });
    this._addToGroup(g, this._mesh(this.box(0.14, 0.45, 0.14), p.deep), 'armR', { x: 0.30, y: 0.42 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.42, 0.16), '#1e293b'), 'legL', { x: -0.12 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.42, 0.16), '#1e293b'), 'legR', { x: 0.12 });
    this._addToGroup(g, this._mesh(this.box(0.08, 0.1, 0.5), '#1a1a1a'), 'rifle', { x: 0.30, y: 0.42, z: 0.25 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.08, 0.22), '#0a0e17'), 'bootL', { x: -0.12, y: -0.20, z: 0.02 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.08, 0.22), '#0a0e17'), 'bootR', { x: 0.12, y: -0.20, z: 0.02 });
    return g;
  },

  unit_human_marine() {
    const p = Factions.palette.human;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.36, 0.36, 0.34), '#7d8a9c'), 'head', { y: 0.95 });
    this._addToGroup(g, this._mesh(this.box(0.38, 0.12, 0.06), p.main, { em: p.main, ei: 0.6 }), 'visor', { y: 0.97, z: 0.16 });
    this._addToGroup(g, this._mesh(this.box(0.5, 0.6, 0.34), p.deep), 'torso', { y: 0.5 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.18, 0.30), '#1a1a1a'), 'padL', { x: -0.36, y: 0.78 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.18, 0.30), '#1a1a1a'), 'padR', { x: 0.36, y: 0.78 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.55, 0.22), '#1e293b'), 'legL', { x: -0.13, y: 0.05 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.55, 0.22), '#1e293b'), 'legR', { x: 0.13, y: 0.05 });
    this._addToGroup(g, this._mesh(this.box(0.22, 0.10, 0.28), '#0a0e17'), 'bootL', { x: -0.13, y: -0.24, z: 0.02 });
    this._addToGroup(g, this._mesh(this.box(0.22, 0.10, 0.28), '#0a0e17'), 'bootR', { x: 0.13, y: -0.24, z: 0.02 });
    this._addToGroup(g, this._mesh(this.box(0.10, 0.14, 0.7), '#1a1a1a'), 'rifle', { x: 0.34, y: 0.52, z: 0.30 });
    return g;
  },

  unit_human_mech() {
    const p = Factions.palette.human;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.55, 0.42, 0.55), '#3a4660'), 'cock', { y: 1.0 });
    this._addToGroup(g, this._mesh(this.box(0.5, 0.18, 0.06), p.main, { em: p.main, ei: 0.8 }), 'visor', { y: 1.05, z: 0.28 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.34, 0.42), p.deep), 'shoL', { x: -0.50, y: 0.78 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.34, 0.42), p.deep), 'shoR', { x: 0.50, y: 0.78 });
    this._addToGroup(g, this._mesh(this.box(0.24, 0.55, 0.30), p.deep), 'armL', { x: -0.50, y: 0.45 });
    this._addToGroup(g, this._mesh(this.box(0.24, 0.55, 0.30), p.deep), 'armR', { x: 0.50, y: 0.45 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.16, 0.5), '#1a1a1a'), 'gunL', { x: -0.50, y: 0.30, z: 0.30 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.16, 0.5), '#1a1a1a'), 'gunR', { x: 0.50, y: 0.30, z: 0.30 });
    this._addToGroup(g, this._mesh(this.box(0.65, 0.55, 0.45), p.deep), 'torso', { y: 0.42 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.55, 0.30), '#1e293b'), 'legL', { x: -0.20, y: -0.05 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.55, 0.30), '#1e293b'), 'legR', { x: 0.20, y: -0.05 });
    this._addToGroup(g, this._mesh(this.box(0.36, 0.12, 0.42), '#0a0e17'), 'footL', { x: -0.20, y: -0.32, z: 0.04 });
    this._addToGroup(g, this._mesh(this.box(0.36, 0.12, 0.42), '#0a0e17'), 'footR', { x: 0.20, y: -0.32, z: 0.04 });
    return g;
  },

  unit_human_heavy() {
    const p = Factions.palette.human;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.36, 0.34, 0.34), '#5a6478'), 'head', { y: 0.95 });
    this._addToGroup(g, this._mesh(this.box(0.36, 0.10, 0.06), p.main, { em: p.main, ei: 0.5 }), 'visor', { y: 0.95, z: 0.16 });
    this._addToGroup(g, this._mesh(this.box(0.48, 0.58, 0.34), p.deep), 'torso', { y: 0.5 });
    this._addToGroup(g, this._mesh(this.box(0.10, 0.7, 0.7), '#3a4660'), 'shield', { x: -0.36, y: 0.45, z: 0.10 });
    this._addToGroup(g, this._mesh(this.cyl(0.10, 0.10, 0.6, 8), '#1a1a1a'), 'launcher', { x: 0.34, y: 0.50, z: 0.30, rx: Math.PI/2 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.30, 0.20), '#1e293b'), 'legL', { x: -0.12, y: -0.20 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.30, 0.20), '#1e293b'), 'legR', { x: 0.12, y: -0.20 });
    return g;
  },

  // === LIGHT ===
  unit_light_pleiad() {
    const p = Factions.palette.light;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.sph(0.20, 8, 6), p.light), 'head', { y: 0.90, sx: 0.95, sy: 1.05, sz: 0.95 });
    this._addToGroup(g, this._mesh(this.cyl(0.30, 0.30, 0.04, 16), p.main, { em: p.main, ei: 0.7 }), 'halo', { y: 1.10 });
    this._addToGroup(g, this._mesh(this.cyl(0.30, 0.45, 0.95, 8), p.deep), 'torso', { y: 0.42 });
    this._addToGroup(g, this._mesh(this.box(0.14, 0.55, 0.14), p.light), 'armL', { x: -0.32, y: 0.45 });
    this._addToGroup(g, this._mesh(this.box(0.14, 0.55, 0.14), p.light), 'armR', { x: 0.32, y: 0.45 });
    return g;
  },

  unit_light_arctur() {
    const p = Factions.palette.light;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.sph(0.18, 8, 6), p.light), 'head', { y: 1.20, sx: 0.9, sy: 1.1, sz: 0.9 });
    this._addToGroup(g, this._mesh(this.cyl(0.26, 0.26, 0.04, 16), p.main, { em: p.main, ei: 0.8 }), 'halo', { y: 1.40 });
    this._addToGroup(g, this._mesh(this.cyl(0.22, 0.34, 0.90, 8), p.deep), 'torso', { y: 0.6 });
    this._addToGroup(g, this._mesh(this.box(0.55, 0.65, 0.04), p.light, { em: p.main, ei: 0.3 }), 'wingL', { x: -0.45, y: 0.95, z: -0.05, rz: 0.20 });
    this._addToGroup(g, this._mesh(this.box(0.55, 0.65, 0.04), p.light, { em: p.main, ei: 0.3 }), 'wingR', { x: 0.45, y: 0.95, z: -0.05, rz: -0.20 });
    this._addToGroup(g, this._mesh(this.box(0.12, 0.65, 0.12), p.light), 'armL', { x: -0.28, y: 0.55 });
    this._addToGroup(g, this._mesh(this.box(0.12, 0.65, 0.12), p.light), 'armR', { x: 0.28, y: 0.55 });
    this._addToGroup(g, this._mesh(this.cyl(0.04, 0.04, 1.4, 6), '#fff7e0'), null, { x: 0.30, y: 0.70, z: 0.08 });
    return g;
  },

  unit_light_mantid() {
    const p = Factions.palette.light;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.sph(0.22, 8, 6), p.deep), 'head', { y: 1.10, sx: 0.85, sy: 1.0, sz: 1.1 });
    this._addToGroup(g, this._mesh(this.cyl(0.18, 0.22, 0.40, 6), p.deep), 'torso', { y: 0.7 });
    this._addToGroup(g, this._mesh(this.box(0.55, 0.30, 0.02), p.light, { em: p.main, ei: 0.4 }), 'wingL', { x: -0.32, y: 0.8, z: -0.05, rz: 0.15 });
    this._addToGroup(g, this._mesh(this.box(0.55, 0.30, 0.02), p.light, { em: p.main, ei: 0.4 }), 'wingR', { x: 0.32, y: 0.8, z: -0.05, rz: -0.15 });
    this._addToGroup(g, this._mesh(this.cyl(0.16, 0.08, 0.45, 6), p.deep), null, { y: 0.40, z: -0.10, rx: -0.4 });
    this._addToGroup(g, this._mesh(this.box(0.06, 0.45, 0.06), p.main, { em: p.main, ei: 0.7 }), 'armL', { x: -0.20, y: 0.65, z: 0.10, rz: 0.3 });
    this._addToGroup(g, this._mesh(this.box(0.06, 0.45, 0.06), p.main, { em: p.main, ei: 0.7 }), 'armR', { x: 0.20, y: 0.65, z: 0.10, rz: -0.3 });
    return g;
  },

  unit_light_seraph() {
    const p = Factions.palette.light;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.sph(0.22, 8, 6), p.light), 'head', { y: 1.40 });
    this._addToGroup(g, this._mesh(this.cyl(0.30, 0.30, 0.04, 16), p.main, { em: p.main, ei: 0.9 }), 'halo', { y: 1.60 });
    this._addToGroup(g, this._mesh(this.cyl(0.24, 0.36, 0.95, 8), '#fff7e0'), 'torso', { y: 0.75 });
    this._addToGroup(g, this._mesh(this.box(0.85, 1.0, 0.05), p.light, { em: p.main, ei: 0.5 }), 'wingL', { x: -0.55, y: 1.0, z: -0.05, rz: 0.25 });
    this._addToGroup(g, this._mesh(this.box(0.85, 1.0, 0.05), p.light, { em: p.main, ei: 0.5 }), 'wingR', { x: 0.55, y: 1.0, z: -0.05, rz: -0.25 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.75, 0.16), p.light), 'armL', { x: -0.30, y: 0.70 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.75, 0.16), p.light), 'armR', { x: 0.30, y: 0.70 });
    this._addToGroup(g, this._mesh(this.box(0.10, 1.0, 0.04), p.main, { em: p.main, ei: 0.6 }), 'sword', { x: 0.30, y: 0.85, z: 0.18 });
    return g;
  },

  // === XENO ===
  unit_xeno_brood() {
    const p = Factions.palette.xeno;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.sph(0.22, 8, 6), p.deep), 'torso', { y: 0.20, sx: 1.2, sy: 0.8, sz: 1.0 });
    this._addToGroup(g, this._mesh(this.sph(0.15, 6, 5), p.main), 'head', { y: 0.22, z: 0.20 });
    this._addToGroup(g, this._mesh(this.cone(0.03, 0.12, 4), p.light), null, { x: -0.06, y: 0.18, z: 0.32, rx: -Math.PI/2 });
    this._addToGroup(g, this._mesh(this.cone(0.03, 0.12, 4), p.light), null, { x: 0.06, y: 0.18, z: 0.32, rx: -Math.PI/2 });
    this._addToGroup(g, this._mesh(this.sph(0.10, 6, 4), p.light, { em: p.light, ei: 0.8 }), null, { y: 0.30, sx: 1.0, sy: 0.4, sz: 0.8 });
    return g;
  },

  unit_xeno_stalk() {
    const p = Factions.palette.xeno;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.22, 0.40, 0.18), p.deep), 'head', { y: 1.05 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.08, 0.18), p.main), null, { y: 0.85, z: 0.10 });
    this._addToGroup(g, this._mesh(this.box(0.08, 0.10, 0.04), p.light, { em: p.light, ei: 1 }), null, { x: -0.06, y: 1.10, z: 0.10 });
    this._addToGroup(g, this._mesh(this.box(0.08, 0.10, 0.04), p.light, { em: p.light, ei: 1 }), null, { x: 0.06, y: 1.10, z: 0.10 });
    this._addToGroup(g, this._mesh(this.cyl(0.18, 0.24, 0.55, 6), p.deep), 'torso', { y: 0.40 });
    this._addToGroup(g, this._mesh(this.cyl(0.05, 0.07, 0.75, 5), p.main), 'armL', { x: -0.22, y: 0.40, rz: 0.20 });
    this._addToGroup(g, this._mesh(this.cyl(0.05, 0.07, 0.75, 5), p.main), 'armR', { x: 0.22, y: 0.40, rz: -0.20 });
    this._addToGroup(g, this._mesh(this.cyl(0.07, 0.10, 0.55, 5), p.deep), 'legL', { x: -0.10 });
    this._addToGroup(g, this._mesh(this.cyl(0.07, 0.10, 0.55, 5), p.deep), 'legR', { x: 0.10 });
    return g;
  },

  unit_xeno_hulk() {
    const p = Factions.palette.xeno;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.34, 0.34, 0.30), p.deep), 'head', { y: 1.0 });
    this._addToGroup(g, this._mesh(this.box(0.70, 0.85, 0.55), p.deep), 'torso', { y: 0.45 });
    this._addToGroup(g, this._mesh(this.cyl(0.12, 0.15, 0.75, 5), p.deep), 'armL', { x: -0.50, y: 0.40, rz: 0.15 });
    this._addToGroup(g, this._mesh(this.cyl(0.12, 0.15, 0.75, 5), p.deep), 'armR', { x: 0.50, y: 0.40, rz: -0.15 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.20, 0.20), p.main), null, { x: -0.55, y: 0.0, z: 0.05 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.20, 0.20), p.main), null, { x: 0.55, y: 0.0, z: 0.05 });
    this._addToGroup(g, this._mesh(this.cyl(0.15, 0.20, 0.55, 5), p.deep), 'legL', { x: -0.20, y: -0.10 });
    this._addToGroup(g, this._mesh(this.cyl(0.15, 0.20, 0.55, 5), p.deep), 'legR', { x: 0.20, y: -0.10 });
    return g;
  },

  unit_xeno_wyrm() {
    const p = Factions.palette.xeno;
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      const r = 0.30 - t * 0.20;
      this._addToGroup(g, this._mesh(this.sph(r, 8, 6), i % 2 === 0 ? p.deep : p.main), null, { y: 0.20 + Math.sin(t * 2) * 0.10, z: -0.5 + i * 0.30 });
    }
    this._addToGroup(g, this._mesh(this.box(0.36, 0.32, 0.40), p.deep), 'head', { y: 0.30, z: 0.65 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.08, 0.32), p.main), null, { y: 0.18, z: 0.74 });
    this._addToGroup(g, this._mesh(this.box(0.06, 0.06, 1.2), p.light, { em: p.light, ei: 0.7 }), null, { y: 0.42 });
    return g;
  },

  // === PIRATE ===
  unit_pirate_raider() {
    const p = Factions.palette.pirate;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.32, 0.32, 0.30), '#c4a07a'), 'head', { y: 0.95 });
    this._addToGroup(g, this._mesh(this.box(0.34, 0.10, 0.32), p.main), null, { y: 1.10 });
    this._addToGroup(g, this._mesh(this.box(0.22, 0.18, 0.10), '#5a4530'), null, { y: 0.78, z: 0.18 });
    this._addToGroup(g, this._mesh(this.box(0.50, 0.55, 0.34), p.deep), 'torso', { y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.50, 0.16), p.deep), 'armL', { x: -0.32, y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.50, 0.16), p.deep), 'armR', { x: 0.32, y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.04, 0.55, 0.04), '#c4a07a', { em: p.main, ei: 0.3 }), 'cutlass', { x: 0.32, y: 0.55, z: 0.18 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.30, 0.18), '#1e293b'), 'legL', { x: -0.12, y: -0.32 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.30, 0.18), '#1e293b'), 'legR', { x: 0.12, y: -0.32 });
    return g;
  },

  unit_pirate_gunner() {
    const p = Factions.palette.pirate;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.34, 0.34, 0.30), '#c4a07a'), 'head', { y: 0.95 });
    this._addToGroup(g, this._mesh(this.box(0.36, 0.10, 0.32), p.main), null, { y: 1.10 });
    this._addToGroup(g, this._mesh(this.box(0.24, 0.20, 0.10), '#5a4530'), null, { y: 0.78, z: 0.18 });
    this._addToGroup(g, this._mesh(this.box(0.55, 0.55, 0.36), p.deep), 'torso', { y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.50, 0.18), p.deep), 'armL', { x: -0.32, y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.50, 0.18), p.deep), 'armR', { x: 0.32, y: 0.50 });
    this._addToGroup(g, this._mesh(this.cyl(0.10, 0.16, 0.7, 8), '#1a1a1a'), 'bus', { x: 0.34, y: 0.50, z: 0.40, rx: Math.PI/2 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.30, 0.20), '#1e293b'), 'legL', { x: -0.13, y: -0.32 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.30, 0.20), '#1e293b'), 'legR', { x: 0.13, y: -0.32 });
    return g;
  },

  unit_pirate_brute() {
    const p = Factions.palette.pirate;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.40, 0.36, 0.34), '#a07050'), 'head', { y: 1.10 });
    this._addToGroup(g, this._mesh(this.box(0.42, 0.12, 0.36), p.main), null, { y: 1.25 });
    this._addToGroup(g, this._mesh(this.box(0.70, 0.80, 0.50), p.deep), 'torso', { y: 0.55 });
    this._addToGroup(g, this._mesh(this.cyl(0.16, 0.20, 0.75, 6), p.deep), 'armL', { x: -0.50, y: 0.50, rz: 0.20 });
    this._addToGroup(g, this._mesh(this.cyl(0.16, 0.20, 0.75, 6), p.deep), 'armR', { x: 0.50, y: 0.50, rz: -0.20 });
    this._addToGroup(g, this._mesh(this.cyl(0.18, 0.22, 0.60, 5), p.deep), 'legL', { x: -0.22, y: 0.05 });
    this._addToGroup(g, this._mesh(this.cyl(0.18, 0.22, 0.60, 5), p.deep), 'legR', { x: 0.22, y: 0.05 });
    return g;
  },

  unit_pirate_capt() {
    const p = Factions.palette.pirate;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.34, 0.32, 0.30), '#c4a07a'), 'head', { y: 1.05 });
    this._addToGroup(g, this._mesh(this.box(0.55, 0.04, 0.45), p.main), null, { y: 1.22 });
    this._addToGroup(g, this._mesh(this.box(0.32, 0.20, 0.30), p.main), null, { y: 1.32 });
    this._addToGroup(g, this._mesh(this.box(0.22, 0.20, 0.10), '#5a4530'), null, { y: 0.85, z: 0.18 });
    this._addToGroup(g, this._mesh(this.box(0.55, 0.85, 0.36), p.deep), 'torso', { y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.60, 0.18), p.deep), 'armL', { x: -0.36, y: 0.55 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.60, 0.18), p.deep), 'armR', { x: 0.36, y: 0.55 });
    this._addToGroup(g, this._mesh(this.box(0.10, 0.18, 0.30), '#1a1a1a'), 'pistol', { x: 0.34, y: 0.45, z: 0.22 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.50, 0.20), '#1e293b'), 'legL', { x: -0.13, y: -0.05 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.50, 0.20), '#1e293b'), 'legR', { x: 0.13, y: -0.05 });
    return g;
  },

  // === PARALLEL ===
  unit_parallel_frame() {
    const p = Factions.palette.parallel;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.28, 0.22, 0.24), '#94a3b8'), 'head', { y: 0.95 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.06, 0.04), p.main, { em: p.main, ei: 0.9 }), 'visor', { y: 0.97, z: 0.13 });
    this._addToGroup(g, this._mesh(this.box(0.40, 0.45, 0.28), '#3a4660'), 'torso', { y: 0.55 });
    this._addToGroup(g, this._mesh(this.box(0.12, 0.45, 0.12), '#3a4660'), 'armL', { x: -0.28, y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.12, 0.45, 0.12), '#3a4660'), 'armR', { x: 0.28, y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.14, 0.40, 0.14), '#1e293b'), 'legL', { x: -0.12, y: 0.05 });
    this._addToGroup(g, this._mesh(this.box(0.14, 0.40, 0.14), '#1e293b'), 'legR', { x: 0.12, y: 0.05 });
    return g;
  },

  unit_parallel_sentinel() {
    const p = Factions.palette.parallel;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.30, 0.30, 0.26), '#94a3b8'), 'head', { y: 1.20 });
    this._addToGroup(g, this._mesh(this.box(0.32, 0.06, 0.04), p.main, { em: p.main, ei: 1 }), 'visor', { y: 1.22, z: 0.14 });
    this._addToGroup(g, this._mesh(this.cyl(0.02, 0.02, 0.30, 4), '#3a4660'), null, { y: 1.50 });
    this._addToGroup(g, this._mesh(this.sph(0.06, 6, 4), p.main, { em: p.main, ei: 1 }), null, { y: 1.65 });
    this._addToGroup(g, this._mesh(this.box(0.50, 0.65, 0.36), '#3a4660'), 'torso', { y: 0.65 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.18, 0.30), '#94a3b8'), null, { x: -0.35, y: 0.95 });
    this._addToGroup(g, this._mesh(this.box(0.18, 0.18, 0.30), '#94a3b8'), null, { x: 0.35, y: 0.95 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.60, 0.16), '#3a4660'), 'armL', { x: -0.35, y: 0.55 });
    this._addToGroup(g, this._mesh(this.box(0.16, 0.60, 0.16), '#3a4660'), 'armR', { x: 0.35, y: 0.55 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.55, 0.20), '#1e293b'), 'legL', { x: -0.15, y: 0.05 });
    this._addToGroup(g, this._mesh(this.box(0.20, 0.55, 0.20), '#1e293b'), 'legR', { x: 0.15, y: 0.05 });
    return g;
  },

  unit_parallel_warden() {
    const p = Factions.palette.parallel;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.40, 0.30, 0.32), '#94a3b8'), 'head', { y: 1.10 });
    this._addToGroup(g, this._mesh(this.box(0.42, 0.10, 0.04), p.main, { em: p.main, ei: 0.9 }), 'visor', { y: 1.12, z: 0.16 });
    this._addToGroup(g, this._mesh(this.box(0.75, 0.85, 0.55), '#3a4660'), 'torso', { y: 0.50 });
    this._addToGroup(g, this._mesh(this.box(0.22, 0.65, 0.22), '#3a4660'), 'armL', { x: -0.55, y: 0.45 });
    this._addToGroup(g, this._mesh(this.box(0.22, 0.65, 0.22), '#3a4660'), 'armR', { x: 0.55, y: 0.45 });
    this._addToGroup(g, this._mesh(this.cyl(0.12, 0.12, 0.7, 6), '#1e293b'), 'cannon', { x: 0.55, y: 0.45, z: 0.45, rx: Math.PI/2 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.60, 0.30), '#1e293b'), 'legL', { x: -0.22, y: -0.05 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.60, 0.30), '#1e293b'), 'legR', { x: 0.22, y: -0.05 });
    return g;
  },

  unit_parallel_omega() {
    const p = Factions.palette.parallel;
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.box(0.46, 0.36, 0.36), '#94a3b8'), 'head', { y: 1.40 });
    this._addToGroup(g, this._mesh(this.box(0.48, 0.12, 0.04), p.main, { em: p.main, ei: 1 }), 'visor', { y: 1.42, z: 0.18 });
    this._addToGroup(g, this._mesh(this.cyl(0.03, 0.03, 0.40, 4), '#3a4660'), null, { y: 1.80 });
    this._addToGroup(g, this._mesh(this.sph(0.08, 6, 4), p.main, { em: p.main, ei: 1 }), null, { y: 2.00 });
    this._addToGroup(g, this._mesh(this.box(0.90, 1.10, 0.70), '#3a4660'), 'torso', { y: 0.65 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.95, 0.30), '#3a4660'), 'armL', { x: -0.65, y: 0.55 });
    this._addToGroup(g, this._mesh(this.box(0.30, 0.95, 0.30), '#3a4660'), 'armR', { x: 0.65, y: 0.55 });
    this._addToGroup(g, this._mesh(this.cyl(0.15, 0.15, 0.8, 6), '#1e293b'), null, { x: -0.65, y: 0.55, z: 0.55, rx: Math.PI/2 });
    this._addToGroup(g, this._mesh(this.cyl(0.15, 0.15, 0.8, 6), '#1e293b'), null, { x: 0.65, y: 0.55, z: 0.55, rx: Math.PI/2 });
    this._addToGroup(g, this._mesh(this.box(0.34, 0.80, 0.34), '#1e293b'), 'legL', { x: -0.26, y: -0.15 });
    this._addToGroup(g, this._mesh(this.box(0.34, 0.80, 0.34), '#1e293b'), 'legR', { x: 0.26, y: -0.15 });
    return g;
  },

  // ───────────────────────── TOWER BUILDERS ─────────────────────────
  tower_bolt() { return this._turrets('human', 'Bolt', 0.6, { barrel: 0.45 }); },
  tower_mortar() { return this._turrets('human', 'Mortar', 0.7, { barrel: 0.30 }); },
  tower_rail() { return this._turrets('human', 'Rail', 0.65, { barrel: 0.65, slim: true }); },
  tower_beam() { return this._turrets('light', 'Beam', 0.6, { lens: true }); },
  tower_prism() { return this._turrets('light', 'Prism', 0.65, { prism: true }); },
  tower_pylon() { return this._turrets('light', 'Pylon', 0.7, { pylon: true }); },
  tower_venom() { return this._turrets('xeno', 'Venom', 0.55, { barrel: 0.30, spitter: true }); },
  tower_maw() { return this._turrets('xeno', 'Maw', 0.7, { maw: true }); },
  tower_ichor() { return this._turrets('xeno', 'Ichor', 0.65, { ichor: true }); },
  tower_flak() { return this._turrets('pirate', 'Flak', 0.6, { multi: true }); },
  tower_cannon() { return this._turrets('pirate', 'Cannon', 0.75, { barrel: 0.65, fat: true }); },
  tower_glaive() { return this._turrets('pirate', 'Glaive', 0.7, { blade: true }); },
  tower_pulse() { return this._turrets('parallel', 'Pulse', 0.6, { barrel: 0.40 }); },
  tower_lance() { return this._turrets('parallel', 'Lance', 0.7, { lance: true }); },
  tower_ark() { return this._turrets('parallel', 'Ark', 0.8, { ark: true }); },

  _turrets(faction, kind, height, opts = {}) {
    const p = Factions.palette[faction];
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.cyl(0.55, 0.65, 0.20, 6), p.deep), null, { y: 0.10 });
    this._addToGroup(g, this._mesh(this.cyl(0.50, 0.50, 0.05, 6), p.main, { em: p.main, ei: 0.4 }), null, { y: 0.22 });
    this._addToGroup(g, this._mesh(this.cyl(0.35, 0.45, height, 6), p.deep), null, { y: 0.20 + height / 2 });
    this._addToGroup(g, this._mesh(this.cyl(0.40, 0.40, 0.10, 6), '#1a1a1a'), null, { y: 0.20 + height });

    // turret (rotating) — separate group
    const turret = new THREE.Group();
    turret.position.y = 0.20 + height + 0.10;
    if (opts.lens) {
      this._addToGroup(turret, this._mesh(this.cyl(0.30, 0.40, 0.25, 6), p.deep), null, { y: 0.10 });
      this._addToGroup(turret, this._mesh(this.sph(0.20, 8, 6), p.main, { em: p.main, ei: 1 }), null, { y: 0.10, z: 0.30 });
      this._addToGroup(turret, this._mesh(this.cyl(0.05, 0.02, 0.40, 6), p.light, { em: p.main, ei: 0.9 }), null, { y: 0.10, z: 0.55, rx: Math.PI/2 });
    } else if (opts.prism) {
      this._addToGroup(turret, this._mesh(this.cyl(0.20, 0.30, 0.30, 6), p.deep), null, { y: 0.15 });
      this._addToGroup(turret, this._mesh(this.sph(0.25, 5, 4), p.main, { em: p.main, ei: 0.8 }), null, { y: 0.45 });
    } else if (opts.pylon) {
      this._addToGroup(turret, this._mesh(this.box(0.40, 0.60, 0.40), p.deep), null, { y: 0.30 });
      this._addToGroup(turret, this._mesh(this.sph(0.15, 8, 6), p.main, { em: p.main, ei: 1 }), null, { y: 0.65 });
      this._addToGroup(turret, this._mesh(this.cyl(0.50, 0.50, 0.04, 16), p.light, { em: p.main, ei: 0.6 }), null, { y: 0.20 });
    } else if (opts.maw) {
      this._addToGroup(turret, this._mesh(this.sph(0.40, 6, 5), p.deep), null, { y: 0.20, sx: 1.2, sy: 0.8, sz: 1.2 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        this._addToGroup(turret, this._mesh(this.cone(0.05, 0.20, 4), p.main, { em: p.main, ei: 0.5 }),
          null, { x: Math.cos(a) * 0.32, y: 0.20, z: Math.sin(a) * 0.32, rx: -Math.PI/2, rz: a });
      }
      this._addToGroup(turret, this._mesh(this.sph(0.18, 8, 6), p.light, { em: p.light, ei: 0.8 }), null, { y: 0.20 });
    } else if (opts.ichor) {
      this._addToGroup(turret, this._mesh(this.cone(0.30, 0.6, 5), p.deep), null, { y: 0.30 });
      this._addToGroup(turret, this._mesh(this.sph(0.15, 6, 5), p.main, { em: p.main, ei: 0.8 }), null, { y: 0.55 });
      this._addToGroup(turret, this._mesh(this.cone(0.06, 0.18, 4), p.light, { em: p.light, ei: 0.6 }), null, { y: -0.10 });
    } else if (opts.spitter) {
      this._addToGroup(turret, this._mesh(this.sph(0.25, 6, 5), p.deep), null, { y: 0.20 });
      this._addToGroup(turret, this._mesh(this.cyl(0.10, 0.05, 0.30, 6), p.main, { em: p.main, ei: 0.5 }), null, { y: 0.20, z: 0.30, rx: Math.PI/2 });
    } else if (opts.multi) {
      this._addToGroup(turret, this._mesh(this.cyl(0.30, 0.40, 0.30, 6), p.deep), null, { y: 0.15 });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        this._addToGroup(turret, this._mesh(this.cyl(0.04, 0.04, 0.50, 4), p.main, { em: p.main, ei: 0.5 }), null, { x: Math.cos(a) * 0.20, y: 0.15, z: Math.sin(a) * 0.20, rx: Math.PI/2, rz: a });
      }
    } else if (opts.blade) {
      this._addToGroup(turret, this._mesh(this.cyl(0.30, 0.40, 0.30, 6), p.deep), null, { y: 0.15 });
      for (let i = 0; i < 3; i++) {
        const a = (i - 1) * 0.25;
        this._addToGroup(turret, this._mesh(this.box(0.08, 0.10, 0.45), p.main, { em: p.main, ei: 0.6 }), null,
          { x: Math.sin(a) * 0.20, y: 0.15 + Math.cos(a) * 0.05, z: 0.20, rz: a });
      }
    } else if (opts.lance) {
      this._addToGroup(turret, this._mesh(this.cyl(0.30, 0.40, 0.40, 6), p.deep), null, { y: 0.20 });
      this._addToGroup(turret, this._mesh(this.cyl(0.06, 0.04, 0.80, 6), p.main, { em: p.main, ei: 0.8 }), null, { y: 0.20, z: 0.50, rx: Math.PI/2 });
    } else if (opts.ark) {
      this._addToGroup(turret, this._mesh(this.cyl(0.35, 0.45, 0.20, 6), p.deep), null, { y: 0.10 });
      this._addToGroup(turret, this._mesh(this.cyl(0.50, 0.50, 0.04, 16), p.main, { em: p.main, ei: 0.6 }), null, { y: 0.20 });
      this._addToGroup(turret, this._mesh(this.sph(0.15, 8, 6), p.light, { em: p.main, ei: 0.9 }), null, { y: 0.40 });
    } else {
      // generic turret + barrel
      this._addToGroup(turret, this._mesh(this.cyl(0.30, 0.35, 0.25, 6), p.deep), null, { y: 0.12 });
      const barrelLen = opts.barrel || 0.45;
      const barrelW = opts.slim ? 0.06 : (opts.fat ? 0.18 : 0.10);
      this._addToGroup(turret, this._mesh(this.cyl(barrelW, barrelW, barrelLen, 6), '#1a1a1a'), null, { y: 0.12, z: barrelLen / 2 + 0.10, rx: Math.PI/2 });
      this._addToGroup(turret, this._mesh(this.cyl(barrelW * 1.1, barrelW * 1.1, 0.06, 6), p.main, { em: p.main, ei: 0.7 }), null, { y: 0.12, z: barrelLen + 0.10, rx: Math.PI/2 });
    }
    g.add(turret);
    g.userData.turret = turret;
    g.userData.kind = kind;
    return g;
  },

  // ───────────────────────── BASE / COMMANDER ─────────────────────────
  baseCommander(faction) {
    const p = Factions.palette[faction];
    const g = new THREE.Group();
    this._addToGroup(g, this._mesh(this.cyl(0.95, 1.1, 0.20, 8), p.deep), null, { y: 0.10 });
    this._addToGroup(g, this._mesh(this.cyl(0.85, 0.85, 0.04, 16), p.main, { em: p.main, ei: 0.5 }), null, { y: 0.20 });
    // each faction's commander has a distinct rig
    const figs = {
      human: () => {
        this._addToGroup(g, this._mesh(this.sph(0.20, 8, 6), '#c4a07a'), 'head', { y: 0.95 });
        this._addToGroup(g, this._mesh(this.box(0.36, 0.10, 0.04), p.main, { em: p.main, ei: 0.9 }), 'visor', { y: 0.97, z: 0.18 });
        this._addToGroup(g, this._mesh(this.box(0.55, 0.65, 0.36), p.deep), 'torso', { y: 0.50 });
        this._addToGroup(g, this._mesh(this.box(0.60, 0.85, 0.06), '#1a1a1a'), null, { y: 0.45, z: -0.20 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.55, 0.18), p.deep), 'armL', { x: -0.34, y: 0.50 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.55, 0.18), p.deep), 'armR', { x: 0.34, y: 0.50 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.40, 0.20), '#1e293b'), 'legL', { x: -0.13 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.40, 0.20), '#1e293b'), 'legR', { x: 0.13 });
      },
      light: () => {
        this._addToGroup(g, this._mesh(this.sph(0.22, 8, 6), p.light), 'head', { y: 1.0 });
        this._addToGroup(g, this._mesh(this.cyl(0.32, 0.32, 0.04, 16), p.main, { em: p.main, ei: 0.9 }), 'halo', { y: 1.20 });
        this._addToGroup(g, this._mesh(this.cyl(0.26, 0.36, 0.85, 8), p.deep), 'torso', { y: 0.55 });
        this._addToGroup(g, this._mesh(this.box(0.16, 0.60, 0.16), p.light), 'armL', { x: -0.30, y: 0.50 });
        this._addToGroup(g, this._mesh(this.box(0.16, 0.60, 0.16), p.light), 'armR', { x: 0.30, y: 0.50 });
        this._addToGroup(g, this._mesh(this.sph(0.10, 8, 6), p.main, { em: p.main, ei: 1 }), null, { x: 0.30, y: 0.85, z: 0.18 });
      },
      xeno: () => {
        this._addToGroup(g, this._mesh(this.box(0.32, 0.34, 0.30), p.deep), 'head', { y: 1.0 });
        this._addToGroup(g, this._mesh(this.box(0.55, 0.75, 0.45), p.deep), 'torso', { y: 0.50 });
        this._addToGroup(g, this._mesh(this.cyl(0.10, 0.13, 0.70, 5), p.main), 'armL', { x: -0.40, y: 0.50, rz: 0.15 });
        this._addToGroup(g, this._mesh(this.cyl(0.10, 0.13, 0.70, 5), p.main), 'armR', { x: 0.40, y: 0.50, rz: -0.15 });
        this._addToGroup(g, this._mesh(this.cyl(0.12, 0.15, 0.55, 5), p.deep), 'legL', { x: -0.16 });
        this._addToGroup(g, this._mesh(this.cyl(0.12, 0.15, 0.55, 5), p.deep), 'legR', { x: 0.16 });
      },
      pirate: () => {
        this._addToGroup(g, this._mesh(this.box(0.34, 0.32, 0.30), '#c4a07a'), 'head', { y: 1.10 });
        this._addToGroup(g, this._mesh(this.box(0.60, 0.04, 0.50), p.main), null, { y: 1.28 });
        this._addToGroup(g, this._mesh(this.box(0.34, 0.22, 0.32), p.main), null, { y: 1.40 });
        this._addToGroup(g, this._mesh(this.box(0.60, 0.95, 0.40), p.deep), 'torso', { y: 0.50 });
        this._addToGroup(g, this._mesh(this.box(0.20, 0.65, 0.20), p.deep), 'armL', { x: -0.36, y: 0.55 });
        this._addToGroup(g, this._mesh(this.box(0.20, 0.65, 0.20), p.deep), 'armR', { x: 0.36, y: 0.55 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.50, 0.20), '#1e293b'), 'legL', { x: -0.13, y: -0.05 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.50, 0.20), '#1e293b'), 'legR', { x: 0.13, y: -0.05 });
      },
      parallel: () => {
        this._addToGroup(g, this._mesh(this.box(0.36, 0.30, 0.32), '#94a3b8'), 'head', { y: 1.0 });
        this._addToGroup(g, this._mesh(this.box(0.36, 0.08, 0.04), p.main, { em: p.main, ei: 1 }), 'visor', { y: 1.02, z: 0.17 });
        this._addToGroup(g, this._mesh(this.box(0.55, 0.70, 0.40), '#3a4660'), 'torso', { y: 0.55 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.65, 0.18), '#3a4660'), 'armL', { x: -0.32, y: 0.55 });
        this._addToGroup(g, this._mesh(this.box(0.18, 0.65, 0.18), '#3a4660'), 'armR', { x: 0.32, y: 0.55 });
        this._addToGroup(g, this._mesh(this.box(0.20, 0.55, 0.22), '#1e293b'), 'legL', { x: -0.14 });
        this._addToGroup(g, this._mesh(this.box(0.20, 0.55, 0.22), '#1e293b'), 'legR', { x: 0.14 });
      },
    };
    (figs[faction] || figs.human)();
    g.userData.kind = 'commander';
    return g;
  },

  // Internal helper: build a mesh, set its position/rotation/scale, return the mesh
  _mesh(geo, color, opts = {}) {
    const m = new THREE.Mesh(geo, this.toonMat(color, { emissive: opts.em || 0x000000, emissiveI: opts.ei || 0 }));
    if (opts.x || opts.y || opts.z) m.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
    if (opts.rx || opts.ry || opts.rz) m.rotation.set(opts.rx || 0, opts.ry || 0, opts.rz || 0);
    if (opts.sx || opts.sy || opts.sz) m.scale.set(opts.sx || 1, opts.sy || 1, opts.sz || 1);
    return m;
  },

  // Cache + lookup
  buildUnit(faction, type) {
    const k = `u:${faction}:${type}`;
    let base;
    if (this.cache.has(k)) {
      base = this.cache.get(k);
    } else {
      const fnName = `unit_${faction}_${type}`;
      const fn = this[fnName];
      if (typeof fn !== 'function') { console.warn('no builder for', k); return new THREE.Group(); }
      base = fn.call(this);
      this.cache.set(k, base);
    }
    const m = base.clone(true);
    // userData was JSON-cloned, so the bones map was lost. Rebuild from tagged meshes.
    const bones = {};
    m.traverse(c => {
      const n = c.userData && c.userData.boneName;
      if (n) bones[n] = c;
    });
    m.userData.bones = bones;
    return m;
  },

  buildTower(towerId) {
    const k = `t:${towerId}`;
    let base;
    if (this.cache.has(k)) {
      base = this.cache.get(k);
    } else {
      const fnName = `tower_${towerId}`;
      const fn = this[fnName];
      if (typeof fn !== 'function') { console.warn('no tower builder for', towerId); return new THREE.Group(); }
      base = fn.call(this);
      this.cache.set(k, base);
    }
    const m = base.clone(true);
    // Find turret group: it's the last child added (a THREE.Group)
    let turret = null;
    m.traverse(c => { if (c.isGroup && !turret) turret = c; });
    m.userData.turret = turret;
    m.userData.kind = base.userData.kind;
    return m;
  },

  buildCommander(faction) {
    const k = `c:${faction}`;
    let base;
    if (this.cache.has(k)) {
      base = this.cache.get(k);
    } else {
      base = this.baseCommander.call(this, faction);
      this.cache.set(k, base);
    }
    return base.clone(true);
  },
});

})();
