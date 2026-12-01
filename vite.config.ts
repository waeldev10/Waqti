import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { Plugin } from 'vite'
import { defineConfig } from 'vite'

const publicAssetManifest: Plugin = {
  name: 'waqti-public-asset-manifest',
  generateBundle(_options, bundle) {
    const files = Object.keys(bundle).filter((file) => file !== 'index.html' && !file.endsWith('.map'))
    const manifest = Object.fromEntries(files.map((file) => [file, { file }]))
    this.emitFile({ type: 'asset', fileName: 'asset-manifest.json', source: JSON.stringify(manifest) })
  },
}

export default defineConfig({
  base: '/',
  build: { manifest: false },
  devtools: { apply: 'serve' },
  plugins: [react(), tailwindcss(), publicAssetManifest],
})
