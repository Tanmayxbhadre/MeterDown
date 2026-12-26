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
  const q=text.toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu,' ').trim()
    .replace(/^(?:(?:raju|please|राजू|भैया|दादा|भाई|bhai) )+/,'')
  return /^(?:go(?: go)*|resume|continue|keep going|reroute|take (?:the |a )?detour|follow (?:the )?route|chalo|chala|चलो|चला|पुढे चला|आगे चलो|दुसऱ्या रस्त्याने जा|दूसरे रास्ते से चलो|पर्यायी मार्ग घ्या|निघा)$/.test(q)
}
