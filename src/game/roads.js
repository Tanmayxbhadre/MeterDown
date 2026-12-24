// Tiles numbered row-major. Headings run clockwise from east.
export const places = {station:4, temple:5, college:2, market:10, hospital:1, society:12, mall:15, chai:8}
export const names = {station:'Railway Station', temple:'Temple', college:'College', market:'Market', hospital:'Hospital', society:'Society', mall:'Mall', chai:'Chai Tapri'}
export const place = n => Object.keys(places).find(key=>places[key]===n) || 'junction'
export const xy = n => [n%4, Math.floor(n/4)]
export const edge = (a,b) => Math.min(a,b)*16+Math.max(a,b)
export const turns = ['straight','right','uturn','left']
export const offsets = [1,4,-1,-4]
export function neighbor(n,d,blocked=[]) {
  const to=n+offsets[d]
  if(!Number.isInteger(to)||to<0||to>15||Math.abs(n%4-to%4)>1||blocked.includes(edge(n,to))) return null
  return to
}
export const direction=(from,to)=>offsets.indexOf(to-from)
export const relative=(heading,from,to)=>turns[(direction(from,to)-heading+4)%4]
export function route(from,to,blocked=[]) {
  const paths=[[from]], seen=new Set([from])
  for (const path of paths) {
    const n=path.at(-1)
    if(n===to) return path.slice(1)
    for(let d=0;d<4;d++){
      const next=neighbor(n,d,blocked)
      if(next!==null&&!seen.has(next)){seen.add(next);paths.push([...path,next])}
    }
  }
  return null
}
export function plan(n,d,blocked,commands){
  const queue=[]
  if(!Array.isArray(commands)||commands.length>12) return null
  for (const cmd of commands){
    if(typeof cmd!=='string')return null
    if(cmd==='stop')break
    if(['slow','fast'].includes(cmd))continue
    if(Object.hasOwn(places,cmd)){
      const path=route(n,places[cmd],blocked)
      if(!path)return null
      for(const next of path){queue.push(next); d=direction(n,next);n=next}
    }else{
      if(cmd==='second-left'||cmd==='second-right'){
        n=neighbor(n,d,blocked)
        if(n===null)return null
        queue.push(n)
      }
      const turn=turns.indexOf(cmd.replace(/^second-(left|right)$/,'$1'))
      if(turn===-1)return null
      d=(d+turn)%4
      n=neighbor(n,d,blocked)
      if(n===null)return null
      queue.push(n)
    }
    if(queue.length>20)return null
  }
  return queue
}
