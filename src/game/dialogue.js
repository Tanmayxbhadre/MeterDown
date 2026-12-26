// Per-ride only. Captions remain visible even when duplicate audio is skipped.
export function replyHistory(){
  const fares=new Set(),recent=[]
  return (text,bargaining=false)=>{
    const key=text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'')
    if(!key||recent.includes(key)||(bargaining&&fares.has(key)))return false
    if(bargaining)fares.add(key)
    recent.push(key)
    if(recent.length>3)recent.shift()
    return true
  }
}
