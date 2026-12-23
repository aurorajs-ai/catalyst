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
