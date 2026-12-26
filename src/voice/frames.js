class Frames extends AudioWorkletProcessor {
  constructor(){super();this.frame=new Float32Array(512);this.used=0}
  process(inputs){
    const channel=inputs[0][0]
    if(channel)for(const value of channel){
      this.frame[this.used++]=value
      if(this.used===512){
        this.port.postMessage(this.frame,[this.frame.buffer])
        this.frame=new Float32Array(512);this.used=0
      }
    }
    return true
  }
}
registerProcessor('frames',Frames)
