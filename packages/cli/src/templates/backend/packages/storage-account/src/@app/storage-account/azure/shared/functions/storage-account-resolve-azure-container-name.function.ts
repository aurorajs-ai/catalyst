export const AZURE_STORAGE_ACCOUNT_CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONTAINER_NAME';

// Optional default container name; callers fall back to `'default'` when absent.
export function storageAccountResolveAzureContainerName(): string | undefined {
  const containerName = process.env[AZURE_STORAGE_ACCOUNT_CONTAINER_NAME_ENV_KEY];

  return typeof containerName === 'string' && containerName.length > 0 ? containerName : undefined;
}
