// A newer utterance owns the brake and the response, even if the previous
// transcription finishes late. The microphone stream outlives individual turns.
export function speechTurns(){
  let active
  function cancel(){
    active?.abort()
    active=null
  }
  return {
    cancel,
    begin(){
      cancel()
      active=new AbortController()
      return active.signal
    },
    finish(signal){
      if(active?.signal!==signal)return false
      active=null
      return true
    },
    get pending(){return !!active}
  }
}

export function wantsResume(text){
  const q=text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
    .replace(/^(?:(?:raju|please|राजू|भैया|दादा|भाई|bhai) )+/,'')
  return /^(?:go(?: go)*|resume(?: ?(?:the )?ride)?|continue|keep going|reroute|take (?:the |a )?detour|follow (?:the )?route|chalo|chala|चलो|चला|पुढे चला|आगे चलो|दुसऱ्या रस्त्याने जा|दूसरे रास्ते से चलो|पर्यायी मार्ग घ्या|निघा)$/.test(q)
}

// Do not let a generic acknowledgement authorize a fare or restart the engine.
export function incidental(text){
  const q=text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
  return !q||q.split(' ').every(w=>/^(?:हो|हा|हां|हाँ|हूँ|हं|जी|अच्छा|ठीक|ओके|yes|yeah|yep|ok|okay|hmm+|uh|um|ha|ho|haan|han|अं)$/.test(w))
}
export function explicitRoute(text){
  return /^(?:(?:raju|राजू|please|भैया|दादा)[ ,]+)*(?:follow (?:the )?route|take (?:the |a )?detour|reroute|दूसरे रास्ते से चलो|दुसऱ्या रस्त्याने जा|पर्यायी मार्ग घ्या)[.!। ]*$/i.test(text)
}
