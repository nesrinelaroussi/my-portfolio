// ─────────────────────────────────────────────────────────────
//  LAPTOP CONFIG — the only file you should need to edit.
//
//  Open the site with  http://localhost:5173/?debug=1  to see the
//  names of every object inside your Spline scene, then type the
//  right names below.
// ─────────────────────────────────────────────────────────────

// Your hosted Spline scene (used when no local file is found).
export const SCENE_URL =
  'https://prod.spline.design/k99eC1wdosTd7beB/scene.splinecode'

// If you export the scene and put it at  public/scene.splinecode
// the site will use that local file instead of the hosted URL.
export const LOCAL_SCENE = '/scene.splinecode'

export const NAMES = {
  // Object that rotates to open the laptop (the lid / screen part).
  lid: 'Lid',
  // Object for the screen surface (camera flies toward this point).
  screen: 'Screen',
  // Optional: an object hidden while closed, shown when open
  // (e.g. a glowing screen plane). Leave '' if you don't have one.
  screenOn: '',
  // Spline camera. "Camera" is the default name in Spline.
  camera: 'Camera',
}

// Matching is also done loosely, so "Laptop Lid", "lid_01" etc. will
// be found if the exact names above are not.
export const LOOSE_MATCH = {
  lid: /lid|top|display|screen_?part/i,
  screen: /screen|display/i,
  camera: /camera/i,
}

export const LID = {
  axis: 'x',        // 'x' | 'y' | 'z' — hinge axis in your Spline scene
  openDelta: -1.9,  // radians added to the closed rotation (~ -109°). Flip the sign if it opens the wrong way.
  duration: 2000,   // ms
}

export const CAMERA = {
  enabled: true,
  flyFraction: 0.72, // 0–1: how far the camera travels toward the screen
  duration: 2400,    // ms
  delayAfterOpen: 700,
}

// If you already built the open animation inside Spline, set this
// to e.g. { type: 'mouseDown', object: 'Laptop' } and the code
// will trigger it. Otherwise leave null.
export const SPLINE_OPEN_EVENT = null

// true  = clicking/tapping anywhere on the 3D stage opens the laptop
// false = only clicking the laptop itself (needs correct object names)
export const CLICK_ANYWHERE = true
