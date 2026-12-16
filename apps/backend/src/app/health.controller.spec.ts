import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('should report an ok status', () => {
    expect(new HealthController().check()).toEqual({ status: 'ok' });
  });
});
