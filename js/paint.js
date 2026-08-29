/* Cosmic Conquest — Aether Front
   paint.js — procedural Canvas2D painter.
   The "wet oil painting" feel:
   - Painted backgrounds: noise-warped gradients with subtle paint dabs
   - Bokeh: stacked radial soft brushes
   - Ink-textured tiles: small perlin-like noise stamped onto surfaces
   - Faction crests: monochrome engraved emblem
   - Portraits: stylized silhouette with faction color blocks
*/
(() => {
'use strict';

const Paint = (window.Paint = {
  cache: new Map(),

  // deterministic seeded random
  rng(seed) {
    let s = (seed | 0) || 1;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  },

  // Soft brush bokeh: 4-12 radial soft circles, all blurred
  bokeh(opts = {}) {
    const w = opts.w || 256, h = opts.h || 256;
    const key = 'bokeh:' + JSON.stringify(opts);
    if (this.cache.has(key)) return this.cache.get(key);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const r = this.rng(opts.seed || 7);
    // base
    const grd = ctx.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, opts.c1 || '#1a1442');
    grd.addColorStop(1, opts.c2 || '#0a0e17');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
    // paint dabs
    const n = (opts.dabs || 8) | 0;
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 80;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const a = 0.06 + r() * 0.12;
      rg.addColorStop(0, `rgba(${opts.cr || '255,255,255'},${a})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // specks
    for (let i = 0; i < (opts.specks || 12); i++) {
      const x = r() * w, y = r() * h, s = 0.4 + r() * 1.4;
      ctx.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.5})`;
      ctx.fillRect(x, y, s, s);
    }
    // soft blur via filter
    if (opts.blur !== false) {
      const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h;
      const c2 = cv2.getContext('2d');
      c2.filter = 'blur(' + (opts.blur || 1) + 'px)';
      c2.drawImage(cv, 0, 0);
      this.cache.set(key, cv2);
      return cv2;
    }
    this.cache.set(key, cv);
    return cv;
  },

  // Painted nebula backdrop: noise-warped deep gradient
  nebula(seed = 13) {
    const w = 1024, h = 1024;
    const key = 'nebula:' + seed;
    if (this.cache.has(key)) return this.cache.get(key);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    const r = this.rng(seed);

    // deep base
    const grd = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.8);
    grd.addColorStop(0, '#1a1442');
    grd.addColorStop(0.5, '#0a0e1f');
    grd.addColorStop(1, '#02030a');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);

    // nebula clouds
    const clouds = [
      { x: 0.2, y: 0.3, c: '255,47,214', s: 380 },
      { x: 0.8, y: 0.2, c: '56,232,255', s: 320 },
      { x: 0.5, y: 0.8, c: '168,85,247', s: 360 },
      { x: 0.3, y: 0.7, c: '251,191,36', s: 240 },
      { x: 0.7, y: 0.6, c: '94,234,212', s: 260 },
      { x: 0.15, y: 0.5, c: '239,68,68', s: 180 },
    ];
    for (const c of clouds) {
      const cx = c.x * w + (r() - 0.5) * 200;
      const cy = c.y * h + (r() - 0.5) * 200;
      const rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, c.s);
      rg.addColorStop(0, `rgba(${c.c},0.18)`);
      rg.addColorStop(0.4, `rgba(${c.c},0.08)`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(cx - c.s, cy - c.s, c.s * 2, c.s * 2);
    }
    // star field
    for (let i = 0; i < 500; i++) {
      const x = r() * w, y = r() * h, s = 0.5 + r() * 1.5;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`;
      ctx.fillRect(x, y, s, s);
    }
    // soft blur to blend nebula clouds
    const cv2 = document.createElement('canvas'); cv2.width = w; cv2.height = h;
    const c2 = cv2.getContext('2d');
    c2.filter = 'blur(2.5px)';
    c2.drawImage(cv, 0, 0);
    this.cache.set(key, cv2);
    return cv2;
  },

  // Perlin-ish noise for terrain
  noise2D(w, h, scale, seed) {
    const r = this.rng(seed);
    const data = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // stack of sines for pseudo-perlin
        let v = 0;
        for (let o = 1; o < 4; o++) {
          v += Math.sin((x * 0.07 + r() * 6.28) * o) * Math.cos((y * 0.07 + r() * 6.28) * o) * (1 / o);
        }
        data[y * w + x] = (v + 0.6) / 1.2;
      }
    }
    return data;
  },

  // Faction crest: monochrome engraved emblem on void
  crest(faction, size = 128) {
    const key = 'crest:' + faction + ':' + size;
    if (this.cache.has(key)) return this.cache.get(key);
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    const color = Factions.palette[faction].main;
    const r = this.rng(faction.length * 31);
    ctx.fillStyle = '#07091a'; ctx.fillRect(0, 0, size, size);

    // outer ring
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.45, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2); ctx.stroke();
    // inner geometry — 8-petal rose
    const cx = size / 2, cy = size / 2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px = cx + Math.cos(a) * size * 0.32;
      const py = cy + Math.sin(a) * size * 0.32;
      const px2 = cx + Math.cos(a + Math.PI / 8) * size * 0.18;
      const py2 = cy + Math.sin(a + Math.PI / 8) * size * 0.18;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
    // center medallion
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.12, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    // faction-specific mark
    ctx.fillStyle = '#07091a';
    ctx.font = `bold ${Math.floor(size * 0.14)}px var(--f-head), sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sym = ({ human: 'H', light: 'L', xeno: 'X', pirate: 'P', parallel: 'M' })[faction];
    ctx.fillText(sym, cx, cy);
    // corner flourishes
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = cx + Math.cos(a) * size * 0.36;
      const py = cy + Math.sin(a) * size * 0.36;
      ctx.beginPath(); ctx.arc(px, py, size * 0.025, 0, Math.PI * 2);
      ctx.fillStyle = color; ctx.fill();
    }
    this.cache.set(key, cv);
    return cv;
  },

  // Painted hex landmass texture (for floating islands)
  hexTop(grass = '#3a5a3a', dirt = '#1a1408', size = 128) {
    const key = 'hexTop:' + grass + ':' + size;
    if (this.cache.has(key)) return this.cache.get(key);
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    const r = this.rng(Math.floor(Math.random() * 9999));
    // grass base
    ctx.fillStyle = grass; ctx.fillRect(0, 0, size, size);
    // paint dabs (clumps of grass)
    for (let i = 0; i < 30; i++) {
      const x = r() * size, y = r() * size, rad = 4 + r() * 8;
      const grd = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const dark = '#1f3320';
      grd.addColorStop(0, `rgba(31,51,32,0.6)`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grd; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // pebble / dirt splotches
    for (let i = 0; i < 12; i++) {
      const x = r() * size, y = r() * size, rad = 2 + r() * 4;
      ctx.fillStyle = dirt; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    // highlight specks (grass blades)
    for (let i = 0; i < 80; i++) {
      const x = r() * size, y = r() * size;
      ctx.fillStyle = `rgba(${190 + r() * 30},${210 + r() * 30},${150 + r() * 30},0.5)`;
      ctx.fillRect(x, y, 1, 2);
    }
    // soft blur to blend
    const cv2 = document.createElement('canvas'); cv2.width = size; cv2.height = size;
    const c2 = cv2.getContext('2d'); c2.filter = 'blur(0.6px)';
    c2.drawImage(cv, 0, 0);
    this.cache.set(key, cv2);
    return cv2;
  },

  // Painted rock/under-side of hex (cool dark)
  hexSide(size = 64) {
    const key = 'hexSide:' + size;
    if (this.cache.has(key)) return this.cache.get(key);
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 0, size);
    grd.addColorStop(0, '#1a1620');
    grd.addColorStop(1, '#070512');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, size, size);
    const r = this.rng(31);
    // jagged rock noise
    for (let i = 0; i < 24; i++) {
      const x = r() * size, y = r() * size, rad = 2 + r() * 6;
      ctx.fillStyle = `rgba(${30 + r() * 20},${20 + r() * 10},${30 + r() * 15},0.7)`;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    // painted strokes
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = `rgba(${50 + r() * 30},${40 + r() * 20},${60 + r() * 20},0.5)`;
      ctx.lineWidth = 1 + r() * 1.5;
      ctx.beginPath();
      ctx.moveTo(r() * size, r() * size);
      ctx.lineTo(r() * size, r() * size);
      ctx.stroke();
    }
    this.cache.set(key, cv);
    return cv;
  },

  // Faction commander portrait — stylized silhouette
  commanderPortrait(faction, size = 128) {
    const key = 'cp:' + faction + ':' + size;
    if (this.cache.has(key)) return this.cache.get(key);
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    const p = Factions.palette[faction];
    const r = this.rng(faction.length * 71);

    // void background
    const grd = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.7);
    grd.addColorStop(0, '#1a1f3a');
    grd.addColorStop(1, '#07091a');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, size, size);
    // paint splashes (faction color, soft)
    for (let i = 0; i < 3; i++) {
      const x = size * 0.5 + (r() - 0.5) * size * 0.4;
      const y = size * 0.5 + (r() - 0.5) * size * 0.4;
      const rad = size * 0.3;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
      rg.addColorStop(0, `${p.main}55`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // silhouette shape (bust)
    ctx.save();
    ctx.translate(size / 2, size * 0.55);
    const silhouettes = {
      human: () => { // shoulders + head
        ctx.fillStyle = p.deep;
        // shoulders
        ctx.beginPath();
        ctx.moveTo(-size * 0.38, size * 0.4);
        ctx.quadraticCurveTo(-size * 0.4, size * 0.05, -size * 0.18, 0);
        ctx.lineTo(size * 0.18, 0);
        ctx.quadraticCurveTo(size * 0.4, size * 0.05, size * 0.38, size * 0.4);
        ctx.lineTo(size * 0.4, size * 0.45);
        ctx.lineTo(-size * 0.4, size * 0.45);
        ctx.closePath(); ctx.fill();
        // neck
        ctx.fillRect(-size * 0.07, -size * 0.18, size * 0.14, size * 0.2);
        // head
        ctx.beginPath();
        ctx.arc(0, -size * 0.27, size * 0.18, 0, Math.PI * 2);
        ctx.fill();
        // helmet visor
        ctx.fillStyle = p.main;
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.27, size * 0.14, size * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
      },
      light: () => { // tall robed figure with halo
        // halo
        ctx.strokeStyle = p.main; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -size * 0.3, size * 0.22, 0, Math.PI * 2); ctx.stroke();
        // robe
        ctx.fillStyle = p.deep;
        ctx.beginPath();
        ctx.moveTo(-size * 0.35, size * 0.45);
        ctx.quadraticCurveTo(-size * 0.32, -size * 0.05, -size * 0.08, -size * 0.1);
        ctx.lineTo(size * 0.08, -size * 0.1);
        ctx.quadraticCurveTo(size * 0.32, -size * 0.05, size * 0.35, size * 0.45);
        ctx.closePath(); ctx.fill();
        // head
        ctx.beginPath();
        ctx.arc(0, -size * 0.25, size * 0.14, 0, Math.PI * 2);
        ctx.fillStyle = p.main; ctx.fill();
        // collar ornament
        ctx.fillStyle = p.light;
        ctx.beginPath();
        ctx.moveTo(-size * 0.12, -size * 0.05);
        ctx.lineTo(0, size * 0.05);
        ctx.lineTo(size * 0.12, -size * 0.05);
        ctx.closePath(); ctx.fill();
      },
      xeno: () => { // multi-eyed chitinous head
        ctx.fillStyle = p.deep;
        // carapace shoulders
        ctx.beginPath();
        ctx.moveTo(-size * 0.4, size * 0.45);
        ctx.lineTo(-size * 0.32, -size * 0.05);
        ctx.lineTo(-size * 0.18, size * 0.05);
        ctx.lineTo(size * 0.18, size * 0.05);
        ctx.lineTo(size * 0.32, -size * 0.05);
        ctx.lineTo(size * 0.4, size * 0.45);
        ctx.closePath(); ctx.fill();
        // neck
        ctx.fillStyle = p.main;
        ctx.fillRect(-size * 0.05, -size * 0.15, size * 0.1, size * 0.2);
        // head — elongated chitin
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.28, size * 0.16, size * 0.22, 0, 0, Math.PI * 2);
        ctx.fillStyle = p.deep; ctx.fill();
        // 3 eyes
        ctx.fillStyle = p.light;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.ellipse(i * size * 0.07, -size * 0.28, size * 0.03, size * 0.04, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // mandibles
        ctx.strokeStyle = p.main; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-size * 0.05, -size * 0.12); ctx.lineTo(-size * 0.12, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(size * 0.05, -size * 0.12); ctx.lineTo(size * 0.12, 0); ctx.stroke();
      },
      pirate: () => { // scruffy beardo with bandana
        ctx.fillStyle = p.deep;
        // shoulders (asymmetric, scavenged)
        ctx.beginPath();
        ctx.moveTo(-size * 0.4, size * 0.45);
        ctx.quadraticCurveTo(-size * 0.42, 0, -size * 0.2, -size * 0.05);
        ctx.lineTo(-size * 0.05, -size * 0.05);
        ctx.lineTo(size * 0.15, 0);
        ctx.quadraticCurveTo(size * 0.4, size * 0.05, size * 0.42, size * 0.45);
        ctx.closePath(); ctx.fill();
        // head
        ctx.beginPath();
        ctx.arc(0, -size * 0.25, size * 0.18, 0, Math.PI * 2);
        ctx.fill();
        // bandana (red sash across)
        ctx.fillStyle = p.main;
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.3, size * 0.2, size * 0.05, 0, 0, Math.PI * 2);
        ctx.fill();
        // eye patch
        ctx.fillStyle = '#0a0a0a';
        ctx.beginPath();
        ctx.arc(size * 0.05, -size * 0.25, size * 0.05, 0, Math.PI * 2);
        ctx.fill();
        // good eye glint
        ctx.fillStyle = p.light;
        ctx.beginPath();
        ctx.arc(-size * 0.05, -size * 0.25, size * 0.025, 0, Math.PI * 2);
        ctx.fill();
        // beard
        ctx.fillStyle = '#5a4530';
        ctx.beginPath();
        ctx.ellipse(0, -size * 0.1, size * 0.13, size * 0.08, 0, 0, Math.PI * 2);
        ctx.fill();
      },
      parallel: () => { // chrome helmet, sensor slit
        // shoulders angular
        ctx.fillStyle = '#3a4660';
        ctx.beginPath();
        ctx.moveTo(-size * 0.36, size * 0.45);
        ctx.lineTo(-size * 0.28, -size * 0.05);
        ctx.lineTo(-size * 0.18, 0);
        ctx.lineTo(size * 0.18, 0);
        ctx.lineTo(size * 0.28, -size * 0.05);
        ctx.lineTo(size * 0.36, size * 0.45);
        ctx.closePath(); ctx.fill();
        // head — angular
        ctx.fillStyle = p.deep;
        ctx.beginPath();
        ctx.moveTo(-size * 0.15, -size * 0.42);
        ctx.lineTo(size * 0.15, -size * 0.42);
        ctx.lineTo(size * 0.18, -size * 0.1);
        ctx.lineTo(0, -size * 0.05);
        ctx.lineTo(-size * 0.18, -size * 0.1);
        ctx.closePath(); ctx.fill();
        // sensor slit (cyan glow)
        ctx.fillStyle = p.main;
        ctx.fillRect(-size * 0.1, -size * 0.25, size * 0.2, size * 0.03);
        // neck
        ctx.fillStyle = '#2a3650';
        ctx.fillRect(-size * 0.06, -size * 0.05, size * 0.12, size * 0.08);
      },
    };
    (silhouettes[faction] || silhouettes.human)();
    // ink outline
    ctx.restore();
    // soft grain
    ctx.globalCompositeOperation = 'overlay';
    for (let i = 0; i < 60; i++) {
      const x = r() * size, y = r() * size, rad = 0.5 + r() * 1.5;
      ctx.fillStyle = `rgba(255,255,255,${r() * 0.3})`;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    this.cache.set(key, cv);
    return cv;
  },

  // Tower portrait (3/4 isometric, painted)
  towerPortrait(towerId, size = 80) {
    const t = GameData.towers[towerId];
    const key = 'tp:' + towerId + ':' + size;
    if (this.cache.has(key)) return this.cache.get(key);
    const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
    const ctx = cv.getContext('2d');
    const p = Factions.palette[t.faction];
    const r = this.rng(towerId.length * 11);
    // bg
    ctx.fillStyle = '#07091a'; ctx.fillRect(0, 0, size, size);
    // soft faction glow
    const grd = ctx.createRadialGradient(size / 2, size * 0.6, 0, size / 2, size * 0.6, size * 0.6);
    grd.addColorStop(0, p.main + '44');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, size, size);
    // base (hex pad)
    ctx.fillStyle = '#1a1a30';
    ctx.beginPath();
    ctx.moveTo(size / 2, size * 0.85);
    ctx.lineTo(size * 0.85, size * 0.7);
    ctx.lineTo(size * 0.85, size * 0.55);
    ctx.lineTo(size / 2, size * 0.4);
    ctx.lineTo(size * 0.15, size * 0.55);
    ctx.lineTo(size * 0.15, size * 0.7);
    ctx.closePath(); ctx.fill();
    // tower body — varies by type
    const bx = size / 2, by = size * 0.62;
    ctx.fillStyle = p.deep;
    if (towerId.includes('bolt') || towerId === 'railgun' || towerId === 'cryo') {
      // squat turret
      ctx.fillRect(bx - size * 0.13, by - size * 0.18, size * 0.26, size * 0.22);
      // barrel
      ctx.fillStyle = p.main;
      ctx.save();
      ctx.translate(bx + size * 0.13, by - size * 0.07);
      ctx.rotate(-Math.PI / 6);
      ctx.fillRect(0, -size * 0.025, size * 0.25, size * 0.05);
      ctx.restore();
      // top dome
      ctx.fillStyle = p.main;
      ctx.beginPath(); ctx.arc(bx, by - size * 0.2, size * 0.1, 0, Math.PI * 2); ctx.fill();
    } else if (towerId.includes('maw') || towerId === 'siren' || towerId === 'mortar') {
      // tall obelisk
      ctx.fillStyle = p.deep;
      ctx.beginPath();
      ctx.moveTo(bx - size * 0.1, by);
      ctx.lineTo(bx - size * 0.06, by - size * 0.32);
      ctx.lineTo(bx + size * 0.06, by - size * 0.32);
      ctx.lineTo(bx + size * 0.1, by);
      ctx.closePath(); ctx.fill();
      // glow ring
      ctx.strokeStyle = p.main; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(bx, by - size * 0.32, size * 0.08, size * 0.025, 0, 0, Math.PI * 2); ctx.stroke();
      // eye
      ctx.fillStyle = p.main;
      ctx.beginPath(); ctx.arc(bx, by - size * 0.16, size * 0.04, 0, Math.PI * 2); ctx.fill();
    } else if (towerId.includes('arc') || towerId === 'siphon' || towerId === 'arc_lightning') {
      // coil + base
      ctx.fillStyle = p.deep;
      ctx.fillRect(bx - size * 0.12, by - size * 0.18, size * 0.24, size * 0.2);
      // Tesla coil
      ctx.fillStyle = p.main;
      ctx.beginPath();
      ctx.moveTo(bx - size * 0.05, by - size * 0.18);
      ctx.lineTo(bx - size * 0.02, by - size * 0.32);
      ctx.lineTo(bx + size * 0.02, by - size * 0.32);
      ctx.lineTo(bx + size * 0.05, by - size * 0.18);
      ctx.closePath(); ctx.fill();
      // ball top
      ctx.beginPath(); ctx.arc(bx, by - size * 0.36, size * 0.05, 0, Math.PI * 2); ctx.fill();
      // arcs (faint)
      ctx.strokeStyle = p.light; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.6;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(bx + (r() - 0.5) * size * 0.2, by - size * 0.32);
        ctx.lineTo(bx + (r() - 0.5) * size * 0.4, by - size * 0.4 + r() * size * 0.15);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else {
      // generic turret
      ctx.fillStyle = p.deep;
      ctx.fillRect(bx - size * 0.12, by - size * 0.2, size * 0.24, size * 0.22);
      ctx.fillStyle = p.main;
      ctx.beginPath(); ctx.arc(bx, by - size * 0.22, size * 0.1, 0, Math.PI * 2); ctx.fill();
      // antenna
      ctx.fillRect(bx - 1, by - size * 0.4, 2, size * 0.18);
      ctx.fillStyle = p.light;
      ctx.beginPath(); ctx.arc(bx, by - size * 0.4, size * 0.025, 0, Math.PI * 2); ctx.fill();
    }
    // ink outlines
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.7;
    // (skip complex outline for performance — the main shapes read fine)
    ctx.globalAlpha = 1;
    this.cache.set(key, cv);
    return cv;
  },
});

})();
