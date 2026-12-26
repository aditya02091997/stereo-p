// Redraws the six small pictures in the "Player and colour" sheet, in each colour. Run it again after changing a player's drawing.
// Start `npm run dev:fake` first, then: node scripts/pictures.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const out = 'public/players'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
let bytes = 0
for (const colour of ['butter', 'pink', 'lilac', 'blue']) {
  for (const player of ['turntable', 'radio', 'cassette', 'cd', 'wheel', 'modern']) {
    await page.goto(`http://127.0.0.1:5173/?sample&player=${player}&colour=${colour}`)
    await page.waitForSelector(`.stage[data-era=${player}]`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(400)
    const shot = (await page.screenshot()).toString('base64')
    // Three times the size it is shown at, for sharp phone screens.
    const small = await page.evaluate(async (data) => {
      const image = new Image()
      image.src = `data:image/png;base64,${data}`
      await image.decode()
      const canvas = Object.assign(document.createElement('canvas'), { width: 222, height: 480 })
      const brush = canvas.getContext('2d')
      brush.imageSmoothingQuality = 'high'
      brush.drawImage(image, 0, 0, 222, 480)
      return canvas.toDataURL('image/webp', 0.86).split(',')[1]
    }, shot)
    const file = Buffer.from(small, 'base64')
    bytes += file.length
    writeFileSync(`${out}/${player}-${colour}.webp`, file)
  }
}
await browser.close()
console.log(`24 pictures, ${Math.round(bytes / 1024)} KB`)
