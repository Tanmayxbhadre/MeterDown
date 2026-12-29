import test from 'node:test'
import assert from 'node:assert/strict'
import {replyLanguage,stopNow} from '../src/voice/language.js'
import {detector} from '../src/voice/handsfree.js'
import {interpret} from '../src/voice/index.js'
import {Ride} from '../src/game/ride.js'
import {reaction,conversation,say} from '../src/game/lines.js'

test('Raju keeps Marathi through short directions and switches on clear Hindi or explicit requests',()=>{
  for(const text of ['दादा, पुढे सरळ जा','ithe thamba','डावीकडे वळा','मराठीत बोल','अजून किती बाकी?']){
    assert.equal(replyLanguage(text,'hi-IN','hi-IN'),'mr-IN')
  }
  for(const text of ['stop','Left','कॉलेज','स्टॉप'])assert.equal(replyLanguage(text,'en-IN','mr-IN'),'mr-IN')
  for(const text of ['भैया, यहाँ रोको','seedha jao','हिंदी में बोलो'])assert.equal(replyLanguage(text,'mr-IN','mr-IN'),'hi-IN')
  assert.equal(replyLanguage('Speak English','mr-IN','mr-IN'),'en-IN')
  assert.match(say('stopped','mr-IN'),/थांबलो/)
  assert.match(reaction('left','hi-IN'),/बाएँ/)
})

test('braking bypasses chat and distinguishes immediate stops from future requests',async()=>{
  for(const text of ['stop','Raju stop here','इथे थांब','भैया गाड़ी रोक दो','थांबवा','abhi roko']){
    assert.ok(stopNow(text))
    assert.deepEqual(await interpret(text,{screen:'playing',negotiating:false}),{commands:['stop']})
  }
  for(const text of ["don't stop",'stop listening','stop near the hospital','मंदिर के बाद रोकना','थांबू नको','straight then stop'])assert.equal(stopNow(text),false)
})

test('playback is discarded, foreground speech can brake and confirmed stop persists',()=>{
  const ride=acceptedRide(),feed=detector(true)
  ride.order(['college'])
  ride.tick(.8)
  const pose=ride.pose()
  for(let i=0;i<10;i++)assert.equal(feed(new Float32Array(512).fill(.009),true),undefined)
  const frame=new Float32Array(512).fill(.05)
  for(let i=0;i<80;i++)assert.equal(feed(frame,true),undefined)
  feed(frame)
  assert.equal(feed(frame),'speech')
  ride.tick(1,true)
  assert.deepEqual(ride.pose(),pose)
  assert.equal(ride.order(['stop']),'stopped')
  ride.tick(2)
  assert.deepEqual(ride.pose(),pose)
  assert.deepEqual(ride.queue,[])
  ride.order(['resume'])
  ride.tick(.2)
  assert.ok(ride.pose().x>pose.x)
})

test('ride questions use live data without changing directions',()=>{
  const ride=acceptedRide()
  ride.order(['straight'])
  const before=JSON.stringify(ride)
  assert.match(conversation('अजून किती अंतर आहे?',ride,'mr-IN'),/1750 मीटर/)
  assert.match(conversation('किराया कितना है?',ride,'hi-IN'),/90 रुपये/)
  assert.equal(JSON.stringify(ride),before)
  ride.tick(1,true)
  ride.tick(.2)
  assert.ok(ride.pose().x>0)
})

function acceptedRide(){
  const ride=new Ride()
  assert.equal(ride.order(['accept']),'agreed')
  return ride
}

test('standalone reversals override queued destinations without a chat round trip',async()=>{
  for(const text of ['Go back!', 'पाटी मागे घ्या.', 'गाडी मागे घ्या','पीछे लो','turn around','go back go back']){
    const ride=acceptedRide()
    ride.order(['college'])
    ride.tick(1.2)
    const before=ride.pose()
    assert.ok(ride.queue.length)
    const {commands}=await interpret(text,{screen:'playing',negotiating:false})
    assert.deepEqual(commands,['uturn'])
    assert.equal(ride.order(commands),'go')
    assert.deepEqual(ride.queue,[])
    assert.deepEqual(ride.credits,[])
    assert.equal(ride.pose().x,before.x)
    assert.equal(ride.pose().y,before.y)
    ride.tick(.3)
    assert.ok(ride.pose().x<before.x)
    assert.equal(ride.tick(4),'returned')
    assert.equal(ride.n,ride.path[0])
    assert.equal(ride.d,2)
    ride.tick(3)
    assert.equal(ride.leg,null)
    assert.equal(ride.wrong,0)
  }
})

test('mid-ride Marathi bargaining and route questions leave the current path intact',()=>{
  const ride=acceptedRide()
  ride.order(['college'])
  ride.tick(.4)
  const state=JSON.stringify(ride)
  const reply=conversation('₹50 घ्याल?',ride,'mr-IN')
  assert.match(reply,/₹50/)
  assert.match(reply,/₹90/)
  assert.match(conversation('पुढे काय?',ride,'mr-IN'),/सरळ/)
  assert.equal(JSON.stringify(ride),state)
})

test('a turn back during a traffic delay replaces the pending route immediately',()=>{
  const ride=new Ride(2)
  ride.order(['accept'])
  ride.order(['station'])
  for(let i=0;i<3;i++)ride.tick(4)
  assert.ok(ride.delay>0)
  const previous=ride.path.at(-2)
  ride.order(['station'])
  ride.order(['uturn'])
  ride.tick(.1)
  assert.equal(ride.leg.to,previous)
  assert.equal(ride.delay,0)
})

test('language requests override recognition hints but conditional mentions do not', async () => {
  const { requestedLanguage } = await import('../src/voice/language.js')
  for (const [text, lang] of [
    ['Please speak in English!', 'en-IN'],
    ['राजू हिंदी में बोलो।', 'hi-IN'],
    ['मराठीमध्ये बोला', 'mr-IN'],
  ]) assert.equal(requestedLanguage(text), lang)
  for (const text of ['Do not speak English', 'Can you speak Marathi?', 'Hindi or Marathi']) {
    assert.equal(requestedLanguage(text), undefined)
  }
  for (const lang of ['en-IN','hi-IN','mr-IN']) {
    for (const word of ['left','right','stop','college','42']) {
      assert.equal(replyLanguage(word, 'en-IN', lang), lang)
    }
  }
})
