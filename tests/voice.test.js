import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { Readable } from 'node:stream'
import voice from '../api/voice.js'
import { parse, available, interpret, cancel, listen, finish, speak } from '../src/voice/index.js'
import { validCommands, places } from '../src/voice/commands.js'
import { places as map, plan } from '../src/game/roads.js'

const context = { at: 'station', destination: 'college', lang: 'en-IN', negotiating: false, fare: 90, previous: '' }
const local = 'http://127.0.0.1:4173'

test('offline routing handles short commands, landmarks, bargaining and mixed scripts', () => {
  assert.deepEqual(Object.keys(map).sort(), [...places].sort())
  const cases = [
    ['Go straight. Turn left, then take a right.', ['straight','left','right']],
    ['Take the second left', ['second-left']],
    ['Turn left after the temple, then right', ['temple','left','right']],
    ['U-turn, then slow down.', ['uturn','slow']],
    ['Stop near the hospital', ['hospital']],
    ['Bhai seedha jao, mandir ke baad left lena aur chai ki tapri ke saamne rokna.', ['temple','left','chai']],
    ['मंदिर के बाद राइट लेना।', ['temple','right']],
    ['पुढच्या चौकात डावीकडे वळा.', ['left']],
    ['दुसऱ्या चौकात उजवीकडे वळा', ['second-right']],
    ['भाई १०० में चलो', ['offer:100']],
    ['चलो ठीक है', ['accept']],
    ['Bhai thoda jaldi chalo', ['fast']],
    ['Don’t turn right', []],
    ['left or right?', []],
    ['bright sunlight', []],
    ['offer:0000', []],
    ['left '.repeat(9), []],
  ]
  for (const [text, result] of cases) assert.deepEqual(parse(text), result, text)
  assert.deepEqual(plan(map.station, 0, [], parse('straight, left, right')), [9,1,2])
})

test('server command protocol rejects invalid moves and out-of-phase offers', () => {
  for (const commands of [['market','__proto__'], ['offer:90'], [null], [{}], 'left', new Array(9).fill('fast')]) {
    assert.equal(validCommands(commands, false), false)
  }
  for (const commands of [['uturn'], ['offer:1000'], ['offer:0'], ['offer:75','accept']])
    assert.equal(validCommands(commands, true), false)
  assert.equal(validCommands(['offer:99'], true), true)
})

test('offline play uses no network and respects the current game state', async t => {
  const network = t.mock.method(globalThis, 'fetch', () => { throw Error('Network not expected') })
  assert.equal(await available(), false)
  assert.deepEqual(await interpret('College chalo', context), { commands: ['college'] })
  assert.deepEqual(await interpret('offer:120', context), { commands: [] })
  assert.equal(network.mock.callCount(), 0)
})

async function send(body, headers = {}, method = 'POST', stream = false, handler = voice) {
  const req = Readable.from([Buffer.from(JSON.stringify(body))])
  Object.assign(req, {
    method, socket: { remoteAddress: '127.0.0.1' },
    headers: { origin: local, host: '127.0.0.1:4173', 'content-type': 'application/json', ...headers },
  })
  if (!stream) req.body = body
  const res = Object.assign(new EventEmitter(), {
    headers: {},
    setHeader(name, value) { this.headers[name] = value },
    end(data) { this.body = JSON.parse(data) },
  })
  await handler(req,res)
  assert.equal(res.headers['Cache-Control'], 'no-store')
  assert.equal(JSON.stringify(res.body).includes('mock-private-value'), false)
  return { status: res.statusCode, body: res.body }
}

test('Sarvam proxy with mocked provider, no live credentials or microphone', async t => {
  const key = process.env.SARVAM_API_KEY
  delete process.env.SARVAM_API_KEY
  t.after(() => { if (key === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = key })
  let reply
  const network = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.headers['api-subscription-key'], 'mock-private-value')
    assert.equal(init.redirect, 'error')
    return Response.json(reply)
  })
  const body = { kind: 'interpret', text: 'Take the next left.', context }
  const status = () => send({}, {}, 'GET')
  assert.equal((await status()).body.available, false)
  assert.equal((await send(body)).status, 503)
  process.env.SARVAM_API_KEY = 'mock-private-value'
  assert.equal((await status()).body.available, true)
  assert.equal((await send(body, { origin: 'https://unrelated.example' })).status, 403)
  assert.equal((await send(body, { 'content-type': 'text/plain' })).status, 415)
  assert.equal((await send(body, { 'content-length': 9999999 })).status, 413)
  assert.equal((await send({ ...body, context: { ...context, at: '__proto__' } })).status, 400)
  assert.equal((await send({ kind: 'listen', pcm: Buffer.alloc(256002).toString('base64') })).status, 400)
  assert.equal(network.mock.callCount(), 0)

  const chat = data => ({ choices: [{ message: { content: JSON.stringify(data) } }] })
  const answer = { commands: ['left'], driverResponse: 'Left it is!' }
  reply = chat(answer)
  assert.deepEqual(await send(body, {}, 'POST', true), { status: 200, body: answer })
  const [url, options] = network.mock.calls.at(-1).arguments
  assert.equal(url,'https://api.sarvam.ai/v2/chat/completions')
  assert.equal(JSON.parse(options.body).model,'sarvam-105b-conversations')
  reply = chat({ commands: ['left','win'] })
  assert.equal((await send(body)).status, 502)
  reply = chat({ commands: ['left'], driverResponse: '<img src=x>', score: 9999 })
  assert.deepEqual((await send(body)).body, { commands: ['left'] })
  reply = { transcript: 'बाजार चलो' }
  assert.deepEqual((await send({ kind: 'listen', pcm: Buffer.alloc(256000).toString('base64') })).body, { text: 'बाजार चलो' })
  const [stt, audio] = network.mock.calls.at(-1).arguments
  assert.equal(stt,'https://api.sarvam.ai/speech-to-text')
  assert.equal(audio.body.get('model'), 'saaras:v4')
  const wav = Buffer.from(await audio.body.get('file').arrayBuffer())
  assert.equal(wav.readUInt32LE(24), 16000)
  assert.equal(wav.readUInt32LE(40), 256000)
  assert.equal(wav.length, 256044)
  reply = { audios: ['UklGRmock'] }
  assert.deepEqual((await send({ kind: 'speak', lang: 'mr-IN', text: 'चला!' })).body, { wav:'UklGRmock' })
  const [tts, speech] = network.mock.calls.at(-1).arguments
  assert.equal(tts,'https://api.sarvam.ai/text-to-speech')
  assert.equal(JSON.parse(speech.body).model, 'bulbul:v3')
  assert.equal(JSON.parse(speech.body).language_code, 'mr-IN')
  assert.equal((await status()).body.remaining, 235)
  network.mock.mockImplementation(async () => { throw Error('mock-private-value') })
  assert.equal((await send(body)).status, 502)
  for (let i = 0; i < 18; i++) await send(body)
  assert.equal((await send(body)).status, 429)
  assert.equal(network.mock.callCount(), 24)
})

test('browser requests coalesce, interrupted navigation cancels and microphone tracks stop', async t => {
  globalThis.location = new URL(local)
  let stops = 0
  navigator.mediaDevices = { getUserMedia: async () => ({
    getTracks: () => [{ stop: () => stops++ }],
  }) }
  globalThis.MediaRecorder = class {
    start() { this.state = 'recording' }
    stop() {
      this.state = 'inactive'
      this.ondataavailable({ data: new Blob(['mock']) })
      queueMicrotask(() => this.onstop())
    }
  }
  globalThis.OfflineAudioContext = class {
    async decodeAudioData() { return { getChannelData: () => new Float32Array(16000 * 9) } }
  }
  t.after(() => {
    cancel()
    delete globalThis.location
    delete navigator.mediaDevices
    delete globalThis.MediaRecorder
    delete globalThis.OfflineAudioContext
  })
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    if (!init.body) return Response.json({ available:true })
    const data = JSON.parse(init.body)
    requests.push(data)
    if (data.kind === 'listen') return Response.json({ text:'Go ahead' })
    if (data.text === 'Keep driving') return new Promise((resolve,reject) => {
      init.signal.addEventListener('abort', () => reject(init.signal.reason))
    })
    return Response.json({ commands: ['right'] })
  })
  const pair = await Promise.all([interpret('next turn please', context), interpret('next turn please', context)])
  assert.deepEqual(pair, [{ commands:['right'] }, { commands:['right'] }])
  assert.equal(requests.length, 1)
  const pending = interpret('Keep driving', context)
  await new Promise(resolve => setImmediate(resolve))
  cancel()
  await assert.rejects(pending, { name:'AbortError' })
  await listen()
  cancel()
  await assert.rejects(finish())
  assert.ok(stops > 0)
  assert.equal(requests.length, 2)
  await listen()
  assert.equal(await finish(), 'Go ahead')
  assert.equal(Buffer.from(requests.at(-1).pcm,'base64').length, 256000)
})

test('shortcuts supersede pending commands and repeated driver replies reuse audio', async t => {
  globalThis.location = new URL(local)
  let started = 0, stopped = 0
  globalThis.AudioContext = class {
    state = 'running'
    async decodeAudioData() { return {} }
    createBufferSource() {
      return { connect() {}, start() { started++ }, stop() { stopped++ } }
    }
  }
  t.after(() => {
    cancel()
    delete globalThis.location
    delete globalThis.AudioContext
  })
  let calls = 0
  t.mock.method(globalThis, 'fetch', async (_, init) => {
    if (!init.body) return Response.json({ available:true })
    calls++
    return Response.json({ wav: 'UklGRg==' })
  })
  const first = interpret('Take the next left', context)
  assert.deepEqual(await interpret('stop', context), { commands:['stop'] })
  await assert.rejects(first, { name:'AbortError' })
  await speak('Here we go!', 'en-IN')
  cancel()
  await speak('Here we go!', 'en-IN')
  assert.equal(calls, 1)
  assert.equal(started, 2)
  assert.equal(stopped, 1)
})

test('speech metadata follows each turn and menu actions are scoped to the active screen', async t=>{
  const key=process.env.SARVAM_API_KEY
  process.env.SARVAM_API_KEY='mock-private-value'
  t.after(()=>{if(key===undefined)delete process.env.SARVAM_API_KEY;else process.env.SARVAM_API_KEY=key})
  const proxy=(await import('../api/voice.js?menus')).default
  let reply={transcript:'कॉलेजला चला',language_code:'mr-IN'}
  const service=t.mock.method(globalThis,'fetch',async()=>Response.json(reply))
  const req={kind:'interpret',text:'कॉलेजला चला',context:{...context,screen:'home'}}
  const heard=await send({kind:'listen',handsFree:true,pcm:Buffer.alloc(4800).toString('base64')},{},'POST',false,proxy)
  assert.equal(heard.body.lang,'mr-IN')
  assert.equal(service.mock.calls[0].arguments[1].body.get('mode'),'codemix')
  for(const [action,status] of [['ride0',200],['share',502],['allow',502],['pause',502],['__proto__',502]]){
    reply={choices:[{message:{content:JSON.stringify({action})}}]}
    const result=await send(req,{},'POST',false,proxy)
    assert.equal(result.status,status)
    if(status===200)assert.deepEqual(result.body,{action})
  }
})
