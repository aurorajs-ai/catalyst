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

/** The second-factor screen a sign-in asks for: the code step, or the forced enrollment. */
export type TwoFactorStep = 'totp' | 'enroll';

/**
 * What `POST /o-auth/sign-in` resolved: the hub session exists (204), or a second factor is still
 * needed (200 `{ step, challenge }`). The challenge is opaque and lives only in the caller's memory.
 */
export type SignInOutcome =
  { status: 'signed-in' } | { status: 'second-factor'; step: TwoFactorStep; challenge: string };

/** Exactly one proof of the second factor: the authenticator code or a recovery code. */
export type TwoFactorProof = { code: string } | { recoveryCode: string };

/** The pending enrollment: the `otpauth://` URI the QR encodes and the same secret as text. */
export interface TwoFactorEnrollment {
  otpauthUri: string;
  secret: string;
}
