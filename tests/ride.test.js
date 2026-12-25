import test from 'node:test'
import assert from 'node:assert/strict'
import { direction, edge, neighbor, places, plan, relative, route, xy } from '../src/game/roads.js'
import { Ride, missions } from '../src/game/ride.js'

// Exercise the same small timesteps used by the animation loop. A stalled
// journey should fail immediately instead of consuming the entire clock.
function nextEvent(ride) {
  for (let i = 0; i < 60 * 35; i++) {
    const event = ride.tick(1 / 60)
    if (event) return event
  }
  assert.fail('Ride stalled on ' + ride.n + ' with destination ' + ride.goal)
}

test('every pair of junctions remains connected after any single street closes', () => {
  const nodes = Array.from({ length: 16 }, (_, i) => i)
  const streets = new Set()
  const blocks = (a, b) => {
    const [x, y] = xy(a), [u, v] = xy(b)
    return Math.abs(x - u) + Math.abs(y - v)
  }
  for (const from of nodes) {
    for (let d = 0; d < 4; d++) {
      const to = neighbor(from,d)
      if (to === null) continue
      assert.equal(blocks(from,to), 1)
      assert.equal(direction(from,to), d)
      assert.equal(neighbor(to,(d + 2) % 4), from)
      assert.equal(neighbor(to,(d + 2) % 4, [edge(from,to)]), null)
      streets.add(edge(from,to))
    }
  }
  assert.equal(streets.size, 24)
  for (const blocked of [[], ...Array.from(streets, e => [e])]) {
    for (const from of nodes) for (const goal of nodes) {
      const path = route(from,goal,blocked)
      assert.ok(path)
      assert.equal(new Set([from,...path]).size, path.length + 1)
      if (!blocked.length) assert.equal(path.length, blocks(from,goal))
      let n = from
      for (const step of path) {
        assert.equal(blocks(n,step), 1)
        assert.ok(!blocked.includes(edge(n,step)))
        n = step
      }
      assert.equal(n, goal)
    }
  }
})

test('landmarks, multiple instructions, second turns and dead ends use the same road graph', () => {
  assert.deepEqual(plan(places.station,0,[],['temple','left','hospital','stop']), [5,1])
  assert.deepEqual(plan(4,0,[],['second-left','right']), [5,1,2])
  assert.deepEqual(plan(4,0,[],['second-right','uturn']), [5,9,5])
  assert.equal(plan(4,0,[],['uturn']), null)
  assert.equal(plan(3,0,[],['straight']), null)
  assert.equal(plan(4,0,[edge(5,1)],['second-left']), null)
  assert.equal(plan(0,0,[edge(0,1),edge(0,4)],['market']), null)
  assert.equal(plan(0,0,[],Array(5).fill(['mall','station']).flat()), null)
})

test('untrusted commands cannot change the queue, speed or fare on rejection', () => {
  const ride = new Ride()
  assert.equal(ride.order(['straight']), 'go')
  for (const bad of [[], null, 'college', [true], [{ action:'win' }], Array(13).fill('left'),
    ['slow','straight','__proto__'], ['constructor'], ['offer:1'], ['fast','left','straight']]) {
    const before = JSON.stringify(ride)
    assert.ok(['invalid','unclear'].includes(ride.order(bad)))
    assert.equal(JSON.stringify(ride), before)
  }
})

test('college route responds to new turns while moving, eases in and stops at the goal', () => {
  const ride = new Ride()
  assert.deepEqual(ride.pose(), { x:0, y:360, angle:0, spin:0 })
  assert.equal(ride.order(['straight']), 'go')
  ride.tick(.2)
  const start = ride.pose()
  assert.ok(start.x > 0 && start.spin > 0)
  ride.tick(.2)
  assert.ok(ride.pose().x > 2 * start.x)
  assert.equal(ride.order(['left']), 'go')
  assert.equal(ride.target, places.hospital)
  assert.equal(ride.order(['right']), 'go')
  assert.equal(ride.target, places.college)
  assert.equal(ride.hint, null)
  while (ride.n === places.station && ride.seconds < 4) ride.tick(1/60)
  assert.equal(ride.n, places.temple)
  ride.tick(.5)
  assert.ok(ride.pose().angle < 0 && ride.pose().angle > -Math.PI/2)
  assert.equal(nextEvent(ride), 'won')
  assert.deepEqual(ride.path, [4,5,1,2])
  assert.equal(ride.distance, 750)
  assert.equal(ride.turns, 2)
  assert.equal(ride.wrong, 0)
  assert.ok(ride.score > 0)
  const score = ride.score
  assert.equal(ride.order(['uturn']), 'ended')
  ride.tick(30)
  assert.equal(ride.score, score)
})

test('stop freezes a leg and discards later directions, then speed resumes the current road', () => {
  const ride = new Ride()
  ride.order(['straight','right'])
  ride.tick(1)
  const atStop = ride.pose(), remaining = ride.time
  assert.equal(ride.order(['stop']), 'stopped')
  ride.tick(2)
  assert.deepEqual(ride.pose(), atStop)
  assert.equal(ride.time, remaining - 2)
  assert.equal(ride.target, places.temple)
  assert.equal(ride.order(['slow']), 'slow')
  ride.tick(.2)
  assert.ok(ride.pose().x > atStop.x)
  assert.equal(ride.order(['fast']), 'fast')
  assert.equal(nextEvent(ride), 'arrived')
  assert.equal(ride.n, places.temple)
  assert.equal(ride.order(['uturn']), 'go')
  ride.tick(.4)
  assert.ok(ride.pose().angle > 0 && ride.pose().angle < Math.PI)
  assert.equal(nextEvent(ride), 'arrived')
  assert.equal(ride.n, places.station)
  assert.equal(ride.d, 2)
  assert.equal(ride.fare, ride.m.quote + 5)
})

test('time and budget losses are final and award no completion points', () => {
  const late = new Ride()
  late.order(['stop'])
  assert.equal(late.tick(late.m.limit), 'timeout')
  assert.equal(late.time, 0)
  assert.equal(late.score, 0)
  assert.equal(late.order(['college']), 'ended')
  const expensive = new Ride()
  expensive.order(['right','straight','left','straight','straight'])
  assert.equal(nextEvent(expensive), 'budget')
  assert.ok(expensive.fare > expensive.m.budget)
  assert.equal(expensive.phase, 'lost')
  assert.equal(expensive.score, 0)
})

test('negotiation allows a counteroffer but rejects directions until agreement', () => {
  const ride = new Ride(1)
  assert.equal(ride.order(['market']), 'price')
  assert.equal(ride.order(['offer:0']), 'price')
  assert.equal(ride.order(['offer:100']), 'counter')
  assert.equal(ride.fare, 120)
  ride.tick(60)
  assert.equal(ride.time, 240)
  assert.equal(ride.order(['accept']), 'agreed')
  assert.equal(ride.fare, 120)
  assert.equal(ride.order(['offer:110']), 'invalid')
})

for (const id of [1,2]) {
  test(missions[id].title + ' interrupts the first route and permits a detour', () => {
    const ride = new Ride(id)
    assert.equal(ride.order(['offer:' + ride.m.min]), 'agreed')
    assert.equal(ride.order([ride.m.end]), 'go')
    const first = route(ride.n,ride.goal)
    assert.equal(nextEvent(ride), id===1 ? 'wedding' : 'traffic')
    assert.equal(ride.n, first[0])
    assert.equal(ride.target, ride.n)
    assert.deepEqual(ride.blocked, [edge(first[0],first[1])])
    assert.equal(ride.order([relative(ride.d,ride.n,first[1])]), 'invalid')
    const detour = route(ride.n,ride.goal,ride.blocked)
    assert.equal(ride.hint, relative(ride.d,ride.n,detour[0]))
    assert.equal(ride.order([ride.m.end]), 'go')
    if (id===2) {
      const waiting = ride.pose()
      ride.tick(1)
      assert.deepEqual(ride.pose(), waiting)
      assert.equal(nextEvent(ride), 'jam')
      const stopped = ride.pose()
      ride.tick(1)
      assert.deepEqual(ride.pose(), stopped)
    }
    assert.equal(nextEvent(ride), 'won')
    assert.deepEqual(ride.path.slice(2), detour)
    assert.equal(ride.wrong, 0)
    assert.equal(ride.fare, ride.m.min)
    assert.ok(ride.score > 0 && ride.time > 0)
  })
}

test('faster navigation and bargaining improve scores, canceled turns earn no points', () => {
  function finish(id, price, commands, delay=0, cancel=false) {
    const ride = new Ride(id)
    if (id) ride.order([price])
    if (cancel) {
      ride.order(['straight','left','right'])
      ride.order(['stop'])
    }
    ride.tick(delay)
    ride.order(commands)
    if (id) {
      assert.equal(nextEvent(ride), 'wedding')
      ride.order(['market'])
    }
    assert.equal(nextEvent(ride), 'won')
    return ride.score
  }
  const direct = finish(0,null,['college'])
  assert.ok(finish(0,null,['college'],20) < direct)
  assert.ok(finish(0,null,['straight','straight','left']) > direct)
  assert.ok(finish(1,'offer:110',['market']) > finish(1,'accept',['market']))
  assert.equal(finish(0,null,['college'],0,true), direct)
})

test('following hints recovers every legal first turn, including alternative event placements', () => {
  for (const [id, mission] of missions.entries()) {
    for (const first of ['straight','left','right','uturn']) {
      const ride = new Ride(id)
      if (id) ride.order(['accept'])
      if (ride.order([first]) === 'invalid') continue
      for (let i = 0; i < 16 && ride.phase === 'drive'; i++) {
        nextEvent(ride)
        if (ride.phase !== 'drive') break
        assert.equal(ride.order([ride.hint]), 'go')
      }
      assert.equal(ride.phase, 'won', mission.title + ' starting ' + first)
      assert.equal(ride.n, places[mission.end])
    }
  }
})

test('the Go shortcut resumes a stopped leg even when the next junction has no road ahead', () => {
  const ride = new Ride()
  assert.equal(ride.order(['left']), 'go')
  ride.tick(1)
  assert.equal(ride.order(['stop']), 'stopped')
  assert.equal(ride.order(['straight']), 'go')
  assert.equal(nextEvent(ride), 'arrived')
  assert.equal(ride.n, 0)
  assert.equal(ride.distance, 250)
})
