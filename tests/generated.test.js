import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'

// Exercise the actual game dispatcher, caption and speech paths without a GPU or microphone.
test('generated conversation reaches captions and speech without steering the auto',async()=>{
  const source=await readFile('src/main.js','utf8')
  const bundle=await build({
    stdin:{contents:source+`\nstart(0);order(["accept"]);consent=true;globalThis.game={command,ride,open(){
      reset();hands={ready:true,turns:speechTurns()};action('missions')
    },get current(){return ride},async hear(){
      const turns=speechTurns()
      hands={turns,label:"Thinking…"}
      await handleSpeech(hands,new Float32Array(4800),turns.begin())
      hands=null
    }}`,resolveDir:process.cwd()+'/src'},
    bundle:true,write:false,plugins:[{name:'headless',setup(b){
      b.onLoad({filter:/world\/view\.js$/},()=>({contents:'export const createView=()=>()=>{}'}))
    }}]
  })
  const elements=new Map()
  function element(id){
    if(!elements.has(id))elements.set(id,{classList:{toggle(){},add(){}},close(){this.open=false},showModal(){this.open=true},insertAdjacentHTML(){},blur(){},setAttribute(){},querySelector:element,addEventListener(){}})
    return elements.get(id)
  }
  let answer,transcript,detected,plays=0
  const spoken=[],languages=[]
  const env={
    window:{addEventListener(){}},document:{getElementById:element,addEventListener(){}},
    performance,requestAnimationFrame(){},location:new URL('https://localhost'),URLSearchParams,
    AbortController,AbortSignal,btoa,atob,setTimeout(){},clearTimeout(){},
    AudioContext:class{
      state='running'
      async decodeAudioData(){return {}}
      createBufferSource(){return {connect(){},start(){plays++},stop(){}}}
    },
    async fetch(_,init){
      if(!init.body)return Response.json({available:true})
      const data=JSON.parse(init.body)
      if(data.kind==='listen')return Response.json({text:transcript,lang:detected})
      if(data.kind==='interpret')return answer?Response.json(answer):new Response(null,{status:502})
      spoken.push(data.text);languages.push(data.lang)
      return Response.json({wav:'UklGRg=='})
    }
  }
  runInNewContext(bundle.outputFiles[0].text,env)
  const {command,ride,hear}=env.game
  const before=JSON.stringify(ride)
  for(const [question,line] of [
    ['How are you?', 'Happy to be out on these streets!'],
    ['What do you like at the market?', 'Hot vada pav, always!'],
    ['राजू, एखादा विनोद सांग', 'माझ्या रिक्षालाही सुट्टी हवी आहे!']
  ]){
    answer={commands:[],driverResponse:line}
    transcript=question
    await hear()
    await new Promise(resolve=>setImmediate(resolve))
    assert.equal(element('words').textContent,line)
    assert.equal(spoken.at(-1),line)
    assert.equal(JSON.stringify(ride)===before,true)
  }
  assert.equal(plays,3)
  answer=null
  await command('How are you?')
  assert.match(element('toast').textContent,/unavailable/)
  assert.ok(element('words').textContent)
  assert.equal(JSON.stringify(ride)===before,true)

  const settle=()=>new Promise(resolve=>setImmediate(resolve))
  env.game.open()
  await settle()
  assert.match(spoken.at(-1),/कुठे|Where are we going|कहाँ/)
  const send=async text=>{transcript=text;await hear();await settle()}
  detected='mr-IN'
  await send('College chalte')
  const r=env.game.current
  assert.equal(r.id,0)
  assert.equal(r.deal,90)
  for(const [text,price] of [['नहीं थोड़ा कम करो',80],['नहीं और कम करो',70],['₹20',65],['तुम्हारा नहीं मेरा नहीं, पचास रुपये में चलते',65]]){
    await send(text)
    assert.equal(r.deal,price)
    assert.equal(languages.at(-1),'hi-IN')
    assert.equal(element('words').textContent,spoken.at(-1))
    assert.ok(spoken.at(-1).includes('₹'+price))
  }
  assert.match(spoken.at(-1),/₹50/)
  assert.doesNotMatch(spoken.at(-1),/₹20/)
  answer={commands:['accept'],driverResponse:'₹20'}
  for(const word of ['College.','हो.','हा.','yes','go']){
    await send(word)
    assert.equal(r.phase,'bargain')
    assert.doesNotMatch(element('words').textContent,/₹20/)
  }
  await send('ठीक है, चलो')
  assert.equal(r.phase,'drive')
  r.tick(.6)
  await send('Stop')
  const pose=JSON.stringify(r.pose())
  answer={commands:['college']}
  for(const word of ['हो.','किराया कितना है?', 'हा.', 'College.', 'fast','yes','go']){
    await send(word)
    r.tick(1)
    assert.equal(r.hold,true)
    assert.equal(JSON.stringify(r.pose()),pose)
    if(word.includes('किराया'))assert.match(element('words').textContent,/65/)
  }
  await send('resume')
  for(let i=0;i<230;i++)r.tick(.1)
  assert.equal(r.distance,250)
  assert.equal(r.queue.length,0)
  assert.equal(r.leg,null)
  assert.equal(r.phase,'drive')
  await send('College.')
  assert.equal(r.queue.length,0)
  await send('left')
  assert.ok(r.queue.length)
})
