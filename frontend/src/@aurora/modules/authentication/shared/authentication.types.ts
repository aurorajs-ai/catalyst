import type { ValueOf } from '@aurora/types';

export const ClientGrantType = {
  AUTHORIZATION_CODE: 'AUTHORIZATION_CODE',
  CLIENT_CREDENTIALS: 'CLIENT_CREDENTIALS',
  PASSWORD: 'PASSWORD',
  REFRESH_TOKEN: 'REFRESH_TOKEN',
} as const;

export type ClientGrantType = ValueOf<typeof ClientGrantType>;

export interface CreateTokenInput {
  grantType: ClientGrantType;
  username?: string;
  password?: string;
  refreshToken?: string;
}

export interface OAuthTokens {
  accessToken: string;
  /**
   * Absent for an impersonation credential (design D4): the impersonation flow issues an
   * access-token-only, non-renewable credential — there is no refresh token to stack.
   */
  refreshToken?: string;
}
