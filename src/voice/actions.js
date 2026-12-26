// Only navigation within the game. Permission, sharing and external actions require a tap.
const rides=['ride0','ride1','ride2']
const screens={
  home:['missions',...rides,'help','trophy','day','night'],
  choose:[...rides,'home'], challenge:['begin','home'],
  scores:['missions',...rides,'home'],
  playing:['pause','map','zoom','help'], bargain:['pause','help','missions'],
  pause:['close','restart','help','home'], map:['close'], help:['close'],
  results:['restart','missions',...rides,'home','recap']
}
export function actionsFor(screen){
  return Object.hasOwn(screens,screen)?[...screens[screen],'quiet','unmute','disconnect']:[]
}
const phrases={
  disconnect:'voice off|stop listening|mic off|turn off microphone|माइक बंद करो|माइक बंद करा',
  missions:'other rides|another ride|दूसरी सवारी|दुसरी राइड|start|start ride|play|play game|choose ride|new ride|चलो|चला|शुरू करो|सुरू करा|chalo',
  ride0:'one|first|1|एक|पहला|पहिली',
  ride1:'two|second|2|दो|दोन|दूसरा|दुसरी',
  ride2:'three|third|3|तीन|तीसरा|तिसरी',
  pause:'pause|pause game|pause ride|पॉज|पॉज़', close:'resume|close|back|continue|पुढे चला|जारी रखो|वापस|परत|चला|चलो',
  restart:'restart|play again|replay|फिर से|पुन्हा|दोबारा',home:'home|main menu|होम',
  help:'help|how to play|मदद|मदत',map:'map|show map|नक्शा|नकाशा',zoom:'zoom in|zoom out|zoom',
  trophy:'scores|leaderboard',day:'day|day mode',night:'night|night mode',quiet:'mute',unmute:'unmute',
  recap:'show route|view route',begin:'start challenge|start'
}

const destinations=[
  'college collage clg kalej kolej campus कॉलेज कालेज कोलेज कॉलेजला कॉलेजात कॉलेजकडे महाविद्यालय',
  'market bazar bazaar bajar bajaar baazar baazaar bazaarla bazarla mandi बाजार बाजारात बाजाराला बाजारला बाजाराकडे मंडी मार्केट मार्केटला मार्केटमध्ये',
  'station steshan steshun stationla स्टेशन स्टेशनला स्टेशनवर स्टेशनकडे स्थानक स्थानकावर'
].map(row=>new Set(row.split(' ')))
const negative=new Set('no not never dont nahi nahin ya nako mat नहीं नही मत नको नाही नये or या किंवा'.split(' '))
export function choosing(screen){
  return actionsFor(screen).includes('ride0')
}
// undefined delegates unfamiliar phrasing to the model. null requires clarification.
export function shortcut(text,screen){
  const key=text.normalize('NFC').toLowerCase().replace(/़/g,'').replace(/['’]/g,'')
    .replace(/[०-९]/g,n=>String(n.charCodeAt(0)-2406))
    .replace(/[^\p{L}\p{M}\d]+/gu,' ').trim()
  const allowed=actionsFor(screen)
  if(screen==='bargain'&&/^(other rides|another ride|दूसरी सवारी|दुसरी राइड)$/.test(key))return 'missions'
  const direct=allowed.find(a=>phrases[a].split('|').includes(key))
  if(screen==='bargain'&&direct==='missions')return undefined
  if(direct||!choosing(screen))return direct
  const tokens=key.split(' ')
  if(tokens.some(t=>negative.has(t)))return null
  const matches=rides.filter((_,i)=>tokens.some(t=>destinations[i].has(t))||
    (i===2&&/\b(last local|train station)\b|लास्ट लोकल/.test(key)))
  if(key==='railway')return 'ride2'
  if(matches.length>1)return null
  if(matches.length)return matches[0]
  const number=key.replace(/^(?:option|ride|number|mission|नंबर|क्रमांक) (?:number )?/,'')
  return rides.find(ride=>phrases[ride].split('|').includes(number))
}
