/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { IamCreateUserInput, IamUpdateUserByIdInput, IamUpdateUsersInput } from '@api/graphql.js';

/**
 * Internal service payload types for IamUser — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type IamCreateUserPayload = IamCreateUserInput & {
  isTwoFactorAuthenticationEnabled?: boolean;
  twoFactorAuthenticationSecret?: string;
  twoFactorAuthenticationLastUsedStep?: number;
  twoFactorAuthenticationFailedAttempts?: number;
  twoFactorAuthenticationLockedUntil?: string;
  twoFactorAuthenticationRecoveryCodes?: string;
  twoFactorAuthenticationChallengeHash?: string;
  twoFactorAuthenticationChallengeExpiresAt?: string;
  rememberTokenExpiresAt?: string;
  failedLoginAttempts?: number;
  lockedUntil?: string;
};

export type IamUpdateUserByIdPayload = IamUpdateUserByIdInput & {
  isTwoFactorAuthenticationEnabled?: boolean;
  twoFactorAuthenticationSecret?: string;
  twoFactorAuthenticationLastUsedStep?: number;
  twoFactorAuthenticationFailedAttempts?: number;
  twoFactorAuthenticationLockedUntil?: string;
  twoFactorAuthenticationRecoveryCodes?: string;
  twoFactorAuthenticationChallengeHash?: string;
  twoFactorAuthenticationChallengeExpiresAt?: string;
  rememberTokenExpiresAt?: string;
  failedLoginAttempts?: number;
  lockedUntil?: string;
};

export type IamUpdateUsersPayload = IamUpdateUsersInput & {
  isTwoFactorAuthenticationEnabled?: boolean;
  twoFactorAuthenticationSecret?: string;
  twoFactorAuthenticationLastUsedStep?: number;
  twoFactorAuthenticationFailedAttempts?: number;
  twoFactorAuthenticationLockedUntil?: string;
  twoFactorAuthenticationRecoveryCodes?: string;
  twoFactorAuthenticationChallengeHash?: string;
  twoFactorAuthenticationChallengeExpiresAt?: string;
  rememberTokenExpiresAt?: string;
  failedLoginAttempts?: number;
  lockedUntil?: string;
};
