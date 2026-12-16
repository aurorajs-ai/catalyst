import { OAuthTokenResponse, OAuthTokens } from './authentication.types';

/** Maps the snake_case token endpoint response to the stored credential pair. */
export function toOAuthTokens(response: OAuthTokenResponse): OAuthTokens {
  return { accessToken: response.access_token, refreshToken: response.refresh_token };
}

export const CREDENTIALS_KEY = 'credentials';
/** Second localStorage slot: the operator's own credentials, stashed while impersonating. */
export const ORIGIN_CREDENTIALS_KEY = 'originCredentials';

export function readStoredCredentials(key: string): OAuthTokens | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(atob(raw));
  } catch {
    return null;
  }
}

export function readCredentials(): OAuthTokens | null {
  return readStoredCredentials(CREDENTIALS_KEY);
}

export { getAccountId, getActorAccountId, isTokenExpired } from '@aurorajs.dev/core-front';
