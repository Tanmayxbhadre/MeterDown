import {incidental} from './turns.js'
import {fareIntent} from './fares.js'
import {stopNow,backNow} from './language.js'
import {actionsFor,shortcut,choosing} from './actions.js'
import { parse, validCommands } from './commands.js'
export { parse }

const issues={
  access:'Sarvam rejected access. Check the server key and model permissions.',
  credits:'Sarvam credits unavailable. Check the account balance.',
  limit:'Voice request limited. Try again later or use buttons.',
  minute:'MeterDown’s minute limit reached.',
  daily:'MeterDown’s daily limit reached.',
  providerLimit:'Sarvam rate limit reached. Try later.',
  playback:'Audio playback failed. Tap replay or read the caption.',
  format:'Sarvam rejected the request format.',
  provider:'Sarvam speech service unavailable. Try again later.',
  connection:'Cannot reach the speech service. Check the connection.',
  timeout:'Speech request timed out. Try again.',
  silence:'No clear speech. Try a longer phrase.',
  NotAllowedError:'Allow microphone access in site settings and reconnect.',
  NotFoundError:'No microphone found. Connect a microphone and retry.',
  NotReadableError:'Microphone busy. Close other recording apps and retry.',
  'secure-mic':'Open the game on HTTPS or localhost for microphone access.',
  'mic-ended':'Microphone disconnected. Reconnect to continue.',
  'mic-stalled':'No microphone audio received. Try Record once.',
  unavailable:'Speech recognition unavailable. Try again or use buttons.'
}
export function issue(error){
  if(error?.retry)return issues[error.voiceIssue]+' Retry in '+error.retry+'s.'
  if(error?.name==='TimeoutError')return issues.timeout
  const key=error?.voiceIssue||error?.name
  return Object.hasOwn(issues,key)?issues[key]:Object.hasOwn(issues,error?.message)?issues[error.message]:issues.unavailable
}
function failure(code){
  return Object.assign(new Error(issues[code]),{voiceIssue:code})
}
let capability
let offline='Voice needs HTTPS or localhost. Open the game through its server.'
export function offlineReason(){return offline}
let session = new AbortController()
let turn, listening, recorder, speaking, speaker
const voices = new Map()

async function request(payload, signal) {
  const options = payload ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  } : {}
  const res = await fetch('/api/voice', {
    ...options, cache: 'no-store', redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(payload ? 9500 : 3000)]),
  })
  if(res.status===422&&payload?.kind==='listen'&&'handsFree' in payload)return {text:''}
  if(res.status===422&&payload?.kind==='listen')throw failure('silence')
  if(!res.ok){
    const body=await res.json().catch(()=>({}))
    const code=Object.hasOwn(issues,body?.error)?body.error:'unavailable'
    const error=failure(res.status===429&&!['minute','daily','providerLimit'].includes(code)?'limit':code)
    if(Number.isInteger(body?.retry)&&body.retry>0)error.retry=body.retry
    throw error
  }
  return res.json()
}

export async function available() {
  if (!['https:', 'http:'].includes(globalThis.location?.protocol)) return false
  if (!capability) {
    capability = request(null, new AbortController().signal)
      .then(data => {
        if(data.available===true)return true
        capability=null
        offline=data.remaining===0?'Daily voice limit reached. Use buttons or typing.':'Voice is offline. Check the server’s Sarvam key.'
        return false
      })
      .catch(() => {
        capability=null
        offline='Cannot reach the voice server. Check your connection and retry.'
        return false
      })
  }
  return capability
}

export function local(text, context) {
  if(context.handsFree&&incidental(text))return {commands:[],clarify:true}
  const action=shortcut(text,context.screen)
  if(action===null)return {commands:[],clarify:true}
  if(action)return {action}
  if(context.screen&&!['playing','bargain'].includes(context.screen))return {commands:[]}
  if(context.negotiating){
    const fare=fareIntent(text)
    return fare?{commands:fare}:{commands:[],clarify:true}
  }
  if(context.stopped&&!stopNow(text))return {commands:[],clarify:true}
  if(!context.negotiating&&backNow(text))return {commands:['uturn']}
  const commands = !context.negotiating&&stopNow(text)?['stop']:parse(text)
  return { commands: validCommands(commands, context.negotiating) ? commands : [] }
}

export async function interpret(text, context) {
  const payload = { kind: 'interpret', text, context }
  const id = JSON.stringify(payload)
  if (turn?.id === id) return turn.promise
  turn?.controller.abort()
  turn = null
  if (typeof text !== 'string' || !text.trim() || text.length > 300) return { commands: [] }
  const fallback = local(text, context)
  // A question mentioning a landmark must not become a trip there on network failure.
  const question = /\b(?:what|where|when|who|why|how|which|tell me|do you|is there)\b|क्या|काय|कहाँ|कुठे|किती|कितना|कौन|कोण|क्यों|कसा|कैसे/i.test(text)
  if(context.screen==='playing' && question && !fallback.action && !stopNow(text) && !backNow(text))fallback.commands=[]
  if(context.screen==='playing' && fallback.commands?.length &&
    !/\b(?:if|unless|instead|avoid|except|without|until|is|where|why|how|can i)\b|अगर|जर |कहाँ|कुठे|किती|कितना/i.test(text))return fallback
  if(fallback.action||fallback.clarify||(context.negotiating&&fareIntent(text)))return fallback
  // Direct controls stay responsive and cost no chat tokens.
  if ((!context.negotiating&&(stopNow(text)||backNow(text)))||fallback.commands[0]==='discount'||(fallback.commands.length && !/\s/.test(text.trim()))) return fallback
  const controller = new AbortController()
  const active = controller.signal
  const promise = available().then(async enabled => {
    active.throwIfAborted()
    if (!enabled) return fallback
    const data = await request(payload, active)
    active.throwIfAborted()
    // No model inference may agree to a fare or drive from a question.
    if(context.negotiating||question||context.stopped){
      return {commands:[],driverResponse:context.negotiating?undefined:data.driverResponse}
    }
    if(actionsFor(context.screen).includes(data.action))return {action:data.action}
    if(!validCommands(data.commands, context.negotiating))return fallback
    if(data.commands.length||data.driverResponse)return data
    return fallback
  }).catch(error => {
    active.throwIfAborted()
    return context.screen && !fallback.commands.length ? {...fallback,chatUnavailable:true,reason:issue(error)} : fallback
  }).finally(() => {
    if (turn?.controller === controller) turn = null
  })
  turn = { id, controller, promise }
  return promise
}

// Decode the browser's native recorder format locally and resample before upload.
async function toPCM(blob) {
  const decoder = new OfflineAudioContext(1, 1, 16000)
  const audio = await decoder.decodeAudioData(await blob.arrayBuffer())
  const samples = audio.getChannelData(0).subarray(0, 8 * 16000)
  if (samples.length < 2400) throw failure('silence')
  return encode(samples)
}

function encode(samples){
  const bytes = new Uint8Array(samples.length * 2)
  const view = new DataView(bytes.buffer)
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true)
  }
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return btoa(binary)
}

function release(stream) {
  for (const track of stream.getTracks()) track.stop()
}

function record(stream) {
  const source = new MediaRecorder(stream)
  const chunks = []
  let timer, discard = false, stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    try {
      if (source.state !== 'inactive') source.stop()
    } finally {
      release(stream)
    }
  }
  const result = new Promise(resolve => {
    source.ondataavailable = e => { if (!discard) chunks.push(e.data) }
    source.onstop = () => {
      stop()
      resolve(discard ? null : new Blob(chunks, { type: source.mimeType }))
    }
    source.onerror = () => { stop(); resolve(null) }
  })
  source.start()
  timer = setTimeout(stop, 8000)
  return { result, stop, cancel() { discard = true; chunks.length = 0; stop() } }
}

// Only invoke this from the player's microphone control, after the consent screen.
export async function listen() {
  if (listening || recorder) return
  cancel()
  const signal = session.signal
  if (!navigator.mediaDevices?.getUserMedia)throw failure('secure-mic')
  if (!globalThis.MediaRecorder || !globalThis.OfflineAudioContext)
    throw new Error('Microphone requires HTTPS or localhost and a compatible browser.')
  listening = signal
  try {
    enablePlayback()
    if (!(await available())) throw new Error('Sarvam voice is offline. Try typing.')
    signal.throwIfAborted()
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true } })
    try {
      signal.throwIfAborted()
      recorder = record(stream)
    } catch (err) {
      release(stream)
      throw err
    }
  } finally {
    if (listening === signal) listening = null
  }
}

export async function finish(withLanguage=false) {
  if (!recorder) throw new Error('Tap the microphone to start.')
  const clip = recorder
  recorder = null
  const signal = session.signal
  clip.stop()
  const blob = await clip.result
  signal.throwIfAborted()
  if (!blob?.size) throw failure('silence')
  const pcm = await toPCM(blob)
  signal.throwIfAborted()
  const heard = await request({ kind: 'listen', screen:'ride', pcm }, signal)
  signal.throwIfAborted()
  return withLanguage?heard:heard.text
}

export function transcribe(samples,signal,screen){
  return request({kind:'listen',screen,handsFree:!choosing(screen),pcm:encode(samples)},signal)
}
let echoUntil=0
export function talking(){return !!speaking?.source}
export function preparing(){return !!speaking&&!speaking.source}
export function playbackGuard(){return !!speaking||performance.now()<echoUntil}
export function enablePlayback() {
  try {
    speaker ??= new AudioContext()
    if (speaker.state === 'suspended') speaker.resume().catch(() => {})
  } catch { /* Captions remain available when audio is unsupported. */ }
}

export function quiet() {
  speaking?.controller.abort()
  if(speaking?.source){clearTimeout(speaking.timer);echoUntil=performance.now()+350;speaking.source.stop()}
  speaking = null
}

export async function speak(text, lang, onFailure=()=>{}) {
  if (!text || listening || recorder || text.length > 160) return
  const id = lang + ':' + text
  if (speaking?.id === id) return
  quiet()
  enablePlayback()
  if (!speaker) return onFailure(issues.playback)
  const controller = new AbortController()
  const signal = controller.signal
  speaking = { id, controller }
  try {
    if (!(await available()))throw failure('unavailable')
    if(signal.aborted)return
    if(speaker.state!=='running'){
      await Promise.race([speaker.resume(),new Promise((_,reject)=>setTimeout(()=>reject(failure('playback')),1500))])
      if(signal.aborted)return
      if(speaker.state!=='running')throw failure('playback')
    }
    let wav = voices.get(id)
    if (!wav) {
      const result = await request({ kind: 'speak', text, lang }, signal)
      if (signal.aborted) return
      wav = result.wav
    }
    const bytes = Uint8Array.from(atob(wav), ch => ch.charCodeAt(0))
    const audio = await speaker.decodeAudioData(bytes.buffer)
    if (signal.aborted) return
    if(!voices.has(id)){
      if(voices.size>=12)voices.delete(voices.keys().next().value)
      voices.set(id,wav)
    }
    const source = speaker.createBufferSource()
    source.buffer = audio
    source.connect(speaker.destination)
    source.onended = () => {
      if(speaking?.source===source){
        clearTimeout(speaking.timer)
        echoUntil=performance.now()+350
        speaking=null
      }
    }
    source.start()
    speaking.source = source
    if(Number.isFinite(audio.duration))speaking.timer=setTimeout(()=>{
      if(speaking?.source===source){quiet();onFailure(issues.playback)}
    },audio.duration*1000+1500)
  } catch(error) {
    if(!signal.aborted)onFailure(error.voiceIssue||error.name==='TimeoutError'?issue(error):issues.playback)
  }
  finally {
    if (speaking?.controller === controller && !speaking.source) speaking = null
  }
}

export function cancel() {
  session.abort()
  session = new AbortController()
  turn?.controller.abort()
  turn = null
  listening = null
  recorder?.cancel()
  recorder = null
  quiet()
}

globalThis.addEventListener?.('pagehide', cancel)
globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) cancel() })
