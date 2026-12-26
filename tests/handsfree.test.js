import test from 'node:test'
import assert from 'node:assert/strict'
import {detector,openMic} from '../src/voice/handsfree.js'
import {shortcut,actionsFor} from '../src/voice/actions.js'
import {interpret} from '../src/voice/index.js'

test('silence is local, a pause ends the turn and speech is bounded at eight seconds',()=>{
  const feed=detector()
  const quiet=new Float32Array(512),voice=new Float32Array(512).fill(.04)
  for(let i=0;i<200;i++)assert.equal(feed(quiet),undefined)
  for(let i=0;i<8;i++)feed(voice)
  for(let i=0;i<21;i++)assert.equal(feed(quiet),'speech')
  const clip=feed(quiet)
  assert.ok(clip.length>512*22&&clip.length<16000*2)
  for(let i=0;i<249;i++)feed(voice)
  assert.equal(feed(voice).length,128000)
  assert.equal(feed(quiet),undefined)
})

test('menu selection, driving and replay use different action sets',async()=>{
  for(const [text,screen,key] of [['कॉलेजला चला','home','ride0'],['बाजार','choose','ride1'],['last local','home','ride2'],['show map','playing','map'],['पुढे चला','pause','close'],['फिर से','results','restart'],['stop listening','bargain','disconnect']]){
    assert.deepEqual(await interpret(text,{screen}),{action:key})
  }
  assert.equal(shortcut('college','playing'),undefined)
  assert.deepEqual(await interpret('college',{screen:'playing',negotiating:false}),{commands:['college']})
  assert.deepEqual(actionsFor('__proto__'),[])
  assert.deepEqual(await interpret('do not replay',{screen:'results'}),{commands:[],clarify:true})
})

test('stopping during the permission prompt releases late microphone tracks',async t=>{
  let grant,stopped=0,ready
  const pending=new Promise(resolve=>{ready=resolve})
  const old=globalThis.AudioContext,devices=navigator.mediaDevices
  t.after(()=>{globalThis.AudioContext=old;navigator.mediaDevices=devices})
  globalThis.AudioContext=class{
    audioWorklet={addModule:async()=>{}}
    async resume(){}
    async close(){this.state='closed'}
  }
  navigator.mediaDevices={getUserMedia:()=>new Promise(resolve=>{grant=resolve;ready()})}
  const control=new AbortController()
  const opening=openMic(control.signal,()=>{},()=>{})
  await pending
  control.abort()
  grant({getTracks:()=>[{stop:()=>stopped++}]})
  await assert.rejects(opening,{name:'AbortError'})
  assert.equal(stopped,1)
})

test('short, quieter destination answers survive the speech gate, isolated clicks do not',()=>{
  const feed=detector(),quiet=new Float32Array(512),soft=new Float32Array(512).fill(.008)
  for(let i=0;i<18;i++)assert.equal(feed(quiet),undefined)
  feed(soft)
  for(let i=0;i<24;i++)assert.equal(feed(quiet),undefined)
  feed(soft)
  assert.equal(feed(soft),'speech')
  for(let i=0;i<21;i++)feed(quiet)
  assert.ok(feed(quiet) instanceof Float32Array)
})

test('direct destination selection handles local phrasing and refuses uncertain choices',async()=>{
  const choices=[
    ['College!', 'कॉलेजला जायचंय','Bhai college le chalo','कालेज','one','१','option number 1'],
    ['Bazar','Bazaar','बाज़ार चलो।','बाजारात जायचं आहे','Bhai, bazar jaana hai','मार्केटला चला','दो','दोन','२'],
    ['Station','रेलवे स्टेशन चलो','स्टेशनवर चला','Last local','station la chala','three','तीन','३']
  ]
  for(const screen of ['home','choose'])for(const [i,examples] of choices.entries()){
    for(const text of examples)assert.deepEqual(await interpret(text,{screen}),{action:'ride'+i})
    for(const text of ['college or station','बाजार नहीं','college bazaar station','do not go to college']){
      assert.equal((await interpret(text,{screen})).clarify,true)
    }
  }
})

test('discount requests produce a counteroffer and never start driving',async()=>{
  const {Ride}=await import('../src/game/ride.js')
  const ride=new Ride(1)
  assert.equal(ride.order([]),'price')
  for(const text of ['Reduce it a little.', 'थोड़ा कम करो', 'थोडं कमी करा','kam karo','reduce it']){
    const result=await interpret(text,{screen:'bargain',negotiating:true})
    const expected=ride.deal===ride.m.min?'final':'counter'
    assert.equal(ride.order(result.commands),expected)
    assert.equal(ride.phase,'bargain')
    assert.ok(ride.deal>=ride.m.min)
  }
  assert.equal(ride.deal,ride.m.min)
})

test('destination selection preserves source words and skips the chat request',async t=>{
  const {transcribe}=await import('../src/voice/index.js')
  const service=t.mock.method(globalThis,'fetch',async(_,opts)=>{
    const request=JSON.parse(opts.body)
    assert.equal(request.kind,'listen')
    assert.equal(request.handsFree,false)
    return Response.json({text:'भैया बाज़ार चलो',lang:'hi-IN'})
  })
  const heard=await transcribe(new Float32Array(4800),new AbortController().signal,'choose')
  assert.deepEqual(await interpret(heard.text,{screen:'choose'}),{action:'ride1'})
  assert.equal(service.mock.callCount(),1)
})
