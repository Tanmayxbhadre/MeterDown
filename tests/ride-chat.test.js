import test from 'node:test'
import assert from 'node:assert/strict'
import {Ride} from '../src/game/ride.js'
import {conversation} from '../src/game/lines.js'
import {replyLanguage,stopNow,backNow} from '../src/voice/language.js'

test('Mid-ride offers stay conversational across languages and leave the route intact',()=>{
  const ride=new Ride(2)
  ride.order(['discount'])
  ride.order(['accept'])
  ride.order(['station'])
  ride.tick(.4)
  const before=JSON.stringify(ride)
  const replies=new Set()
  for(const q of ['दादा, ₹१०० घ्याल?', 'shambhar ghyal?', '100 ghya ani chala','शंभर घ्या आणि चला']){
    const answer=conversation(q,ride,'mr-IN')
    assert.match(answer,/₹100.*₹185/)
    replies.add(answer)
  }
  assert.equal(replies.size,4)
  for(const q of ['थोडं कमी करा ना','किराया कम करो','Any discount?','Reduce it a little.']){
    assert.match(conversation(q,ride,'en-IN'),/₹185/)
  }
  assert.match(conversation('kiti paise vachle',ride,'mr-IN'),/₹10/)
  assert.match(conversation('how much time is left?',ride,'en-IN'),/180 seconds/)
  assert.equal(conversation('go back',ride,'en-IN'),undefined)
  assert.equal(JSON.stringify(ride),before)
})
test('Language hints and emergency commands survive regional pronunciation',()=>{
  for(const q of ['gadi mage ghya','दादा पाठी मागे घ्या','pathi maage ghya','मागे वळा']){
    assert.equal(replyLanguage(q,'hi-IN','hi-IN'),'mr-IN')
    assert.ok(backNow(q))
  }
  for(const q of ['bhaiya peeche lo','गाड़ी पीछे चलो','wapas jao']){
    assert.equal(replyLanguage(q,'mr-IN','mr-IN'),'hi-IN')
    assert.ok(backNow(q))
  }
  assert.ok(stopNow('दादा इथे थांबा'))
  assert.ok(stopNow('gaadi rok do'))
  assert.equal(backNow('मागे वळू नका'),false)
  assert.equal(replyLanguage('go go go','en-IN','mr-IN'),'mr-IN')
})
test('The next-turn answer uses the upcoming crossing and explains a deliberate stop',()=>{
  const ride=new Ride()
  ride.order(['accept'])
  ride.order(['straight','left'])
  ride.tick(1)
  assert.match(conversation('Raju, which way?',ride,'en-IN'),/Left/)
  ride.order(['stop'])
  assert.match(conversation('why did you stop?',ride,'en-IN'),/say “resume”/i)
  assert.equal(ride.hold,true)
})
