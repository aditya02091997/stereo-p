// Makes every home screen icon from assets/icon-1024.png, using the Chrome already on this computer.
// The live icons go in public. The UAT ones, with a badge, go in assets/uat, so the live app never carries them.
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const picture = `data:image/png;base64,${readFileSync('assets/icon-1024.png').toString('base64')}`
const BLUE = '#ACD2FB' // the icon's own background
// Low and centred, so it stays inside the circle Android may cut.
const BADGE = '<b style="position:fixed;left:26vw;width:48vw;top:61vw;height:17vw;border-radius:9vw;background:#C81E3A;color:#fff;font:800 13vw/17vw Arial,sans-serif;text-align:center">UAT</b>'
mkdirSync('assets/uat', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
// Android can cut icons to a circle, so the maskable one keeps the whole drawing inside it.
for (const [file, size, scale] of [['favicon', 48, 1], ['apple-touch-icon', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-maskable-512', 512, 0.83]]) for (const [folder, badge] of [['public', ''], ['assets/uat', BADGE]]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0;height:100vh;display:grid;place-items:center;background:${BLUE}}img{width:${scale * 100}vw;display:block}</style><img src="${picture}">${badge}`)
  await page.waitForFunction(() => document.querySelector('img').complete)
  await page.screenshot({ path: `${folder}/${file}.png` })
}
await browser.close()
