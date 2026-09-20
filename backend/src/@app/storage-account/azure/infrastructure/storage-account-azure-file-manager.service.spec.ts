import {
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { Readable } from 'node:stream';
import type { Mock } from 'vitest';

import { StorageAccountAzureFileManagerService } from './storage-account-azure-file-manager.service.js';

const CONNECTION_STRING_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONNECTION_STRING';
const CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_CONTAINER_NAME';
const PRIVATE_CONTAINER_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME';
const LEGACY_NAME_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_NAME';
const LEGACY_KEY_ENV_KEY = 'AZURE_STORAGE_ACCOUNT_KEY';

const AZURITE_KEY =
  'Eby8vdM02xNOcqFlqUwJPLlmEtlCDXJ1OUzFT50uSRZ6IFsuFq2UVErCz4I6tq/K1SZFPTOtr/KBHBeksoGMGw==';
const DUMMY_CONNECTION_STRING = `DefaultEndpointsProtocol=https;AccountName=devstoreaccount1;AccountKey=${AZURITE_KEY};EndpointSuffix=core.windows.net`;

// NOTE: live blob I/O (upload/download/copy/delete against a real or emulated
// Azure account) is out of scope for unit tests — it is deferred to manual/e2e
// verification. These tests cover construction and credential unification (D3),
// which are the parts observable without a network.
describe('StorageAccountAzureFileManagerService (construction / credentials)', () => {
  const snapshot = {
    connectionString: process.env[CONNECTION_STRING_ENV_KEY],
    containerName: process.env[CONTAINER_NAME_ENV_KEY],
    privateContainerName: process.env[PRIVATE_CONTAINER_NAME_ENV_KEY],
    legacyName: process.env[LEGACY_NAME_ENV_KEY],
    legacyKey: process.env[LEGACY_KEY_ENV_KEY],
  };

  const restore = (key: string, value: string | undefined): void => {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  };

  afterEach(() => {
    restore(CONNECTION_STRING_ENV_KEY, snapshot.connectionString);
    restore(CONTAINER_NAME_ENV_KEY, snapshot.containerName);
    restore(PRIVATE_CONTAINER_NAME_ENV_KEY, snapshot.privateContainerName);
    restore(LEGACY_NAME_ENV_KEY, snapshot.legacyName);
    restore(LEGACY_KEY_ENV_KEY, snapshot.legacyKey);
  });

  it('constructs from the connection string alone (ignoring legacy NAME/KEY) and is a StorageAccountFileManagerService', () => {
    process.env[CONNECTION_STRING_ENV_KEY] = DUMMY_CONNECTION_STRING;
    delete process.env[LEGACY_NAME_ENV_KEY];
    delete process.env[LEGACY_KEY_ENV_KEY];

    const service = new StorageAccountAzureFileManagerService();

    expect(service).toBeInstanceOf(StorageAccountFileManagerService);
  });

  it('throws when the connection string is missing (fail-closed)', () => {
    delete process.env[CONNECTION_STRING_ENV_KEY];
    // Legacy pair present must NOT rescue construction.
    process.env[LEGACY_NAME_ENV_KEY] = 'devstoreaccount1';
    process.env[LEGACY_KEY_ENV_KEY] = AZURITE_KEY;

    expect(() => new StorageAccountAzureFileManagerService()).toThrow();
  });
});

// D3 — the private branch (visibility: 'private') targets the container from
// AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME, never the default/public
// container; public/absent uses the default container unchanged. Network I/O
// (uploadStream) is mocked on the real (offline-constructed) blobServiceClient
// so this stays a unit test — no live Azure/Azurite endpoint required.
describe('StorageAccountAzureFileManagerService (uploadFile visibility routing)', () => {
  const snapshot = {
    connectionString: process.env[CONNECTION_STRING_ENV_KEY],
    containerName: process.env[CONTAINER_NAME_ENV_KEY],
    privateContainerName: process.env[PRIVATE_CONTAINER_NAME_ENV_KEY],
  };

  const restore = (key: string, value: string | undefined): void => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };

  function buildUploadedInput(
    id: string,
    filename: string,
    mimetype: string,
  ): StorageAccountFileManagerFileUploadedInput {
    return {
      id,
      file: { stream: Readable.from(Buffer.from('bytes')), filename, mimetype },
      relativePathSegments: ['documents'],
    };
  }

  // Stubs `blobServiceClient.getContainerClient` on the real (offline)
  // service instance so `uploadFile` never performs a network call.
  function stubBlobClients(service: StorageAccountAzureFileManagerService): Mock {
    const getContainerClient = vi.fn((containerName: string) => ({
      getBlockBlobClient: vi.fn((blobPath: string) => ({
        uploadStream: vi.fn().mockResolvedValue(undefined),
        url: `https://devstoreaccount1.blob.core.windows.net/${containerName}/${blobPath}`,
      })),
    }));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (service as any).blobServiceClient.getContainerClient = getContainerClient;
    return getContainerClient;
  }

  beforeEach(() => {
    process.env[CONNECTION_STRING_ENV_KEY] = DUMMY_CONNECTION_STRING;
    process.env[CONTAINER_NAME_ENV_KEY] = 'default-container';
  });

  afterEach(() => {
    restore(CONNECTION_STRING_ENV_KEY, snapshot.connectionString);
    restore(CONTAINER_NAME_ENV_KEY, snapshot.containerName);
    restore(PRIVATE_CONTAINER_NAME_ENV_KEY, snapshot.privateContainerName);
  });

  it("targets the AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME container when visibility is 'private'", async () => {
    process.env[PRIVATE_CONTAINER_NAME_ENV_KEY] = 'private-documents';
    const service = new StorageAccountAzureFileManagerService();
    const getContainerClient = stubBlobClients(service);

    const descriptor = await service.uploadFile(
      buildUploadedInput('priv-1', 'invoice.pdf', 'application/pdf'),
      { visibility: 'private' },
    );

    expect(getContainerClient).toHaveBeenCalledWith('private-documents');
    expect(descriptor.containerName).toBe('private-documents');
    expect(descriptor.visibility).toBe('private');
    expect(descriptor.url).toBe(
      'https://devstoreaccount1.blob.core.windows.net/private-documents/documents/priv-1.pdf',
    );
  });

  it('uses the default container unchanged for an explicit PUBLIC upload', async () => {
    const service = new StorageAccountAzureFileManagerService();
    const getContainerClient = stubBlobClients(service);

    const descriptor = await service.uploadFile(
      buildUploadedInput('pub-1', 'photo.png', 'image/png'),
      { visibility: 'public' },
    );

    expect(getContainerClient).toHaveBeenCalledWith('default-container');
    expect(descriptor).not.toHaveProperty('visibility');
  });

  it('uses the default container unchanged when visibility is absent', async () => {
    const service = new StorageAccountAzureFileManagerService();
    const getContainerClient = stubBlobClients(service);

    const descriptor = await service.uploadFile(
      buildUploadedInput('pub-2', 'photo.png', 'image/png'),
    );

    expect(getContainerClient).toHaveBeenCalledWith('default-container');
    expect(descriptor).not.toHaveProperty('visibility');
  });

  it('fails fast when AZURE_STORAGE_ACCOUNT_PRIVATE_CONTAINER_NAME is missing for a private upload', async () => {
    delete process.env[PRIVATE_CONTAINER_NAME_ENV_KEY];
    const service = new StorageAccountAzureFileManagerService();
    stubBlobClients(service);

    await expect(
      service.uploadFile(buildUploadedInput('priv-2', 'invoice.pdf', 'application/pdf'), {
        visibility: 'private',
      }),
    ).rejects.toThrow();
  });
});
