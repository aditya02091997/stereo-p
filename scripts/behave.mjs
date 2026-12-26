// Checks gestures, focus and keys in real Chrome. Start `npm run dev:fake` first.
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome' })
let failed = 0
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, detail) }
async function open(query, view = { width: 390, height: 844 }) {
  const page = await browser.newPage({ viewport: view })
  page.setDefaultTimeout(5000)
  await page.goto(`http://127.0.0.1:5173/?colour=blue&${query}`)
  return page
}
const state = (page) => page.evaluate(() => { const s = window.fake.state; return { ms: s.ms, at: s.at, playing: s.playing, name: s.queue[s.at]?.name } })
const seeks = (page) => page.evaluate(() => window.fake.requests.filter((r) => r.path.endsWith('/seek')).length)
const settled = (page) => page.evaluate(() => Promise.all(document.querySelector('.stage').getAnimations().map((a) => a.finished)))
async function circle(page, turns, from = 0) {
  const box = await page.locator('.ring').boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2, r = box.width * 0.37
  const go = (a) => [x + r * Math.cos(a), y + r * Math.sin(a)]
  await page.mouse.move(...go(from))
  await page.mouse.down()
  const steps = Math.round(Math.abs(turns) * 40)
  for (let i = 1; i <= steps; i++) await page.mouse.move(...go(from + (turns * 2 * Math.PI * i) / steps))
  await page.mouse.up()
  await page.waitForTimeout(300)
}

async function wheel() {
  const page = await open('song=6&at=60&paused')
  await page.getByRole('button', { name: /Open player/ }).click()
  await page.waitForSelector('.ring')
  await settled(page) // the player slides in first
  await circle(page, 1, Math.PI / 4)
  const after = await state(page)
  check('circling moves through the song', after.ms > 120_000 && after.ms < 160_000, `${after.ms} ms`)
  check('and tells Spotify once, on release', (await seeks(page)) === 1)
  check('and does not press the button it ends on', after.at === 6 && !after.playing)
  await page.getByRole('button', { name: 'Open song menu' }).click()
  await page.getByRole('list', { name: 'Songs' }).waitFor()
  await circle(page, 1, 0)
  const label = await page.getByRole('button', { name: /^Play / }).last().getAttribute('aria-label')
  await page.locator('.player > button[aria-label^="Play "]').click()
  await page.waitForTimeout(800)
  const now = await state(page)
  check('circling scrolls the menu, centre plays the choice', label !== null && now.at > 0 && now.playing, now.name)
  await page.close()
}
async function slider() {
  const page = await open('song=8&at=10')
  await page.waitForSelector('.stage')
  await page.waitForTimeout(500)
  const box = await page.locator('.seek input').boundingBox()
  await page.mouse.move(box.x + 30, box.y + 20)
  await page.mouse.down()
  for (let i = 1; i <= 20; i++) await page.mouse.move(box.x + 30 + i * 8, box.y + 20)
  check('dragging sends nothing yet', (await seeks(page)) === 0)
  await page.mouse.up()
  await page.waitForTimeout(300)
  const s = await state(page)
  check('letting go sends one seek', (await seeks(page)) === 1 && Math.abs(s.ms / 200_000 - 0.53) < 0.06, `${Math.round(s.ms / 1000)}s of 200s`)
  await page.close()
}
async function still() {
  const page = await open('song=0&at=30')
  await page.waitForSelector('.stage')
  await page.waitForTimeout(600)
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.animationName === 'spin').length)
  check('record turns while playing', (await running()) === 1)
  // Watch which parts of the drawing change over two seconds.
  const changed = await page.evaluate(() => new Promise((done) => {
    let count = 0
    const total = document.querySelectorAll('.art *').length
    const watch = new MutationObserver((list) => (count += list.length))
    watch.observe(document.querySelector('.art'), { subtree: true, childList: true, attributes: true, characterData: true })
    setTimeout(() => done({ count, total }), 2000)
  }))
  check('only moving parts are redrawn', changed.count > 0 && changed.count < 20, `${changed.count} changes in 2s, ${changed.total} shapes`)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.waitForTimeout(300)
  check('record stops when paused', (await running()) === 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.waitForTimeout(300)
  check('and stays still with reduced motion', (await running()) === 0)
  await page.close()
}
async function keys() {
  const page = await open('song=2&at=30')
  await page.waitForSelector('.stage')
  await page.getByRole('button', { name: 'Change player and colour' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(500)
  let inside = true
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    inside &&= await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('dialog'))
  }
  check('the sheet holds focus', inside)
  await page.getByRole('button', { name: 'Pink' }).click()
  const meta = await page.evaluate(() => [document.querySelector('meta[name=theme-color]').content, localStorage.getItem('remote.colour')])
  check('colour applies and is saved', meta[0] === '#FFBCD1' && meta[1] === 'pink', meta.join(' '))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(200)
  check('Escape closes it and returns focus', await page.evaluate(() => !document.querySelector('dialog') && document.activeElement?.getAttribute('aria-label') === 'Change player and colour'))
  await page.close()
}
async function places() {
  for (const view of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
    const all = new Set()
    for (const song of [0, 1, 2, 4, 6, 8]) {
      const page = await open(`song=${song}`, view)
      await page.waitForSelector('.stage')
      await settled(page)
      all.add(await page.evaluate(() => JSON.stringify(['Back to songs', 'Change player and colour', 'Open in Spotify', 'Shuffle', 'Previous song', 'Pause', 'Next song', 'Repeat, off', 'Position in song'].map((n) => { const r = document.querySelector(`[aria-label="${n}"]`).getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10) }))))
      await page.close()
    }
    check(`controls sit in the same place in all six players at ${view.width}x${view.height}`, all.size === 1, all.size > 1 ? [...all].join('\n') : '')
  }
}
async function radio() {
  const page = await open('song=1&at=60')
  await page.waitForSelector('.stage')
  await settled(page)
  const place = await page.getByRole('button', { name: /^Radio band/ }).evaluate((b) => [b.offsetLeft, b.offsetTop, b.offsetWidth, b.offsetHeight].join())
  check('the band switch is where the drawing has it', place === '208,448,88,48', place)
  const before = await state(page)
  await page.getByRole('button', { name: 'Radio band, FM. Switch to AM' }).focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(300)
  const after = await state(page)
  check('it works from the keyboard, and the song carries on', (await page.getByRole('button', { name: 'Radio band, AM. Switch to FM' }).count()) === 1 && after.at === before.at && after.playing && after.ms >= before.ms && (await seeks(page)) === 0)
  const cover = await page.evaluate(() => {
    const image = document.querySelector('.art image'), box = image.getBoundingClientRect()
    const later = [...document.querySelectorAll('.art *')].filter((e) => image.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING && !e.closest('defs, clipPath') && e.getBBox && e.childElementCount === 0)
    const over = later.filter((e) => { const b = e.getBoundingClientRect(); return b.left < box.right - 1 && b.right > box.left + 1 && b.top < box.bottom - 1 && b.bottom > box.top + 1 })
    return { square: Math.abs(box.width - box.height) < 0.1, over: over.length }
  })
  check('the radio’s cover is square with nothing over it', cover.square && cover.over === 0, JSON.stringify(cover))
  await page.close()
}
async function picker() {
  const page = await open('song=8')
  await page.waitForSelector('.stage')
  await settled(page)
  const ms = await page.evaluate(async () => {
    const from = performance.now()
    document.querySelector('[aria-label="Change player and colour"]').click()
    while (document.querySelectorAll('.six img').length < 6) await new Promise(requestAnimationFrame)
    await Promise.all([...document.querySelectorAll('.six img')].map((image) => image.decode()))
    return performance.now() - from
  })
  check('the player sheet opens quickly, pictures and all', ms < 300, `${Math.round(ms)} ms`)
  await page.getByRole('button', { name: 'Click-wheel player for every song' }).click()
  await page.getByRole('button', { name: 'Done' }).click()
  await page.waitForTimeout(300)
  await circle(page, 0.5, Math.PI / 4)
  check('the wheel gesture works for a 2021 song', (await seeks(page)) === 1)
  await page.close()
}
const results = await Promise.allSettled([wheel(), slider(), still(), keys(), places(), radio(), picker()])
for (const r of results) if (r.status === 'rejected') check('ran', false, String(r.reason).slice(0, 400))
await browser.close()
process.exitCode = failed ? 1 : 0
