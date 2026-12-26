import {backNow} from './language.js'
// Shared protocol. The navigation graph still has final say over every turn.
export const languages = ['en-IN', 'hi-IN', 'mr-IN']
export const places = ['station','temple','college','market','hospital','society','mall','chai']
export const roadWords = [
  'straight','left','right','second-left','second-right','uturn','stop','slow','fast', ...places
]
const offer = /^offer:[1-9]\d{0,2}$/
export function validCommands(commands, negotiating) {
  if (!Array.isArray(commands) || commands.length > 8) return false
  if (negotiating && commands.length > 1) return false
  return commands.every(word => typeof word === 'string' &&
    (negotiating ? word === 'accept' || word === 'discount' || offer.test(word) : roadWords.includes(word)))
}

const synonyms = {
  straight: 'straight forward ahead seedha seedhe sidha sidhe saral pudhe aage age सीधे सीधा सरळ पुढे आगे',
  left: 'left baaye baaya baayen baye bayen dava davikade daavikade बाएं बायें बाएँ बायाँ बाया बायीं डावे डावी डावीकडे डाव्या डावं लेफ्ट',
  right: 'right daaye daaya daayen daye dayen ujvi ujvikade दाएं दायें दाएँ दायाँ दाया दायीं उजवे उजवी उजवीकडे उजव्या उजवं राइट राईट',
  second: 'second 2nd dusra doosra dusri doosri dusre doosre दुसरा दुसरी दुसऱ्या दुसरे दूसरा दूसरी दूसरे',
  uturn: 'uturn reverse return back peeche piche mage मागे परत पीछे वापस रिवर्स',
  stop: 'stop brake halt wait ruko rok ruk roko rukna rokna thamba थांब थांबा रुकना रोकना रुको रोको रुक रोक स्टॉप',
  fast: 'fast faster hurry quickly jaldi tez tej lavkar वेगाने लवकर जल्दी तेज़ तेज पटकन फास्ट',
  slow: 'slow slower slowly dheere dhire halu savkash सावकाश हळू हळूहळू धीरे स्लो',
  station: 'station railway train local रेल्वे रेलवे स्टेशन स्थानक स्टेशनवर',
  temple: 'temple mandir deul मंदिर मंदीर मंदिराच्या मंदिरानंतर मंदिराकडे देऊळ देवळानंतर देवळाकडे',
  college: 'college campus mahavidyalay महाविद्यालय कॉलेज कॉलेजला कॉलेजात कॉलेजकडे',
  market: 'market bazaar bajar bazar मंडी बाजार बाज़ार मार्केट बाजारात बाजाराकडे मार्केटला',
  hospital: 'hospital clinic aspatal ispital davakhana अस्पताल दवाखाना हॉस्पिटल रुग्णालय रुग्णालयात हॉस्पिटलला',
  society: 'society home ghar सोसायटी घर घरी',
  mall: 'mall मॉल मॉलला',
  chai: 'chai tapri tea chaha चाय चहा चहाच्या चहाची टपरी टपरीवर टपरीजवळ',
  accept: 'accept agree okay ok yes haan ha ho deal done manzoor मंजूर हाँ हां हो ठीक चालेल मान्य कबूल',
}
const words = new Map()
for (const [word, variants] of Object.entries(synonyms)) {
  for (const token of variants.split(' ')) words.set(token, word)
}
const blocked = /^(no|not|dont|never|nahi|mat|nako|नाही|नको|मत|नहीं|ना|या|or|kiwa|किंवा|before|पहले|आधी)$/
const go = /^(go|chalo|chala|चलो|चला|जा|जाओ|jao)$/
const amount = new Map([['sau',100], ['hundred',100], ['सौ',100], ['शंभर',100], ['पन्नास',50], ['पचास',50]])

// Deliberately small grammar for offline mode. Ambiguity is safer than a guessed turn.
export function parse(text) {
  if (typeof text !== 'string' || text.length > 300) return []
  if(backNow(text))return ['uturn']
  const tokens = text.normalize('NFC').toLowerCase()
    .replace(/[०-९]/g, n => String(n.charCodeAt(0)-2406))
    .replace(/['’]/g,'').replace(/\bu[ -]turn\b|यू[ -]?टर्न/g,'uturn')
    .replace(/speed up/g,'fast').replace(/go back/g,'uturn')
    .match(/[\p{L}\p{M}\d]+/gu) || []
  if (tokens.some(t => blocked.test(t))) return []

  // In English, "turn left after the temple" visits the landmark first.
  for (let i = 1; i < tokens.length - 1; i++) {
    if (tokens[i] !== 'after' || !['left','right','uturn'].includes(words.get(tokens[i-1]))) continue
    const placeIndex = tokens[i+1] === 'the' ? i+2 : i+1
    if (!places.includes(words.get(tokens[placeIndex]))) return []
    const directionIndex = i - (words.get(tokens[i-2]) === 'second' ? 2 : 1)
    tokens.splice(directionIndex, 0, tokens.splice(placeIndex, 1)[0])
    i++
  }

  const phrase=tokens.join(' ')
  if(!/\d/.test(phrase)&&/^(?:(?:please|bhai|भाई|भाऊ|थोड़ा|थोडे|थोडं|thoda) )*(?:reduce (?:it|the fare|the price)|lower (?:it|the fare|the price)|make it cheaper|a little less|कम कर(?:ो|ना| दीजिए)?|कमी करा|kam kar(?:o)?|kami kara)(?: a little| a bit| please| ना| na)?$/.test(phrase))return ['discount']
  const prices = tokens.filter(t => /^\d+$/.test(t) || amount.has(t))
  const actions = tokens.map(t => words.get(t)).filter(Boolean)
  if (prices.length) {
    const price = amount.get(prices[0]) || Number(prices[0])
    return prices.length === 1 && price > 0 && price <= 999 && !actions.some(a => roadWords.includes(a))
      ? ['offer:' + price] : []
  }
  if (actions.length && actions.every(a => a === 'accept')) return ['accept']
  const commands = []
  for (let i = 0; i < actions.length; i++) {
    const action = actions[i], next = actions[i+1], prev = commands.at(-1)
    if (action === 'accept') continue
    if (action === 'second') {
      if (next !== 'left' && next !== 'right') return []
      commands.push('second-' + next)
      i++
      continue
    }
    // A landmark routes to that junction and stops automatically.
    if (action === 'stop' && (places.includes(next) || places.includes(prev))) continue
    if (action === 'straight' && places.includes(next)) continue
    if (prev === action && !['straight','left','right'].includes(action)) continue
    commands.push(action)
  }
  if (!commands.length && tokens.some(t => go.test(t))) return ['straight']
  return validCommands(commands, false) ? commands : []
}
