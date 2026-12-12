import React, { useLayoutEffect, useRef, useState } from 'react'
import {
  Check, ChevronDown, Clock3, Focus, Layers, LocateFixed, Minus, Orbit, Plus, Route,
} from 'lucide-react'
import { planets, systems, systemName } from './travel'
import { Art, Menu } from './ui'

// The map is a route diagram. Reserve two unobstructed positions for the selected pair.
const positions = [
  [0.244, 0.642, 169], [0.743, 0.326, 132],
  [0.237, 0.191, 86], [0.087, 0.411, 46], [0.89, 0.135, 52],
  [0.769, 0.748, 106], [0.494, 0.837, 55],
]
const narrowPositions = [
  [0.225, 0.626, 91], [0.74, 0.352, 71],
  [0.295, 0.214, 40], [0.083, 0.327, 23], [0.9, 0.178, 27],
  [0.735, 0.79, 49], [0.461, 0.852, 28],
]

function getScene(route, view, width, height) {
  const catalog = planets.filter(planet => planet.system === view)
  const stops = [route.from, route.to].sort((a, b) => planets.indexOf(a) - planets.indexOf(b))
  const visible = view === 'jump' || stops.every(planet => catalog.includes(planet))
  const shown = visible ? [...stops, ...catalog.filter(planet => !stops.includes(planet))] : catalog
  const small = width < 570
  const layout = small ? narrowPositions : positions
  const scale = small ? Math.min(width / 410, height / 320, 1.27) : Math.min(width / 1000, height / 775, 1.45)
  const points = shown.map((planet, i) => {
    const [x, y, size] = layout[i]
    const left = i === 2 && height < 290 ? Math.max(140, x * width) : x * width
    return { planet, x: left, y: y * height, size: scale * size, stop: visible && i < 2 }
  })
  return { points, visible }
}

function Orbits() {
  return <svg className="orbits" viewBox="0 0 1000 800" preserveAspectRatio="none" aria-hidden="true">
    <path d="M -640 334 C -180 420 245 231 412 -70 S 480 -550 282 -650"/>
    <path d="M -610 508 C -280 614 384 443 604 13 Q 722 -180 676 -355"/>
    <path d="M -680 610 C -180 757 560 543 743 261 Q 922 28 813 -416"/>
    <path d="M -786 793 C -258 898 575 789 890 108 Q 979 -82 924 -425"/>
    <path d="M -250 880 C 390 839 916 611 1100 5 Q 1158 -136 1147 -306"/>
    <path d="M -60 1025 C 532 934 1085 669 1252 18"/>
  </svg>
}

function Planet({ point, side, showNames, openPlanet }) {
  const { x, y, size, planet, stop } = point
  const ringed = planet.icon === 'saturn'
  const diameter = ringed ? size * 1.7 : size
  const labelOffset = (ringed ? 0.6 : 0.5) * size
  return <button
    className={'map-planet ' + (stop ? 'map-stop ' + side : '')}
    style={{ left: x, top: y, width: diameter, height: diameter, '--label-offset': labelOffset + 'px' }}
    onClick={() => openPlanet(planet)}
    aria-label={'查看' + planet.name}>
    <Art icon={planet.icon} hue={planet.hue} className="sphere"/>
    {(showNames || stop) && <span className="planet-label">
      {stop && <i>{side === 'start' ? '起' : '终'}</i>}{planet.name}
    </span>}
  </button>
}

function edge(point, control) {
  const dx = control.x - point.x
  const dy = control.y - point.y
  const gap = point.size * 0.52 / Math.hypot(dx, dy)
  return { x: point.x + gap * dx, y: point.y + gap * dy }
}

function alongCurve(a, b, c, t) {
  const u = 1 - t
  const x = u * u * a.x + 2 * u * t * b.x + t * t * c.x
  const y = u * u * a.y + 2 * u * t * b.y + t * t * c.y
  const dx = u * (b.x - a.x) + t * (c.x - b.x)
  const dy = u * (b.y - a.y) + t * (c.y - b.y)
  return { x, y, angle: Math.atan2(dy, dx) * 180 / Math.PI }
}

function FlightPath({ points, route, journey, showInfo, onDetails, width, height }) {
  const [left, right] = points
  const reversed = left.planet !== route.from
  const control = { x: left.x + (right.x - left.x) * 0.36, y: right.y - (left.y - right.y) * 0.29 }
  const start = edge(reversed ? right : left, control)
  const end = edge(reversed ? left : right, control)
  const path = 'M' + start.x + ' ' + start.y + ' Q' + control.x + ' ' + control.y + ' ' + end.x + ' ' + end.y
  const { phase, progress } = journey
  const middle = alongCurve(start, control, end, 0.5)
  let ship = middle
  if (phase === 'pickup' || phase === 'matching') {
    const side = reversed ? 1 : -1
    const approach = { x: start.x + side * left.size, y: start.y - 1.25 * left.size }
    const turn = { x: start.x + side * 0.15 * left.size, y: start.y - left.size }
    ship = alongCurve(approach, turn, start, progress)
  } else if (phase === 'boarding') {
    ship = alongCurve(start, control, end, 0)
  } else if (progress !== undefined) {
    ship = alongCurve(start, control, end, progress)
  }

  const angle = ship.angle > 90 || ship.angle < -90 ? ship.angle + 180 : ship.angle
  const flip = Math.abs(ship.angle) > 90
  const shipWidth = Math.max(36, Math.min(84, left.size * 0.46))
  const tall = height > width * 1.35
  const tight = width < 380 || (width < 550 && (route.interstellar || phase === 'flight' || route.distance.length > 8))
  const tagPosition = tall
    ? { left: width * 0.56, top: height * 0.54 }
    : { left: middle.x + left.size * 0.15, top: middle.y + shipWidth * 0.79 }
  return <>
    <svg className="flight-path" aria-hidden="true">
      <path d={path} className="trail"/>
      <path d={path} className="beam"/>
      <path d={path} className="pulse"/>
      {phase === 'plan' && <path d={path} className="spark" pathLength="100"/>}
      {[start, end].map((point, i) => <g key={i} transform={'translate(' + point.x + ' ' + point.y + ')'}>
        <circle r="10" fill="#9d80ff44" stroke="#c7bcff" strokeWidth="0.8"/>
        <circle r="5.5" fill="white" stroke="#9775ff" strokeWidth="2.3"/>
      </g>)}
    </svg>
    <div className="ship-marker" style={{
      left: ship.x, top: ship.y, width: shipWidth,
      transform: 'translate(-50%, -50%) rotate(' + angle + 'deg) scaleX(' + (flip ? -1 : 1) + ')',
    }}>
      <Art icon={route.selected.id}/>
    </div>
    {showInfo && <button className="route-tag" onClick={onDetails} aria-label="查看航线详情" style={tagPosition}>
      <Clock3 size={16}/>
      <strong>{phase === 'flight' ? '剩余 ' + journey.remaining : route.selected.minutes} 分钟</strong>
      {!tight && <><i/>{route.distance}</>}
    </button>}
  </>
}

function MapTools({ level, zoom, reset, layers, setLayers }) {
  return <div className="map-tools">
    <Menu className="layers" label="图层" trigger={<Layers size={20}/>}>
      {() => Object.entries({ paths: '星球轨道', names: '星球名称', info: '航线信息' }).map(([key, label]) =>
        <button key={key} aria-pressed={layers[key]} onClick={() => setLayers({ ...layers, [key]: !layers[key] })}>
          {label} <span className="toggle"><i/></span>
        </button>)}
    </Menu>
    <button aria-label="定位当前航线" title="定位当前航线" onClick={reset}><LocateFixed size={21}/></button>
    <div className="zoom-buttons">
      <button aria-label="放大" disabled={level >= 2.5} onClick={() => zoom(0.25)}><Plus size={22}/></button>
      <button aria-label="缩小" disabled={level <= 0.75} onClick={() => zoom(-0.25)}><Minus size={22}/></button>
    </div>
  </div>
}

const initialCamera = { scale: 1, x: 0, y: 0 }

function fingerDistance(touches) {
  const [first, second] = touches
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY)
}

export default function StarMap({ route, journey, openModal, layers, setLayers }) {
  const root = useRef(null)
  const drag = useRef(null)
  const pinch = useRef(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [camera, setCamera] = useState(initialCamera)
  const home = route.interstellar ? 'jump' : route.from.system
  const [view, setView] = useState(home)

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
      setCamera(initialCamera)
    })
    observer.observe(root.current)
    return () => observer.disconnect()
  }, [])

  const { width, height } = size
  const { points, visible } = getScene(route, view, width, height)
  function switchView(id) {
    setView(id)
    setCamera(initialCamera)
  }
  function zoom(delta) {
    setCamera(current => {
      const scale = Math.max(0.75, Math.min(2.5, current.scale + delta))
      return { scale, x: current.x * scale / current.scale, y: current.y * scale / current.scale }
    })
  }
  function startDrag(event) {
    if (event.button !== 0 || event.target.closest('.map-controls, .map-tools, .route-tag')) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, camera }
  }
  function move(event) {
    const origin = drag.current
    if (origin?.id !== event.pointerId) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y
    if (Math.hypot(dx, dy) < 5) return
    root.current.setPointerCapture(event.pointerId)
    const limit = (amount, space) => Math.max(-space, Math.min(amount, space))
    setCamera({
      ...origin.camera,
      x: limit(dx + origin.camera.x, width * camera.scale * 0.5),
      y: limit(dy + origin.camera.y, height * camera.scale * 0.5),
    })
  }
  function stopDrag() {
    drag.current = null
  }
  function startPinch(event) {
    if (event.touches.length !== 2) return
    stopDrag()
    pinch.current = { distance: fingerDistance(event.touches), scale: camera.scale }
  }
  function pinchZoom(event) {
    if (event.touches.length !== 2 || !pinch.current?.distance) return
    const target = fingerDistance(event.touches) / pinch.current.distance * pinch.current.scale
    zoom(target - camera.scale)
  }
  const interactive = journey.phase === 'plan' || journey.phase === 'complete'
  const systemLabel = view === 'jump' ? '跨星系航线' : systemName(view)
  return <div className="map-window" ref={root} aria-label="星际地图"
    onPointerDown={startDrag} onPointerMove={move} onPointerUp={stopDrag} onPointerCancel={stopDrag}
    onTouchStart={startPinch} onTouchMove={pinchZoom}
    onWheel={e => { if (!e.ctrlKey) zoom(e.deltaY > 0 ? -0.125 : 0.125) }}>
    <div className="space" style={{ transform: 'translate(' + camera.x + 'px,' + camera.y + 'px) scale(' + camera.scale + ')' }}>
      {layers.paths && <Orbits/>}
      {view === 'jump' && <><Art icon="galaxy" className="jump-galaxy"/><Art icon="galaxy" className="jump-galaxy second"/></>}
      {width > 0 && points.map(point => <Planet key={point.planet.id} point={point}
        side={point.planet === route.from ? 'start' : 'end'} showNames={layers.names}
        openPlanet={planet => openModal({ planet })}/>)}
      {visible && width > 0 && height > 0 && <FlightPath width={width} height={height} points={points} route={route} journey={journey}
        showInfo={layers.info} onDetails={() => openModal('route')}/>}
    </div>
    <div className="map-controls">
      <Menu className="galaxies" label={'切换星系，当前' + systemLabel}
        disabled={!interactive} trigger={<><Orbit size={18}/>{systemLabel}{interactive && <ChevronDown size={15}/>}</>}>
        {close => systems.map(system => <button key={system.id} onClick={() => { switchView(system.id); close() }}>
          <Art icon={system.icon}/>{system.name}{view === system.id && <Check size={16}/>}
        </button>)}
      </Menu>
      {!visible && <button className="return-route" onClick={() => switchView(home)}><Route size={16}/>返回航线</button>}
    </div>
    <MapTools level={camera.scale} zoom={zoom} reset={() => switchView(home)} layers={layers} setLayers={setLayers}/>
    {camera.scale !== 1 && <span className="zoom-level"><Focus size={14}/>{Math.round(camera.scale * 100)}%</span>}
  </div>
}
