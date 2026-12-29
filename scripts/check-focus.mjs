// Chrome avec ses vraies fenêtres et ses vrais onglets. Ne pas forcer le focus
// de toutes les pages, comme le fait Playwright par défaut.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const out = process.env.FOCUS_PROOFS || 'docs/proofs/E9.9/focus'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
const errors = [], external = [], checks = []
let browser, chrome

function observe() {
  window.events = []
  for (const name of ['focus','blur','visibilitychange','keydown','keyup','pointerdown']) {
    window.addEventListener(name, e => {
      if (e.target !== window && (name === 'focus' || name === 'blur')) return
      events.push([name, e.code ?? e.pointerType ?? document.visibilityState, e.repeat, e.isTrusted])
    })
  }
  // Sonder le dernier gain en parallèle, sans modifier la sortie de Chrome.
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (target, ...args) {
    if (target === this.context.destination) {
      const meter = this.context.createAnalyser()
      connect.call(this, meter)
      const samples = new Float32Array(meter.fftSize)
      window.output = () => {
        meter.getFloatTimeDomainData(samples)
        return { state: this.context.state, time: this.context.currentTime, gain: this.gain.value,
          peak: Math.max(...samples.map(Math.abs)) }
      }
    }
    return connect.call(this, target, ...args)
  }
  // Les essais d’abandon utilisent les horloges natives.
  if (location.search === '?idle') return
  Math.random = () => .5
  let time = 0, queue = []
  Object.defineProperty(performance, 'now', { value: () => time })
  window.requestAnimationFrame = fn => queue.push(fn)
  window.advance = (ms, hidden) => {
    if (hidden) { time += ms; return }
    do {
      const dt = Math.min(50, ms)
      time += dt
      ms -= dt
      const frame = queue
      queue = []
      frame.forEach(fn => fn(time))
    } while (ms > 0)
  }
}

try {
  await mkdir(out, { recursive: true })
  const profile = await mkdtemp(join(tmpdir(), 'eye-focus-'))
  chrome = spawn(process.env.CHROME_PATH, ['--user-data-dir=' + profile, '--remote-debugging-port=0',
    '--no-first-run', '--no-default-browser-check', '--window-size=1280,840', 'about:blank'], { windowsHide: true })
  const endpoint = await new Promise((resolve, reject) => {
    chrome.once('error', reject)
    chrome.once('exit', () => reject(Error('Chrome fermé')))
    chrome.stderr.on('data', data => {
      const url = String(data).match(/DevTools listening on (ws:\/\/\S+)/)
      if (url) resolve(url[1])
    })
  })
  browser = await chromium.connectOverCDP(endpoint, { noDefaults: true })
  const context = browser.contexts()[0], page = context.pages()[0], keys = page.keyboard
  const cdp = await context.newCDPSession(page)
  const { targetInfo } = await cdp.send('Target.getTargetInfo')
  async function other(newWindow) {
    const [target] = await Promise.all([context.waitForEvent('page'), cdp.send('Target.createTarget', {
      url: 'about:blank', newWindow, browserContextId: targetInfo.browserContextId,
    })])
    return target
  }
  const tab = await other(false), win = await other(true)
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue()
    external.push(route.request().url())
    return route.abort()
  })
  await page.addInitScript(observe)
  const advance = ms => page.evaluate(ms => window.advance(ms, document.hidden), ms)
  const shot = name => page.screenshot({path: out + '/' + name + '.png'})
  const audio = () => page.evaluate(() => window.output())
  const board = () => page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('the-eye:day:')))
  const state = () => page.evaluate(() => {
    const el = id => document.getElementById(id)
    const screen = !el('title').hidden ? 'title' : !el('results').hidden ? 'results'
      : !el('scare').hidden ? 'scare' : el('signal').textContent === 'Level cleared' ? 'between'
      : el('signal').hidden ? 'hard' : el('level').textContent.startsWith('Round') ? 'duel' : 'solo'
    const walkers = [...document.querySelectorAll('#game .walker, #scare .walker')]
    return { screen, level: el('level').textContent, lid: el('signal').dataset.lid,
      distance: walkers.map(w => Number(w.dataset.distance)), pose: walkers.map(w => w.dataset.pose),
      touch: document.documentElement.classList.contains('touch'), tag: el('tag').value }
  })
  async function activate(target) {
    await target.bringToFront()
    try {
      await page.waitForFunction(([focus,hidden]) => document.hasFocus() === focus && document.hidden === hidden,
        [target === page, target === tab], { polling: 50, timeout: 3000 })
    } catch (e) {
      console.error(await page.evaluate(() => [document.hasFocus(),document.hidden,window.events]))
      throw e
    }
  }
  async function record(test, values) {
    const events = await page.evaluate(() => window.events.splice(0))
    assert(events.every(e => e[3]), test)
    checks.push({test, ...values, events})
    console.log(test)
  }
  async function load(path = '') {
    await activate(page)
    await page.goto(origin + '/' + path)
    await page.evaluate(() => document.fonts.ready)
  }
  await load()
  for (const [mode, controls] of [['solo',['Space']], ['hard',['h','Space']], ['duel',['a','l']]]) {
    for (const key of controls) await keys.down(key)
    await advance(250)
    const start = await state()
    assert.equal(start.screen, mode)
    assert.deepEqual(start.distance, mode === 'duel' ? [4,4] : [4])
    await activate(win)
    await advance(1300)
    const stopped = await state()
    assert.deepEqual(stopped, {...start, pose: start.pose.map(() => 'still'), lid: 'opening'})
    await page.mouse.click(320, 340)
    assert(await page.evaluate(() => document.hasFocus()))
    await activate(page)
    for (const key of controls) await keys.down(key)
    await advance(100)
    assert.deepEqual(await state(), stopped)
    assert.equal(stopped.touch, false)
    const repeats = await page.evaluate(() => events.filter(e => e[0] === 'keydown' && e[2]).length)
    assert.equal(repeats, controls.length)
    for (const key of controls) await keys.up(key)
    for (const key of controls) {
      await keys.down(key)
      await advance(100)
      await keys.up(key)
    }
    const resumed = await state()
    assert.deepEqual(resumed.distance, mode === 'duel' ? [5.6,5.6] : mode === 'hard' ? [7.2] : [5.6])
    if (mode === 'duel') await shot('duel')
    await record(mode + ' · fenêtre, clic, répétitions et nouveaux appuis', {start, stopped, resumed})
    await keys.press('Escape')
    assert.equal((await state()).screen, 'title')
  }

  // Relâcher les touches dans l'autre fenêtre. Le jeu ne recevra aucun keyup.
  for (const [mode, controls] of [['solo',['Space']], ['hard',['h','Space']], ['duel',['a','l']]]) {
    for (const key of controls) await cdp.send('Input.dispatchKeyEvent', {
      type:'keyDown', key:key === 'Space' ? ' ' : key, code:key === 'Space' ? key : 'Key' + key.toUpperCase(),
    })
    await advance(250)
    const start = await state()
    assert.equal(start.screen, mode)
    await activate(win)
    for (const key of controls) await win.keyboard.up(key)
    await activate(page)
    await advance(250)
    const stopped = await state()
    assert.deepEqual(stopped, {...start, pose:start.pose.map(() => 'still')})
    assert.equal(await page.evaluate(() => events.some(e => e[0] === 'keyup' && e[1] !== 'Escape')), false)
    for (const key of controls) await keys.down(key)
    await advance(250)
    assert.deepEqual((await state()).distance, start.distance.map(d => d + 4))
    for (const key of controls) await keys.up(key)
    await record(mode + ' · relâchement hors du jeu', {start, stopped, resumed:await state()})
    await keys.press('Escape')
  }

  const lamp = () => page.evaluate(() => ({
    seconds:document.querySelector('#fuel span').textContent,
    bar:document.querySelector('#fuel b').style.transform,
    shadow:document.getElementById('dusk').style.opacity,
    blackout:document.getElementById('blackout').style.opacity,
  }))
  async function hide(test, duration, muted = false) {
    await wait(140)
    const before = await state(), playing = await audio(), light = await lamp()
    assert.equal(playing.state, 'running')
    assert.equal(playing.peak === 0, muted)
    await activate(tab)
    const start = Date.now()
    await wait(150)
    const hidden = await audio()
    assert.equal(hidden.state, 'suspended')
    assert.equal(hidden.gain, 0)
    await wait(duration)
    await advance(duration)
    const end = await audio()
    assert.equal(end.time, hidden.time)
    assert.equal(end.state, 'suspended')
    assert.deepEqual(await state(), before)
    assert.deepEqual(await lamp(),light)
    await activate(page)
    const elapsed = Date.now() - start
    await advance(0)
    const after = await state()
    assert.deepEqual(await lamp(),light)
    assert.deepEqual(after, {...before, pose:before.pose.map(p => p === 'walking' ? 'still' : p)})
    await wait(150)
    const resumed = await audio()
    assert.equal(resumed.state, 'running')
    assert.equal(resumed.peak === 0, muted)
    await record(test, {elapsed, before, after, light, playing, hidden, end, resumed})
  }
  for (const key of ['Space','h','a']) {
    await keys.down(key)
    if (key === 'a') await keys.down('l')
    await advance(1850)
    const {screen} = await state()
    await hide(screen + ' · onglet masqué pendant le pivot', 10000)
    await advance(339)
    assert.equal((await state()).lid, 'opening')
    await advance(1)
    assert.equal((await state()).lid, 'open')
    if (key === 'Space') await shot('retour')
    await keys.up(key)
    if (key === 'a') await keys.up('l')
    await keys.press('Escape')
  }
  await cdp.send('Emulation.setTouchEmulationEnabled', {enabled:true})
  const finger = down => cdp.send('Input.dispatchTouchEvent', {
    type:down ? 'touchStart' : 'touchEnd', touchPoints:down ? [{x:300, y:340}] : [],
  })
  for (const mode of ['solo','hard']) {
    const {x,y,width,height} = await page.locator('#' + mode).boundingBox()
    await cdp.send('Input.dispatchTouchEvent', {
      type:'touchStart', touchPoints:[{x:x+width/2,y:y+height/2}],
    })
    await finger(false)
    await finger(true)
    await advance(250)
    assert((await state()).touch)
    assert.deepEqual((await state()).distance,[4])
    await hide(mode + ' · doigt maintenu', mode === 'solo' ? 10000 : 400)
    await advance(250)
    assert.deepEqual((await state()).distance,[4])
    await finger(false)
    await finger(true)
    await advance(250)
    assert.deepEqual((await state()).distance,[8])
    await finger(false)
    await keys.press('Escape')
  }
  await cdp.send('Emulation.setTouchEmulationEnabled', {enabled:false})
  await keys.down('Space')
  await advance(250)
  await keys.press('m')
  await hide('Sourdine conservée', 400, true)
  await keys.press('m')
  await keys.up('Space')
  await keys.press('Escape')

  await keys.down('Space')
  await advance(3000)
  assert.equal((await state()).screen, 'scare')
  await hide('Sursaut', 1800)
  await shot('sursaut')
  await keys.up('Space')
  await advance(1264)
  assert.equal((await state()).screen, 'scare')
  await advance(1)
  assert.equal((await state()).screen, 'results')
  await keys.type('ey')
  const pending = await board()
  await activate(tab)
  await advance(5000)
  await activate(page)
  assert.deepEqual(await board(),pending)
  assert.equal((await state()).tag, 'EY')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'tag')
  await shot('saisie')
  await keys.type('e')
  await keys.press('Enter')
  assert.equal(JSON.parse((await board())[0][1]).top[0].tag, 'EYE')
  await record('Saisie reprise et validée une seule fois', {screen:(await state()).screen})
  await keys.press('Escape')
  await keys.down('Space')
  await advance(2000)
  await keys.up('Space')
  await advance(1750)
  await keys.down('Space')
  await advance(3000)
  await keys.up('Space')
  await advance(2085)
  await keys.down('Space')
  await advance(1350)
  assert.equal((await state()).screen, 'between')
  await hide('Entre deux niveaux', 2000)
  await shot('niveau')
  await advance(1399)
  assert.equal((await state()).screen,'between')
  await advance(51)
  assert.deepEqual((await state()).distance,[0])
  assert.equal((await state()).level,'Level 2')
  await keys.up('Space')
  const saved = await board()
  await page.reload()
  assert.equal((await state()).screen, 'title')
  assert.deepEqual(await board(), saved)
  await record('Niveau 2 puis rechargement', {})

  await keys.press('Space')
  // Tirage médian : 13 s de combustion et trois regards de 1 310 ms.
  await advance(13000+3*1310)
  assert.equal((await lamp()).seconds,'5')
  await hide('Cinq secondes avant extinction',1500)
  await advance(5800)
  assert.equal((await state()).lid,'open')
  const frozen=await lamp()
  await shot('regard')
  await hide('Onglet masqué sous le regard à 710 ms de lumière',1800)
  await advance(1109)
  assert.equal((await state()).lid,'open')
  assert.deepEqual(await lamp(),frozen)
  await advance(1)
  assert.equal((await state()).lid,'closing')
  assert.deepEqual(await lamp(),frozen)
  await advance(1)
  assert.notEqual((await lamp()).bar,frozen.bar)
  await shot('reprise')
  await advance(708)
  assert.equal((await lamp()).seconds,'1')
  await advance(1)
  assert.equal((await lamp()).seconds,'0')
  await advance(1949)
  assert.equal((await state()).screen,'scare')
  await advance(1)
  assert.equal((await state()).screen,'results')
  await keys.press('Escape')

  await keys.down('Space')
  let held = true
  for(let i=0;i<900;i++) {
    const current=await state()
    if(current.level==='Level 3')break
    const move=current.lid!=='open'
    if(move!==held) { await keys[move?'down':'up']('Space'); held=move }
    await advance(50)
  }
  await keys.up('Space')
  assert.equal((await state()).level,'Level 3')
  // Avec les tirages à 0,5 le noir débute à 4 475 ms et dure 550 ms.
  const elapsed = await page.evaluate(() => Math.round(18000*(1-new DOMMatrix(
    document.querySelector('#fuel b').style.transform).a)))
  // Sonder au milieu de la milliseconde pour éviter l’arrondi de la distance à la ligne.
  await advance(4475+180.5-elapsed)
  assert.equal((await lamp()).blackout,'1')
  await hide('En pleine coupure',1500)
  await advance(369)
  assert.equal((await state()).lid,'dark')
  await advance(1)
  assert.equal((await state()).lid,'open')
  assert.equal((await lamp()).blackout,'0')
  await keys.press('Escape')

  const beforeIdle = await board()
  for (const target of [win, tab]) {
    await load('?idle')
    // Fenêtre visible, le duel garde le délai de 45 s. En solo masqué la lampe est figée.
    const key = target===win ? 'a' : 'Space'
    await keys.down(key)
    await wait(300)
    await activate(target)
    const start = Date.now()
    await wait(46000)
    const elapsed = Date.now() - start
    const during = await state()
    await activate(page)
    assert.equal((await state()).screen, 'title')
    assert.deepEqual(await board(),beforeIdle)
    await wait(500)
    assert.equal((await audio()).peak, 0)
    await keys.up(key)
    await record('Inactivité réelle · ' + (target === win ? 'visible' : 'masquée'),
      {elapsed, during:during.screen, after:(await state()).screen, boardUnchanged:true})
  }
  await load('?idle')
  const start = Date.now()
  await keys.press('Space')
  await page.locator('#results').waitFor({timeout:38000})
  const resultMs=Date.now()-start
  const detail=await page.locator('#result-detail').innerText()
  assert.match(detail,/^Your light went out · Level 1 · Nerve 0%/)
  await shot('abandon')
  const tagVisible=await page.locator('#tag').isVisible()
  const resultBoard=await board()
  await page.locator('#title').waitFor({timeout:45000})
  const homeMs=Date.now()-start
  assert(homeMs-resultMs >= (tagVisible?39500:19500))
  assert.deepEqual(await board(),resultBoard)
  await record('Solo immobile puis retour automatique',{resultMs,detail,tagVisible,homeMs})
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  await writeFile(out + '/chrome.json', JSON.stringify({
    chrome:browser.version(), checks, errors, external,
  }, null, 2) + '\n')
} finally {
  if (browser?.isConnected()) await (await browser.newBrowserCDPSession()).send('Browser.close')
  else chrome?.kill()
  await server.close()
}
