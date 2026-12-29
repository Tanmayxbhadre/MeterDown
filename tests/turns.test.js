import test from 'node:test'
import assert from 'node:assert/strict'
import {speechTurns,wantsResume} from '../src/voice/turns.js'
import {interpret,local} from '../src/voice/index.js'
import {Ride} from '../src/game/ride.js'

test('a late transcription cannot finish a newer turn or survive microphone shutdown',()=>{
  const turns=speechTurns()
  const old=turns.begin(),latest=turns.begin()
  assert.ok(old.aborted)
  assert.equal(turns.finish(old),false)
  assert.equal(turns.pending,true)
  assert.equal(turns.finish(latest),true)
  const leaving=turns.begin()
  turns.cancel()
  assert.ok(leaving.aborted)
  assert.equal(turns.pending,false)
})
test('resume only follows an unconditional request',()=>{
  for(const phrase of ['Go go go!', 'Raju, continue', 'दादा, चला', 'आगे चलो','take a detour','reroute'])assert.ok(wantsResume(phrase))
  for(const phrase of ['go back','go left','don’t go','₹100 घ्या आणि चला','मत चलो','थांबा'])assert.ok(!wantsResume(phrase))
})
test('short route commands work identically offline and online without a second network hop',async t=>{
  globalThis.location=new URL('https://localhost')
  t.after(()=>delete globalThis.location)
  const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json({available:true,commands:['right']}))
  const ctx={screen:'playing',negotiating:false}
  for(const [text,commands] of [['take the next left',['left']],['पाटी मागे घ्या',['uturn']],['बाजार चलो',['market']],['Raju stop',['stop']]]){
    assert.deepEqual(local(text,ctx),{commands})
    assert.deepEqual(await interpret(text,ctx),{commands})
  }
  assert.equal(fetch.mock.callCount(),0)
})
test('all three missions accept a counteroffer, stop mid-block, resume, clear detours and finish',()=>{
  for(let id=0;id<3;id++){
    const r=new Ride(id)
    const fare=text=>r.order(local(text,{screen:'bargain',negotiating:true}).commands)
    assert.equal(fare('नाही, कमी करा'),'counter')
    assert.equal(fare('ठीक आहे, चला'),'agreed')
    r.tick(.5)
    r.order(['stop'])
    const pose=r.pose()
    r.tick(.4)
    assert.deepEqual(r.pose(),pose)
    r.order(['resume'])
    for(let i=0;i<1000&&r.phase==='drive';i++){
      const event=r.tick(.1)
      if(['arrived','traffic','wedding'].includes(event))r.order([r.m.end])
    }
    assert.equal(r.phase,'won')
    assert.equal(r.wrong,0)
  }
})

test('explicit resume works with merged speech tokens',()=>{
  for(const text of ['ResumeRide.', 'resume ride', 'resume the ride'])assert.ok(wantsResume(text))
  for(const text of ['do not resume ride', 'can I resume ride later', 'हा.'])assert.equal(wantsResume(text),false)
})
