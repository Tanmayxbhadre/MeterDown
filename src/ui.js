import {
  Sun,Moon,Trophy,Languages,Volume2,VolumeX,CircleHelp,ArrowUp,CornerUpLeft,CornerUpRight,
  RotateCcw,Mic,Keyboard,Pause,MapPin,Timer,X,ArrowRight,Send,Map,Check,Flag,
  Share2,Users,GraduationCap,ShoppingBasket,TrainFront,Minus,Plus,Square,HandCoins,
  Clock3,Star,Route,Gauge,ChevronDown,Play,Ticket,Octagon,ChevronRight
} from 'lucide'
import {missions} from './game/ride.js'
import {places,names,xy,side,endpoints} from './game/roads.js'
export const icons={sun:Sun,moon:Moon,trophy:Trophy,lang:Languages,sound:Volume2,mute:VolumeX,help:CircleHelp,straight:ArrowUp,left:CornerUpLeft,right:CornerUpRight,uturn:RotateCcw,mic:Mic,type:Keyboard,pause:Pause,pin:MapPin,time:Timer,close:X,arrow:ArrowRight,send:Send,map:Map,yes:Check,flag:Flag,share:Share2,friends:Users,college:GraduationCap,market:ShoppingBasket,station:TrainFront,minus:Minus,plus:Plus,stop:Square,fare:HandCoins,clock:Clock3,star:Star,route:Route,gauge:Gauge,down:ChevronDown,play:Play,ticket:Ticket,octagon:Octagon,next:ChevronRight}
export function icon(key,size=22){
  const body=icons[key].map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
}
export const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export const btn=(action,content,cls='',label='')=>`<button type="button" data-act="${action}" class="${cls}" ${label?'title="'+label+'" aria-label="'+label+'"':''}>${content}</button>`
export const round=(key,label,action=key)=>btn(action,icon(key),'round',label)
const languages={'en-IN':'English','mr-IN':'मराठी','hi-IN':'हिन्दी'}
export const select=lang=>`<label class="select">${icon('lang',20)}<select aria-label="Driver language" id="language">${Object.entries(languages).map(([k,l])=>`<option value="${k}" ${k===lang?'selected':''}>${l}</option>`).join('')}</select>${icon('down',16)}</label>`
export function homeScreen(lang,sound,night){
  return `<header class="homeNav">
    <div class="location">${icon('pin',19)} Nava Nagar <span>/</span> Station Chowk</div>
    <nav>${select(lang)}${round('help','How to play')}${round(night?'sun':'moon',night?'Switch to day':'Switch to night','light')}${round('trophy','Leaderboard')}${round(sound?'sound':'mute','Driver sound','sound')}</nav>
  </header>
  <div class="titleScreen">
    <h1 aria-label="MeterDown"><span>Meter</span><b>Down</b></h1>
    <p>Your voice. Indian streets.<br>One confused auto driver.</p>
    <div class="launch">${btn('hands',icon('mic',21)+'Play by voice'+icon('arrow',24),'cta')}
    ${btn('missions',icon('play',18)+'Start ride','help')}</div>
  </div>`
}
export function choose(){
  return '<small>From Nava Nagar</small><h2>Choose your ride</h2><div class="missions">'+missions.map((m,i)=>btn('ride'+i,`
   <span class="stamp">${icon(m.end,28)}</span>
   <span><b>${i+1}. ${m.title}</b><em>${names[m.start]} → ${names[m.end]}</em>
   <em class="missionGoal">${m.goal}</em><span class="stats">${m.level} · ${clock(m.limit)} · ₹${m.budget}</span></span>${icon('next')}`,'mission m'+i)).join('')+'</div><p>Earn 5,000 base points per ride, plus time and fare bonuses.</p>'
}
const control=(cmd,label)=>btn(cmd,icon(cmd,21)+'<span>'+label+'</span>','turn',label)
export function hud(ride,wide){
  const m=ride.m
  return `<header><section class="hud">
    <div class="dest">${icon(m.end,26)}<div><small>Destination</small>${names[m.end]}</div></div>
    <div><small>Time left</small><strong id="timer"></strong></div>
    <div><small>Fare</small><strong id="fare"></strong><span class="budget"> / ₹${m.budget}</span></div></section>
    <nav>${round('pause','Pause game')}</nav></header>
    <aside>${round('map','Street map')}${round(wide?'plus':'minus',wide?'Zoom in':'Zoom out','zoom')}</aside>
    <section class="console">
    <div class="caption"><div class="driver"><svg width="40" height="40" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="24" fill="#ffbd38"/><path fill="#ba743d" d="M8 42Q24 24 40 42Q24 54 8 42"/>
    <path fill="#e69453" d="M11 17Q21 3 37 17L35 31Q24 45 13 31Z"/>
    <path fill="#29202b" d="M11 25Q1 6 19 6Q38 0 38 15L36 25L33 16Q19 19 15 15ZM24 27Q15 25 15 33L24 30L33 33Q33 25 24 27"/>
    <path fill="#191c32" d="M12 19H36L34 24Q28 29 25 21H23Q21 29 14 24Z"/>
    <path d="M21 33Q24 36 27 33" stroke="#fff5d2" stroke-width="1.6" fill="none"/></svg>Raju</div><div id="words" aria-live="polite"></div><button type="button" data-act="repeat" id="repeat" aria-label="Skip or replay Raju’s reply" hidden>${icon('sound',17)}</button></div>
    ${ride.phase==='drive'?'<button type="button" id="follow" data-act="resume" hidden>Follow route</button>':''}
    <div id="transcript" hidden></div>
    <div id="command" class="command">
    ${btn('type',icon('type'),'key','Type directions')}
    <form id="typed"><input id="input" maxlength="300" placeholder="${ride.phase==='bargain'?'Say no, yes or name a fare':'Try “straight” or “college”'}" aria-label="Command" autocomplete="off" required><button aria-label="Send">${icon('send',20)}</button></form>
    <div id="guidance"></div>
    ${btn('mic',icon('mic',28)+'Talk to Raju','mic','Talk to Raju')}</div>
    <div class="controls">${ride.phase==='bargain'?(ride.deal===ride.m.min?btn('missions','Other rides','offer'):btn('discount',icon('fare')+'Ask for less','offer'))+btn('accept','Ride for ₹'+ride.deal,'offer primary'):
      control('left','Left')+control('straight','Straight')+control('right','Right')+control('uturn','U-turn')+control('stop','Stop')}</div></section>`
}
export function map(ride,finished=false){
  const coords=n=>{const [x,y]=xy(n);return [32+294*x/(side-1),17+210*y/(side-1)]}
  const blocked=ride.blocked[0]
  const line=(path,color,width,dash='')=>`<polyline stroke-linejoin="round" points="${path.map(coords).join(' ')}" stroke="${color}" stroke-width="${width}" fill="none" stroke-dasharray="${dash}"/>`
  const network=Array.from({length:side},(_,i)=>line([i,i+side*(side-1)],'#d9cdb5',5)+line([i*side,i*side+side-1],'#d9cdb5',5)).join('')
  const labels=Object.entries(places).map(([key,n])=>{
    const [x,y]=coords(n)
    return `<circle cx="${x}" cy="${y}" fill="${n===ride.goal?'#e35c32':'#37524d'}" r="5"/><text x="${x}" y="${y+15}" fill="#17302f" stroke="#fff7e4" stroke-width="4" paint-order="stroke" font-size="10" text-anchor="middle" font-weight="800">${key==='station'?'Station':key==='chai'?'Chai':names[key]}</text>`
  }).join('')
  const [x,y]=coords(ride.n)
  return `<svg class="map" role="img" aria-label="Street map and your route" viewBox="0 0 358 250">${network}
  ${finished?'':line(ride.suggestedPath,'#ffb800',6,'7 4')}
  ${blocked===undefined?'':line(endpoints(blocked),'#ce4227',5,'3 3')}
  ${line(ride.path,'#138375',5)}${labels}
  <path d="M-9 -8L12 0 -9 8 -5 0Z" transform="translate(${x} ${y}) rotate(${ride.d*90})" fill="#173731" stroke="white" stroke-width="2"/></svg>`
}
export function results(ride,reason){
  const won=ride.phase==='won',stars=won?Math.min(5,Math.ceil(ride.score/1700)):0
  return `<small>${ride.m.title}</small><h2>${won?'Ride complete!':reason==='budget'?'Over budget':'Time’s up'}</h2>
  <div class="score">${ride.score.toLocaleString('en-IN')} <span>pts</span></div>
  ${won?'<div class="stars">'+icon('star',23).repeat(stars)+'</div>':''}
  <div class="summary">${[['Time',clock(Math.floor(ride.seconds))],['Fare','₹'+ride.fare],['Saved','₹'+Math.max(0,ride.m.quote-ride.fare)],['Distance',ride.distance+' m'],['Wrong turns',ride.wrong],['Raju’s mood',Math.max(0,100-ride.wrong*15-(won?0:30))+'%']].map(([key,value])=>'<div><small>'+key+'</small>'+value+'</div>').join('')}</div>
  <details><summary>View route</summary>${map(ride,true)}</details>
  <div class="row">${btn('restart','Replay','secondary')}${btn('missions','Choose ride '+icon('arrow',18),'primary')}</div>
  <div class="row">${btn('share',icon('share',17)+'Share score','link')}${btn('challenge',icon('friends',17)+'Challenge a friend','link')}</div>`
}
