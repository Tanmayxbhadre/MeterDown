const prompts={
  retry:['Say one for College, two for Bazaar, or three for Station.', 'कॉलेज के लिए एक, बाज़ार के लिए दो, स्टेशन के लिए तीन बोलिए।','कॉलेजसाठी एक, बाजारासाठी दोन, स्टेशनसाठी तीन म्हणा.'],
  home:['Say college, market or station.', 'कॉलेज, बाज़ार या स्टेशन बोलिए।','कॉलेज, बाजार की स्टेशन?'],
  choose:['Where are we going? College, bazaar or station?', 'कहाँ चलें? कॉलेज, बाज़ार या स्टेशन?', 'कुठे जाऊ? कॉलेज, बाजार की स्टेशन?'],
  pause:['Paused. Say resume or restart.', 'रुक गए। जारी रखो या फिर से बोलिए।','थांबलो. पुढे चला किंवा पुन्हा म्हणा.'],
  map:['Say back to return to the ride.', 'वापस जाने के लिए वापस बोलिए।','परत जाण्यासाठी परत म्हणा.'],
  help:['Say straight, left or right, or name a landmark. Say back to close.', 'सीधे, बाएँ, दाएँ या किसी जगह का नाम बोलिए। बंद करने के लिए वापस बोलिए।','सरळ, डावीकडे, उजवीकडे किंवा ठिकाण सांगा. बंद करण्यासाठी परत म्हणा.'],
  scores:['Say play to choose a ride.', 'चलो बोलकर सवारी चुनिए।','चला म्हणून सवारी निवडा.'],
  results:['Say replay or choose a ride.', 'फिर से खेलें या सवारी चुनें।','पुन्हा खेळा किंवा सवारी निवडा.']
}
export function promptFor(screen,lang){
  return prompts[screen]?.[{'en-IN':0,'hi-IN':1,'mr-IN':2}[lang]]
}
