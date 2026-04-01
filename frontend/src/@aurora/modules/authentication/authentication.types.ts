import type { ValueOf } from '../../shared';

export const ClientGrantType = {
  AUTHORIZATION_CODE: 'AUTHORIZATION_CODE',
  CLIENT_CREDENTIALS: 'CLIENT_CREDENTIALS',
  PASSWORD: 'PASSWORD',
  REFRESH_TOKEN: 'REFRESH_TOKEN',
} as const;

export type ClientGrantType = ValueOf<typeof ClientGrantType>;

export interface CreateCredentialInput {
  grantType: ClientGrantType;
  username?: string;
  password?: string;
}

export interface Credentials {
  accessToken: string;
  refreshToken: string;
}
