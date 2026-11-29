// ─────────────────────────────────────────────────────────────
//  LAPTOP CONFIG
//  Open  https://YOUR-SITE/?debug=1  (or localhost:5173/?debug=1)
//  to see your Spline object names and to tune the values below
//  live with sliders. Copy the numbers it shows back into this file.
// ─────────────────────────────────────────────────────────────

export const SCENE_URL =
  'https://prod.spline.design/k99eC1wdosTd7beB/scene.splinecode'

// Optional local export: public/scene.splinecode (used first if present).
export const LOCAL_SCENE = '/scene.splinecode'

export const NAMES = {
  lid: 'Lid',          // the part that rotates open (the screen half)
  screen: 'Screen',    // the display surface
  camera: 'Camera',    // Spline camera (default name)
  // Objects hidden while closed and shown when open (glow plane, light…).
  // Example: ['ScreenGlow', 'ScreenLight']. Leave [] if none.
  screenOn: [],
}

// Used only if the exact names above are not found.
export const LOOSE_MATCH = {
  lid: /lid|top|display|screen_?part/i,
  screen: /screen|display/i,
  camera: /camera/i,
}

export const LID = {
  axis: 'x',        // hinge axis: 'x' | 'y' | 'z'
  openDelta: -1.9,  // radians added to the closed rotation. Flip sign if it opens backwards.
  duration: 2000,   // ms
}

export const CAMERA = {
  zoomTo: 2.6,                    // Spline camera zoom at the end (1 = start)
  pan: { x: 0, y: 0, z: 0 },      // camera move so the screen ends up centred
  duration: 2600,                 // ms
  delayAfterOpen: 600,            // ms pause once the screen is lit
  dollyIfNoZoom: 0.6,             // fallback: fraction to fly forward if setZoom is unavailable
}

// How big the screen looks on the display at the end of the zoom, as % insets.
// The portfolio grows out of this rectangle to fill the whole window.
export const SCREEN_INSET = { top: 14, right: 18, bottom: 20, left: 18 }

export const EXPAND_DURATION = 1100 // ms

// If you animate inside Spline instead, set e.g.
// { type: 'mouseDown', object: 'Laptop' } and it will be fired on click.
export const SPLINE_OPEN_EVENT = null
