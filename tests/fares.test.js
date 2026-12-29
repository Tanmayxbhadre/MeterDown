import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/game/ride.js'
import {fareLine,fareIntent,fareLanguage} from '../src/voice/fares.js'
import {interpret} from '../src/voice/index.js'

const context={screen:'bargain',negotiating:true}
test('all rides require agreement and repeated refusals never exceed the floor or start the timer',async()=>{
  for(const id of [0,1,2]){
    const ride=new Ride(id)
    assert.equal(ride.phase,'bargain')
    assert.equal(ride.order(['straight']),'price')
    for(const text of ['नहीं, कम में चलो।','no','नको','nope','nahi bhai','no','no']){
      const before=ride.deal
      const {commands}=await interpret(text,context)
      assert.equal(ride.order(commands),before===ride.m.min?'final':'counter')
      assert.equal(ride.deal,Math.max(ride.m.min,before-10))
      ride.tick(10)
      assert.equal(ride.seconds,0)
      assert.equal(ride.phase,'bargain')
    }
    assert.equal(ride.deal,ride.m.min)
    assert.equal(ride.order(fareIntent('let’s go')),'agreed')
    assert.equal(ride.phase,'drive')
  }
})

test('fare language and counteroffers follow the passenger across six languages',async()=>{
  for(const [lang,no,yes] of [
    ['en-IN','No','Let’s go'],['hi-IN','नहीं, कम में चलो।','हाँ चलो'],['mr-IN','नाही दादा, कमी करा','हो चालेल'],
    ['gu-IN','ના','હા'],['bn-IN','না','হ্যাঁ'],['ta-IN','வேண்டாம்','சரி']
  ]){
    const ride=new Ride(2)
    assert.equal(fareLanguage(no,null,'en-IN','en-IN'),lang)
    const quotes=new Set()
    for(let i=0;i<3;i++){
      const result=await interpret(no,context)
      assert.deepEqual(result.commands,['discount'])
      ride.order(result.commands)
      const line=fareLine(ride,'counter',lang)
      assert.ok(line.includes('₹'+ride.deal))
      quotes.add(line.replace(/\d+/g,''))
    }
    assert.equal(quotes.size,3)
    assert.deepEqual((await interpret(yes,context)).commands,['accept'])
  }
})
test('explicit offers preserve the amount and cannot increase the current quote',()=>{
  const ride=new Ride(1)
  for(const text of ['१२०','১২০','૧૨૦','௧௨௦','भाई 120 में चलो'])assert.deepEqual(fareIntent(text),['offer:120'])
  assert.deepEqual(fareIntent('195 में नहीं चलना'),['discount'])
  ride.order(['discount'])
  assert.equal(ride.order(['offer:160']),'proposed')
  assert.equal(ride.fare,140)
})

import {replyHistory} from '../src/game/dialogue.js'
import {fareLanguages} from '../src/voice/fares.js'

test('Marathi usual fare at ₹70 gets one final ₹65 quote and no repeated bargaining audio',()=>{
  const ride=new Ride(0),speak=replyHistory()
  ride.order(['discount'])
  ride.order(['discount'])
  assert.equal(ride.deal,70)
  assert.ok(speak(fareLine(ride,'counter','mr-IN'),true))
  const phrase='रोज ते दोन्ही पन्नासच रुपये घेतात'
  assert.equal(fareLanguage(phrase,'hi-IN','hi-IN','hi-IN'),'mr-IN')
  assert.equal(ride.order(fareIntent(phrase)),'counter')
  const final=fareLine(ride,'counter','mr-IN')
  assert.match(final,/₹65/)
  assert.ok(speak(final,true))
  for(const text of [phrase,'no','नाही','50']){
    const event=ride.order(fareIntent(text))
    assert.equal(event,'final')
    assert.equal(speak(fareLine(ride,event,'mr-IN'),true),false)
  }
  assert.equal(ride.rounds,3)
  assert.equal(ride.order(['accept']),'agreed')
})

test('each concession has fresh wording in every fare language and stops at the floor',()=>{
  for(const lang of fareLanguages)for(const id of [0,1,2]){
    const ride=new Ride(id),seen=new Set(),speak=replyHistory()
    for(let i=0;i<12;i++){
      const event=i?ride.order(['discount']):'price'
      const line=fareLine(ride,event,lang)
      assert.equal(speak(line,true),event!=='final')
      if(event==='final')continue
      const phrase=line.replace(/\d+/g,'')
      assert.ok(!seen.has(phrase))
      seen.add(phrase)
    }
    assert.equal(ride.deal,ride.m.min)
  }
})
test('recent spoken replies ignore punctuation changes and reset for a new ride',()=>{
  const speak=replyHistory()
  assert.ok(speak('चला मग!'))
  assert.ok(!speak('चला मग.'))
  assert.ok(speak('Left it is!'))
  assert.ok(!speak('चला मग'))
  assert.ok(replyHistory()('चला मग!'))
})

test('clear departure phrases accept the displayed fare and move on the next tick',async()=>{
  for(const id of [0,1,2]){
    for(const phrase of ['Go, go, go.', 'GO!', 'ठीक आहे, चला.', 'चला चला चला','ठीक है, चलो', 'चलो चलो','गो गो गो','हो, चला','okay, let’s go','राजू चलो']){
      const ride=new Ride(id)
      const {commands}=await interpret(phrase,context)
      assert.deepEqual(commands,['accept'])
      assert.equal(ride.order(commands),'agreed')
      assert.equal(ride.fare,ride.m.quote)
      const start=ride.pose()
      ride.tick(.25)
      assert.notDeepEqual(ride.pose(),start)
      assert.equal(ride.phase,'drive')
    }
  }
})

test('Market low offer remains conditional, then repeated go starts at the final fare',async()=>{
  const ride=new Ride(1)
  while(ride.deal>ride.m.min)ride.order(['discount'])
  const {commands}=await interpret('100 घ्या आणि चला.',context)
  assert.deepEqual(commands,['offer:100'])
  assert.equal(ride.order(commands),'final')
  assert.match(fareLine(ride,'belowMinimum','mr-IN'),/₹110.*चला/)
  ride.tick(2)
  assert.equal(ride.phase,'bargain')
  assert.equal(ride.seconds,0)
  assert.equal(ride.order(fareIntent('Go, go, go!')),'agreed')
  ride.tick(.5)
  assert.equal(ride.fare,110)
  assert.ok(ride.leg.t>0)
})
test('refusals and conditional instructions never count as a plain go-ahead',()=>{
  for(const text of ['don’t go','do not go','मत चलो','नाही, कमी करा आणि चला','no, go lower','100 में चलो','₹100 घ्या आणि चला']){
    assert.notDeepEqual(fareIntent(text),['accept'])
  }
})

test('cross-script Raju chalo retains the current Hindi negotiation',()=>{
  const phrase='રાજુ, ચલો.'
  assert.deepEqual(fareIntent(phrase),['accept'])
  assert.equal(fareLanguage(phrase,'gu-IN','hi-IN','hi-IN'),'hi-IN')
  assert.notDeepEqual(fareIntent('રાજુ, ચલો નહીં'),['accept'])
})

test('fare audio suppresses all earlier offers but normal speech can repeat after the recent window', () => {
  const speak = replyHistory()
  assert.equal(speak('Offer ₹70', true), true)
  for (const line of ['Next left', 'Going straight', 'At the temple', 'We are moving']) assert.ok(speak(line))
  assert.equal(speak('Offer ₹70!', true), false)
  assert.equal(speak('Next left.'), true)
  assert.equal(speak('Next left!'), false)
  assert.equal(replyHistory()('Offer ₹70', true), true)
})
