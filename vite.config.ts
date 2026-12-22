import { defineConfig } from 'vite'
import { attachRelay } from './server/lan.ts'

export default defineConfig(({ mode }) => ({
  build: { outDir: mode === 'lan' ? 'dist-lan' : 'dist' },
  server: {
    watch: { ignored: ['**/test-results/**', '**/playwright-report/**', '**/dist-lan/**'] },
  },
  plugins: [
    {
      name: 'companion-local-tables',
      configureServer(server) {
        if (server.httpServer) attachRelay(server.httpServer)
      },
      configurePreviewServer(server) {
        if (mode === 'lan') attachRelay(server.httpServer)
      },
    },
  ],
}))
