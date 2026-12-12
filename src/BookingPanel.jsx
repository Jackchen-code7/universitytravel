import React from 'react'
import {
  ArrowLeftRight, ArrowRight, ArrowUpDown, Check, ChevronDown, ChevronsRight,
  CircleCheck, CircleHelp, Clock3, Radio, Rocket, ShieldCheck, Users,
} from 'lucide-react'
import { Art, Menu } from './ui'
import { systemName } from './travel'

export function TripStops({ route }) {
  return <div className="trip-stops">
    <span><i className="stop-dot start"/>{route.from.name}</span>
    <ArrowRight size={18}/>
    <span><i className="stop-dot end"/>{route.to.name}</span>
  </div>
}

function RouteField({ side, planet, openModal }) {
  const label = side === 'from' ? '起点' : '终点'
  return <button className="route-field" aria-label={'选择' + label + '，当前' + planet.name}
    onClick={() => openModal(side)}>
    <i className={'stop-dot ' + (side === 'from' ? 'start' : 'end')}/>
    <strong>{planet.name}</strong>
    <span>{systemName(planet.system)}</span>
  </button>
}

export function Planner({ plan, route, changePlan, openModal, callShip }) {
  return <div className="planner">
    <div className="section-head panel-heading">
      <h1>星际打车</h1>
      <Menu label={'选择乘客人数，当前' + plan.passengers + '人'} className="passengers" trigger={<>
        <Users size={16}/>{plan.passengers} 人<ChevronDown size={15}/>
      </>}>
        {close => [1, 2, 3, 4].map(count => <button key={count} onClick={() => {
          changePlan({ passengers: count })
          close()
        }}>
          {count} 人 {count === plan.passengers && <Check size={16}/>}
        </button>)}
      </Menu>
    </div>
    <div className="fields">
      <RouteField side="from" planet={route.from} openModal={openModal}/>
      <button className="swap" aria-label="交换起点和终点" title="交换起点和终点"
        onClick={() => changePlan({ from: plan.to, to: plan.from })}>
        <ArrowUpDown size={18} className="wide-swap"/>
        <ArrowLeftRight size={17} className="compact-swap"/>
      </button>
      <RouteField side="to" planet={route.to} openModal={openModal}/>
    </div>
    <div className="section-head ship-heading">
      <h3>选择飞船</h3>
      <button className="subtle" onClick={() => openModal('pricing')}>计价说明 <CircleHelp size={14}/></button>
    </div>
    <div className="ship-options" role="group" aria-label="选择飞船">
      {route.options.map(ship => <button key={ship.id} className="ship-option"
        aria-pressed={ship.id === plan.ship} onClick={() => changePlan({ ship: ship.id })}>
        <Art icon={ship.id}/>
        <span className="ship-copy">
          <strong>{ship.name}</strong>
          <span>{ship.pickup} 分钟接驾<i/>航程 {ship.minutes} 分钟</span>
        </span>
        <span className="price"><small>¥</small>{ship.price}</span>
        {ship.id === plan.ship && <span className="chosen"><Check strokeWidth={3} size={12}/></span>}
      </button>)}
    </div>
    <button className="primary request" onClick={callShip}>
      <Rocket size={21}/>立即叫船
    </button>
  </div>
}

function Invoice({ route, order }) {
  return <dl className="invoice">
    <div><dt>飞船类型</dt><dd>{route.selected.name} · {order.passengers} 人</dd></div>
    <div><dt>航行距离</dt><dd>{route.distance}</dd></div>
    <div><dt>航行时间</dt><dd>{order.minutes} 分钟</dd></div>
    <div className="invoice-total"><dt>行程费用</dt><dd>¥{order.price}.00</dd></div>
  </dl>
}

function PayIcon() {
  return <span className="pay-icon" aria-hidden="true"><Check size={17} strokeWidth={3}/></span>
}

export function JourneyPanel({ route, order, journey, onAction }) {
  const { phase, progress, remaining } = journey
  const ship = route.selected
  const title = {
    matching: '正在为你叫船', pickup: '飞船正在接驾', boarding: '飞船已到达',
    flight: '航行中', pay: '已抵达' + route.to.name, complete: '支付成功',
  }[phase]
  if (phase === 'pay' || phase === 'complete') {
    const paid = phase === 'complete'
    return <section className="journey checkout">
      {paid && <CircleCheck className="success" size={48}/>}
      <h2>{title}</h2>
      <TripStops route={route}/>
      <Invoice route={route} order={order}/>
      {paid ? <button className="primary" onClick={() => onAction('finish')}>再叫一单</button>
        : <button className="primary pay" onClick={() => onAction('pay')}>
          <PayIcon/>微信支付 ¥{order.price}.00
        </button>}
      <p className="safety"><ShieldCheck size={15}/>{paid ? '模拟支付完成，行程已保存' : '模拟支付，不会实际扣款'}</p>
    </section>
  }

  return <section className="journey">
    <div className="section-head">
      <h2 aria-live="polite">{title}</h2>
      <Radio className="signal" size={24}/>
    </div>
    <TripStops route={route}/>
    <div className="pilot">
      <Art icon={ship.id}/>
      {phase === 'matching' ? <div>
        <h3>{ship.name}</h3>
        <p>正在搜索附近空闲飞船…</p>
      </div> : <div>
        <h3>{ship.pilot} <span>船长</span></h3>
        <p>{ship.name} · {ship.number}</p>
      </div>}
    </div>
    <div className="journey-status" aria-live="polite">
      {phase === 'matching' && <p>已发送叫船请求</p>}
      {phase === 'pickup' && <p>还有 <b>{remaining}</b> 秒到达{route.from.name}</p>}
      {phase === 'boarding' && <p>请在{route.from.name}确认登船</p>}
      {phase === 'flight' && <p>还需 <b>{remaining}</b> 分钟抵达</p>}
      <div className={'progress ' + phase}><i style={{ width: (phase === 'boarding' ? 100 : progress * 100) + '%' }}/></div>
    </div>
    <div className="section-head trip-summary">
      <span><Clock3 size={16}/>航程 {order.minutes} 分钟 · {order.passengers} 人</span>
      <strong>¥{order.price}</strong>
    </div>
    {phase === 'boarding' && <button className="primary" onClick={() => onAction('board')}>
      <Rocket size={20}/>登船出发
    </button>}
    {phase === 'flight' ? <div className="section-head simulation">
      <span>模拟加速 · 每秒 {order.speed} 分钟</span>
      <button onClick={() => onAction('skip')}>跳过航行<ChevronsRight size={17}/></button>
    </div> : <button className="secondary cancel-trip" onClick={() => onAction('cancel')}>取消叫船</button>}
  </section>
}
