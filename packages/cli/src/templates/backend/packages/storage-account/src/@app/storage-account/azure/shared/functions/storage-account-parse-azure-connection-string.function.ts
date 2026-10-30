import { AZURE_STORAGE_ACCOUNT_CONNECTION_STRING_ENV_KEY } from './storage-account-resolve-azure-connection-string.function.js';

export interface StorageAccountAzureConnectionStringSettings {
  accountName: string;
  accountKey: string;
}

// Parses `AccountName` and `AccountKey` out of the connection string. Splits on
// the FIRST `=` per segment so a base64 `AccountKey` (which contains `=` padding)
// is preserved intact.
export function storageAccountParseAzureConnectionString(
  connectionString: string,
): StorageAccountAzureConnectionStringSettings {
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
