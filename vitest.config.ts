import { defineConfig } from 'vitest/config'

/**
 * Tests only.
 *
 * No React plugin and no build settings, because every module under test is
 * plain TypeScript, and none of it needs a document: the checks that read the
 * page are handed a parsed one, and everything tested here takes strings.
 * Anything that needs a rendered page — focus, scrolling, a live stream — is
 * still checked by hand, and this file does not pretend otherwise.
 */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
