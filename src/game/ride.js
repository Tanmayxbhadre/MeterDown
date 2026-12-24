import {places,place,plan,xy,edge,direction,neighbor,relative,route} from './roads.js'

export const missions=[
 {title:'College ke liye late',level:'Easy',start:'station',end:'college',dir:0,limit:180,budget:100,quote:90,min:65,goal:'Get to college before the lecture starts.'},
 {title:'Market Madness',level:'Medium',start:'society',end:'market',dir:0,limit:240,budget:150,quote:150,min:110,goal:'Bargain for a ride and dodge the road closure.'},
 {title:'Last Local',level:'Hard',start:'mall',end:'station',dir:2,limit:180,budget:200,quote:195,min:145,goal:'Beat rush hour to catch the last train.'}
]
const vectors=[[1,0],[0,1],[-1,0],[0,-1]]
const smooth=t=>t*t*(3-2*t)
export class Ride {
  constructor(id=0) {
    const m=missions[id]
    Object.assign(this,{id,m,n:places[m.start],goal:places[m.end],d:m.dir,seconds:0,queue:[],credits:[],blocked:[],path:[places[m.start]],wrong:0,turns:0,
      deal:m.quote,phase:id?'bargain':'drive',leg:null,speed:1,hold:false,delay:0,event:'',manual:0})
  }
  get fare(){return this.deal+this.wrong*5}
  get time(){return Math.max(0,Math.ceil(this.m.limit-this.seconds))}
  get distance(){return Math.round(((this.path.length-1)+(this.leg?.t||0))*250)}
  get score(){
    if(this.phase!=='won')return 0
    return Math.max(0,Math.round(5000+2300*this.time/this.m.limit+800*(this.m.quote-this.deal)/(this.m.quote-this.m.min)+500*(this.m.budget-this.fare)/this.m.budget+Math.min(1200,this.manual*400)-this.wrong*350-0.25*this.distance))
  }
  get target(){return this.queue.at(-1)??this.leg?.to??this.n}
  get heading(){return this.queue.length?direction(this.queue.at(-2)??this.leg?.to??this.n,this.target):this.leg?.d??this.d}
  get hint(){return this.target===this.goal?null:relative(this.heading,this.target,route(this.target,this.goal,this.blocked)?.[0])}
  get here(){return place(this.n)}
  order(cmds){
    if(!Array.isArray(cmds)||!cmds.length||cmds.length>12||cmds.some(c=>typeof c!=='string'))return 'unclear'
    if(this.phase==='bargain'){
      const c=cmds[0]
      if(c==='accept'){this.phase='drive';return 'agreed'}
      if(!/^offer:[1-9]\d{0,2}$/.test(c))return 'price'
      const offer=Number(c.split(':')[1])
      if(offer<this.m.min){this.deal=Math.min(this.deal,this.m.min+10);return 'counter'}
      this.deal=Math.min(offer,this.deal);this.phase='drive';return 'agreed'
    }
    if(this.phase!=='drive')return 'ended'
    if(cmds[0]==='stop'){
      this.hold=true; this.queue=[];this.credits=[];return 'stopped'
    }
    if(this.hold&&this.leg&&cmds.length===1&&cmds[0]==='straight'){
      this.hold=false;return 'go'
    }
    const speed=cmds.find(c=>c==='fast'||c==='slow')
    if(cmds.length===1&&speed){this.speed=speed==='fast'?1.4:.65;this.hold=false;return speed}
    // A new direction while held replaces the queue after the current road.
    const dest=plan(this.target,this.heading,this.blocked,cmds)
    if(!dest||dest.length+this.queue.length>20)return 'invalid'
    if(speed)this.speed=speed==='fast'?1.4:.65
    this.hold=false
    if(!dest.length&&!this.leg)return 'here'
    this.queue.push(...dest)
    this.credits.push(...dest.map(()=>!cmds.some(c=>Object.hasOwn(places,c))))
    return 'go'
  }
  tick(dt){
    if(this.phase!=='drive')return
    this.seconds+=dt
    if(!this.time){this.phase='lost';return 'timeout'}
    if(this.delay>0){this.delay=Math.max(0,this.delay-dt);return}
    if(this.hold)return
    if(!this.leg&&this.queue.length){
      const to=this.queue.shift(),d=direction(this.n,to)
      if(neighbor(this.n,d,this.blocked)!==to){this.queue=[];return 'invalid'}
      let turn=(d-this.d+4)%4
      if(turn===3)turn=-1
      this.leg={to,d,turn,t:0,manual:this.credits.shift()}
    }
    const leg=this.leg
    if(!leg)return
    leg.t=Math.min(1,leg.t+dt*this.speed/(2.65+Math.abs(leg.turn)*.45))
    if(leg.t<1)return
    const dist=n=>route(n,this.goal,this.blocked).length
    if(dist(leg.to)>dist(this.n))this.wrong++
    this.n=leg.to;this.d=leg.d;this.leg=null;this.path.push(this.n)
    if(leg.turn)this.turns++
    if(leg.manual)this.manual++
    if(this.fare>this.m.budget){this.phase='lost';return 'budget'}
    if(this.n===this.goal){this.phase='won';return 'won'}
    if(this.id&&this.path.length===2){
      // Force a route decision at the first crossing. No closure isolates a tile.
      const next=route(this.n,this.goal)[0]
      this.blocked=[edge(this.n,next)]
      this.event=this.id===1?'wedding':'traffic'
      this.queue=[];this.credits=[];this.delay=this.id===2?3:0
      return this.event
    }
    if(this.id===2&&this.path.length===4){
      this.delay=2;return 'jam'
    }
    if(!this.queue.length)return 'arrived'
  }
  pose(){
    const [x,y]=xy(this.n),a=this.d*Math.PI/2
    if(!this.leg)return {x:x*360,y:y*360,angle:a,spin:0}
    const {d,turn,t}=this.leg
    const f=smooth(t),u=Math.min(1,t/.36),theta=smooth(u)*turn*Math.PI/2
    // Ease into the new street on a short arc contained within the junction.
    const [dx,dy]=vectors[d], [px,py]=vectors[(d+1)%4]
    const arc=Math.sin(Math.PI*u)**2*(turn===2?28:turn*17)
    return {x:(x+dx*f)*360-px*arc,y:(y+dy*f)*360-py*arc,angle:a+theta,spin:f*36}
  }
}
