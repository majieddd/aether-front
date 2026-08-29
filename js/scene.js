/* Cosmic Conquest — Aether Front
   scene.js — Three.js scene setup, lighting, board, hex grid, path.
   The board is a 14-wide × 8-deep hex grid of low-poly landmasses.
   Floating in painted nebula. One path winds across, with two bases.
*/
(() => {
'use strict';

const Scene = (window.Scene = {
  renderer: null, scene: null, camera: null,
  W: 0, H: 0, dpr: 1,
  ambient: null, sun: null, rim: null,
  hex: { cols: 14, rows: 8, size: 1.0, height: 0.6 },
  hexes: [], path: [], pathIndex: new Map(),
  bases: { player: null, enemy: null },
  projectiles: [],
  particles: [],
  effects: [],

  // ───── INIT ─────
  init(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x07091a, 1);
    this.renderer.shadowMap.enabled = false; // cel-shaded looks better without PCF
    this.renderer.toneMapping = THREE.NoToneMapping; // flat shading

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07091a);
    this.scene.fog = new THREE.Fog(0x121630, 25, 50);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    this.cameraBase = new THREE.Vector3(0, 7, 9);
    this.cameraTarget = new THREE.Vector3(0, 0, 0);
    this._camYaw = 0;
    this._camPitch = 0;
    this._camDrift = 0;

    // Lights — 3-band cel: key, fill, rim
    this.ambient = new THREE.AmbientLight(0x6a6c8a, 0.65);
    this.scene.add(this.ambient);
    this.sun = new THREE.DirectionalLight(0xfff0d4, 1.15);
    this.sun.position.set(8, 14, 6);
    this.scene.add(this.sun);
    this.fill = new THREE.DirectionalLight(0x9aa6d4, 0.55);
    this.fill.position.set(-6, 8, -4);
    this.scene.add(this.fill);
    this.rim = new THREE.DirectionalLight(0xff80d0, 0.45);
    this.rim.position.set(-4, 6, -10);
    this.scene.add(this.rim);
    // Hemisphere for a soft fill that varies top/bottom
    this.hemi = new THREE.HemisphereLight(0x9eb8e6, 0x1a1226, 0.45);
    this.scene.add(this.hemi);

    // Background skybox
    this._buildSky();

    this.resize();
    window.addEventListener('resize', () => this.resize());
  },

  _buildSky() {
    // Painted nebula backdrop using a large canvas-textured sphere
    const sky = Paint.nebula(13);
    const tex = new THREE.CanvasTexture(sky);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const geo = new THREE.SphereGeometry(40, 32, 24);
    const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false });
    const skyMesh = new THREE.Mesh(geo, mat);
    skyMesh.userData.sky = true;
    this.scene.add(skyMesh);
    this.sky = skyMesh;
    this.skyTex = tex;

    // distant painted planets
    const r = Paint.rng(7);
    for (let i = 0; i < 4; i++) {
      const a = r() * Math.PI * 2;
      const dist = 28 + r() * 6;
      const sz = 1.0 + r() * 2.2;
      const planetCv = Paint.bokeh({ w: 256, h: 256, seed: i * 13, c1: ['#7c3aed', '#38e8ff', '#ef4444', '#fbbf24'][i], c2: '#0a0e17', dabs: 18, blur: 2 });
      const ptex = new THREE.CanvasTexture(planetCv);
      const pgeo = new THREE.SphereGeometry(sz, 12, 10);
      const pmat = new THREE.MeshBasicMaterial({ map: ptex });
      const planet = new THREE.Mesh(pgeo, pmat);
      planet.position.set(Math.cos(a) * dist, 4 + r() * 8, Math.sin(a) * dist);
      planet.userData.orbit = { phase: r() * Math.PI * 2, speed: 0.001 + r() * 0.003 };
      this.scene.add(planet);
    }
    this.planets = this.scene.children.filter(c => c.userData.orbit);
  },

  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    this.W = r.width; this.H = r.height;
    this.dpr = Math.min(window.devicePixelRatio, 2);
    this.renderer.setSize(this.W, this.H, false);
    this.camera.aspect = this.W / this.H;
    this.camera.updateProjectionMatrix();
  },

  // ───── Hex grid math ─────
  // Pointy-top hex layout
  hexToWorld(col, row) {
    const s = this.hex.size;
    const w = Math.sqrt(3) * s;
    const x = col * w + (row % 2) * w / 2;
    const z = row * (s * 1.5);
    return { x, z };
  },

  worldToHex(x, z) {
    const s = this.hex.size;
    const w = Math.sqrt(3) * s;
    const row = Math.round(z / (s * 1.5));
    const col = Math.round((x - (row % 2) * w / 2) / w);
    return { col, row };
  },

  buildBoard() {
    // Clear any prior board
    for (const h of this.hexes) this.scene.remove(h.group);
    this.hexes = [];
    const cols = this.hex.cols, rows = this.hex.rows;

    // Painted hex top texture (one per faction tint + plain)
    const tops = {
      human: Paint.hexTop('#3a5a3a', '#1a1408'),
      light: Paint.hexTop('#5a5a30', '#1a1408'),
      xeno: Paint.hexTop('#3a2a4a', '#1a0a1a'),
      pirate: Paint.hexTop('#4a3025', '#1a0a05'),
      parallel: Paint.hexTop('#2a3a4a', '#0a0e17'),
      plain: Paint.hexTop('#3a4a3a', '#1a1408'),
    };
    const sideTex = Paint.hexSide(64);
    const topMat = (cv) => new THREE.MeshToonMaterial({ map: new THREE.CanvasTexture(cv), gradientMap: Models._gradient() });
    const sideMat = new THREE.MeshToonMaterial({ map: new THREE.CanvasTexture(sideTex), gradientMap: Models._gradient() });

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const { x, z } = this.hexToWorld(c, r);
        const tint = (c + r) % 7 === 0 ? 'xeno' : (c % 5 === 0 ? 'light' : (r % 4 === 0 ? 'pirate' : (c % 3 === 0 ? 'parallel' : 'plain')));
        const cv = tops[tint] || tops.plain;
        const g = this._makeHexTile(cv, sideMat);
        g.position.set(x, 0, z);
        this.scene.add(g);
        this.hexes.push({ col: c, row: r, x, z, group: g, tower: null, kind: tint });
      }
    }
    // Path: wind through 14 hexes from left (player) to right (enemy)
    this.path = [
      { col: 0, row: 4 },
      { col: 1, row: 4 },
      { col: 2, row: 4 },
      { col: 3, row: 3 },
      { col: 3, row: 2 },
      { col: 4, row: 2 },
      { col: 5, row: 3 },
      { col: 6, row: 4 },
      { col: 7, row: 5 },
      { col: 8, row: 5 },
      { col: 9, row: 4 },
      { col: 10, row: 3 },
      { col: 11, row: 3 },
      { col: 12, row: 4 },
      { col: 13, row: 4 },
    ];
    this.pathIndex.clear();
    this.path.forEach((p, i) => {
      this.pathIndex.set(p.col + ',' + p.row, i);
    });
    // Color the path hexes with a brighter sand/dirt tone (override)
    for (let i = 0; i < this.path.length; i++) {
      const ph = this.hexes.find(h => h.col === this.path[i].col && h.row === this.path[i].row);
      if (!ph) continue;
      const sandCv = Paint.hexTop('#6a5040', '#3a2a1a');
      const oldTop = ph.group.userData.topMesh;
      if (oldTop) {
        oldTop.material = topMat(sandCv);
      }
      ph.kind = 'path';
    }
    // add glowing path-edge markers
    for (let i = 0; i < this.path.length; i++) {
      const ph = this.hexes.find(h => h.col === this.path[i].col && h.row === this.path[i].row);
      if (!ph) continue;
      const marker = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.65, 6),
        new THREE.MeshBasicMaterial({ color: 0x6a8eff, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })
      );
      marker.rotation.x = -Math.PI / 2;
      marker.position.set(ph.x, 0.12, ph.z);
      this.scene.add(marker);
    }

    // Bases (commanders) at endpoints
    this._buildBase(0, 4, 'player');
    this._buildBase(13, 4, 'enemy');

    // Range indicator (hidden until hover)
    this._buildRangeIndicator();
  },

  _makeHexTile(topCv, sideMat) {
    const s = this.hex.size;
    const g = new THREE.Group();
    // top hex prism
    const topGeo = new THREE.CylinderGeometry(s * 0.95, s * 0.95, 0.18, 6);
    const topMat = new THREE.MeshToonMaterial({ map: new THREE.CanvasTexture(topCv), gradientMap: Models._gradient() });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.0;
    g.add(top); g.add(Models.outline(topGeo, 1.02));
    // bottom (jagged rock underside)
    const botGeo = new THREE.ConeGeometry(s * 0.85, this.hex.height + Math.random() * 0.3, 6);
    const bot = new THREE.Mesh(botGeo, sideMat);
    bot.position.y = -this.hex.height / 2;
    bot.rotation.y = Math.PI / 6;
    g.add(bot);
    // outline for bottom (rim)
    g.userData.topMesh = top;
    g.userData.topMat = topMat;
    return g;
  },

  _buildBase(col, row, side) {
    const { x, z } = this.hexToWorld(col, row);
    const isPlayer = side === 'player';
    const faction = Game.state.faction;
    const cmdr = Models.buildCommander(isPlayer ? faction : this._rivalFaction(faction));
    cmdr.position.set(x, 0.18, z);
    if (!isPlayer) {
      // face inward
      cmdr.rotation.y = Math.PI;
      // tint
      cmdr.traverse(o => {
        if (o.material && o.material.color) o.material.color.lerp(new THREE.Color(0x553344), 0.4);
      });
    }
    this.scene.add(cmdr);
    // spawn pad (a glowing ring)
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.2, 0.05, 16),
      new THREE.MeshBasicMaterial({ color: isPlayer ? 0x38e8ff : 0xff2fd6, transparent: true, opacity: 0.4 })
    );
    pad.position.set(x, 0.30, z);
    this.scene.add(pad);
    this.bases[side] = { group: cmdr, x, z, col, row, pad, faction: isPlayer ? faction : this._rivalFaction(faction) };
  },

  _rivalFaction(f) {
    const order = ['human', 'light', 'xeno', 'pirate', 'parallel'];
    return order[(order.indexOf(f) + 2) % order.length];
  },

  _buildRangeIndicator() {
    const g = new THREE.Group();
    g.visible = false;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.5, 2.65, 32),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
    );
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);
    // add a second ring for visual
    const ring2 = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 2.62, 32),
      new THREE.MeshBasicMaterial({ color: 0xff2fd6, side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
    );
    ring2.rotation.x = -Math.PI / 2;
    g.add(ring2);
    this.scene.add(g);
    this.rangeRing = g;
  },

  showRange(hex, range, color = 0xffffff) {
    if (!this.rangeRing) return;
    this.rangeRing.visible = true;
    this.rangeRing.position.set(hex.x, 0.32, hex.z);
    const s = range * Math.sqrt(3); // hex-space approximation
    this.rangeRing.scale.set(s / 2.55, s / 2.55, 1);
    this.rangeRing.children[0].material.color.setHex(color);
  },

  hideRange() {
    if (this.rangeRing) this.rangeRing.visible = false;
  },

  // ───── Projectiles ─────
  spawnProjectile(opts) {
    const { from, to, color, speed, kind, size } = opts;
    const g = new THREE.Group();
    let mesh;
    if (kind === 'beam') {
      const len = from.distanceTo(to);
      const geo = new THREE.CylinderGeometry(0.06, 0.06, len, 6);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
      mesh = new THREE.Mesh(geo, mat);
      // orient from -> to
      const dir = to.clone().sub(from);
      mesh.position.copy(from).addScaledVector(dir, 0.5);
      const up = new THREE.Vector3(0, 1, 0);
      const ndir = dir.clone().normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, ndir);
      mesh.quaternion.copy(q);
      g.add(mesh);
      g.userData.kind = 'beam';
      g.userData.ttl = 0.18;
      g.userData.start = performance.now();
    } else {
      // orb
      const sz = size || 0.10;
      const geo = new THREE.SphereGeometry(sz, 8, 6);
      const mat = new THREE.MeshBasicMaterial({ color });
      mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(from);
      g.add(mesh);
      // glow sprite
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(sz * 2.2, 8, 6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4 })
      );
      g.add(glow);
      g.userData.kind = 'orb';
    }
    g.userData.from = from.clone();
    g.userData.to = to.clone();
    g.userData.speed = speed;
    g.userData.life = 0;
    g.userData.mesh = mesh;
    g.userData.color = color;
    g.userData.size = size || 0.10;
    this.scene.add(g);
    this.projectiles.push(g);
    return g;
  },

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.userData.life += dt;
      if (p.userData.kind === 'beam') {
        if (p.userData.life > p.userData.ttl) {
          this.scene.remove(p); this.projectiles.splice(i, 1);
        } else {
          p.userData.mesh.material.opacity = 1.0 - p.userData.life / p.userData.ttl;
        }
      } else {
        const t = Math.min(1, p.userData.life * p.userData.speed);
        p.userData.mesh.position.lerpVectors(p.userData.from, p.userData.to, t);
        // arc
        const arc = 0.6 * Math.sin(t * Math.PI);
        p.userData.mesh.position.y += arc;
        if (t >= 1) {
          this.scene.remove(p); this.projectiles.splice(i, 1);
        }
      }
    }
  },

  // ───── Particles (death, hit) ─────
  spawnBurst(pos, color, count = 14, size = 0.10) {
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      const sz = size * (0.5 + Math.random() * 1.0);
      const geo = new THREE.SphereGeometry(sz, 4, 3);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      g.add(m);
      const vx = (Math.random() - 0.5) * 4;
      const vy = 1.5 + Math.random() * 2.5;
      const vz = (Math.random() - 0.5) * 4;
      g.userData.vel = new THREE.Vector3(vx, vy, vz);
      g.userData.life = 0;
      g.userData.ttl = 0.6 + Math.random() * 0.4;
      g.userData.mesh = m;
      this.scene.add(g);
      this.particles.push(g);
    }
  },

  spawnDeathFog(pos, color) {
    // a slow-rising puff that lasts 1.5s
    const cv = Paint.bokeh({ w: 64, h: 64, seed: Math.random() * 1000, c1: '#ffffff', c2: '#000000', dabs: 8, blur: 4 });
    const tex = new THREE.CanvasTexture(cv);
    const mat = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: 0.8 });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.4, 1.4, 1.4);
    sp.position.copy(pos); sp.position.y += 0.4;
    sp.userData.life = 0;
    sp.userData.ttl = 1.4;
    sp.userData.kind = 'fog';
    this.scene.add(sp);
    this.particles.push(sp);
  },

  spawnSpawnBurst(pos, color) {
    // vertical column of light
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const sz = 0.06 + Math.random() * 0.10;
      const geo = new THREE.SphereGeometry(sz, 4, 3);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      g.add(m);
      g.userData.vel = new THREE.Vector3((Math.random() - 0.5) * 1.2, 0.5 + Math.random() * 1.2, (Math.random() - 0.5) * 1.2);
      g.userData.life = 0;
      g.userData.ttl = 0.5;
      g.userData.mesh = m;
      this.scene.add(g);
      this.particles.push(g);
    }
  },

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.userData.life += dt;
      const t = p.userData.life / (p.userData.ttl || 1);
      if (p.userData.kind === 'fog') {
        p.position.y += dt * 0.6;
        const sc = 1.0 + t * 1.4;
        p.scale.set(sc, sc, sc);
        p.material.opacity = 0.8 * (1 - t);
        if (t >= 1) { this.scene.remove(p); this.particles.splice(i, 1); }
      } else if (p.userData.kind === 'flash') {
        const sc = 1.0 + t * 1.5;
        p.scale.set(sc, sc, sc);
        p.material.opacity = 0.9 * (1 - t);
        if (t >= 1) { this.scene.remove(p); this.particles.splice(i, 1); }
      } else {
        p.userData.mesh.position.x += p.userData.vel.x * dt;
        p.userData.mesh.position.y += p.userData.vel.y * dt;
        p.userData.mesh.position.z += p.userData.vel.z * dt;
        p.userData.vel.y -= 4.5 * dt; // gravity
        p.userData.mesh.material.opacity = 1 - t;
        if (t >= 1) { this.scene.remove(p); this.particles.splice(i, 1); }
      }
    }
  },

  // ───── Camera control ─────
  setCameraTarget(x, z) {
    this.cameraTarget.set(x, 0, z);
  },

  updateCamera(dt, time) {
    // gentle drift
    this._camDrift += dt * 0.5;
    const driftX = Math.sin(this._camDrift * 0.5) * 0.3;
    const driftZ = Math.cos(this._camDrift * 0.4) * 0.3;
    // mouse parallax
    let mx = 0, mz = 0;
    if (Game.mouse) {
      mx = (Game.mouse.x - 0.5) * 2;
      mz = (Game.mouse.y - 0.5) * 2;
    }
    const px = mx * 1.0;
    const pz = mz * 0.6;
    this.camera.position.set(
      this.cameraTarget.x + driftX + px,
      7 + Math.sin(this._camDrift * 0.2) * 0.2,
      this.cameraTarget.z + 9 + driftZ + pz
    );
    this.camera.lookAt(this.cameraTarget);
  },

  updateSky(dt) {
    if (this.skyTex) this.skyTex.offset.y += dt * 0.002;
    if (this.sky) this.sky.rotation.y += dt * 0.005;
    // planets orbit slowly
    for (const p of this.planets) {
      p.userData.orbit.phase += p.userData.orbit.speed * dt * 60;
      p.rotation.y = p.userData.orbit.phase;
    }
  },

  render() {
    this.renderer.render(this.scene, this.camera);
  },
});

})();
