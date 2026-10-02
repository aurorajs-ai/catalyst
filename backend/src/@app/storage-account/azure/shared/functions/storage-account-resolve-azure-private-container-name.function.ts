export const AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME_ENV_KEY =
  'AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME';

// Required PRIVATE container name (D3). Unlike the optional default container
// (which falls back to `'default'`), a private upload must NEVER silently
// land in the public/default container — FAIL-CLOSED, mirroring the
// connection-string rule. Only read lazily by the private-write branch, so a
// `public`-only deployment never needs this env configured.
export function storageAccountResolveAzurePrivateContainerName(): string {
  const containerName = process.env[AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME_ENV_KEY];

  if (typeof containerName !== 'string' || containerName.trim().length === 0) {
    throw new Error(
      `${AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME_ENV_KEY} is not configured; a private upload cannot target a container (fail-closed).`,
    );
  }

  return containerName;
}
