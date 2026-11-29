import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import * as cfgModule from './config.js'
import { prepare, playOpen, reset, setLid, setCamera } from './laptopController.js'
import Portfolio from './Portfolio.jsx'

const Spline = React.lazy(() => import('@splinetool/react-spline'))

const DEBUG = new URLSearchParams(window.location.search).has('debug')
const { SCENE_URL, LOCAL_SCENE, NAMES, LOOSE_MATCH, SCREEN_INSET } = cfgModule

// Mutable copy so the debug sliders can tune values live.
const live = {
  LID: { ...cfgModule.LID },
  CAMERA: { ...cfgModule.CAMERA, pan: { ...cfgModule.CAMERA.pan } },
  EXPAND_DURATION: cfgModule.EXPAND_DURATION,
  SPLINE_OPEN_EVENT: cfgModule.SPLINE_OPEN_EVENT,
}

export default function App() {
  const [scene, setScene] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const [slow, setSlow] = useState(false)
  const [phase, setPhase] = useState('closed') // closed|opening|open|entering|expanding|inside
  const [info, setInfo] = useState(null)
  const [logs, setLogs] = useState([])
  const [lastHit, setLastHit] = useState('—')
  const [tune, setTune] = useState({
    delta: live.LID.openDelta, axis: live.LID.axis, zoom: live.CAMERA.zoomTo,
    px: live.CAMERA.pan.x, py: live.CAMERA.pan.y, pz: live.CAMERA.pan.z,
  })
  const app = useRef(null)
  const ctx = useRef(null)
  const phaseRef = useRef('closed')

  const log = useCallback((m) => { console.log('[laptop]', m); setLogs((l) => [...l.slice(-6), m]) }, [])
  const go = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

  useEffect(() => {
    fetch(LOCAL_SCENE, { method: 'HEAD' })
      .then((r) => {
        const type = r.headers.get('content-type') || ''
        setScene(r.ok && !type.includes('text/html') ? LOCAL_SCENE : SCENE_URL)
      })
      .catch(() => setScene(SCENE_URL))
  }, [])

  // If the scene never loads, say so (wrong URL, offline, blocked…).
  useEffect(() => {
    if (loaded) return
    const t = setTimeout(() => setSlow(true), 20000)
    return () => clearTimeout(t)
  }, [loaded])

  const onLoad = useCallback((splineApp) => {
    app.current = splineApp
    const c = prepare(splineApp, NAMES, LOOSE_MATCH)
    ctx.current = c
    setInfo({ found: c.found, hasZoom: c.hasZoom, all: c.all })
    console.log('[laptop] objects in scene:', c.all, 'found:', c.found, 'setZoom:', c.hasZoom)
    if (!c.found.lid) console.warn('[laptop] Lid not found. Set NAMES.lid in src/config.js (see ?debug=1).')
    setLoaded(true)
  }, [])

  const open = useCallback(() => {
    if (phaseRef.current !== 'closed' || !app.current || !ctx.current) return
    playOpen(ctx.current, app.current, live, { phase: go, log })
  }, [go, log])

  const close = useCallback(() => {
    if (!ctx.current) return
    reset(ctx.current, app.current, live)
    go('closed')
  }, [go])

  // Click/tap handling at window level (capture) so it works for mouse AND touch
  // regardless of how Spline's canvas handles its own events.
  useEffect(() => {
    let down = null
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY } }
    const onUp = (e) => {
      if (!down) return
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      down = null
      if (moved < 12) open() // a tap/click, not a drag
    }
    const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') open() }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('pointerup', onUp, true)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('pointerup', onUp, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Debug: live preview of tuned values while the laptop is closed.
  useEffect(() => {
    live.LID.axis = tune.axis; live.LID.openDelta = tune.delta
    live.CAMERA.zoomTo = tune.zoom
    live.CAMERA.pan = { x: tune.px, y: tune.py, z: tune.pz }
    if (!DEBUG || !loaded || phaseRef.current !== 'closed' || !ctx.current) return
    const c = ctx.current
    if (c.lid) { c.lid.rotation.x = c.lidRot.x; c.lid.rotation.y = c.lidRot.y; c.lid.rotation.z = c.lidRot.z }
    setLid(c, live.LID, tune.delta)
    setCamera(c, app.current, live.CAMERA, tune.zoom, 1)
  }, [tune, loaded])

  const inside = phase === 'inside'
  const pfVisible = phase === 'expanding' || inside

  return (
    <main
      className={`stage phase-${phase}`}
      style={{
        '--t': `${SCREEN_INSET.top}%`, '--r': `${SCREEN_INSET.right}%`,
        '--b': `${SCREEN_INSET.bottom}%`, '--l': `${SCREEN_INSET.left}%`,
        '--expand': `${live.EXPAND_DURATION}ms`,
      }}
    >
      <div className="glow" aria-hidden="true" />

      <div className="canvas" aria-label="Interactive 3D laptop. Click or tap to open.">
        {scene && (
          <Suspense fallback={null}>
            <Spline
              scene={scene}
              onLoad={onLoad}
              onSplineMouseDown={(e) => setLastHit(e?.target?.name || '(unnamed)')}
            />
          </Suspense>
        )}
      </div>

      {!loaded && (
        <div className="loader" aria-live="polite">
          <span className="bar" />
          <p>{slow ? 'The 3D scene is taking too long to load. Check your connection.' : 'Loading'}</p>
          {slow && DEBUG && <code>{scene}</code>}
        </div>
      )}

      {loaded && phase === 'closed' && <p className="hint">Tap the laptop to open it</p>}

      <div className={`portfolio ${pfVisible ? 'show' : ''} ${inside ? 'live' : ''}`} aria-hidden={!pfVisible}>
        <Portfolio onBack={close} />
      </div>

      {DEBUG && (
        <aside className="debug">
          <strong>Debug</strong>
          <div>phase: {phase}</div>
          <div>last clicked 3D object: {lastHit}</div>
          {info && (
            <>
              <div>lid: {info.found.lid ?? 'NOT FOUND'}</div>
              <div>screen: {info.found.screen ?? 'NOT FOUND'}</div>
              <div>camera: {info.found.camera ?? 'NOT FOUND'}</div>
              <div>setZoom available: {String(info.hasZoom)}</div>
            </>
          )}
          {['delta:-6:6', 'zoom:1:8', 'px:-400:400', 'py:-400:400', 'pz:-400:400'].map((s) => {
            const [k, min, max] = s.split(':')
            return (
              <label key={k}>
                {k} {Number(tune[k]).toFixed(2)}
                <input type="range" min={min} max={max} step="0.05" value={tune[k]}
                  onChange={(e) => setTune((t) => ({ ...t, [k]: parseFloat(e.target.value) }))} />
              </label>
            )
          })}
          <label>axis
            <select value={tune.axis} onChange={(e) => setTune((t) => ({ ...t, axis: e.target.value }))}>
              <option>x</option><option>y</option><option>z</option>
            </select>
          </label>
          <pre>{`LID = { axis: '${tune.axis}', openDelta: ${tune.delta.toFixed(2)} }\nCAMERA.zoomTo = ${tune.zoom.toFixed(2)}\nCAMERA.pan = { x: ${tune.px.toFixed(0)}, y: ${tune.py.toFixed(0)}, z: ${tune.pz.toFixed(0)} }`}</pre>
          {logs.map((l, i) => <div key={i}>• {l}</div>)}
          <details><summary>all objects ({info?.all.length ?? 0})</summary>
            <ul>{info?.all.map((n, i) => <li key={i}>{n}</li>)}</ul>
          </details>
        </aside>
      )}
    </main>
  )
}
