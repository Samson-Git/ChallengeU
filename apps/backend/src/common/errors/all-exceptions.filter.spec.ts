import { ArgumentsHost, BadRequestException, Logger, UnauthorizedException } from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';
import { AllExceptionsFilter } from './all-exceptions.filter';
import { DomainError } from './domain-error';

class BookingLimitReachedError extends DomainError {
  readonly code = 'BOOKING_LIMIT_REACHED';
}

function setup() {
  const reply = vi.fn();
  const response = {};
  const filter = new AllExceptionsFilter({ httpAdapter: { reply } } as unknown as HttpAdapterHost);
  const host = { switchToHttp: () => ({ getResponse: () => response }) } as unknown as ArgumentsHost;
  const send = (exception: unknown) => {
    filter.catch(exception, host);
    const [res, body, status] = reply.mock.calls[0];
    expect(res).toBe(response);
    return { body, status };
  };
  return { send };
}

describe('AllExceptionsFilter', () => {
  afterEach(() => vi.restoreAllMocks());

  it('maps a DomainError to its HTTP status and code', () => {
    const { body, status } = setup().send(new BookingLimitReachedError('Limit of 3 reached'));
    expect(status).toBe(422);
    expect(body).toEqual({ statusCode: 422, code: 'BOOKING_LIMIT_REACHED', message: 'Limit of 3 reached' });
  });

  it('derives the code from the status of a plain HttpException', () => {
    const { body, status } = setup().send(new UnauthorizedException('Missing bearer token'));
    expect(status).toBe(401);
    expect(body).toEqual({ statusCode: 401, code: 'UNAUTHENTICATED', message: 'Missing bearer token' });
  });

  it('keeps the code and details carried by an HttpException response', () => {
    const details = [{ path: ['email'] }];
    const { body } = setup().send(
      new BadRequestException({ code: 'VALIDATION_FAILED', message: 'Request validation failed', details }),
    );
    expect(body).toEqual({ statusCode: 400, code: 'VALIDATION_FAILED', message: 'Request validation failed', details });
  });

  it('turns an unknown error into a 500 INTERNAL_ERROR, logging the stack without leaking it', () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const error = new Error('connection refused at 10.0.0.1');

    const { body, status } = setup().send(error);

    expect(status).toBe(500);
    expect(body).toEqual({ statusCode: 500, code: 'INTERNAL_ERROR', message: 'Internal server error' });
    expect(log).toHaveBeenCalledWith('Unhandled exception', error.stack);
  });
});
