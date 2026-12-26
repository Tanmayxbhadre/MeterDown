import {speechTurns,wantsResume,incidental,explicitRoute} from './voice/turns.js'
import {replyHistory} from './game/dialogue.js'
import {fareLine,fareLanguage,fareIntent} from './voice/fares.js'
import {detector,openMic} from './voice/handsfree.js'
import {promptFor} from './voice/prompts.js'
import {Ride,missions} from './game/ride.js'
import {replyLanguage,requestedLanguage,stopNow,backNow} from './voice/language.js'
import {say,reaction,conversation,routeReply} from './game/lines.js'
import {names,places} from './game/roads.js'
import * as voice from './voice/index.js'
import {createView} from './world/view.js'
import {homeScreen,select,icon,round,btn,choose,hud,map,results,clock} from './ui.js'

const $=id=>document.getElementById(id)
const modal=$('modal'),ui=$('ui'),draw=createView()
let ride=new Ride(),home=true,wide=false,night=true,sound=true,lang='en-IN',consent=false,ready=false
let session=0,recordTimer,toastTimer,state='',previous='',screen='',lastTick=performance.now()
let fareLang, hands=null,lastReply
let canSpeak=replyHistory()
function languageFor(text,detected){
  lang=replyLanguage(text,detected,lang)
  if(home||ride.phase==='bargain')fareLang=fareLanguage(text,detected,fareLang,lang)
  if($('language'))$('language').value=lang
}
function bargain(text){
  if(ride.phase!=='bargain'||home||modal.open)return false
  const commands=fareIntent(text)
  if(!commands)return false
  previous=text
  order(commands)
  return true
}
function respond(text,answer){
  if(!answer)return false
  previous=text
  message('chat',answer)
  update()
  return true
}
let scores=[]
try{
  const saved=JSON.parse(localStorage.getItem('md-scores')||'[]')
  if(Array.isArray(saved))scores=saved.filter(r=>[0,1,2].includes(r?.id)&&Number.isInteger(r.score)&&Number.isInteger(r.time)).slice(0,8)
}catch{}
voice.available().then(v=>ready=v)
function toast(message){
  const box=$('toast')
  clearTimeout(toastTimer)
  box.textContent=message;box.hidden=false
  toastTimer=setTimeout(()=>box.hidden=true,3000)
}
function interrupt(){
  session++
  if(hands){
    hands.turns.cancel()
    hands.detect=null
    hands.brake=false
    hands.label=hands.ready?'Listening':'Starting…'
  }
  clearTimeout(recordTimer)
  voice.cancel()
  state=''
  if($('command'))update()
}
function close(){
  if(modal.open)interrupt()
  modal.close()
  screen=''
  lastTick=performance.now()
}
function dialog(name,body,back='close'){
  interrupt()
  screen=name
  modal.innerHTML=round('close','Close',back)+(hands?btn('hands','Listening','liveMic'):'')+body
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  if(hands){showMic(hands.label);if(name!=='results')promptMenu()}
  else if(name==='choose'&&home)modal.insertAdjacentHTML('beforeend',btn('hands',icon('mic',18)+'Play by voice','secondary full'))
}
function reset(){
  close();interrupt()
  fareLang=lang;ride=new Ride();home=true;previous=''
  promptMenu()
  ui.innerHTML=homeScreen(lang,sound,night)
}
function start(id){
  close();interrupt()
  home=false;ride=new Ride(id);previous='';wide=false;canSpeak=replyHistory()
  ui.innerHTML=hud(ride,wide)
  update()
  message(ride.phase==='bargain'?'price':'intro')
}
function playback(text,language){
  lastReply={text,language}
  const button=modal.open?modal.querySelector('[data-act=repeat]'):$('repeat')
  if(button)button.hidden=false
  const note=modal.open?modal.querySelector('#audioNote'):null
  if(note)note.textContent=text
  void voice.speak(text,language,reason=>{
    if(note)note.textContent=text+' · '+reason
    else toast(reason)
    canSpeak=replyHistory()
  })
}
function message(event,override,offer){
  const bargaining=['price','proposed','counter','agreed','clarify','final','belowMinimum'].includes(event)
  const voiceLang=bargaining?(fareLang||lang):lang
  let text=override||(bargaining?fareLine(ride,event,voiceLang,offer):say(event,lang))
  if(hands&&screen==='results')text+=' '+ride.score+' '+promptFor('results',lang)
  $('words').textContent=text
  if(consent&&sound&&!modal.open){
    lastReply={text,language:voiceLang}
    if($('repeat'))$('repeat').hidden=false
  }
  if(event==='arrived'&&voice.playbackGuard())return
  if(!['jam','returned'].includes(event)&&consent&&sound&&!state&&(screen==='results'||hands?.label!=='Hearing you')&&canSpeak(text,bargaining))playback(text,voiceLang)
}
function update(){
  if(home)return
  const el=$('timer')
  el.textContent=clock(ride.time)
  el.classList.toggle('urgent',ride.time<30)
  $('fare').textContent='₹'+ride.fare
  const busy=state==='record'
  const mic=ui.querySelector('[data-act=mic]')
  mic.classList.toggle('recording',busy)
  mic.innerHTML=icon(busy?'stop':'mic',23)+'<span>'+(busy?'Send':state?'Cancel':'Talk to Raju')+'</span>'
  mic.setAttribute('aria-label',busy?'Finish recording':'Talk to Raju')
  if(hands&&!modal.open)showMic(hands.label)
  for(const button of ui.querySelectorAll?.('.turn')||[])button.disabled=ride.hold&&button.dataset.act!=='stop'
  const hint=ride.hint
  const follow=$('follow')
  if(follow){
    follow.hidden=!!(ride.leg&&!ride.hold||ride.queue.length||ride.cruise||ride.delay||ride.departing)
    follow.textContent=ride.hold?'Resume ride':ride.blocked.length?'Take detour':'Follow route'
  }
  const status={record:'Listening… Tap to send',wait:'Getting ready…',thinking:'Asking Raju…'}[state]
  $('guidance').innerHTML=status||(ride.phase==='bargain'?(ride.deal===ride.m.min?'Let’s go · ₹':'Raju asks ₹')+ride.deal:
    ride.hold?'Stopped':ride.leg?.returning?'Turning back':ride.delay?'Traffic · '+Math.ceil(ride.delay)+'s':
    !hint?'Heading to '+names[ride.m.end]:
    ride.cruise&&hint==='straight'?'Cruising':
    (ride.leg||ride.queue.length?'Then ':'Next ')+icon(hint,18)+(hint==='uturn'?'U-turn':hint))
  const transcript=$('transcript')
  transcript.textContent=previous;transcript.hidden=!previous
}
function order(commands,driverResponse){
  const phase=ride.phase,code=ride.order(commands)
  if(phase!==ride.phase||code==='counter'||code==='proposed')ui.innerHTML=hud(ride,wide)
  const turn=commands.length===1&&['straight','left','right','uturn'].includes(commands[0])?commands[0]:null
  let event=code
  if(code==='price')event='clarify'
  if(code==='final'&&commands[0]?.startsWith('offer:'))event='belowMinimum'
  let answer=turn?reaction(turn,lang):routeReply(commands,ride,lang)
  if(commands[0]==='resume'&&ride.target===ride.goal){
    answer=ride.blocked.length?reaction('detour',lang):routeReply([ride.m.end],ride,lang)
  }
  message(event,code==='go'?(driverResponse||answer):undefined,commands[0]?.startsWith('offer:')?Number(commands[0].slice(6)):undefined)
  update()
}
function pause(){
  dialog('pause',`<small>${ride.m.title}</small><h2>Ride paused</h2><p>${ride.m.goal}</p>
  <div class="row">${select(lang)}${round(sound?'sound':'mute','Driver sound','sound')}</div>
  <div class="stack">${btn('close',icon('play')+'Resume','primary')}${btn('restart','Restart ride','secondary')}${btn('help','How to play','secondary')}${btn('home','Back to station','link')}</div>`)
}
function help(){
  dialog('help',`<small>Passenger guide</small><h2>How to play</h2>
  <div class="tips">
  <p>${icon('route')}<span>Follow the yellow dots. Directions are relative to Raju’s auto. Say straight once to cruise until a turn is needed. Name a destination to follow the whole route.</span></p>
  <p>${icon('mic')}<span>Choose Play by voice or tap Talk to Raju for hands-free play. Say “pause”, “resume” or “stop listening”. Say “resume” to reach the next junction or “take a detour” to follow the route. Try “Seedha jao, phir left, then right.”</span></p>
  <p>${icon('type')}<span>Type a direction or landmark. Arrow keys or WASD steer, ↓ turns around, Space stops. Press Enter to type.</span></p>
  <p>${icon('fare')}<span>Say no to bargain, name your price or say “let’s go” to accept and drive to the first junction. Each wrong turn costs ₹5. Calling turns yourself earns bonus points.</span></p>
  </div>${btn('close','Got it','primary full')}`)
}
function input(show=true){
  $('command').classList.toggle('typing',show)
  if(show)$('input').focus()
  else $('input').blur()
}
async function command(text,detected){
  text=text.trim()
  if(!text){interrupt();return}
  interrupt()
  input(false)
  const id=session
  await dispatch(text,detected,()=>id!==session,true)
}
async function dispatch(text,detected,stale,manual=false){
  const where=voiceScreen()
  const weakReply=/^(?:fine|sure|go|गो|जा|जाओ|चला|चलो|chala|chalo|ठीक है|ठीक आहे)[.!। ]*$/i.test(text.trim())
  if(incidental(text)||(hands&&weakReply&&['playing','bargain'].includes(where))){
    if(where==='bargain'||where==='playing'){
      previous=text;update()
      if(where==='bargain'||ride.hold)toast(where==='bargain'?'Say “let’s go”, “राजू चलो” or “राजू चला” to agree.':'Still stopped. Say “resume” or tap Resume ride.')
    }
    return
  }
  languageFor(text,detected)
  const inRide=where==='playing'||where==='bargain'
  if(where==='playing'){
    const immediate=stopNow(text)?'stop':explicitRoute(text)?(ride.hold?null:ride.m.end):
      backNow(text)?'uturn':wantsResume(text)?'resume':null
    if(immediate){previous=text;order([immediate]);return}
  }
  if(bargain(text))return
  if(inRide){
    const immediate=requestedLanguage(text)?reaction('language',lang):conversation(text,ride,lang,!consent)
    if(respond(text,immediate))return
  }
  if(requestedLanguage(text)){promptMenu();return}
  const context={screen:where,handsFree:!!hands,stopped:ride.hold,lang,at:ride.here,destination:ride.m.end,negotiating:ride.phase==='bargain',fare:ride.fare,previous:home?'':previous}
  // Keep fare decisions local. A misheard destination must never revive an old offer.
  const direct=voice.local(text,context)
  if(where==='bargain'&&!direct.action){previous=text;order([]);return}
  if(where==='playing'&&ride.hold&&!direct.action){
    previous=text;message('stopped');update();return
  }
  if(where==='playing'&&hands&&!/[?]|\b(?:what|how|where|why|which)\b|कहाँ|कुठे/i.test(text)&&direct.commands?.length===1&&Object.hasOwn(places,direct.commands[0])&&
    !/\b(?:go|take|drive|to|chalo|chala|jao|raju|le chalo)\b|चल|जा|ले लो|राजू|घ्या/i.test(text)){
    previous=text;update();toast('Say “go to” and the place, or tap Follow route.');return
  }
  if(manual){state='thinking';update()}
  const result=consent?await voice.interpret(text,context):voice.local(text,context)
  if(stale())return
  if(manual){state='';update()}
  const key=result.action
  if(key==='disconnect'){
    if(hands)endHands('Voice off')
    else {consent=false;interrupt();toast('Voice off')}
  }else if(key==='quiet'||key==='unmute'){
    sound=key==='unmute'
    if(!sound)interrupt()
    if(home)ui.innerHTML=homeScreen(lang,sound,night)
    else if(screen==='pause')pause()
    else toast(sound?'Driver voice on':'Driver voice off')
  }else if(key==='night'||key==='day'){
    if(night!==(key==='night'))action('light')
  }else if(key==='recap')modal.querySelector('details').open=true
  else if(key==='begin')action('ride'+shared)
  else if(key)action(key)
  else if(inRide){
    if(!result.commands?.length){
      if(result.chatUnavailable)toast('AI reply unavailable. '+result.reason)
      if(respond(text,result.driverResponse||conversation(text,ride,lang)))return
    }
    previous=text
    if(hands&&result.commands?.length&&!direct.commands?.length){order([]);return}
    order(result.commands,result.driverResponse)
  }
  else if(where==='choose')retryChoice()
  else promptMenu()
}
async function microphone(){
  if(state==='record'){
    clearTimeout(recordTimer)
    const id=session
    state='thinking';update()
    try{const heard=await voice.finish(true);if(id===session)await command(heard.text,heard.lang)}
    catch(error){if(id===session){interrupt();toast(voice.issue(error))}}
    return
  }
  if(state){interrupt();return}
  if(!ready){
    const id=session
    ready=await voice.available()
    if(id!==session)return
  }
  if(!ready){
    dialog('offline',`<small>Local play</small><h2>Voice is offline</h2><p>${voice.offlineReason()}</p>${btn('manual','Type directions','primary full')}`)
    return
  }
  if(!consent){
    dialog('consent',`<small>Sarvam AI</small><h2>Talk to Raju?</h2><p>Hands-free listens across screens and sends speech, including nearby voices, to Sarvam in clips up to 8 seconds. Tap × to stop. It switches off after 45 seconds of inactivity or when you leave the tab. Single recording sends one clip up to 8 seconds. Directions, your previous instruction and driver replies may also be sent for interpretation and speech. MeterDown doesn’t save recordings.</p>
    <div class="stack">${btn('enableHands','Enable hands-free','primary')}${btn('allow','Record once','secondary')}${btn('manual','Keep playing locally','link')}</div>`)
    return
  }
  interrupt();input(false)
  const id=session
  state='wait';update()
  try{
    await voice.listen()
    if(id!==session)return
    state='record';update()
    recordTimer=setTimeout(microphone,8000)
  }catch(error){
    if(id===session){interrupt();toast(voice.issue(error))}
  }
}
function finish(reason){
  interrupt()
  if(ride.phase==='won'){
    scores.push({id:ride.id,score:ride.score,time:Math.floor(ride.seconds)})
    scores.sort((a,b)=>b.score-a.score||a.time-b.time);scores=scores.slice(0,8)
    try{localStorage.setItem('md-scores',JSON.stringify(scores))}catch{}
  }
  dialog('results',results(ride,reason),'home')
  message(reason)
}
async function share(challenge){
  const hosted=/^https?:$/.test(location.protocol)&&!['localhost','127.0.0.1'].includes(location.hostname)
  let text=`MeterDown • ${ride.m.title} • ${ride.score} pts in ${clock(Math.floor(ride.seconds))}. ${challenge?'Can you beat my ride?':''}`
  if(hosted)text+=' '+location.origin+'/?ride='+ride.id
  try{
    if(navigator.share)await navigator.share({title:'MeterDown',text})
    else {await navigator.clipboard.writeText(text);showCopy('Copied!')}
  }catch(e){if(e.name!=='AbortError')showCopy(text)}
}
function showCopy(text){
  let box=$('shareText')
  if(!box){box=document.createElement('p');box.id='shareText';modal.append(box)}
  box.textContent=text;box.style.userSelect='text'
}
function action(key){
  if(['left','straight','right','uturn','stop','accept','discount'].includes(key)){
    interrupt();previous='';order([key]);return
  }
  switch(key){
    case 'missions':dialog('choose',choose(),'home');break
    case 'ride0':case 'ride1':case 'ride2':start(Number(key.at(-1)));break
    case 'help':help();break
    case 'light':night=!night;ui.innerHTML=homeScreen(lang,sound,night);break
    case 'sound':
      sound=!sound
      if(!sound)interrupt()
      if(home)ui.innerHTML=homeScreen(lang,sound,night)
      else pause()
      if(home)toast(sound?'Driver voice on · Tap the mic during a ride to connect':'Driver voice off')
      break
    case 'trophy':
      dialog('scores','<small>On this device</small><h2>Leaderboard</h2>'+(scores.length?scores.map((r,i)=>`<div class="rank"><b>${i+1}</b><span>${missions[r.id].title}</span><em>${clock(r.time)}</em><b>${r.score}</b></div>`).join(''):'<p>Complete your first ride to put a score on the board.</p>')+btn('missions','Choose a ride','primary full'));break
    case 'home':reset();break
    case 'pause':pause();break
    case 'close':close();break
    case 'restart':start(ride.id);break
    case 'map':dialog('map','<small>Nava Nagar</small><h2>Street map</h2>'+map(ride)+'<p>Yellow shows the suggested route. Green shows your ride. Red marks a closure.</p>'+btn('close','Back to ride','primary full'));break
    case 'zoom':wide=!wide;ui.querySelector('aside').lastElementChild.outerHTML=round(wide?'plus':'minus',wide?'Zoom in':'Zoom out','zoom');break
    case 'type':interrupt();input(!$('command').classList.contains('typing'));break
    case 'hands':
      if(!home&&!hands){close();action('mic');break}
      if(hands){endHands('Voice off');break}
      dialog('handsConsent',`<small>Hands-free play</small><h2>Talk to Raju</h2>
      <p>Say “College”, “बाज़ार चलो” or “स्टेशनला चला”. Speak naturally and pause to send. Wait for Listening. Tap Skip audio to interrupt Raju.</p>
      <p>The mic stays active across screens. Sarvam receives detected speech (including nearby voices) in clips up to 8 seconds, commands, prior context and replies. We don’t save audio.</p>
      <p>Tap × or say “stop listening”. Voice turns off when you leave the tab or after 45 seconds without a command.</p>
      <div class="stack">${btn('enableHands','Enable microphone','primary')}${btn('preview',icon('sound',18)+'Hear Raju first','secondary')}<span id="audioNote" role="status"></span>${btn('missions','Use buttons instead','link')}</div>`)
      break
    case 'preview':
      voice.enablePlayback()
      if(voice.talking()||voice.preparing())voice.quiet()
      else playback(promptFor('choose',lang),lang)
      break
    case 'enableHands':void beginHands();break
    case 'mic':
      if(hands)endHands('Voice off')
      else if(state)void microphone()
      else {consent=false;void microphone()}
      break
    case 'allow':consent=true;close();void microphone();break
    case 'resume':interrupt();previous='';order([ride.hold?'resume':ride.m.end]);break
    case 'repeat':
      if(!lastReply||!consent)break
      if(voice.talking()||voice.preparing()){voice.quiet();break}
      interrupt();sound=true;voice.enablePlayback();playback(lastReply.text,lastReply.language);break
    case 'manual':close();input();break
    case 'share':case 'challenge':void share(key==='challenge');break
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-act]')
  if(button)action(button.dataset.act)
})
document.addEventListener('change',e=>{
  if(e.target.id==='language'){
    lang=e.target.value;fareLang=lang
    if(!home) $('words').textContent=ride.phase==='bargain'?fareLine(ride,'price',lang):say('intro',lang)
  }
})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const text=$('input').value
  $('input').value='';void command(text)
})
modal.addEventListener('cancel',e=>{
  e.preventDefault()
  if(['results','choose'].includes(screen))reset()
  else close()
})
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='BUTTON'&&e.key==='Enter')return
  if(modal.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return
  if(home){
    if(e.key==='Enter'&&e.target.tagName!=='BUTTON')action('missions')
    return
  }
  if(e.target.tagName==='INPUT'){if(e.key==='Escape')input(false);return}
  const key={arrowup:'straight',w:'straight',arrowright:'right',d:'right',arrowleft:'left',a:'left',arrowdown:'uturn',s:'uturn',' ':'stop',escape:'pause',m:'map',v:'mic',enter:'type'}[e.key.toLowerCase()]
  if(key){e.preventDefault();action(ride.hold&&key==='straight'?'resume':key)}
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    endHands()
    if(!modal.open&&!home)pause()
  }
})
window.addEventListener('pagehide',()=>endHands())
function frame(t){
  refreshHands(t)
  const dt=Math.max(0,(t-lastTick)/1000)
  lastTick=t
  if(!modal.open&&!home){
    const before=ride.time,waiting=Math.ceil(ride.delay),length=ride.path.length
    // Freeze the mission clock too while waiting for a recording or transcription.
    const waitingForSpeech=hands?.brake||state==='record'||state==='thinking'
    const event=waitingForSpeech?undefined:ride.tick(dt)
    if(event||before!==ride.time||Math.ceil(ride.delay)!==waiting||ride.path.length!==length)update()
    if(event){
      if(['won','lost'].includes(ride.phase))finish(event)
      else message(event)
    }
  }
  if(!modal.open)draw(ride,home,wide,t,Math.min(.1,dt),night)
  requestAnimationFrame(frame)
}
reset()
draw(ride,true,false,0,0)
// On phones the on-screen keyboard may resize only the visual viewport.
function keyboardOffset(){
  const viewport=window.visualViewport
  if(!viewport)return
  const offset=document.activeElement===$('input')?Math.max(0,innerHeight-viewport.height-viewport.offsetTop):0
  ui.style.bottom=offset+'px'
}
window.visualViewport?.addEventListener('resize',keyboardOffset)
window.visualViewport?.addEventListener('scroll',keyboardOffset)
document.addEventListener('focusout',()=>{ui.style.bottom='0px'})
const shared=new URLSearchParams(location.search).get('ride')
if(['0','1','2'].includes(shared))dialog('challenge','<small>Friend challenge</small><h2>'+missions[shared].title+'</h2>'+btn('ride'+shared,'Start challenge','primary full'))
requestAnimationFrame(frame)

// Hands-free sessions stay opt-in and never survive a hidden tab.
function voiceScreen(){
  return screen||(home?'home':ride.phase==='bargain'?'bargain':'playing')
}
function showMic(label){
  const button=modal.open?modal.querySelector('.liveMic'):ui.querySelector(home?'[data-act=hands]':'[data-act=mic]')
  if(!button)return
  button.classList.add('liveMic')
  button.setAttribute('aria-label',label+' · Stop listening')
  button.innerHTML=icon('mic',18)+'<span>'+label+'</span>'+icon('close',16)
}
function endHands(note){
  if(!hands)return
  hands.turns.cancel()
  hands.controller.abort()
  hands=null
  consent=false
  interrupt()
  modal.querySelector('.liveMic')?.remove()
  modal.querySelector('[data-act=repeat]')?.remove()
  if($('repeat'))$('repeat').hidden=true
  if(home)ui.innerHTML=homeScreen(lang,sound,night)
  else ui.querySelector('[data-act=mic]')?.classList.remove('liveMic')
  if(note){
    if(modal.open){
      if(screen==='choose'&&home)modal.insertAdjacentHTML('beforeend',btn('hands','Reconnect microphone','secondary full'))
      const info=document.createElement('p')
      info.textContent=note
      modal.append(info)
    }else toast(note)
  }
}
function promptMenu(){
  const text=promptFor(voiceScreen(),lang)
  if(!hands?.ready||!text)return
  if(modal.open){
    if(!modal.querySelector('#audioNote'))modal.querySelector('h2').insertAdjacentHTML('afterend','<p id="audioNote" role="status"></p>'+btn('repeat','Replay question','secondary full'))
    $('audioNote').textContent=text
  }
  lastReply={text,language:lang}
  if(sound)playback(text,lang)
  else if(modal.open)$('audioNote').textContent=text+' · Sound off'
}
async function beginHands(){
  close();interrupt()
  if(!home)input(false)
  consent=true
  voice.enablePlayback()
  const current=hands={turns:speechTurns(),controller:new AbortController(),label:'Starting…',ready:false}
  showMic(current.label)
  const fail=error=>{if(hands===current)endHands(voice.issue(error))}
  try{
    if(!await voice.available()){
      if(hands===current)endHands(voice.offlineReason())
      return
    }
    if(hands!==current)return
    await openMic(current.controller.signal,frames=>{
      if(hands!==current||!current.ready)return
      const driving=voiceScreen()==='playing'
      // Never submit a playback echo. While driving, an intentional new
      // command can still cancel a slow synthesis before playback starts.
      if((voice.playbackGuard()&&(!driving||!voice.preparing()))||(!driving&&current.turns.pending)||state||$('command')?.classList.contains('typing')){
        current.after=performance.now()+90
        current.detect=null
        return
      }
      if(performance.now()<current.after)return
      current.detect??=detector(driving)
      const clip=current.detect(frames)
      if(clip==='speech'){
        if(current.label!=='Hearing you'){
          current.turns.cancel()
          voice.cancel()
          current.brake=driving
        }
        current.label='Hearing you'
      }
      else if(clip){
        const signal=current.turns.begin()
        current.label='Thinking…'
        current.detect=null
        void handleSpeech(current,clip,signal)
      }else if(!current.turns.pending)current.label='Listening'
    },fail)
    if(hands!==current)return
    current.ready=true
    current.last=performance.now()
    current.after=current.last
    if(home&&!modal.open)action('missions')
    else if(!modal.open&&!home&&ride.phase==='bargain')message('price')
    else promptMenu()
  }catch(error){fail(error)}
}
function retryChoice(){
  const line=promptFor('retry',lang)
  const heading=modal.querySelector('h2')
  heading.textContent='1 College · 2 Bazaar · 3 Station'
  heading.style.fontSize='18px'
  if(sound)playback(line,lang)
}
async function handleSpeech(current,clip,signal){
  const id=session,where=voiceScreen()
  const stale=()=>signal.aborted||hands!==current||session!==id||voiceScreen()!==where
  try{
    const heard=await voice.transcribe(clip,signal,where)
    if(stale())return
    current.errors=0
    if(!heard.text){
      current.missed=(current.missed||0)+1
      if(current.missed>=3)endHands('No clear speech. Tap the mic to reconnect.')
      else if(where==='choose')retryChoice()
      else toast('Couldn’t hear that. Still listening…')
      return
    }
    current.missed=0
    current.last=performance.now()
    current.brake=false
    await dispatch(heard.text,heard.lang,stale)
  }catch(error){
    if(stale())return
    current.errors=(current.errors||0)+1
    const note=voice.issue(error)
    if(current.errors>=2||['minute','daily','providerLimit','limit','access','credits','format'].includes(error?.voiceIssue))endHands(note)
    else if(modal.open)modal.querySelector('h2').textContent=note
    else toast(note)
  }finally{
    if(current.turns.finish(signal)){
      current.brake=false
      current.label='Listening'
    }
  }
}
function refreshHands(t){
  if(!hands)return
  if(hands.ready&&t-hands.last>45000)return endHands('Voice off after 45 seconds without a command')
  const repeat=modal.open?modal.querySelector('[data-act=repeat]'):$('repeat')
  if(repeat&&modal.open)repeat.textContent=voice.talking()||voice.preparing()?'Skip audio':'Replay question'
  const label=voice.preparing()?'Loading audio':voice.talking()?'Raju speaking':voice.playbackGuard()?'Mic paused':$('command')?.classList.contains('typing')?'Mic paused':hands.label
  const button=modal.open?modal.querySelector('.liveMic'):ui.querySelector(home?'[data-act=hands]':'[data-act=mic]')
  if(button&&button.textContent!==label)showMic(label)
}
