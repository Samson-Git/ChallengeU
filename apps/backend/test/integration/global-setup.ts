import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import { TEST_DATABASE_URL } from './test-env';

const WORKSPACE_ROOT = resolve(import.meta.dirname, '../../../..');

/** Brings the test database schema up to date. Tests then TRUNCATE between cases (no `migrate reset`). */
export default function setup(): void {
  execSync('npx prisma migrate deploy', {
    cwd: WORKSPACE_ROOT,
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });
}
