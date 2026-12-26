// Takes screenshots of the app against the fake Spotify, next to the prototype.
// Start `npm run dev:fake` first, then: node scripts/shots.mjs <output folder> [filter]
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const out = resolve(process.argv[2] ?? 'shots')
const filter = process.argv[3] ?? ''
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const ERAS = { turntable: 0, radio: 1, 'radio-paused': 1, 'radio-am': 1, cassette: 2, cd: 4, wheel: 6, touch: 8 }
const SONG = [221, 256, 207, 242, 214, 249, 235, 218, 200]
const SIZES = { tall: [390, 844], short: [375, 667] }
const problems = new Set()
const jobs = ['butter', 'pink', 'lilac', 'blue'].flatMap((colour) => Object.entries(ERAS).flatMap(([era, song]) => ['tall', 'short', 'proto'].map((size) => ({ colour, era, song, size, name: `${era}-${colour}-${size}` }))))
  .filter(({ name }) => name.includes(filter))

async function shoot({ colour, era, song, size, name }) {
  const [width, height] = SIZES[size] ?? SIZES.tall
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(8000)
  try {
    if (size === 'proto') {
      await page.goto(pathToFileURL(resolve('../V1.1/release-1.1/design/index.html')).href)
      // `S`, `paint` and `reset` are the prototype's own globals.
      await page.evaluate(([c, i, more]) => { const s = document.createElement('script'); s.textContent = `S.theme='${c}';reset(Q(${i},${more}));paint()`; document.body.append(s) }, [colour, song, JSON.stringify({ playing: !era.includes('paused'), band: era.includes('am') ? 'AM' : 'FM' })])
      await page.waitForTimeout(500)
      await page.locator('#live-phone').screenshot({ path: `${out}/${name}.png` })
    } else {
      page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.add(m.text().slice(0, 300)))
      page.on('pageerror', (e) => problems.add(String(e)))
      await page.goto(`http://127.0.0.1:5173/?song=${song}&at=${Math.round(SONG[song] * 0.4)}&colour=${colour}${era.includes('paused') ? '&paused' : ''}${era.includes('am') ? '&band=AM' : ''}`)
      if (era.includes('paused')) await page.getByRole('button', { name: /Open player/ }).click()
      await page.waitForSelector('.stage')
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${out}/${name}.png` })
    }
  } catch (error) { problems.add(`${era} ${size}: ${String(error).slice(0, 200)}`) }
  await page.close()
}
// Four at a time: quick, without slowing the computer enough to change what is on screen.
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await shoot(jobs.shift()) }))
await browser.close()
console.log(problems.size ? [...problems].join('\n') : 'No console problems.')
