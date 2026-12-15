import { defineConfig } from 'vitest/config'
export default defineConfig({
  define: {
    __BUILD_NUMBER__: 0,
    __BUILD_HASH__: '"test"',
    __BUILD_DATE__: '"test"',
  },
  test: { include: ['src/**/*.test.ts'] },
})
