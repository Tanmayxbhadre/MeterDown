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

test('native mic rates yield aligned 16 kHz frames across callback boundaries',async()=>{
  const {frameConverter}=await import('../src/voice/handsfree.js')
  for(const rate of [16000,44100,48000]){
    const frames=[]
    const convert=frameConverter(rate,f=>frames.push(f))
    const input=new Float32Array(rate*4).fill(.125)
    for(let i=0;i<input.length;i+=512)convert(input.subarray(i,i+512))
    assert.equal(frames.length,125)
    assert.ok(frames.every(f=>f.length===512&&f.every(x=>x===.125)))
  }
})

test('a missing worklet falls back to a live microphone and releases on cancellation',async t=>{
  const old=globalThis.AudioContext,devices=navigator.mediaDevices
  t.after(()=>{globalThis.AudioContext=old;navigator.mediaDevices=devices})
  const node={connect(){},disconnect(){}}
  let stopped=false
  const track={stop(){stopped=true}}
  navigator.mediaDevices={getUserMedia:async()=>({getTracks:()=>[track],getAudioTracks:()=>[track]})}
  globalThis.AudioContext=class{
    sampleRate=48000
    audioWorklet={addModule:async()=>{throw Error('unavailable')}}
    async resume(){}
    async close(){this.state='closed'}
    createMediaStreamSource(){return {connect(){},disconnect(){}}}
    createScriptProcessor(){return node}
  }
  const control=new AbortController()
  t.after(()=>control.abort())
  const feed=detector(true)
  let clip
  await openMic(control.signal,frame=>{
    const result=feed(frame)
    if(result instanceof Float32Array)clip=result
  },assert.fail)
  for(let i=0;i<32;i++){
    const samples=new Float32Array(2048).fill(i>=6&&i<16?.006:0)
    node.onaudioprocess({inputBuffer:{getChannelData:()=>samples}})
  }
  assert.ok(clip?.some(v=>v>0))
  control.abort()
  assert.equal(stopped,true)
  assert.equal(node.onaudioprocess,null)
})

test('screen action lists are independent and never grant microphone or sharing privileges', () => {
  const screens = ['home','choose','challenge','scores','playing','bargain','pause','map','help','results']
  for (const screen of screens) {
    const original = actionsFor(screen)
    assert.ok(original.includes('disconnect'))
    assert.ok(original.includes('quiet'))
    assert.equal(original.length, new Set(original).size)
    assert.ok(!original.some(action => /share|enable|permission/i.test(action)))
    original.push('share')
    assert.ok(!actionsFor(screen).includes('share'))
  }
  assert.equal(shortcut('play again','playing'), undefined)
  assert.equal(shortcut('show map','bargain'), undefined)
  assert.deepEqual(actionsFor('unknown-screen'), [])
})

test('consecutive resampled frames retain independent sample data', async () => {
  const {frameConverter} = await import('../src/voice/handsfree.js')
  for (const rate of [16000, 48000]) {
    const output = []
    const convert = frameConverter(rate, frame => output.push(frame))
    const scale = rate / 16000
    const one = new Float32Array(512 * scale).fill(.25)
    const two = new Float32Array(512 * scale).fill(-.5)
    convert(one.subarray(0, 113))
    convert(one.subarray(113))
    convert(two)
    assert.equal(output.length, 2)
    assert.notEqual(output[0].buffer, output[1].buffer)
    assert.ok(output[0].every(value => value === .25))
    assert.ok(output[1].every(value => value === -.5))
    one.fill(0)
    assert.equal(output[0][0], .25)
  }
})
