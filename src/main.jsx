import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { Header } from './ui'
import { Planner, JourneyPanel, TripStops } from './BookingPanel'
import StarMap from './StarMap'
import Dialogs from './Dialogs'
import { createOrder, getJourney, getRoute, initialPlan, planetById, validPlan } from './travel'
import './style.css'
import './map.css'
import './responsive.css'

const storageKey = 'starride.trips.v1'

function readState() {
  const empty = { plan: initialPlan, order: null, history: [], favorites: [] }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    if (!saved || !validPlan(saved.plan)) return empty
    return {
      plan: saved.plan,
      order: validPlan(saved.order) ? saved.order : null,
      history: saved.history.filter(validPlan),
      favorites: saved.favorites.filter(id => Object.hasOwn(planetById, id)),
    }
  } catch {
    return empty
  }
}

function App() {
  const [state, setState] = useState(readState)
  const [modal, openModal] = useState(null)
  const [now, setNow] = useState(Date.now)
  const [mapKey, setMapKey] = useState(0)
  const [collapsed, setCollapsed] = useState(false)
  const [layers, setLayers] = useState({ names: true, paths: true, info: true })
  const { order, plan, favorites } = state
  const route = getRoute(plan)
  const journey = getJourney(order, now)
  const active = !!order && !order.paidAt
  const resetMap = () => setMapKey(key => key + 1)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // Private browsing can disable storage. The trip still works in this tab.
    }
  }, [state])
  useEffect(() => {
    if (journey.phase === 'boarding' || journey.phase === 'pay') setCollapsed(false)
    if (!['matching', 'pickup', 'flight'].includes(journey.phase)) return
    const timer = setInterval(() => setNow(Date.now()), 80)
    return () => clearInterval(timer)
  }, [journey.phase])

  function changePlan(patch) {
    if (active) return
    const next = { ...plan, ...patch }
    if (!validPlan(next)) return
    setState({ ...state, plan: next, order: null })
    if (patch.to || patch.from) resetMap()
    openModal(null)
    setCollapsed(false)
  }
  function chooseStop(side, id) {
    const other = side === 'from' ? 'to' : 'from'
    if (plan[other] === id) changePlan({ [side]: id, [other]: plan[side] })
    else changePlan({ [side]: id })
  }
  function toggleFavorite(id) {
    const next = favorites.includes(id) ? favorites.filter(saved => saved !== id) : favorites.concat(id)
    setState({ ...state, favorites: next })
  }
  function callShip() {
    const time = Date.now()
    setNow(time)
    setState({ ...state, order: createOrder(plan, time) })
    resetMap()
  }
  function closeOrder(canceled) {
    const record = canceled ? { ...order, canceled: true } : { ...order, paidAt: Date.now() }
    setState({ ...state, order: canceled ? null : record, history: [record, ...state.history] })
    openModal(null)
  }
  function act(action) {
    const time = Date.now()
    setNow(time)
    if (action === 'board') setState({ ...state, order: { ...order, boardedAt: time } })
    if (action === 'cancel') openModal('cancel')
    if (action === 'skip') setState({ ...state, order: { ...order, arrivedAt: time } })
    if (action === 'pay') closeOrder(false)
    if (action === 'finish') changePlan({ from: plan.to, to: plan.from })
  }

  return <div className="app">
    <Header openModal={openModal} resetMap={resetMap} active={active}/>
    <main className={collapsed ? 'collapsed' : ''}>
      <StarMap key={mapKey} route={route} journey={journey} openModal={openModal}
        layers={layers} setLayers={setLayers}/>
      <aside className="booking glass" aria-label="行程面板">
        <button className="sheet-toggle" onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? '展开行程' : '收起行程'}>
          {collapsed ? <><TripStops route={route}/><ChevronUp size={20}/></> : <ChevronDown size={19}/>}
        </button>
        {order
          ? <JourneyPanel route={route} order={order} journey={journey} onAction={act}/>
          : <Planner plan={plan} route={route} changePlan={changePlan} openModal={openModal} callShip={callShip}/>}
      </aside>
    </main>
    {modal && <Dialogs modal={modal} openModal={openModal} state={state} route={route}
      toggle={toggleFavorite} chooseStop={chooseStop} cancel={() => closeOrder(true)}
      reuse={({ from, to, ship, passengers }) => changePlan({ from, to, ship, passengers })}/>}
  </div>
}

createRoot(document.getElementById('root')).render(<App/>)
