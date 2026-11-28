// import react from '@vitejs/plugin-react'
// import { defineConfig } from 'vite'

// // https://vite.dev/config/
// export default defineConfig({
//   devtools: {
//     // Remove this `apply` property to enable devtools for build as well
//     apply: 'serve',
//   },
//   plugins: [react()],
// })


import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [{ find: 'onnxruntime-web', replacement: 'onnxruntime-web/wasm' }],
    conditions: [
      'module',
      'browser',
      'development|production',
      'onnxruntime-web-use-extern-wasm',
    ],
  },
  optimizeDeps: {
    exclude: ['onnxruntime-web'],
  },
})
