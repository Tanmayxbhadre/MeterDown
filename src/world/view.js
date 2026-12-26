import {city} from './city.js'
import {evening} from './evening.js'
import {auto} from './auto.js'
import {procession,svg,roadSurface,car,project,barrier} from './streets.js'
import {xy,side,endpoints} from '../game/roads.js'

const el=id=>document.getElementById(id)
const point=n=>project(...xy(n).map(k=>k*360))
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const actors=[
  [0,611,1,'#ea6348'],[360,1310,-1,'#4bb6b4'],[720,475,1,'#f3d883'],
  [1080,1100,-1,'#86b2c7'],[0,800,-1,'#e56742'],[720,140,1,'#7cbbb1'],
]
for(let i=4;i<side;i++){
  actors.push([i*360,317*i,1,'#f49657'],[i*360,203*i,-1,'#86b2c7'])
}
export function createView(){
  // Separate layers let buildings occlude passing traffic without hiding the player.
  const pending=new Map()
  function paint(id,body){
    const bg=el(id)
    if(pending.has(id))URL.revokeObjectURL(pending.get(id))
    const rx=Math.ceil((side-1)*312+950),height=(side-1)*360+1200
    Object.assign(bg.style,{left:-rx+'px',top:'-600px',width:2*rx+'px',height:height+'px'})
    const image=URL.createObjectURL(new Blob([svg(body,[-rx,-600,rx*2,height].join(' '))],{type:'image/svg+xml'}))
    pending.set(id,image)
    bg.onload=bg.onerror=()=>{
      URL.revokeObjectURL(image)
      pending.delete(id)
    }
    bg.src=image
  }
  let night
  function lightScene(next){
    night=next
    const theme=scene=>night?evening(scene):scene
    paint('world',theme(roadSurface()))
    paint('buildings',theme(city(night)))
    el('game').classList.toggle('night',night)
  }
  el('traffic').innerHTML=actors.map((a,i)=>`<g id="car${i}">${car(a[3])}</g>`).join('')

  let cx,cy,zoom,obstruction,lastFrame='',lastPath='',lastTime=0
  function draw(ride,home,wide,now,dt,dusk=true){
    if(night!==dusk)lightScene(dusk)
    const w=innerWidth,h=innerHeight,small=w<760&&h>w
    const pose=ride.pose()
    const [x,y]=project(pose.x,pose.y)
    const f=motion.matches||zoom===undefined?1:1-Math.exp(-dt*8)
    const sway=home&&!motion.matches?Math.sin(now/3800):0
    const scale=home?Math.max(w/955,h/715,Math.min(h/492,w/640)):Math.max(w/1280,h/900,Math.min(w/660,h/535))*(wide ? .84 : 1)
    zoom=zoom===undefined?scale:zoom+(scale-zoom)*f
    const ay=home ? (small ? .62 : .612) : small ? .485 : .52
    const ax=home&&!small ? .676 : !home&&h<490&&w>h ? .69 : .5
    const tx=x+sway*7+(.5-ax)*w/zoom, ty=y+(.5-ay)*h/zoom
    cx=cx===undefined?tx:cx+(tx-cx)*f
    cy=cy===undefined?ty:cy+(ty-cy)*f
    el('stage').style.transform=`translate3d(${w/2-cx*zoom}px,${h/2-cy*zoom}px,0) scale(${zoom})`
    const hero=el('hero')
    const size=home?(small?1.55:1.73):1
    const bounce=motion.matches?0:Math.sin(now/(ride.leg?53:245))*.55
    hero.setAttribute('transform',`translate(${x} ${y+bounce}) scale(${size})`)
    const beam=el('beam')
    const [vx,vy]=project(Math.cos(pose.angle),Math.sin(pose.angle))
    const angle=Math.atan2(vy,vx)*180/Math.PI
    beam.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${night?size:0})`)
    const glow=el('headlight')
    glow.setAttribute('transform',`translate(${x+28*size*vx} ${y+(28*vy-18+bounce/size)*size}) scale(${night&&vy>0?size:0})`)
    const key=Math.round(pose.angle*34)+'-'+Math.floor(pose.spin*2)
    if(lastFrame!==key){
      hero.innerHTML=auto(pose.angle,pose.spin)
      lastFrame=key
    }
    if(now-lastTime>45){
      lastTime=now
      actors.forEach(([lane,offset,s],i)=>{
        const start=i%2===0
        const span=(side-1)*360+1000
        const pos=((motion.matches?0:now*.043)+offset)%span
        const step=s===1?pos-450:span-450-pos
        const xx=start?lane+s*24:step,yy=start?step:lane-s*24
        const [left,top]=project(xx,yy)
        const node=el('car'+i)
        const clearance=Math.min(Math.hypot(xx-pose.x,yy-pose.y),obstruction?Math.hypot(left-obstruction[0],top-obstruction[1]):Infinity)
        const opacity=Math.min(1,Math.max(0,(clearance-90)/55))
        node.setAttribute('opacity',opacity)
        node.setAttribute('transform',`translate(${left} ${top}) scale(${(start?-1:1)*s*.8} .8)`)
      })
    }
    const pathKey=[ride.id,ride.n,ride.leg?.to,ride.queue,ride.cruise,ride.blocked,home].join('/')
    if(lastPath!==pathKey){
      lastPath=pathKey
      const coords=ride.suggestedPath.map(point)
      el('track').setAttribute('points',home?'':coords.join(' '))
      el('pin').setAttribute('transform',`translate(${point(ride.goal)}) scale(${home?0:1})`)
      const edge=ride.blocked[0]
      if(edge===undefined){obstruction=null;el('roadblock').innerHTML=''}
      else{
        const [a,b]=endpoints(edge).map(point)
        obstruction=[(a[0]+b[0])/2,(a[1]+b[1])/2]
        const side=b[0]>a[0]?1:-1
        el('roadblock').innerHTML=(ride.event==='wedding'?procession():
          '<g transform="translate(-44 -24) scale(.8)">'+car('#e44832')+'</g><g transform="translate(43 25) scale(.8)">'+car('#669fc3')+'</g>')+barrier
        el('roadblock').setAttribute('transform',`translate(${obstruction}) scale(${side} 1)`)
      }
    }
  }
  return draw
}
