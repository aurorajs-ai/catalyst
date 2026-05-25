/**
 * RFC 6749 §5.1 — Successful Response payload returned by POST /api/o-auth/token.
 * `expires_in` is the access token lifetime in seconds from the moment of issuance.
 */
export interface IssueTokenResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_token: string;
}

/** Inputs the controller passes to the password-grant handler after parsing the request. */
export interface IssueTokenPasswordInput {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  ipAddress: string | null;
  userAgent: string | null;
}

/** Inputs the controller passes to the refresh-grant handler after parsing the request. */
export interface IssueTokenRefreshInput {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  ipAddress: string | null;
  userAgent: string | null;
}
