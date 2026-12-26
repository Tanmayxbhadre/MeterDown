// Runs against an already started local game. No external API calls are made.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const browser=await chromium.launch()
try {
  await mkdir('test-results',{recursive:true})
  for(const [width,height] of [[1366,768],[390,844],[320,640]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<500})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/api/voice',r=>r.fulfill({json:{available:false}}))
    await page.goto('http://127.0.0.1:4173')
    await page.locator('#world').evaluate(img=>img.decode())
    await page.evaluate(()=>document.fonts.ready)
    const snap=stage=>page.screenshot({path:'test-results/'+width+'-'+stage+'.png'})
    const button=key=>page.locator('[data-act="'+key+'"]:visible').first()
    const press=key=>width<500?button(key).tap():button(key).click()
    async function visible(key){
      const box=await button(key).boundingBox()
      assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+.1&&box.y+box.height<=height+.1,key)
    }
    await visible('missions')
    await snap('station')
    await press('missions')
    await press('ride0')
    await press('discount')
    await press('accept')
    for(const key of ['pause','map','mic','type','straight','left','right','stop'])await visible(key)
    await snap('ride')
    await press('pause')
    await press('close')
    await press('mic')
    await press('manual')
    await page.locator('#input').fill('College chalo')
    await page.locator('#input').press('Enter')
    await page.getByRole('heading',{name:'Ride complete!'}).waitFor({timeout:35000})
    await snap('results')
    assert.deepEqual(errors,[])
    console.log(width+'px • College completed')
    await page.close()
  }
} finally { await browser.close() }
