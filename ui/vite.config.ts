import { copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import solid from 'vite-plugin-solid'
import tailwindcss from '@tailwindcss/vite'

// Browser requests stay same-origin in development and Vite proxies them to
// the local Fuseki instance (`devbox run fuseki:dev`). This avoids needing
// CORS on Fuseki and keeps the development endpoint relative.
const fusekiDev = `http://127.0.0.1:${process.env.FUSEKI_DEV_PORT ?? '3031'}`

// GitHub Pages serves 404.html for unknown paths. Copying index.html there
// lets the client-side router handle deep links such as /people/123.
function spaFallback(): Plugin {
  let outDir = 'dist'
  return {
    name: 'spa-fallback-404',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      await copyFile(resolve(outDir, 'index.html'), resolve(outDir, '404.html'))
    },
  }
}

export default defineConfig({
  plugins: [solid(), tailwindcss(), spaFallback()],
  server: {
    proxy: {
      '/catalog': {
        target: fusekiDev,
        changeOrigin: true,
      },
    },
  },
  define: {
    global: 'globalThis',
  },
})
