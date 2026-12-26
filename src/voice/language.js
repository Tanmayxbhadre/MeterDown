// Hindi and Marathi share a script. Prefer distinctive words to a noisy short-clip label.
const marathi=new Set('नको नका नाही जास्त कमी भाडे वाचले निघा निघूया थांबला काय वेळ उरला कसा कसे तुमचं मला जाऊया दादा आहेस लवकर डाव्या उजव्या फिरवा घे घ्या चालेल भाडं घ्याल पाटी पाठी पाठीमागे मराठीत मराठीमध्ये मराठीमधे बोला थांब थांबा थांबवा इथे इकडे तिकडे सरळ डावीकडे उजवीकडे पुढे मागे वळा वळ हळू सावकाश चला जायचं जायचे आहे किती कुठे कुठपर्यंत अजून पोहोचलो लागेल झालं कॉलेजला स्टेशनला बाजारात ghya ghyal mage maage pathi pathimage maghe valva nako jasta kami chalel kay bhade vel urla rahile vachle adhi lavkar thamb thamba thambva ithe ikde pudhe saral davikade daavikade ujvikade chala kuthe kiti ajun aahe ahe marathit'.split(' '))
const hindi=new Set('करो थोड़ा और मेरा तुम्हारा चलते पचास बीस chalte chaltey कम कितने बचे बचा समय भाड़ा नहीं घुमाओ कैसे क्या मुझे जाओ लेना किराया रुको रुक रोकिए रोको यहाँ यहां सीधे सीधा आगे पीछे दाएं बाएं दाएँ बाएँ चलो जाओ भैया कितना कितनी कहाँ कहां है हैं लगेंगे बताओ बोलो धीरे kam karo kitne kiraya bacha bache peeche piche wapas lo ghumaao ruko ruk roko yahan yaha seedha seedhe sidha aage chalo jao bhaiya kitna kitni kahan hai hain bolo'.split(' '))
function wordsOf(text){
  return text.normalize('NFC').toLowerCase().replace(/['’]/g,'').match(/[\p{L}\p{M}\d]+/gu)||[]
}
export function requestedLanguage(text){
  const q=text.toLowerCase().trim().replace(/[.!?।]+$/,'')
  if(/^(?:राजू |raju |please )?(?:speak (?:in )?marathi|मराठीत बोल[ा]?|मराठीमध्ये बोला|marathit bol[a]?|marathi mein bolo)$/.test(q))return 'mr-IN'
  if(/^(?:राजू |raju |please )?(?:speak (?:in )?hindi|हिंदी में बोलो|हिन्दी में बोलो|hindi mein bolo)$/.test(q))return 'hi-IN'
  if(/^(?:raju |please )?speak (?:in )?english$/.test(q))return 'en-IN'
}
export function replyLanguage(text,detected,current){
  const requested=requestedLanguage(text)
  if(requested)return requested
  const words=wordsOf(text)
  const score=set=>words.filter(w=>set.has(w)).length
  const delta=score(marathi)-score(hindi)
  if(delta)return delta>0?'mr-IN':'hi-IN'
  if(words.length<=2&&words.every(w=>/^(stop|left|right|straight|college|station|market|bazar|bazaar|ok|okay|go|yes|स्टॉप|कॉलेज|स्टेशन|मार्केट|बाजार|\d+)$/.test(w)))return current
  if(/^(?:go back|go|stop|right|left|straight|okay|yes|no)(?: (?:go back|go|stop|right|left|straight|okay|yes|no|please|now))*$/.test(words.join(' ')))return current
  if(/\b(how|what|where|why|please|can you|would you|will you)\b/.test(words.join(' '))&&!/[\u0900-\u097f]/.test(text))return 'en-IN'
  if(detected==='mr-IN'||detected==='hi-IN')return detected
  if(/[\u0900-\u097f]/.test(text))return current==='en-IN'?'hi-IN':current
  return detected==='en-IN'?'en-IN':current
}
export function stopNow(text){
  const words=wordsOf(text)
  const brake=/^(stop|halt|brake|ruko|ruk|roko|rok|thamb|thamba|thambva|thambava|थांबव|रुकिए|स्टॉप|रुको|रुक|रोको|रोक|रोकिए|थांब|थांबा|थांबवा)$/
  return words.some(w=>brake.test(w))&&
    words.every(w=>brake.test(w)||/^(raju|राजू|दादा|dada|please|right|now|immediately|here|auto|the|just|bhai|bhaiya|abhi|yaha|yahan|ithe|ata|lagech|gaadi|gadi|do|jao|भाई|भैया|अभी|यहाँ|यहां|दो|जाओ|गाड़ी|गाडी|इथे|आता|जरा|प्लीज|लगेच)$/.test(w))
}

// Only standalone reversals preempt a route. Leave compound directions to the planner.
export function backNow(text){
  const q=wordsOf(text).join(' ')
    .replace(/^(?:(?:raju|rajubhai|bhaiya|dada|राजू|दादा|भाई|भैया|bhai|please|जरा|थोड़ा|थोडं|गाडी|गाड़ी|gaadi|gadi|auto|the auto) )+/,'')
    .replace(/ (?:please|now|raju|भाई|दादा|राजू)$/,'')
  return /^(?:(?:go back|take me back|turn back|turn around|reverse|back|u turn|uturn|take a u turn|गो बैक|गो बॅक|रिवर्स|रिव्हर्स|पीछे|पीछे जाओ|पीछे लो|पीछे चलो|वापस लो|वापस चलो|(?:piche|peeche|wapas) (?:lo|jao|chalo)|reverse lo|वापस जाओ|मागे|मागे जा|मागे घ्या|मागे घे|पाठी मागे घ्या|पाटी मागे घ्या|पाठीमागे घ्या|परत चला|(?:pathi )?(?:mage|maage|maghe|pathimage) (?:ghya|ghe|ja|chala)|मागे चला|मागे वळा|परत फिरा) ?)+$/.test(q)
}
