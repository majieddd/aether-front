/* Cosmic Conquest — Aether Front
   game.js — gameplay core.
   - Path traversal
   - Unit spawning, moving, dying
   - Tower placement, targeting, firing
   - Wave manager
   - HUD updates
   - Win/lose conditions
*/
(() => {
'use strict';

// Public game data accessor
const GameData = (window.GameData = {
  // Tower data, sourced from Factions.towers at runtime
  towers: null,
  factionUnits: null,
  init() {
    // each faction gets 3 towers keyed by id; we use a flat map for placement lookup
    this.towers = {};
    this.factionUnits = Factions.units;
    for (const f of Factions.list) {
      const tw = Factions.towers[f];
      for (const id in tw) this.towers[id] = { ...tw[id], id, faction: f };
    }
    window.GameData = this;
  },
});

const Game = (window.Game = {
  state: null,
  mouse: { x: 0.5, y: 0.5 },
  running: false,
  paused: false,
  speed: 1,
  lastT: 0,
  accumulator: 0,
  fixedDt: 1 / 60,
  units: [],
  towers: [],
  spawnQueue: [],
  selectedTower: null,
  selectedFaction: 'human',
  hoverHex: null,
  pickHex: null,
  fps: 60,
  fpsT: 0,
  fpsCounter: 0,
  abilityCooldowns: [0, 0],
  energy: 100,
  maxEnergy: 100,
  gold: 150,
  lives: 20,
  wave: 0,
  killed: 0,
  phase: 'build',  // build | wave | won | lost
  waveTimer: 0,
  spawnTimer: 0,
  waveEndTimer: 0,
  buildTimer: 22,
  buildTimerMax: 22,
  lastTowerFireT: [0, 0, 0, 0, 0],

  // ───── Reset / Init ─────
  init() {
    GameData.init();
    this.selectedFaction = 'human';
  },

  // ───── Title screen → game ─────
  startGame(faction) {
    this.selectedFaction = faction;
    this.state = { faction };
    this.reset();
    document.getElementById('title').style.display = 'none';
    document.getElementById('hud').classList.add('live');
    Scene.buildBoard();
    this.spawnCmdPortrait();
    this.renderSidebar();
    this.lastT = performance.now();
    this.running = true;
    this.phase = 'build';
    this.buildTimer = 22;
    this.updateHUD();
    this.showMsg(`WAVE 1 IN ${Math.ceil(this.buildTimer)}S`, 'magenta');
  },

  reset() {
    // remove old units, towers, particles, projectiles
    for (const u of this.units) Scene.scene.remove(u.group);
    for (const t of this.towers) Scene.scene.remove(t.group);
    for (const p of Scene.projectiles) Scene.scene.remove(p);
    for (const p of Scene.particles) Scene.scene.remove(p);
    this.units = []; this.towers = []; Scene.projectiles = []; Scene.particles = [];
    this.gold = 150; this.lives = 20; this.energy = 100; this.maxEnergy = 100;
    this.wave = 0; this.killed = 0; this.phase = 'build';
    this.selectedTower = null; this.hoverHex = null;
    this.abilityCooldowns = [0, 0];
  },

  // ───── Back to title ─────
  backToTitle() {
    this.running = false;
    this.reset();
    document.getElementById('hud').classList.remove('live');
    document.getElementById('endscreen').classList.remove('live');
    document.getElementById('title').style.display = 'flex';
    // remove all scene contents
    while (Scene.scene.children.length > 0) Scene.scene.remove(Scene.scene.children[0]);
    Scene._buildSky();
  },

  // ───── Sidebar / HUD ─────
  renderSidebar() {
    const f = this.selectedFaction;
    document.documentElement.style.setProperty('--fc', Factions.palette[f].main);
    document.getElementById('tb-fac').textContent = Factions.palette[f].name;
    // commander card
    document.getElementById('cname').textContent = Factions.commander[f].name;
    document.getElementById('cfac').textContent = Factions.commander[f].role;
    const cv = document.getElementById('cport-cv');
    const portrait = Paint.commanderPortrait(f, 128);
    cv.width = 128; cv.height = 128;
    cv.getContext('2d').drawImage(portrait, 0, 0);
    // abilities
    const abilRow = document.getElementById('abil-row');
    abilRow.innerHTML = '';
    Factions.abilities[f].forEach((a, i) => {
      const btn = document.createElement('button');
      btn.className = 'abil';
      btn.style.setProperty('--c', Factions.palette[f].main);
      btn.innerHTML = `<span class="aico" style="background:${Factions.palette[f].main}22;color:${Factions.palette[f].main}">${i === 0 ? 'Q' : 'E'}</span><b style="color:var(--ink)">${a.name}</b><br>${a.desc}<span class="abar" id="abar-${i}"></span>`;
      btn.addEventListener('click', () => this.castAbility(i));
      btn.addEventListener('mouseenter', () => AudioA.hover());
      abilRow.appendChild(btn);
    });
    // tower cards
    const grid = document.getElementById('tower-grid');
    grid.innerHTML = '';
    const tlist = Factions.towers[f];
    Object.entries(tlist).forEach(([id, t]) => {
      const card = document.createElement('button');
      card.className = 'tcard';
      card.style.setProperty('--c', Factions.palette[f].main);
      card.dataset.t = id;
      card.innerHTML = `
        <div class="tname">${t.name}</div>
        <div class="tmeta"><span class="tcost">${t.cost}g</span><span class="trole">${t.role}</span></div>
        <div class="tbody">${t.lore}</div>
        <div class="tcanvas"><canvas width="80" height="80"></canvas></div>`;
      card.addEventListener('click', () => { this.selectTower(id); AudioA.click(); });
      card.addEventListener('mouseenter', () => AudioA.hover());
      grid.appendChild(card);
      const cnv = card.querySelector('canvas');
      cnv.getContext('2d').drawImage(Paint.towerPortrait(id, 80), 0, 0);
    });
    this.updateHUD();
  },

  spawnCmdPortrait() {
    // already done in sidebar
  },

  selectTower(id) {
    this.selectedTower = id;
    document.querySelectorAll('.tcard').forEach(c => {
      c.setAttribute('aria-pressed', String(c.dataset.t === id));
    });
    if (this.hoverHex) {
      const t = GameData.towers[id];
      Scene.showRange(this.hoverHex, t.range, new THREE.Color(Factions.palette[this.selectedFaction].main).getHex());
    }
    this.updateHint();
  },

  updateHint() {
    const hint = document.getElementById('hint');
    if (this.selectedTower) {
      const t = GameData.towers[this.selectedTower];
      hint.innerHTML = `<b>${t.name}</b> armed. <b>${t.cost}g</b>. Click any non-path hex to deploy.`;
    } else {
      hint.innerHTML = `<b>Pick a tower</b> on the right, then click an empty hex to deploy.`;
    }
  },

  updateHUD() {
    document.getElementById('s-wave').textContent = (this.wave >= 10 ? 10 : this.wave) + '/10';
    document.getElementById('s-lives').textContent = this.lives;
    document.getElementById('s-gold').textContent = Math.floor(this.gold);
    document.getElementById('s-energy').textContent = Math.floor(this.energy);
    document.getElementById('s-killed').textContent = this.killed;
    const fill = document.getElementById('w-fill');
    const t = this.phase === 'build' ? 1 - (this.buildTimer / this.buildTimerMax)
              : this.phase === 'wave' ? Math.min(1, this.waveTimer / Factions.waves[this.wave].length)
              : 1;
    fill.style.width = (t * 100) + '%';
    const wname = document.getElementById('w-name');
    const wnum = document.getElementById('w-num');
    const btn = document.getElementById('btn-wave');
    if (this.phase === 'build') {
      wnum.textContent = this.wave + 1;
      wname.textContent = 'BUILD PHASE';
      btn.textContent = this.wave >= 10 ? 'ALL WAVES' : `START WAVE ${this.wave + 1}`;
      btn.disabled = this.wave >= 10;
    } else if (this.phase === 'wave') {
      wnum.textContent = this.wave + 1;
      wname.textContent = 'WAVE IN PROGRESS';
      btn.textContent = `WAVE ${this.wave + 1} RUNNING`;
      btn.disabled = true;
    } else if (this.phase === 'won') {
      wnum.textContent = 10; wname.textContent = 'VICTORIOUS';
      btn.textContent = 'ALL WAVES HELD'; btn.disabled = true;
    } else if (this.phase === 'lost') {
      wnum.textContent = this.wave + 1; wname.textContent = 'LANE BROKEN';
      btn.textContent = 'LANE BROKEN'; btn.disabled = true;
    }
    // disable tower cards if not enough gold
    document.querySelectorAll('.tcard').forEach(c => {
      const t = GameData.towers[c.dataset.t];
      c.dataset.disabled = String(this.gold < t.cost);
    });
    // ability cooldowns
    Factions.abilities[this.selectedFaction].forEach((a, i) => {
      const bar = document.getElementById(`abar-${i}`);
      if (bar) {
        const cd = this.abilityCooldowns[i];
        bar.style.width = (cd > 0 ? (1 - cd / a.cd) * 100 : 100) + '%';
      }
    });
  },

  // ───── Placement ─────
  tryPlaceTower(hex) {
    if (!this.selectedTower) return;
    if (hex.kind === 'path') {
      this.showMsg('CANNOT BUILD ON THE LANE', 'fail');
      return;
    }
    if (hex.tower) {
      this.showMsg('HEX ALREADY OCCUPIED', 'fail');
      return;
    }
    const t = GameData.towers[this.selectedTower];
    if (this.gold < t.cost) {
      this.showMsg('INSUFFICIENT GOLD', 'fail');
      return;
    }
    this.gold -= t.cost;
    const model = Models.buildTower(this.selectedTower);
    // scale up tower for visibility
    model.scale.set(1.4, 1.4, 1.4);
    model.position.set(hex.x, 0.18, hex.z);
    Scene.scene.add(model);
    const tower = {
      id: this.selectedTower,
      def: t,
      group: model,
      turret: model.userData.turret,
      hex, x: hex.x, z: hex.z,
      target: null,
      cooldown: 0,
      kind: this.selectedTower,
    };
    this.towers.push(tower);
    hex.tower = tower;
    // place sound
    AudioA.place();
    AudioA.setIntensity(Math.min(1, this.towers.length / 8));
    this.showMsg(`${t.name} DEPLOYED`, 'pass');
    this.updateHUD();
  },

  // ───── Spawning ─────
  startWave() {
    if (this.phase === 'wave' || this.phase === 'won') return;
    this.wave++;
    this.phase = 'wave';
    const wd = Factions.waves[this.wave - 1];
    this.spawnQueue = [];
    for (const grp of wd.spawn) {
      let t = grp.delay;
      for (let i = 0; i < grp.count; i++) {
        this.spawnQueue.push({ type: grp.type, at: t });
        t += grp.gap;
      }
    }
    this.spawnTimer = 0;
    this.waveTimer = 0;
    AudioA.waveStart();
    this.showMsg(`WAVE ${this.wave} INCOMING`, 'magenta');
    this.updateHUD();
  },

  spawnUnit(type) {
    const startIdx = 0;
    const start = Scene.path[0];
    const { x, z } = Scene.hexToWorld(start.col, start.row);
    const faction = this._rivalFaction(this.selectedFaction);
    // Map generic wave tiers to rival faction's actual unit ids
    const tierMap = {
      human:    ['trooper', 'marine', 'mech', 'heavy'],
      light:    ['pleiad', 'arctur', 'mantid', 'seraph'],
      xeno:     ['brood', 'stalk', 'hulk', 'wyrm'],
      pirate:   ['raider', 'gunner', 'brute', 'capt'],
      parallel: ['frame', 'sentinel', 'warden', 'omega'],
    };
    const tier = { trooper:0, marine:1, mech:2, heavy:3,
                   pleiad:0, arctur:1, mantid:2, seraph:3,
                   brood:0, stalk:1, hulk:2, wyrm:3,
                   raider:0, gunner:1, brute:2, capt:3,
                   frame:0, sentinel:1, warden:2, omega:3 }[type] ?? 0;
    const rivalUnitId = tierMap[faction][tier];
    const udef = Factions.units[faction][rivalUnitId];
    if (!udef) { console.warn('no unit def', type, faction); return; }
    const group = Models.buildUnit(faction, rivalUnitId);
    group.position.set(x, 0.18, z);
    // face forward
    const next = Scene.hexToWorld(Scene.path[1].col, Scene.path[1].row);
    group.lookAt(next.x, 0.18, next.z);
    // tint with faction palette
    const p = Factions.palette[faction];
    // tweak emissive on certain parts
    Scene.scene.add(group);
    group.scale.set(1.5, 1.5, 1.5);
    const u = {
      type, def: udef, group,
      x, z, hex: start,
      pathIdx: 0,
      progress: 0, // 0..1 between this path hex and the next
      hp: udef.hp, maxHp: udef.hp, armor: udef.armor,
      speed: udef.speed,
      gold: udef.gold,
      faction,
      animT: 0,
      attackCd: 0,
      alive: true,
      target: null,
      size: type === 'brood' || type === 'frame' ? 0.8 : type === 'wyrm' || type === 'omega' || type === 'seraph' ? 1.2 : 1.0,
    };
    this.units.push(u);
    // spawn burst
    Scene.spawnSpawnBurst(new THREE.Vector3(x, 0.6, z), new THREE.Color(p.main).getHex());
    AudioA.setIntensity(Math.min(1, this.units.length / 12));
  },

  _rivalFaction(f) {
    const order = ['human', 'light', 'xeno', 'pirate', 'parallel'];
    return order[(order.indexOf(f) + 2) % order.length];
  },

  // ───── Main loop ─────
  loop(now) {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.lastT) / 1000) * this.speed;
    this.lastT = now;
    this.accumulator += dt;
    while (this.accumulator >= this.fixedDt) {
      this.tick(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }
    Scene.updateCamera(dt, now / 1000);
    Scene.updateSky(dt);
    Scene.updateProjectiles(dt);
    Scene.updateParticles(dt);
    this.animateUnits(dt);
    Scene.render();
    // FPS
    this.fpsT += dt; this.fpsCounter++;
    if (this.fpsT >= 0.5) {
      this.fps = Math.round(this.fpsCounter / this.fpsT);
      this.fpsT = 0; this.fpsCounter = 0;
      const sFps = document.getElementById('s-fps');
      if (sFps) sFps.textContent = this.fps;
      document.getElementById('readout').innerHTML =
        `<b>Towers</b> ${this.towers.length} deployed<br>` +
        `<b>Units</b> ${this.units.length} in field<br>` +
        `<b>Threat</b> ${this.units.length > 8 ? 'critical' : this.units.length > 4 ? 'elevated' : 'nominal'}<br>` +
        `<b>Render</b> <span class="hi">${this.fps}</span> fps`;
    }
    requestAnimationFrame(t => this.loop(t));
  },

  tick(dt) {
    if (this.paused) return;
    // cooldown timers
    for (let i = 0; i < 2; i++) if (this.abilityCooldowns[i] > 0) this.abilityCooldowns[i] -= dt;
    if (this.phase === 'build') {
      this.buildTimer -= dt;
      // passive income
      this.gold += dt * 2;
      if (this.buildTimer <= 0) {
        this.startWave();
      }
    } else if (this.phase === 'wave') {
      this.waveTimer += dt;
      // spawn
      this.spawnTimer += dt;
      while (this.spawnQueue.length && this.spawnQueue[0].at <= this.spawnTimer) {
        const sp = this.spawnQueue.shift();
        this.spawnUnit(sp.type);
      }
      // check wave end
      if (this.spawnQueue.length === 0 && this.units.length === 0) {
        this.phase = 'build';
        if (this.wave >= 10) {
          this.endGame(true);
        } else {
          this.waveEndTimer = 0;
          this.buildTimer = 15;
          this.showMsg(`WAVE ${this.wave} HELD`, 'pass');
          this.updateHUD();
        }
      }
    }

    // move units
    for (const u of this.units) if (u.alive) this.moveUnit(u, dt);
    // target + fire towers
    for (const t of this.towers) this.tickTower(t, dt);

    // abilities tick
    this.abilityTick(dt);
  },

  moveUnit(u, dt) {
    if (!u.alive) return;
    if (u.pathIdx >= Scene.path.length - 1) {
      // reach end
      this.loseLife();
      this.killUnit(u, true);
      return;
    }
    const fromHex = Scene.path[u.pathIdx];
    const toHex = Scene.path[u.pathIdx + 1];
    const from = Scene.hexToWorld(fromHex.col, fromHex.row);
    const to = Scene.hexToWorld(toHex.col, toHex.row);
    const dx = to.x - from.x, dz = to.z - from.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    // base speed depends on faction and unit
    const spd = u.def.speed * 1.4; // unit per second
    u.progress += (spd * dt) / dist;
    if (u.progress >= 1) {
      u.progress = 0;
      u.pathIdx++;
      u.hex = toHex;
    }
    const t = u.progress;
    u.x = from.x + dx * t;
    u.z = from.z + dz * t;
    u.group.position.x = u.x;
    u.group.position.z = u.z;
    // face direction
    const lookX = from.x + dx * Math.min(1, t + 0.05);
    const lookZ = from.z + dz * Math.min(1, t + 0.05);
    u.group.lookAt(lookX, 0.18, lookZ);
    // anim
    u.animT += dt * spd * 4;
  },

  // ───── Tower firing ─────
  tickTower(t, dt) {
    if (t.cooldown > 0) t.cooldown -= dt;
    // acquire target — closest enemy in range
    if (!t.target || !t.target.alive || this._dist(t, t.target) > t.def.range * 1.5) {
      t.target = this._findTarget(t);
    }
    if (t.target) {
      // rotate turret toward target
      const dx = t.target.x - t.x, dz = t.target.z - t.z;
      const ang = Math.atan2(dx, dz);
      if (t.turret) {
        // smooth rotation
        const cur = t.turret.rotation.y;
        let delta = ang - cur;
        while (delta > Math.PI) delta -= 2 * Math.PI;
        while (delta < -Math.PI) delta += 2 * Math.PI;
        t.turret.rotation.y += delta * Math.min(1, dt * 8);
      }
      if (t.cooldown <= 0) {
        this.fireTower(t, t.target);
        t.cooldown = t.def.rate;
      }
    }
  },

  _dist(t, u) {
    const dx = t.x - u.x, dz = t.z - u.z;
    return Math.sqrt(dx * dx + dz * dz);
  },

  _findTarget(t) {
    let best = null, bd = t.def.range * 1.5;
    for (const u of this.units) {
      if (!u.alive) continue;
      const d = this._dist(t, u);
      if (d < bd) { best = u; bd = d; }
    }
    return best;
  },

  fireTower(t, u) {
    const from = new THREE.Vector3(t.x, 0.8, t.z);
    const to = new THREE.Vector3(u.x, 0.5, u.z);
    const color = new THREE.Color(Factions.palette[this.selectedFaction].main).getHex();
    if (t.id === 'beam' || t.id === 'lance') {
      // continuous beam visual
      Scene.spawnProjectile({ from, to, color, kind: 'beam', speed: 50 });
      AudioA.beam(this.selectedFaction);
    } else if (t.id === 'mortar' || t.id === 'cannon') {
      // big orb + heavy hit
      Scene.spawnProjectile({ from, to, color, kind: 'orb', speed: 6, size: 0.22 });
      AudioA.heavyShot(this.selectedFaction);
    } else {
      Scene.spawnProjectile({ from, to, color, kind: 'orb', speed: 10, size: 0.16 });
      AudioA.shot(t.def.id, this.selectedFaction);
    }
    // Muzzle flash at the tower turret
    this.spawnMuzzleFlash(t, color);
    // damage applied at hit (we'll check projectile collision in updateProjectiles — but for simplicity, apply on fire)
    this.applyDamage(t, u);
  },

  spawnMuzzleFlash(t, color) {
    const turret = t.turret;
    if (!turret) return;
    // place flash in world space at turret tip
    const worldPos = new THREE.Vector3();
    turret.getWorldPosition(worldPos);
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })
    );
    flash.position.copy(worldPos);
    flash.position.y += 0.6;
    Scene.scene.add(flash);
    flash.userData = { life: 0, ttl: 0.15, kind: 'flash' };
    Scene.particles.push(flash);
  },

  applyDamage(t, u) {
    let dmg = t.def.dmg;
    if (u.def.armor) dmg = Math.max(1, dmg - u.def.armor * 0.3);
    u.hp -= dmg;
    if (u.hp <= 0 && u.alive) {
      this.killUnit(u, false);
    } else {
      // small hit feedback
      AudioA.hit(u.faction);
      Scene.spawnBurst(new THREE.Vector3(u.x, 0.5, u.z), 0xffffff, 4, 0.06);
    }
  },

  killUnit(u, reachedEnd) {
    if (!u.alive) return;
    u.alive = false;
    if (!reachedEnd) {
      this.gold += u.def.gold;
      this.killed++;
      AudioA.death(u.faction);
      Scene.spawnDeathFog(new THREE.Vector3(u.x, 0.4, u.z), new THREE.Color(Factions.palette[u.faction].main).getHex());
      Scene.spawnBurst(new THREE.Vector3(u.x, 0.5, u.z), new THREE.Color(Factions.palette[u.faction].light).getHex(), 16, 0.10);
    }
    // remove from scene (after a fade — keep simple: instant)
    setTimeout(() => { Scene.scene.remove(u.group); }, 100);
    const idx = this.units.indexOf(u);
    if (idx >= 0) this.units.splice(idx, 1);
  },

  loseLife() {
    this.lives--;
    AudioA.hit('human');
    this.updateHUD();
    if (this.lives <= 0) this.endGame(false);
  },

  // ───── Abilities ─────
  castAbility(idx) {
    const f = this.selectedFaction;
    const ab = Factions.abilities[f][idx];
    if (!ab) return;
    if (this.abilityCooldowns[idx] > 0) return;
    if (this.energy < ab.cost) { this.showMsg('NOT ENOUGH ENERGY', 'fail'); return; }
    this.energy -= ab.cost;
    this.abilityCooldowns[idx] = ab.cd;
    AudioA.ability();
    // Effects
    if (idx === 0) {
      // offensive: damage all in field
      for (const u of this.units) {
        if (u.alive) {
          u.hp -= 40;
          if (u.hp <= 0) this.killUnit(u, false);
          else Scene.spawnBurst(new THREE.Vector3(u.x, 0.5, u.z), 0xff2fd6, 6, 0.10);
        }
      }
      this.showMsg('ABILITY: ' + ab.name.toUpperCase(), 'magenta');
    } else {
      // defensive: small heal/invuln to all towers (gain gold/energy)
      this.gold += 30; this.energy = Math.min(this.maxEnergy, this.energy + 30);
      this.showMsg('ABILITY: ' + ab.name.toUpperCase(), 'magenta');
    }
    this.updateHUD();
  },

  abilityTick(dt) {
    // passive energy regen
    this.energy = Math.min(this.maxEnergy, this.energy + dt * 2);
    this.updateHUD();
  },

  // ───── End ─────
  endGame(won) {
    this.phase = won ? 'won' : 'lost';
    this.running = false;
    setTimeout(() => {
      const e = document.getElementById('endscreen');
      const card = document.getElementById('endcard');
      card.classList.remove('win', 'lose');
      card.classList.add(won ? 'win' : 'lose');
      document.getElementById('end-eye').textContent = won ? 'CAMPAIGN COMPLETE' : 'CAMPAIGN FAILED';
      document.getElementById('end-h').textContent = won ? 'VICTORY' : 'DEFEAT';
      document.getElementById('end-blurb').textContent = won
        ? 'The front held. The stars remember your command.'
        : 'The lane broke. The rival presses onward.';
      document.getElementById('end-stats').innerHTML = `
        <div>Wave held<b>${this.wave}/10</b></div>
        <div>Lives left<b>${this.lives}</b></div>
        <div>Enemies killed<b>${this.killed}</b></div>
        <div>Towers built<b>${this.towers.length}</b></div>`;
      e.classList.add('live');
      if (won) AudioA.win(); else AudioA.lose();
    }, 600);
  },

  showMsg(text, color) {
    const el = document.createElement('div');
    el.className = 'float-msg';
    el.textContent = text;
    el.style.color = color === 'fail' ? '#f87171' : color === 'pass' ? '#4ade80' : '#fff';
    el.style.textShadow = '0 0 20px ' + el.style.color + ', 0 0 8px #000';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1700);
  },

  // ───── Animation helpers ─────
  animateUnits(dt) {
    for (const u of this.units) {
      if (!u.alive) continue;
      const b = u.group.userData.bones;
      if (!b) continue;
      const t = u.animT;
      // leg swing
      if (b.legL) b.legL.rotation.x = Math.sin(t) * 0.5;
      if (b.legR) b.legR.rotation.x = -Math.sin(t) * 0.5;
      if (b.armL) b.armL.rotation.x = -Math.sin(t) * 0.4;
      if (b.armR) b.armR.rotation.x = Math.sin(t) * 0.4;
      if (b.wingL) b.wingL.rotation.z = 0.20 + Math.sin(t * 2) * 0.15;
      if (b.wingR) b.wingR.rotation.z = -0.20 - Math.sin(t * 2) * 0.15;
      if (b.head) b.head.rotation.y = Math.sin(t * 0.5) * 0.3;
      // bob: parent group up/down
      u.group.position.y = 0.18 + Math.sin(t * 2) * 0.04;
    }
  },

  // ───── Mouse interaction ─────
  bindInputs(canvas) {
    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      this.mouse.x = px; this.mouse.y = py;
      // raycast to board plane
      this._updateHover(px, py);
    });
    canvas.addEventListener('pointerleave', () => {
      this.hoverHex = null;
      Scene.hideRange();
    });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      this._handleClick(px, py);
    });
  },

  _updateHover(px, py) {
    // project ray to y=0 plane
    const ndc = new THREE.Vector2(px * 2 - 1, -(py * 2 - 1));
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, Scene.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, hit)) {
      const hex = Scene.hexes.find(h => Math.abs(h.x - hit.x) < 0.6 && Math.abs(h.z - hit.z) < 0.6);
      // better: use worldToHex
      const wh = Scene.worldToHex(hit.x, hit.z);
      const real = Scene.hexes.find(h => h.col === wh.col && h.row === wh.row);
      this.hoverHex = real;
      if (real && this.selectedTower) {
        const t = GameData.towers[this.selectedTower];
        Scene.showRange(real, t.range, new THREE.Color(Factions.palette[this.selectedFaction].main).getHex());
      } else {
        Scene.hideRange();
      }
    } else {
      this.hoverHex = null;
      Scene.hideRange();
    }
  },

  _handleClick(px, py) {
    if (!this.running) return;
    if (this.hoverHex && this.selectedTower) {
      this.tryPlaceTower(this.hoverHex);
    } else if (this.hoverHex && this.hoverHex.tower) {
      // inspect
      this.showMsg(`${this.hoverHex.tower.def.name} · DMG ${this.hoverHex.tower.def.dmg} · RNG ${this.hoverHex.tower.def.range}`, 'magenta');
    }
  },
});

})();
