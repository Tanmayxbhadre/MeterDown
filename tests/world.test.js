import {test} from 'node:test'
import assert from 'node:assert/strict'
import {auto} from '../src/world/auto.js'
import {streets,svg,procession} from '../src/world/streets.js'

test('city is deterministic and every instance uses a defined local symbol',()=>{
  const scene=svg(streets(),'-1920 -600 3840 2280')
  assert.equal(svg(streets(),'-1920 -600 3840 2280'),scene)
  const ids=new Set([...scene.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]))
  for(const [,id] of scene.matchAll(/xlink:href="#([^"]+)"/g))assert.ok(ids.has(id),id)
  assert.doesNotMatch(scene,/undefined|NaN|<script|<foreignObject|href="(?!#)/)
  for(const landmark of ['NAVA NAGAR','COLLEGE','MARKET','MALL','HOSPITAL','CHAI TAPRI'])assert.ok(scene.includes(landmark),landmark)
})
test('auto projects at all headings and the procession contains local art',()=>{
  for(let i=0;i<72;i++)assert.doesNotMatch(auto(i*Math.PI/36,i),/NaN|Infinity|undefined/)
  assert.equal(procession().match(/class="dancer"/g).length,9)
})

test('twilight scenery has working local lighting and no unfinished fills',()=>{
  const scene=svg(streets(true),'-1920 -600 3840 2280')
  const ids=new Set([...scene.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]))
  for(const [,id] of scene.matchAll(/(?:xlink:href="|url\()#([\w-]+)/g))assert.ok(ids.has(id),id)
  assert.match(scene,/url\(#pool\)/)
  assert.match(scene,/xlink:href="#bulb"/)
  assert.doesNotMatch(scene,/night-shop|undefined|NaN/)
  assert.doesNotMatch(streets(false),/night-shop|url\(#pool\)/)
})
