import type { Iag7BtpConfig } from '../types/iag7-btp-config.types.js';

const INVOICE_URL = 'IAG7_BTP_INVOICE_URL';
const TOKEN_URL = 'IAG7_BTP_TOKEN_URL';
const CLIENT_ID = 'IAG7_BTP_CLIENT_ID';
const CLIENT_SECRET = 'IAG7_BTP_CLIENT_SECRET';

/**
 * Reads the four BTP settings from the environment (deployment secrets, so never key-value). Any
 * missing or blank variable fails with ONE error that names every missing variable and carries no
 * value, so a log or a boot failure never leaks a credential.
 */
export function iag7ResolveBtpConfig(
  env: Record<string, string | undefined> = process.env,
): Iag7BtpConfig {
  const missing = [INVOICE_URL, TOKEN_URL, CLIENT_ID, CLIENT_SECRET].filter(
    (name) => !env[name]?.trim(),
  );

  if (missing.length > 0) {
    throw new Error(
      `The IAG7 BTP adapter is bound but these environment variables are missing or blank: ${missing.join(', ')}`,
    );
  }

  return {
    invoiceUrl: env[INVOICE_URL]!,
    tokenUrl: env[TOKEN_URL]!,
    clientId: env[CLIENT_ID]!,
    clientSecret: env[CLIENT_SECRET]!,
  };
}
