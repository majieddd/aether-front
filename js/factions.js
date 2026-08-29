/* Cosmic Conquest — Aether Front
   factions.js — Faction data, palettes, lore, commanders.
   Follows BRAND.md exactly:
   - HUMAN: cyan + steel, modern look
   - LIGHT: gold + ivory, cathedral
   - XENO: violet + magenta, wet chitin
   - PIRATE: crimson + rust, scavenged
   - PARALLEL: chrome + pale teal, machines
*/
(() => {
'use strict';

const Factions = (window.Factions = {
  // Faction registry (order = title screen order)
  list: ['human', 'light', 'xeno', 'pirate', 'parallel'],

  palette: {
    human:    { main: '#38e8ff', deep: '#164e63', light: '#94a3b8', spark: '#fff7e0', name: 'Humanity' },
    light:    { main: '#fbbf24', deep: '#78350f', light: '#fff7e0', spark: '#ffffff', name: 'Federation of Light' },
    xeno:     { main: '#a855f7', deep: '#3b0764', light: '#ff2fd6', spark: '#ff8aff', name: 'The Xeno' },
    pirate:   { main: '#ef4444', deep: '#7f1d1d', light: '#fb923c', spark: '#fde047', name: 'The Pirates' },
    parallel: { main: '#5eead4', deep: '#1e293b', light: '#94a3b8', spark: '#e2e8f0', name: 'The Parallel' },
  },

  lore: {
    human: 'Cold competent industry. EVA rigs, tactical armor, shipyard welders.',
    light: 'Cathedral authority. The contact species: Pleiadians, Nordics, Arcturians.',
    xeno: 'Predatory, wet, wrong. Chitin, membrane, too many joints.',
    pirate: 'A mixed fleet and a mixed crew. Crimson, rust, scavenged metal.',
    parallel: 'Machines tending a garden for a maker who is not coming back.',
  },

  // Commander name + blurb per faction
  commander: {
    human:    { name: 'CDR. KAEDE ORIN',   role: 'Cold Industry, Hard Decisions' },
    light:    { name: 'ASHTAR OF THE PLEIADES', role: 'Light Bearer, Seraphim Voice' },
    xeno:     { name: 'SHRIKE-QUEEN VYRR', role: 'Compact Wyrm, Wet Hunger' },
    pirate:   { name: 'ADM. SCARLETTE VEX', role: 'Reaver Queen, Crimson Tide' },
    parallel: { name: 'UNIT 0X-OMEGA',     role: 'The Last Gardener, Chrome Sentinel' },
  },

  // Abilities per faction: { offensive, defensive, name, desc, cd, energyCost }
  abilities: {
    human: [
      { name: 'Kinetic Strike',  desc: 'Heavy damage to all units in a small radius', cost: 60, cd: 28 },
      { name: 'Shield Wall',     desc: 'A 4-second invulnerability to a target hex',  cost: 50, cd: 36 },
    ],
    light: [
      { name: 'Solar Lance',     desc: 'Penetrating beam that hits the entire lane',  cost: 70, cd: 32 },
      { name: 'Sanctuary',       desc: 'A 3-second slow + damage reduction in an aura', cost: 45, cd: 30 },
    ],
    xeno: [
      { name: 'Carapace Storm',  desc: 'Poison splash + mass slow across the field',   cost: 55, cd: 26 },
      { name: 'Bioluminescent Howl', desc: 'Terror aura: enemy units run backward',    cost: 50, cd: 34 },
    ],
    pirate: [
      { name: 'Broadside',       desc: 'Devastating cone of cannon fire forward',     cost: 65, cd: 28 },
      { name: 'Scrap Bunker',    desc: 'Spawns 3 barricades blocking a chokepoint',   cost: 40, cd: 32 },
    ],
    parallel: [
      { name: 'Orbital Strike',  desc: 'Time-delayed nuke on a target hex',           cost: 75, cd: 36 },
      { name: 'Grid Reposition', desc: 'Teleport all towers back 1 hex',              cost: 35, cd: 24 },
    ],
  },

  // Faction units — each faction has 4 unit types with distinct silhouettes
  units: {
    // HUMAN: 4 — Trooper, Marine, Mech, Heavy
    human: {
      trooper: { hp: 28, speed: 1.2, dmg: 4, armor: 1, gold: 4, name: 'Trooper',     shape: 'block' },
      marine:  { hp: 65, speed: 1.0, dmg: 8, armor: 4, gold: 9, name: 'Marine',      shape: 'soldier' },
      mech:    { hp: 180,speed: 0.7, dmg: 18,armor: 12,gold: 22,name: 'Battlesuit',  shape: 'mech' },
      heavy:   { hp: 90, speed: 0.9, dmg: 12,armor: 6, gold: 14,name: 'Heavy',       shape: 'squad' },
    },
    // LIGHT: 4 — Pleiadian, Arcturian, Mantid, Seraphim
    light: {
      pleiad:   { hp: 30, speed: 1.3, dmg: 5,  armor: 1, gold: 5,  name: 'Pleiadian',  shape: 'robed' },
      arctur:   { hp: 55, speed: 1.1, dmg: 9,  armor: 3, gold: 10, name: 'Arcturian',  shape: 'winged' },
      mantid:   { hp: 120,speed: 0.9, dmg: 14, armor: 8, gold: 18, name: 'Mantid',     shape: 'insect' },
      seraph:   { hp: 240,speed: 0.8, dmg: 22, armor: 10,gold: 32, name: 'Seraphim',   shape: 'seraph' },
    },
    // XENO: 4 — Broodling, Stalker, Hulk, Wyrm
    xeno: {
      brood:  { hp: 22, speed: 1.5, dmg: 3,  armor: 0, gold: 3,  name: 'Broodling', shape: 'spider' },
      stalk:  { hp: 70, speed: 1.1, dmg: 10, armor: 4, gold: 11, name: 'Stalker',   shape: 'lanky' },
      hulk:   { hp: 220,speed: 0.6, dmg: 18, armor: 14,gold: 26, name: 'Hulk',      shape: 'brute' },
      wyrm:   { hp: 380,speed: 0.7, dmg: 26, armor: 12,gold: 40, name: 'Wyrm',      shape: 'wyrm' },
    },
    // PIRATE: 4 — Raider, Gunner, Brute, Captain
    pirate: {
      raider:  { hp: 32, speed: 1.2, dmg: 5,  armor: 1, gold: 5,  name: 'Raider',  shape: 'ragged' },
      gunner:  { hp: 60, speed: 0.95,dmg: 11, armor: 3, gold: 10, name: 'Gunner',  shape: 'gunner' },
      brute:   { hp: 150,speed: 0.7, dmg: 15, armor: 10,gold: 20, name: 'Brute',   shape: 'brute' },
      capt:    { hp: 260,speed: 0.8, dmg: 20, armor: 8, gold: 36, name: 'Captain', shape: 'captain' },
    },
    // PARALLEL: 4 — Frame, Sentinel, Warden, Omega
    parallel: {
      frame:    { hp: 35, speed: 1.1, dmg: 5,  armor: 2, gold: 5,  name: 'Frame',    shape: 'drone' },
      sentinel: { hp: 75, speed: 0.95,dmg: 10, armor: 6, gold: 11, name: 'Sentinel', shape: 'walker' },
      warden:   { hp: 200,speed: 0.75,dmg: 16, armor: 14,gold: 24, name: 'Warden',   shape: 'tank' },
      omega:    { hp: 420,speed: 0.65,dmg: 24, armor: 16,gold: 48, name: 'Omega',    shape: 'omega' },
    },
  },

  // Towers per faction — 3 each, distinct mechanical identities
  towers: {
    human: {
      bolt:   { name: 'BOLT',    cost: 60, dmg: 12, rate: 0.35, range: 4, role: 'Single-target',   lore: 'Reliable pulse turret.' },
      mortar: { name: 'MORTAR',  cost: 130,dmg: 35, rate: 1.4,  range: 7, splash: 1.8, role: 'Splash',   lore: 'Indirect fire. Hits clusters.' },
      rail:   { name: 'RAILGUN', cost: 200,dmg: 80, rate: 2.0,  range: 8, pierce: 3, role: 'Pierce',   lore: 'Snipes the back line.' },
    },
    light: {
      beam:   { name: 'BEAM',    cost: 90, dmg: 6, rate: 0.08, range: 5, role: 'Burst',         lore: 'Continuous light lance.' },
      prism:  { name: 'PRISM',   cost: 160,dmg: 30,rate: 1.0,  range: 5, chain: 3, role: 'Chain',  lore: 'Splits the beam across targets.' },
      pylon:  { name: 'PYLON',   cost: 220,dmg: 18,rate: 0.6,  range: 6, aoe: 1.5, role: 'Aura',   lore: 'Aura of radiance, damages all in range.' },
    },
    xeno: {
      venom:  { name: 'VENOM',   cost: 80, dmg: 8, rate: 0.5,  range: 4, dot: 4, dotDur: 4, role: 'Poison', lore: 'Acid spit. Damage over time.' },
      maw:    { name: 'MAW',     cost: 180,dmg: 25,rate: 0.9,  range: 5, splash: 1.6, role: 'Splash', lore: 'Carnivorous flora. Hits in a circle.' },
      ichor:  { name: 'ICHOR',   cost: 240,dmg: 22,rate: 0.7,  range: 4, slow: 0.35, slowDur: 2, role: 'Slow', lore: 'Wet. Slows anything organic.' },
    },
    pirate: {
      flak:   { name: 'FLAK',    cost: 70, dmg: 7, rate: 0.2,  range: 5, role: 'Rapid',         lore: 'Scrap-metal storm.' },
      cannon: { name: 'CANNON',  cost: 150,dmg: 40,rate: 1.6,  range: 6, splash: 1.4, role: 'Splash', lore: 'Plundered warship gun.' },
      glaive: { name: 'GLAIVE',  cost: 210,dmg: 28,rate: 0.4,  range: 4, lifesteal: 0.2, role: 'Lifesteal', lore: 'Bites what it hits.' },
    },
    parallel: {
      pulse:  { name: 'PULSE',   cost: 75, dmg: 9, rate: 0.3,  range: 5, role: 'Burst',         lore: 'Coilgun, fast.' },
      lance:  { name: 'LANCE',   cost: 170,dmg: 50,rate: 1.5,  range: 7, pierce: 2, role: 'Pierce',     lore: 'Particle lance, hits a line.' },
      ark:    { name: 'ARK',     cost: 280,dmg: 16,rate: 0.5,  range: 6, aoe: 1.8, role: 'Aura',     lore: 'Field generator. Damages in a ring.' },
    },
  },

  // Wave compositions — escalating
  waves: [
    // wave 1: 8 troopers
    { length: 18, spawn: [{type:'trooper', delay:0, count:8, gap:1.5}] },
    { length: 20, spawn: [{type:'trooper', delay:0, count:10, gap:1.3}] },
    { length: 22, spawn: [{type:'trooper', delay:0, count:6, gap:0.8},{type:'marine', delay:12, count:3, gap:2.5}] },
    { length: 24, spawn: [{type:'trooper', delay:0, count:8, gap:0.7},{type:'marine', delay:5, count:4, gap:1.8}] },
    { length: 26, spawn: [{type:'trooper', delay:0, count:10, gap:0.6},{type:'marine', delay:3, count:4, gap:1.5},{type:'mech', delay:18, count:1, gap:0}] },
    { length: 28, spawn: [{type:'marine', delay:0, count:6, gap:1.0},{type:'mech', delay:5, count:2, gap:4}] },
    { length: 30, spawn: [{type:'trooper', delay:0, count:14, gap:0.5},{type:'marine', delay:4, count:4, gap:1.5},{type:'mech', delay:12, count:2, gap:4}] },
    { length: 32, spawn: [{type:'marine', delay:0, count:8, gap:0.8},{type:'mech', delay:3, count:3, gap:3.5},{type:'heavy', delay:14, count:2, gap:3}] },
    { length: 34, spawn: [{type:'marine', delay:0, count:6, gap:0.6},{type:'mech', delay:2, count:3, gap:3},{type:'heavy', delay:8, count:3, gap:2.5}] },
    { length: 36, spawn: [{type:'trooper', delay:0, count:20, gap:0.3},{type:'marine', delay:3, count:8, gap:0.8},{type:'mech', delay:10, count:4, gap:3},{type:'heavy', delay:18, count:4, gap:2}] },
  ],

  // initial economy per faction
  initial: { gold: 150, lives: 20, energy: 100, maxEnergy: 100 },
});

})();
