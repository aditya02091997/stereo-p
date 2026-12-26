// Takes screenshots of every other screen. Start `npm run dev:fake` first: node scripts/screens.mjs <output folder> [filter]
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'

const out = process.argv[2] ?? 'shots'
const filter = process.argv[3] ?? ''
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const button = (name) => (page) => page.getByRole('button', { name }).first().click()
const SCENES = {
  welcome: ['signin=out'], connect: ['signin=out', button('Keep using')], again: ['signin=old'], steps: ['signin=out', button('Install app')], pick: ['colour='],
  songs: [''], loading: ['slow=4000&song=99'], little: ['history=little'], none: ['history=none'], broken: ['broken=true'],
  library: ['song=6&paused', button('Library')], list: ['', button('Library'), button(/^Rain/)], search: ['', button('Search'), (p) => p.getByRole('searchbox').fill('night')],
  nothing: ['', button('Search'), (p) => p.getByRole('searchbox').fill('saffrn')], colour: ['song=2', button('Change player and colour')], device: ['song=8&devices=many', button(/Change device/)],
  wake: ['devices=none', button(/Play Late/)], premium: ['premium=false', button(/Play Late/)], kept: ['song=8&player=cassette', button('Change player and colour')], keptlist: ['player=cassette'], menu: ['', button(/Play Marine/), button('Open song menu')],
  awkwardhome: ['awkward=true'], ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => [`awkward${i}`, [`awkward=true&song=${i}&at=100`]])),
}
const problems = new Set()
const jobs = Object.entries({ tall: [390, 844], short: [375, 667] }).flatMap(([size, view]) => Object.entries(SCENES).map(([name, scene]) => ({ size, view, name, scene })))
  .filter(({ name, size }) => `${name}-${size}`.includes(filter))

async function shoot({ size, view: [width, height], name, scene: [query, ...steps] }) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: true })
  context.setDefaultTimeout(5000)
  const page = await context.newPage()
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.add(`${name}: ${m.text().slice(0, 300)}`))
  page.on('pageerror', (e) => problems.add(`${name}: ${e}`))
  try {
    await page.goto(`http://127.0.0.1:5173/?${query.includes('colour') ? '' : 'colour=pink&'}${query}`)
    await page.waitForTimeout(500)
    for (const step of steps) { await step(page); await page.waitForTimeout(700) }
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) problems.add(`${name}-${size}: scrolls sideways`)
    await page.screenshot({ path: `${out}/${name}-${size}.png` })
  } catch (error) { problems.add(`${name}-${size}: ${String(error).slice(0, 200)}`) }
  await context.close()
}
// Four at a time: quick, without slowing the computer enough to change what is on screen.
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await shoot(jobs.shift()) }))
await browser.close()
console.log(problems.size ? [...problems].join('\n') : 'No problems.')
