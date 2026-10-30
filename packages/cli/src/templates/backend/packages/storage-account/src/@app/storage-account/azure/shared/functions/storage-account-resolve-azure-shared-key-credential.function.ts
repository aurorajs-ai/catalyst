import { StorageSharedKeyCredential } from '@azure/storage-blob';

import { storageAccountParseAzureConnectionString } from './storage-account-parse-azure-connection-string.function.js';
import { storageAccountResolveAzureConnectionString } from './storage-account-resolve-azure-connection-string.function.js';

// Derives the `StorageSharedKeyCredential` needed to sign a Blob SAS FROM THE
// SAME connection string the file-manager uses — no separate name/key variables.
export function storageAccountResolveAzureSharedKeyCredential(): StorageSharedKeyCredential {
  const connectionString = storageAccountResolveAzureConnectionString();
  const { accountName, accountKey } = storageAccountParseAzureConnectionString(connectionString);

  return new StorageSharedKeyCredential(accountName, accountKey);
}
