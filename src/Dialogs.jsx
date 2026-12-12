import React, { useState } from 'react'
import {
  ArrowRight, Check, ChevronRight, CircleCheck, Clock3, History, MapPin,
  Route, Search, Star, Ticket,
} from 'lucide-react'
import { Art, Modal } from './ui'
import { TripStops } from './BookingPanel'
import { getRoute, planetById, planets, systems, systemName } from './travel'

function Favorite({ planet, favorites, toggle }) {
  const saved = favorites.includes(planet.id)
  return <button className="icon-btn favorite" aria-pressed={saved}
    aria-label={(saved ? '取消收藏' : '收藏') + planet.name} onClick={() => toggle(planet.id)}>
    <Star size={19} fill={saved ? 'currentColor' : 'none'}/>
  </button>
}

function PlanetList({ side, plan, favorites, toggle, onSelect, close }) {
  const [system, setSystem] = useState('')
  const [search, setSearch] = useState('')
  const savedOnly = side === 'favorites'
  const title = savedOnly ? '我的收藏' : side === 'from' ? '选择起点' : '选择终点'
  const matches = planets.filter(planet => {
    if (savedOnly) return favorites.includes(planet.id)
    if (system && planet.system !== system) return false
    const keywords = [planet.name, planet.id, planet.search, systemName(planet.system)].join(' ')
    return keywords.includes(search.trim().toLowerCase())
  })
  return <Modal title={title} onClose={close} className="location-modal">
    {!savedOnly && <>
      <label className="search">
        <Search size={18}/><input autoFocus type="search" placeholder="搜索星球、星系" value={search}
          onChange={event => setSearch(event.target.value)}/>
      </label>
      <div className="filters">
        {[{ id: '', name: '全部' }, ...systems].map(item =>
          <button key={item.id} aria-pressed={system === item.id}
            onClick={() => setSystem(item.id)}>{item.name}</button>)}
      </div>
    </>}
    <div className="planet-list">
      {matches.map(planet =>
        <div className="planet-row" key={planet.id}>
          <button onClick={() => onSelect(planet)}>
            <Art icon={planet.icon} hue={planet.hue}/>
            <strong>{planet.name}</strong>
            <span>{systemName(planet.system)}</span>
            {planet.id === plan[side] && <Check size={18}/>}
          </button>
          <Favorite planet={planet} favorites={favorites} toggle={toggle}/>
        </div>)}
      {matches.length === 0 && <div className="empty">
        {savedOnly ? <><Star/>在星图上选中星球，点亮星标即可收藏</> : <><Search/>没有找到相关星球</>}
      </div>}
    </div>
  </Modal>
}

function PlanetDetail({ planet, plan, favorites, toggle, chooseStop, close, busy }) {
  const start = planet.id === plan.from
  const end = planet.id === plan.to
  return <Modal title="星球详情" className="planet-modal" onClose={close}>
    <div className="planet-intro">
      <Art icon={planet.icon} hue={planet.hue}/>
      <div><h2>{planet.name}</h2><p>{systemName(planet.system)}</p></div>
      <Favorite planet={planet} favorites={favorites} toggle={toggle}/>
    </div>
    {!start && <p className="distance-text"><Route size={17}/>距{planetById[plan.from].name}
      <b>{getRoute({ ...plan, to: planet.id }).distance}</b></p>}
    {!busy && <div className="modal-actions">
      <button className="secondary" disabled={start} onClick={() => chooseStop('from', planet.id)}>
        {start ? '当前起点' : '设为起点'}
      </button>
      <button className="primary" disabled={end} onClick={() => chooseStop('to', planet.id)}>
        {end ? '当前终点' : '设为终点'}
      </button>
    </div>}
  </Modal>
}

function HistoryList({ state, busy, close, reuse }) {
  const trips = busy ? [state.order, ...state.history] : state.history
  return <Modal title="我的行程" onClose={close}>
    <div className="history-list">
      {!trips.length && <div className="empty"><Ticket/>还没有行程记录</div>}
      {trips.map(item => {
        const date = new Date(item.createdAt)
        const current = !item.canceled && !item.paidAt
        const route = getRoute(item)
        return <div className="history-item" key={item.createdAt}>
          <div className="section-head">
            <time>{date.toLocaleString('zh-CN', { dateStyle: 'medium', timeStyle: 'short' })}</time>
            <span>{item.canceled ? '已取消' : current ? '进行中' : '已支付'}</span>
          </div>
          <TripStops route={route}/>
          <div className="section-head">
            <span>{route.selected.name} · {item.passengers} 人 · ¥{item.price}</span>
            {current ? <button onClick={close}>查看行程<ChevronRight size={16}/></button>
              : !busy && <button onClick={() => reuse(item)}>再次出行<ChevronRight size={16}/></button>}
          </div>
        </div>
      })}
    </div>
  </Modal>
}

export default function Dialogs({ modal, openModal, state, route, chooseStop, toggle, reuse, cancel }) {
  const close = () => openModal(null)
  const { plan, order, favorites, history } = state
  const busy = !!order && !order.paidAt
  const common = { plan, favorites, toggle, close }
  if (modal.planet) {
    return <PlanetDetail {...common} planet={modal.planet} chooseStop={chooseStop} busy={busy}/>
  }
  if (['from', 'to', 'favorites'].includes(modal)) {
    return <PlanetList {...common} side={modal}
      onSelect={planet => modal === 'favorites' ? openModal({ planet }) : chooseStop(modal, planet.id)}/>
  }
  if (modal === 'history') return <HistoryList state={state} busy={busy} close={close} reuse={reuse}/>
  if (modal === 'profile') {
    const paid = history.filter(trip => trip.paidAt)
    const visited = new Set(paid.flatMap(trip => [trip.from, trip.to]))
    return <Modal title="个人中心" onClose={close}>
      <div className="planet-intro">
        <Art icon="traveler"/>
        <div><h2>星际旅客</h2><p>完成 {paid.length} 次行程 · 到访 {visited.size} 个星球</p></div>
      </div>
      <div className="profile-links">
        <button onClick={() => openModal('history')}><History size={18}/>我的行程<ChevronRight/></button>
        <button onClick={() => openModal('favorites')}><Star size={18}/>我的收藏<ChevronRight/></button>
      </div>
    </Modal>
  }
  if (modal === 'route') {
    return <Modal title="航线详情" onClose={close}>
      <div className="route-details">
        <TripStops route={route}/>
        <p><MapPin size={18}/>{systemName(route.from.system)}<ArrowRight size={16}/>{systemName(route.to.system)}</p>
        <p><Route size={18}/>{route.interstellar ? '跨星系跃迁' : '星系内直达'} · {route.distance}</p>
        <p><Clock3 size={18}/>{route.selected.name} · 预计航行 {route.selected.minutes} 分钟</p>
      </div>
      <button className="secondary" onClick={close}>返回星图</button>
    </Modal>
  }
  if (modal === 'pricing') {
    return <Modal title="计价说明" onClose={close}>
      <div className="explanation">
        <h3>行程一口价</h3>
        <p>报价含接驾和航行费用，按模拟航程和飞船类型计算。跨星系航线包含跃迁费用。</p>
        <h3>多人出行</h3>
        <p>每多一位乘客，加收单人费用的 20%，最多乘坐 4 人。选船时显示的是全部乘客的总价。</p>
        <p className="accent"><CircleCheck size={17}/>所有费用均为模拟金额</p>
      </div>
    </Modal>
  }
  if (modal === 'cancel') {
    return <Modal title="确定取消叫船？" onClose={close}>
      <p className="distance-text">当前取消无需支付费用。</p>
      <div className="modal-actions">
        <button className="secondary" onClick={cancel}>确认取消</button>
        <button className="primary" onClick={close}>继续行程</button>
      </div>
    </Modal>
  }
  return <Modal title="星途出行指南" onClose={close}>
    <div className="explanation">
      <h3>探索星图</h3>
      <p>拖动星图、滚轮缩放，点击星球设为起点或终点。点星图左上角的星系名称可切换星系，定位按钮可返回当前航线。</p>
      <h3>规划行程</h3>
      <p>点击起终点可搜索全部星球。选择乘客人数和飞船后，点「立即叫船」。船长抵达后，点「登船出发」。</p>
      <h3>模拟飞行</h3>
      <p>星图为航线示意图，距离与时间均为模拟数据。1 AU 约为 1.5 亿公里。接驾与航行会加速演示，抵达后可一键模拟支付。</p>
      <p>行程与收藏仅保存在当前浏览器中。</p>
    </div>
  </Modal>
}
