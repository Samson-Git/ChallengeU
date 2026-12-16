import type { INestApplication } from '@nestjs/common';
import request, { type Response } from 'supertest';
import type { DirectoryUser } from '../../../src/modules/users';

export type Api = ReturnType<typeof apiFor>;

/** Tiny supertest wrapper: paths are relative to /api, `token` is an optional bearer token. */
export function apiFor(app: INestApplication) {
  const server = app.getHttpServer();
  const auth = (test: request.Test, token?: string) => (token ? test.set('authorization', `Bearer ${token}`) : test);
  return {
    get: (path: string, token?: string) => auth(request(server).get(`/api${path}`), token),
    post: (path: string, token?: string, body?: object) => auth(request(server).post(`/api${path}`), token).send(body ?? {}),
    patch: (path: string, token?: string, body?: object) => auth(request(server).patch(`/api${path}`), token).send(body ?? {}),
  };
}

export async function tokenFor(api: Api, user: Pick<DirectoryUser, 'email'>): Promise<string> {
  const res = await api.post('/auth/login', undefined, { email: user.email });
  if (res.status !== 200) throw new Error(`Login failed for ${user.email}: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body.accessToken;
}

/** Asserts an ApiErrorBody with the given status and code. */
export function expectError(res: Response, status: number, code: string): void {
  expect({ status: res.status, code: res.body.code }).toEqual({ status, code });
}
