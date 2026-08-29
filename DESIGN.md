# COSMIC CONQUEST — AETHER FRONT

## Concept

A self-contained, zero-dependency, low-poly isometric tower defense set in
the Cosmic Conquest universe. Every visual element uses **flat polygonal
construction + cel-shading + ink outlines** — the same illustrative register
the campaign cutscenes were rebuilt to in Session 39. This is not a voxel
game (boxes), it is a **polygonal** game (triangulated meshes, faceted
silhouettes, painted at the geometric level).

Aimed at AAA target: every model is hand-rigged polygons, every animation
is keyframed, audio is synth-driven but layered (3+ voices per shot), UI is
modern glass with painted bokeh accents. No asset packs, no CDN, no build
step. One HTML file opens from `file://` and from GitHub Pages identically.

## The style, locked

- **Geometry**: low-poly, faceted. Each unit is 80–400 triangles. No smooth
  normals — every face is visible, every silhouette is readable.
- **Shading**: 2-band cel shading (light + dark, hard transition at
  n·l > 0.4). Plus a soft rim light on the back of figures to read against
  the nebula backdrop.
- **Outlines**: black ink edge — inverted-hull technique on big meshes,
  screen-space "ink" pass on small units (a hand-painted-feeling stroke).
- **Palette**: the five-faction Neon Reliquary from BRAND.md, no exceptions:
  - HUMAN: neon cyan `#38e8ff` over steel `#94a3b8`, warm highlight `#fbbf24`
  - LIGHT: radiant gold `#fbbf24` over ivory `#fff7e0`, deep `#78350f`
  - XENO: violet `#7c3aed` over magenta `#ff2fd6`, wet chitin highlight
  - PIRATE: crimson `#ef4444` over rust `#7f1d1d`, hot orange `#fb923c`
  - PARALLEL: chrome `#94a3b8` over pale teal `#5eead4`, white seams

## Camera

Isometric. 30° pitch, 45° yaw. Camera is fixed (no orbit) — this is a
tower defense, the player reads the field, they don't free-cam. Camera
slight subtle drift/breath for "alive" feel. Subtle parallax on mouse.

## The field

A 14×8 hex grid of chunky polygonal landmasses floating in the nebula. Each
hex is a low-poly chunk with grass/moss/rock on top, jagged rock on the
sides, and visible bottom (because the world floats in space). Path winds
across 6–8 hexes, two bases at opposite ends, no path overlaps with the
placement grid (you place on non-path hexes).

## The factions (5)

Each faction has:
- **4 unit types** (TROOPER, VANGUARD, SWARM, COLOSSUS) with distinct rigs
- **3 tower types** drawn from the existing arsenal (BOLT, MARKOV, OBELISK, etc.)
- **1 commander figure** standing behind the base

All models are triangulated polygon meshes, all rigged with skeleton-based
animation (6-bone rigs, sin-wave procedural motion blended with keyframes).

## Animations

Keyframed via THREE.AnimationMixer on procedural AnimationClips:
- **Walk**: torso bob, leg swing, arm swing, head turn
- **Attack**: muzzle/limb windup, snap, recovery
- **Death**: crumple with particle burst, faction-tinted smoke
- **Spawn**: scale up from 0.1 with energy whip crack
- **Tower firing**: barrel recoil, muzzle flash, smoke puff
- **Tower idle**: rotation, light pulse, energy hum

## Audio (Web Audio)

Multi-layer synth per event:
- **BOLT shot**: sharp 2kHz → 800Hz sweep + crack of bandpassed noise
- **Hit**: thud + clack based on faction
- **Death**: 200Hz low saw descending + faction choir (filtered noise)
- **Tower place**: industrial THUNK + metal settle
- **Wave start**: deep brass swell (3 oscillators)
- **Win**: ascending chord arpeggio
- **Background**: continuous nebula drone (filtered pink noise) + slow pad

## UI

Glass-morphism modern aesthetic:
- Translucent panels with painted bokeh highlights
- IBM Plex Sans + Chakra Petch (matches the voxel-sandbox)
- Tower cards show real 3D model rotation (drag to spin)
- Wave progress bar with painted-text fill
- Commander ability icons with energy ring fill

## Scope of the demo

- 1 isometric map ("CONFLUENCE", a 14×8 hex)
- 5 factions playable (pick one at start)
- 10 waves per faction, escalating
- 3 tower types per faction, 4 unit types per faction
- Win/lose + replay
- No save/persistence (this is a single-page demo)
