export const AZURE_STORAGE_ACCOUNT_CONNECTION_STRING_ENV_KEY =
  'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';

// UNIFIED Azure credential source (D3). Both Azure services — file-manager and
// shared-access-signature — resolve everything from the SINGLE connection string
// `AZURE_STORAGE_ACCOUNT_CONNECTION_STRING` (+ optional container name). Neither
// reads the legacy `AZURE_STORAGE_ACCOUNT_NAME` / `AZURE_STORAGE_ACCOUNT_KEY`
// pair, which caused the file-manager and SAS to drift toward different accounts.

// Reads the Azure connection string, FAIL-CLOSED: a missing/blank value throws so
// the Azure provider never starts half-configured (mirrors the local secret rule).
export function storageAccountResolveAzureConnectionString(): string {
  const connectionString = process.env[AZURE_STORAGE_ACCOUNT_CONNECTION_STRING_ENV_KEY];

  if (typeof connectionString !== 'string' || connectionString.trim().length === 0) {
    throw new Error(
      `${AZURE_STORAGE_ACCOUNT_CONNECTION_STRING_ENV_KEY} is not configured; the Azure storage provider cannot start (fail-closed).`,
    );
  }

  return connectionString;
}
