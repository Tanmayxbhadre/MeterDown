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
      deal:m.quote,phase:'bargain',rounds:0,retraced:0,leg:null,speed:1,hold:false,delay:0,event:'',manual:0,cruise:false,rolling:false,departing:false})
  }
  get fare(){return this.deal+this.wrong*5}
  get time(){return Math.max(0,Math.ceil(this.m.limit-this.seconds))}
  get distance(){
    const partial=this.leg?.returning?this.leg.outbound+this.leg.fraction*smooth(this.leg.t):this.leg?.t||0
    return Math.round((this.path.length-1+this.retraced+partial)*250)
  }
  get score(){
    if(this.phase!=='won')return 0
    return Math.max(0,Math.round(5000+2300*this.time/this.m.limit+800*(this.m.quote-this.deal)/(this.m.quote-this.m.min)+500*(this.m.budget-this.fare)/this.m.budget+Math.min(1200,this.manual*400)-this.wrong*350-0.25*this.distance))
  }
  get target(){return this.queue.at(-1)??this.leg?.to??this.n}
  get heading(){return this.queue.length?direction(this.queue.at(-2)??this.leg?.to??this.n,this.target):this.leg?.d??this.d}
  get guidance(){
    const path=route(this.target,this.goal,this.blocked)
    if(!this.cruise)return path
    // Prefer straight when two shortest paths tie, matching the driver's choice.
    let n=this.target
    const prefix=[]
    while(prefix.length<path.length){
      const next=neighbor(n,this.heading,this.blocked)
      if(next===null)break
      const tail=route(next,this.goal,this.blocked)
      if(prefix.length+1+tail.length!==path.length)break
      prefix.push(next)
      n=next
    }
    return [...prefix,...route(n,this.goal,this.blocked)]
  }
  get suggestedPath(){return [this.n,...(this.leg&&!this.leg.returning?[this.leg.to]:[]),...this.queue,...this.guidance]}
  get hint(){return this.target===this.goal?null:relative(this.heading,this.target,this.guidance[0])}
  // Only keep going while straight is still a shortest legal route.
  get ahead(){
    const next=neighbor(this.n,this.d,this.blocked)
    if(next===null||this.n===this.goal)return null
    return route(next,this.goal,this.blocked).length<route(this.n,this.goal,this.blocked).length?next:null
  }
  get here(){return place(this.n)}
  order(cmds){
    if(!Array.isArray(cmds)||!cmds.length||cmds.length>12||cmds.some(c=>typeof c!=='string'))return this.phase==='bargain'?'price':'unclear'
    if(this.phase==='bargain'){
      if(cmds.length!==1)return 'price'
      const c=cmds[0]
      if(c==='discount'||(/^offer:[1-9]\d{0,2}$/.test(c)&&Number(c.slice(6))<this.m.min)){
        if(this.deal===this.m.min)return 'final'
        this.rounds++
        this.deal=Math.max(this.m.min,this.deal-10)
        return 'counter'
      }
      if(c!=='accept'){
        if(!/^offer:[1-9]\d{0,2}$/.test(c))return 'price'
        this.deal=Math.min(Number(c.slice(6)),this.deal)
        return 'proposed'
      }
      // Every pickup faces the first open stretch. Start without another command.
      this.phase='drive'
      this.departing=true
      return 'agreed'
    }
    if(this.phase!=='drive')return 'ended'
    // An agreement or resume covers one block only. Only an explicit
    // destination or the Follow route button authorizes automatic turns.
    if(cmds.length===1&&cmds[0]==='resume'){
      if(this.queue.length||(!this.hold&&this.leg))return 'go'
      if(!this.leg&&neighbor(this.n,this.d,this.blocked)===null){
        // Release the brake at a dead end without picking a turn for the player.
        this.hold=false
        return 'turn'
      }
      this.hold=false
      this.departing=!this.leg
      return 'go'
    }
    if(this.hold&&cmds[0]!=='stop')return 'stopped'
    if(cmds.includes('stop')&&cmds.indexOf('stop')!==cmds.length-1)return 'invalid'
    if(cmds[0]==='stop'){
      this.departing=false;this.hold=true;this.cruise=false;this.rolling=false; this.queue=[];this.credits=[];return 'stopped'
    }
    if(cmds.length===1&&cmds[0]==='uturn'){
      if(!this.leg&&neighbor(this.n,(this.d+2)%4,this.blocked)===null)return 'invalid'
      // Cancel future waypoints. Mid-block, turn from the live position instead
      // of completing the outward block or visiting a queued destination first.
      this.departing=false;this.queue=[];this.credits=[];this.cruise=false;this.rolling=false
      this.hold=false;this.delay=0
      if(this.leg?.returning)return 'go'
      if(this.leg){
        const origin=this.pose(),[x,y]=xy(this.n)
        const fraction=Math.hypot(origin.x-x*360,origin.y-y*360)/360
        const d=(this.leg.d+2)%4
        this.leg={returning:true,origin,fraction,outbound:this.leg.t,t:0,to:this.n,d}
        return 'go'
      }
    }
    const speed=cmds.find(c=>c==='fast'||c==='slow')
    if(cmds.length===1&&speed){this.speed=speed==='fast'?1.4:.65;this.hold=false;return speed}
    // Explicit turns can be chained. A landmark route is provisional, so a
    // correction takes effect at the next junction, not after the destination.
    const replace=this.credits.includes(false)
    const from=replace?(this.leg?.to??this.n):this.target
    const heading=replace?(this.leg?.d??this.d):this.heading
    const dest=plan(from,heading,this.blocked,cmds)
    if(!dest||dest.length+(replace?0:this.queue.length)>20)return 'invalid'
    this.departing=false
    if(replace){this.queue=[];this.credits=[]}
    if(speed)this.speed=speed==='fast'?1.4:.65
    this.hold=false
    if(!dest.length&&!this.leg&&!this.queue.length){this.cruise=false;return 'here'}
    const last=cmds.filter(c=>c!=='fast'&&c!=='slow').at(-1)
    this.cruise=last!=='stop'&&!Object.hasOwn(places,last)
    this.queue.push(...dest)
    this.credits.push(...dest.map(()=>!cmds.some(c=>Object.hasOwn(places,c))))
    return 'go'
  }
  tick(dt,voiceBrake=false){
    if(this.phase!=='drive')return
    this.seconds+=dt
    if(!this.time){this.phase='lost';return 'timeout'}
    if(this.delay>0){this.delay=Math.max(0,this.delay-dt);return}
    if(this.hold||voiceBrake)return
    if(this.departing){
      this.departing=false
      const next=neighbor(this.n,this.d,this.blocked)
      if(next===null)return 'invalid'
      this.queue.push(next);this.credits.push(false)
    }
    if(!this.leg&&this.cruise&&!this.queue.length){
      const next=this.ahead
      if(next!==null){this.queue.push(next);this.credits.push(false)}
    }
    if(!this.leg&&this.queue.length){
      const to=this.queue.shift(),d=direction(this.n,to)
      if(neighbor(this.n,d,this.blocked)!==to){this.queue=[];this.credits=[];this.cruise=false;return 'invalid'}
      let turn=(d-this.d+4)%4
      if(turn===3)turn=-1
      const straight=neighbor(to,d,this.blocked)
      const onward=this.queue[0]===straight||(!this.queue.length&&this.cruise&&straight!==null&&
        route(straight,this.goal,this.blocked).length<route(to,this.goal,this.blocked).length)
      const through=onward&&to!==this.goal&&!(this.id&&this.path.length===3)&&!(this.id===2&&this.path.length===7)
      this.leg={to,d,turn,t:0,manual:this.credits.shift(),rolling:this.rolling&&!turn,through}
    }
    const leg=this.leg
    if(!leg)return
    if(leg.returning){
      leg.t=Math.min(1,leg.t+dt*this.speed/(.5+2.65*leg.fraction))
      if(leg.t<1)return
      this.retraced+=leg.outbound+leg.fraction
      this.d=leg.d;this.leg=null;this.turns++
      if(!this.queue.length){this.cruise=false;return 'returned'}
      return
    }
    leg.t=Math.min(1,leg.t+dt*this.speed/(2.65+Math.abs(leg.turn)*.45))
    if(leg.t<1)return
    const dist=n=>route(n,this.goal,this.blocked).length
    if(dist(leg.to)>dist(this.n))this.wrong++
    this.n=leg.to;this.d=leg.d;this.leg=null;this.path.push(this.n)
    this.rolling=leg.through
    if(leg.turn)this.turns++
    if(leg.manual)this.manual++
    if(this.fare>this.m.budget){this.phase='lost';return 'budget'}
    if(this.n===this.goal){this.phase='won';return 'won'}
    if(this.id&&this.path.length===4){
      // Let the player cover a stretch of road before the detour. No closure isolates a tile.
      const next=route(this.n,this.goal)[0]
      this.blocked=[edge(this.n,next)]
      this.event=this.id===1?'wedding':'traffic'
      this.cruise=false;this.queue=[];this.credits=[];this.delay=this.id===2?3:0
      return this.event
    }
    if(this.id===2&&this.path.length===8){
      this.delay=2
      if(this.cruise&&this.ahead===null)this.cruise=false
      return 'jam'
    }
    if(!this.queue.length){
      if(this.cruise&&this.ahead!==null)return
      const turning=this.cruise
      this.cruise=false
      return turning?'turn':'arrived'
    }
  }
  pose(){
    const [x,y]=xy(this.n),a=this.d*Math.PI/2
    if(!this.leg)return {x:x*360,y:y*360,angle:a,spin:0}
    if(this.leg.returning){
      const {origin,d,t,fraction}=this.leg
      const f=smooth(t),rotation=d*Math.PI/2-origin.angle
      const delta=((rotation+Math.PI*5)%(Math.PI*2))-Math.PI
      return {x:origin.x+(x*360-origin.x)*f,y:origin.y+(y*360-origin.y)*f,
        angle:origin.angle+delta*smooth(Math.min(1,t/.45)),spin:origin.spin+36*fraction*f}
    }
    const {d,turn,t}=this.leg
    // Match velocity across consecutive straight blocks. Ease only at stops and bends.
    const f=smooth(t)+(this.leg.rolling?t*(1-t)**2:0)-(this.leg.through?t*t*(1-t):0)
    const u=Math.min(1,t/.36),theta=smooth(u)*turn*Math.PI/2
    // Ease into the new street on a short arc contained within the junction.
    const [dx,dy]=vectors[d], [px,py]=vectors[(d+1)%4]
    const arc=Math.sin(Math.PI*u)**2*(turn===2?28:turn*17)
    return {x:(x+dx*f)*360-px*arc,y:(y+dy*f)*360-py*arc,angle:a+theta,spin:f*36}
  }
}
