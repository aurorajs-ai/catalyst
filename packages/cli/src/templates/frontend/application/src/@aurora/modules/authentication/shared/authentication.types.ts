/** `POST /o-auth/token` success body (RFC 6749 §5.1, snake_case wire format). */
export interface OAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface OAuthTokens {
  accessToken: string;
  /**
   * Absent for an impersonation credential (design D4): the impersonation flow issues an
   * access-token-only, non-renewable credential — there is no refresh token to stack.
   */
  refreshToken?: string;
}
