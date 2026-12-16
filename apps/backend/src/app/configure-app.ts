import type { INestApplication } from '@nestjs/common';

export const GLOBAL_PREFIX = 'api';

/** Settings shared by main.ts and the integration tests, so both run the same app. */
export function configureApp(app: INestApplication): INestApplication {
  app.setGlobalPrefix(GLOBAL_PREFIX);
  app.enableShutdownHooks();
  return app;
}
