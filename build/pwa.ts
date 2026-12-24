import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { APP_DESCRIPTION, APP_NAME, APP_SHORT_NAME } from '../src/app-info.ts'

const START_COLOUR = '#FFE28A' // butter yellow, until she picks her own
const ICON_COLOUR = '#ACD2FB' // Android's opening screen, so the icon blends in

const manifest = JSON.stringify(
  {
    id: '/',
    name: APP_NAME,
    short_name: APP_SHORT_NAME,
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
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      building = config.command === 'build' && !process.env.VITEST
    },
    transformIndexHtml: (html) =>
      html.replaceAll('%APP_NAME%', APP_NAME).replaceAll('%APP_SHORT_NAME%', APP_SHORT_NAME).replaceAll('%START_COLOUR%', START_COLOUR),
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
