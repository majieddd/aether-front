/* Cosmic Conquest — Aether Front
   main.js — bootstrap: title screen, HUD wiring, render loop start.
*/
(() => {
'use strict';

window.addEventListener('load', () => {
  // Build the title screen faction picker
  const pickEl = document.getElementById('faction-pick');
  const beginBtn = document.getElementById('begin-btn');
  let selectedFaction = 'human';
  Factions.list.forEach(f => {
    const btn = document.createElement('button');
    btn.className = 'fpick';
    btn.style.setProperty('--c', Factions.palette[f].main);
    btn.setAttribute('aria-pressed', String(f === selectedFaction));
    btn.innerHTML = `<span class="name">${Factions.palette[f].name}</span><span class="lore">${Factions.lore[f]}</span>`;
    btn.addEventListener('click', () => {
      selectedFaction = f;
      AudioA.click();
      document.querySelectorAll('.fpick').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      beginBtn.disabled = false;
    });
    btn.addEventListener('mouseenter', () => AudioA.hover());
    pickEl.appendChild(btn);
  });
  beginBtn.disabled = true;

  beginBtn.addEventListener('click', () => {
    if (!AudioA.ready) AudioA.init();
    AudioA.resume();
    AudioA.click();
    // set CSS --fc to selected
    document.documentElement.style.setProperty('--fc', Factions.palette[selectedFaction].main);
    // init game state
    Game.init();
    Game.selectedFaction = selectedFaction;
    Game.state = { faction: selectedFaction };
    // build a faction sel strip in the topbar
    const fsel = document.getElementById('tb-fsel');
    fsel.innerHTML = '';
    Factions.list.forEach(f => {
      const b = document.createElement('button');
      b.className = 'tb-fsel-btn';
      b.style.setProperty('--c', Factions.palette[f].main);
      b.setAttribute('aria-pressed', String(f === selectedFaction));
      b.title = Factions.palette[f].name;
      b.addEventListener('click', () => {
        // in-battle faction switch
        if (Game.running && Game.phase === 'build') {
          Game.selectedFaction = f;
          document.querySelectorAll('.tb-fsel-btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          Game.renderSidebar();
          AudioA.click();
        } else {
          // not allowed mid-wave
          Game.showMsg('WAIT FOR BUILD PHASE', 'fail');
        }
      });
      fsel.appendChild(b);
    });
    // init scene
    const canvas = document.getElementById('board');
    Scene.init(canvas);
    // bind
    Game.bindInputs(canvas);
    // start
    Game.startGame(selectedFaction);
    Game.lastT = performance.now();
    Game.running = true;
    requestAnimationFrame(t => Game.loop(t));
  });

  // Restart / back buttons
  document.getElementById('end-again').addEventListener('click', () => {
    AudioA.click();
    const f = Game.selectedFaction;
    document.getElementById('endscreen').classList.remove('live');
    Game.reset();
    Game.startGame(f);
    Game.lastT = performance.now();
    Game.running = true;
    if (!Game.loopStarted) {
      Game.loopStarted = true;
      requestAnimationFrame(t => Game.loop(t));
    }
  });
  document.getElementById('end-back').addEventListener('click', () => {
    AudioA.click();
    Game.backToTitle();
  });

  // Wave / pause / speed
  document.getElementById('btn-wave').addEventListener('click', () => {
    if (Game.phase === 'build') { Game.startWave(); AudioA.click(); }
  });
  document.getElementById('btn-pause').addEventListener('click', () => {
    Game.paused = !Game.paused;
    document.getElementById('btn-pause').textContent = Game.paused ? 'RESUME' : 'PAUSE';
    AudioA.click();
  });
  document.getElementById('btn-speed').addEventListener('click', () => {
    Game.speed = Game.speed === 1 ? 2 : Game.speed === 2 ? 3 : 1;
    document.getElementById('btn-speed').textContent = Game.speed + '×';
    AudioA.click();
  });

  // Keyboard
  document.addEventListener('keydown', (e) => {
    if (e.key === 'p' || e.key === 'P') document.getElementById('btn-pause').click();
    if (e.key === 'n' || e.key === 'N' || e.key === 'Enter') document.getElementById('btn-wave').click();
    if (e.key === '1') Game.speed = 1, document.getElementById('btn-speed').textContent = '1×';
    if (e.key === '2') Game.speed = 2, document.getElementById('btn-speed').textContent = '2×';
    if (e.key === '3') Game.speed = 3, document.getElementById('btn-speed').textContent = '3×';
    if (e.key === 'q' || e.key === 'Q') document.querySelectorAll('.abil')[0]?.click();
    if (e.key === 'e' || e.key === 'E') document.querySelectorAll('.abil')[1]?.click();
    if (e.key === 'Escape') {
      Game.selectedTower = null;
      document.querySelectorAll('.tcard').forEach(c => c.setAttribute('aria-pressed', 'false'));
      Scene.hideRange();
    }
  });

  // Tab focus for tower hotkeys 1-3
  document.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '3') {
      const f = Game.selectedFaction;
      const ids = Object.keys(Factions.towers[f]);
      Game.selectTower(ids[+e.key - 1]);
    }
  });
});

})();
