import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/eye-contact/' : './',
  build: { rollupOptions: { input: ['index.html', 'board.html'] } },
}))
