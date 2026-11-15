import { config as dotenvConfig } from 'dotenv';
import { JWT } from 'google-auth-library';
import { google, sheets_v4 } from 'googleapis';

import { createRateLimitSpinnerNotifier, createSheetsRetryConfig, type SheetsRetryOptions } from './retry.js';

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

/** What the auth flow needs from `ora`, without coupling this module to it. */
interface AuthSpinner {
  fail(text?: string): unknown;
  start(text?: string): unknown;
  succeed(text?: string): unknown;
  text: string;
}

/**
 * The one auth sequence every sheets command shares: spinner feedback,
 * rate-limit notifier wiring, and consistent failure reporting.
 */
export async function authenticateSheetsApi(
  spinner: AuthSpinner,
): Promise<sheets_v4.Sheets> {
  spinner.start('Authenticating with Google Sheets...');
  try {
    const api = await initializeSheetsApi(
      createRateLimitSpinnerNotifier(spinner),
    );
    spinner.succeed('Authenticated with Google Sheets');
    return api;
  } catch (error) {
    spinner.fail('Authentication failed');
    throw error;
  }
}

/** Initialize the Google Sheets API client from base64-encoded service account credentials in `GOOGLE_SERVICE_ACCOUNT`. */
export async function initializeSheetsApi(
  onRateLimitWait?: SheetsRetryOptions['onRateLimitWait'],
): Promise<sheets_v4.Sheets> {
  dotenvConfig();

  const base64Credentials = process.env.GOOGLE_SERVICE_ACCOUNT;
  if (!base64Credentials) {
    throw new Error(
      'Missing GOOGLE_SERVICE_ACCOUNT environment variable.\n' +
        'Set it with: base64 -i service-account.json and paste in .env\n' +
        'Then run: aurora env decrypt (if using SOPS)',
    );
  }

  const credentials = JSON.parse(
    Buffer.from(base64Credentials, 'base64').toString(),
  ) as Partial<Record<'client_email' | 'private_key' | 'type', unknown>>;

  // Building the client by type, instead of handing the parsed JSON to
  // GoogleAuth, stops a credential of another type from being loaded. Messages
  // name fields only, never values: they must not leak key material.
  if (credentials.type !== 'service_account') {
    throw new Error(
      'GOOGLE_SERVICE_ACCOUNT must hold a service account key (type "service_account").',
    );
  }

  if (typeof credentials.client_email !== 'string' || !credentials.client_email) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT is missing "client_email".');
  }

  if (typeof credentials.private_key !== 'string' || !credentials.private_key) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT is missing "private_key".');
  }

  const auth = new JWT({
    email: credentials.client_email,
    key: credentials.private_key,
    scopes: SCOPES,
  });

  // The retry policy rides on the client options, so EVERY call of every
  // sheets command inherits it — no per-call wrapping in the sync layer.
  return google.sheets({
    auth,
    retryConfig: createSheetsRetryConfig({ onRateLimitWait }),
    version: 'v4',
  });
}

/** Test connection to a spreadsheet by fetching its title. */
export async function testConnection(
  sheetsApi: sheets_v4.Sheets,
  spreadsheetId: string,
): Promise<boolean> {
  try {
    await sheetsApi.spreadsheets.get({
      fields: 'properties.title',
      spreadsheetId,
    });
    return true;
  } catch (error) {
    const err = error as Error;
    if (err.message.includes('403')) {
      throw new Error(
        `Access denied to spreadsheet ${spreadsheetId}. ` +
          'Make sure you shared the spreadsheet with the service account email.',
      );
    }

    throw error;
  }
}
