// Checks the Back button in real Chrome. Start `npm run dev:fake` first.
// `node scripts/back.mjs signin <address>` checks Back after sign-in, on a real build with Spotify's pages replaced.
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: 'chrome' })
let failed = 0
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : detail) }
const view = { viewport: { width: 390, height: 844 } }
const title = (page) => page.evaluate(() => document.querySelector('main h1')?.textContent)
const steps = (page) => page.evaluate(() => history.state?.depth ?? 0)
const back = async (page, times = 1) => { await page.evaluate((n) => { for (let i = 0; i < n; i++) history.back() }, times); await page.waitForTimeout(350) }
const tap = async (page, name) => { await page.getByRole('button', { name }).first().click(); await page.waitForTimeout(350) }
async function open(query = '') {
  const page = await browser.newPage(view)
  page.setDefaultTimeout(6000)
  page.on('pageerror', (e) => check('no errors on the page', false, e.message))
  await page.goto(`http://127.0.0.1:5173/?colour=blue&${query}`)
  await page.getByRole('heading').first().waitFor()
  return page
}

async function walk() {
  const page = await open()
  await tap(page, 'Library')
  await tap(page, /^Rain/)
  await page.locator('.body').evaluate((e) => { e.scrollTop = 120 })
  const list = await title(page)
  const at = await page.locator('.body').evaluate((e) => e.scrollTop)
  await page.getByRole('button', { name: /^Play / }).nth(2).click()
  await page.waitForSelector('.stage')
  await page.waitForTimeout(300)
  await tap(page, 'Change player and colour')
  check('one step for each thing open', (await steps(page)) === 4, await steps(page))
  await back(page)
  check('Back closes only the panel', !(await page.locator('dialog').count()) && !!(await page.locator('.stage').count()))
  await tap(page, 'Change player and colour')
  await page.keyboard.press('Escape') // Chrome's own way of closing a panel, which Android's Back also uses
  await page.waitForTimeout(350)
  check('Chrome closing the panel closes nothing else', !(await page.locator('dialog').count()) && !!(await page.locator('.stage').count()) && (await steps(page)) === 3, await steps(page))
  await back(page)
  check('Back from the player returns to the playlist, music still on', (await title(page)) === list && await page.evaluate(() => window.fake.state.playing), await title(page))
  check('at the same place in the list', (await page.locator('.body').evaluate((e) => e.scrollTop)) === at)
  await back(page, 2)
  check('two presses at once go back two screens', (await title(page)) === 'Your most played', await title(page))
  check('nothing left, so the next Back leaves the app', (await steps(page)) === 0)
  await page.close()
}
async function reload() {
  const page = await open()
  await tap(page, 'Search')
  await page.reload()
  await page.getByRole('heading', { name: 'Your most played' }).waitFor()
  await page.waitForTimeout(400)
  check('reloading leaves no spare step', (await steps(page)) === 0, await steps(page))
  await page.evaluate(() => history.forward())
  await page.waitForTimeout(400)
  check('Forward does nothing', (await steps(page)) === 0 && (await title(page)) === 'Your most played')
  await page.close()
}
async function signIn(address, apple) {
  const who = apple ? 'iPhone' : 'Android'
  const context = await browser.newContext({ ...view, userAgent: apple ? 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1' : 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36' })
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
  // Spotify's pages, as three steps: sign in, approve, return.
  await context.route(/accounts\.spotify\.com\/(authorize|approve)/, (r) => {
    const url = new URL(r.request().url())
    const next = url.pathname === '/authorize' ? `/approve${url.search}` : `${address}/?code=x&state=${url.searchParams.get('state')}`
    return r.fulfill({ contentType: 'text/html', body: `<a id="next" href="${next.replaceAll('&', '&amp;')}">Next</a>` })
  })
  await context.route(/accounts\.spotify\.com\/api\/token/, (r) => r.fulfill({ headers: cors, json: { access_token: 'a', refresh_token: 'r', expires_in: 3600, scope: 'user-read-playback-state user-modify-playback-state user-top-read user-library-read playlist-read-private' } }))
  await context.route(/api\.spotify\.com/, (r) => r.fulfill({ headers: cors, json: { items: [], total: 0, devices: [] } }))
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  await page.goto(address)
  await page.evaluate(() => localStorage.setItem('remote.colour', 'blue'))
  await page.reload()
  await page.getByRole('button', { name: 'Keep using' }).click()
  await page.getByRole('button', { name: 'Connect Spotify' }).click()
  await page.locator('#next').click()
  await page.waitForURL(/approve/)
  await page.locator('#next').click()
  await page.locator('.tabs').waitFor()
  await page.waitForTimeout(2000)
  check(`${who}: signed in and on the app`, !!(await page.locator('.tabs').count()) && !page.url().includes('code='), page.url())
  await page.getByRole('button', { name: 'Library' }).click()
  await page.waitForTimeout(300)
  await back(page)
  check(`${who}: Back works after sign-in`, (await steps(page)) === 0 && !!(await page.locator('.tabs').count()))
  if (!apple) {
    await page.goBack().catch(() => {})
    await page.waitForTimeout(500)
    check(`${who}: the next Back leaves, and never shows Spotify's sign-in`, page.url() === 'about:blank', page.url())
  }
  await context.close()
}

const [mode, address] = process.argv.slice(2)
const jobs = mode === 'signin' ? [signIn(address, false), signIn(address, true)] : [walk(), reload()]
for (const result of await Promise.allSettled(jobs)) if (result.status === 'rejected') check('finished', false, String(result.reason).slice(0, 300))
await browser.close()
process.exit(failed ? 1 : 0)
