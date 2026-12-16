import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from './zod-validation.pipe';

const pipe = new ZodValidationPipe(z.object({ email: z.email(), name: z.string().trim() }));

describe('ZodValidationPipe', () => {
  it('returns the parsed value', () => {
    expect(pipe.transform({ email: 'a@b.co', name: '  Ada  ' })).toEqual({ email: 'a@b.co', name: 'Ada' });
  });

  it('rejects invalid input with 400 VALIDATION_FAILED and the zod issues as details', () => {
    let thrown: unknown;
    try {
      pipe.transform({ email: 'not-an-email', name: 'Ada' });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(BadRequestException);
    const exception = thrown as BadRequestException;
    expect(exception.getStatus()).toBe(400);
    expect(exception.getResponse()).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [expect.objectContaining({ path: ['email'] })],
    });
  });
});
