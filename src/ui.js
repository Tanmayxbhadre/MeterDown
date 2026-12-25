import {
  Trophy,Languages,Volume2,VolumeX,CircleHelp,ArrowUp,CornerUpLeft,CornerUpRight,
  RotateCcw,Mic,Keyboard,Pause,MapPin,Timer,X,ArrowRight,Send,Map,Check,Flag,
  Share2,Users,GraduationCap,ShoppingBasket,TrainFront,Minus,Plus,Square,HandCoins,
  Clock3,Star,Route,Gauge,ChevronDown,Play,Ticket,Octagon,ChevronRight
} from 'lucide'
import {missions} from './game/ride.js'
import {places,names,xy,route} from './game/roads.js'
export const icons={trophy:Trophy,lang:Languages,sound:Volume2,mute:VolumeX,help:CircleHelp,straight:ArrowUp,left:CornerUpLeft,right:CornerUpRight,uturn:RotateCcw,mic:Mic,type:Keyboard,pause:Pause,pin:MapPin,time:Timer,close:X,arrow:ArrowRight,send:Send,map:Map,yes:Check,flag:Flag,share:Share2,friends:Users,college:GraduationCap,market:ShoppingBasket,station:TrainFront,minus:Minus,plus:Plus,stop:Square,fare:HandCoins,clock:Clock3,star:Star,route:Route,gauge:Gauge,down:ChevronDown,play:Play,ticket:Ticket,octagon:Octagon,next:ChevronRight}
export function icon(key,size=22){
  const body=icons[key].map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
}
export const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
export const btn=(action,content,cls='',label='')=>`<button type="button" data-act="${action}" class="${cls}" ${label?'title="'+label+'" aria-label="'+label+'"':''}>${content}</button>`
export const round=(key,label,action=key)=>btn(action,icon(key),'round',label)
const languages={'en-IN':'English','mr-IN':'मराठी','hi-IN':'हिन्दी'}
export const select=lang=>`<label class="select">${icon('lang',20)}<select aria-label="Driver language" id="language">${Object.entries(languages).map(([k,l])=>`<option value="${k}" ${k===lang?'selected':''}>${l}</option>`).join('')}</select>${icon('down',16)}</label>`
export function homeScreen(lang,sound){
  return `<header><h1 aria-label="MeterDown"><span>Meter</span><b>Down</b></h1>
  <nav>${select(lang)}${round('trophy','Leaderboard')}${round(sound?'sound':'mute','Driver sound','sound')}</nav></header>
  <div class="marker">${icon('down',38)}</div>
  <footer><div class="location">${icon('pin',26)}<div><small>Nava Nagar</small>Station Chowk</div></div>
  ${btn('missions',icon('play',24)+'Start ride'+icon('arrow',26),'cta')}
  ${btn('help',icon('help',20)+'How to play','help')}</footer>`
}
export function choose(){
  return '<small>From Nava Nagar</small><h2>Choose your ride</h2><div class="missions">'+missions.map((m,i)=>btn('ride'+i,`
   <span class="stamp">${icon(m.end,28)}</span>
   <span><b>${m.title}</b><em>${names[m.start]} → ${names[m.end]}</em>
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
    <div class="caption"><div class="driver">Raju</div><div id="words" aria-live="polite"></div></div>
    <div id="transcript" hidden></div>
    <div id="command" class="command">
    ${btn('type',icon('type'),'key','Type directions')}
    <form id="typed"><input id="input" maxlength="300" placeholder="${ride.phase==='bargain'?'Offer a fare, e.g. ₹110':'Try “straight, straight, left”'}" aria-label="Command" autocomplete="off" required><button aria-label="Send">${icon('send',20)}</button></form>
    <div id="guidance"></div>
    ${btn('mic',icon('mic',28),'mic','Talk to Raju')}</div>
    <div class="controls">${ride.phase==='bargain'?btn('bargain',icon('fare')+'Offer less','offer')+btn('accept','Accept ₹'+ride.deal,'offer primary'):
      control('left','Left')+control('straight','Straight')+control('right','Right')+control('uturn','U-turn')+control('stop','Stop')}</div></section>`
}
export function map(ride,finished=false){
  const coords=n=>{const [x,y]=xy(n);return [53+84*x,28+62*y]}
  const blocked=ride.blocked[0]
  const line=(path,color,width,dash='')=>`<polyline stroke-linejoin="round" points="${path.map(coords).join(' ')}" stroke="${color}" stroke-width="${width}" fill="none" stroke-dasharray="${dash}"/>`
  const network=[0,1,2,3].map(i=>line([i,i+12],'#d9cdb5',9)+line([i*4,i*4+3],'#d9cdb5',9)).join('')
  const labels=Object.entries(places).map(([key,n])=>{
    const [x,y]=coords(n)
    return `<circle cx="${x}" cy="${y}" fill="${n===ride.goal?'#e35c32':'#37524d'}" r="5"/><text x="${x}" y="${y+19}" fill="#17302f" stroke="#fff7e4" stroke-width="4" paint-order="stroke" font-size="12" text-anchor="middle" font-weight="800">${key==='station'?'Station':names[key]}</text>`
  }).join('')
  const [x,y]=coords(ride.n)
  return `<svg class="map" role="img" aria-label="Street map and your route" viewBox="0 0 358 250">${network}
  ${finished?'':line([ride.n,...route(ride.n,ride.goal,ride.blocked)],'#ffb800',6,'7 4')}
  ${blocked===undefined?'':line([Math.floor(blocked/16),blocked%16],'#ce4227',5,'3 3')}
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
