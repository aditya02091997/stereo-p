// Checks the service worker on a production build. Give it the address of a running `vite preview`.
import { chromium } from 'playwright-core'

const site = process.argv[2] ?? 'http://127.0.0.1:4173'
const browser = await chromium.launch({ channel: 'chrome' })
const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
// Never contacts the real Spotify.
await context.route(/spotify\.com/, (route) => route.fulfill({ contentType: 'text/html', body: 'Spotify stand-in' }))
const page = await context.newPage()
page.setDefaultTimeout(8000)
let failed = 0
const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, detail) }

await page.goto(site)
await page.evaluate(async () => { await navigator.serviceWorker.ready; return true })
await page.waitForFunction(() => !!navigator.serviceWorker.controller)
await page.getByRole('heading', { name: 'Your music, your remote' }).waitFor()
await page.goto(`${site}/?code=secret-code&state=x`) // like coming back from Spotify
await page.getByText('didn’t finish').waitFor()
const saved = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url)))).flat())
check('saves only its own files', saved.length > 5 && saved.every((url) => url.startsWith(site) && !url.includes('code=')), `${saved.length} files`)
check('the one-time code is removed from the address', !page.url().includes('code='))
await page.getByRole('button', { name: 'Connect Spotify' }).click()
await page.waitForURL(/accounts\.spotify\.com/)
const asked = new URL(page.url()).searchParams
check('asks for exactly the five permissions', asked.get('scope').split(' ').length === 5 && asked.get('redirect_uri') === site, asked.get('scope'))
await page.goto(site)
const pending = await page.evaluate(() => [!!localStorage.getItem('remote.login'), Object.entries(sessionStorage)])
check('sign-in details survive leaving the page', pending[0] && pending[1].every(([key, value]) => key === 'remote.steps' && /^\d+$/.test(value)), JSON.stringify(pending[1].map(([key]) => key)))
await context.setOffline(true)
await page.reload()
await page.getByRole('heading', { name: 'You’re offline' }).waitFor()
check('opens with no internet and says so', true)
await context.setOffline(false)
await page.getByRole('heading', { name: /Connect Spotify|Your music/ }).waitFor()
check('carries on when the internet returns', true)
const cdp = await context.newCDPSession(page)
const { errors } = await cdp.send('Page.getAppManifest')
const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
check('Chrome finds nothing stopping an install', !errors.length && installabilityErrors.filter((e) => e.errorId !== 'in-incognito').length === 0, JSON.stringify(installabilityErrors))
await browser.close()
process.exitCode = failed ? 1 : 0
