import { StorageSharedKeyCredential } from '@azure/storage-blob';

export const AZURE_STORAGE_ACCOUNT_CONNECTION_STRING_ENV_KEY =
  'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';
export const AZURE_STORAGE_ACCOUNT_CONTAINER_NAME_ENV_KEY =
  'AZURE_STORAGE_ACCOUNT_CONTAINER_NAME';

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

// Optional default container name; callers fall back to `'default'` when absent.
export function storageAccountResolveAzureContainerName(): string | undefined {
  const containerName = process.env[AZURE_STORAGE_ACCOUNT_CONTAINER_NAME_ENV_KEY];

  return typeof containerName === 'string' && containerName.length > 0 ? containerName : undefined;
}

// Parses `AccountName` and `AccountKey` out of the connection string. Splits on
// the FIRST `=` per segment so a base64 `AccountKey` (which contains `=` padding)
// is preserved intact.
export function storageAccountParseAzureConnectionString(connectionString: string): {
  accountName: string;
  accountKey: string;
} {
  const settings = new Map<string, string>();

  for (const segment of connectionString.split(';')) {
    const separatorIndex = segment.indexOf('=');
    if (separatorIndex === -1) {
      continue;
    }
    const key = segment.slice(0, separatorIndex).trim();
    const value = segment.slice(separatorIndex + 1).trim();
    if (key.length > 0) {
      settings.set(key, value);
    }
  }

  const accountName = settings.get('AccountName');
  const accountKey = settings.get('AccountKey');

  if (!accountName || !accountKey) {
    throw new Error(
      `${AZURE_STORAGE_ACCOUNT_CONNECTION_STRING_ENV_KEY} must contain both AccountName and AccountKey.`,
    );
  }

  return { accountName, accountKey };
}

// Derives the `StorageSharedKeyCredential` needed to sign a Blob SAS FROM THE
// SAME connection string the file-manager uses — no separate name/key variables.
export function storageAccountResolveAzureSharedKeyCredential(): StorageSharedKeyCredential {
  const connectionString = storageAccountResolveAzureConnectionString();
  const { accountName, accountKey } = storageAccountParseAzureConnectionString(connectionString);

  return new StorageSharedKeyCredential(accountName, accountKey);
}
