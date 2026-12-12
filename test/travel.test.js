import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planets, initialPlan, validPlan, createOrder, getRoute, getJourney, MATCH_TIME } from '../src/travel.js'

test('all distinct pairs have consistent outbound and return quotes', () => {
  for (const from of planets) {
    for (const to of planets) {
      const plan = { ...initialPlan, from: from.id, to: to.id }
      assert.equal(validPlan(plan), from !== to)
      if (from === to) continue

      const route = getRoute(plan)
      const reverse = getRoute({ ...plan, from: to.id, to: from.id })
      assert.equal(route.interstellar, from.system !== to.system)
      assert.equal(route.distance, reverse.distance)
      assert.deepEqual(route.options, reverse.options)
      for (const { price, minutes } of route.options) {
        assert.ok(Number.isInteger(price) && price > 0)
        assert.ok(Number.isInteger(minutes) && minutes > 0)
      }
    }
  }
})

test('a group booking uses the price and time shown for the selected ship', () => {
  const solo = { ...initialPlan, to: 'rose', ship: 'warp' }
  const group = { ...solo, passengers: 4 }
  const order = createOrder(group, 1000)
  const quote = getRoute(group).selected
  assert.equal(order.price, quote.price)
  assert.equal(order.minutes, quote.minutes)
  assert.equal(order.pickup, quote.pickup)
  assert.equal(order.price, Math.round(getRoute(solo).selected.price * 1.6))
  assert.equal(validPlan({ ...solo, passengers: 5 }), false)
})

test('timers survive serialization, wait for boarding, and stop after a single payment', () => {
  const order = createOrder(initialPlan, 1000)
  const matched = order.createdAt + MATCH_TIME
  const ready = matched + order.pickup * 2000
  assert.equal(getJourney(order, matched - 1).phase, 'matching')
  assert.equal(getJourney(order, matched).phase, 'pickup')
  assert.equal(getJourney(order, ready - 1).remaining, 1)
  assert.equal(getJourney(order, ready).phase, 'boarding')
  assert.equal(getJourney(order, ready + 100000).phase, 'boarding')

  const boardedAt = ready + 100001
  const resumed = JSON.parse(JSON.stringify({ ...order, boardedAt }))
  const arrival = boardedAt + order.minutes * 1000 / order.speed
  assert.equal(getJourney(resumed, (boardedAt + arrival) / 2).progress, 0.5)
  assert.equal(getJourney(resumed, arrival - 1).phase, 'flight')
  assert.equal(getJourney(resumed, arrival).phase, 'pay')
  assert.equal(getJourney({ ...resumed, paidAt: arrival }, arrival + 60000).phase, 'complete')
})
