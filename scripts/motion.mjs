// Measures the moving parts frame by frame in real Chrome, to prove none of them jumps. Start `npm run dev:fake` first.
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome' })
let failed = 0
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, detail) }
async function open(query, extra = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...extra })
  page.setDefaultTimeout(6000)
  await page.goto(`http://127.0.0.1:5173/?colour=butter&at=60&${query}`)
  await page.waitForSelector('.stage')
  await page.waitForTimeout(700)
  return page
}
/** Reads a value from every matching part on every frame. Meanwhile, the given buttons are pressed. */
async function watch(page, selector, seconds, press = []) {
  const running = page.evaluate(([css, ms]) => new Promise((done) => {
    const parts = [...document.querySelectorAll(css)]
    const frames = []
    const clock = () => [...document.querySelectorAll('.stage .art text')].map((t) => t.textContent).join('|')
    const said = new Set()
    const from = performance.now()
    const look = (at) => {
      frames.push({ at, values: parts.map((part) => { const s = getComputedStyle(part), m = new DOMMatrix(s.transform); return { turn: Math.atan2(m.b, m.a) * 180 / Math.PI, tall: Math.hypot(m.c, m.d), light: +s.opacity } }) })
      said.add(clock())
      if (performance.now() - from < ms) requestAnimationFrame(look)
      else done({ frames, updates: said.size - 1, kept: parts.every((part) => part.isConnected) && document.querySelectorAll(css).length === parts.length })
    }
    requestAnimationFrame(look)
  }), [selector, seconds * 1000])
  for (const name of press) { await page.waitForTimeout(900); await page.getByRole('button', { name }).click() }
  return running
}
/** The fastest change between two frames, for one second. */
const fastest = (frames, part, round = Infinity) => {
  let most = 0
  for (let i = 1; i < frames.length; i++) {
    const gap = Math.max(8, frames[i].at - frames[i - 1].at)
    frames[i].values.forEach((now, k) => {
      let change = Math.abs(now[part] - frames[i - 1].values[k][part])
      if (change > round / 2) change = round - change
      most = Math.max(most, (change / gap) * 1000)
    })
  }
  return most
}

async function needle() {
  const page = await open('song=1')
  // Nine seconds covers a whole 7 second round, so the repeat is measured too.
  const { frames, updates, kept } = await watch(page, '.ndl', 9, ['Shuffle', /Radio band/, /^Repeat/, /Radio band/])
  const speed = fastest(frames, 'turn', 360)
  // The pattern's own steepest part is 19° a second. Starting again would show as hundreds.
  check('radio: the needle never jumps', kept && updates >= 8 && speed < 25, `${frames.length} frames, ${updates} updates, fastest ${speed.toFixed(1)}° a second`)
  await page.close()
}
async function lights() {
  const page = await open('song=2')
  const { frames, updates, kept } = await watch(page, '.lit', 7, ['Shuffle', /^Repeat/])
  let gaps = 0, apart = 0
  const levels = new Set()
  for (const { values } of frames) {
    const rows = [values.slice(0, 12), values.slice(12)].map((row) => row.map((v) => v.light > 0.5))
    const level = rows.map((row) => { const first = row.indexOf(false); return first < 0 ? 12 : first })
    rows.forEach((row, r) => { if (row.slice(level[r]).some(Boolean)) gaps++ })
    levels.add(level[0])
    apart = Math.max(apart, Math.abs(level[0] - level[1]))
  }
  check('cassette: the lights fill from the left with no gaps', kept && frames[0].values.length === 24 && gaps === 0 && levels.size >= 6, `${frames.length} frames, ${updates} updates, ${gaps} gaps, levels ${[...levels].sort((a, b) => a - b)}, rows up to ${apart} apart`)
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.waitForTimeout(300)
  check('cassette: all the lights are off while paused', (await page.locator('.lit').count()) === 0)
  await page.close()
}
async function others() {
  const spin = async (name, song, turnsPerSecond) => {
    const page = await open(`song=${song}`)
    const { frames, kept } = await watch(page, '.spin', 5, ['Shuffle', /^Repeat/])
    const speed = fastest(frames, 'turn', 360)
    check(`${name}: turns evenly`, kept && speed < turnsPerSecond * 360 * 1.6, `fastest ${speed.toFixed(0)}° a second, meant to be ${(turnsPerSecond * 360).toFixed(0)}°`)
    await page.close()
  }
  const bars = async (name, song, selector) => {
    const page = await open(`song=${song}`)
    const { frames, kept } = await watch(page, selector, 8, ['Shuffle', /^Repeat/])
    const speed = fastest(frames, 'tall')
    check(`${name}: bars never jump`, kept && speed < 3, `fastest ${speed.toFixed(2)} of their height a second`)
    await page.close()
  }
  await Promise.all([spin('turntable', 0, 1 / 1.8), spin('cassette', 2, 1 / 3.2), spin('CD player', 4, 1 / 1.1), bars('CD player', 4, '.bar'), bars('touchscreen', 8, '.art rect[rx="1.8"]')])
}
async function stopped() {
  const moving = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect.target.closest('.art')).length)
  const results = await Promise.all(['turntable', 'radio', 'cassette', 'cd', 'wheel', 'modern'].map(async (player) => {
    const page = await open(`song=8&player=${player}`)
    const playing = await moving(page)
    await page.getByRole('button', { name: 'Pause' }).click()
    await page.waitForTimeout(900)
    const paused = await moving(page)
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForTimeout(500)
    const reduced = await moving(page)
    await page.close()
    return { player, playing, paused, reduced }
  }))
  check('everything stops when paused, and with reduced motion', results.every((r) => r.paused === 0 && r.reduced === 0 && (r.playing > 0 || r.player === 'wheel')), results.map((r) => `${r.player} ${r.playing}/${r.paused}/${r.reduced}`).join(', '))
}
// In turns, so that measuring many players at once doesn't drop frames.
for (const group of [[needle, lights], [others], [stopped]]) {
  for (const r of await Promise.allSettled(group.map((job) => job()))) if (r.status === 'rejected') check('ran', false, String(r.reason).slice(0, 400))
}
await browser.close()
process.exitCode = failed ? 1 : 0
