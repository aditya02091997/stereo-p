import { createHash } from 'node:crypto'
import { copyFileSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { APP_DESCRIPTION, nameFor } from '../src/app-info.ts'

// Only the UAT project on Vercel sets VITE_STAGE. Without it, this is the live app.
const stage = (process.env.VITE_STAGE ?? '').trim()
if (stage && stage !== 'uat') throw new Error(`VITE_STAGE must be "uat" or not set, but it is "${stage}".`)
const UAT = stage && (process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'made on this computer')
const UAT_ICONS = new URL('../assets/uat/', import.meta.url)
const APP_NAME = nameFor(UAT)

const START_COLOUR = '#FFE28A' // butter yellow, until she picks her own
const ICON_COLOUR = '#ACD2FB' // Android's opening screen, so the icon blends in

const manifest = JSON.stringify(
  {
    id: '/',
    name: APP_NAME,
    short_name: APP_NAME,
    description: APP_DESCRIPTION,
    lang: 'en',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: ICON_COLOUR,
    theme_color: START_COLOUR,
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  null,
  2,
)

const filesIn = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? filesIn(path) : [path]
  })

/** Writes the manifest, fills in the app name, and gives the service worker its exact list of files. */
export function pwa(): Plugin {
  let outDir = 'dist'
  let building = false
  return {
    name: 'pocket-pwa',
    config: () => ({ define: { __UAT__: JSON.stringify(UAT) } }),
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      building = config.command === 'build' && !process.env.VITEST
    },
    transformIndexHtml: (html) =>
      html.replaceAll('%APP_NAME%', APP_NAME).replaceAll('%APP_SHORT_NAME%', APP_NAME).replaceAll('%START_COLOUR%', START_COLOUR),
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_request, response) => {
        response.setHeader('Content-Type', 'application/manifest+json')
        response.end(manifest)
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest })
    },
    closeBundle() {
      if (!building) return
      // The badged icons take the place of the usual ones, before the files are listed below.
      if (UAT) for (const name of readdirSync(UAT_ICONS).filter((file) => file.endsWith('.png'))) copyFileSync(new URL(name, UAT_ICONS), join(outDir, name))
      const hash = createHash('sha256')
      const files = filesIn(outDir)
        .filter((path) => !/(^|\/)(sw\.js|\.DS_Store|_headers)$/.test(path) && !/\.(map|woff)$/.test(path)) // every phone that can install the app reads woff2
        .sort()
      for (const path of files) hash.update(relative(outDir, path)).update(readFileSync(path))
      const list = files.map((path) => '/' + relative(outDir, path).replaceAll('\\', '/')).map((path) => (path === '/index.html' ? '/' : path))
      const source = readFileSync(new URL('./sw.template.js', import.meta.url), 'utf8')
        .replace('"%VERSION%"', JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace('["%FILES%"]', JSON.stringify(list))
      writeFileSync(join(outDir, 'sw.js'), source)
    },
  }
}
