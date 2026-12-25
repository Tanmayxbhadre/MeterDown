import {Ride,missions} from './game/ride.js'
import {say} from './game/lines.js'
import {names} from './game/roads.js'
import * as voice from './voice/index.js'
import {createView} from './world/view.js'
import {homeScreen,select,icon,round,btn,choose,hud,map,results,clock} from './ui.js'

const $=id=>document.getElementById(id)
const modal=$('modal'),ui=$('ui'),draw=createView()
let ride=new Ride(),home=true,wide=false,sound=true,lang='en-IN',consent=false,ready=false
let session=0,recordTimer,toastTimer,state='',previous='',repeat=0,screen='',lastTick=performance.now()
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
  clearTimeout(recordTimer)
  voice.cancel()
  state=''
  if($('command'))update()
}
function close(){
  modal.close()
  screen=''
  lastTick=performance.now()
}
function dialog(name,body,back='close'){
  interrupt()
  screen=name
  modal.innerHTML=round('close','Close',back)+body
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
function reset(){
  close();interrupt()
  ride=new Ride();home=true;previous=''
  ui.innerHTML=homeScreen(lang,sound)
}
function start(id){
  close();interrupt()
  home=false;ride=new Ride(id);previous='';wide=false
  ui.innerHTML=hud(ride,wide)
  update()
  message(ride.phase==='bargain'?'price':'intro')
}
function message(event,override){
  const offer=lang==='hi-IN'?'₹'+ride.deal+' लगेंगे। मंज़ूर?':lang==='mr-IN'?'₹'+ride.deal+' होतील. चालेल?':'₹'+ride.deal+' for the ride. Deal?'
  const text=override||(event==='price'||event==='counter'?offer:say(event,lang))
  $('words').textContent=text
  if(consent&&sound&&!state)void voice.speak(text,lang)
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
  mic.innerHTML=icon(busy?'stop':'mic',27)
  mic.setAttribute('aria-label',busy?'Finish recording':'Talk to Raju')
  const hint=ride.hint
  const status={record:'Listening… Tap to send',wait:'Getting ready…',thinking:'Asking Raju…'}[state]
  $('guidance').innerHTML=status||(ride.phase==='bargain'?'Raju asks ₹'+ride.deal:
    ride.hold?'Stopped · ↑ to resume':ride.delay?'Traffic · '+Math.ceil(ride.delay)+'s':
    !hint?'Heading to '+names[ride.m.end]:
    (ride.leg||ride.queue.length?'Then ':'Next ')+icon(hint,18)+(hint==='uturn'?'U-turn':hint))
  const transcript=$('transcript')
  transcript.textContent=previous;transcript.hidden=!previous
}
function order(commands,reply){
  const phase=ride.phase,code=ride.order(commands)
  if(phase!==ride.phase||code==='counter')ui.innerHTML=hud(ride,wide)
  message(code==='go'&&repeat++%2?'again':code,code==='go'?reply:undefined)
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
  <p>${icon('route')}<span>Follow the yellow dots. Directions are relative to Raju’s auto. Each turn moves one block.</span></p>
  <p>${icon('mic')}<span>Tap the mic to talk, then tap again to send. Try “Seedha jao, phir left, then right.”</span></p>
  <p>${icon('type')}<span>Type a direction or landmark. Arrow keys or WASD steer, ↓ turns around, Space stops. Press Enter to type.</span></p>
  <p>${icon('fare')}<span>Make an offer on rides 2 and 3. Each wrong turn costs ₹5. Calling turns yourself earns bonus points.</span></p>
  </div>${btn('close','Got it','primary full')}`)
}
function input(show=true){
  $('command').classList.toggle('typing',show)
  if(show)$('input').focus()
  else $('input').blur()
}
async function command(text){
  text=text.trim()
  if(!text){interrupt();return}
  interrupt()
  input(false)
  const id=session,context={lang,at:ride.here,destination:ride.m.end,negotiating:ride.phase==='bargain',fare:ride.fare,previous}
  previous=text
  state='thinking';update()
  try {
    const result=consent?await voice.interpret(text,context):{commands:voice.parse(text)}
    if(id===session){state='';order(result.commands,result.driverResponse)}
  }catch{if(id===session){state='';order(voice.parse(text))}}
}
async function microphone(){
  if(state==='record'){
    clearTimeout(recordTimer)
    const id=session
    state='thinking';update()
    try{const text=await voice.finish();if(id===session)await command(text)}
    catch{if(id===session){interrupt();toast('Couldn’t hear that. Try typing.');input()}}
    return
  }
  if(state){interrupt();return}
  if(!ready){
    dialog('offline',`<small>Local play</small><h2>Voice is offline</h2><p>Use the keyboard or touch controls. For Sarvam voice, configure the server key and open the game on localhost or HTTPS.</p>${btn('manual','Type directions','primary full')}`)
    return
  }
  if(!consent){
    dialog('consent',`<small>Sarvam AI</small><h2>Talk to Raju?</h2><p>After you tap the mic, up to 8 seconds of audio go to Sarvam. Directions, your previous instruction and driver replies may also be sent for interpretation and speech. MeterDown doesn’t save recordings.</p>
    <div class="stack">${btn('allow','Allow and record','primary')}${btn('manual','Keep playing locally','link')}</div>`)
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
  }catch{
    if(id===session){interrupt();toast('Mic unavailable. Check permission or type instead.');input()}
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
  if(['left','straight','right','uturn','stop','accept'].includes(key)){
    interrupt();previous='';order([key]);return
  }
  switch(key){
    case 'missions':dialog('choose',choose(),'home');break
    case 'ride0':case 'ride1':case 'ride2':start(Number(key.at(-1)));break
    case 'help':help();break
    case 'sound':
      sound=!sound
      if(!sound)interrupt()
      if(home)ui.innerHTML=homeScreen(lang,sound)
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
    case 'bargain':case 'type':interrupt();input(!$('command').classList.contains('typing'));break
    case 'mic':void microphone();break
    case 'allow':consent=true;close();void microphone();break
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
    lang=e.target.value
    if(!home) $('words').textContent=say(ride.phase==='bargain'?'price':'intro',lang)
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
  if(modal.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return
  if(home){
    if(e.key==='Enter'&&e.target.tagName!=='BUTTON')action('missions')
    return
  }
  if(e.target.tagName==='INPUT'){if(e.key==='Escape')input(false);return}
  const key={arrowup:'straight',w:'straight',arrowright:'right',d:'right',arrowleft:'left',a:'left',arrowdown:'uturn',s:'uturn',' ':'stop',escape:'pause',m:'map',v:'mic',enter:'type'}[e.key.toLowerCase()]
  if(key){e.preventDefault();action(key)}
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!modal.open&&!home)pause()
})
function frame(t){
  const dt=Math.max(0,(t-lastTick)/1000)
  lastTick=t
  if(!modal.open&&!home){
    const before=ride.time,waiting=Math.ceil(ride.delay),length=ride.path.length
    const event=ride.tick(dt)
    if(event||before!==ride.time||Math.ceil(ride.delay)!==waiting||ride.path.length!==length)update()
    if(event){
      if(['won','lost'].includes(ride.phase))finish(event)
      else message(event)
    }
  }
  if(!modal.open)draw(ride,home,wide,t,Math.min(.1,dt))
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
