/* ════════════════════════════════════════════
   DEFAULTS
════════════════════════════════════════════ */
const DEFAULT_CATEGORIES = [
  { id: uid(), name: 'Water', color: '#5aaee8', symbols: [
    { char: '~', name: 'Shallow water', color: '#6ec6f5' },
    { char: '≈', name: 'Deep water',    color: '#1a4e8a' },
    { char: '≋', name: 'Current',       color: '#2f78b8' },
    { char: '∿', name: 'Stream',        color: '#7ab8e0' },
    { char: '═', name: 'River (H)',     color: '#4a90c4' },
    { char: '║', name: 'River (V)',     color: '#4a90c4' },
    { char: '\\',name: 'Stream (\\)',   color: '#7ab8e0' },
    { char: '/', name: 'Stream (/)',    color: '#7ab8e0' },
    { char: '░', name: 'Marsh / mist',  color: '#6f9f9a' },
  ]},
  { id: uid(), name: 'Land', color: '#82c860', symbols: [
    { char: '.', name: 'Grassland',     color: '#50e040' },
    { char: ',', name: 'Scrub',         color: '#2a6630' },
    { char: ';', name: 'Sparse scrub',  color: '#5c8a3a' },
    { char: ':', name: 'Rough soil',    color: '#9a7a4a' },
    { char: '·', name: 'Open plains',   color: '#c8a84a' },
    { char: '"', name: 'Dry grass',     color: '#c4a86a' },
    { char: '_', name: 'Flat ground',   color: '#8fcf70' },
    { char: '-', name: 'Dry ground',    color: '#b88a4a' },
    { char: '∴', name: 'Badlands',      color: '#c05830' },
    { char: '≡', name: 'Swamp',         color: '#4a7858' },
  ]},
  { id: uid(), name: 'Elevation', color: '#c8b898', symbols: [
    { char: '^', name: 'Hills',           color: '#8b6040' },
    { char: 'n', name: 'Low hill',        color: '#9a704a' },
    { char: 'm', name: 'Rolling hills',   color: '#a07850' },
    { char: 'A', name: 'High ridge',      color: '#b8a080' },
    { char: '▲', name: 'Mountain peak',   color: '#ddd8cc' },
    { char: '▼', name: 'Basin / sink',    color: '#6f5438' },
    { char: '#', name: 'Cliffs',          color: '#7a5030' },
    { char: 'O', name: 'Boulder field',   color: '#9a9188' },
    { char: 'o', name: 'Scattered stone', color: '#8a8078' },
    { char: '█', name: 'Impassable rock', color: '#3a2418' },
  ]},
  { id: uid(), name: 'Vegetation', color: '#4ade78', symbols: [
    { char: 'T', name: 'Large tree',       color: '#38a030' },
    { char: 't', name: 'Small tree',       color: '#4caf38' },
    { char: 'Y', name: 'Forked tree',      color: '#5a9f38' },
    { char: '↑', name: 'Pine',             color: '#2a8828' },
    { char: '♣', name: 'Broad canopy',     color: '#1a5c18' },
    { char: '♠', name: 'Dark canopy',      color: '#123f18' },
    { char: '♧', name: 'Pale canopy',      color: '#74b86c' },
    { char: '*', name: 'Brush',            color: '#80c060' },
    { char: '+', name: 'Thicket',          color: '#5fa044' },
    { char: '%', name: 'Dense growth',     color: '#3c7a30' },
    { char: '\'',name: 'Sprout',           color: '#9fe870' },
    { char: '`', name: 'Seedling',         color: '#b8f080' },
  ]},
  { id: uid(), name: 'Features', color: '#f0b858', symbols: [
    { char: '@', name: 'Landmark',          color: '#f0d070' },
    { char: '⌂', name: 'Settlement',        color: '#e08830' },
    { char: '†', name: 'Shrine / ruins',    color: '#c0a898' },
    { char: 'x', name: 'Cave entrance',     color: '#9858b8' },
    { char: '?', name: 'Point of interest', color: '#58b8d8' },
    { char: '!', name: 'Hazard',            color: '#e05050' },
    { char: '$', name: 'Resource',          color: '#f0d040' },
    { char: '&', name: 'Cluster',           color: '#d0b870' },
    { char: '¤', name: 'Relic',             color: '#c8b8f0' },
  ]},
  { id: uid(), name: 'Empty', color: '#505878', symbols: [
    { char: ' ', name: 'Clear', color: '' },
  ]},
];

/* ════════════════════════════════════════════
   STATE
   All mutable editor state lives here as module-level variables.
   No global objects or classes — keeping it simple for open-source readability.
════════════════════════════════════════════ */

// Grid dimensions — number of tiles across/down
let GRID_COLS = 3, GRID_ROWS = 3;
// Each tile's cell dimensions and rendered pixel size per cell
let TILE_W = 18, TILE_H = 18;
let CELL_PX = 22;

/* ════════════════════════════════════════════
   LAYER SYSTEM
   Three fixed layers: terrain (base), underground (lower), structures (upper).
   Each layer has its own palette (categories), map data, and cell color overrides.
   The active layer determines which palette is shown and which map data is painted.
   Rendering composites layers in this order: underground → terrain → structures.
   Empty cells (' ') in upper layers are transparent, so lower layers show through.
════════════════════════════════════════════ */

/** Default starter palette for the Underground layer (dungeons, caves). */
const UNDERGROUND_STARTER = [
  { id: uid(), name: 'Walls', color: '#8a8a8a', symbols: [
    { char: '█', name: 'Solid wall',       color: '#555555' },
    { char: '■', name: 'Block wall',       color: '#686868' },
    { char: '□', name: 'Hollow wall',      color: '#7c7c7c' },
    { char: '░', name: 'Rubble',           color: '#7a7060' },
    { char: '▒', name: 'Broken stone',     color: '#706858' },
    { char: '▓', name: 'Dense rubble',     color: '#6a6050' },
    { char: '|', name: 'Wall (vertical)',  color: '#9a9a9a' },
    { char: '-', name: 'Wall (horiz)',     color: '#9a9a9a' },
    { char: '+', name: 'Wall junction',    color: '#9a9a9a' },
    { char: '#', name: 'Rough wall',       color: '#7a6a5a' },
    { char: 'O', name: 'Boulder',          color: '#8a847c' },
    { char: 'o', name: 'Loose stone',      color: '#7a746c' },
  ]},
  { id: uid(), name: 'Floors', color: '#5a5060', symbols: [
    { char: '.', name: 'Stone floor',      color: '#6a6878' },
    { char: '·', name: 'Dirt floor',       color: '#7a6a50' },
    { char: ',', name: 'Gravel',           color: '#6a6060' },
    { char: ':', name: 'Rough floor',      color: '#776c62' },
    { char: '_', name: 'Flat chamber',     color: '#6b6470' },
    { char: ' ', name: 'Empty',            color: '' },
  ]},
  { id: uid(), name: 'Features', color: '#b070f0', symbols: [
    { char: '/', name: 'Door (open)',      color: '#c8a060' },
    { char: '\\',name: 'Door (closed)',    color: '#c8a060' },
    { char: 'x', name: 'Trap',             color: '#e05050' },
    { char: '!', name: 'Danger',           color: '#f07050' },
    { char: '$', name: 'Treasure',         color: '#f0d040' },
    { char: '?', name: 'Unknown',          color: '#60b8e0' },
    { char: '@', name: 'Notable site',     color: '#d0a0f0' },
    { char: '^', name: 'Stairs up',        color: '#a0c8f0' },
    { char: 'v', name: 'Stairs down',      color: '#a0c8f0' },
    { char: '▲', name: 'Rise / ledge',     color: '#a0a8b0' },
    { char: '▼', name: 'Pit / sink',       color: '#405060' },
    { char: '◆', name: 'Crystal',          color: '#b8f0ff' },
    { char: '◇', name: 'Pale crystal',     color: '#d8f8ff' },
    { char: '~', name: 'Water / pool',     color: '#4080c0' },
  ]},
];

/** Default starter palette for the Structures layer (towns, buildings, roads). */
const STRUCTURES_STARTER = [
  { id: uid(), name: 'Buildings', color: '#c8a060', symbols: [
    { char: '█', name: 'Solid wall',       color: '#8a7050' },
    { char: '░', name: 'Wall (light)',     color: '#b09070' },
    { char: '▓', name: 'Thick wall',       color: '#7c6048' },
    { char: '|', name: 'Wall (vertical)', color: '#c0a878' },
    { char: '-', name: 'Wall (horiz)',    color: '#c0a878' },
    { char: '+', name: 'Wall junction',   color: '#c0a878' },
    { char: '/', name: 'Door (open)',     color: '#e0c080' },
    { char: '\\',name: 'Door (closed)',   color: '#e0c080' },
    { char: '#', name: 'Fence/hedge',     color: '#60a040' },
    { char: 'H', name: 'House',           color: '#d09058' },
    { char: 'M', name: 'Market',          color: '#e0b060' },
    { char: 'W', name: 'Wall / gate',     color: '#b89068' },
    { char: '⌂', name: 'Dwelling',        color: '#e08830' },
  ]},
  { id: uid(), name: 'Floors', color: '#a09080', symbols: [
    { char: '.', name: 'Floor',           color: '#9a9080' },
    { char: ',', name: 'Cobblestone',     color: '#8a8878' },
    { char: ':', name: 'Packed floor',    color: '#8d806e' },
    { char: '·', name: 'Courtyard',       color: '#b0a070' },
    { char: '_', name: 'Interior floor',  color: '#a89888' },
    { char: '=', name: 'Planked floor',   color: '#b89260' },
    { char: ' ', name: 'Empty',           color: '' },
  ]},
  { id: uid(), name: 'Roads', color: '#ffcc44', symbols: [
    { char: '═', name: 'Road (horiz)',    color: '#c8b060' },
    { char: '║', name: 'Road (vert)',     color: '#c8b060' },
    { char: '╬', name: 'Road junction',   color: '#d0b868' },
    { char: '╔', name: 'Road corner',     color: '#d0b868' },
    { char: '╗', name: 'Road corner',     color: '#d0b868' },
    { char: '╚', name: 'Road corner',     color: '#d0b868' },
    { char: '╝', name: 'Road corner',     color: '#d0b868' },
    { char: '≈', name: 'Busy road',       color: '#d0a850' },
  ]},
  { id: uid(), name: 'Features', color: '#f0b858', symbols: [
    { char: 'o', name: 'Well/fountain',  color: '#60b8e0' },
    { char: 'O', name: 'Plaza feature',  color: '#c0b090' },
    { char: '@', name: 'Landmark',       color: '#f0d070' },
    { char: '$', name: 'Market stall',   color: '#f0d040' },
    { char: '&', name: 'Crowd / cluster',color: '#d0b870' },
    { char: 'T', name: 'Tree',           color: '#38a030' },
    { char: 't', name: 'Small tree',     color: '#4caf38' },
    { char: '*', name: 'Bush/garden',    color: '#60a040' },
    { char: '¤', name: 'Temple/shrine',  color: '#c0a898' },
    { char: 'x', name: 'Marker/sign',   color: '#e05050' },
    { char: '!', name: 'Warning sign',   color: '#f07050' },
    { char: '?', name: 'Point of int.',  color: '#58b8d8' },
    { char: '†', name: 'Grave',          color: '#b8b0a8' },
    { char: '‡', name: 'Monument',       color: '#d8d0c8' },
    { char: '⌘', name: 'Civic site',     color: '#c8b8f0' },
  ]},
];

/**
 * Creates a fresh empty layer object.
 * @param {string} id   - 'terrain' | 'underground' | 'structures'
 * @param {string} name - Display name (user-editable)
 * @param {Array}  cats - Initial categories array (may be empty)
 * @param {boolean} visible - Whether the layer is shown by default
 */
function makeLayer(id, name, cats, visible = true) {
  const total = GRID_COLS * GRID_ROWS;
  return {
    id,
    name,
    visible,
    categories: cats || [],
    maps: Array.from({length: total}, () =>
      Array.from({length: TILE_H}, () => Array(TILE_W).fill(' '))),
    cellColors: {},
  };
}

/**
 * Rebuilds the maps arrays in all layers to match the current grid dimensions.
 * Called after grid config changes. Existing data is discarded.
 */
function initLayerMaps() {
  const total = GRID_COLS * GRID_ROWS;
  for (const layer of layers) {
    layer.maps = Array.from({length: total}, () =>
      Array.from({length: TILE_H}, () => Array(TILE_W).fill(' ')));
    layer.cellColors = {};
  }
}

// ── Layer state ──
let layers = [];          // [terrainLayer, undergroundLayer, structuresLayer]
let activeLayerIdx = 0;   // 0=terrain, 1=underground, 2=structures

/** Returns the currently active layer object. */
function activeLayer() { return layers[activeLayerIdx]; }

// ── Backward-compat shims ──
// Existing code reads/writes `categories`, `maps`, and `cellColors` directly.
// These are kept as simple let variables but always point to the active layer's
// data. Call syncLayerRefs() after switching layers or loading a project to
// re-point them. Direct writes (e.g. `maps = ...`) also update the active layer.
let categories = [];
let maps       = [];
let cellColors = {};

/**
 * Re-points the backward-compat shim variables to the active layer's data.
 * Must be called after: layer switch, project load, new project, grid config reset.
 */
function syncLayerRefs() {
  const layer = layers[activeLayerIdx];
  if (!layer) return;
  categories = layer.categories;
  maps       = layer.maps;
  cellColors = layer.cellColors;
}

/**
 * Keeps the active layer pointing at a visible layer when possible.
 * Terrain is preferred so the UI starts in the expected default state.
 */
function normalizeActiveLayer() {
  if (!layers.length) return;
  const active = layers[activeLayerIdx];
  if (active && active.visible) return;

  const preferred = [0, 1, 2].find(idx => layers[idx]?.visible);
  if (preferred !== undefined) {
    activeLayerIdx = preferred;
    syncLayerRefs();
  }
}

// Active editor state
let activeMap    = 0;       // currently focused tile index
let currentChar  = '.';     // symbol being painted
let currentColor = '';      // per-cell color override for painting ('' = use palette color)
let mode         = 'select'; // 'paint' | 'erase' | 'fill' | 'select'
let isPainting   = false;   // true while mouse button is held on a cell
let brushMixEnabled = false; // true = palette clicks build a weighted multi-symbol brush
let brushMix = [];           // { char, color, name, weight }

// Brush size — 0=1×1, 1=3×3, 2=5×5, 3=7×7
let brushSize    = 0;
const brushLabels = ['1×1', '3×3', '5×5', '7×7'];
const brushRadii  = [0, 1, 2, 3];  // radius in cells (0 = just the center cell)

// Flood fill connectivity — 4-connected (default) or 8-connected (diagonals)
let fillConn = 4;

// _strokeUndoPushed: prevents double-push when dragging across cells in a single stroke
let _strokeUndoPushed = false;

// Top-level touch intent: 'pan' = scroll/select, 'paint' = draw
let interactionMode = 'pan';

// Pan gesture state
let _panActive  = false;
let _panStartX  = 0;
let _panStartY  = 0;
let _panOriginX = 0;
let _panOriginY = 0;

// Pinch-to-zoom state
let _pinchActive  = false;
let _pinchStartDist = 0;
let _pinchStartScale = 1;
let _zoomScale    = 1;      // current zoom level
const ZOOM_MIN    = 0.25;
const ZOOM_MAX    = 4.0;

// Desktop Shift-drag panning state
let _mousePanActive = false;
let _mousePanStartX = 0;
let _mousePanStartY = 0;
let _mousePanOriginX = 0;
let _mousePanOriginY = 0;
const undoStack = [];
const redoStack = [];
const MAX_UNDO  = 50;  // cap to avoid unbounded memory growth

// Selection / clipboard
let sel          = null;    // {mi, r0, c0, r1, c1} — current selection bounds
let selStart     = null;    // {mi, r, c} — drag start cell
let isSelecting  = false;   // true while selection drag is in progress
let lastHover    = null;    // {mi, r, c} — last cell the cursor was over
let clipboard    = null;    // {rows, colors, srcMi, srcR0, srcC0} — copy/cut buffer
let colorClip    = null;    // hex string — single-color clipboard for the palette editor

// Project metadata
let projectName  = 'unsaved project';
const LS_KEY     = 'ascii-map-editor-v1'; // localStorage key for autosave

// ── Utility helpers ──
/** Generates a short random alphanumeric id — used for category ids */
let nextLocalId = 0;
function uid() { return globalThis.crypto?.randomUUID?.() || Date.now().toString(36)+'-'+(++nextLocalId).toString(36)+'-'+Math.random().toString(36).slice(2); }
/** Clamps v to the range [lo, hi] */
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* ════════════════════════════════════════════
   UNDO / REDO
   Snapshots capture maps + cellColors for all tiles.
   Pushed before any destructive operation: paint-stroke-end, fill,
   generation, paste, cut, clear.
════════════════════════════════════════════ */

/** Serialises maps + cellColors into a compact snapshot object. */
function makeSnapshot() {
  return {
    maps:       maps.map(tile => tile.map(row => row.join(''))),
    cellColors: Object.assign({}, cellColors),
  };
}

/**
 * Pushes the current state onto the undo stack.
 * Clears the redo stack (a new branch was taken).
 * Caps the stack at MAX_UNDO entries.
 */
function pushUndo() {
  undoStack.push(makeSnapshot());
  if (undoStack.length > MAX_UNDO) undoStack.shift();
  redoStack.length = 0;  // new edit invalidates redo history
  updateUndoRedoBtns();
}

/** Restores a snapshot into maps + cellColors and re-renders all tiles. */
function applySnapshot(snap) {
  const layer = activeLayer();
  snap.maps.forEach((rows, mi) => {
    maps[mi] = rows.map(row => decodeLegacyRow(row));
  });
  if (layer) {
    layer.cellColors = Object.assign({}, snap.cellColors);
    cellColors = layer.cellColors;
  } else {
    cellColors = Object.assign({}, snap.cellColors);
  }
  const total = GRID_COLS * GRID_ROWS;
  for (let i = 0; i < total; i++) refreshMap(i);
}

/** Undoes the last operation. */
function undo() {
  if (undoStack.length === 0) return;
  redoStack.push(makeSnapshot());
  applySnapshot(undoStack.pop());
  updateUndoRedoBtns();
  scheduleAutosave();
  toast('Undo');
}

/** Redoes the last undone operation. */
function redo() {
  if (redoStack.length === 0) return;
  undoStack.push(makeSnapshot());
  applySnapshot(redoStack.pop());
  updateUndoRedoBtns();
  scheduleAutosave();
  toast('Redo');
}

/** Syncs the enabled/opacity state of the Undo and Redo header buttons. */
function updateUndoRedoBtns() {
  const u = document.getElementById('btn-undo');
  const r = document.getElementById('btn-redo');
  if (u) { u.disabled = undoStack.length === 0; u.style.opacity = undoStack.length ? '1' : '.4'; }
  if (r) { r.disabled = redoStack.length === 0; r.style.opacity = redoStack.length ? '1' : '.4'; }
}

/* ════════════════════════════════════════════
   BRUSH HELPERS
════════════════════════════════════════════ */

/** Sets the flood fill connectivity (4 or 8) and updates the sidebar buttons. */
function setFillConn(n) {
  fillConn = n;
  document.getElementById('fill4btn').classList.toggle('active', n === 4);
  document.getElementById('fill8btn').classList.toggle('active', n === 8);
  updateSheetFillConn(n);
}

/* ════════════════════════════════════════════
   PROJECT  save / load / new
   Projects are serialised to JSON v1 and stored either as a downloaded
   .json file or auto-saved to localStorage (debounced, 900 ms).
════════════════════════════════════════════ */

/** Serialises the full editor state to a plain JSON-safe object (v2 schema with layers). */
function buildProjectJSON() {
  return {
    version: 2,
    name: projectName,
    gridCols: GRID_COLS, gridRows: GRID_ROWS,
    tileW: TILE_W, tileH: TILE_H, cellPx: CELL_PX,
    activeLayerIdx,
    layers: layers.map(layer => ({
      id:         layer.id,
      name:       layer.name,
      visible:    layer.visible,
      categories: deepClone(layer.categories),
      maps:       layer.maps.map(tile => tile.map(row => row.join(''))),
      cellColors: Object.assign({}, layer.cellColors),
    })),
    genPresets: deepClone(genPresets),
    generationState: {
      riverPairs: deepClone(riverPairs),
      roadPairs: deepClone(roadPairs),
    },
  };
}

/**
 * Applies a deserialized project object to editor state.
 * Supports both v1 (legacy single-layer) and v2 (three-layer) schemas.
 * v1 projects are auto-migrated: their data becomes the Terrain layer,
 * and two empty structure layers (Underground, Structures) are created.
 * Returns true on success, false if the object is invalid.
 */
function applyProjectJSON(s) {
  if (!s || (s.version !== 1 && s.version !== 2)) return false;
  projectName = s.name || 'imported project';
  GRID_COLS   = s.gridCols || 3;
  GRID_ROWS   = s.gridRows || 3;
  TILE_W      = s.tileW    || 18;
  TILE_H      = s.tileH    || 18;
  CELL_PX     = s.cellPx   || 22;
  activeMap   = 0;
  genPresets  = Array.isArray(s.genPresets) ? deepClone(s.genPresets) : [];
  riverPairs  = Array.isArray(s.generationState?.riverPairs) ? deepClone(s.generationState.riverPairs) : [];
  roadPairs   = Array.isArray(s.generationState?.roadPairs)  ? deepClone(s.generationState.roadPairs)  : [];

  if (s.version === 2 && Array.isArray(s.layers) && s.layers.length > 0) {
    // ── v2: restore full layer array ──
    const total = GRID_COLS * GRID_ROWS;
    layers = s.layers.map(ld => ({
      id:         ld.id || uid(),
      name:       ld.name || 'Layer',
      visible:    ld.visible !== false,
      categories: ld.categories ? deepClone(ld.categories) : [],
      maps:       Array.from({length: total}, (_, i) => {
        const saved = ld.maps && ld.maps[i];
        if (saved) return decodeLegacyMap(saved);
        return Array.from({length: TILE_H}, () => Array(TILE_W).fill(' '));
      }),
      cellColors: ld.cellColors ? Object.assign({}, ld.cellColors) : {},
    }));
    // Ensure we always have exactly 3 layers (pad if a saved file is missing one)
    while (layers.length < 3) {
      const defaults = [
        { id: 'terrain',     name: 'Terrain',     cats: deepClone(DEFAULT_CATEGORIES),     visible: true },
        { id: 'underground', name: 'Underground',  cats: deepClone(UNDERGROUND_STARTER),    visible: false },
        { id: 'structures',  name: 'Structures',   cats: deepClone(STRUCTURES_STARTER),     visible: false },
      ];
      const next = defaults[layers.length];
      layers.push(makeLayer(next.id, next.name, next.cats, next.visible));
    }
    activeLayerIdx = clamp(s.activeLayerIdx || 0, 0, layers.length - 1);
    upgradeStarterPalettes();
    normalizeActiveLayer();
    syncLayerRefs();

  } else {
    // ── v1: auto-migrate to three-layer system ──
    // The v1 data (categories, maps, cellColors) becomes the Terrain layer.
    // Underground and Structures layers start empty with their starter palettes.
    const total = GRID_COLS * GRID_ROWS;
    const terrainMaps = Array.from({length: total}, (_, i) => {
      const saved = s.maps && s.maps[i];
      if (saved) return decodeLegacyMap(saved);
      return Array.from({length: TILE_H}, () => Array(TILE_W).fill(' '));
    });
    layers = [
      {
        id:         'terrain',
        name:       'Terrain',
        visible:    true,
        categories: s.categories ? deepClone(s.categories) : deepClone(DEFAULT_CATEGORIES),
        maps:       terrainMaps,
        cellColors: s.cellColors ? Object.assign({}, s.cellColors) : {},
      },
      makeLayer('underground', 'Underground', deepClone(UNDERGROUND_STARTER), false),
      makeLayer('structures',  'Structures',  deepClone(STRUCTURES_STARTER), false),
    ];
    activeLayerIdx = 0;
    upgradeStarterPalettes();
    syncLayerRefs();
  }

  return true;
}

/** Deep-clones any JSON-serialisable value. */
function deepClone(obj) { return JSON.parse(JSON.stringify(obj)); }

/** Merges missing starter symbols into restored projects without overwriting custom palette entries. */
function upgradeStarterPalettes() {
  layers.forEach(layer => mergeMissingStarterSymbols(layer));
}

/** Adds any missing built-in symbols to a layer, preserving existing symbols by character. */
function mergeMissingStarterSymbols(layer) {
  if (!layer || !Array.isArray(layer.categories)) return;
  const starter = defaultPaletteForLayerId(layer.id);
  const existingChars = new Set();
  layer.categories.forEach(cat => {
    if (!Array.isArray(cat.symbols)) cat.symbols = [];
    cat.symbols.forEach(sym => existingChars.add(sym.char));
  });

  starter.forEach(starterCat => {
    const missing = starterCat.symbols.filter(sym => !existingChars.has(sym.char));
    if (!missing.length) return;

    let target = layer.categories.find(cat => cat.name === starterCat.name);
    if (!target) {
      target = {
        id: uid(),
        name: starterCat.name,
        color: starterCat.color,
        symbols: [],
      };
      layer.categories.push(target);
    }

    missing.forEach(sym => {
      target.symbols.push(deepClone(sym));
      existingChars.add(sym.char);
    });
  });
}

/** Parses optional biome composition encoded in a symbol name for engine-facing exports. */
function parseSymbolBiomeName(rawName) {
  const text = String(rawName ?? '');
  const [displayPart, ...metaParts] = text.split('|');
  const displayName = displayPart.trim() || text.trim();
  const meta = metaParts.join('|').trim();
  if (!meta) return { name: displayName };

  const entries = meta.split(',')
    .map(item => item.trim())
    .filter(Boolean)
    .map(item => {
      const match = item.match(/^([^:=]+?)\s*[:=]\s*(-?\d+(?:\.\d+)?)\s*$/);
      if (!match) return { id: item, weight: null };
      return { id: match[1].trim(), weight: parseFloat(match[2]) };
    })
    .filter(entry => entry.id);

  if (!entries.length) return { name: displayName };

  const biomeData = Object.create(null);
  const explicitTotal = entries.reduce((sum, entry) =>
    Number.isFinite(entry.weight) ? sum + entry.weight : sum, 0);
  const unweighted = entries.filter(entry => !Number.isFinite(entry.weight));
  const fallbackWeight = unweighted.length ? Math.max(0, 100 - explicitTotal) / unweighted.length : 0;

  entries.forEach(entry => {
    const weight = Number.isFinite(entry.weight) ? entry.weight : fallbackWeight;
    biomeData[entry.id] = (biomeData[entry.id] || 0) + weight;
  });

  return { name: displayName, biomeData };
}

/** Returns a symbol clone with parsed biome metadata when its name uses `Display | species:weight`. */
function symbolForJsonExport(sym) {
  const out = deepClone(sym);
  const parsed = parseSymbolBiomeName(out.name);
  out.name = parsed.name;
  if (parsed.biomeData) out.biomeData = parsed.biomeData;
  return out;
}

/** Returns palette categories with export-only symbol metadata parsed for downstream engines. */
function categoriesForJsonExport(rawCategories) {
  return deepClone(rawCategories || []).map(cat => ({
    ...cat,
    symbols: Array.isArray(cat.symbols) ? cat.symbols.map(symbolForJsonExport) : [],
  }));
}

/** Builds the downloadable project JSON with parsed symbol biome metadata. */
function buildProjectExportJSON() {
  const project = deepClone(buildProjectJSON());
  project.layers = project.layers.map(layer => ({
    ...layer,
    categories: categoriesForJsonExport(layer.categories),
  }));
  return project;
}

// Autosave — ordinary edits debounce, generation and page unload flush immediately.
// Silently fails when running from file:// (localStorage blocked by browser security).
let _saveTimer = null;
function persistAutosave(showBadge = true) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(buildProjectJSON()));
    if (showBadge) {
      const t = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
      setAutosaveBadge(`autosaved ${t}`);
    }
    return true;
  } catch(e) {
    if (showBadge) setAutosaveBadge('autosave failed');
    return false;
  }
}

function scheduleAutosave() {
  clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    _saveTimer = null;
    persistAutosave(true);
  }, 900);
}

function flushAutosave() {
  if (_saveTimer) {
    clearTimeout(_saveTimer);
    _saveTimer = null;
  }
  persistAutosave(false);
}

window.addEventListener('pagehide', flushAutosave);
window.addEventListener('beforeunload', flushAutosave);

function setAutosaveBadge(msg) {
  document.getElementById('autosave-badge').textContent = msg;
}

function setProjectNameUI() {
  document.getElementById('project-name').textContent = projectName;
}

// ── New Project ──
function newProject() {
  document.getElementById('new-proj-name').value = '';
  openModal('modal-new');
}

function confirmNewProject() {
  const name = document.getElementById('new-proj-name').value.trim() || 'new-project';
  closeModal('modal-new');
  projectName = name;
  GRID_COLS = 3; GRID_ROWS = 3; TILE_W = 18; TILE_H = 18; CELL_PX = 22;
  activeMap  = 0;
  brushMixEnabled = false;
  brushMix = [];
  // Re-initialize the full three-layer system with default palettes and empty maps
  initLayers();
  clearSelection();
  buildGrid();
  buildPalette();
  buildLayerPanel();
  setProjectNameUI();
  updateToolbarSymbol();
  updateToolbarMode();
  scheduleAutosave();
  toast(`Project "${name}" created`);
}

// ── Save project as .json ──
function saveProject() {
  const slug  = projectName.replace(/[^a-z0-9_\-]/gi, '_') || 'project';
  dlFile(slug + '.json', JSON.stringify(buildProjectExportJSON(), null, 2));
  const t = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  setAutosaveBadge(`saved ${t}`);
  toast(`Saved ${slug}.json`);
}

// ── Open project .json ──
function openProject() {
  document.getElementById('open-file-input').click();
}

async function loadProjectFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = ''; // reset input so the same file can be re-opened
  try {
    const s = JSON.parse(await file.text());
    if (!applyProjectJSON(s)) { toast('Invalid project file'); return; }
    brushMixEnabled = false;
    brushMix = [];
    clearSelection();
    buildGrid();
    buildPalette();
    buildLayerPanel();
    setProjectNameUI();
    updateToolbarSymbol();
    updateToolbarMode();
    scheduleAutosave();
    toast(`Opened "${projectName}"`);
  } catch(err) {
    toast('Failed to parse project file');
  }
}

// ── Export Maps — download each tile as an individual .txt file (composited across all visible layers) ──

/* ════════════════════════════════════════════
   INIT / BOOT
════════════════════════════════════════════ */

/** Resets maps and cellColors to empty state for current grid dimensions. */
function initMaps() {
  // Reset only the active layer's maps (backward compat for grid config reset)
  maps = Array.from({length: GRID_COLS * GRID_ROWS}, () =>
    Array.from({length: TILE_H}, () => Array(TILE_W).fill(' ')));
  cellColors = {};
  activeMap  = 0;
}

/**
 * Initializes the three-layer system from scratch.
 * Called on first boot (no saved data) and on new project.
 */
function initLayers() {
  layers = [
    makeLayer('terrain',     'Terrain',     deepClone(DEFAULT_CATEGORIES), true),
    makeLayer('underground', 'Underground', deepClone(UNDERGROUND_STARTER), false),
    makeLayer('structures',  'Structures',  deepClone(STRUCTURES_STARTER), false),
  ];
  activeLayerIdx = 0;
  syncLayerRefs();
}

/**
 * Entry point — called once on DOMContentLoaded.
 * Attempts to restore the last session from localStorage;
 * falls back to a fresh default project if nothing is saved.
 */
function boot() {
  let restored = false;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) restored = applyProjectJSON(JSON.parse(raw));
  } catch(e) { /* localStorage unavailable (e.g. file://) — start fresh */ }

  if (!restored) {
    // Fresh start — initialize the three-layer system
    initLayers();
  }

  // Apply the user's chosen interface mode (desktop sidebar vs mobile toolbar)
  // as early as possible so the first render uses the correct chrome.
  initUIMode();

  buildGrid();
  buildPalette();
  buildLayerPanel();
  setProjectNameUI();
  updateToolbarSymbol();
  updateToolbarMode();
  updateZoomUI();

  if (restored) {
    setAutosaveBadge('restored from autosave');
    setTimeout(() => setAutosaveBadge(''), 3000);
  }
}

/* ════════════════════════════════════════════
   GRID BUILD
   Constructs the DOM grid of cell <div>s.
   Each cell stores its tile index (mi), row (r), and column (c)
   as data attributes for fast event lookup.
════════════════════════════════════════════ */
function buildGrid() {
  const wg = document.getElementById('world-grid');
  wg.style.gridTemplateColumns = `repeat(${GRID_COLS}, auto)`;
  document.documentElement.style.setProperty('--cell', CELL_PX + 'px');
  wg.innerHTML = '';

  for (let mi = 0; mi < GRID_COLS * GRID_ROWS; mi++) {
    const tile = document.createElement('div');
    tile.className = 'map-tile' + (mi === activeMap ? ' active-map' : '');
    tile.dataset.mi = mi;
    tile.style.gridTemplateColumns = `repeat(${TILE_W}, var(--cell))`;
    tile.style.gridTemplateRows    = `repeat(${TILE_H}, var(--cell))`;

    for (let r = 0; r < TILE_H; r++) {
      for (let c = 0; c < TILE_W; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.mi = mi; cell.dataset.r = r; cell.dataset.c = c;
        const rendered = getCompositeCell(mi, r, c);
        cell.textContent = rendered.ch === ' ' ? '' : rendered.ch;
        cell.style.color = rendered.color || 'var(--text)';
        cell.addEventListener('mousedown', onCellDown);
        cell.addEventListener('mouseenter', onCellEnter);
        tile.appendChild(cell);
      }
    }
    wg.appendChild(tile);
  }
  wg.addEventListener('mouseleave', () => { isPainting = false; });

  // Clicking the canvas background (outside any tile) deselects the active map
  const wrap = document.getElementById('canvas-wrap');

  if (wrap.dataset.gridHandlersReady) return;
  wrap.dataset.gridHandlersReady = 'true';

  // Mouse-wheel zoom (desktop)
  wrap.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey) return; // only Ctrl+scroll
    e.preventDefault();
    zoomBy(e.deltaY > 0 ? 0.9 : 1.1);
  }, { passive: false });

  wrap.addEventListener('mousedown', e => {
    if (e.shiftKey && e.button === 0) {
      beginMousePan(e);
      return;
    }
    if (e.target === wrap || e.target === wg) {
      clearSelection();
      activeMap = -1;
      document.querySelectorAll('.map-tile').forEach(t => t.classList.remove('active-map'));
    }
  });

  // Touch pan/pinch handled by document-level listeners below buildGrid

}

/* ════════════════════════════════════════════
   COLOR HELPERS
════════════════════════════════════════════ */

/** Returns the palette color for a character, checking symbol overrides first then category color. */
function colorForChar(ch, cats = categories) {
  for (const cat of cats) {
    const s = cat.symbols.find(s => s.char === ch);
    if (s) return s.color || cat.color;
  }
  return '';
}

/** Applies color to a cell element, using per-cell override → palette color → CSS default. */
function applyColor(cell, ch, override) {
  cell.style.color = (override || colorForChar(ch)) || 'var(--text)';
}

/** Returns a stable key for palette symbols used by the brush mix. */
function brushMixKey(char) {
  return String(char ?? '');
}

/** Returns true when a symbol is currently part of the brush mix. */
function isInBrushMix(char) {
  const key = brushMixKey(char);
  return brushMix.some(item => brushMixKey(item.char) === key);
}

/** Adds or removes one symbol from the weighted brush mix. */
function toggleBrushMixSymbol(sym, cat) {
  const key = brushMixKey(sym.char);
  const idx = brushMix.findIndex(item => brushMixKey(item.char) === key);
  if (idx >= 0) {
    brushMix.splice(idx, 1);
  } else {
    brushMix.push({
      char: sym.char,
      color: sym.color || cat.color || '',
      name: sym.name || sym.char,
      weight: 1,
    });
  }
  renderBrushMix();
  refreshActiveBtns();
}

/** Toggles weighted multi-symbol brush selection on/off. */
function toggleBrushMix() {
  brushMixEnabled = !brushMixEnabled;
  if (brushMixEnabled && brushMix.length === 0 && currentChar) {
    brushMix.push({
      char: currentChar,
      color: currentColor,
      name: selectedSymbolName() || currentChar,
      weight: 1,
    });
  }
  renderBrushMix();
  refreshActiveBtns();
}

/** Clears the weighted brush mix without changing the current single symbol. */
function clearBrushMix() {
  brushMix = [];
  renderBrushMix();
  refreshActiveBtns();
}

/** Returns the current single-symbol display name. */
function selectedSymbolName() {
  for (const cat of categories) {
    const s = cat.symbols.find(s => s.char === currentChar);
    if (s) return s.name;
  }
  return '';
}

/** Renders desktop/mobile brush mix controls and weight inputs. */
function renderBrushMix() {
  const countText = `${brushMix.length} symbol${brushMix.length === 1 ? '' : 's'}`;
  const toggleText = brushMixEnabled ? 'Mix on' : 'Mix off';
  const btn = document.getElementById('brush-mix-toggle');
  const sheetBtn = document.getElementById('sheet-brush-mix-toggle');
  const panelBtn = document.getElementById('symbol-panel-brush-mix-toggle');
  const count = document.getElementById('brush-mix-count');
  const sheetCount = document.getElementById('sheet-brush-mix-count');
  const panelCount = document.getElementById('symbol-panel-brush-mix-count');
  const list = document.getElementById('brush-mix-list');

  [btn, sheetBtn, panelBtn].forEach(el => {
    if (!el) return;
    el.textContent = toggleText;
    el.classList.toggle('active', brushMixEnabled);
  });
  if (count) count.textContent = countText;
  if (sheetCount) sheetCount.textContent = countText;
  if (panelCount) panelCount.textContent = countText;
  renderBrushMixList(list, 'mode-btn');
  renderBrushMixList(document.getElementById('sheet-brush-mix-list'), 'tools-btn');
  renderBrushMixList(document.getElementById('symbol-panel-brush-mix-list'), 'mode-btn');
}

/** Renders one brush mix weight editor list. */
function renderBrushMixList(list, removeBtnClass) {
  if (!list) return;
  list.style.display = brushMix.length ? 'flex' : 'none';
  list.innerHTML = '';
  brushMix.forEach((item, idx) => {
    const row = document.createElement('div');
    row.style.display = 'grid';
    row.style.gridTemplateColumns = '28px minmax(0, 1fr) 54px 28px';
    row.style.alignItems = 'center';
    row.style.gap = '5px';

    const glyph = document.createElement('span');
    glyph.textContent = item.char === ' ' ? '·' : item.char;
    glyph.style.color = item.color || colorForChar(item.char) || 'var(--text)';
    glyph.style.fontFamily = 'var(--mono)';
    glyph.style.fontWeight = '700';
    glyph.style.textAlign = 'center';

    const name = document.createElement('span');
    name.textContent = item.name || item.char;
    name.style.fontSize = '11px';
    name.style.color = 'var(--text2)';
    name.style.overflow = 'hidden';
    name.style.textOverflow = 'ellipsis';
    name.style.whiteSpace = 'nowrap';

    const weight = document.createElement('input');
    weight.type = 'number';
    weight.min = '0';
    weight.step = '1';
    weight.value = item.weight;
    weight.title = 'Paint weight';
    weight.style.width = '54px';
    weight.oninput = e => {
      brushMix[idx].weight = Math.max(0, parseFloat(e.target.value) || 0);
    };

    const remove = document.createElement('button');
    remove.className = removeBtnClass;
    remove.textContent = 'x';
    remove.title = 'Remove from brush mix';
    remove.style.padding = '2px 5px';
    remove.onclick = () => {
      brushMix.splice(idx, 1);
      renderBrushMix();
      refreshActiveBtns();
    };

    row.append(glyph, name, weight, remove);
    list.appendChild(row);
  });
}

/** Picks one symbol for a single painted cell, honoring brush mix weights. */
function pickBrushSymbol() {
  const activeMix = brushMixEnabled && brushMix.length > 0 ? brushMix : null;
  if (!activeMix) return { char: currentChar, color: currentColor };

  const weighted = activeMix.map(item => ({
    ...item,
    weight: Math.max(0, Number(item.weight) || 0),
  }));
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  if (total <= 0) {
    const item = weighted[Math.floor(Math.random() * weighted.length)];
    return { char: item.char, color: item.color || '' };
  }

  let roll = Math.random() * total;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) return { char: item.char, color: item.color || '' };
  }
  const last = weighted[weighted.length - 1];
  return { char: last.char, color: last.color || '' };
}

let symbolReferenceTab = 'examples';

/** Opens and renders the reusable ASCII/symbol reference modal. */
function openSymbolReference() {
  renderSymbolReference();
  openModal('modal-symbol-ref');
}

/** Switches between curated symbol examples and the printable ASCII table. */
function setSymbolReferenceTab(tab) {
  symbolReferenceTab = tab === 'list' ? 'list' : 'examples';
  renderSymbolReference();
}

/** Renders symbol reference groups with one-click copy buttons. */
function renderSymbolReference() {
  const body = document.getElementById('symbol-ref-body');
  if (!body) return;
  body.innerHTML = '';
  document.getElementById('symbol-ref-tab-examples')?.classList.toggle('active', symbolReferenceTab === 'examples');
  document.getElementById('symbol-ref-tab-list')?.classList.toggle('active', symbolReferenceTab === 'list');

  const groups = symbolReferenceTab === 'list' ? COMPLETE_SYMBOL_REFERENCE_GROUPS : SYMBOL_REFERENCE_GROUPS;
  groups.forEach(group => {
    const section = document.createElement('section');
    section.className = 'symbol-ref-section';

    const title = document.createElement('div');
    title.className = 'symbol-ref-title';
    title.textContent = group.name;

    const grid = document.createElement('div');
    grid.className = 'symbol-ref-grid';

    group.items.forEach(([symbol, label]) => {
      const item = document.createElement('div');
      item.className = 'symbol-ref-item';
      item.title = `${label}: ${symbol === ' ' ? 'space' : symbol}`;

      const glyph = document.createElement('span');
      glyph.className = 'symbol-ref-char';
      glyph.textContent = symbol === ' ' ? '␠' : symbol;

      const name = document.createElement('span');
      name.className = 'symbol-ref-label';
      name.textContent = label;

      const copy = document.createElement('button');
      copy.className = 'sbtn';
      copy.textContent = 'Copy';
      copy.style.padding = '3px 6px';
      copy.style.fontSize = '10px';
      copy.style.minHeight = 'auto';
      copy.onclick = () => copySymbolReferenceSymbol(symbol, label);

      item.append(glyph, name, copy);
      grid.appendChild(item);
    });

    section.append(title, grid);
    body.appendChild(section);
  });
}

/** Plain-text symbol reference export. */
function buildSymbolReferenceText() {
  const lines = [
    'TERRASCII ASCII & SYMBOL REFERENCE',
    `Exported: ${new Date().toISOString()}`,
    '',
    '=== TERRASCII USAGE EXAMPLES ===',
    '',
  ];
  SYMBOL_REFERENCE_GROUPS.forEach(group => {
    lines.push(`[${group.name}]`);
    group.items.forEach(([symbol, label]) => {
      lines.push(`${symbol === ' ' ? 'SPACE' : symbol} = ${label}`);
    });
    lines.push('');
  });
  lines.push('=== COMPLETE SYMBOL LIST ===', '');
  COMPLETE_SYMBOL_REFERENCE_GROUPS.forEach(group => {
    lines.push(`[${group.name}]`);
    group.items.forEach(([symbol, label]) => {
      lines.push(`${symbol === ' ' ? 'SPACE' : symbol} = ${label}`);
    });
    lines.push('');
  });
  return lines.join('\n').trimEnd() + '\n';
}

/** Standalone HTML symbol reference export. */
function buildSymbolReferenceHtml() {
  const exampleSections = SYMBOL_REFERENCE_GROUPS.map(group => `
    <section>
      <h2>${escapeHtml(group.name)}</h2>
      <div class="grid">
        ${group.items.map(([symbol, label]) => `
          <div class="item">
            <span class="glyph">${escapeHtml(symbol === ' ' ? '␠' : symbol)}</span>
            <span class="label">${escapeHtml(label)}</span>
          </div>`).join('\n')}
      </div>
    </section>`).join('\n');
  const listSections = COMPLETE_SYMBOL_REFERENCE_GROUPS.map(group => `
    <section>
      <h2>${escapeHtml(group.name)}</h2>
      <div class="grid">
        ${group.items.map(([symbol, label]) => `
          <div class="item">
            <span class="glyph">${escapeHtml(symbol === ' ' ? '␠' : symbol)}</span>
            <span class="label">${escapeHtml(label)}</span>
          </div>`).join('\n')}
      </div>
    </section>`).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>TERRASCII ASCII & Symbol Reference</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 24px; background: #0f1218; color: #e8eaf2; font-family: monospace; }
  h1 { margin: 0 0 8px; color: #5bf5c8; font-size: 22px; }
  h2 { margin: 22px 0 10px; color: #ffcc44; font-size: 15px; text-transform: uppercase; letter-spacing: 1.5px; }
  .meta { color: #9aa3b8; font-size: 12px; margin-bottom: 16px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 6px; }
  .item { display: grid; grid-template-columns: 34px 1fr; gap: 8px; align-items: center; padding: 7px; border: 1px solid #2a2f3f; background: #151922; border-radius: 4px; }
  .glyph { display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; background: #090b10; border: 1px solid #394052; color: #5bf5c8; font-weight: 700; font-size: 17px; }
  .label { color: #c7ccda; font-size: 12px; }
</style>
</head>
<body>
  <h1>TERRASCII ASCII & Symbol Reference</h1>
  <div class="meta">Exported ${escapeHtml(new Date().toLocaleString())}</div>
  <h2>Terrascii Usage Examples</h2>
  ${exampleSections}
  <h2>Complete Symbol List</h2>
  ${listSections}
</body>
</html>`;
}

function saveSymbolReferenceTxt() {
  dlFile('terrascii_symbol_reference.txt', buildSymbolReferenceText());
  toast('Saved symbol reference (.txt)');
}

function saveSymbolReferenceHtml() {
  dlFile('terrascii_symbol_reference.html', buildSymbolReferenceHtml(), 'text/html;charset=utf-8');
  toast('Saved symbol reference (.html)');
}

function copySymbolReferenceText() {
  copyTextToClipboard(buildSymbolReferenceText(), 'Copied symbol reference');
}

function copySymbolReferenceSymbol(symbol, label) {
  copyTextToClipboard(symbol, `Copied ${label}`);
}

/** Clipboard helper with a textarea fallback for file:// contexts. */
function copyTextToClipboard(text, message = 'Copied') {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => toast(message)).catch(() => fallbackCopyText(text, message));
    return;
  }
  fallbackCopyText(text, message);
}

function fallbackCopyText(text, message) {
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  el.style.position = 'fixed';
  el.style.left = '-9999px';
  document.body.appendChild(el);
  el.select();
  try {
    document.execCommand('copy');
    toast(message);
  } catch (_) {
    toast('Copy failed');
  }
  document.body.removeChild(el);
}

/* ════════════════════════════════════════════
   PALETTE BUILD
   Builds the sidebar symbol palette from the categories array.
   Symbols show a tooltip with their name on hover.
════════════════════════════════════════════ */
function buildPalette() {
  document.querySelectorAll('[data-palette-host]').forEach(area => renderPaletteInto(area));
  renderBrushMix();
  refreshActiveBtns();
}

/** Renders the active layer palette into one palette host. */
function renderPaletteInto(area) {
  if (!area) return;
  area.innerHTML = '';
  for (const cat of categories) {
    if (!cat.symbols.length) continue;
    const block = document.createElement('div');
    block.className = 'cat-block';

    const hdr = document.createElement('div');
    hdr.className = 'cat-header';
    const dot = document.createElement('span');
    dot.className = 'cat-dot'; dot.style.background = cat.color;
    const lbl = document.createElement('span');
    lbl.className = 'cat-lbl'; lbl.textContent = cat.name;
    hdr.append(dot, lbl);

    const row = document.createElement('div');
    row.className = 'sym-row';
    cat.symbols.forEach(sym => row.appendChild(makeSymBtn(sym, cat)));

    block.append(hdr, row);
    area.appendChild(block);
  }
}

/** Creates a clickable symbol button for the sidebar palette. */
function makeSymBtn(sym, cat) {
  Object.assign(sym, normalizePaletteDefaults(sym));
  const btn = document.createElement('button');
  btn.className = 'sym-btn';
  btn.style.fontFamily = resolveFontPreference(sym.fontFamily);
  btn.dataset.char = sym.char;
  btn.dataset.paletteId = sym.id || '';
  btn.textContent = sym.char === ' ' ? '·' : sym.char;
  btn.style.color = sym.color || cat.color || 'var(--text)';
  btn.onclick = () => {
    if (brushMixEnabled) {
      toggleBrushMixSymbol(sym, cat);
      return;
    }
    selectPaletteSymbol(sym, cat);
  };
  const tip = document.createElement('span');
  tip.className = 'tip'; tip.textContent = sym.name;
  btn.appendChild(tip);
  return btn;
}

/** Refreshes the active highlight on all palette buttons to match currentChar. */
function refreshActiveBtns() {
  document.querySelectorAll('.sym-btn').forEach(btn => {
    const ch = btn.dataset.char;
    btn.classList.toggle('active', brushMixEnabled ? isInBrushMix(ch) : ch === currentChar);
  });
  document.querySelectorAll('.sheet-sym-btn').forEach(btn => {
    const ch = btn.dataset.char;
    btn.classList.toggle('active', brushMixEnabled ? isInBrushMix(ch) : ch === currentChar);
  });
  updateSelIndicator();
  updateToolbarSymbol();
}

/** Updates the "active symbol" indicator in the sidebar header. */
function updateSelIndicator() {
  const indicators = [
    {
      charEl: document.getElementById('sel-char'),
      nameEl: document.getElementById('sel-name'),
    },
    {
      charEl: document.getElementById('symbol-panel-sel-char'),
      nameEl: document.getElementById('symbol-panel-sel-name'),
    },
  ].filter(entry => entry.charEl);
  if (!indicators.length) return;
  if (brushMixEnabled) {
    indicators.forEach(({ charEl, nameEl }) => {
      charEl.textContent = brushMix.length || '0';
      charEl.style.color = 'var(--accent)';
      charEl.style.borderColor = 'var(--accent)';
      if (nameEl) nameEl.textContent = `Mix ${brushMix.length}`;
    });
    return;
  }
  indicators.forEach(({ charEl, nameEl }) => {
    charEl.textContent = currentChar === ' ' ? '·' : currentChar;
    charEl.style.color = currentColor || 'var(--accent)';
    charEl.style.borderColor = currentColor || 'var(--accent)';
    if (nameEl) nameEl.textContent = selectedSymbolName();
  });
}

/* ════════════════════════════════════════════
   CELL INTERACTIONS
   onCellDown / onCellEnter handle all painting, erasing, filling,
   selection dragging, and river point picking from a single event source.
════════════════════════════════════════════ */
function onCellDown(e) {
  e.preventDefault();
  if (e.shiftKey && e.button === 0) {
    e.stopPropagation();
    beginMousePan(e);
    return;
  }
  const mi = parseInt(e.target.dataset.mi);
  const r  = parseInt(e.target.dataset.r);
  const c  = parseInt(e.target.dataset.c);

  // River / stream pick mode — intercept click to set source or destination coordinate
  if (riverPickPending) {
    const mr = Math.floor(mi / GRID_COLS), mc = mi % GRID_COLS;
    const wx = mc * TILE_W + c;
    const wy = mr * TILE_H + r;
    finishPick(wx, wy);
    toast(`Point set: (${wx}, ${wy})`);
    return;
  }

  // Road / path pick mode — same mechanism as river pick
  if (roadPickPending) {
    const mr = Math.floor(mi / GRID_COLS), mc = mi % GRID_COLS;
    const wx = mc * TILE_W + c;
    const wy = mr * TILE_H + r;
    finishRoadPick(wx, wy);
    toast(`Road point set: (${wx}, ${wy})`);
    return;
  }

  // Pan mode: only activate the tapped map, no painting or selection
  if (interactionMode === 'pan') {
    if (mi !== activeMap) selectMap(mi);
    return;
  }

  if (mode === 'select') {
    if (mi !== activeMap) selectMap(mi);
    clearSelection();
    isSelecting = true;
    selStart = {r, c};
    sel = {mi, r0:r, c0:c, r1:r, c1:c};
    renderSelection();
    return;
  }

  isPainting = true;
  if (mi !== activeMap) selectMap(mi);
  // Push undo snapshot at the start of a new paint stroke (once per mousedown, not per cell)
  if (mode !== 'select' && !_strokeUndoPushed) { pushUndo(); _strokeUndoPushed = true; }
  applyToCell(e.target);
}

function onCellEnter(e) {
  const cell = e.target;
  if (!cell.dataset.mi) return;
  if (interactionMode === 'pan') return; // pan mode: no painting or drag
  const mi = parseInt(cell.dataset.mi);
  const r  = parseInt(cell.dataset.r);
  const c  = parseInt(cell.dataset.c);
  const mr = Math.floor(mi / GRID_COLS), mc = mi % GRID_COLS;
  // Update status bar with tile, cell, and world coordinates
  document.getElementById('coord-bar').textContent =
    `Map[${mc},${mr}] · cell(${c},${r}) · world(${mc*TILE_W+c},${mr*TILE_H+r})`;
  lastHover = {mi, r, c};

  if (mode === 'select' && isSelecting && mi === activeMap) {
    sel = {mi,
      r0: Math.min(selStart.r, r), c0: Math.min(selStart.c, c),
      r1: Math.max(selStart.r, r), c1: Math.max(selStart.c, c)};
    renderSelection();
    return;
  }
  if (isPainting) applyToCell(cell);
}

/**
 * Applies the current brush to a cell and all cells within brushRadius.
 * Handles paint (write currentChar), erase (write space), and fill (flood-fill).
 * For fill mode, the undo snapshot was already pushed in onCellDown.
 */
function applyToCell(cell) {
  if (!cell.dataset.mi) return;
  const mi = parseInt(cell.dataset.mi);
  const r  = parseInt(cell.dataset.r);
  const c  = parseInt(cell.dataset.c);

  if (mode === 'fill') {
    floodFill(mi, r, c, maps[mi][r][c]);
    refreshMap(mi);
    scheduleAutosave();
    return;
  }

  const rad = brushRadii[brushSize] || 0;

  // Paint all cells within the brush radius (square brush)
  for (let dr = -rad; dr <= rad; dr++) {
    for (let dc = -rad; dc <= rad; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= TILE_H || nc < 0 || nc >= TILE_W) continue;
      const picked = mode === 'erase' ? { char: ' ', color: '' } : pickBrushSymbol();
      const ch = picked.char;
      const col = picked.color || '';
      maps[mi][nr][nc] = ch;
      const key = `${mi},${nr},${nc}`;
      if (col) cellColors[key] = col; else delete cellColors[key];
      // Update the DOM cell directly for performance (avoid a full refreshMap on every move)
      const domCell = document.querySelector(`.cell[data-mi="${mi}"][data-r="${nr}"][data-c="${nc}"]`);
      if (domCell) { domCell.textContent = ch === ' ' ? '' : ch; applyColor(domCell, ch, col); }
    }
  }
  scheduleAutosave();
}

/**
 * Flood fill within a single tile.
 * Supports both 4-connected (cardinal) and 8-connected (diagonal) modes,
 * controlled by the global `fillConn` variable.
 * Replaces all contiguous cells matching `target` with the active brush symbol or mix.
 */
function floodFill(mi, r, c, target) {
  if (target === currentChar && (!brushMixEnabled || brushMix.length === 0)) return;
  const stack = [[r, c]], vis = new Set();
  // 4-connected neighbours (cardinal directions)
  const dirs4 = [[-1,0],[1,0],[0,-1],[0,1]];
  // 8-connected adds the four diagonals
  const dirs8 = [...dirs4, [-1,-1],[-1,1],[1,-1],[1,1]];
  const dirs  = fillConn === 8 ? dirs8 : dirs4;

  while (stack.length) {
    const [cr, cc] = stack.pop();
    const k = cr * TILE_W + cc;
    if (vis.has(k)) continue;
    if (cr < 0 || cr >= TILE_H || cc < 0 || cc >= TILE_W) continue;
    if (maps[mi][cr][cc] !== target) continue;
    vis.add(k);
    const picked = pickBrushSymbol();
    maps[mi][cr][cc] = picked.char;
    const ck = `${mi},${cr},${cc}`;
    if (picked.color) cellColors[ck] = picked.color; else delete cellColors[ck];
    for (const [dr, dc] of dirs) stack.push([cr+dr, cc+dc]);
  }
}

/**
 * Re-renders all cells in tile `mi` from the maps[][] data.
 * Called after any programmatic map write (generation, paste, etc.).
 */
function refreshMap(mi) {
  document.querySelectorAll(`.cell[data-mi="${mi}"]`).forEach(cell => {
    const r = parseInt(cell.dataset.r), c = parseInt(cell.dataset.c);
    const ch = maps[mi][r][c];
    cell.textContent = ch === ' ' ? '' : ch;
    applyColor(cell, ch, cellColors[`${mi},${r},${c}`] || '');
  });
}

/** Sets the active tile and updates the active-map border highlight. */
function selectMap(i) {
  clearSelection();
  activeMap = i;
  document.querySelectorAll('.map-tile').forEach((t, idx) =>
    t.classList.toggle('active-map', idx === i));
}

/** Switches the editor brush mode and updates toolbar button states. */
function setMode(m) {
  if (m !== 'select') clearSelection();
  mode = m;
  ['paint','erase','fill','select'].forEach(nm => {
    const el = document.getElementById('mode' + nm.charAt(0).toUpperCase() + nm.slice(1));
    if (el) el.classList.toggle('active', nm === m);
  });
  document.getElementById('world-grid').style.cursor = m === 'select' ? 'default' : 'crosshair';
  updateToolbarMode();
}

/* ════════════════════════════════════════════
   GRID CONFIG
════════════════════════════════════════════ */
function openGridConfig() {
  document.getElementById('cfg-cols').value = GRID_COLS;
  document.getElementById('cfg-rows').value = GRID_ROWS;
  document.getElementById('cfg-tw').value   = TILE_W;
  document.getElementById('cfg-th').value   = TILE_H;
  document.getElementById('cfg-cell').value = CELL_PX;
  openModal('modal-grid');
}

function applyGridConfig() {
  GRID_COLS = clamp(parseInt(document.getElementById('cfg-cols').value)||3, 1, 10);
  GRID_ROWS = clamp(parseInt(document.getElementById('cfg-rows').value)||3, 1, 10);
  TILE_W    = clamp(parseInt(document.getElementById('cfg-tw').value)||18,  1, 64);
  TILE_H    = clamp(parseInt(document.getElementById('cfg-th').value)||18,  1, 64);
  CELL_PX   = clamp(parseInt(document.getElementById('cfg-cell').value)||22, 12, 40);
  closeModal('modal-grid');
  initMaps();
  buildGrid();
  scheduleAutosave();
  toast('Grid updated');
}

/* ════════════════════════════════════════════
   PALETTE EDITOR
════════════════════════════════════════════ */
function openPaletteEditor()  { renderPalEd(); updateColorClipUI(); openModal('modal-palette'); }
function closePaletteEditor() { closePaletteSaveDropdown(); closeModal('modal-palette'); buildPalette(); scheduleAutosave(); }

function updateColorClipUI() {
  const swatch = document.getElementById('color-clip-swatch');
  const val    = document.getElementById('color-clip-val');
  if (!swatch || !val) return;
  if (colorClip) {
    swatch.style.background = colorClip;
    swatch.style.borderColor = colorClip;
    val.textContent = colorClip;
    val.style.color = colorClip;
  } else {
    swatch.style.background = '#2a2f3f';
    swatch.style.borderColor = 'var(--border2)';
    val.textContent = 'empty';
    val.style.color = 'var(--text3)';
  }
}

/** Returns a deep-cloned, sanitised snapshot of the active layer palette. */
function buildPalettePayload() {
  const layer = activeLayer();
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    layer: {
      id: layer?.id || 'terrain',
      name: layer?.name || 'Layer',
    },
    categories: categoriesForJsonExport(layer?.categories || []),
  };
}

/** Normalises imported palette categories so the editor can safely consume them. */
function sanitizePaletteCategories(rawCategories) {
  if (!Array.isArray(rawCategories)) return null;
  return rawCategories.map(cat => ({
    id: cat && cat.id ? String(cat.id) : uid(),
    name: cat && cat.name ? String(cat.name) : 'Category',
    color: cat && cat.color ? String(cat.color) : '#aaaaaa',
    symbols: Array.isArray(cat?.symbols) ? cat.symbols.map(sym => ({
      ...(sym?.biomeData ? { biomeData: deepClone(sym.biomeData) } : {}),
      ...(sym?.semantic && typeof sym.semantic === 'object' ? { semantic: deepClone(sym.semantic) } : {}),
      ...(Array.isArray(sym?.tags) ? { tags: deepClone(sym.tags) } : {}),
      ...(typeof sym?.fontFamily === 'string' ? { fontFamily: sym.fontFamily } : {}),
      ...normalizePaletteDefaults(sym),
      char: sym && sym.char !== undefined ? String(sym.char) : ' ',
      name: sym && sym.name ? String(sym.name) : String(sym?.char ?? 'Symbol'),
      color: sym && sym.color ? String(sym.color) : (cat && cat.color ? String(cat.color) : '#aaaaaa'),
    })) : [],
  }));
}

/** Returns the built-in starter palette for a given layer id. */
function defaultPaletteForLayerId(layerId) {
  if (layerId === 'underground') return deepClone(UNDERGROUND_STARTER);
  if (layerId === 'structures') return deepClone(STRUCTURES_STARTER);
  return deepClone(DEFAULT_CATEGORIES);
}

/** Applies imported categories to the active layer and refreshes palette UI. */
function applyImportedPalette(categoriesIn) {
  const cleaned = sanitizePaletteCategories(categoriesIn);
  if (!cleaned || cleaned.length === 0) {
    toast('No palette categories found');
    return false;
  }

  const layer = activeLayer();
  if (!layer) return false;
  layer.categories = cleaned;
  brushMixEnabled = false;
  brushMix = [];
  syncLayerRefs();
  buildPalette();
  buildLayerPanel();
  buildGenSymList();
  buildWaterSymSelects();
  renderPalEd();
  scheduleAutosave();
  return true;
}

/** Resets the active layer palette to its built-in default starter palette. */
function resetActivePaletteToDefault() {
  const layer = activeLayer();
  if (!layer) return;

  layer.categories = defaultPaletteForLayerId(layer.id);
  brushMixEnabled = false;
  brushMix = [];
  syncLayerRefs();

  const firstCat = layer.categories.find(c => c.symbols.length > 0);
  if (firstCat) {
    const firstSym = firstCat.symbols[0];
    selectPaletteSymbol(firstSym, firstCat);
  }

  buildPalette();
  buildLayerPanel();
  buildGenSymList();
  buildWaterSymSelects();
  renderPalEd();
  updateToolbarSymbol();
  scheduleAutosave();
  toast(`Reset ${layer.name} palette to defaults`);
}

/** Builds a plain-text palette export that includes a machine-readable payload block. */
function buildPaletteTextExport() {
  const payload = buildPalettePayload();
  const lines = [];
  lines.push('TERRASCII PALETTE EXPORT');
  lines.push(`Exported: ${new Date().toLocaleString()}`);
  lines.push(`Layer: ${payload.layer.name}`);
  lines.push(`Layer ID: ${payload.layer.id}`);
  lines.push(`Categories: ${payload.categories.length}`);
  lines.push('');
  payload.categories.forEach((cat, i) => {
    lines.push(`[Category ${i + 1}] ${cat.name} | ${cat.color || 'no color'}`);
    cat.symbols.forEach(sym => {
      lines.push(`  ${sym.char} = ${sym.name} | ${sym.color || 'no color'}`);
    });
    lines.push('');
  });
  lines.push('--- BEGIN TERRASCII PALETTE JSON ---');
  lines.push(JSON.stringify(payload, null, 2));
  lines.push('--- END TERRASCII PALETTE JSON ---');
  return lines.join('\n');
}

/** Builds a standalone HTML palette export with an embedded JSON payload. */
function buildPaletteHtmlExport() {
  const payload = buildPalettePayload();
  const scriptOpen = '<script id="terrascii-palette-data" type="application/json">';
  const scriptClose = '</scr' + 'ipt>';
  const rows = payload.categories.map(cat => `
    <section class="cat">
      <h2>${escapeHtml(cat.name)}</h2>
      <div class="meta">Color: ${escapeHtml(cat.color || 'no color')}</div>
      <div class="symbols">
        ${cat.symbols.map(sym => `
          <div class="sym">
            <span class="glyph" style="color:${escapeHtml(sym.color || cat.color || '#e8eaf2')}">${escapeHtml(sym.char === ' ' ? '·' : sym.char)}</span>
            <span class="name">${escapeHtml(sym.name)}</span>
            <span class="color">${escapeHtml(sym.color || cat.color || 'no color')}</span>
          </div>`).join('')}
      </div>
    </section>`).join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(projectName)} - Palette Export</title>
  <style>
    body { margin: 0; padding: 24px; background: #0f1218; color: #e8eaf2; font-family: monospace; }
    h1 { margin: 0 0 8px; font-size: 22px; }
    .meta { color: #9aa3b8; font-size: 12px; margin-bottom: 18px; }
    .cat { margin-bottom: 18px; padding: 14px; border: 1px solid #2a2f3f; border-radius: 8px; background: #151922; }
    .cat h2 { margin: 0 0 6px; font-size: 16px; }
    .symbols { display: grid; gap: 6px; margin-top: 10px; }
    .sym { display: grid; grid-template-columns: 40px 1fr auto; gap: 10px; align-items: center; }
    .glyph { font-size: 18px; font-weight: 700; }
    .name, .color { color: #c7ccda; }
  </style>
</head>
<body>
  <h1>${escapeHtml(projectName)} - Palette Export</h1>
  <div class="meta">Exported ${escapeHtml(new Date().toLocaleString())} | layer ${escapeHtml(payload.layer.name)}</div>
  ${rows || '<p>No categories.</p>'}
  ${scriptOpen}${JSON.stringify(payload).replace(/</g, '\\u003c')}${scriptClose}
</body>
</html>`;
}

/** Saves the active layer palette as .json. */
function savePaletteJson() {
  const payload = buildPalettePayload();
  const slug = `${projectSlug()}_${payload.layer.id || 'palette'}`;
  dlFile(`${slug}_palette.json`, JSON.stringify(payload, null, 2));
  toast(`Saved ${payload.layer.name} palette (.json)`);
}

/** Saves the active layer palette as .txt. */
function savePaletteTxt() {
  const payload = buildPalettePayload();
  const slug = `${projectSlug()}_${payload.layer.id || 'palette'}`;
  dlFile(`${slug}_palette.txt`, buildPaletteTextExport());
  toast(`Saved ${payload.layer.name} palette (.txt)`);
}

/** Saves the active layer palette as .html. */
function savePaletteHtml() {
  const payload = buildPalettePayload();
  const slug = `${projectSlug()}_${payload.layer.id || 'palette'}`;
  dlFile(`${slug}_palette.html`, buildPaletteHtmlExport(), 'text/html;charset=utf-8');
  toast(`Saved ${payload.layer.name} palette (.html)`);
}

function openPaletteImport() {
  document.getElementById('palette-import-input').click();
}

/** Parses palette data from JSON, TXT, or HTML exports. */
function parsePaletteImport(text) {
  const trimmed = text.trim();

  // Direct JSON export
  try {
    const obj = JSON.parse(trimmed);
    if (obj && (Array.isArray(obj.categories) || Array.isArray(obj.palette?.categories))) {
      return {
        categories: obj.categories || obj.palette.categories,
      };
    }
  } catch (_) {}

  // HTML export with embedded JSON payload
  if (/<html[\s>]/i.test(trimmed) || /terrascii-palette-data/i.test(trimmed)) {
    try {
      const doc = new DOMParser().parseFromString(trimmed, 'text/html');
      const script = doc.getElementById('terrascii-palette-data');
      if (script?.textContent) {
        const obj = JSON.parse(script.textContent);
        if (obj && Array.isArray(obj.categories)) return { categories: obj.categories };
      }
    } catch (_) {}
  }

  // TXT export with an embedded JSON block
  const m = trimmed.match(/--- BEGIN TERRASCII PALETTE JSON ---\s*([\s\S]*?)\s*--- END TERRASCII PALETTE JSON ---/i);
  if (m) {
    const obj = JSON.parse(m[1]);
    if (obj && Array.isArray(obj.categories)) return { categories: obj.categories };
  }

  return null;
}

/** Imports a palette from .json, .txt, or .html and replaces the active layer palette. */
async function importPalette(event) {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const parsed = parsePaletteImport(await file.text());
    if (!parsed) { toast('No palette found in file'); return; }
    if (!applyImportedPalette(parsed.categories)) return;
    toast(`Imported palette from ${file.name}`);
  } catch (e) {
    toast('Failed to parse palette file');
  }
}

/** Toggles the palette save dropdown open/closed. */
function togglePaletteSaveDropdown(btn) {
  const dd = document.getElementById('palette-save-dropdown');
  if (!dd) return;
  const shouldOpen = !dd.classList.contains('open');
  closePaletteSaveDropdown();
  if (shouldOpen) {
    dd.classList.add('open');
    setTimeout(() => document.addEventListener('click', closePaletteSaveDropdown, { once: true }), 0);
  }
}

/** Closes the palette save dropdown. */
function closePaletteSaveDropdown() {
  const dd = document.getElementById('palette-save-dropdown');
  if (dd) dd.classList.remove('open');
}

function renderPalEd() {
  const body = document.getElementById('palette-editor-body');
  body.innerHTML = '';

  categories.forEach((cat, ci) => {
    const card = document.createElement('div');
    card.className = 'cat-card';

    // ── Category header ──
    const hdr = document.createElement('div');
    hdr.className = 'cat-card-hdr';

    // Reorder category arrows
    const catArrows = mkArrows(
      ci > 0                      ? () => { swap(categories, ci-1, ci); renderPalEd(); } : null,
      ci < categories.length - 1  ? () => { swap(categories, ci, ci+1); renderPalEd(); } : null,
    );

    const cCol  = mkColorInput(cat.color, v => cat.color = v);
    const cName = mkTextInput(cat.name, 'Category name', v => cat.name = v, true);
    const delCat = mkBtn('✕ Delete', 'red', () => { categories.splice(ci,1); renderPalEd(); });

    hdr.append(catArrows, cCol, cName, delCat);
    card.appendChild(hdr);

    // ── Symbols ──
    const symList = document.createElement('div');
    symList.className = 'sym-edit-list';

    cat.symbols.forEach((sym, si) => {
      const row = document.createElement('div');
      row.className = 'sym-edit-row';
      row.dataset.symbolId = sym.id || '';

      const symArrows = mkArrows(
        si > 0                      ? () => { swap(cat.symbols, si-1, si); renderPalEd(); } : null,
        si < cat.symbols.length - 1 ? () => { swap(cat.symbols, si, si+1); renderPalEd(); } : null,
      );

      const prev = document.createElement('div');
      prev.className = 'sym-preview';
      prev.textContent = sym.char === ' ' ? '·' : sym.char;
      prev.style.color = sym.color || cat.color;
      prev.style.fontFamily = resolveFontPreference(sym.fontFamily);

      const sChar = mkTextInput(sym.char, 'A', v => {
        if (v && isMapGlyph(v)) sym.char = v;
        prev.textContent = sym.char === ' ' ? '·' : sym.char;
      }, false, '60px');

      const sName = mkTextInput(sym.name, 'Name', v => sym.name = v, true);

      const sCol = mkColorInput(sym.color || cat.color, v => {
        sym.color = v; prev.style.color = v;
      }, 'Symbol color');

      // Copy/paste color buttons
      const cpyCol = mkBtn('⎘', '', () => {
        colorClip = sym.color || cat.color;
        cpyCol.style.borderColor = colorClip;
        cpyCol.style.color = colorClip;
        setTimeout(() => {
          cpyCol.style.borderColor = '';
          cpyCol.style.color = '';
        }, 1200);
        updateColorClipUI();
        toast(`Color copied  ${colorClip}`);
      }, '4px 6px');
      cpyCol.title = 'Copy this color';
      cpyCol.style.fontSize = '13px';

      const pstCol = mkBtn('⧉', '', () => {
        if (!colorClip) { toast('No color in clipboard'); return; }
        sym.color = colorClip;
        sCol.value = colorClip;
        prev.style.color = colorClip;
        toast(`Color pasted  ${colorClip} → ${sym.name}`);
      }, '4px 6px');
      pstCol.title = 'Paste copied color';
      pstCol.style.fontSize = '13px';

      const delSym = mkBtn('✕', 'red', () => { cat.symbols.splice(si,1); renderPalEd(); }, '4px 6px');

      const defaultsBtn = mkBtn('Tile…', '', () => openSymbolDefaults(sym, cat), '4px 6px');
      defaultsBtn.title = 'Edit this symbol’s saved footprint and colors';
      const libraryBtn = mkBtn('Library…', '', () => openPaletteLibrary(cat, sym), '4px 6px');
      libraryBtn.title = 'Choose a replacement from the Symbol Library';
      row.append(symArrows, prev, sChar, libraryBtn, sName, sCol, defaultsBtn, cpyCol, pstCol, delSym);
      symList.appendChild(row);
    });

    // ── Add symbol row ──
    const addRow = document.createElement('div');
    addRow.className = 'sym-edit-row';
    addRow.style.marginTop = '3px';

    const nChar = mkTextInput('', 'A', null, false, '60px');
    const nName = mkTextInput('', 'Symbol name…', null, true);
    const nCol  = mkColorInput(cat.color, null, 'Color');
    const addBtn = mkBtn('+ Add', 'green', () => {
      const ch = nChar.value;
      if (!isMapGlyph(ch)) { toast('Use one printable symbol'); return; }
      pushUndo();
      cat.symbols.push({ id: 'palette-' + uid(), char: ch, name: nName.value || ch, color: nCol.value, width: 1, height: 1, background: '' });
      nChar.value = ''; nName.value = '';
      renderPalEd();
    });

    const libraryAdd = mkBtn('Add from library…', '', () => openPaletteLibrary(cat));
    addRow.append(nChar, nName, nCol, addBtn, libraryAdd);
    card.append(symList, addRow);
    body.appendChild(card);
  });
}

function addCategory() {
  categories.push({ id: uid(), name: 'New Category', color: '#aaaaaa', symbols: [] });
  renderPalEd();
}

// ── DOM builder helpers ──
function swap(arr, a, b) { [arr[a], arr[b]] = [arr[b], arr[a]]; }

function mkArrows(upFn, dnFn) {
  const col = document.createElement('div');
  col.className = 'arrow-col';
  const u = document.createElement('button'); u.className = 'arr-btn'; u.textContent = '▲';
  const d = document.createElement('button'); d.className = 'arr-btn'; d.textContent = '▼';
  if (upFn) u.onclick = upFn; else u.disabled = true;
  if (dnFn) d.onclick = dnFn; else d.disabled = true;
  col.append(u, d);
  return col;
}

function mkColorInput(val, onChange, title) {
  const el = document.createElement('input');
  el.type = 'color'; el.value = val || '#aaaaaa';
  if (title) el.title = title;
  if (onChange) el.oninput = e => onChange(e.target.value);
  return el;
}

function mkTextInput(val, placeholder, onChange, flex, width, maxLen) {
  const el = document.createElement('input');
  el.type = 'text'; el.value = val; el.placeholder = placeholder;
  if (flex) el.className = 'flex1';
  if (width) el.style.width = width;
  if (maxLen) el.maxLength = maxLen;
  if (onChange) el.oninput = e => onChange(e.target.value);
  return el;
}

function mkBtn(label, cls, onClick, padding) {
  const el = document.createElement('button');
  el.className = `sbtn ${cls||''}`.trim();
  el.textContent = label;
  if (padding) el.style.padding = padding;
  if (onClick) el.onclick = onClick;
  return el;
}

/* ════════════════════════════════════════════
   MAP TEXT EXPORT
════════════════════════════════════════════ */

/**
 * Returns the tile at index `mi` as a plain-text string using the active layer only.
 * Used internally by the composite exporter — prefer mapToTextComposite() for user-facing exports.
 */
function mapToText(mi) {
  return maps[mi].map(row => row.join('')).join('\n');
}

/**
 * Returns the tile at index `mi` as a plain-text string composited across all visible layers.
 * Walks layers in render order (underground → terrain → structures) and uses the
 * topmost visible non-empty character for each cell — matching exactly what the user sees on screen.
 */
function mapToTextComposite(mi) {
  const rows = [];
  for (let r = 0; r < TILE_H; r++) {
    let row = '';
    for (let c = 0; c < TILE_W; c++) {
      row += getCompositeCell(mi, r, c).ch;
    }
    rows.push(row);
  }
  return rows.join('\n');
}

/** Returns the visible character and color for one cell after compositing layers. */
function getCompositeCell(mi, r, c) {
  let ch = ' ';
  let color = '';
  for (const layer of [layers[1], layers[0], layers[2]]) {
    if (!layer.visible) continue;
    const layerCh = layer.maps[mi]?.[r]?.[c] ?? ' ';
    if (layerCh === ' ') continue;
    ch = layerCh;
    color = layer.cellColors[`${mi},${r},${c}`] || colorForChar(layerCh, layer.categories) || '';
  }
  return { ch, color };
}

/** Returns the character and color for one cell from a specific layer only. */
function getLayerCell(layer, mi, r, c) {
  const ch = layer.maps[mi]?.[r]?.[c] ?? ' ';
  const color = ch === ' '
    ? ''
    : layer.cellColors[`${mi},${r},${c}`] || colorForChar(ch, layer.categories) || '';
  return { ch, color };
}

/** Returns the active project name as a filesystem-safe slug. */
function projectSlug() {
  return projectName.replace(/[^a-z0-9_\-]/gi, '_') || 'project';
}

/** Returns true when a map is selected, otherwise shows a toast and aborts. */
function requireActiveMap() {
  if (activeMap < 0) {
    toast('Select a map first');
    return false;
  }
  return true;
}

/** Returns the tile row/column for a map index. */
function mapCoords(mi) {
  return {
    col: mi % GRID_COLS,
    row: Math.floor(mi / GRID_COLS),
  };
}

/** Escapes a string for safe HTML injection. */
function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Renders one composite map as inline-color HTML. */
function mapToHtmlComposite(mi) {
  const rows = [];
  for (let r = 0; r < TILE_H; r++) {
    let row = '';
    for (let c = 0; c < TILE_W; c++) {
      const cell = getCompositeCell(mi, r, c);
      const safe = cell.ch === ' ' ? ' ' : escapeHtml(cell.ch);
      row += cell.color ? `<span style="color:${cell.color}">${safe}</span>` : safe;
    }
    rows.push(row);
  }
  return `<pre class="ascii-map">${rows.join('\n')}</pre>`;
}

/** Returns one map as plain text from the active layer only. */
function mapToTextActiveLayer(mi) {
  return mapToTextLayer(activeLayer(), mi);
}

/** Returns one map as plain text from a specific layer. */
function mapToTextLayer(layer, mi) {
  const rows = [];
  for (let r = 0; r < TILE_H; r++) {
    let row = '';
    for (let c = 0; c < TILE_W; c++) {
      row += getLayerCell(layer, mi, r, c).ch;
    }
    rows.push(row);
  }
  return rows.join('\n');
}

/** Renders one map as inline-color HTML from the active layer only. */
function mapToHtmlActiveLayer(mi) {
  return mapToHtmlLayer(activeLayer(), mi);
}

/** Renders one map as inline-color HTML from a specific layer. */
function mapToHtmlLayer(layer, mi) {
  const rows = [];
  for (let r = 0; r < TILE_H; r++) {
    let row = '';
    for (let c = 0; c < TILE_W; c++) {
      const cell = getLayerCell(layer, mi, r, c);
      const safe = cell.ch === ' ' ? ' ' : escapeHtml(cell.ch);
      row += cell.color ? `<span style="color:${cell.color}">${safe}</span>` : safe;
    }
    rows.push(row);
  }
  return `<pre class="ascii-map">${rows.join('\n')}</pre>`;
}

/** Returns only palette categories/symbols used by the selected tile. */
function categoriesUsedByTile(categories, tileRows) {
  const usedChars = new Set();
  tileRows.forEach(row => {
    Array.from(row).forEach(ch => {
      if (ch !== ' ') usedChars.add(ch);
    });
  });
  return categories
    .map(cat => ({
      ...cat,
      symbols: cat.symbols.filter(sym => usedChars.has(sym.char)),
    }))
    .filter(cat => cat.symbols.length > 0);
}

/** Returns the non-empty characters used in one layer tile. */
function usedCharsInLayerTile(layer, mi) {
  const used = new Set();
  (layer.maps[mi] || []).forEach(row => {
    const text = Array.isArray(row) ? row.join('') : row;
    Array.from(text).forEach(ch => {
      if (ch !== ' ') used.add(ch);
    });
  });
  return used;
}

/** Returns true when a layer tile contains at least one non-space symbol. */
function layerTileHasData(layer, mi) {
  return usedCharsInLayerTile(layer, mi).size > 0;
}

/** Formats a symbol summary for text exports. */
function symbolSummaryLines(layerEntries) {
  const lines = ['', '=== Symbol Summary ==='];
  let hasSymbols = false;
  layerEntries.forEach(({ layer, usedChars }) => {
    const entries = [];
    layer.categories.forEach(cat => {
      cat.symbols.forEach(sym => {
        if (!usedChars.has(sym.char)) return;
        entries.push({
          char: sym.char,
          name: sym.name,
          color: sym.color || cat.color || '',
          category: cat.name,
        });
      });
    });
    if (!entries.length) return;
    hasSymbols = true;
    lines.push('', `[${layer.name}]`);
    entries.forEach(entry => {
      lines.push(`${entry.char} = ${entry.name} | ${entry.color || 'no color'} | ${entry.category}`);
    });
  });
  if (!hasSymbols) lines.push('No non-empty symbols used.');
  return lines;
}

/** Returns symbol summary objects for a set of layer/character entries. */
function symbolSummaryEntries(layerEntries) {
  return layerEntries.map(({ layer, usedChars }) => ({
    layer,
    entries: layer.categories.flatMap(cat =>
      cat.symbols
        .filter(sym => usedChars.has(sym.char))
        .map(sym => ({
          char: sym.char,
          name: sym.name,
          color: sym.color || cat.color || '',
          category: cat.name,
        }))
    ),
  })).filter(group => group.entries.length > 0);
}

/** Formats a symbol summary for the full project text export. */
function projectSymbolSummaryEntries() {
  const total = GRID_COLS * GRID_ROWS;
  return layers.map(layer => {
    const usedChars = new Set();
    for (let mi = 0; mi < total; mi++) {
      usedCharsInLayerTile(layer, mi).forEach(ch => usedChars.add(ch));
    }
    return { layer, usedChars };
  });
}

/** Formats a symbol summary for the full project text export. */
function projectSymbolSummaryLines() {
  return symbolSummaryLines(projectSymbolSummaryEntries());
}

/** Formats a symbol summary for the selected active-layer text export. */
function selectedMapSymbolSummaryLines(mi) {
  const layer = activeLayer();
  return symbolSummaryLines([{ layer, usedChars: usedCharsInLayerTile(layer, mi) }]);
}

/** Formats a symbol summary for the selected active-layer HTML export. */
function selectedMapSymbolSummaryHtml(mi) {
  const layer = activeLayer();
  return symbolSummaryHtml([{ layer, usedChars: usedCharsInLayerTile(layer, mi) }]);
}

/** Renders symbol summary data for HTML exports. */
function symbolSummaryHtml(layerEntries) {
  const groups = symbolSummaryEntries(layerEntries);
  if (!groups.length) return '<section class="summary"><h2>Symbol Summary</h2><p class="empty-summary">No non-empty symbols used.</p></section>';
  const content = groups.map(group => `
    <section class="summary-layer">
      <h3>${escapeHtml(group.layer.name)}</h3>
      <div class="summary-grid">
        ${group.entries.map(entry => `
          <div class="summary-row">
            <span class="summary-symbol" style="color:${entry.color || '#e8eaf2'}">${escapeHtml(entry.char)}</span>
            <span>${escapeHtml(entry.name)}</span>
            <span>${escapeHtml(entry.color || 'no color')}</span>
            <span>${escapeHtml(entry.category)}</span>
          </div>`).join('\n')}
      </div>
    </section>`).join('\n');
  return `<section class="summary"><h2>Symbol Summary</h2>${content}</section>`;
}

/** Builds the selected-map JSON payload from the project schema, scoped to one tile and one layer. */
function buildSelectedMapJSON() {
  const project = deepClone(buildProjectJSON());
  const mi = activeMap;
  const layer = deepClone(project.layers[activeLayerIdx]);

  project.activeLayerIdx = 0;

  layer.maps = [deepClone(layer.maps[mi])];
  layer.categories = categoriesForJsonExport(categoriesUsedByTile(layer.categories, layer.maps[0]));
  const selectedColors = {};
  const prefix = `${mi},`;
  if (layer.cellColors) {
    Object.entries(layer.cellColors).forEach(([key, color]) => {
      if (key.startsWith(prefix)) selectedColors[key.replace(prefix, '0,')] = color;
    });
  }
  layer.cellColors = selectedColors;
  project.layers = [layer];
  return project;
}

/** Builds a plain-text export for the entire project, separated by layer. */
function buildProjectTextExport() {
  const total = GRID_COLS * GRID_ROWS;
  const lines = [
    'TERRASCII PROJECT EXPORT',
    `Project: ${projectName}`,
    `Exported: ${new Date().toISOString()}`,
    `Grid: ${GRID_COLS}x${GRID_ROWS} tiles`,
    `Tile size: ${TILE_W}x${TILE_H} cells`,
  ];
  let hasMaps = false;
  layers.forEach(layer => {
    const layerLines = [];
    for (let mi = 0; mi < total; mi++) {
      if (!layerTileHasData(layer, mi)) continue;
      const { col, row } = mapCoords(mi);
      layerLines.push('', `=== Map [${col},${row}] ===`, mapToTextLayer(layer, mi));
    }
    if (!layerLines.length) return;
    hasMaps = true;
    lines.push('', `### Layer: ${layer.name} ###`, ...layerLines);
  });
  if (!hasMaps) lines.push('', 'No non-empty maps found.');
  lines.push(...projectSymbolSummaryLines());
  return lines.join('\n');
}

/** Builds a plain-text export for the active map from the active layer only. */
function buildSelectedMapTextExport(mi) {
  const { col, row } = mapCoords(mi);
  const lines = [
    'TERRASCII SELECTED MAP EXPORT',
    `Project: ${projectName}`,
    `Exported: ${new Date().toISOString()}`,
    `Map: [${col},${row}]`,
    `Layer: ${activeLayer().name}`,
    `Tile size: ${TILE_W}x${TILE_H} cells`,
    '',
    `=== Map [${col},${row}] ===`,
    mapToTextActiveLayer(mi),
  ];
  lines.push(...selectedMapSymbolSummaryLines(mi));
  return lines.join('\n');
}

/** Builds a standalone HTML document for the entire project. */
function buildProjectHtmlExport() {
  const total = GRID_COLS * GRID_ROWS;
  const layerSections = layers.map(layer => {
    const tiles = [];
    for (let mi = 0; mi < total; mi++) {
      if (!layerTileHasData(layer, mi)) continue;
      const { col, row } = mapCoords(mi);
      tiles.push(`
        <section class="tile">
          <h3>Map [${col},${row}]</h3>
          ${mapToHtmlLayer(layer, mi)}
        </section>`);
    }
    if (!tiles.length) return '';
    return `
      <section class="layer-section">
        <h2>${escapeHtml(layer.name)}</h2>
        <div class="project-grid">
          ${tiles.join('\n')}
        </div>
      </section>`;
  }).filter(Boolean);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(projectName)}</title>
<style>
  :root { color-scheme: dark; }
  body {
    margin: 0;
    padding: 24px;
    background: #0c0e13;
    color: #e8eaf2;
    font-family: "JetBrains Mono", monospace;
  }
  h1, h2 {
    margin: 0;
    font-family: "Rajdhani", sans-serif;
    letter-spacing: 2px;
    text-transform: uppercase;
  }
  h1 { color: #5bf5c8; font-size: 28px; margin-bottom: 16px; }
  .meta { color: #b0b8d8; font-size: 12px; line-height: 1.5; margin-bottom: 18px; }
  .layer-section {
    margin-top: 28px;
  }
  .layer-section > h2,
  .summary > h2 {
    color: #5bf5c8;
    font-size: 20px;
    margin-bottom: 12px;
  }
  .project-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 18px;
    align-items: start;
  }
  .tile {
    background: #13161e;
    border: 1px solid #2a2f3f;
    border-radius: 8px;
    padding: 14px;
    box-shadow: 0 8px 24px rgba(0,0,0,.28);
  }
  .tile h3 {
    margin: 0;
    font-family: "Rajdhani", sans-serif;
    letter-spacing: 2px;
    text-transform: uppercase;
    font-size: 15px;
    color: #ffcc44;
    margin-bottom: 10px;
  }
  .ascii-map {
    margin: 0;
    white-space: pre;
    line-height: 1.1;
    font-size: 14px;
    tab-size: 2;
  }
  .summary {
    margin-top: 32px;
    border-top: 1px solid #2a2f3f;
    padding-top: 20px;
  }
  .summary-layer {
    margin-top: 16px;
  }
  .summary-layer h3 {
    margin: 0 0 8px;
    color: #ffcc44;
    font-family: "Rajdhani", sans-serif;
    letter-spacing: 2px;
    text-transform: uppercase;
    font-size: 15px;
  }
  .summary-grid {
    display: grid;
    gap: 6px;
  }
  .summary-row {
    display: grid;
    grid-template-columns: 36px minmax(140px, 1fr) minmax(90px, auto) minmax(100px, auto);
    gap: 12px;
    align-items: center;
    padding: 6px 8px;
    background: #13161e;
    border: 1px solid #2a2f3f;
    border-radius: 4px;
    color: #b0b8d8;
    font-size: 12px;
  }
  .summary-symbol {
    font-weight: 700;
    font-size: 16px;
  }
  .empty-summary {
    color: #b0b8d8;
    font-size: 12px;
  }
</style>
</head>
<body>
  <h1>${escapeHtml(projectName)}</h1>
  <div class="meta">Exported ${escapeHtml(new Date().toLocaleString())} | ${GRID_COLS}x${GRID_ROWS} tiles | ${TILE_W}x${TILE_H} cells</div>
  <main>
    ${layerSections.join('\n')}
    ${symbolSummaryHtml(projectSymbolSummaryEntries())}
  </main>
</body>
</html>`;
}

/** Builds a standalone HTML document for the active tile. */
function buildSelectedMapHtmlExport() {
  const { col, row } = mapCoords(activeMap);
  const layer = activeLayer();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(projectName)} - Map [${col},${row}]</title>
<style>
  :root { color-scheme: dark; }
  body {
    margin: 0;
    padding: 24px;
    background: #0c0e13;
    color: #e8eaf2;
    font-family: "JetBrains Mono", monospace;
  }
  h1 {
    margin: 0 0 12px;
    font-family: "Rajdhani", sans-serif;
    font-size: 26px;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: #5bf5c8;
  }
  .meta {
    margin-bottom: 16px;
    color: #b0b8d8;
    font-size: 12px;
    line-height: 1.5;
  }
  .frame {
    display: inline-block;
    background: #13161e;
    border: 1px solid #2a2f3f;
    border-radius: 8px;
    padding: 14px;
    box-shadow: 0 8px 24px rgba(0,0,0,.28);
  }
  .ascii-map {
    margin: 0;
    white-space: pre;
    line-height: 1.1;
    font-size: 14px;
    tab-size: 2;
  }
  .summary {
    margin-top: 24px;
    border-top: 1px solid #2a2f3f;
    padding-top: 18px;
  }
  .summary h2 {
    margin: 0 0 12px;
    font-family: "Rajdhani", sans-serif;
    font-size: 20px;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: #5bf5c8;
  }
  .summary-layer {
    margin-top: 16px;
  }
  .summary-layer h3 {
    margin: 0 0 8px;
    color: #ffcc44;
    font-family: "Rajdhani", sans-serif;
    letter-spacing: 2px;
    text-transform: uppercase;
    font-size: 15px;
  }
  .summary-grid {
    display: grid;
    gap: 6px;
  }
  .summary-row {
    display: grid;
    grid-template-columns: 36px minmax(140px, 1fr) minmax(90px, auto) minmax(100px, auto);
    gap: 12px;
    align-items: center;
    padding: 6px 8px;
    background: #13161e;
    border: 1px solid #2a2f3f;
    border-radius: 4px;
    color: #b0b8d8;
    font-size: 12px;
  }
  .summary-symbol {
    font-weight: 700;
    font-size: 16px;
  }
  .empty-summary {
    color: #b0b8d8;
    font-size: 12px;
  }
</style>
</head>
<body>
  <h1>${escapeHtml(projectName)} - Map [${col},${row}]</h1>
  <div class="meta">Exported ${escapeHtml(new Date().toLocaleString())} | selected tile ${activeMap} | layer ${escapeHtml(layer.name)}</div>
  <div class="frame">${mapToHtmlActiveLayer(activeMap)}</div>
  ${selectedMapSymbolSummaryHtml(activeMap)}
</body>
</html>`;
}

/** Saves the full project as .txt. */
function saveProjectTxt() {
  const slug = projectSlug();
  dlFile(`${slug}.txt`, buildProjectTextExport());
  toast(`Saved ${slug}.txt`);
}

/** Saves the full project as .html with inline CSS color spans. */
function saveProjectHtml() {
  const slug = projectSlug();
  dlFile(`${slug}.html`, buildProjectHtmlExport(), 'text/html;charset=utf-8');
  toast(`Saved ${slug}.html`);
}

/** Saves the active tile as .json. */
function saveSelectedMapJson() {
  if (!requireActiveMap()) return;
  const { col, row } = mapCoords(activeMap);
  const fname = `map_${col}_${row}.json`;
  dlFile(fname, JSON.stringify(buildSelectedMapJSON(), null, 2));
  toast(`Saved ${fname}`);
}

/** Saves the active tile as .html with inline CSS color spans. */
function saveSelectedMapHtml() {
  if (!requireActiveMap()) return;
  const { col, row } = mapCoords(activeMap);
  const fname = `map_${col}_${row}.html`;
  dlFile(fname, buildSelectedMapHtmlExport(), 'text/html;charset=utf-8');
  toast(`Saved ${fname}`);
}

/**
 * Toggles the Save split-button dropdown open/closed.
 * Closes automatically when the user clicks anywhere outside it.
 */
function toggleSaveDropdown(btn, dropdownId = 'save-dropdown') {
  const dd = document.getElementById(dropdownId);
  if (!dd) return;
  const shouldOpen = !dd.classList.contains('open');
  closeSaveDropdowns();
  if (shouldOpen) {
    dd.classList.add('open');
    setTimeout(() => document.addEventListener('click', closeSaveDropdowns, { once: true }), 0);
  }
}

/** Closes the Save dropdown. */
function closeSaveDropdown() {
  closeSaveDropdowns();
}

/** Closes any open Save dropdowns. */
function closeSaveDropdowns() {
  document.querySelectorAll('.split-dropdown').forEach(dd => {
    if (dd.id === 'save-dropdown' || dd.id === 'tools-save-dropdown') dd.classList.remove('open');
  });
}

/**
 * Shows a floating pick-mode banner at the top of the canvas so the user
 * knows they are in coordinate-pick mode and can press Esc to cancel.
 * Replaces the old semi-transparent modal approach which left a ghost overlay.
 */
function showPickBanner(msg) {
  let banner = document.getElementById('pick-banner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'pick-banner';
    banner.style.cssText = [
      'position:fixed', 'top:60px', 'left:50%', 'transform:translateX(-50%)',
      'background:#0e2018', 'border:1px solid var(--accent3)',
      'color:var(--accent3)', 'font-family:var(--mono)', 'font-size:12px',
      'letter-spacing:.8px', 'padding:8px 20px', 'border-radius:3px',
      'z-index:9000', 'pointer-events:none',
      'box-shadow:0 4px 16px rgba(0,0,0,.6)',
    ].join(';');
    document.body.appendChild(banner);
  }
  banner.textContent = msg;
  banner.style.display = 'block';
}

/** Hides the pick-mode banner. */
function hidePickBanner() {
  const banner = document.getElementById('pick-banner');
  if (banner) banner.style.display = 'none';
}

/** Copies the active tile to the system clipboard as plain text (composited across all visible layers). */
function copyActiveMap() {
  navigator.clipboard.writeText(mapToTextComposite(activeMap)).then(() => toast('Copied!'));
}

/**
 * Pastes plain text from the system clipboard into the active map tile.
 * Each line of text becomes a row; characters are written left-to-right.
 * Rows/columns that exceed the tile dimensions are silently clipped.
 * Pushes an undo snapshot before writing.
 */
async function pasteActiveMap() {
  let text;
  try {
    text = await navigator.clipboard.readText();
  } catch (e) {
    toast('Clipboard read failed — check browser permissions');
    return;
  }
  if (!text) { toast('Clipboard is empty'); return; }
  pushUndo();
  const lines = text.split('\n');
  for (let r = 0; r < Math.min(lines.length, TILE_H); r++) {
    const line = lines[r];
    for (let c = 0; c < Math.min(line.length, TILE_W); c++) {
      maps[activeMap][r][c] = line[c];
      delete cellColors[`${activeMap},${r},${c}`];
    }
  }
  refreshMap(activeMap);
  scheduleAutosave();
  toast(`Pasted into map[${activeMap % GRID_COLS},${Math.floor(activeMap / GRID_COLS)}]`);
}

/** Downloads the active tile as a .txt file from the active layer only. */
function downloadActiveMap() {
  if (!requireActiveMap()) return;
  const r = Math.floor(activeMap / GRID_COLS), c = activeMap % GRID_COLS;
  dlFile(`map_${c}_${r}.txt`, buildSelectedMapTextExport(activeMap));
  toast(`Saved map_${c}_${r}.txt`);
}

/** Clears the active tile to empty space, removing all cell color overrides. */
function clearActiveMap() {
  pushUndo();
  maps[activeMap] = Array.from({length: TILE_H}, () => Array(TILE_W).fill(' '));
  Object.keys(cellColors).forEach(k => { if (k.startsWith(activeMap + ',')) delete cellColors[k]; });
  refreshMap(activeMap);
  scheduleAutosave();
  toast('Map cleared');
}

/** Clears all tiles to empty space. */
function clearAll() {
  pushUndo();
  const total = GRID_COLS * GRID_ROWS;
  maps = Array.from({length: total}, () => Array.from({length: TILE_H}, () => Array(TILE_W).fill(' ')));
  cellColors = {};
  for (let i = 0; i < total; i++) refreshMap(i);
  scheduleAutosave();
  toast('All maps cleared');
}

/* ════════════════════════════════════════════
   SELECTION
   Rectangular cell selection within a single tile.
   Supports copy, cut, and paste with four placement modes.
   Flash animations (amber = source, teal = destination) give
   visual feedback on paste operations.
════════════════════════════════════════════ */

/** Removes the current selection highlight from all cells. */
function clearSelection() {
  document.querySelectorAll('.cell.selected').forEach(c => c.classList.remove('selected'));
  sel = null; selStart = null;
}

/** Redraws the selection highlight for the current `sel` bounds. */
function renderSelection() {
  document.querySelectorAll(`.cell[data-mi="${activeMap}"]`).forEach(c => c.classList.remove('selected'));
  if (!sel) return;
  for (let r = sel.r0; r <= sel.r1; r++)
    for (let c = sel.c0; c <= sel.c1; c++) {
      const cell = document.querySelector(`.cell[data-mi="${activeMap}"][data-r="${r}"][data-c="${c}"]`);
      if (cell) cell.classList.add('selected');
    }
}

/**
 * Briefly flashes a rectangular region with a CSS animation class.
 * Used to highlight copy source (amber) and paste destination (teal).
 * Class is removed automatically after the animation completes (~820 ms).
 */
function flashRegion(mi, r0, c0, r1, c1, cls) {
  const cells = [];
  for (let r = r0; r <= Math.min(r1, TILE_H - 1); r++)
    for (let c = c0; c <= Math.min(c1, TILE_W - 1); c++) {
      const cell = document.querySelector(`.cell[data-mi="${mi}"][data-r="${r}"][data-c="${c}"]`);
      if (cell) { cell.classList.add(cls); cells.push(cell); }
    }
  setTimeout(() => cells.forEach(c => c.classList.remove(cls)), 820);
}

/**
 * Captures a rectangular region from a tile into a clipboard object.
 * Stores both character data and per-cell color overrides.
 * @returns {{ rows, colors, srcMi, srcR0, srcC0 }}
 */
function captureRegion(mi, r0, c0, r1, c1) {
  const rows = [], colors = [];
  for (let r = r0; r <= r1; r++) {
    const rc = [], cc = [];
    for (let c = c0; c <= c1; c++) {
      rc.push(maps[mi][r][c]);
      cc.push(cellColors[`${mi},${r},${c}`] || '');
    }
    rows.push(rc); colors.push(cc);
  }
  return {rows, colors, srcMi: mi, srcR0: r0, srcC0: c0};
}

/** Returns clipboard contents as a plain-text string for system clipboard sync. */
function clipText(cb) {
  return cb.rows.map(r => r.join('')).join('\n');
}

/**
 * Copies the current selection (or full tile if nothing is selected)
 * to the internal clipboard and syncs to the system clipboard.
 */
function selectionCopy() {
  clipboard = sel
    ? captureRegion(sel.mi, sel.r0, sel.c0, sel.r1, sel.c1)
    : captureRegion(activeMap, 0, 0, TILE_H - 1, TILE_W - 1);
  navigator.clipboard.writeText(clipText(clipboard)).catch(() => {});
  const h = clipboard.rows.length, w = clipboard.rows[0].length;
  toast(sel ? `Copied ${h}×${w} cells` : `Copied full tile (${h}×${w})`);
}

/**
 * Cuts the current selection (or full tile) — same as copy but also
 * clears the source cells to empty space after capturing.
 */
function selectionCut() {
  pushUndo();
  clipboard = sel
    ? captureRegion(sel.mi, sel.r0, sel.c0, sel.r1, sel.c1)
    : captureRegion(activeMap, 0, 0, TILE_H - 1, TILE_W - 1);

  if (sel) {
    for (let r = sel.r0; r <= sel.r1; r++)
      for (let c = sel.c0; c <= sel.c1; c++) {
        maps[sel.mi][r][c] = ' ';
        delete cellColors[`${sel.mi},${r},${c}`];
      }
    refreshMap(sel.mi);
    clearSelection();
  } else {
    maps[activeMap] = Array.from({length: TILE_H}, () => Array(TILE_W).fill(' '));
    Object.keys(cellColors).forEach(k => { if (k.startsWith(activeMap + ',')) delete cellColors[k]; });
    refreshMap(activeMap);
  }

  navigator.clipboard.writeText(clipText(clipboard)).catch(() => {});
  scheduleAutosave();
  const h = clipboard.rows.length, w = clipboard.rows[0].length;
  toast(sel ? `Cut ${h}×${w} cells` : `Cut full tile (${h}×${w})`);
}

/**
 * Opens the paste modal, pre-populating it with clipboard info and
 * the current cursor position (if available).
 */
function openPasteModal() {
  if (!clipboard) { toast('Nothing in clipboard'); return; }
  const h = clipboard.rows.length, w = clipboard.rows[0].length;
  const srcMc = clipboard.srcMi % GRID_COLS, srcMr = Math.floor(clipboard.srcMi / GRID_COLS);
  document.getElementById('paste-info').textContent =
    `Clipboard: ${h}×${w} — from map[${srcMc},${srcMr}] at cell(${clipboard.srcC0},${clipboard.srcR0})`;

  const lc   = lastHover;
  const cBtn = document.getElementById('paste-cursor-btn');
  const cLbl = document.getElementById('paste-cursor-lbl');
  if (lc) {
    cLbl.textContent = `cell(${lc.c},${lc.r}) on map[${lc.mi % GRID_COLS},${Math.floor(lc.mi / GRID_COLS)}]`;
    cBtn.disabled = false; cBtn.style.opacity = '1';
  } else {
    cLbl.textContent = 'no cursor position';
    cBtn.disabled = true; cBtn.style.opacity = '.4';
  }

  document.getElementById('paste-samepos-lbl').textContent =
    `cell(${clipboard.srcC0},${clipboard.srcR0}) on active map`;
  document.getElementById('paste-mc').value = activeMap % GRID_COLS;
  document.getElementById('paste-mr').value = Math.floor(activeMap / GRID_COLS);
  document.getElementById('paste-oc').value = clipboard.srcC0;
  document.getElementById('paste-or').value = clipboard.srcR0;
  document.getElementById('paste-mc').max   = GRID_COLS - 1;
  document.getElementById('paste-mr').max   = GRID_ROWS - 1;
  openModal('modal-paste');
}

/**
 * Executes a paste operation with one of four placement modes:
 *   'topleft'  — top-left corner of active tile
 *   'cursor'   — at the last hovered cell
 *   'samepos'  — same cell position as the copy source
 *   'custom'   — user-specified tile and cell offset
 */
function execPaste(pmode) {
  if (!clipboard) return;
  pushUndo();
  let mi, ar, ac;

  if (pmode === 'topleft') {
    mi = activeMap; ar = 0; ac = 0;
  } else if (pmode === 'cursor') {
    if (!lastHover) return;
    mi = lastHover.mi; ar = lastHover.r; ac = lastHover.c;
  } else if (pmode === 'samepos') {
    mi = activeMap; ar = clipboard.srcR0; ac = clipboard.srcC0;
  } else {
    const mc = clamp(parseInt(document.getElementById('paste-mc').value) || 0, 0, GRID_COLS - 1);
    const mr = clamp(parseInt(document.getElementById('paste-mr').value) || 0, 0, GRID_ROWS - 1);
    mi = mr * GRID_COLS + mc;
    ar = clamp(parseInt(document.getElementById('paste-or').value) || 0, 0, TILE_H - 1);
    ac = clamp(parseInt(document.getElementById('paste-oc').value) || 0, 0, TILE_W - 1);
  }

  closeModal('modal-paste');

  const h = clipboard.rows.length, w = clipboard.rows[0].length;
  for (let dr = 0; dr < h; dr++)
    for (let dc = 0; dc < w; dc++) {
      const nr = ar + dr, nc = ac + dc;
      if (nr >= TILE_H || nc >= TILE_W) continue;
      maps[mi][nr][nc] = clipboard.rows[dr][dc];
      const key = `${mi},${nr},${nc}`;
      if (clipboard.colors[dr][dc]) cellColors[key] = clipboard.colors[dr][dc];
      else delete cellColors[key];
    }

  selectMap(mi);
  sel = {mi, r0: ar, c0: ac, r1: Math.min(ar + h - 1, TILE_H - 1), c1: Math.min(ac + w - 1, TILE_W - 1)};
  setMode('select');
  refreshMap(mi);
  renderSelection();

  // Flash source (amber) and destination (teal) regions for visual feedback
  flashRegion(clipboard.srcMi, clipboard.srcR0, clipboard.srcC0,
              clipboard.srcR0 + h - 1, clipboard.srcC0 + w - 1, 'flash-src');
  flashRegion(mi, ar, ac, sel.r1, sel.c1, 'flash-dst');

  scheduleAutosave();
  toast(`Pasted ${h}×${w} → map[${mi % GRID_COLS},${Math.floor(mi / GRID_COLS)}] at (${ac},${ar})`);
}

/* ════════════════════════════════════════════
   ZOOM
════════════════════════════════════════════ */

/**
 * Applies a zoom scale to the world-grid via CSS transform.
 * Keeps the grid anchored to the top-left of canvas-wrap by adjusting
 * the transform-origin and preserving scroll position proportionally.
 */
function applyZoom(scale) {
  const wrap = document.getElementById('canvas-wrap');
  const wg   = document.getElementById('world-grid');
  if (!wrap || !wg) return;

  // Preserve the visible center point across the zoom
  const cx = (wrap.scrollLeft + wrap.clientWidth  / 2) / _zoomScale;
  const cy = (wrap.scrollTop  + wrap.clientHeight / 2) / _zoomScale;

  _zoomScale = scale;
  wg.style.transformOrigin = '0 0';
  wg.style.transform = `scale(${scale})`;

  // Re-center scroll on the same world point
  wrap.scrollLeft = cx * scale - wrap.clientWidth  / 2;
  wrap.scrollTop  = cy * scale - wrap.clientHeight / 2;

  updateZoomUI();
}

function zoomBy(multiplier) {
  applyZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, _zoomScale * multiplier)));
}

function resetZoom() {
  applyZoom(1);
}

function updateZoomUI() {
  const text = Math.round(_zoomScale * 100) + '%';
  const lbl = document.getElementById('zoom-tool-label');
  if (lbl) lbl.textContent = text;
}

function beginMousePan(e) {
  const wrap = document.getElementById('canvas-wrap');
  if (!wrap) return;
  e.preventDefault();
  isPainting = false;
  isSelecting = false;
  _strokeUndoPushed = false;
  _mousePanActive = true;
  _mousePanStartX = e.clientX;
  _mousePanStartY = e.clientY;
  _mousePanOriginX = wrap.scrollLeft;
  _mousePanOriginY = wrap.scrollTop;
  wrap.style.cursor = 'grabbing';
}

function onDocMouseMove(e) {
  if (!_mousePanActive) return;
  const wrap = document.getElementById('canvas-wrap');
  if (!wrap) return;
  e.preventDefault();
  wrap.scrollLeft = _mousePanOriginX - (e.clientX - _mousePanStartX);
  wrap.scrollTop  = _mousePanOriginY - (e.clientY - _mousePanStartY);
}

function endMousePan() {
  if (!_mousePanActive) return;
  _mousePanActive = false;
  const wrap = document.getElementById('canvas-wrap');
  if (wrap) wrap.style.cursor = '';
}

/* ════════════════════════════════════════════
   INTERACTION MODE
════════════════════════════════════════════ */

function setInteractionMode(m) {
  interactionMode = m;
  const panBtn   = document.getElementById('imode-pan');
  const paintBtn = document.getElementById('imode-paint');
  if (panBtn)   panBtn.classList.toggle('active',   m === 'pan');
  if (paintBtn) paintBtn.classList.toggle('active', m === 'paint');
  const wg = document.getElementById('world-grid');
  if (wg) wg.style.cursor = m === 'pan' ? 'grab' : (mode === 'select' ? 'default' : 'crosshair');
}

/* ════════════════════════════════════════════
   TOUCH CELL HANDLERS
════════════════════════════════════════════ */

/** Resolves a Touch to the .cell element underneath it, or null. */
function cellFromTouch(touch) {
  const el = document.elementFromPoint(touch.clientX, touch.clientY);
  return (el && el.classList.contains('cell')) ? el : null;
}

/**
 * Returns true if a touch point is within the canvas-wrap bounds.
 */
function touchInWrap(touch) {
  const wrap = document.getElementById('canvas-wrap');
  if (!wrap) return false;
  const r = wrap.getBoundingClientRect();
  return touch.clientX >= r.left && touch.clientX <= r.right &&
         touch.clientY >= r.top  && touch.clientY <= r.bottom;
}

/**
 * Unified document-level touch handler.
 * Handles all three gestures from one place to avoid event-bubbling conflicts:
 *   • 2-finger pinch  → zoom
 *   • 1-finger pan mode → scroll canvas-wrap
 *   • 1-finger paint mode → paint / erase / fill / select cells
 * Using document-level listeners means the touch target doesn't matter —
 * we always use elementFromPoint to find what's under the finger.
 */
function onDocTouchStart(e) {
  // Don't interfere with touches inside open bottom sheets or modals
  if (e.target.closest('.bottom-sheet')) return;
  if (e.target.closest('.modal')) return;

  const wrap = document.getElementById('canvas-wrap');
  if (!wrap) return;

  // Only handle touches that start within the canvas area
  if (!touchInWrap(e.touches[0])) return;

  // ── Pinch: 2 fingers ──
  if (e.touches.length === 2) {
    e.preventDefault();
    _panActive      = false;
    _pinchActive    = true;
    _pinchStartDist  = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY);
    _pinchStartScale = _zoomScale;
    return;
  }

  if (e.touches.length !== 1) return;
  _pinchActive = false;
  const touch = e.touches[0];
  const cell  = cellFromTouch(touch);

  // ── River-pick: intercepts all modes ──
  if (riverPickPending && cell) {
    e.preventDefault();
    const mi = parseInt(cell.dataset.mi);
    const r  = parseInt(cell.dataset.r);
    const c  = parseInt(cell.dataset.c);
    const mr = Math.floor(mi / GRID_COLS), mc = mi % GRID_COLS;
    finishPick(mc * TILE_W + c, mr * TILE_H + r);
    toast(`Point set: (${mc * TILE_W + c}, ${mr * TILE_H + r})`);
    return;
  }

  // ── Pan mode ──
  if (interactionMode === 'pan') {
    // Tapping a cell activates its map
    if (cell) {
      const mi = parseInt(cell.dataset.mi);
      if (!isNaN(mi) && mi !== activeMap) selectMap(mi);
    } else {
      // Tapping bare canvas: deselect
      clearSelection();
      activeMap = -1;
      document.querySelectorAll('.map-tile').forEach(t => t.classList.remove('active-map'));
    }
    _panActive  = true;
    _panStartX  = touch.clientX;
    _panStartY  = touch.clientY;
    _panOriginX = wrap.scrollLeft;
    _panOriginY = wrap.scrollTop;
    return; // no preventDefault — allow native momentum if pan doesn't move
  }

  // ── Paint mode ──
  if (cell) {
    e.preventDefault();
    onCellDown({ preventDefault: () => {}, target: cell });
  }
}

function onDocTouchMove(e) {
  // Don't interfere with scrolling inside open bottom sheets or modals
  if (e.target.closest('.bottom-sheet')) return;
  if (e.target.closest('.modal')) return;

  const wrap = document.getElementById('canvas-wrap');
  if (!wrap) return;

  // ── Pinch zoom ──
  if (_pinchActive && e.touches.length === 2) {
    e.preventDefault();
    const dist = Math.hypot(
      e.touches[0].clientX - e.touches[1].clientX,
      e.touches[0].clientY - e.touches[1].clientY);
    applyZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN,
      _pinchStartScale * (dist / _pinchStartDist))));
    return;
  }

  // ── Pan scroll ──
  if (_panActive && interactionMode === 'pan') {
    e.preventDefault();
    const touch = e.touches[0];
    wrap.scrollLeft = _panOriginX - (touch.clientX - _panStartX);
    wrap.scrollTop  = _panOriginY - (touch.clientY - _panStartY);
    return;
  }

  // ── Paint stroke ──
  if (interactionMode === 'paint' && !_pinchActive && e.touches.length === 1) {
    if (!touchInWrap(e.touches[0])) return;
    e.preventDefault();
    const cell = cellFromTouch(e.touches[0]);
    if (cell) onCellEnter({ target: cell });
  }
}

function onDocTouchEnd() {
  _panActive   = false;
  _pinchActive = false;
  isPainting   = false;
  isSelecting  = false;
  _strokeUndoPushed = false;
}

/* ════════════════════════════════════════════
   BOTTOM SHEETS
════════════════════════════════════════════ */

function openSheet(id) {
  document.getElementById(id).classList.add('open');
  if (id === 'sheet-palette') buildPaletteSheet();
}

function closeSheet(id) {
  document.getElementById(id).classList.remove('open');
}

function handleSheetBgClick(e, id) {
  // Backdrop close now handled by .sheet-close-strip
  if (e.target === document.getElementById(id)) closeSheet(id);
}

/** Builds the symbol grid inside the palette sheet from current categories. */
function buildPaletteSheet() {
  const body = document.getElementById('sheet-palette-body');
  if (!body) return;
  body.innerHTML = '';
  for (const cat of categories) {
    if (!cat.symbols.length) continue;
    const block = document.createElement('div');
    block.className = 'sheet-cat-block';

    const hdr = document.createElement('div');
    hdr.className = 'sheet-cat-hdr';
    const dot = document.createElement('span');
    dot.className = 'sheet-cat-dot'; dot.style.background = cat.color;
    const lbl = document.createElement('span');
    lbl.className = 'sheet-cat-lbl'; lbl.textContent = cat.name;
    hdr.append(dot, lbl);

    const grid = document.createElement('div');
    grid.className = 'sheet-sym-grid';
    cat.symbols.forEach(sym => {
      const btn = document.createElement('button');
      btn.className = 'sheet-sym-btn';
      Object.assign(sym, normalizePaletteDefaults(sym));
      btn.style.fontFamily = resolveFontPreference(sym.fontFamily);
  btn.dataset.char = sym.char;
      btn.dataset.paletteId = sym.id;
      btn.style.color = sym.color || cat.color || 'var(--text)';
      const charSpan = document.createElement('span');
      charSpan.style.fontFamily = resolveFontPreference(sym.fontFamily);
      charSpan.textContent = sym.char === ' ' ? '·' : sym.char;
      const nameSpan = document.createElement('span');
      nameSpan.className = 'sym-label';
      nameSpan.textContent = sym.name;
      btn.append(charSpan, nameSpan);
      btn.onclick = () => {
        if (brushMixEnabled) {
          toggleBrushMixSymbol(sym, cat);
          return;
        }
        selectPaletteSymbol(sym, cat);
        refreshActiveBtns();   // updates sidebar + toolbar indicator
        closeSheet('sheet-palette');
      };
      grid.appendChild(btn);
    });

    block.append(hdr, grid);
    body.appendChild(block);
  }
  refreshActiveBtns();
}

/** Updates the toolbar symbol button and sheet indicator to match currentChar. */
function updateToolbarSymbol() {
  const btn = document.getElementById('tb-sym-btn');
  if (brushMixEnabled) {
    if (btn) {
      btn.textContent = brushMix.length || '0';
      btn.style.color = 'var(--accent)';
      btn.style.borderColor = 'var(--accent)';
    }
    const sheetChar = document.getElementById('sheet-sel-char');
    const sheetName = document.getElementById('sheet-sel-name');
    if (sheetChar) {
      sheetChar.textContent = brushMix.length || '0';
      sheetChar.style.color = 'var(--accent)';
      sheetChar.style.borderColor = 'var(--accent)';
    }
    if (sheetName) sheetName.textContent = `Mix ${brushMix.length}`;
    return;
  }
  if (btn) {
    btn.textContent = currentChar === ' ' ? '·' : currentChar;
    btn.style.color = currentColor || 'var(--accent)';
    btn.style.borderColor = currentColor || 'var(--accent)';
  }
  const sheetChar = document.getElementById('sheet-sel-char');
  const sheetName = document.getElementById('sheet-sel-name');
  if (sheetChar) {
    sheetChar.textContent = currentChar === ' ' ? '·' : currentChar;
    sheetChar.style.color = currentColor || 'var(--accent)';
    sheetChar.style.borderColor = currentColor || 'var(--accent)';
  }
  if (sheetName) {
    sheetName.textContent = selectedSymbolName();
  }
}

/** Syncs the toolbar brush-mode buttons with the current mode. */
function updateToolbarMode() {
  ['paint','erase','fill','select'].forEach(m => {
    const btn = document.getElementById('tb-' + m);
    if (btn) btn.classList.toggle('active', m === mode);
  });
}

/** Syncs the tools-sheet fill connectivity buttons. */
function updateSheetFillConn(n) {
  document.getElementById('sheet-fill4')?.classList.toggle('active', n === 4);
  document.getElementById('sheet-fill8')?.classList.toggle('active', n === 8);
}

/* ════════════════════════════════════════════
   KEYBOARD SHORTCUTS
════════════════════════════════════════════ */
document.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName) || e.target.isContentEditable) return; // don't intercept typing in inputs
  if (e.key === 'Escape') {
    // Cancel coordinate pick mode (river or road) — highest priority
    if (riverPickPending) {
      riverPickPending = null;
      buildRiverPairList();
      hidePickBanner();
      document.getElementById('modal-gen').classList.add('open');
      return;
    }
    if (roadPickPending) {
      roadPickPending = null;
      buildRoadPairList();
      hidePickBanner();
      document.getElementById('modal-gen').classList.add('open');
      return;
    }
    // Exit screenshot mode, otherwise clear selection
    if (document.body.classList.contains('screenshot-mode')) {
      toggleScreenshot(); return;
    }
    clearSelection(); return;
  }
  if (e.ctrlKey || e.metaKey) {
    if (e.key === 'c') { e.preventDefault(); selectionCopy(); }
    if (e.key === 'x') { e.preventDefault(); selectionCut();  }
    if (e.key === 'v') { e.preventDefault(); openPasteModal(); }
    if (e.key === 's') { e.preventDefault(); saveProject();   }
    if (e.key === 'z') { e.preventDefault(); undo(); }
    if (e.key === 'y') { e.preventDefault(); redo(); }
  }
});

/* ════════════════════════════════════════════
   SCREENSHOT MODE
   Hides the header, sidebar, grid lines, and active-map highlight
   so the map fills the view cleanly for screenshotting.
   The user takes the screenshot with their own OS/browser tool.
   Press Escape or click the exit button to restore the UI.
════════════════════════════════════════════ */

/**
 * Toggles screenshot mode on/off.
 * Entering: hides all UI chrome, collapses grid gaps and borders.
 * Exiting:  restores everything instantly.
 */
function toggleScreenshot() {
  document.body.classList.toggle('screenshot-mode');
}

/* ════════════════════════════════════════════
   UTILITIES
════════════════════════════════════════════ */

/** Creates and triggers a download of plain text or HTML content. */
function dlFile(name, text, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// Close any modal by clicking outside it (on the semi-transparent backdrop)
document.querySelectorAll('.modal-bg').forEach(bg => {
  bg.addEventListener('mousedown', e => { if (e.target === bg) bg.classList.remove('open'); });
  bg.addEventListener('touchstart', e => { if (e.target === bg) bg.classList.remove('open'); }, { passive: true });
});

/** Shows a brief dismissable notification at the bottom of the screen. */
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2400);
}

/* ════════════════════════════════════════════
   UI MODE SWITCH (Desktop / Mobile Interface)
   Supports:
     • ?ui=desktop or ?ui=mobile URL flag (the "flag in the HTML file")
     • localStorage persistence ("terrascii-ui-mode")
     • Auto-detect fallback (viewport > 900 px → desktop)
   Applies body.ui-desktop or body.ui-mobile which the CSS rules
   (added earlier) use to force the classic sidebar or the mobile
   bottom-toolbar + sheets respectively.
════════════════════════════════════════════ */

let _currentUIMode = null;

/** Returns the effective UI mode, checking URL → localStorage → auto-detect. */
function getUIModePreference() {
  const params = new URLSearchParams(location.search);
  const urlMode = params.get('ui');
  if (urlMode === 'desktop' || urlMode === 'mobile') return urlMode;

  try {
    const saved = localStorage.getItem('terrascii-ui-mode');
    if (saved === 'desktop' || saved === 'mobile') return saved;
  } catch (e) { /* localStorage may be blocked (file://) */ }

  // Auto-detect: wide viewports get the classic desktop sidebar by default
  return window.innerWidth > 900 ? 'desktop' : 'mobile';
}

/** Applies (or re-applies) the chosen interface mode via body class. */
function applyUIMode(mode) {
  document.body.classList.remove('ui-desktop', 'ui-mobile');
  document.body.classList.add('ui-' + mode);
  _currentUIMode = mode;

  // Keep toggle buttons in sync if they exist
  const wrap = document.getElementById('ui-mode-switch');
  if (wrap) {
    wrap.querySelectorAll('button').forEach(btn => btn.classList.remove('active'));
    const target = Array.from(wrap.querySelectorAll('button')).find(b =>
      (mode === 'desktop' && b.textContent.includes('🖥')) ||
      (mode === 'mobile'  && b.textContent.includes('📱'))
    );
    if (target) target.classList.add('active');
  }

  // When forcing desktop mode, make sure the full symbol palette grid
  // is rendered inside the sidebar (the mobile design only populates the
  // bottom sheet by default). This guarantees the palette is always
  // expanded and usable in the classic desktop sidebar.
  if (mode === 'desktop') {
    // In desktop mode, painting is the primary interaction (not panning).
    // Force interactionMode to 'paint' so brush/fill/erase tools work
    // immediately without the user having to click a mode button first.
    interactionMode = 'paint';
    // Also switch the brush mode to 'paint' via setMode() so the sidebar
    // buttons and cursor are updated correctly. setMode is defined later
    // in the script but applyUIMode is only called after boot(), so it
    // is always available by the time this runs.
    if (typeof setMode === 'function') {
      setMode('paint');
    }

    const needsPalette = Array.from(document.querySelectorAll('[data-palette-host]'))
      .some(area => area.children.length === 0);
    if (needsPalette) {
      buildPalette();
    }
  }
}

/**
 * Public setter used by the toggle buttons.
 * Persists the choice (unless opts.persist === false).
 */
function setUIMode(mode, opts = {}) {
  applyUIMode(mode);
  if (opts.persist !== false) {
    try { localStorage.setItem('terrascii-ui-mode', mode); } catch (e) {}
  }
}

/** Creates the small header toggle (🖥 / 📱) if it doesn't already exist. */
function createUIModeSwitch() {
  const header = document.getElementById('header');
  if (!header || document.getElementById('ui-mode-switch')) return;

  const wrap = document.createElement('div');
  wrap.id = 'ui-mode-switch';
  wrap.className = 'ui-switch';

  const btnDesktop = document.createElement('button');
  btnDesktop.textContent = '🖥';
  btnDesktop.title = 'Desktop interface — classic sidebar + keyboard/mouse controls';
  btnDesktop.onclick = () => setUIMode('desktop');

  const btnMobile = document.createElement('button');
  btnMobile.textContent = '📱';
  btnMobile.title = 'Mobile interface — bottom toolbar + touch sheets';
  btnMobile.onclick = () => setUIMode('mobile');

  wrap.append(btnDesktop, btnMobile);

  // Place it nicely on the right side of the header (before coord bar)
  const coord = document.getElementById('coord-bar');
  if (coord && coord.parentNode === header) {
    header.insertBefore(wrap, coord);
  } else {
    header.appendChild(wrap);
  }
}

/** Initializes (or re-initializes) the UI mode on boot / after preference change. */
function initUIMode() {
  const mode = getUIModePreference();
  applyUIMode(mode);
  createUIModeSwitch();
}

// Release paint/select/pan drag state when mouse is released anywhere in the document
document.addEventListener('mousemove', onDocMouseMove);
document.addEventListener('mouseup', () => {
  isPainting = false;
  isSelecting = false;
  _strokeUndoPushed = false;
  endMousePan();
});
document.addEventListener('touchstart', onDocTouchStart, { passive: false });
document.addEventListener('touchmove',  onDocTouchMove,  { passive: false });
document.addEventListener('touchend',   onDocTouchEnd);
// Suppress the context menu on right-click over cells (reserved for future use)
document.addEventListener('contextmenu', e => {
  if (e.target.classList.contains('cell')) e.preventDefault();
});

/* ════════════════════════════════════════════
   TERRAIN GENERATION — STATE
   Persistent generation settings survive modal close/reopen.
   The Water category is excluded from Weighted/Perlin generation
   and handled exclusively by the Water tab.
════════════════════════════════════════════ */

let genMode    = 'weighted';  // current tab mode: 'weighted' | 'perlin' | 'water'
let genTab     = 'weighted';  // which tab is active in the Generate modal
let genFill    = 'overwrite'; // 'overwrite' | 'skip' (skip non-empty cells)
let genTiles   = new Set();   // set of tile indices to generate (persists across opens)
let genCats    = new Set();   // set of category ids included in generation

// Per-symbol state — persists across modal opens
// genWeightState[layer/symbol key] = { weight: number }   — for Weighted mode
// genPerlinState[layer/symbol key] = { lo, hi, disabled } — for Perlin mode
let genWeightState = {};
let genPerlinState = {};

// Perlin noise parameter state (persisted so sliders restore on reopen)
let genScale     = 5;   // noise zoom — higher = larger terrain features
let genOctaves   = 3;   // octave count — higher = more detail
let genSeed      = 42;  // RNG seed
let genCoherence = 0;   // smoothing passes after generation

// Saved generation presets — persisted with the project
// Each: { name, savedAt, genFill, genCats, weighted, perlin, water }
let genPresets = [];

// Depth rings for lake generation, ordered center → shore.
// Each ring: { sym: string, width: number }
// Width values are relative — ring.width / totalWidth gives the fraction of the radius.
let waterRings = [
  { sym: '≈', width: 2 }, // center (deep)
  { sym: '~', width: 1 }, // shore  (shallow)
];

// riverPairs: Array<{ src: {wx,wy}|null, dst: {wx,wy}|null, type: 'river'|'stream' }>
// Each pair defines one river or stream path. Generation only draws pairs
// where both src and dst are set. wx/wy are world coordinates (cross-tile).
let riverPairs = [];

// riverPickPending: { pairIdx: number, field: 'src'|'dst' } | null
// When set, the next map cell click will assign that world coordinate
// to the indicated pair field, then clear this state.
let riverPickPending = null;

/**
 * Refreshes the amber (source) and green (destination) cell highlights
 * for all defined river pairs. Called after any pair change and on modal open.
 * Highlights are cleared automatically after water generation runs.
 */
function refreshRiverHighlights() {
  // Clear all existing highlights
  document.querySelectorAll('.cell.river-src, .cell.river-dst').forEach(c => {
    c.classList.remove('river-src', 'river-dst');
  });
  // Re-apply for all pairs with set coordinates
  riverPairs.forEach(pair => {
    if (pair.src) {
      const info = worldGet(pair.src.wx, pair.src.wy);
      if (info) {
        const cell = document.querySelector(`.cell[data-mi="${info.mi}"][data-r="${info.r}"][data-c="${info.c}"]`);
        if (cell) cell.classList.add('river-src');
      }
    }
    if (pair.dst) {
      const info = worldGet(pair.dst.wx, pair.dst.wy);
      if (info) {
        const cell = document.querySelector(`.cell[data-mi="${info.mi}"][data-r="${info.r}"][data-c="${info.c}"]`);
        if (cell) cell.classList.add('river-dst');
      }
    }
  });
}

function addRiverPair(type) {
  riverPairs.push({ src: null, dst: null, type: type || 'river' });
  buildRiverPairList();
  scheduleAutosave();
}

function toggleAddDropdown(btn) {
  const dd = document.getElementById('add-pair-dropdown');
  dd.classList.toggle('open');
  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', closeAddDropdown, { once: true });
  }, 0);
}

function closeAddDropdown() {
  const dd = document.getElementById('add-pair-dropdown');
  if (dd) dd.classList.remove('open');
}

function buildRiverPairList() {
  const el = document.getElementById('river-pair-list');
  if (!el) return;
  el.innerHTML = '';
  if (riverPairs.length === 0) {
    el.innerHTML = '<div class="muted" style="font-size:10px;padding:4px 0">No paths defined. Use + Add River or the ▾ menu for streams.</div>';
    return;
  }
  riverPairs.forEach((pair, i) => {
    const isStream = pair.type === 'stream';
    const row = document.createElement('div');
    row.className = 'river-pair-row';

    // Type badge
    const badge = document.createElement('span');
    badge.style.cssText = `font-size:9px;font-weight:700;padding:1px 4px;border-radius:2px;flex-shrink:0;
      background:${isStream ? '#102028' : '#0e2018'};
      color:${isStream ? '#7ab8e0' : 'var(--accent)'};
      border:1px solid ${isStream ? '#7ab8e0' : 'var(--accent)'};`;
    badge.textContent = isStream ? 'S' : 'R';
    badge.title = isStream ? 'Stream' : 'River';

    const srcBtn = document.createElement('button');
    srcBtn.className = 'river-coord-btn' + (pair.src ? ' set' : '');
    srcBtn.textContent = pair.src ? `(${pair.src.wx},${pair.src.wy})` : 'Set Src';
    if (riverPickPending?.pairIdx === i && riverPickPending?.field === 'src') srcBtn.classList.add('picking');
    srcBtn.onclick = () => startPick(i, 'src');

    const arrow = document.createElement('span');
    arrow.className = 'river-arrow';
    arrow.textContent = '→';

    const dstBtn = document.createElement('button');
    dstBtn.className = 'river-coord-btn' + (pair.dst ? ' set' : '');
    dstBtn.textContent = pair.dst ? `(${pair.dst.wx},${pair.dst.wy})` : 'Set Dst';
    if (riverPickPending?.pairIdx === i && riverPickPending?.field === 'dst') dstBtn.classList.add('picking');
    dstBtn.onclick = () => startPick(i, 'dst');

    const spacer = document.createElement('span');
    spacer.style.flex = '1';

    const del = document.createElement('button');
    del.className = 'sbtn red';
    del.textContent = '✕';
    del.style.padding = '3px 6px';
    del.onclick = () => {
      riverPairs.splice(i, 1);
      riverPickPending = null;
      buildRiverPairList();
      refreshRiverHighlights();
      scheduleAutosave();
    };

    row.append(badge, srcBtn, arrow, dstBtn, spacer, del);
    el.appendChild(row);
  });
}

/**
 * Enters river coordinate pick mode for the given pair field ('src' or 'dst').
 * The Generate modal becomes semi-transparent so the map is clickable.
 * Calling startPick again on the same field cancels pick mode.
 */
function startPick(pairIdx, field) {
  if (riverPickPending?.pairIdx === pairIdx && riverPickPending?.field === field) {
    riverPickPending = null;
    buildRiverPairList();
    hidePickBanner();
    return;
  }
  riverPickPending = { pairIdx, field };
  buildRiverPairList();
  // Hide the entire modal backdrop so no ghost overlay appears over the map.
  // A floating banner replaces the toast so the user knows pick mode is active.
  document.getElementById('modal-gen').classList.remove('open');
  showPickBanner('Click a cell on the map to set the river/stream point — or press Esc to cancel');
}

/**
 * Completes a river coordinate pick by storing (wx, wy) into the pending pair.
 * Restores the modal and redraws the pair list and highlights.
 * Returns true if a pick was pending, false otherwise.
 */
function finishPick(wx, wy) {
  if (!riverPickPending) return false;
  const { pairIdx, field } = riverPickPending;
  if (riverPairs[pairIdx]) {
    riverPairs[pairIdx][field] = { wx, wy };
  }
  riverPickPending = null;
  hidePickBanner();
  // Re-open the modal so the user can continue editing
  document.getElementById('modal-gen').classList.add('open');
  buildRiverPairList();
  refreshRiverHighlights();
  scheduleAutosave();
  return true;
}

/**
 * Characters that identify a Water category.
 * Any category containing one of these symbols is excluded from
 * Weighted and Perlin terrain generation — water is handled by the Water tab only.
 */
const WATER_FLOW_SYMS = new Set(['~','≈','═','║','\\','/']);

/** Returns true if a category contains water flow symbols (and should be excluded from terrain gen). */
function isWaterCat(cat) {
  return cat.symbols.some(s => WATER_FLOW_SYMS.has(s.char));
}

/**
 * Returns categories eligible for Weighted/Perlin terrain generation.
 * Excludes any category that contains water flow symbols.
 */
function genEligibleCats() {
  return categories.filter(c => c.symbols.length > 0 && !isWaterCat(c));
}

/* ════════════════════════════════════════════
   GENERATION PRESETS
   Presets capture the complete state of all three generation tabs.
   They are saved with the project .json and can also be exported/imported
   as standalone preset .json files.
════════════════════════════════════════════ */

/**
 * Captures the current state of all three generation tabs into a preset object.
 * Reads live UI values for water params so sliders are always up to date.
 */
function capturePreset(name) {
  return {
    name:    name,
    savedAt: new Date().toISOString(),
    genFill: genFill,
    genCats: [...genCats],
    weighted: {
      weights: Object.fromEntries(Object.entries(genWeightState).map(([key,state]) => [key,state.weight])),
    },
    perlin: {
      scale:    genScale,
      octaves:  genOctaves,
      seed:     genSeed,
      coherence: genCoherence,
      bands:    deepClone(genPerlinState),
    },
    water: {
      meander:    parseInt(document.getElementById('wtr-meander')?.value)    || 4,
      seed:       parseInt(document.getElementById('wtr-seed')?.value)       || 7,
      routeStyles: captureRouteStyles(['river', 'stream']),
      lakes:      parseInt(document.getElementById('wtr-lakes')?.value)     || 0,
      radMin:     parseInt(document.getElementById('wtr-rad-min')?.value)   || 3,
      radMax:     parseInt(document.getElementById('wtr-rad-max')?.value)   || 8,
      lakeSeed:   parseInt(document.getElementById('wtr-lake-seed')?.value) || 13,
      rings:      deepClone(waterRings),
      riverPairs: deepClone(riverPairs),
    },
    roads: {
      meander: parseInt(document.getElementById('roads-meander')?.value) || 2,
      seed:    parseInt(document.getElementById('roads-seed')?.value)    || 99,
      routeStyles: captureRouteStyles(['road', 'path']),
      roadPairs: deepClone(roadPairs),
    },
  };
}

/**
 * Applies a preset object to all generation state variables and refreshes the UI.
 * Gracefully ignores missing fields so older presets still load.
 */
function applyPreset(preset) {
  if (!preset) return;

  // Fill mode
  if (preset.genFill) setGenFill(preset.genFill);

  // Category selection
  if (Array.isArray(preset.genCats)) {
    genCats = new Set(preset.genCats.filter(id => categories.find(c => c.id === id)));
  }

  // Weighted state
  if (preset.weighted?.weights) {
    Object.entries(preset.weighted.weights).forEach(([ch, w]) => {
      genWeightState[ch] = { weight: w };
    });
  }

  // Perlin state
  if (preset.perlin) {
    if (preset.perlin.scale    != null) genScale     = preset.perlin.scale;
    if (preset.perlin.octaves  != null) genOctaves   = preset.perlin.octaves;
    if (preset.perlin.seed     != null) genSeed      = preset.perlin.seed;
    if (preset.perlin.coherence!= null) genCoherence = preset.perlin.coherence;
    if (preset.perlin.bands)            Object.assign(genPerlinState, deepClone(preset.perlin.bands));
  }

  // Water state
  if (preset.water) {
    const w = preset.water;
    const setV = (id, val) => { const el = document.getElementById(id); if (el && val != null) el.value = val; };
    setV('wtr-meander',    w.meander);
    setV('wtr-seed',       w.seed);
    setV('wtr-lakes',      w.lakes);
    setV('wtr-rad-min',    w.radMin);
    setV('wtr-rad-max',    w.radMax);
    setV('wtr-lake-seed',  w.lakeSeed);
    // Update slider value labels
    const setLbl = (valId, val) => { const el = document.getElementById(valId); if (el && val != null) el.textContent = val; };
    setLbl('wtr-meander-v', w.meander);
    setLbl('wtr-lakes-v',   w.lakes);
    if (Array.isArray(w.rings))      waterRings = deepClone(w.rings);
    if (Array.isArray(w.riverPairs)) riverPairs = deepClone(w.riverPairs);
    buildWaterRingList();
    buildWaterSymSelects();
    applyRouteStyleSnapshot(w.routeStyles);
    if (w.symRiverH) { const el = document.getElementById('route-river-h'); if (el) el.value = w.symRiverH; }
    if (w.symRiverV) { const el = document.getElementById('route-river-v'); if (el) el.value = w.symRiverV; }
    if (w.symStreamA) {
      const up = document.getElementById('route-stream-diagUp');
      const dn = document.getElementById('route-stream-diagDown');
      if (up) up.value = w.symStreamA;
      if (dn) dn.value = w.symStreamA;
    }
    buildRiverPairList();
  }

  if (preset.roads) {
    const r = preset.roads;
    const setV = (id, val) => { const el = document.getElementById(id); if (el && val != null) el.value = val; };
    setV('roads-meander', r.meander);
    setV('roads-seed', r.seed);
    const lbl = document.getElementById('roads-meander-v');
    if (lbl && r.meander != null) lbl.textContent = r.meander;
    buildRouteStyleControls('road-route-style-list', ['road', 'path']);
    applyRouteStyleSnapshot(r.routeStyles);
    if (Array.isArray(r.roadPairs)) roadPairs = deepClone(r.roadPairs);
    buildRoadPairList();
  }

  // Refresh all gen UI from restored state
  document.getElementById('gen-scale').value   = genScale;
  document.getElementById('gen-scale-val').textContent  = genScale;
  document.getElementById('gen-octaves').value = genOctaves;
  document.getElementById('gen-octaves-val').textContent = genOctaves;
  document.getElementById('gen-seed').value    = genSeed;
  document.getElementById('gen-coherence').value  = genCoherence;
  document.getElementById('gen-coherence-val').textContent  = genCoherence;
  document.getElementById('gen-coherence-p').value  = genCoherence;
  document.getElementById('gen-coherence-pv').textContent   = genCoherence;
  buildGenCatList();
  buildGenSymList();
}

/** Saves the current generation state as a named preset. */
function savePreset() {
  const nameEl = document.getElementById('preset-name-input');
  const name = nameEl?.value.trim() || `Preset ${genPresets.length + 1}`;
  genPresets.push(capturePreset(name));
  if (nameEl) nameEl.value = '';
  buildPresetList();
  scheduleAutosave();
  toast(`Preset "${name}" saved`);
}

/** Loads a preset by index, applies it, and switches back to the last active tab. */
function loadPreset(idx) {
  const preset = genPresets[idx];
  if (!preset) return;
  if (applyPreset(preset) === false) return;
  scheduleAutosave();
  toast(`Loaded "${preset.name}"`);
}

/** Deletes a preset by index. */
function deletePreset(idx) {
  const name = genPresets[idx]?.name || '';
  genPresets.splice(idx, 1);
  buildPresetList();
  scheduleAutosave();
  toast(`Deleted "${name}"`);
}

/** Rebuilds the preset list UI in the Presets panel. */
function buildPresetList() {
  const el = document.getElementById('preset-list');
  if (!el) return;
  el.innerHTML = '';
  if (genPresets.length === 0) {
    el.innerHTML = '<div class="muted" style="font-size:11px;padding:4px 0">No presets saved yet.</div>';
    return;
  }
  genPresets.forEach((preset, i) => {
    const row = document.createElement('div');
    row.className = 'preset-row';

    const name = document.createElement('span');
    name.className = 'preset-name';
    name.textContent = preset.name;

    const date = document.createElement('span');
    date.className = 'preset-date';
    date.textContent = preset.savedAt
      ? new Date(preset.savedAt).toLocaleDateString([], {month:'short', day:'numeric'})
      : '';

    const loadBtn = document.createElement('button');
    loadBtn.className = 'sbtn green';
    loadBtn.style.cssText = 'padding:3px 9px;font-size:11px';
    loadBtn.textContent = '⊞ Load';
    loadBtn.onclick = () => loadPreset(i);

    const delBtn = document.createElement('button');
    delBtn.className = 'sbtn red';
    delBtn.style.cssText = 'padding:3px 7px;font-size:11px';
    delBtn.textContent = '✕';
    delBtn.onclick = () => deletePreset(i);

    row.append(name, date, loadBtn, delBtn);
    el.appendChild(row);
  });
}

/** Exports all presets as a standalone .json file. */
function exportPresets() {
  if (genPresets.length === 0) { toast('No presets to export'); return; }
  const slug = projectName.replace(/[^a-z0-9_\-]/gi, '_') || 'project';
  dlFile(`${slug}_presets.json`, JSON.stringify({ version: 1, presets: genPresets }, null, 2));
  toast(`Exported ${genPresets.length} preset${genPresets.length > 1 ? 's' : ''}`);
}

/**
 * Exports all presets as a human-readable plain-text summary (.txt).
 * Each preset is rendered as a labelled block showing its key settings:
 * fill mode, selected categories, weighted symbol percentages,
 * Perlin noise bands, water parameters, and river/stream pairs.
 */
function exportPresetsTxt() {
  if (genPresets.length === 0) { toast('No presets to export'); return; }
  const lines = [];
  const hr = '─'.repeat(52);

  lines.push('TERRASCII — Generation Presets');
  lines.push(`Project: ${projectName}`);
  lines.push(`Exported: ${new Date().toLocaleString()}`);
  lines.push(`Presets: ${genPresets.length}`);
  lines.push('');

  genPresets.forEach((p, i) => {
    lines.push(hr);
    lines.push(`[${i + 1}] ${p.name}`);
    if (p.savedAt) lines.push(`    Saved: ${new Date(p.savedAt).toLocaleString()}`);
    lines.push(`    Fill mode: ${p.genFill || 'overwrite'}`);

    // ── Weighted symbols ──
    if (p.weighted?.weights && Object.keys(p.weighted.weights).length > 0) {
      lines.push('');
      lines.push('    Weighted Random:');
      const total = Object.values(p.weighted.weights).reduce((s, w) => s + w, 0);
      Object.entries(p.weighted.weights).forEach(([ch, w]) => {
        const pct = total > 0 ? ((w / total) * 100).toFixed(1) : '0.0';
        lines.push(`      "${generationPresetSymbolLabel(p,ch)}"  weight ${w}  (${pct}%)`);
      });
    }

    // ── Perlin bands ──
    if (p.perlin) {
      lines.push('');
      lines.push('    Perlin Noise:');
      lines.push(`      Scale: ${p.perlin.scale ?? 5}  Octaves: ${p.perlin.octaves ?? 3}  Seed: ${p.perlin.seed ?? 42}  Coherence: ${p.perlin.coherence ?? 0}`);
      if (p.perlin.bands && Object.keys(p.perlin.bands).length > 0) {
        lines.push('      Bands:');
        Object.entries(p.perlin.bands).forEach(([ch, b]) => {
          const status = b.disabled ? ' [disabled]' : '';
          lines.push(`        "${generationPresetSymbolLabel(p,ch)}"  ${b.lo}–${b.hi}${status}`);
        });
      }
    }

    // ── Water settings ──
    if (p.water) {
      const w = p.water;
      lines.push('');
      lines.push('    Water:');
      lines.push(`      Lakes: ${w.lakes ?? 0}  Radius: ${w.radMin ?? 3}–${w.radMax ?? 8}  Lake seed: ${w.lakeSeed ?? 13}`);
      if (Array.isArray(w.rings) && w.rings.length > 0) {
        lines.push(`      Depth rings: ${w.rings.map((r, ri) => `${ri === 0 ? 'center' : ri === w.rings.length - 1 ? 'shore' : `ring${ri + 1}`}="${r.sym}" w=${r.width}`).join('  ')}`);
      }
      lines.push(`      Rivers: meander=${w.meander ?? 4}  seed=${w.seed ?? 7}`);
      if (w.routeStyles) {
        Object.values(w.routeStyles).forEach(style => {
          lines.push(`      ${style.name}: color=${style.color} H="${style.symbols?.h}" V="${style.symbols?.v}" corners="${style.symbols?.ne}${style.symbols?.nw}${style.symbols?.se}${style.symbols?.sw}" J="${style.symbols?.junction}"`);
        });
      } else {
        lines.push(`      Symbols: river-H="${w.symRiverH ?? '═'}"  river-V="${w.symRiverV ?? '║'}"  stream="${w.symStreamA ?? '\\'}"` );
      }
      if (Array.isArray(w.riverPairs) && w.riverPairs.length > 0) {
        lines.push(`      Paths (${w.riverPairs.length}):`);
        w.riverPairs.forEach((pair, pi) => {
          const src = pair.src ? `(${pair.src.wx},${pair.src.wy})` : 'unset';
          const dst = pair.dst ? `(${pair.dst.wx},${pair.dst.wy})` : 'unset';
          lines.push(`        ${pi + 1}. ${pair.type ?? 'river'}  ${src} → ${dst}`);
        });
      }
    }

    if (p.roads) {
      const r = p.roads;
      lines.push('');
      lines.push('    Roads & Paths:');
      lines.push(`      Meander: ${r.meander ?? 2}  Seed: ${r.seed ?? 99}`);
      if (r.routeStyles) {
        Object.values(r.routeStyles).forEach(style => {
          lines.push(`      ${style.name}: color=${style.color} H="${style.symbols?.h}" V="${style.symbols?.v}" corners="${style.symbols?.ne}${style.symbols?.nw}${style.symbols?.se}${style.symbols?.sw}" J="${style.symbols?.junction}"`);
        });
      }
      if (Array.isArray(r.roadPairs) && r.roadPairs.length > 0) {
        lines.push(`      Routes (${r.roadPairs.length}):`);
        r.roadPairs.forEach((pair, pi) => {
          const src = pair.src ? `(${pair.src.wx},${pair.src.wy})` : 'unset';
          const dst = pair.dst ? `(${pair.dst.wx},${pair.dst.wy})` : 'unset';
          lines.push(`        ${pi + 1}. ${pair.type ?? 'road'}  ${src} → ${dst}`);
        });
      }
    }

    lines.push('');
  });

  lines.push(hr);
  const slug = projectName.replace(/[^a-z0-9_\-]/gi, '_') || 'project';
  dlFile(`${slug}_presets.txt`, lines.join('\n'));
  toast(`Exported ${genPresets.length} preset${genPresets.length > 1 ? 's' : ''} as .txt`);
}

/** Toggles the Presets export split-button dropdown. */
function togglePresetsDropdown(btn) {
  const dd = document.getElementById('presets-export-dropdown');
  dd.classList.toggle('open');
  if (dd.classList.contains('open')) {
    setTimeout(() => document.addEventListener('click', closePresetsDropdown, { once: true }), 0);
  }
}

/** Closes the Presets export dropdown. */
function closePresetsDropdown() {
  const dd = document.getElementById('presets-export-dropdown');
  if (dd) dd.classList.remove('open');
}

/** Imports presets from a .json file, merging with any existing presets. */
async function importPresets(event) {
  const file = event.target.files[0];
  if (!file) return;
  event.target.value = '';
  try {
    const data = JSON.parse(await file.text());
    const incoming = Array.isArray(data.presets) ? data.presets
                   : Array.isArray(data)          ? data
                   : null;
    if (!incoming || incoming.length === 0) { toast('No presets found in file'); return; }
    genPresets.push(...incoming);
    buildPresetList();
    scheduleAutosave();
    toast(`Imported ${incoming.length} preset${incoming.length > 1 ? 's' : ''}`);
  } catch(e) {
    toast('Failed to parse presets file');
  }
}

function setGenTab(tab) {
  genTab = tab;
  genMode = tab === 'water' ? 'water' : tab;
  ['weighted','perlin','water','roads','presets'].forEach(t => {
    const btn = document.getElementById(`gen-tab-${t}`);
    const panel = document.getElementById(`gen-panel-${t}`);
    const isActive = t === tab;
    if (btn) {
      btn.classList.toggle('active', isActive);
      btn.style.borderBottomColor = isActive ? 'var(--accent)' : 'transparent';
      btn.style.color = isActive ? 'var(--accent)' : 'var(--text2)';
    }
    if (panel) panel.classList.toggle('active', isActive);
  });
  if (tab === 'presets') buildPresetList();
  if (tab === 'roads')   buildRoadsTab();
}

function openGenModal() {
  if (genTiles.size === 0) genTiles = new Set([activeMap]);
  const total = GRID_COLS * GRID_ROWS;
  genTiles = new Set([...genTiles].filter(i => i < total));

  if (genCats.size === 0) {
    genCats = new Set(genEligibleCats().map(c => c.id));
  } else {
    const validIds = new Set(genEligibleCats().map(c => c.id));
    genCats = new Set([...genCats].filter(id => validIds.has(id)));
  }

  document.getElementById('gen-scale').value    = genScale;
  document.getElementById('gen-scale-val').textContent = genScale;
  document.getElementById('gen-octaves').value  = genOctaves;
  document.getElementById('gen-octaves-val').textContent = genOctaves;
  document.getElementById('gen-seed').value     = genSeed;
  document.getElementById('gen-coherence').value   = genCoherence;
  document.getElementById('gen-coherence-val').textContent  = genCoherence;
  document.getElementById('gen-coherence-p').value  = genCoherence;
  document.getElementById('gen-coherence-pv').textContent   = genCoherence;

  buildGenTileGrid();
  buildGenCatList();
  buildGenSymList();
  setGenTab(genTab);
  setGenFill(genFill);
  buildWaterRingList();
  buildWaterSymSelects();
  buildRiverPairList();
  refreshRiverHighlights();
  openModal('modal-gen');
}

// ── Category filter list ──
function buildGenCatList() {
  ['w','p'].forEach(suffix => {
    const el = document.getElementById(`gen-cat-list-${suffix}`);
    if (!el) return;
    el.innerHTML = '';
    genEligibleCats().forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'tile-check' + (genCats.has(cat.id) ? ' checked' : '');
      btn.style.cssText = 'display:flex;align-items:center;gap:5px;padding:4px 10px;min-height:0';
      const dot = document.createElement('span');
      dot.style.cssText = `width:9px;height:9px;border-radius:50%;background:${cat.color};flex-shrink:0`;
      const lbl = document.createElement('span');
      lbl.style.fontSize = '11px';
      lbl.textContent = cat.name;
      btn.append(dot, lbl);
      btn.onclick = () => {
        genCats.has(cat.id) ? genCats.delete(cat.id) : genCats.add(cat.id);
        buildGenCatList();
        buildGenSymList();
      };
      el.appendChild(btn);
    });
  });
}

function genSelectCats(v) {
  genCats = v ? new Set(genEligibleCats().map(c => c.id)) : new Set();
  buildGenCatList();
  buildGenSymList();
}

// ── Tile grid ──
function buildGenTileGrid() {
  const grid = document.getElementById('gen-tile-grid');
  grid.style.gridTemplateColumns = `repeat(${GRID_COLS}, 1fr)`;
  grid.innerHTML = '';
  const total = GRID_COLS * GRID_ROWS;
  for (let i = 0; i < total; i++) {
    const r = Math.floor(i / GRID_COLS), c = i % GRID_COLS;
    const el = document.createElement('div');
    el.className = 'tile-check' + (genTiles.has(i) ? ' checked' : '');
    el.textContent = `[${c},${r}]`;
    el.onclick = () => {
      genTiles.has(i) ? genTiles.delete(i) : genTiles.add(i);
      el.classList.toggle('checked', genTiles.has(i));
    };
    grid.appendChild(el);
  }
}

function genSelectAll(v) {
  const total = GRID_COLS * GRID_ROWS;
  genTiles = v ? new Set(Array.from({length: total}, (_, i) => i)) : new Set();
  buildGenTileGrid();
}

// ── Mode / fill toggles ──
// setGenMode is kept for backward compatibility — tab switching is handled by setGenTab.
function setGenMode(m) { genMode = m; }

function setGenFill(f) {
  genFill = f;
  // Update all fill button pairs
  [['overwrite','skip'],['overwrite-p','skip-p'],['overwrite-w','skip-w']].forEach(([ov, sk]) => {
    const oel = document.getElementById(`gen-fill-${ov}`);
    const sel = document.getElementById(`gen-fill-${sk}`);
    if (oel) oel.classList.toggle('active', f === 'overwrite');
    if (sel) sel.classList.toggle('active', f === 'skip');
  });
}

function buildGenSymList() {
  const allSyms = genEligibleCats()
    .filter(cat => genCats.has(cat.id))
    .flatMap(cat => cat.symbols.map(sym => ({sym, cat})));

  // Weighted list
  const listW = document.getElementById('gen-sym-list-w');
  if (listW) {
    listW.innerHTML = '';
    if (allSyms.length === 0) {
      listW.innerHTML = '<div class="muted" style="padding:8px 0">No categories selected.</div>';
    } else {
      const n = allSyms.length;
      allSyms.forEach(({sym}) => {
        if (genWeightState[genSymbolKey(sym)] === undefined)
          genWeightState[genSymbolKey(sym)] = { weight: 100 / n };
      });
      buildWeightedList(listW, allSyms);
    }
  }

  // Perlin list
  const listP = document.getElementById('gen-sym-list-p');
  if (listP) {
    listP.innerHTML = '';
    if (allSyms.length === 0) {
      listP.innerHTML = '<div class="muted" style="padding:8px 0">No categories selected.</div>';
    } else {
      const n = allSyms.length;
      allSyms.forEach(({sym}, idx) => {
        if (!genPerlinState[genSymbolKey(sym)]) {
          genPerlinState[genSymbolKey(sym)] = {
            lo: (idx / n) * 100,
            hi: ((idx + 1) / n) * 100,
            disabled: false
          };
        }
      });
      buildPerlinList(listP, allSyms);
    }
  }
}

// ── Weighted list ──
function buildWeightedList(list, allSyms) {
  // Total bar
  const totalRow = document.createElement('div');
  totalRow.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:11px;color:var(--text3)';
  const totalLbl = document.createElement('span');
  totalLbl.id = 'gen-weight-total';
  totalLbl.style.cssText = 'font-family:var(--mono);color:var(--accent2)';
  totalRow.innerHTML = 'Total: ';
  totalRow.appendChild(totalLbl);
  list.appendChild(totalRow);

  allSyms.forEach(({sym, cat}) => {
    const row = document.createElement('div');
    row.className = 'gen-sym-row'; row.dataset.genKey = genSymbolKey(sym);

    const ch = document.createElement('div');
    ch.className = 'gen-sym-char';
    ch.textContent = sym.char === ' ' ? '·' : sym.char;
    ch.style.color = sym.color || cat.color;
    ch.style.backgroundColor = sym.background || '';

    const nm = document.createElement('div');
    nm.className = 'gen-sym-name';
    nm.textContent = `${sym.name} · ${sym.width || 1} × ${sym.height || 1}`; nm.title = cat.name;

    const wrap = document.createElement('div');
    wrap.className = 'gen-weight-wrap';

    const inp = document.createElement('input');
    inp.type = 'number'; inp.min = 0; inp.max = 100; inp.step = 'any';
    inp.value = genWeightState[genSymbolKey(sym)]?.weight ?? 0;
    inp.oninput = () => {
      genWeightState[genSymbolKey(sym)].weight = clamp(parseFloat(inp.value) || 0, 0, 100);
      updateWeightBars(allSyms);
    };

    const barWrap = document.createElement('div');
    barWrap.className = 'gen-weight-bar';
    const fill = document.createElement('div');
    fill.className = 'gen-weight-fill';
    fill.dataset.symbolKey = genSymbolKey(sym);
    fill.style.background = sym.color || cat.color;
    barWrap.appendChild(fill);

    wrap.append(inp, barWrap);
    row.append(ch, nm, wrap);
    list.appendChild(row);
  });

  updateWeightBars(allSyms);
}

function updateWeightBars(allSyms) {
  const total = allSyms.reduce((s, {sym}) => s + (genWeightState[genSymbolKey(sym)]?.weight || 0), 0);
  const lbl = document.getElementById('gen-weight-total');
  if (lbl) {
    lbl.textContent = total.toFixed(1) + '%';
    lbl.style.color = Math.abs(total - 100) < 0.5 ? 'var(--accent)' : 'var(--accent2)';
  }
  allSyms.forEach(({sym}) => {
    const fill = document.querySelector(`.gen-weight-fill[data-char="${CSS.escape(sym.char)}"]`);
    if (fill && total > 0)
      fill.style.width = ((genWeightState[genSymbolKey(sym)]?.weight || 0) / total * 100) + '%';
  });
}

// ── Perlin dual-range list ──
function buildPerlinList(list, allSyms) {
  allSyms.forEach(({sym, cat}) => {
    const state = genPerlinState[genSymbolKey(sym)];
    // Init disabled flag if not set
    if (state.disabled === undefined) state.disabled = false;

    const row = document.createElement('div');
    row.className = 'gen-sym-row'; row.dataset.genKey = genSymbolKey(sym);
    row.style.opacity = state.disabled ? '0.35' : '1';
    row.style.transition = 'opacity .15s';

    const ch = document.createElement('div');
    ch.className = 'gen-sym-char';
    ch.textContent = sym.char === ' ' ? '·' : sym.char;
    ch.style.color = sym.color || cat.color;
    ch.style.backgroundColor = sym.background || '';

    const nm = document.createElement('div');
    nm.className = 'gen-sym-name';
    nm.textContent = `${sym.name} · ${sym.width || 1} × ${sym.height || 1}`; nm.title = cat.name;

    const wrap = document.createElement('div');
    wrap.className = 'dual-range-wrap';
    wrap.style.pointerEvents = state.disabled ? 'none' : '';

    const track = document.createElement('div');
    track.className = 'dual-range-track';

    const fill = document.createElement('div');
    fill.className = 'dual-range-fill';
    fill.style.background = sym.color || cat.color;
    fill.style.opacity = '0.55';

    const loIn = document.createElement('input');
    loIn.step = 'any'; loIn.type = 'range'; loIn.min = 0; loIn.max = 100; loIn.value = state.lo;
    const hiIn = document.createElement('input');
    hiIn.step = 'any'; hiIn.type = 'range'; hiIn.min = 0; hiIn.max = 100; hiIn.value = state.hi;

    const valLbl = document.createElement('button');
    valLbl.type = 'button'; valLbl.title = 'Edit exact Perlin bounds';
    valLbl.setAttribute('aria-label', `Edit ${sym.name} Perlin bounds`);
    valLbl.onclick = () => openTerrainBandEditor(sym);
    valLbl.className = 'dual-range-val';
    valLbl.style.color = state.disabled ? 'var(--text3)' : '';

    function updateDual() {
      let lo = parseFloat(loIn.value), hi = parseFloat(hiIn.value);
      if (lo > hi) { if (document.activeElement === loIn) hi = lo; else lo = hi; }
      loIn.value = lo; hiIn.value = hi;
      state.lo = lo; state.hi = hi;
      fill.style.left  = lo + '%';
      fill.style.width = (hi - lo) + '%';
      valLbl.textContent = Number(lo.toFixed(3)) + '–' + Number(hi.toFixed(3));
      // Bring the thumb that is closer to the midpoint to the front so it
      // remains clickable when both thumbs are at the same position.
      // When lo === hi, give the hi thumb priority (it can only move right).
      if (lo >= hi) {
        loIn.style.zIndex = '1';
        hiIn.style.zIndex = '2';
      } else {
        loIn.style.zIndex = '2';
        hiIn.style.zIndex = '1';
      }
    }

    loIn.oninput = hiIn.oninput = updateDual;
    updateDual();

    // ── Disable checkbox ──
    const cbWrap = document.createElement('label');
    cbWrap.title = 'Enable / disable this symbol';
    cbWrap.style.cssText = 'display:flex;align-items:center;gap:4px;cursor:pointer;flex-shrink:0;margin-left:4px';

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !state.disabled;
    cb.style.cssText = 'width:13px;height:13px;accent-color:var(--accent);cursor:pointer';
    cb.onchange = () => {
      state.disabled = !cb.checked;
      row.style.opacity      = state.disabled ? '0.35' : '1';
      wrap.style.pointerEvents = state.disabled ? 'none'  : '';
      valLbl.style.color     = state.disabled ? 'var(--text3)' : '';
    };

    cbWrap.appendChild(cb);
    wrap.append(track, fill, loIn, hiIn);
    row.append(ch, nm, wrap, valLbl, cbWrap);
    list.appendChild(row);
  });
}

/* ════════════════════════════════════════════
   PERLIN NOISE
   Self-contained seeded Perlin noise implementation.
   Used for terrain generation (Perlin tab) and river meander.
════════════════════════════════════════════ */

/**
 * Creates a seeded 2D Perlin noise function.
 * Returns a function noise(x, y) → [0, 1].
 * Uses a seeded LCG to shuffle the permutation table so results
 * are deterministic for a given seed.
 */
function makePerlin(seed) {
  // Seeded LCG + simple gradient noise
  let s = seed | 0;
  function rand() { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; }
  const P = new Uint8Array(512);
  const base = new Uint8Array(256);
  for (let i = 0; i < 256; i++) base[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) P[i] = base[i & 255];

  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + t * (b - a); }
  function grad(h, x, y) {
    const v = h & 3;
    return (v === 0 ? x+y : v === 1 ? -x+y : v === 2 ? x-y : -x-y);
  }

  return function noise(x, y) {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = fade(x), v = fade(y);
    const a = P[X]+Y, b = P[X+1]+Y;
    return (lerp(
      lerp(grad(P[a],   x,   y), grad(P[b],   x-1, y),   u),
      lerp(grad(P[a+1], x,   y-1), grad(P[b+1], x-1, y-1), u),
      v
    ) + 1) / 2;  // normalize to 0-1
  };
}

/**
 * Combines multiple octaves of Perlin noise for more natural-looking terrain.
 * persistence controls how quickly amplitude decreases per octave (0–1).
 */
function octaveNoise(noiseFn, x, y, octaves, persistence) {
  let val = 0, amp = 1, freq = 1, max = 0;
  for (let i = 0; i < octaves; i++) {
    val += noiseFn(x * freq, y * freq) * amp;
    max += amp; amp *= persistence; freq *= 2;
  }
  return val / max;
}

/* ════════════════════════════════════════════
   SMOOTHING (coherence)
════════════════════════════════════════════ */

/**
 * Applies cellular-automata majority-rule smoothing to a tile.
 * Each cell is replaced by its most common neighbor if that neighbor
 * appears in 5 or more of the 8 surrounding cells.
 * `passes` controls how many rounds of smoothing to apply.
 */
function smoothMap(mi, passes) {
  for (let p = 0; p < passes; p++) {
    const next = maps[mi].map(r => [...r]);
    for (let r = 0; r < TILE_H; r++) {
      for (let c = 0; c < TILE_W; c++) {
        // Count neighbors
        const counts = {};
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r+dr, nc = c+dc;
            if (nr >= 0 && nr < TILE_H && nc >= 0 && nc < TILE_W) {
              const ch = maps[mi][nr][nc];
              counts[ch] = (counts[ch] || 0) + 1;
            }
          }
        // Replace with majority neighbor if it differs
        const best = Object.entries(counts).sort((a,b) => b[1]-a[1])[0];
        if (best && best[1] >= 5) next[r][c] = best[0];
      }
    }
    for (let r = 0; r < TILE_H; r++) for (let c = 0; c < TILE_W; c++) {
      if (!richTileAt(activeLayer(), mi, r, c)) setEditorCell(mi, r, c, next[r][c]);
    }
  }
}

/* ════════════════════════════════════════════
/* ════════════════════════════════════════════
   WATER GENERATION — LAKE PLACEMENT TRACKING
   _lakePlaced tracks cells written during the lake pass so rivers/streams
   know when they've reached a body of water and should stop.
════════════════════════════════════════════ */

// Set of "wx,wy" keys for cells placed by the lake generator this run.
// Rivers stop here; they do NOT stop at each other's cells.
const _lakePlaced = new Set();

function isLakePlaced(wx, wy) {
  return _lakePlaced.has(`${wx},${wy}`);
}

const ROUTE_STYLE_DEFAULTS = {
  river: {
    name: 'River',
    color: '#4a90c4',
    symbols: { h: '═', v: '║', ne: '╚', nw: '╝', se: '╔', sw: '╗', junction: '╬', diagUp: '/', diagDown: '\\' },
  },
  stream: {
    name: 'Stream',
    color: '#7ab8e0',
    symbols: { h: '~', v: '∿', ne: '/', nw: '\\', se: '\\', sw: '/', junction: '+', diagUp: '/', diagDown: '\\' },
  },
  road: {
    name: 'Road',
    color: '#c8b060',
    symbols: { h: '═', v: '║', ne: '╚', nw: '╝', se: '╔', sw: '╗', junction: '╬', diagUp: '/', diagDown: '\\' },
  },
  path: {
    name: 'Path',
    color: '#b0a070',
    symbols: { h: '-', v: '|', ne: '/', nw: '\\', se: '\\', sw: '/', junction: '+', diagUp: '/', diagDown: '\\' },
  },
};

const ROUTE_SYMBOL_FIELDS = [
  ['h', 'H'], ['v', 'V'], ['ne', 'NE'], ['nw', 'NW'], ['se', 'SE'],
  ['sw', 'SW'], ['junction', 'J'], ['diagUp', '/'], ['diagDown', '\\'],
];

function buildRouteStyleControls(containerId, styleIds) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  styleIds.forEach(styleId => {
    const style = ROUTE_STYLE_DEFAULTS[styleId];
    const wrap = document.createElement('div');
    wrap.style.cssText = 'border:1px solid var(--border);background:var(--surface);border-radius:3px;padding:7px;display:flex;flex-direction:column;gap:6px';
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;gap:8px';
    const title = document.createElement('span');
    title.textContent = style.name;
    title.style.cssText = 'font-size:11px;font-weight:700;color:var(--text);letter-spacing:.8px;text-transform:uppercase;min-width:70px';
    const color = document.createElement('input');
    color.type = 'color';
    color.id = `route-${styleId}-color`;
    color.value = style.color;
    color.title = `${style.name} color`;
    color.style.cssText = 'width:34px;height:24px;flex-shrink:0';
    const reset = document.createElement('button');
    reset.className = 'sbtn';
    reset.textContent = 'Reset';
    reset.style.cssText = 'padding:2px 7px;font-size:10px;min-height:auto;margin-left:auto';
    reset.onclick = () => resetRouteStyleControls(styleId);
    head.append(title, color, reset);
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(48px,1fr));gap:5px';
    ROUTE_SYMBOL_FIELDS.forEach(([key, label]) => {
      const field = document.createElement('label');
      field.style.cssText = 'display:flex;align-items:center;gap:3px;font-size:10px;color:var(--text2)';
      const span = document.createElement('span');
      span.textContent = label;
      span.style.cssText = 'width:20px;text-align:right';
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 64;
      input.id = `route-${styleId}-${key}`;
      input.value = style.symbols[key];
      input.style.cssText = 'width:26px;text-align:center;font-family:var(--mono);padding:2px 4px';
      field.append(span, input);
      grid.appendChild(field);
    });
    wrap.append(head, grid);
    container.appendChild(wrap);
  });
}

function resetRouteStyleControls(styleId) {
  const style = ROUTE_STYLE_DEFAULTS[styleId];
  if (!style) return;
  const color = document.getElementById(`route-${styleId}-color`);
  if (color) color.value = style.color;
  ROUTE_SYMBOL_FIELDS.forEach(([key]) => {
    const input = document.getElementById(`route-${styleId}-${key}`);
    if (input) input.value = style.symbols[key];
  });
}

function readRouteStyle(styleId) {
  const defaults = ROUTE_STYLE_DEFAULTS[styleId];
  const symbols = {};
  ROUTE_SYMBOL_FIELDS.forEach(([key]) => {
    const value = document.getElementById(`route-${styleId}-${key}`)?.value;
    symbols[key] = value || defaults.symbols[key];
  });
  return {
    id: styleId,
    name: defaults.name,
    color: document.getElementById(`route-${styleId}-color`)?.value || defaults.color,
    symbols,
  };
}

function captureRouteStyles(styleIds) {
  const out = {};
  styleIds.forEach(id => out[id] = readRouteStyle(id));
  return out;
}

function applyRouteStyleSnapshot(snapshot) {
  if (!snapshot) return;
  Object.entries(snapshot).forEach(([styleId, style]) => {
    if (!ROUTE_STYLE_DEFAULTS[styleId]) return;
    const color = document.getElementById(`route-${styleId}-color`);
    if (color && style.color) color.value = style.color;
    Object.entries(style.symbols || {}).forEach(([key, value]) => {
      const input = document.getElementById(`route-${styleId}-${key}`);
      if (input && value) input.value = value;
    });
  });
}

function routeDirKey(dx, dy) {
  return `${Math.sign(dx)},${Math.sign(dy)}`;
}

function oppositeRouteDir(key) {
  const [dx, dy] = key.split(',').map(Number);
  return `${-dx},${-dy}`;
}

function buildRouteTopology(path) {
  const points = new Map();
  const ordered = [];
  const ensure = (point) => {
    const key = `${point.wx},${point.wy}`;
    let node = points.get(key);
    if (!node) {
      node = { wx: point.wx, wy: point.wy, dirs: new Set() };
      points.set(key, node);
      ordered.push(node);
    }
    return node;
  };

  path.forEach(ensure);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const dx = Math.sign(b.wx - a.wx);
    const dy = Math.sign(b.wy - a.wy);
    if (!dx && !dy) continue;
    const from = ensure(a);
    const to = ensure(b);
    const dir = routeDirKey(dx, dy);
    from.dirs.add(dir);
    to.dirs.add(oppositeRouteDir(dir));
  }
  return ordered;
}

function routeSymbolFromDirs(style, dirs) {
  const steps = [...dirs].map(key => {
    const [dx, dy] = key.split(',').map(Number);
    return { dx, dy };
  });
  if (!steps.length) return style.symbols.h;
  if (steps.length >= 3) return style.symbols.junction;
  const diagonal = steps.find(s => s.dx !== 0 && s.dy !== 0);
  if (diagonal) return diagonal.dx === diagonal.dy ? style.symbols.diagDown : style.symbols.diagUp;
  const hasE = steps.some(s => s.dx > 0), hasW = steps.some(s => s.dx < 0);
  const hasS = steps.some(s => s.dy > 0), hasN = steps.some(s => s.dy < 0);
  if ((hasE && hasW) || (steps.length === 1 && steps[0].dx !== 0)) return style.symbols.h;
  if ((hasN && hasS) || (steps.length === 1 && steps[0].dy !== 0)) return style.symbols.v;
  if (hasN && hasE) return style.symbols.ne;
  if (hasN && hasW) return style.symbols.nw;
  if (hasS && hasE) return style.symbols.se;
  if (hasS && hasW) return style.symbols.sw;
  return style.symbols.junction;
}

function drawRoutePath(path, style, setter) {
  buildRouteTopology(path).forEach(point => {
    const ch = routeSymbolFromDirs(style, point.dirs);
    setter(point.wx, point.wy, ch, style.color);
  });
}

/** Marks a world cell as having been placed by the lake generator this run. */
function markLakePlaced(wx, wy) {
  _lakePlaced.add(`${wx},${wy}`);
}

function buildWaterRingList() {
  const el = document.getElementById('water-ring-list');
  if (!el) return;
  el.innerHTML = '';
  waterRings.forEach((ring, i) => {
    const row = document.createElement('div');
    row.className = 'water-ring-row';

    const lbl = document.createElement('span');
    lbl.style.cssText = 'font-size:11px;color:var(--text3);width:60px;flex-shrink:0';
    lbl.textContent = i === 0 ? 'Center' : i === waterRings.length - 1 ? 'Shore' : `Ring ${i+1}`;

    const symIn = document.createElement('input');
    symIn.type = 'text'; symIn.maxLength = 64;
    symIn.className = 'water-sym-pick';
    symIn.value = ring.sym;
    symIn.oninput = e => { ring.sym = e.target.value || ring.sym; };

    const wLbl = document.createElement('span');
    wLbl.style.cssText = 'font-size:11px;color:var(--text2);margin-left:6px';
    wLbl.textContent = 'Width';

    const wIn = document.createElement('input');
    wIn.type = 'number'; wIn.min = 1; wIn.max = 20; wIn.value = ring.width;
    wIn.style.width = '52px';
    wIn.oninput = e => { ring.width = Math.max(1, parseInt(e.target.value) || 1); };

    const spacer = document.createElement('span');
    spacer.style.flex = '1';

    const delBtn = document.createElement('button');
    delBtn.className = 'sbtn red';
    delBtn.textContent = '✕';
    delBtn.style.padding = '3px 7px';
    delBtn.disabled = waterRings.length <= 1;
    delBtn.onclick = () => { waterRings.splice(i, 1); buildWaterRingList(); };

    row.append(lbl, symIn, wLbl, wIn, spacer, delBtn);
    el.appendChild(row);
  });
}

function addWaterRing() {
  waterRings.push({ sym: '~', width: 1 });
  buildWaterRingList();
}

// ── Populate palette-driven selects ──
function buildWaterSymSelects() {
  buildRouteStyleControls('water-route-style-list', ['river', 'stream']);
}

/* ════════════════════════════════════════════
   RIVER / STREAM GENERATION
   Each river or stream is an explicit source→destination pair stored in
   riverPairs[]. Generation runs in two ordered passes:
     ① Bodies of Water (lakes, Poisson-disk spaced)
     ② Rivers & Streams (noise-guided with destination pull)
════════════════════════════════════════════ */
function runWaterGen() {
  pushUndo();
  // Read UI parameters
  const meander    = parseInt(document.getElementById('wtr-meander').value)      || 4;
  const riverSeed  = parseInt(document.getElementById('wtr-seed').value)         || 7;
  const lakes      = parseInt(document.getElementById('wtr-lakes').value)        || 0;
  const radMin     = parseInt(document.getElementById('wtr-rad-min').value)      || 3;
  const radMax     = parseInt(document.getElementById('wtr-rad-max').value)      || 8;
  const lakeSeed   = parseInt(document.getElementById('wtr-lake-seed').value)    || 13;

  const routeStyles = {
    river: readRouteStyle('river'),
    stream: readRouteStyle('stream'),
  };

  // Clear the per-run lake tracker
  _lakePlaced.clear();

  const worldW = GRID_COLS * TILE_W;
  const worldH = GRID_ROWS * TILE_H;

  let rs = riverSeed | 0;
  function rng() { rs = (rs * 1664525 + 1013904223) & 0xffffffff; return (rs >>> 0) / 0xffffffff; }

  // Two noise layers at meaningful scale for tile size
  const mNoise  = makePerlin(riverSeed + 1);
  const mNoise2 = makePerlin(riverSeed + 7);
  const NS = 0.12; // scale: produces ~2 full cycles across a 18-cell tile

  // ── Draw rivers and streams from source→destination pairs ──
  const validPairs = riverPairs.filter(p => p.src && p.dst);

  validPairs.forEach(pair => {
    const sx = pair.src.wx, sy = pair.src.wy;
    const ex = pair.dst.wx, ey = pair.dst.wy;
    const isStream = pair.type === 'stream';
    let wx = sx, wy = sy;
    let sDx = 0.0, sDy = 1.0;
    let horizRun = 0;
    const maxLen = (worldW + worldH) * 2;
    const destPull = 0.35;
    // Recent-position memory: keeps the last 4 visited cells to prevent
    // the wanderer from immediately doubling back into its own trail.
    const recentSteps = [];
    const MEMORY = 4;
    const path = [];

    for (let step = 0; step < maxLen; step++) {
      if (wx < 0 || wx >= worldW || wy < 0 || wy >= worldH) break;
      const info = worldGet(wx, wy);
      if (!info) break;
      if (isLakePlaced(wx, wy)) break;
      path.push({ wx, wy });

      // Record this position in the short-term memory
      recentSteps.push(`${wx},${wy}`);
      if (recentSteps.length > MEMORY) recentSteps.shift();

      // Stop after drawing the destination cell.
      // Streams use a 1-cell tolerance since diagonal steps can skip the exact coord.
      if (isStream ? (Math.abs(wx - ex) <= 1 && Math.abs(wy - ey) <= 1) : (wx === ex && wy === ey)) break;

      // Vector toward destination
      const toDx = ex - wx, toDy = ey - wy;
      const toDist = Math.sqrt(toDx * toDx + toDy * toDy);
      const normToDx = toDist > 0 ? toDx / toDist : 0;
      const normToDy = toDist > 0 ? toDy / toDist : 0;

      const pullStrength = Math.min(0.9, destPull + (1 - Math.min(toDist, 20) / 20) * 0.5);
      const hNoise = mNoise(wx * NS, wy * NS) * 2 - 1;
      const vNoise = mNoise2(wx * NS, wy * NS);
      const blendedDx = hNoise * (meander / 10) * (1 - pullStrength) + normToDx * pullStrength;
      const blendedDy = (vNoise * 0.3 + 0.4) * (1 - pullStrength) + normToDy * pullStrength;

      // Candidate step directions (primary + fallback) in preference order
      let ddx = 0, ddy = 0;
      if (isStream) {
        ddx = blendedDx >= 0 ? 1 : -1;
        ddy = normToDy >= 0 ? 1 : -1;
      } else if (horizRun >= 4) {
        ddy = normToDy >= 0 ? 1 : -1; horizRun = 0;
      } else if (Math.abs(blendedDx) > Math.abs(blendedDy) * 0.8) {
        ddx = blendedDx > 0 ? 1 : -1; ddy = 0; horizRun++;
      } else {
        ddy = blendedDy >= 0 ? 1 : -1;
        ddx = 0;
        horizRun = 0;
      }

      // Backtrack prevention: if the chosen step leads to a recently visited cell,
      // try an alternative direction that makes progress toward the destination instead.
      const nwx = clamp(wx + ddx, 0, worldW - 1);
      const nwy = clamp(wy + ddy, 0, worldH - 1);
      if (recentSteps.includes(`${nwx},${nwy}`)) {
        // Try the axis-aligned step toward destination as a fallback
        const altDdx = Math.abs(normToDx) >= Math.abs(normToDy) ? (normToDx >= 0 ? 1 : -1) : 0;
        const altDdy = Math.abs(normToDy) >  Math.abs(normToDx) ? (normToDy >= 0 ? 1 : -1) : 0;
        const anwx = clamp(wx + altDdx, 0, worldW - 1);
        const anwy = clamp(wy + altDdy, 0, worldH - 1);
        if (!recentSteps.includes(`${anwx},${anwy}`)) {
          ddx = altDdx; ddy = altDdy;
        }
        // If both are in recent history, accept the original to avoid infinite loops
      }

      sDx = sDx * 0.6 + ddx * 0.4;
      sDy = sDy * 0.6 + ddy * 0.4;
      wx = clamp(wx + ddx, 0, worldW - 1);
      wy = clamp(wy + ddy, 0, worldH - 1);
    }
    drawRoutePath(path, routeStyles[pair.type] || routeStyles.river, worldSetForce);
  });

  // ── Draw lakes (Poisson disk sampling for even distribution) ──
  let ls = lakeSeed | 0;
  function lrng() { ls = (ls * 1664525 + 1013904223) & 0xffffffff; return (ls >>> 0) / 0xffffffff; }
  const lakeNoise = makePerlin(lakeSeed + 3);
  const totalRingWidth = waterRings.reduce((s, r) => s + r.width, 0);

  if (lakes > 0 && totalRingWidth > 0) {
    // Poisson disk: minimum separation = radMax * 2 + 2 (edges never touch)
    const minDist = radMax * 2 + 2;
    const placed  = []; // [{cx, cy, rad}]
    const maxAttempts = 30; // candidates per lake before giving up

    for (let k = 0; k < lakes; k++) {
      let cx, cy, rad, attempts = 0, valid = false;
      while (attempts < maxAttempts) {
        attempts++;
        cx  = Math.floor(lrng() * worldW);
        cy  = Math.floor(lrng() * worldH);
        rad = radMin + Math.floor(lrng() * Math.max(1, radMax - radMin + 1));
        // Check minimum distance from all previously placed lakes
        valid = placed.every(p => {
          const dx = cx - p.cx, dy = cy - p.cy;
          return Math.sqrt(dx * dx + dy * dy) >= minDist;
        });
        if (valid) break;
      }
      if (!valid) continue; // skip if no valid position found after maxAttempts
      placed.push({ cx, cy, rad });

      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx2 = -rad; dx2 <= rad; dx2++) {
          const wx2 = cx + dx2, wy2 = cy + dy;
          const info = worldGet(wx2, wy2);
          if (!info) continue;
          if (!genTiles.has(info.mi)) continue;
          if (genFill === 'skip' && ['~','≈','═','║','\\','/'].includes(info.ch)) continue;

          const wobble  = lakeNoise(wx2 * 0.12, wy2 * 0.12) * 0.4 + 0.8;
          const dist    = Math.sqrt(dx2 * dx2 + dy * dy) / wobble;
          if (dist > rad) continue;

          const normDist = dist / rad;
          let sym = waterRings[waterRings.length - 1]?.sym || '~';
          let cumW = 0;
          for (const ring of waterRings) {
            cumW += ring.width / totalRingWidth;
            if (normDist <= cumW) { sym = ring.sym; break; }
          }
          worldSet(wx2, wy2, sym);
          markLakePlaced(wx2, wy2);
        }
      }
    }
  }

  // Refresh all tiles — rivers may have drawn outside genTiles boundaries
  const totalTiles = GRID_COLS * GRID_ROWS;
  for (let i = 0; i < totalTiles; i++) refreshMap(i);
  // Clear source/destination highlights — generation is complete
  document.querySelectorAll('.cell.river-src, .cell.river-dst')
    .forEach(c => c.classList.remove('river-src', 'river-dst'));
  persistAutosave(true);
  toast(`Water generated on ${genTiles.size} tile${genTiles.size > 1 ? 's' : ''}`);
}

/* ════════════════════════════════════════════
   WORLD COORDINATE ACCESSORS
   World coordinates (wx, wy) span the full multi-tile grid:
     wx = tileCol * TILE_W + cellCol
     wy = tileRow * TILE_H + cellRow
   These helpers translate between world space and tile+cell indices.
════════════════════════════════════════════ */

/**
 * Returns { mi, r, c, ch } for a world coordinate, or null if out of bounds.
 * Used by river/lake generation to read/write across tile boundaries.
 */
function worldGet(wx, wy) {
  const tileC = Math.floor(wx / TILE_W);
  const tileR = Math.floor(wy / TILE_H);
  if (tileC < 0 || tileC >= GRID_COLS || tileR < 0 || tileR >= GRID_ROWS) return null;
  const mi = tileR * GRID_COLS + tileC;
  return { mi, r: wy - tileR * TILE_H, c: wx - tileC * TILE_W, ch: maps[mi][wy - tileR * TILE_H][wx - tileC * TILE_W] };
}

/**
 * Writes a character to a world coordinate.
 * Only writes to tiles currently in genTiles (respects tile selection).
 * For terrain generation — use worldSetForce for rivers/streams.
 */
function worldSet(wx, wy, ch) {
  const info = worldGet(wx, wy);
  if (!info) return;
  if (!genTiles.has(info.mi)) return;
  setEditorCell(info.mi, info.r, info.c, ch);
  delete cellColors[`${info.mi},${info.r},${info.c}`];
}

/**
 * Writes a character to a world coordinate unconditionally (ignores genTiles).
 * Used for rivers and streams which must cross tile boundaries freely.
 */
function worldSetForce(wx, wy, ch, color = '') {
  const info = worldGet(wx, wy);
  if (!info) return;
  setEditorCell(info.mi, info.r, info.c, ch);
  const key = `${info.mi},${info.r},${info.c}`;
  if (color) cellColors[key] = color; else delete cellColors[key];
}

/* ════════════════════════════════════════════
   RESET & RANDOMISE
   These operate on the currently visible symbol list (filtered by
   checked categories) so they respect the user's category selection.
════════════════════════════════════════════ */

/** Returns all symbols from checked categories, excluding the Water category. */
function getActiveSyms() {
  return genEligibleCats()
    .filter(cat => genCats.has(cat.id))
    .flatMap(cat => cat.symbols.map(sym => ({sym, cat})));
}

/**
 * Resets all symbol weights and Perlin bands to even defaults.
 * Weighted mode: each symbol gets 100/n weight.
 * Perlin mode: 0–100 range divided into equal segments, one per symbol.
 */
function resetGenSymbols() {
  const syms = getActiveSyms();
  if (syms.length === 0) return;
  const n = syms.length;
  const even = 100 / n;
  syms.forEach(({sym}, i) => {
    genWeightState[genSymbolKey(sym)] = { weight: even };
    genPerlinState[genSymbolKey(sym)] = {
      lo: (i / n) * 100,
      hi: ((i + 1) / n) * 100,
      disabled: false
    };
  });
  buildGenSymList();
  toast('Reset to defaults');
}

/**
 * Assigns random non-overlapping noise bands to all active symbols.
 * Generates n-1 random cut points across 0–100, sorts them, and uses
 * the gaps as bands. Preserves each symbol's disabled state.
 */
function randomNoiseBands() {
  const syms = getActiveSyms();
  if (syms.length === 0) return;
  const n = syms.length;
  const cuts = Array.from({length: n - 1}, () => Math.floor(Math.random() * 99) + 1).sort((a, b) => a - b);
  const points = [0, ...cuts, 100];
  syms.forEach(({sym}, i) => {
    genPerlinState[genSymbolKey(sym)] = {
      lo: points[i],
      hi: points[i + 1],
      disabled: genPerlinState[genSymbolKey(sym)]?.disabled ?? false
    };
  });
  buildGenSymList();
  toast('Random bands applied');
}

/* ════════════════════════════════════════════
   RUN GENERATION
   Dispatches to the correct generator based on the active tab.
   Water tab: runs runWaterGen() (lakes then rivers/streams).
   Weighted tab: samples from a cumulative probability distribution.
   Perlin tab: maps octave noise values to symbol bands.
   Both terrain modes respect genFill (overwrite vs skip non-empty).
════════════════════════════════════════════ */
function runGeneration() {
  if (genTiles.size === 0) { toast('No tiles selected'); return; }

  // Water and Roads tabs have their own generators — dispatch and exit
  if (genTab === 'water') { runWaterGen(); closeModal('modal-gen'); return; }
  if (genTab === 'roads') { runRoadsGen(); return; }

  const coherence = genCoherence;
  // Collect all symbols from checked categories (water excluded)
  const allSyms = genEligibleCats()
    .filter(cat => genCats.has(cat.id))
    .flatMap(cat => cat.symbols.map(sym => ({sym, cat})));

  if (allSyms.length === 0) { toast('No categories selected'); return; }

  // Snapshot before any cells are overwritten
  pushUndo();

  if (genTab === 'weighted') {
    // ── Weighted Random ──
    // Build a cumulative distribution function (CDF) so a single random [0,1]
    // sample picks a symbol proportional to its weight.
    const total = allSyms.reduce((s, {sym}) => s + (genWeightState[genSymbolKey(sym)]?.weight || 0), 0);
    if (total <= 0) { toast('All weights are zero'); return; }

    const cdf = [];
    let cum = 0;
    allSyms.forEach(({sym}) => {
      cum += (genWeightState[genSymbolKey(sym)]?.weight || 0) / total;
      cdf.push({ char: sym.char, cum });
    });

    genTiles.forEach(mi => {
      for (let r = 0; r < TILE_H; r++)
        for (let c = 0; c < TILE_W; c++) {
          if (genFill === 'skip' && (maps[mi][r][c] !== ' ' || richTileAt(activeLayer(), mi, r, c))) continue;
          const rnd = Math.random();
          // cdf.find returns the first bucket whose cumulative value exceeds rnd
          const chosen = cdf.find(e => rnd <= e.cum) || cdf[cdf.length - 1];
          setEditorCell(mi, r, c, chosen.char);
          delete cellColors[`${mi},${r},${c}`];
        }
      if (coherence > 0) smoothMap(mi, coherence);
      refreshMap(mi);
    });

  } else {
    // ── Perlin Noise ──
    // Noise value (0–100) is compared against each symbol's [lo, hi] band.
    // If no band matches and Empty is not selected, snaps to the nearest band
    // so cells are never left blank unintentionally.
    const noiseFn = makePerlin(genSeed);

    // Sorted band list — disabled symbols are excluded
    const bands = allSyms
      .map(({sym}) => ({
        char: sym.char,
        lo: genPerlinState[genSymbolKey(sym)]?.lo ?? 0,
        hi: genPerlinState[genSymbolKey(sym)]?.hi ?? 0,
        disabled: genPerlinState[genSymbolKey(sym)]?.disabled ?? false
      }))
      .filter(b => b.hi > b.lo && !b.disabled)
      .sort((a, b) => a.lo - b.lo);

    if (bands.length === 0) { toast('No noise bands defined'); return; }

    // World-space sampling ensures seamless noise across tile boundaries
    const worldW = GRID_COLS * TILE_W;
    const worldH = GRID_ROWS * TILE_H;

    genTiles.forEach(mi => {
      const mr = Math.floor(mi / GRID_COLS), mc = mi % GRID_COLS;
      const baseX = mc * TILE_W, baseY = mr * TILE_H;

      for (let r = 0; r < TILE_H; r++) {
        for (let c = 0; c < TILE_W; c++) {
          if (genFill === 'skip' && (maps[mi][r][c] !== ' ' || richTileAt(activeLayer(), mi, r, c))) continue;

          // Scale world position into noise space
          const wx = (baseX + c) / worldW * genScale;
          const wy = (baseY + r) / worldH * genScale;
          const n  = octaveNoise(noiseFn, wx, wy, genOctaves, 0.5) * 100;

          // Find matching band; if no match and Empty is not active, snap to nearest
          const hasSpaceSym = allSyms.some(({sym}) => sym.char === ' ');
          const match = bands.find(b => n >= b.lo && n <= b.hi)
            || (!hasSpaceSym && bands.reduce((best, b) => {
                const d  = Math.min(Math.abs(n - b.lo), Math.abs(n - b.hi));
                const bd = Math.min(Math.abs(n - best.lo), Math.abs(n - best.hi));
                return d < bd ? b : best;
              }));
          setEditorCell(mi, r, c, match ? match.char : ' ');
          delete cellColors[`${mi},${r},${c}`];
        }
      }
      if (coherence > 0) smoothMap(mi, coherence);
      refreshMap(mi);
    });
  }

  scheduleAutosave();
  closeModal('modal-gen');
  toast(`Generated ${genTiles.size} tile${genTiles.size > 1 ? 's' : ''}`);
}

/* ════════════════════════════════════════════
   ROADS & PATHS GENERATION
   Generates roads and paths on the active layer.
   Reuses the river pathfinding algorithm with user-chosen route styles.
════════════════════════════════════════════ */

// Road/path pairs — same structure as riverPairs but stored separately
// so they don't interfere with the Water tab's river pairs.
// Each: { src: {wx,wy}|null, dst: {wx,wy}|null, type: 'road'|'path' }
let roadPairs = [];

// roadPickPending: { pairIdx, field } | null — same pick mechanism as rivers
let roadPickPending = null;

/**
 * Populates the Roads tab UI: updates the active layer badge,
 * populates the symbol selects from the active layer's palette,
 * and rebuilds the road pair list.
 */
function buildRoadsTab() {
  // Update active layer badge
  const badge = document.getElementById('roads-layer-badge');
  if (badge) {
    const layer = activeLayer();
    badge.textContent = layer ? layer.name : '—';
    const colors = { terrain: 'var(--accent)', underground: '#b070f0', structures: 'var(--accent2)' };
    badge.style.color = colors[layer?.id] || 'var(--text2)';
  }

  buildRouteStyleControls('road-route-style-list', ['road', 'path']);

  buildRoadPairList();
  refreshRoadHighlights();
}

/** Adds a new road or path pair to the list. */
function addRoadPair(type) {
  roadPairs.push({ src: null, dst: null, type: type || 'road' });
  buildRoadPairList();
  scheduleAutosave();
}

/** Rebuilds the road pair list UI in the Roads panel. */
function buildRoadPairList() {
  const el = document.getElementById('road-pair-list');
  if (!el) return;
  el.innerHTML = '';
  if (roadPairs.length === 0) {
    el.innerHTML = '<div class="muted" style="font-size:10px;padding:4px 0">No routes defined. Use + Road or + Path above.</div>';
    return;
  }
  roadPairs.forEach((pair, i) => {
    const isPath = pair.type === 'path';
    const row = document.createElement('div');
    row.className = 'river-pair-row'; // reuse river pair row styles

    const badge = document.createElement('span');
    badge.style.cssText = `font-size:9px;font-weight:700;padding:1px 4px;border-radius:2px;flex-shrink:0;
      background:${isPath ? '#1a1a0e' : '#0e1a0e'};
      color:${isPath ? 'var(--accent2)' : 'var(--accent)'};
      border:1px solid ${isPath ? 'var(--accent2)' : 'var(--accent)'};`;
    badge.textContent = isPath ? 'P' : 'R';
    badge.title = isPath ? 'Path' : 'Road';

    const srcBtn = document.createElement('button');
    srcBtn.className = 'river-coord-btn' + (pair.src ? ' set' : '');
    srcBtn.textContent = pair.src ? `(${pair.src.wx},${pair.src.wy})` : 'Set Src';
    if (roadPickPending?.pairIdx === i && roadPickPending?.field === 'src') srcBtn.classList.add('picking');
    srcBtn.onclick = () => startRoadPick(i, 'src');

    const arrow = document.createElement('span');
    arrow.className = 'river-arrow';
    arrow.textContent = '→';

    const dstBtn = document.createElement('button');
    dstBtn.className = 'river-coord-btn' + (pair.dst ? ' set' : '');
    dstBtn.textContent = pair.dst ? `(${pair.dst.wx},${pair.dst.wy})` : 'Set Dst';
    if (roadPickPending?.pairIdx === i && roadPickPending?.field === 'dst') dstBtn.classList.add('picking');
    dstBtn.onclick = () => startRoadPick(i, 'dst');

    const spacer = document.createElement('span');
    spacer.style.flex = '1';

    const del = document.createElement('button');
    del.className = 'sbtn red';
    del.textContent = '✕';
    del.style.padding = '3px 6px';
    del.onclick = () => {
      roadPairs.splice(i, 1);
      roadPickPending = null;
      buildRoadPairList();
      refreshRoadHighlights();
      scheduleAutosave();
    };

    row.append(badge, srcBtn, arrow, dstBtn, spacer, del);
    el.appendChild(row);
  });
}

/** Refreshes road source/destination cell highlights. */
function refreshRoadHighlights() {
  document.querySelectorAll('.cell.river-src, .cell.river-dst').forEach(c => {
    c.classList.remove('river-src', 'river-dst');
  });
  roadPairs.forEach(pair => {
    if (pair.src) {
      const info = worldGet(pair.src.wx, pair.src.wy);
      if (info) {
        const cell = document.querySelector(`.cell[data-mi="${info.mi}"][data-r="${info.r}"][data-c="${info.c}"]`);
        if (cell) cell.classList.add('river-src');
      }
    }
    if (pair.dst) {
      const info = worldGet(pair.dst.wx, pair.dst.wy);
      if (info) {
        const cell = document.querySelector(`.cell[data-mi="${info.mi}"][data-r="${info.r}"][data-c="${info.c}"]`);
        if (cell) cell.classList.add('river-dst');
      }
    }
  });
}

/** Enters road coordinate pick mode. */
function startRoadPick(pairIdx, field) {
  if (roadPickPending?.pairIdx === pairIdx && roadPickPending?.field === field) {
    roadPickPending = null;
    buildRoadPairList();
    hidePickBanner();
    return;
  }
  roadPickPending = { pairIdx, field };
  buildRoadPairList();
  // Hide the entire modal backdrop so no ghost overlay appears over the map.
  document.getElementById('modal-gen').classList.remove('open');
  showPickBanner('Click a cell on the map to set the road/path point — or press Esc to cancel');
}

/** Completes a road coordinate pick. */
function finishRoadPick(wx, wy) {
  if (!roadPickPending) return false;
  const { pairIdx, field } = roadPickPending;
  if (roadPairs[pairIdx]) roadPairs[pairIdx][field] = { wx, wy };
  roadPickPending = null;
  hidePickBanner();
  // Re-open the modal so the user can continue editing
  document.getElementById('modal-gen').classList.add('open');
  buildRoadPairList();
  refreshRoadHighlights();
  scheduleAutosave();
  return true;
}

/**
 * Generates roads and paths on the active layer.
 * Uses the same noise-guided pathfinding as rivers but writes to the
 * active layer's maps[].
 */
function runRoadsGen() {
  const validPairs = roadPairs.filter(p => p.src && p.dst);
  if (validPairs.length === 0) { toast('No road routes defined'); return; }

  pushUndo();

  const routeStyles = {
    road: readRouteStyle('road'),
    path: readRouteStyle('path'),
  };
  const meander = parseInt(document.getElementById('roads-meander')?.value) || 2;
  const seed    = parseInt(document.getElementById('roads-seed')?.value)    || 99;

  const worldW = GRID_COLS * TILE_W;
  const worldH = GRID_ROWS * TILE_H;

  const mNoise  = makePerlin(seed + 1);
  const mNoise2 = makePerlin(seed + 7);
  const NS = 0.12;

  // Helper: write to the active layer's maps directly.
  function roadSet(wx, wy, ch, color = '') {
    const tileC = Math.floor(wx / TILE_W);
    const tileR = Math.floor(wy / TILE_H);
    if (tileC < 0 || tileC >= GRID_COLS || tileR < 0 || tileR >= GRID_ROWS) return;
    const mi = tileR * GRID_COLS + tileC;
    const r  = wy - tileR * TILE_H;
    const c  = wx - tileC * TILE_W;
    // Write to the active layer directly (bypasses the backward-compat proxy)
    setEditorCell(mi, r, c, ch);
    const key = `${mi},${r},${c}`;
    if (color) layers[activeLayerIdx].cellColors[key] = color;
    else delete layers[activeLayerIdx].cellColors[key];
  }

  validPairs.forEach(pair => {
    const sx = pair.src.wx, sy = pair.src.wy;
    const ex = pair.dst.wx, ey = pair.dst.wy;
    const isPath = pair.type === 'path';
    let wx = sx, wy = sy;
    let sDx = 0.0, sDy = 1.0;
    let horizRun = 0;
    const maxLen = (worldW + worldH) * 2;
    const destPull = 0.35;
    const recentSteps = [];
    const MEMORY = 4;
    const path = [];

    for (let step = 0; step < maxLen; step++) {
      if (wx < 0 || wx >= worldW || wy < 0 || wy >= worldH) break;
      path.push({ wx, wy });

      recentSteps.push(`${wx},${wy}`);
      if (recentSteps.length > MEMORY) recentSteps.shift();

      if (wx === ex && wy === ey) break;

      const toDx = ex - wx, toDy = ey - wy;
      const toDist = Math.sqrt(toDx * toDx + toDy * toDy);
      const normToDx = toDist > 0 ? toDx / toDist : 0;
      const normToDy = toDist > 0 ? toDy / toDist : 0;

      const pullStrength = Math.min(0.9, destPull + (1 - Math.min(toDist, 20) / 20) * 0.5);
      const hNoise = mNoise(wx * NS, wy * NS) * 2 - 1;
      const vNoise = mNoise2(wx * NS, wy * NS);
      const blendedDx = hNoise * (meander / 10) * (1 - pullStrength) + normToDx * pullStrength;
      const blendedDy = (vNoise * 0.3 + 0.4) * (1 - pullStrength) + normToDy * pullStrength;

      let ddx = 0, ddy = 0;
      if (isPath) {
        // Paths can move diagonally
        ddx = blendedDx >= 0 ? 1 : -1;
        ddy = normToDy >= 0 ? 1 : -1;
      } else if (horizRun >= 4) {
        ddy = normToDy >= 0 ? 1 : -1; horizRun = 0;
      } else if (Math.abs(blendedDx) > Math.abs(blendedDy) * 0.8) {
        ddx = blendedDx > 0 ? 1 : -1; ddy = 0; horizRun++;
      } else {
        ddy = blendedDy >= 0 ? 1 : -1;
        ddx = 0;
        horizRun = 0;
      }

      const nwx = clamp(wx + ddx, 0, worldW - 1);
      const nwy = clamp(wy + ddy, 0, worldH - 1);
      if (recentSteps.includes(`${nwx},${nwy}`)) {
        const altDdx = Math.abs(normToDx) >= Math.abs(normToDy) ? (normToDx >= 0 ? 1 : -1) : 0;
        const altDdy = Math.abs(normToDy) >  Math.abs(normToDx) ? (normToDy >= 0 ? 1 : -1) : 0;
        const anwx = clamp(wx + altDdx, 0, worldW - 1);
        const anwy = clamp(wy + altDdy, 0, worldH - 1);
        if (!recentSteps.includes(`${anwx},${anwy}`)) { ddx = altDdx; ddy = altDdy; }
      }

      sDx = sDx * 0.6 + ddx * 0.4;
      sDy = sDy * 0.6 + ddy * 0.4;
      wx = clamp(wx + ddx, 0, worldW - 1);
      wy = clamp(wy + ddy, 0, worldH - 1);
    }
    drawRoutePath(path, routeStyles[pair.type] || routeStyles.road, roadSet);
  });

  // Refresh all tiles using composite rendering (shows all layers)
  const total = GRID_COLS * GRID_ROWS;
  for (let i = 0; i < total; i++) refreshMapComposite(i);

  // Clear pick highlights
  document.querySelectorAll('.cell.river-src, .cell.river-dst')
    .forEach(c => c.classList.remove('river-src', 'river-dst'));

  persistAutosave(true);
  closeModal('modal-gen');
  toast(`Roads generated on "${activeLayer().name}" layer`);
}

/* ════════════════════════════════════════════
   LAYER PANEL
   Builds the layer switcher in the sidebar (desktop) and tools sheet (mobile).
   Three fixed layers: Terrain (base), Underground (lower), Structures (upper).
   Clicking a layer row makes it active — the palette and map data switch to it.
   The eye button toggles layer visibility (hidden layers are skipped in rendering).
   Layer names are editable inline.
════════════════════════════════════════════ */

/**
 * Builds (or rebuilds) the layer panel inside the sidebar.
 * Called on boot and whenever the active layer or visibility changes.
 */
function buildLayerPanel() {
  // Find or create the layer section in the sidebar
  let section = document.getElementById('layer-panel-section');
  if (!section) {
    // Insert before the Brush section (first .s-section)
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    section = document.createElement('div');
    section.id = 'layer-panel-section';
    section.className = 's-section';
    const firstSection = sidebar.querySelector('.s-section');
    if (firstSection) sidebar.insertBefore(section, firstSection);
    else sidebar.appendChild(section);
  }

  section.innerHTML = '';

  // Section title
  const title = document.createElement('div');
  title.className = 's-title';
  title.textContent = 'Layers';
  section.appendChild(title);

  // Badge class map: terrain=green, underground=purple, structures=amber
  const badgeClass = { terrain: 'terrain', underground: 'lower', structures: 'upper' };
  const badgeLabel = { terrain: 'T', underground: 'U', structures: 'S' };

  layers.forEach((layer, idx) => {
    const row = document.createElement('div');
    row.className = 'layer-row' +
      (idx === activeLayerIdx ? ' active-layer' : '') +
      (!layer.visible ? ' layer-hidden' : '');
    row.title = `Click to edit ${layer.name} layer`;

    // Visibility toggle button (eye icon)
    const visBtn = document.createElement('button');
    visBtn.className = 'layer-vis-btn' + (layer.visible ? ' visible' : '');
    visBtn.textContent = layer.visible ? '◉' : '○';
    visBtn.title = layer.visible ? 'Hide layer' : 'Show layer';
    visBtn.onclick = e => {
      e.stopPropagation();
      layer.visible = !layer.visible;
      if (!layer.visible && idx === activeLayerIdx) normalizeActiveLayer();
      // Re-render all tiles to reflect visibility change
      const total = GRID_COLS * GRID_ROWS;
      for (let i = 0; i < total; i++) refreshMapComposite(i);
      buildLayerPanel();
    };

    // Editable layer name
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'layer-name-input';
    nameInput.value = layer.name;
    nameInput.title = 'Click to rename';
    nameInput.onclick = e => e.stopPropagation();
    nameInput.onchange = e => {
      layer.name = e.target.value.trim() || layer.name;
      scheduleAutosave();
    };

    // Layer type badge
    const badge = document.createElement('span');
    badge.className = 'layer-badge ' + (badgeClass[layer.id] || 'terrain');
    badge.textContent = badgeLabel[layer.id] || layer.id[0].toUpperCase();
    badge.title = layer.id;

    row.append(visBtn, nameInput, badge);

    // Click row (not the name input) to switch active layer
    row.addEventListener('click', () => setActiveLayer(idx));

    section.appendChild(row);
  });
}

/**
 * Switches the active layer to `idx`.
 * Updates the palette, layer panel highlight, and resets the current symbol
 * to the first symbol in the new layer's palette (if available).
 */
function setActiveLayer(idx) {
  if (idx < 0 || idx >= layers.length) return;
  activeLayerIdx = idx;
  brushMixEnabled = false;
  brushMix = [];

  // Re-point the backward-compat shim variables to the new active layer
  syncLayerRefs();

  // Reset current symbol to first available in new layer's palette
  const firstCat = layers[idx].categories.find(c => c.symbols.length > 0);
  if (firstCat) {
    const firstSym = firstCat.symbols[0];
    selectPaletteSymbol(firstSym, firstCat);
  }

  buildPalette();
  buildLayerPanel();
  updateSelIndicator();
  updateToolbarSymbol();
  scheduleAutosave();
  toast(`Layer: ${layers[idx].name}`);
}

/**
 * Composite cell renderer — reads visible layers in render order and
 * displays the topmost non-empty character for each cell.
 * Called instead of refreshMap() when layer visibility changes.
 * For single-layer edits (painting, generation), refreshMap() is still used
 * since it only needs to show the active layer's data.
 */
function refreshMapComposite(mi) {
  document.querySelectorAll(`.cell[data-mi="${mi}"]`).forEach(cell => {
    const r = parseInt(cell.dataset.r), c = parseInt(cell.dataset.c);

    // Render order: underground → terrain → structures.
    // Terrain supersedes underground, while structures remain the top layer.
    let ch = ' ', color = '', winningLayer = null;
    for (const li of [1, 0, 2]) {
      const layer = layers[li];
      if (!layer.visible) continue;
      const layerCh = layer.maps[mi]?.[r]?.[c] ?? ' ';
      if (layerCh !== ' ') {
        ch = layerCh;
        winningLayer = layer;
        color = layer.cellColors[`${mi},${r},${c}`] || '';
      }
    }

    cell.textContent = ch === ' ' ? '' : ch;
    if (!color) {
      // Look up color from the layer that won the compositing pass.
      for (const cat of (winningLayer?.categories || [])) {
        const sym = cat.symbols.find(s => s.char === ch);
        if (sym) { color = sym.color || cat.color; break; }
      }
    }
    cell.style.color = color || 'var(--text)';
  });
}

/* ════════════════════════════════════════════
   ENTRY POINT
════════════════════════════════════════════ */
