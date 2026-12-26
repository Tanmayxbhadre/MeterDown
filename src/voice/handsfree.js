// At 16 kHz, a frame is 32 ms. Keep a short lead-in and drop quiet frames locally.
export function detector(driving=false){
  let frames=[],active=false,loud=0,quiet=0,noise=.002
  return (samples,playback=false)=>{
    if(playback){
      frames=[];active=false;loud=quiet=0
      return
    }
    let energy=0
    for(const v of samples)energy+=v*v
    const rms=Math.sqrt(energy/samples.length)
    const voiced=rms>Math.max(.005,noise*2.6)
    if(!active&&!voiced)noise+=.08*(rms-noise)
    loud=voiced?loud+1:Math.max(0,loud-1)
    quiet=voiced?0:quiet+1
    frames.push(samples)
    if(!active){
      if(frames.length>10)frames.shift()
      if(loud<2)return
      active=true
    }
    if(quiet<(driving?12:22)&&frames.length<250)return 'speech'
    const clip=new Float32Array(frames.length*512)
    frames.forEach((frame,i)=>clip.set(frame,i*512))
    frames=[];active=false;loud=quiet=0
    return clip
  }
}

// Use the device rate for capture. Preserve partial samples across callbacks,
// including fractional boundaries at 44.1 kHz, and emit 32 ms PCM frames.
export function frameConverter(rate,emit){
  let frame=new Float32Array(512),used=0,sum=0,weight=0
  return samples=>{
    for(const sample of samples){
      let left=16000
      while(left>0){
        const part=Math.min(rate-weight,left)
        sum+=sample*part
        weight+=part
        left-=part
        if(weight===rate){
          frame[used++]=sum/rate
          weight=sum=0
          if(used===512){
            emit(frame)
            frame=new Float32Array(512)
            used=0
          }
        }
      }
    }
  }
}

export async function openMic(signal,onFrame,onFailure){
  signal.throwIfAborted()
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('secure-mic')
  const context=new AudioContext()
  let stream,node,source,timer
  const release=()=>{
    clearTimeout(timer)
    stream?.getTracks().forEach(track=>{track.onended=null;track.stop()})
    stream=null
    source?.disconnect()
    if(node){
      if(node.port)node.port.onmessage=null
      else node.onaudioprocess=null
      node.disconnect()
    }
    if(context.state!=='closed')void context.close().catch(()=>{})
  }
  signal.addEventListener('abort',release,{once:true})
  try{
    void context.resume().catch(()=>{})
    stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
    signal.throwIfAborted()
    stream.getAudioTracks()[0].onended=()=>onFailure(new Error('mic-ended'))
    source=context.createMediaStreamSource(stream)
    const convert=frameConverter(context.sampleRate,frame=>{
      clearTimeout(timer)
      if(!signal.aborted)onFrame(frame)
    })
    const fallback=()=>{
      if(signal.aborted)return
      if(node){source.disconnect();node.disconnect();node.port.onmessage=null}
      node=context.createScriptProcessor(2048,1,1)
      node.onaudioprocess=e=>convert(e.inputBuffer.getChannelData(0))
      source.connect(node)
      node.connect(context.destination)
    }
    const stalled=()=>onFailure(new Error('mic-stalled'))
    timer=setTimeout(stalled,6000)
    if(context.state==='suspended')void context.resume().catch(()=>{})
    try{
      await context.audioWorklet.addModule('/frames.js')
      signal.throwIfAborted()
      node=new AudioWorkletNode(context,'frames')
      node.port.onmessage=e=>convert(e.data)
      node.onprocessorerror=()=>{
        if(signal.aborted||!node.port)return
        clearTimeout(timer)
        try{fallback();timer=setTimeout(stalled,4000)}catch{stalled()}
      }
      source.connect(node)
      node.connect(context.destination)
      clearTimeout(timer)
      timer=setTimeout(node.onprocessorerror,3000)
    }catch(error){
      signal.throwIfAborted()
      if(!context.createScriptProcessor)throw error
      fallback()
    }
  }catch(error){release();throw error}
}
