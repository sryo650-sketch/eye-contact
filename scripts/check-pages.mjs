import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {preview} from 'vite'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const base='/eye-contact/', output='docs/proofs/E6.2'
const server=await preview({base,preview:{host:'127.0.0.1',port:0}})
let browser
try {
  await mkdir(output,{recursive:true})
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const origin='http://127.0.0.1:'+server.httpServer.address().port
  const failures=[]
  await page.route('**/*',route=>{
    if(route.request().url().startsWith(origin+base))return route.continue()
    failures.push(route.request().url());return route.abort()
  })
  page.on('pageerror',e=>failures.push(String(e)))
  page.on('response',r=>{if(r.status()>=400)failures.push(String(r.status())+' '+r.url())})
  await page.goto(origin+base)
  assert.equal(await page.title(),'EYE CONTACT')
  assert.equal(await page.locator('#title h1').textContent(),'EYE CONTACT')
  await page.locator('#cover-eye canvas').waitFor()
  await page.screenshot({path:output+'/accueil.jpg',quality:84})
  await page.keyboard.press('Space');await page.locator('#game-eye canvas').waitFor()
  await page.goto(origin+base+'board.html')
  assert.equal(await page.title(),'EYE CONTACT · Daily board')
  assert.equal((await page.locator('.brand').innerText()).trim(),'EYE CONTACT')
  await page.getByText('Be the first to play').waitFor()
  assert.deepEqual(failures,[])
  console.log(base,base+'board.html','OK')
} finally {await browser?.close();await server.close()}
