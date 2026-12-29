import test from 'node:test'
import assert from 'node:assert/strict'
import { count,direction, edge, neighbor, places, plan, relative, route, xy } from '../src/game/roads.js'
import { Ride, missions } from '../src/game/ride.js'

// Exercise the same small timesteps used by the animation loop. A stalled
// journey should fail immediately instead of consuming the entire clock.
function nextEvent(ride) {
  for (let i = 0; i < 60 * 55; i++) {
    const event = ride.tick(1 / 60)
    if (event) return event
  }
  assert.fail('Ride stalled on ' + ride.n + ' with destination ' + ride.goal)
}

test('every pair of junctions remains connected after any single street closes', () => {
  const nodes = Array.from({ length: count }, (_, i) => i)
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
  assert.equal(streets.size, 112)
  for (const blocked of [[], ...Array.from(streets, e => [e])]) {
    // Reachability from one root proves connectivity for each undirected closure.
    for (const from of blocked.length?[0]:nodes) for (const goal of nodes) {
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
  assert.deepEqual(plan(places.station,0,[],['temple','left','hospital','stop']), [9,1])
  assert.deepEqual(plan(8,0,[],['second-left','right']), [9,1,2])
  assert.deepEqual(plan(8,0,[],['second-right','uturn']), [9,17,9])
  assert.equal(plan(8,0,[],['uturn']), null)
  assert.equal(plan(7,0,[],['straight']), null)
  assert.equal(plan(8,0,[edge(9,1)],['second-left']), null)
  assert.equal(plan(0,0,[edge(0,1),edge(0,8)],['market']), null)
  assert.equal(plan(0,0,[],Array(5).fill(['mall','station']).flat()), null)
})

test('untrusted commands cannot change the queue, speed or fare on rejection', () => {
  const ride = acceptedRide()
  assert.equal(ride.order(['straight']), 'go')
  for (const bad of [[], null, 'college', [true], [{ action:'win' }], Array(13).fill('left'),
    ['slow','straight','__proto__'], ['constructor'], ['offer:1'], ['fast','left','straight']]) {
    const before = JSON.stringify(ride)
    assert.ok(['invalid','unclear'].includes(ride.order(bad)))
    assert.equal(JSON.stringify(ride), before)
  }
})

test('college route responds to new turns while moving, eases in and stops at the goal', () => {
  const ride = acceptedRide()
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
  assert.equal(ride.target, 2)
  assert.equal(ride.order(['college']),'go')
  assert.equal(ride.hint, null)
  while (ride.n === places.station && ride.seconds < 4) ride.tick(1/60)
  assert.equal(ride.n, places.temple)
  ride.tick(.5)
  assert.ok(ride.pose().angle < 0 && ride.pose().angle > -Math.PI/2)
  assert.equal(nextEvent(ride), 'won')
  assert.deepEqual(ride.path, [8,9,1,2,3,4,5,6])
  assert.equal(ride.distance, 1750)
  assert.equal(ride.turns, 2)
  assert.equal(ride.wrong, 0)
  assert.ok(ride.score > 0)
  const score = ride.score
  assert.equal(ride.order(['uturn']), 'ended')
  ride.tick(30)
  assert.equal(ride.score, score)
})

test('stop freezes a leg and discards later directions, speed cannot restart the current road', () => {
  const ride = acceptedRide()
  ride.order(['straight','right'])
  ride.tick(1)
  const atStop = ride.pose(), remaining = ride.time
  assert.equal(ride.order(['stop']), 'stopped')
  ride.tick(2)
  assert.deepEqual(ride.pose(), atStop)
  assert.equal(ride.time, remaining - 2)
  assert.equal(ride.target, places.temple)
  assert.equal(ride.order(['slow']), 'stopped')
  assert.equal(ride.order(['resume']), 'go')
  assert.equal(ride.order(['slow']), 'slow')
  ride.tick(.2)
  assert.ok(ride.pose().x > atStop.x)
  assert.equal(ride.order(['fast']), 'fast')
  assert.equal(nextEvent(ride), 'arrived')
  assert.equal(ride.n, places.temple)
  assert.equal(ride.order(['uturn']), 'go')
  ride.tick(.4)
  assert.ok(ride.pose().angle > 0 && ride.pose().angle < Math.PI)
  assert.equal(nextEvent(ride), 'turn')
  assert.equal(ride.n, places.station)
  assert.equal(ride.d, 2)
  assert.equal(ride.fare, ride.m.quote + 5)
})

test('time and budget losses are final and award no completion points', () => {
  const late = acceptedRide()
  late.order(['stop'])
  assert.equal(late.tick(late.m.limit), 'timeout')
  assert.equal(late.time, 0)
  assert.equal(late.score, 0)
  assert.equal(late.order(['college']), 'ended')
  const expensive = acceptedRide()
  expensive.order(['right','straight','straight'])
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
  assert.equal(ride.fare, 140)
  ride.tick(60)
  assert.equal(ride.time, 240)
  assert.equal(ride.order(['accept']), 'agreed')
  assert.equal(ride.fare, 140)
  assert.equal(ride.order(['offer:110']), 'invalid')
})

for (const id of [1,2]) {
  test(missions[id].title + ' interrupts the first route and permits a detour', () => {
    const ride = new Ride(id)
    assert.equal(ride.order(['offer:' + ride.m.min]), 'proposed')
    assert.equal(ride.order(['accept']),'agreed')
    assert.equal(ride.order([ride.m.end]), 'go')
    const first = route(ride.n,ride.goal)
    assert.equal(nextEvent(ride), id===1 ? 'wedding' : 'traffic')
    assert.equal(ride.n, first[2])
    assert.equal(ride.target, ride.n)
    assert.deepEqual(ride.blocked, [edge(first[2],first[3])])
    assert.equal(ride.order([relative(ride.d,ride.n,first[3])]), 'invalid')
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
    assert.deepEqual(ride.path.slice(4), detour)
    assert.equal(ride.wrong, 0)
    assert.equal(ride.fare, ride.m.min)
    assert.ok(ride.score > 0 && ride.time > 0)
  })
}

test('faster navigation and bargaining improve scores, canceled turns earn no points', () => {
  function finish(id, price, commands, delay=0, cancel=false) {
    const ride = new Ride(id)
    if(price!=='accept'&&price)ride.order([price])
    ride.order(['accept'])
    if (cancel) {
      ride.order(['straight','left','right'])
      ride.order(['stop'])
      ride.order(['resume'])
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
  assert.ok(finish(0,null,['straight','left','right']) > direct)
  assert.ok(finish(1,'offer:110',['market']) > finish(1,'accept',['market']))
  assert.equal(finish(0,null,['college'],0,true), direct)
})

test('following hints recovers every legal first turn, including alternative event placements', () => {
  for (const [id, mission] of missions.entries()) {
    for (const first of ['straight','left','right','uturn']) {
      const ride = new Ride(id)
      ride.order(['accept'])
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
  const ride = acceptedRide()
  assert.equal(ride.order(['left']), 'go')
  ride.tick(1)
  assert.equal(ride.order(['stop']), 'stopped')
  assert.equal(ride.order(['straight']), 'stopped')
  assert.equal(ride.order(['resume']), 'go')
  assert.equal(nextEvent(ride), 'arrived')
  assert.equal(ride.n, 0)
  assert.equal(ride.distance, 250)
})

test('one straight crosses six blocks without a single intermediate prompt or automatic turn',()=>{
  const ride=acceptedRide()
  ride.order(['straight'])
  assert.equal(nextEvent(ride),'turn')
  assert.deepEqual(ride.path,[8,9,10,11,12,13,14])
  assert.equal(ride.manual,1)
  assert.equal(ride.hint,'left')
  ride.tick(3)
  assert.equal(ride.n,14)
  ride.order(['left'])
  assert.equal(nextEvent(ride),'won')
})

test('cruise respects explicit stopping points, landmarks and an early steering override',()=>{
  for(const commands of [['temple'],['straight','stop']]){
    const ride=acceptedRide()
    ride.order(commands)
    assert.equal(nextEvent(ride),'arrived')
    ride.tick(5)
    assert.equal(ride.n,places.temple)
    assert.equal(ride.leg,null)
  }
  const ride=acceptedRide()
  ride.order(['straight'])
  for(let i=0;i<200;i++)assert.equal(ride.tick(1/60),undefined)
  assert.equal(ride.leg.to,10)
  ride.order(['left','stop'])
  assert.equal(nextEvent(ride),'arrived')
  assert.deepEqual(ride.path,[8,9,10,2])
})

function acceptedRide(){
  const ride=new Ride()
  assert.equal(ride.order(['accept']),'agreed')
  return ride
}

test('a new turn replaces automatic directions at the next crossing',()=>{
  const ride=acceptedRide()
  ride.order(['college'])
  ride.tick(.6)
  const pose=ride.pose()
  assert.equal(ride.order(['right','stop']),'go')
  assert.deepEqual(ride.pose(),pose)
  assert.deepEqual(ride.queue,[17])
  assert.deepEqual(ride.credits,[true])
  assert.equal(nextEvent(ride),'arrived')
  assert.deepEqual(ride.path,[8,9,17])
})

test('changing destination cancels automatic routing only after validation',()=>{
  const ride=acceptedRide()
  ride.order(['college'])
  const snapshot=JSON.stringify(ride)
  for(const bad of [['uturn'],['left','straight'],['stop','fast'],['constructor']]){
    assert.equal(ride.order(bad),'invalid')
    assert.equal(JSON.stringify(ride),snapshot)
  }
  assert.equal(ride.order(['hospital']),'go')
  assert.equal(nextEvent(ride),'arrived')
  assert.deepEqual(ride.path,[8,9,1])
  assert.equal(ride.manual,0)
})

test('resume stops at the junction and explicit routing handles both mission interruptions',()=>{
  for(const id of [1,2]){
    const ride=new Ride(id)
    ride.order(['accept'])
    ride.tick(.5)
    ride.order(['stop'])
    const pose=ride.pose()
    ride.tick(.5)
    assert.deepEqual(ride.pose(),pose)
    assert.equal(ride.order(['resume']),'go')
    assert.equal(nextEvent(ride),'arrived')
    ride.order([ride.m.end])
    assert.equal(nextEvent(ride),id===1?'wedding':'traffic')
    const expected=route(ride.n,ride.goal,ride.blocked)
    assert.equal(ride.order([ride.m.end]),'go')
    assert.equal(ride.order(['resume']),'go')
    assert.deepEqual(ride.queue,expected)
    if(id===2){
      assert.equal(ride.delay,3)
      assert.equal(nextEvent(ride),'jam')
    }
    assert.equal(nextEvent(ride),'won')
    assert.equal(ride.wrong,0)
    assert.equal(ride.manual,0)
  }
})

test('a stop at a blocked crossing can be released without forcing an illegal turn',()=>{
  const ride=new Ride(1)
  ride.order(['accept'])
  ride.order(['market'])
  assert.equal(nextEvent(ride),'wedding')
  const pose=ride.pose()
  ride.order(['stop'])
  for(const cmd of ['market','fast','straight','uturn','left']){
    assert.equal(ride.order([cmd]),'stopped')
    ride.tick(1)
    assert.deepEqual(ride.pose(),pose)
  }
  assert.equal(ride.order(['resume']),'turn')
  assert.equal(ride.hold,false)
  assert.equal(ride.order([ride.hint]),'go')
})

test('landmark identifiers are unique and every mission starts within its legal budget', () => {
  assert.equal(new Set(Object.values(places)).size, Object.keys(places).length)
  for (const [id, mission] of missions.entries()) {
    assert.ok(Object.hasOwn(places, mission.start))
    assert.ok(Object.hasOwn(places, mission.end))
    assert.notEqual(mission.start, mission.end)
    assert.ok(mission.min > 0 && mission.min < mission.quote && mission.quote <= mission.budget)
    assert.ok(Number.isSafeInteger(mission.limit) && mission.limit > 0)
    const ride = new Ride(id)
    assert.equal(ride.n, places[mission.start])
    assert.equal(ride.goal, places[mission.end])
    assert.equal(ride.time, mission.limit)
    assert.equal(ride.fare, mission.quote)
    assert.equal(neighbor(ride.n, mission.dir) !== null, true)
  }
})

test('shortest route to the current junction is empty and street keys are symmetric', async () => {
  const { endpoints } = await import('../src/game/roads.js')
  for (let n = 0; n < count; n++) {
    assert.deepEqual(route(n, n), [])
    for (let d = 0; d < 4; d++) {
      const next = neighbor(n, d)
      if (next === null) continue
      const key = edge(n, next)
      assert.equal(key, edge(next, n))
      assert.deepEqual(endpoints(key), [Math.min(n, next), Math.max(n, next)])
    }
  }
  assert.equal(route(0, 1, [edge(0, 1), edge(0, 8)]), null)
})
