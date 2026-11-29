import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import {
  SCENE_URL, LOCAL_SCENE, NAMES, LOOSE_MATCH, LID, CAMERA,
  SPLINE_OPEN_EVENT, CLICK_ANYWHERE,
} from './config.js'

const Spline = React.lazy(() => import('@splinetool/react-spline'))

const DEBUG = new URLSearchParams(window.location.search).has('debug')

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const lerp = (a, b, t) => a + (b - a) * t

function tween(duration, onUpdate) {
  return new Promise((resolve) => {
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      onUpdate(ease(t))
      t < 1 ? requestAnimationFrame(step) : resolve()
    }
    requestAnimationFrame(step)
  })
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function find(app, exact, loose) {
  let o = null
  try { o = exact ? app.findObjectByName(exact) : null } catch {}
  if (o) return o
  try {
    return app.getAllObjects().find((x) => loose.test(x.name || '')) || null
  } catch { return null }
}

export default function App() {
  const [scene, setScene] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [phase, setPhase] = useState('closed') // closed | opening | open | entering | inside
  const [objectNames, setObjectNames] = useState([])
  const [report, setReport] = useState('')
  const app = useRef(null)
  const refs = useRef({})
  const phaseRef = useRef('closed')

  const go = (p) => { phaseRef.current = p; setPhase(p) }

  // Use local scene file if present, else hosted URL.
  useEffect(() => {
    fetch(LOCAL_SCENE, { method: 'HEAD' })
      .then((r) => {
        const type = r.headers.get('content-type') || ''
        setScene(r.ok && !type.includes('text/html') ? LOCAL_SCENE : SCENE_URL)
      })
      .catch(() => setScene(SCENE_URL))
  }, [])

  const onLoad = useCallback((splineApp) => {
    app.current = splineApp
    const lid = find(splineApp, NAMES.lid, LOOSE_MATCH.lid)
    const screen = find(splineApp, NAMES.screen, LOOSE_MATCH.screen)
    const camera = find(splineApp, NAMES.camera, LOOSE_MATCH.camera)
    const screenOn = NAMES.screenOn ? splineApp.findObjectByName(NAMES.screenOn) : null

    refs.current = {
      lid, screen, camera, screenOn,
      lidRot: lid ? { ...lid.rotation } : null,
      camPos: camera ? { ...camera.position } : null,
      camRot: camera ? { ...camera.rotation } : null,
    }
    if (screenOn) screenOn.visible = false

    let all = []
    try { all = splineApp.getAllObjects().map((o) => o.name || '(unnamed)') } catch {}
    setObjectNames(all)
    console.log('[laptop] Spline objects:', all)
    setReport(
      `lid: ${lid?.name ?? 'NOT FOUND'} · screen: ${screen?.name ?? 'NOT FOUND'} · camera: ${camera?.name ?? 'NOT FOUND'}`
    )
    setLoaded(true)
  }, [])

  const enter = useCallback(async () => {
    const { camera, screen, lid, camPos } = refs.current
    go('entering')
    if (camera && CAMERA.enabled) {
      const target = (screen || lid)?.position
      if (target) {
        const to = {
          x: lerp(camPos.x, target.x, CAMERA.flyFraction),
          y: lerp(camPos.y, target.y, CAMERA.flyFraction),
          z: lerp(camPos.z, target.z, CAMERA.flyFraction),
        }
        await tween(CAMERA.duration, (t) => {
          camera.position.x = lerp(camPos.x, to.x, t)
          camera.position.y = lerp(camPos.y, to.y, t)
          camera.position.z = lerp(camPos.z, to.z, t)
        })
        go('inside')
        return
      }
    }
    // Fallback: CSS zoom into the centre of the canvas.
    await wait(CAMERA.duration)
    go('inside')
  }, [])

  const open = useCallback(async () => {
    if (phaseRef.current !== 'closed' || !app.current) return
    go('opening')
    const { lid, lidRot, screenOn } = refs.current

    if (SPLINE_OPEN_EVENT) {
      try { app.current.emitEvent(SPLINE_OPEN_EVENT.type, SPLINE_OPEN_EVENT.object) } catch {}
    }
    if (lid && lidRot) {
      await tween(LID.duration, (t) => {
        lid.rotation[LID.axis] = lidRot[LID.axis] + LID.openDelta * t
      })
    } else {
      await wait(LID.duration)
    }
    if (screenOn) screenOn.visible = true
    go('open')
    await wait(CAMERA.delayAfterOpen)
    enter()
  }, [enter])

  const replay = useCallback(() => {
    const { lid, lidRot, camera, camPos, camRot, screenOn } = refs.current
    if (lid && lidRot) lid.rotation[LID.axis] = lidRot[LID.axis]
    if (camera && camPos) { Object.assign(camera.position, camPos); Object.assign(camera.rotation, camRot) }
    if (screenOn) screenOn.visible = false
    go('closed')
  }, [])

  const onSplineMouseDown = useCallback(() => { if (!CLICK_ANYWHERE) open() }, [open])

  // Keyboard access: Enter / Space opens, R replays.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Enter' || e.key === ' ') open()
      if (e.key.toLowerCase() === 'r' && phaseRef.current === 'inside') replay()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, replay])

  const lit = phase !== 'closed'

  return (
    <main className={`stage phase-${phase}`}>
      <div className="glow" aria-hidden="true" />

      <div
        className="canvas"
        onPointerUp={CLICK_ANYWHERE ? open : undefined}
        role="button"
        tabIndex={0}
        aria-label="Open the laptop"
      >
        {scene && (
          <Suspense fallback={null}>
            <Spline scene={scene} onLoad={onLoad} onSplineMouseDown={onSplineMouseDown} />
          </Suspense>
        )}
      </div>

      {!loaded && (
        <div className="loader" aria-live="polite">
          <span className="bar" />
          <p>Loading</p>
        </div>
      )}

      {loaded && phase === 'closed' && (
        <p className="hint">Tap the laptop to open it</p>
      )}

      <div className={`veil ${phase === 'inside' ? 'on' : ''}`} aria-hidden="true">
        <span>Welcome</span>
      </div>

      {phase === 'inside' && (
        <button className="replay" onClick={replay}>Replay intro</button>
      )}

      {DEBUG && (
        <aside className="debug">
          <strong>Debug</strong>
          <div>{report}</div>
          <div>phase: {phase}{lit ? ' (lit)' : ''}</div>
          <ul>{objectNames.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </aside>
      )}
    </main>
  )
}
