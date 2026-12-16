/** Shared by vitest.integration.config.mts (worker env) and global-setup.ts (migrations). */
export const TEST_DATABASE_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgresql://challengeu:challengeu_test@localhost:5433/challengeu_test?schema=public&connection_limit=20';

export const TEST_JWT_SECRET = 'integration-tests-secret-0123456789';
