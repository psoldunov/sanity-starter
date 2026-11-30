/// <reference types="bun" />

/**
 * @file Loads Bun's ambient declarations, which is what makes
 * `import { test } from 'bun:test'` resolve under `tsc --noEmit`: TypeScript
 * does not pick `@types/bun` up automatically here.
 */

