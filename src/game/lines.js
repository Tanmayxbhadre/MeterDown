import {relative} from './roads.js'
const lines={
  intro:['Chalo, boss! Which way?', 'हाँ भैया, बताओ, किधर से चलें?', 'साहेब, कुठे जायचं?'],
  price:['How much are you offering?', 'कितना दोगे भाई?', 'किती पैसे देणार साहेब?'],
  counter:['Last price, boss. Deal?', 'आखिरी भाव है, मंज़ूर?', 'शेवटचा भाव, चालेल?'],
  agreed:['Done! Which way?', 'पक्का! अब किधर?', 'ठरलं! आता कुठे?'],
  go:['On it, boss!', 'चलो भाई!', 'चला मग!'],
  again:['You know these lanes, haan?', 'वाह, रास्ता पता है आपको!', 'वा, रस्ता माहीत आहे वाटतं!'],
  invalid:['No road that way. Try the dotted route.', 'वहाँ रास्ता नहीं है। पीली लाइन देखो।', 'तिकडे रस्ता नाही. पिवळी रेघ बघा.'],
  unclear:['Didn’t catch that. Left, right or straight?', 'समझा नहीं। दाएँ, बाएँ या सीधे?', 'समजलं नाही. डावीकडे, उजवीकडे की सरळ?'],
  stopped:['Stopped, boss.', 'हाँ भैया, रोक दी।', 'हो दादा, थांबलो.'],
  fast:['Hold tight!', 'अच्छा भैया, थोड़ी रफ़्तार बढ़ाता हूँ।', 'बरं दादा, जरा वेग वाढवतो.'],
  slow:['Easy does it.', 'आराम से।', 'सावकाश जाऊ.'],
  here:['We’re already here!', 'यहीं तो हैं!', 'इथेच तर आहोत!'],
  wedding:['Baraat ahead! New route, boss?', 'आगे बारात है! दूसरा रास्ता बताओ।', 'पुढे वरात आहे! दुसरा रस्ता सांगा.'],
  traffic:['Traffic jam! Take the detour.', 'जाम है! दूसरा रास्ता लो।', 'ट्रॅफिक आहे! दुसरा रस्ता घेऊ.'],
  jam:['Two seconds, let them pass.', 'दो सेकंड, जाने दो उनको।', 'दोन सेकंद, त्यांना जाऊ द्या.'],
  turn:['Time to turn. Which way?', 'अब मुड़ना है। किधर?', 'आता वळायचं आहे. कुठे?'],
  returned:['Back at the crossing.','लो भैया, वापस आ गए।','आलो दादा, मागच्या चौकात.'],
  arrived:['At the crossing. Which way?', 'चौराहा आ गया। अब किधर?', 'चौकात आलो. आता कुठे?'],
  won:['Destination aa gaya, boss!', 'आ गए, भाई!', 'पोहोचलो साहेब!'],
  budget:['That detour cost us the fare.', 'किराया ज़्यादा हो गया।', 'भाडं जास्त झालं.'],
  timeout:['We ran out of time!', 'समय ख़त्म!', 'वेळ संपली!']
}
export const say=(event,lang)=>lines[event]?.[{'en-IN':0,'hi-IN':1,'mr-IN':2}[lang]]||''

const phrases={
  detour:['We’ll go around the block.','चलो भैया, दूसरी गली से निकलते हैं।','चला दादा, पुढच्या गल्लीतून जाऊया.'],
  language:['Of course, English it is!','हाँ भैया, हिंदी में ही बात करते हैं।','हो दादा, मराठीतच बोलूया!'],
  straight:['Straight on. I’ll keep going.','हाँ भैया, सीधा ले रहा हूँ।','हो दादा, सरळ जातोय.'],
  left:['Taking this left.','हाँ, यहीं से बाएँ लेते हैं।','चला, डावीकडे वळतो.'],
  right:['Right it is!','अच्छा, दाएँ से चलते हैं।','बरं, उजवीकडे वळतो.'],
  uturn:['Turning us around.','अरे, पीछे जाना था? घुमाता हूँ।','अरेच्चा, मागे जायचं होतं? वळवतो.'],
  temple:['See the temple? We’re on the right road.','वो देखो, मंदिर आ गया। सही रास्ते पर हैं।','ते बघा, मंदिर दिसतंय. बरोबर चाललोय आपण!'],
  halfway:['Halfway there. We’re making good time!','लो भैया, आधा रास्ता तो हो गया!','बघता बघता अर्धा रस्ता झाला की!'],
  near:['Just around the corner now.','बस भैया, अब पास ही है।','आता काय, अगदी जवळ आलोय!'],
  thanks:['Anytime, boss!','अरे भैया, इसमें क्या है!','अहो, त्यात काय एवढं!'],
  hello:['All good here! How’s your day going?','बढ़िया भैया! आप सुनाओ, कैसे हो?','मजेत दादा! तुमचं काय चाललंय?']
}
const local=(row,lang)=>row?.[{'en-IN':0,'hi-IN':1,'mr-IN':2}[lang]]
export function reaction(key,lang){return local(phrases[key],lang)}
// Remember only the response index. No passenger text is retained.
const counters=new WeakMap()
function haggle(ride,lang,amount){
  const fare='₹'+ride.fare
  if(amount>=ride.fare)return local([`Just ${fare}, boss. No extra.`,`बस ${fare} देना भैया, ज़्यादा नहीं।`,`दादा, ${fare} द्या. जास्त नकोत.`],lang)
  const variants=[
    [`Still bargaining? We’re at ${fare}, boss.`,`अरे भैया, रास्ते में भी मोलभाव! अभी ${fare} हैं।`,`अहो दादा, अजूनही घासाघीस? आता ${fare} झालेत.`],
    [`You’d make a great shopkeeper! It’s still ${fare}.`,`आप तो दुकान खोल लो भैया! किराया अभी भी ${fare} है।`,`तुम्ही दुकानच उघडा दादा! भाडं अजूनही ${fare} आहे.`],
    [`And who’ll pay for my chai? It’s ${fare}.`,`फिर मेरी चाय कौन पिलाएगा? ${fare} तो बनते हैं।`,`मग माझ्या चहाचं काय? ${fare} तरी द्या की!`],
    [`My auto runs on gas, boss! ${fare} for now.`,`भैया, गैस भी भरवानी है! अभी ${fare} हैं।`,`गॅसही भरायचाय दादा! आत्ता ${fare} झालेत.`]
  ]
  const index=counters.get(ride)||0
  counters.set(ride,(index+1)%variants.length)
  return (amount?`₹${amount}? `:'')+local(variants[index],lang)
}
export function conversation(text,ride,lang,includeSmallTalk=true){
  const q=text.trim().normalize('NFC').toLowerCase().replace(/[०-९]/g,n=>String(n.charCodeAt(0)-2406))
    .replace(/[?!.।,]+/g,' ').replace(/\s+/g,' ').trim()
    .replace(/^(?:(?:raju|bhai|bhaiya|dada|दादा|राजू|भैया|भाई) )+/,'')
  if(ride.phase==='drive'){
    const offer=q.replace(/^(?:one hundred|hundred|sau|शंभर|सौ|shambhar)(?= |$)/,'100')
      .replace(/^(?:fifty|पन्नास|पचास|pannas|pachas)(?= |$)/,'50')
      .match(/^(?:(?:will you take|can you do|take|how about|make it|can we do) )?(?:₹\s*)?([1-9]\d{0,2})(?: (?:रुपये|रुपयात|rupees|rupaye|rs))?(?: (?:घ्याल|घ्या|घेशील|चालतील|मध्ये चला|घ्या आणि चला|लोगे|में चलोगे|ले लो|में चलो|loge|mein chalo|में चलेगा|ghyal|ghya|chalel|madhe chala|ghya ani chala))?$/)
    if(offer)return haggle(ride,lang,Number(offer[1]))
    if(/^(?:please |थोडं |थोडे |थोड़ा |thoda |थोडं भाडं |भाडं |किराया )?(?:reduce (?:it|the fare)|lower the fare|any discount|too expensive|too much|कमी करा|कम करो|कमी होईल का|kami kara|kam karo|महाग आहे|महंगा है)(?: a little| please| ना| na)?$/.test(q))return haggle(ride,lang)
    if(/^(?:why (?:did you stop|are we stopped)|क्यों रुके|का थांबलात|का थांबला|ka thambla|kyu ruke)$/.test(q)){
      if(ride.hold)return local(['You asked me to stop. Say “resume” when ready.','आपने रोका था। चलना है तो बोलो, राजू चलो।','तुम्ही थांबायला सांगितलं होतं. निघायचं असेल तर “राजू चला” म्हणा.'],lang)
      if(ride.delay)return say('traffic',lang)
      if(ride.leg||ride.queue.length||ride.cruise)return local(['We’re on the move!','चल तो रहे हैं भैया!','चाललोय की दादा!'],lang)
      return conversation('which way',ride,lang)
    }
  }
  if(/how much time (?:is )?left|time remaining|time left|कितना (?:टाइम|समय) बचा|किती वेळ (?:बाकी|उरला)|kiti vel (?:baki|urla)|kitna (?:time|samay) bacha/.test(q)){
    return local([`${ride.time} seconds left on the clock.`,`भैया, ${ride.time} सेकंड बचे हैं।`,`दादा, अजून ${ride.time} सेकंद आहेत.`],lang)
  }
  if(/how much (?:did i|have i|did we) save|कितने (?:पैसे|रुपये) बचे|किती (?:पैसे|रुपये) वाचले|kiti paise vachle|kitne paise bache/.test(q)){
    const saved=Math.max(0,ride.m.quote-ride.fare)
    return local([`You’ve saved ₹${saved} on my first quote.`,`पहले भाव से ₹${saved} बचाए आपने।`,`पहिल्या भावापेक्षा ₹${saved} वाचवलेत तुम्ही.`],lang)
  }
  if(/^(what s next|what's next|which way|which way now|आगे क्या|किधर जाएं|पुढे काय|पुढे कुठे|आता कुठे|pudhe kay|pudhe kuthe|aage kya|which turn|which way should we go)$/.test(q)){
    const path=ride.suggestedPath
    const index=ride.leg&&!ride.leg.returning?1:0
    const next=path[index+1]
    if(next===undefined)return index?reaction('near',lang):say('here',lang)
    const turn=relative(ride.leg?.d??ride.d,path[index],next)
    return local({
      straight:['Straight through this crossing.','इस चौक से सीधे।','या चौकातून सरळ.'],
      left:['Left at this crossing.','यहाँ से बाएँ।','इथून डावीकडे.'],
      right:['Right at this crossing.','यहाँ से दाएँ।','इथून उजवीकडे.'],
      uturn:['We need to turn back.','हमें वापस मुड़ना होगा।','आपल्याला मागे वळावं लागेल.']
    }[turn],lang)
  }
  if(includeSmallTalk&&/^(thanks|thank you|धन्यवाद|शुक्रिया|आभारी आहे|shukriya)( raju| राजू)?$/.test(q))return reaction('thanks',lang)
  if(includeSmallTalk&&/how are you|कैसे हो|kaise ho|कसे आहात|कसा आहेस|kasa ahes/.test(q))return reaction('hello',lang)
  if(/how (far|much further)|distance left|कितनी दूर|कितना दूर|किती दूर|किती अंतर|किती बाकी|kitna door|kitni dur|kiti dur|kiti baki/.test(q)){
    const extra=ride.leg?.returning?ride.leg.fraction*(1-ride.leg.t):-(ride.leg?.t||0)
    const metres=Math.round((ride.suggestedPath.length-1+extra)*250)
    return local([`About ${metres} metres to go.`,`बस भैया, करीब ${metres} मीटर और।`,`अजून साधारण ${metres} मीटर जायचंय.`],lang)
  }
  if(/how much (is|will)|what.s the fare|कितना किराया|किराया कितना|किती भाडं|भाडं किती|kitna kiraya|kiraya kitna|bhada kiti|kiti bhade|bhade kiti|किती भाडे|भाडे किती/.test(q)){
    return local([`It’s ${ride.fare} rupees.`,`अभी ${ride.fare} रुपये हुए हैं, भैया।`,`आत्ता ${ride.fare} रुपये झालेत, दादा.`],lang)
  }
}

export function routeReply(commands,ride,lang){
  const stops={
    college:['college','कॉलेज','कॉलेज'],station:['the station','स्टेशन','स्टेशन'],
    market:['the market','बाज़ार','बाजारा'],temple:['the temple','मंदिर','मंदिरा'],
    hospital:['the hospital','अस्पताल','दवाखान्या'],chai:['the tea stall','चाय की टपरी','चहाच्या टपरी'],
    mall:['the mall','मॉल','मॉल'],society:['the society','सोसाइटी','सोसायटी']
  }
  const destination=commands.findLast(c=>Object.hasOwn(stops,c))
  if(destination){
    const name=local(stops[destination],lang)
    return local([`All right, heading to ${name}.`,`चलो भैया, ${name} की तरफ़ चलते हैं।`,`चला दादा, ${name}कडे वळतो.`],lang)
  }
  if(commands.length>1){
    const blocks=ride.queue.length
    return local([`Got it. I’ve got the next ${blocks} blocks.`,`समझ गया, अगले ${blocks} चौक तक रास्ता याद है।`,`समजलं, पुढचे ${blocks} चौक लक्षात आहेत.`],lang)
  }
}
