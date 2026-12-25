import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {serve} from '../scripts/server.js'

async function get(url){
  const headers={}
  const res=Object.assign(new EventEmitter(),{
    statusCode:200,
    setHeader(name,val){headers[name]=val},
    writeHead(code){this.statusCode=code;return this},
    end(body){this.body=body}
  })
  await serve({url,method:'GET'},res)
  return {status:res.statusCode,body:res.body,headers}
}

test('only the game and voice endpoint are served',async()=>{
  for(const path of ['/.env.local','/HANDOFF.md','/../.env','/api/voice.js','/src/main.js','/some-file']){
    const r=await get(path)
    assert.equal(r.status,404)
    assert.equal(r.body,undefined)
  }
  const status=await get('/api/voice')
  assert.equal(status.status,200)
  assert.equal(typeof JSON.parse(status.body).available,'boolean')
  assert.equal(status.headers['Cache-Control'],'no-store')
  assert.doesNotMatch(status.body,/key|secret|transcript/i)
})
