import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL, TEST_JWT_SECRET } from './test/integration/test-env';

/** Integration tests against the real PostgreSQL test database (docker compose service postgres-test). */
export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/apps/backend-integration',
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    name: 'backend-integration',
    watch: false,
    globals: true,
    environment: 'node',
    include: ['test/integration/**/*.int-spec.ts'],
    globalSetup: ['test/integration/global-setup.ts'],
    // One shared database: files must not run at the same time.
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
    reporters: ['default'],
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: TEST_JWT_SECRET,
    },
  },
}));
