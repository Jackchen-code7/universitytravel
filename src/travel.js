// Each system has its own scale. Orbital radii and jump distances are fictional trip data.
export const systems = [
  { name: '太阳系', id: 'solar', icon: 'earth' },
  { name: '天狼星系', id: 'sirius', icon: 'neptune' },
  { name: '仙女座星系', id: 'andromeda', icon: 'galaxy' },
]

export const planets = [
  { id: 'earth', name: '地球', search: 'earth diqiu', system: 'solar', orbit: 1, icon: 'earth' },
  { id: 'mars', name: '火星', search: 'mars huoxing', system: 'solar', orbit: 1.52, icon: 'mars' },
  { id: 'saturn', name: '土星', search: 'saturn tuxing', system: 'solar', orbit: 9.54, icon: 'saturn' },
  { id: 'moon', name: '月球', search: 'moon yueqiu 月亮', system: 'solar', orbit: 1.00257, icon: 'moon' },
  { id: 'neptune', name: '海王星', search: 'neptune haiwangxing', system: 'solar', orbit: 30.07, icon: 'neptune' },
  { id: 'jupiter', name: '木星', search: 'jupiter muxing', system: 'solar', orbit: 5.2, icon: 'jupiter' },
  { id: 'venus', name: '金星', search: 'venus jinxing', system: 'solar', orbit: 0.72, icon: 'venus' },
  { id: 'aurora', name: '极光星', system: 'sirius', orbit: 2.76, icon: 'earth', hue: 68 },
  { id: 'frost', name: '霜月星', system: 'sirius', orbit: 0.63, icon: 'neptune', hue: -29 },
  { id: 'amethyst', name: '紫晶星', system: 'sirius', orbit: 4.2, icon: 'saturn', hue: 245 },
  { id: 'silver', name: '银砂星', system: 'sirius', orbit: 1.25, icon: 'moon', hue: 205 },
  { id: 'azure', name: '天青星', system: 'sirius', orbit: 5.88, icon: 'jupiter', hue: 145 },
  { id: 'oasis', name: '绿洲星', system: 'andromeda', orbit: 0.8, icon: 'earth', hue: -56 },
  { id: 'rose', name: '玫瑰星', system: 'andromeda', orbit: 3.9, icon: 'mars', hue: -42 },
  { id: 'sapphire', name: '蓝宝星', system: 'andromeda', orbit: 6.6, icon: 'saturn', hue: 175 },
  { id: 'dawn', name: '晨曦星', system: 'andromeda', orbit: 2.3, icon: 'venus', hue: -23 },
  { id: 'iris', name: '鸢尾星', system: 'andromeda', orbit: 9.45, icon: 'neptune', hue: 48 },
]

export const planetById = Object.fromEntries(planets.map(planet => [planet.id, planet]))
export const systemName = id => systems.find(system => system.id === id).name

export const ships = [
  { id: 'shuttle', name: '星际快车', pickup: 3, minutes: 28, fare: 128, pilot: '林星野', number: 'ST · 0728' },
  { id: 'express', name: '跃迁专车', pickup: 2, minutes: 18, fare: 218, pilot: '夏云舒', number: 'ST · 1650' },
  { id: 'warp', name: '曲速飞船', pickup: 1, minutes: 9, fare: 368, pilot: '陆远', number: 'ST · 9201' },
]

export const initialPlan = { from: 'earth', to: 'mars', passengers: 1, ship: 'shuttle' }

export function getRoute(plan) {
  const from = planetById[plan.from]
  const to = planetById[plan.to]
  const interstellar = from.system !== to.system
  let distance
  let factor
  if (interstellar) {
    const throughAndromeda = [from.system, to.system].includes('andromeda')
    distance = throughAndromeda ? '254 万光年' : '8.6 光年'
    factor = (throughAndromeda ? 3.4 : 2.3) + Math.log1p(from.orbit + to.orbit) / 4
  } else {
    const au = Math.abs(from.orbit - to.orbit)
    distance = au < 0.01 ? Math.round(au * 14959.787) + ' 万公里' : Number(au.toFixed(2)) + ' AU'
    // Keep even the long outer-planet journeys playable in accelerated simulation time.
    factor = Math.log1p(4 * au) / Math.log1p(4 * 0.52)
  }
  const passengerFactor = 1 + 0.2 * (plan.passengers - 1)
  const options = ships.map(ship => {
    const singleFare = Math.round(28 + (ship.fare - 28) * factor)
    return {
      ...ship,
      minutes: Math.round(2 + (ship.minutes - 2) * factor),
      price: Math.round(singleFare * passengerFactor),
    }
  })
  return { from, to, interstellar, distance, options, selected: options.find(ship => ship.id === plan.ship) }
}

export function validPlan(plan) {
  return plan && Object.hasOwn(planetById, plan.from) && Object.hasOwn(planetById, plan.to)
    && plan.from !== plan.to && ships.some(ship => ship.id === plan.ship)
    && [1, 2, 3, 4].includes(plan.passengers)
}

export const MATCH_TIME = 3000

// Store transition times so a background tab or a reload never restarts the trip.
export function getJourney(order, now) {
  if (!order) return { phase: 'plan' }
  if (order.paidAt) return { phase: 'complete', progress: 1 }
  if (order.boardedAt) {
    const duration = order.minutes * 1000
    const elapsed = (now - order.boardedAt) * order.speed
    if (order.arrivedAt || elapsed >= duration) return { phase: 'pay', progress: 1 }
    return { phase: 'flight', progress: elapsed / duration, remaining: Math.ceil((duration - elapsed) / 1000) }
  }
  const elapsed = now - order.createdAt - MATCH_TIME
  if (elapsed < 0) return { phase: 'matching', progress: 0 }
  const pickupTime = order.pickup * 2000
  if (elapsed < pickupTime) {
    return { phase: 'pickup', progress: elapsed / pickupTime, remaining: Math.ceil((pickupTime - elapsed) / 1000) }
  }
  return { phase: 'boarding' }
}

export function createOrder(plan, now) {
  const { price, pickup, minutes } = getRoute(plan).selected
  return { ...plan, createdAt: now, pickup, price, minutes, speed: Math.ceil(minutes / 35) }
}
