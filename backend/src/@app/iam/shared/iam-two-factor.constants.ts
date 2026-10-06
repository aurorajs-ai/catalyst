/** `tools` key-value (BOOLEAN) that makes the second factor mandatory at sign-in; absent or null counts as false. */
export const IAM_TWO_FACTOR_REQUIRED_KEY = 'iam.twoFactor.required';

/** Lifetime of a sign-in challenge: long enough to install an authenticator app during a forced enrollment. */
export const IAM_TWO_FACTOR_CHALLENGE_TTL_SECONDS = 600;

export const IAM_TWO_FACTOR_DEFAULT_MAX_ATTEMPTS = 5;
export const IAM_TWO_FACTOR_DEFAULT_LOCK_SECONDS = 900;
export const IAM_TWO_FACTOR_DEFAULT_ISSUER = 'Aurora';
