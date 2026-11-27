import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
export default defineConfig({
  // vitest resolves its own vite@5 copy; this cast aligns plugin types across the two vite majors.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  plugins: [vue() as any],
  resolve: {
    alias: {
      // jsmediatags' "browser" field points at a nonexistent file, and its build2 entry
      // requires react-native-fs at load time. Use the self-contained browser bundle.
      jsmediatags: fileURLToPath(new URL('./node_modules/jsmediatags/dist/jsmediatags.min.js', import.meta.url)),
    },
  },
  server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 4173, allowedHosts: true },
  // main.ts boots via top-level await (settings/library must load before mount)
  build: { target: 'es2022' },
  test: { environment: 'jsdom', globals: true, include: ['tests/**/*.test.ts', 'src/**/*.test.ts'] },
})
