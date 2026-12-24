const lines={
  intro:['Chalo, boss! Which way?', 'चलो भाई, किधर चलें?', 'साहेब, कुठे जायचं?'],
  price:['How much are you offering?', 'कितना दोगे भाई?', 'किती पैसे देणार साहेब?'],
  counter:['Last price, boss. Deal?', 'आखिरी भाव है, मंज़ूर?', 'शेवटचा भाव, चालेल?'],
  agreed:['Done! Which way?', 'पक्का! अब किधर?', 'ठरलं! आता कुठे?'],
  go:['On it, boss!', 'चलो भाई!', 'चला मग!'],
  again:['You know these lanes, haan?', 'वाह, रास्ता पता है आपको!', 'वा, रस्ता माहीत आहे वाटतं!'],
  invalid:['No road that way. Try the dotted route.', 'वहाँ रास्ता नहीं है। पीली लाइन देखो।', 'तिकडे रस्ता नाही. पिवळी रेघ बघा.'],
  unclear:['Didn’t catch that. Left, right or straight?', 'समझा नहीं। दाएँ, बाएँ या सीधे?', 'समजलं नाही. डावीकडे, उजवीकडे की सरळ?'],
  stopped:['Brakes on. Say “go” to continue.', 'रुक गया। चलने के लिए “चलो” बोलो।', 'थांबलो. पुढे जाण्यासाठी “चला” म्हणा.'],
  fast:['Hold tight!', 'कस के पकड़ो!', 'घट्ट धरा!'],
  slow:['Easy does it.', 'आराम से।', 'सावकाश जाऊ.'],
  here:['We’re already here!', 'यहीं तो हैं!', 'इथेच तर आहोत!'],
  wedding:['Baraat ahead! New route, boss?', 'आगे बारात है! दूसरा रास्ता बताओ।', 'पुढे वरात आहे! दुसरा रस्ता सांगा.'],
  traffic:['Traffic jam! Take the detour.', 'जाम है! दूसरा रास्ता लो।', 'ट्रॅफिक आहे! दुसरा रस्ता घेऊ.'],
  jam:['Two seconds, let them pass.', 'दो सेकंड, जाने दो उनको।', 'दोन सेकंद, त्यांना जाऊ द्या.'],
  arrived:['At the crossing. Which way?', 'चौराहा आ गया। अब किधर?', 'चौक आला. आता कुठे?'],
  won:['Destination aa gaya, boss!', 'आ गए, भाई!', 'पोहोचलो साहेब!'],
  budget:['That detour cost us the fare.', 'किराया ज़्यादा हो गया।', 'भाडं जास्त झालं.'],
  timeout:['We ran out of time!', 'समय ख़त्म!', 'वेळ संपली!']
}
export const say=(event,lang)=>lines[event]?.[{'en-IN':0,'hi-IN':1,'mr-IN':2}[lang]]||''
