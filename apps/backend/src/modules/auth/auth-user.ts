import type { Role } from '@challengeu/contracts';

/** The acting user, taken from the verified JWT. Never from the body or the query. */
export interface AuthUser {
  id: string;
  role: Role;
}

/** Claims signed into the access token. */
export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

/** The parts of the HTTP request the auth layer reads and writes. */
export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthUser;
}
