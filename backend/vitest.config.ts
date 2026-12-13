import { defineConfig } from 'vitest/config'

export default defineConfig({
  envDir: false,
  test: {
    setupFiles: ['./test/setup.ts'],
    coverage: { provider: 'v8', include: ['src/**/*.ts'] },
  },
})
