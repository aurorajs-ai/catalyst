export const STORAGE_ACCOUNT_SIGNING_SECRET_ENV_KEY = 'STORAGE_ACCOUNT_SIGNING_SECRET';

// Reads the HMAC signing secret from the environment, FAIL-CLOSED: if the secret
// is missing or empty the caller must not proceed, so this throws rather than
// returning a falsy value that could be silently used to sign/verify.
export function storageAccountResolveSigningSecret(): string {
  const secret = process.env[STORAGE_ACCOUNT_SIGNING_SECRET_ENV_KEY];

  if (typeof secret !== 'string' || secret.length === 0) {
    throw new Error(
      `${STORAGE_ACCOUNT_SIGNING_SECRET_ENV_KEY} is not configured; refusing to sign or verify a private URL (fail-closed).`,
    );
  }

  return secret;
}
