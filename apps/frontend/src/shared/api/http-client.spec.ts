import { clearToken, getToken, setToken } from '../auth/token-storage';
import { ApiError } from './api-error';
import { apiFetch, onUnauthorized } from './http-client';

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('apiFetch', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    clearToken();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockReset();
  });

  it('sends JSON with the bearer token and the query string, and returns the parsed body', async () => {
    setToken('token-123');
    fetchMock.mockResolvedValue(jsonResponse(200, [{ id: 'slot-1' }]));

    const result = await apiFetch('/coaches/c1/slots', { query: { from: 'a', to: 'b', skip: undefined } });

    expect(result).toEqual([{ id: 'slot-1' }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/coaches/c1/slots?from=a&to=b');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer token-123' });
  });

  it('maps an error body to an ApiError (status, code, message, details)', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(409, { statusCode: 409, code: 'SLOT_ALREADY_BOOKED', message: 'Taken', details: { slotId: 's1' } }),
    );

    const error = await apiFetch('/bookings', { method: 'POST', body: { slotId: 's1' } }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'SLOT_ALREADY_BOOKED', message: 'Taken', details: { slotId: 's1' } });
  });

  it('falls back to INTERNAL_ERROR when the body is not an ApiErrorBody', async () => {
    fetchMock.mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502, statusText: 'Bad Gateway' }));

    await expect(apiFetch('/health')).rejects.toMatchObject({ status: 502, code: 'INTERNAL_ERROR' });
  });

  it('on a 401 with a session: clears the token and notifies the listener', async () => {
    setToken('expired');
    const listener = vi.fn();
    const unsubscribe = onUnauthorized(listener);
    fetchMock.mockResolvedValue(jsonResponse(401, { statusCode: 401, code: 'UNAUTHENTICATED', message: 'Expired' }));

    await expect(apiFetch('/auth/me')).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });

    expect(getToken()).toBeNull();
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
  });

  it('does not treat a failed login (401 without a session) as an expired session', async () => {
    const listener = vi.fn();
    const unsubscribe = onUnauthorized(listener);
    fetchMock.mockResolvedValue(jsonResponse(401, { statusCode: 401, code: 'INVALID_CREDENTIALS', message: 'No' }));

    await expect(apiFetch('/auth/login', { method: 'POST', body: {} })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });
});
