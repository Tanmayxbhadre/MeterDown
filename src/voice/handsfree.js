// At 16 kHz, a frame is 32 ms. Keep a short lead-in and drop quiet frames locally.
export function detector(driving=false){
  let frames=[],active=false,loud=0,quiet=0,noise=.002
  return (samples,playback=false)=>{
    let energy=0
    for(const v of samples)energy+=v*v
    const rms=Math.sqrt(energy/samples.length)
    const voiced=rms>Math.max(playback ? .024 : .005,noise*2.6)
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

export async function openMic(signal,onFrame,onFailure){
  const context=new AudioContext({sampleRate:16000})
  let stream,node
  const release=()=>{
    stream?.getTracks().forEach(track=>track.stop())
    if(node){node.port.onmessage=null;node.disconnect()}
    if(context.state!=='closed')void context.close().catch(()=>{})
  }
  signal.addEventListener('abort',release,{once:true})

  try{
    await context.resume()
    await context.audioWorklet.addModule('/frames.js')
    signal.throwIfAborted()
    stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}})
    signal.throwIfAborted()
    stream.getAudioTracks()[0].onended=onFailure
    node=new AudioWorkletNode(context,'frames')
    node.onprocessorerror=onFailure
    node.port.onmessage=e=>onFrame(e.data)
    context.createMediaStreamSource(stream).connect(node)
    node.connect(context.destination) // Worklet outputs silence.
  }catch(error){release();throw error}

}
