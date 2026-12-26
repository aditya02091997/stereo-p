// Checks that a name too long for a player rolls sideways, in real Chrome. Start `npm run dev:fake` first.
import { chromium } from 'playwright-core'

const shots = process.argv[2]
const browser = await chromium.launch({ channel: 'chrome' })
let failed = 0
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, detail) }
const look = (page) => page.evaluate(() => {
  const roll = document.querySelector('.stage .roll')
  if (!roll) return null
  const [one, two] = roll.querySelectorAll('text')
  const own = one.getBBox(), next = two.getBBox(), hole = document.getElementById(roll.parentElement.getAttribute('clip-path').slice(5, -1)).firstChild.getBBox()
  return { x: new DOMMatrix(getComputedStyle(roll).transform).e, text: one.textContent, apart: Math.round(next.x - own.x - own.width), top: own.y - hole.y, bottom: hole.y + hole.height - own.y - own.height, wider: own.width > hole.width, seconds: parseFloat(getComputedStyle(roll).animationDuration) }
})
async function open(query, extra = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...extra })
  page.setDefaultTimeout(6000)
  await page.goto(`http://127.0.0.1:5173/?colour=blue&at=10&${query}`)
  if (query.includes('paused')) await page.getByRole('button', { name: /Open player/ }).click()
  await page.waitForSelector('.stage')
  await page.waitForTimeout(700)
  return page
}
const long = { 'CD player': 'awkward=true&song=8', 'CD player, very long': 'awkward=true&song=2', 'click wheel': 'awkward=true&song=9', touchscreen: 'awkward=true&song=4', 'record, fourth line': 'awkward=true&song=7&player=turntable' }
const jobs = Object.entries(long).map(async ([name, query]) => {
  const page = await open(query)
  const first = await look(page)
  if (!first) return check(`${name}: rolls`, false, 'the name fits')
  await page.evaluate(() => { const a = document.querySelector('.roll').getAnimations()[0]; a.pause(); a.currentTime = a.effect.getTiming().duration * 0.6 })
  const middle = await look(page)
  if (shots) await page.screenshot({ path: `${shots}/name-${name.replaceAll(/\W+/g, '-')}.png` })
  await page.evaluate(() => { const a = document.querySelector('.roll').getAnimations()[0]; a.currentTime = a.effect.getTiming().duration * 0.9999 })
  const end = await look(page)
  check(`${name}: rests, then rolls the whole name past`, first.x === 0 && middle.x < -20 && first.wider && end.x < middle.x && first.apart >= 30 && first.apart <= 42, `${first.text} (${first.seconds}s, gap ${first.apart})`)
  await page.close()
})
jobs.push((async () => { const page = await open('song=4'); check('a name that fits stays still', (await look(page)) === null); await page.close() })())
jobs.push((async () => { const page = await open('awkward=true&song=8&paused'); check('paused: still, and ends in …', (await look(page)) === null && (await page.locator('.stage .art').textContent()).includes('…')); await page.close() })())
jobs.push((async () => { const page = await open('awkward=true&song=8', { reducedMotion: 'reduce' }); check('reduced motion: still, and ends in …', (await look(page)) === null && (await page.locator('.stage .art').textContent()).includes('…')); await page.close() })())
jobs.push((async () => { const page = await open('awkward=true&song=7'); check('radio: a long name ends in …, clear of the year', (await look(page)) === null && await page.evaluate(() => { const all = [...document.querySelectorAll('.stage .art text')], year = all.find((t) => t.textContent === '1979').getBBox(); return all.filter((t) => t.textContent.endsWith('…')).length === 2 && all.every((t) => { const b = t.getBBox(); return t.textContent === '1979' || b.x + b.width <= year.x || b.y + b.height <= year.y + 4 || b.y >= year.y + year.height }) })); await page.close() })())
for (const result of await Promise.allSettled(jobs)) if (result.status === 'rejected') check('finished', false, String(result.reason).slice(0, 300))
await browser.close()
process.exit(failed ? 1 : 0)
