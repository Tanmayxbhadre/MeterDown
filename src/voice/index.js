import {fareIntent} from './fares.js'
import {stopNow,backNow} from './language.js'
import {actionsFor,shortcut,choosing} from './actions.js'
import { parse, validCommands } from './commands.js'
export { parse }

let capability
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
  if (res.status===429)throw new Error("Voice limit reached. Try typing.")
  if (!res.ok) throw new Error('Voice unavailable. Try typing.')
  return res.json()
}

export async function available() {
  if (!['https:', 'http:'].includes(globalThis.location?.protocol)) return false
  if (!capability) {
    capability = request(null, new AbortController().signal)
      .then(data => {if(!data.available)capability=null; return data.available === true})
      .catch(() => { capability = null; return false })
  }
  return capability
}

export function local(text, context) {
  const action=shortcut(text,context.screen)
  if(action===null)return {commands:[],clarify:true}
  if(action)return {action}
  if(context.screen&&!['playing','bargain'].includes(context.screen))return {commands:[]}
  if(context.negotiating){
    const fare=fareIntent(text)
    if(fare)return {commands:fare}
  }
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
    if(actionsFor(context.screen).includes(data.action))return {action:data.action}
    return validCommands(data.commands, context.negotiating) && (data.commands.length || !fallback.commands.length) ? data : fallback
  }).catch(() => {
    active.throwIfAborted()
    return fallback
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
  if (samples.length < 2400) throw new Error('Please speak a little longer.')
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
  if (!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder || !globalThis.OfflineAudioContext)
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
  if (!blob?.size) throw new Error('No speech captured. Try again.')
  const pcm = await toPCM(blob)
  signal.throwIfAborted()
  const heard = await request({ kind: 'listen', pcm }, signal)
  signal.throwIfAborted()
  return withLanguage?heard:heard.text
}

export function transcribe(samples,signal,screen){
  return request({kind:'listen',handsFree:!choosing(screen),pcm:encode(samples)},signal)
}
export function talking(){return !!speaking?.source}
export function enablePlayback() {
  try {
    speaker ??= new AudioContext()
    if (speaker.state === 'suspended') speaker.resume().catch(() => {})
  } catch { /* Captions remain available when audio is unsupported. */ }
}

export function quiet() {
  speaking?.controller.abort()
  speaking?.source?.stop()
  speaking = null
}

export async function speak(text, lang) {
  if (!text || listening || recorder || text.length > 160) return
  const id = lang + ':' + text
  if (speaking?.id === id) return
  quiet()
  enablePlayback()
  if (!speaker) return
  const controller = new AbortController()
  const signal = controller.signal
  speaking = { id, controller }
  try {
    if (!(await available()) || signal.aborted || speaker.state !== 'running') return
    let wav = voices.get(id)
    if (!wav) {
      const result = await request({ kind: 'speak', text, lang }, signal)
      if (signal.aborted) return
      wav = result.wav
      if (voices.size >= 12) voices.delete(voices.keys().next().value)
      voices.set(id, wav)
    }
    const bytes = Uint8Array.from(atob(wav), ch => ch.charCodeAt(0))
    const audio = await speaker.decodeAudioData(bytes.buffer)
    if (signal.aborted) return
    const source = speaker.createBufferSource()
    source.buffer = audio
    source.connect(speaker.destination)
    source.onended = () => { if (speaking?.source === source) speaking = null }
    source.start()
    speaking.source = source
  } catch { /* A lost voice reply should never interrupt driving. */ }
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
