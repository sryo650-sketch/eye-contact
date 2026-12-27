// Sur le build local, garder les entrées de Chrome et piloter le temps du jeu.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH || 'playwright')
const out = process.env.KEYS_PROOFS || 'docs/proofs/E9.7/keys'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
let browser
try {
  await mkdir(out, { recursive: true })
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-gpu'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const keys = page.keyboard
  const log = [], errors = [], external = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    if (new URL(route.request().url()).origin === origin) return route.continue()
    external.push(route.request().url())
    return route.abort()
  })
  await page.addInitScript(() => {
    let time = 0, queue = [], checkIdle
    const interval = window.setInterval.bind(window)
    window.setInterval = (fn, ms, ...args) => {
      if (ms !== 250) return interval(fn, ms, ...args)
      checkIdle = fn
      return 0
    }
    Math.random = () => .5
    Object.defineProperty(performance, 'now', { value: () => time })
    window.requestAnimationFrame = fn => queue.push(fn)
    window.advance = (ms, step = 25) => {
      for (let i = 0; i < ms; i += step) {
        time += step
        const pending = queue
        queue = []
        pending.forEach(fn => fn(time))
        if (time % 250 === 0) checkIdle()
      }
    }
  })
  await page.goto(origin)
  await page.evaluate(() => document.fonts.ready)
  const advance = ms => page.evaluate(ms => window.advance(ms), ms)
  const capture = name => page.screenshot({ path: out + '/' + name + '.png' })
  async function check(label, screen, distances = []) {
    const state = await page.evaluate(() => {
      const visible = id => !document.getElementById(id).hidden
      const screen = visible('title') ? 'title' : visible('results') ? 'results'
        : visible('scare') ? 'scare' : !visible('signal') ? 'hard'
        : document.querySelectorAll('#field .walker').length === 2 ? 'duel' : 'solo'
      const walkers = visible('game') ? [...document.querySelectorAll('#field .walker')] : []
      return { screen, warning: visible('idle-warning'), distances: walkers.map(w => Number(w.dataset.distance)),
        poses: walkers.map(w => w.dataset.pose) }
    })
    assert.equal(state.screen, screen, label)
    assert.equal(state.warning, false, label)
    if (distances.length) assert.deepEqual(state.distances, distances, label)
    log.push({ label, ...state })
    return state.poses
  }

  await keys.down('h')
  await advance(250)
  await check('H', 'hard', [4])
  await keys.up('h')
  await advance(250)
  assert.deepEqual(await check('Arrêt', 'hard', [4]), ['still'])
  await keys.down('Space')
  await advance(250)
  assert.deepEqual(await check('Reprise avec Espace', 'hard', [8]), ['walking'])
  await capture('reprise')
  await keys.down('h')
  await advance(250)
  await check('Espace et H', 'hard', [12])
  await keys.up('Space')
  await advance(250)
  await check('H reste enfoncé', 'hard', [16])
  await keys.down('Space')
  await keys.up('h')
  await advance(250)
  await check('Espace reste enfoncé', 'hard', [20])
  await advance(1750)
  await check('Prise sous Espace', 'scare')
  await advance(1500)
  await keys.down('Space')
  await check('Répétition pendant la saisie', 'results')
  assert(await page.locator('#result-mode .hard-badge').isVisible())
  assert.equal(await page.inputValue('#tag'), '')
  await capture('resultat')
  await keys.type('EYE')
  await keys.press('Enter')
  assert(await page.locator('#tag-form').isHidden())
  for (let i = 0; i < 5; i++) {
    await keys.down('Space')
    await advance(250)
  }
  await check('Répétitions après validation du tag', 'results')
  await keys.up('Space')
  await check('Relâchement', 'results')
  await keys.press('Space')
  await check('Nouvel appui', 'title')

  const button = await page.locator('#hard').boundingBox()
  await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2)
  await advance(250)
  await check('Clic sur HARD', 'hard', [0])
  await keys.down('Space')
  await advance(500)
  await check('Clic puis Espace', 'hard', [8])
  // Saut d’horloge sans images intermédiaires pour franchir le délai du stand.
  await page.evaluate(() => window.advance(46000, 46000))
  await check('Espace tenu au-delà de 45 s', 'hard', [8.8])
  await keys.up('Space')
  // Forcer aussi le cas où Chrome n’a pas encore retiré le focus du bouton.
  await page.dispatchEvent('#hard', 'keydown', { key: ' ', code: 'Space' })
  await advance(250)
  await check('Événement Espace ciblant le bouton HARD', 'hard', [12.8])
  await page.dispatchEvent('#hard', 'keyup', { key: ' ', code: 'Space' })
  await page.evaluate(() => window.advance(46000, 46000))
  await check('Inactivité après relâchement', 'title')
  await page.focus('#hard')
  await keys.press('Enter')
  await check('Entrée sur HARD', 'title')
  await keys.down('Space')
  await advance(250)
  await check('Espace avec le focus sur HARD', 'solo', [4])
  await keys.up('Space')
  await keys.press('Escape')
  await keys.down('Space')
  await advance(250)
  await check('Espace à l’accueil', 'solo', [4])
  await keys.up('Space')
  await keys.down('h')
  await advance(250)
  await check('H ignoré en solo', 'solo', [4])
  await keys.up('h')
  await keys.press('Escape')
  await keys.down('a')
  await advance(250)
  await check('A en duel', 'duel', [4, 0])
  await keys.up('a')
  await keys.down('l')
  await advance(250)
  await check('L en duel', 'duel', [4, 4])
  await keys.up('l')
  await keys.down('h')
  await keys.down('Space')
  await advance(250)
  await check('H et Espace ignorés en duel', 'duel', [4, 4])

  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  await writeFile(out + '/chrome.json', JSON.stringify({ chrome: browser.version(), log, errors, external }, null, 2) + '\n')
  console.log(browser.version(), log.length, 'contrôles validés')
} finally {
  await browser?.close()
  await server.close()
}
