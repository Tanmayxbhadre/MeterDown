import {incidental} from './turns.js'
// Only the ride engine sets prices. These phrases describe the player's intent.
const lines={
  'en-IN':['I can take you for ₹@. What do you say?', 'All right, let’s call it ₹@. Deal?', 'You drive a hard bargain! How about ₹@?', 'Okay, ₹@. Save the rest for chai!', '₹@ is my lowest. Shall we go?', 'I can’t go lower. Say “let’s go” for ₹@ or pick another ride.', '₹@ it is. Here we go!'],
  'hi-IN':['भैया, ₹@ लगेंगे। चलें?', 'अच्छा चलो, ₹@ दे देना। ठीक है?', 'अरे, आप तो पक्के खिलाड़ी हो! ₹@ कर दूँ?', 'चलो, चाय के पैसे बचा लो। ₹@ में चलते हैं!', 'बस भैया, ₹@ आख़िरी भाव है। चलें?', 'इससे कम नहीं होगा। ₹@ मंज़ूर हैं तो बोलो, राजू चलो।', 'ठीक है भैया, ₹@ में चलते हैं!'],
  'mr-IN':['दादा, ₹@ होतील. जायचं का?', 'बरं, तुमच्यासाठी ₹@ करतो. चालेल?', 'अहो, भारी घासाघीस करता तुम्ही! ₹@ द्या मग.', 'चला, चहाचे पैसे राहू द्या तुमच्याकडे. ₹@ चालतील?', 'दादा, ₹@ हा शेवटचा भाव. निघायचं?', 'त्यापेक्षा कमी नाही जमणार. ₹@ चालत असतील तर “राजू चला” म्हणा.', 'ठरलं दादा, ₹@! चला, निघालो.'],
  'gu-IN':['ભાઈ, ₹@ થશે. ચાલીએ?', 'સારું, તમારા માટે ₹@. ચાલશે?', 'તમે તો પાકા વેપારી છો! ₹@ આપજો.', 'ચાલો, ચાના પૈસા રાખો. ₹@ આપો.', '₹@ છેલ્લો ભાવ છે. જવું છે?', '₹@ થી ઓછું નહીં થાય. મંજૂર હોય તો “ચાલો” કહો.', 'નક્કી, ₹@! ચાલો, નીકળીએ.'],
  'bn-IN':['দাদা, ₹@ লাগবে। যাবেন?', 'আচ্ছা, আপনার জন্য ₹@। চলবে?', 'বেশ দরদাম করেন তো! ₹@ দেবেন?', 'চায়ের টাকা রাখুন, ₹@ দিন।', '₹@ শেষ দাম। যাবেন?', '₹@ এর কমে হবে না। রাজি হলে বলুন “চলুন”।', 'ঠিক আছে, ₹@! চলুন, রওনা দিলাম।'],
  'ta-IN':['அண்ணா, ₹@ ஆகும். போகலாமா?', 'சரி, உங்களுக்கு ₹@. சரியா?', 'நல்லா பேரம் பேசுறீங்க! ₹@ கொடுங்க.', 'டீ காசு உங்ககிட்ட இருக்கட்டும். ₹@ போதும்.', '₹@ தான் கடைசி விலை. போகலாமா?', '₹@ தான். சம்மதம்னா “போகலாம்” சொல்லுங்க.', 'சரி, ₹@! கிளம்பலாம்!']
}
export const fareLanguages=Object.keys(lines)
// A fourth reduction is possible on Last Local. Never wrap back to the opening pitch.
const extra={
  'en-IN':['That’s ₹@ with the rush hour traffic. Fair enough?', 'What fare did you have in mind? I’m asking ₹@.'],
  'hi-IN':['इतने ट्रैफिक में भी ₹@ में ले चलूँगा। बोलो?', 'आप कितना देना चाहते हो? मैंने ₹@ बोले हैं।'],
  'mr-IN':['एवढ्या गर्दीतही ₹@ मध्ये घेऊन जातो. चालेल?', 'तुमचा आकडा सांगा ना दादा. मी ₹@ म्हणतोय.'],
  'gu-IN':['આટલા ટ્રાફિકમાં પણ ₹@ માં લઈ જઈશ. ચાલશે?', 'તમારે કેટલા આપવા છે? મેં ₹@ કહ્યા છે.'],
  'bn-IN':['এত জ্যামেও ₹@ নেব। চলবে?', 'আপনি কত দেবেন বলুন? আমি ₹@ বলেছি।'],
  'ta-IN':['இந்த டிராஃபிக்கிலும் ₹@ போதும். சரியா?', 'நீங்க எவ்வளவு தருவீங்க? நான் சொன்னது ₹@.']
}
export function fareLine(ride,event,lang,offer){
  if(event==='proposed'){
    const line={'en-IN':'I can do ₹@. Say “let’s go” to start.', 'hi-IN':'₹@ में चलूँगा। मंज़ूर है तो बोलिए, चलो।','mr-IN':'₹@ चालतील. निघायचं असेल तर “राजू चला” म्हणा.'}[lang]
    if(line)return line.replace('@',ride.deal)
  }
  if(offer&&offer<ride.deal&&['belowMinimum','counter'].includes(event)){
    const line={'en-IN':'₹# is too low. How about ₹@?', 'hi-IN':'₹# में नहीं हो पाएगा, भैया। ₹@ में चलें?', 'mr-IN':'₹# मध्ये नाही जमणार दादा. ₹@ चालतील का?'}[lang]
    if(line)return line.replace('#',offer).replace('@',ride.deal)
  }
  const row=lines[lang]||lines['en-IN']
  const more=extra[lang]||extra['en-IN']
  let text
  if(event==='agreed')text=row[6]
  else if(event==='belowMinimum')text=row[5]
  else if(event==='clarify')text=more[1]
  else if(ride.deal===ride.m.min)text=row[4]
  else if(ride.rounds===4)text=more[0]
  else text=row[ride.rounds]
  return text.replace('@',ride.deal)
}
function clean(text){
  return text.normalize('NFC').toLowerCase().replace(/[०-९૦-૯০-৯௦-௯]/gu,c=>String((c.charCodeAt(0)-6)%16))
    .replace(/[^\p{L}\p{M}\d]+/gu,' ').trim()
}
export function fareLanguage(text,detected,prior,base){
  const q=clean(text)
  if(q==='રાજુ ચલો'&&prior==='hi-IN')return prior
  if(/[\u0a80-\u0aff]/.test(q))return 'gu-IN'
  if(/[\u0980-\u09ff]/.test(q))return 'bn-IN'
  if(/[\u0b80-\u0bff]/.test(q))return 'ta-IN'
  const words=q.split(' ')
  if(words.some(w=>/^(चला|घ्या|निघा|निघूया|घेतात|पन्नासच|नाही|नको|कमी|जास्त|महाग|करा|चालेल|हो|nako|kami|kara|jasta|mahag|chalel)$/.test(w)))return 'mr-IN'
  if(words.some(w=>/^(चलो|चलिये|चलिए|नहीं|नही|कम|महंगा|करो|हाँ|हां|nahi|nahin|kam|karo|mehenga|haan)$/.test(w)))return 'hi-IN'
  if(/^(no|yes|ok|okay|deal|\d+)$/.test(q))return prior||base
  if(['ta-IN','bn-IN','gu-IN'].includes(detected))return detected
  return base
}
// Match the whole utterance. An amount, refusal or condition must not be
// interpreted as acceptance just because the last word means “go”.
function departure(q){
  const request=q.replace(/^(?:(?:okay|ok|yes|fine|alright|please|raju|bhai|haan|theek hai|thik hai|thik ahe|theek aahe|ho|ठीक आहे|ठीक है|हो|हा|हाँ|अच्छा|राजू|दादा|भैया|भाई|चालेल) )+/,'')
    .replace(/ (?:now|please|raju|bhai|भाई|भैया|राजू|दादा)$/,'')
  return /^(રાજુ ચલો|go ahead|let s go|lets go|start the ride|start ride|निघूया|निघा|चलिये|चलिए|पुढे चला|आगे चलो|चला मग|ચાલો|চলুন|போகலாம்)$/.test(request)||
    /^(?:(?:go|गो|chalo|chala|चलो|चला|जाओ|जा) *)+$/.test(request)
}
export function fareIntent(text){
  const q=clean(text)
  if(incidental(text))return []
  if(departure(q))return ['accept']
  if(/^(don t|dont|do not|never) go/.test(q)||/^(मत चलो|जाऊ नका|जाऊ नको|चलू नका)$/.test(q))return []
  if(/^(yes|yeah|sure|ok|okay|deal|accept|fine|go ahead|let s go|ha|haan|ho|chalo|chala|theek hai|thik hai|chalel|हाँ|हां|चलो|ठीक है|ठीक है चलो|चला|हो|हो चालेल|चालेल|मान्य|ठीक आहे|હા|ચાલશે|હા ચાલો|হ্যাঁ|ঠিক আছে|চলুন|சரி|ஆம்|போகலாம்)$/.test(q))return ['accept']
  // A usual fare is a comparison, not consent to start the ride.
  if(/(?:रोज|नेहमी|दररोज|usually|normally|every day|हर दिन)/.test(q)&&
     /(?:पन्नास|रुपये|रुपयात|घेतात|लेते|charge|pay|rupees|\d)/.test(q))return ['discount']
  // Read a single explicit price before interpreting a concession idiom as refusal.
  const amounts={बीस:20,bees:20,वीस:20,twenty:20,पचास:50,pachas:50,पन्नास:50,pannas:50,fifty:50,सौ:100,शंभर:100,hundred:100}
  const proposal=q.replace(/^(?:तुम्हारा नहीं मेरा नहीं|ना तुम्हारा ना मेरा|ना तेरा ना मेरा|tumhara nahi mera nahi) /,'')
    .split(' ').map(w=>Object.hasOwn(amounts,w)?amounts[w]:w).join(' ')
  if(/^(?:(?:raju|राजू|भाई|भैया|दादा|bhai|take|how about) )?[1-9]\d{0,2}(?: (?:रुपये|रुपए|रुपयात|rupees|rs))?(?: (?:में चल(?:ते|ो|ें|ेगा)(?: हैं)?|में|लो|ले लो|घ्या|घ्याल|मध्ये चला|mein chalo|please))?$/.test(proposal))
    return ['offer:'+proposal.match(/\d+/)[0]]
  const reject=q.split(' ').some(w=>/^(no|nope|nah|less|lower|cheaper|expensive|costly|nahi|nahin|nai|nako|kam|kami|mehenga|mahanga|mahag|नहीं|नही|नको|नाही|कम|कमी|जास्त|महाग|महंगा|महँगा|ના|નહીં|ઓછું|ઓછા|না|কম|বেশি|இல்லை|வேண்டாம்|வேணாம்|குறைங்க|கம்மி|அதிகம்)$/.test(w))
  const numbers=q.match(/\d+/g)||[]
  if(numbers.length>1||numbers.some(n=>!(/^[1-9]\d{0,2}$/.test(n))))return []
  if(numbers.length){
    if(/(?:^| )(?:no|not|nahi|nahin|नहीं|नही|नाही|नको|ના|না|இல்லை|வேண்டாம்)(?: |$)/.test(q))return ['discount']
    if(/(?:reduce by|less|off|discount|कम|कमी|kam|kami)/.test(q))return ['discount']
    if(reject)return ['discount']
    if(/^(?:\d+)(?: rupees| रुपये| રૂપિયા| টাকা| ரூபாய்)?$/.test(q)||/(में|mein|मध्ये|ला चला|घ्या|ले लो|लेकर चलो|take |for |करो|करा)/.test(q))return ['offer:'+numbers[0]]
  }
  if(reject||/^(reduce (it|the fare)|not enough|too much|make it cheaper)/.test(q))return ['discount']
}
