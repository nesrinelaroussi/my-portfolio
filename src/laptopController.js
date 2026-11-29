// Drives the real Spline scene objects (lid, screen, camera).
// No CSS fakery: every change here moves/zooms the actual 3D scene.

const raf =
  globalThis.requestAnimationFrame ?? ((f) => setTimeout(() => f(performance.now()), 16))

export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const lerp = (a, b, t) => a + (b - a) * t
export const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export function tween(duration, onUpdate) {
  return new Promise((resolve) => {
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, ((now ?? performance.now()) - start) / duration)
      onUpdate(ease(t), t)
      t < 1 ? raf(step) : resolve()
    }
    raf(step)
  })
}

// IMPORTANT: Spline rotations are Euler objects with private fields, so
// `{...obj.rotation}` does NOT work. Always copy x/y/z explicitly.
const vec = (o) => ({ x: o.x, y: o.y, z: o.z })

function find(app, exact, loose) {
  let o = null
  try { o = exact ? app.findObjectByName(exact) : null } catch {}
  if (o) return o
  try { return app.getAllObjects().find((x) => loose.test(x.name || '')) || null } catch { return null }
}

export function prepare(app, names, loose) {
  const lid = find(app, names.lid, loose.lid)
  const screen = find(app, names.screen, loose.screen)
  const camera = find(app, names.camera, loose.camera)
  const screenOn = (names.screenOn || [])
    .map((n) => { try { return app.findObjectByName(n) } catch { return null } })
    .filter(Boolean)
  screenOn.forEach((o) => { o.visible = false })

  let all = []
  try { all = app.getAllObjects().map((o) => o.name || '(unnamed)') } catch {}

  return {
    lid, screen, camera, screenOn, all,
    lidRot: lid ? vec(lid.rotation) : null,
    camPos: camera ? vec(camera.position) : null,
    hasZoom: typeof app.setZoom === 'function',
    found: {
      lid: lid?.name ?? null,
      screen: screen?.name ?? null,
      camera: camera?.name ?? null,
    },
  }
}

export function setLid(ctx, lidCfg, delta) {
  if (ctx.lid && ctx.lidRot) ctx.lid.rotation[lidCfg.axis] = ctx.lidRot[lidCfg.axis] + delta
}

export function setCamera(ctx, app, camCfg, zoom, k) {
  if (ctx.hasZoom) app.setZoom(zoom)
  if (ctx.camera && ctx.camPos) {
    ctx.camera.position.x = ctx.camPos.x + camCfg.pan.x * k
    ctx.camera.position.y = ctx.camPos.y + camCfg.pan.y * k
    ctx.camera.position.z = ctx.camPos.z + camCfg.pan.z * k
  }
}

export async function playOpen(ctx, app, cfg, hooks) {
  const { LID, CAMERA, EXPAND_DURATION, SPLINE_OPEN_EVENT } = cfg
  hooks.phase('opening')

  if (SPLINE_OPEN_EVENT) {
    try { app.emitEvent(SPLINE_OPEN_EVENT.type, SPLINE_OPEN_EVENT.object) } catch {}
  }

  // 1. Lid opens
  if (ctx.lid) {
    await tween(LID.duration, (e) => setLid(ctx, LID, LID.openDelta * e))
    hooks.log(`lid rotation.${LID.axis}: ${ctx.lidRot[LID.axis].toFixed(2)} → ${ctx.lid.rotation[LID.axis].toFixed(2)}`)
  } else {
    hooks.log('WARNING: lid object not found — nothing to open. Fix NAMES.lid.')
    await wait(LID.duration)
  }

  // 2. Screen lights up
  ctx.screenOn.forEach((o) => { o.visible = true })
  hooks.phase('open')
  await wait(CAMERA.delayAfterOpen)

  // 3. Camera zooms into the display (real Spline camera)
  hooks.phase('entering')
  let expanded = false
  if (!ctx.hasZoom && !ctx.camera) hooks.log('WARNING: no setZoom and no camera object — cannot zoom.')
  await tween(CAMERA.duration, (e, t) => {
    setCamera(ctx, app, CAMERA, lerp(1, CAMERA.zoomTo, e), e)
    if (!expanded && t > 0.82) { expanded = true; hooks.phase('expanding') }
  })

  // 4. Portfolio grows out of the screen to fill the window
  if (!expanded) hooks.phase('expanding')
  await wait(EXPAND_DURATION)
  hooks.phase('inside')
}

export function reset(ctx, app, cfg) {
  const { LID, CAMERA } = cfg
  if (ctx.lid && ctx.lidRot) ctx.lid.rotation[LID.axis] = ctx.lidRot[LID.axis]
  if (ctx.camera && ctx.camPos) Object.assign(ctx.camera.position, ctx.camPos)
  if (ctx.hasZoom) app.setZoom(1)
  ctx.screenOn.forEach((o) => { o.visible = false })
}
