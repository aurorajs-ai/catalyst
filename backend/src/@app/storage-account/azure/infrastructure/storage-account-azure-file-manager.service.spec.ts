import {
  StorageAccountFileManagerFileUploadedInput,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { BadRequestException } from '@nestjs/common';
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

// The private container is reachable ONLY through the private-upload branch
// and the signed blob URL. A caller-supplied `containerName` that names it on a
// public operation (read, copy, delete, public upload) is rejected with the same
// exception family the local provider throws for a path outside its public root
// (`BadRequestException`), and no blob client is ever built for it.
describe('StorageAccountAzureFileManagerService (private container is unreachable through public operations)', () => {
  const PRIVATE_CONTAINER = 'private-documents';
  const snapshot = {
    connectionString: process.env[CONNECTION_STRING_ENV_KEY],
    containerName: process.env[CONTAINER_NAME_ENV_KEY],
    privateContainerName: process.env[PRIVATE_CONTAINER_NAME_ENV_KEY],
  };

  const restore = (key: string, value: string | undefined): void => {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  };

  const privateReference = {
    filename: 'invoice.pdf',
    relativePathSegments: ['documents'],
    containerName: PRIVATE_CONTAINER,
  };

  function buildService(): {
    service: StorageAccountAzureFileManagerService;
    getContainerClient: Mock;
  } {
    const service = new StorageAccountAzureFileManagerService();
    const getContainerClient = vi.fn();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (service as any).blobServiceClient.getContainerClient = getContainerClient;
    return { service, getContainerClient };
  }

  beforeEach(() => {
    process.env[CONNECTION_STRING_ENV_KEY] = DUMMY_CONNECTION_STRING;
    process.env[CONTAINER_NAME_ENV_KEY] = 'default-container';
    process.env[PRIVATE_CONTAINER_NAME_ENV_KEY] = PRIVATE_CONTAINER;
  });

  afterEach(() => {
    restore(CONNECTION_STRING_ENV_KEY, snapshot.connectionString);
    restore(CONTAINER_NAME_ENV_KEY, snapshot.containerName);
    restore(PRIVATE_CONTAINER_NAME_ENV_KEY, snapshot.privateContainerName);
  });

  it('rejects getBase64File on the private container', async () => {
    const { service, getContainerClient } = buildService();

    await expect(service.getBase64File(privateReference)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(getContainerClient).not.toHaveBeenCalled();
  });

  it('rejects getStreamFile on the private container', async () => {
    const { service, getContainerClient } = buildService();

    await expect(service.getStreamFile(privateReference)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(getContainerClient).not.toHaveBeenCalled();
  });

  it('rejects copy within the private container', async () => {
    const { service, getContainerClient } = buildService();

    await expect(
      service.copy(privateReference, { ...privateReference, filename: 'copy.pdf' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(getContainerClient).not.toHaveBeenCalled();
  });

  it('rejects deleteFile on the private container', async () => {
    const { service, getContainerClient } = buildService();

    await expect(service.deleteFile(privateReference)).rejects.toBeInstanceOf(BadRequestException);
    expect(getContainerClient).not.toHaveBeenCalled();
  });

  it('rejects a PUBLIC upload that names the private container', async () => {
    const { service, getContainerClient } = buildService();

    await expect(
      service.uploadFile({
        id: 'pub-3',
        file: {
          stream: Readable.from(Buffer.from('bytes')),
          filename: 'x.pdf',
          mimetype: 'application/pdf',
        },
        relativePathSegments: ['documents'],
        containerName: PRIVATE_CONTAINER,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(getContainerClient).not.toHaveBeenCalled();
  });

  // deleteFile is reached only through the cross-BC port, server side: a
  // consumer passes back the visibility of the descriptor it stored.
  it("deleteFile with visibility 'private' deletes in the private container", async () => {
    const { service, getContainerClient } = buildService();
    const deleteIfExists = vi.fn().mockResolvedValue(undefined);
    const getBlockBlobClient = vi.fn(() => ({ deleteIfExists }));
    getContainerClient.mockReturnValue({ getBlockBlobClient });

    await service.deleteFile({
      filename: 'invoice.pdf',
      relativePathSegments: ['documents'],
      visibility: 'private',
    });

    expect(getContainerClient).toHaveBeenCalledWith(PRIVATE_CONTAINER);
    expect(getBlockBlobClient).toHaveBeenCalledWith('documents/invoice.pdf');
    expect(deleteIfExists).toHaveBeenCalled();
  });

  it("deleteFile with visibility 'private' fails closed when no private container is configured", async () => {
    delete process.env[PRIVATE_CONTAINER_NAME_ENV_KEY];
    const { service, getContainerClient } = buildService();

    await expect(
      service.deleteFile({
        filename: 'invoice.pdf',
        relativePathSegments: ['documents'],
        visibility: 'private',
      }),
    ).rejects.toThrow();
    expect(getContainerClient).not.toHaveBeenCalled();
  });

  it("deleteFile with visibility 'private' still rejects escaping segments", async () => {
    const { service, getContainerClient } = buildService();
    getContainerClient.mockReturnValue({ getBlockBlobClient: vi.fn() });

    await expect(
      service.deleteFile({
        filename: 'x.pdf',
        relativePathSegments: ['..', 'default-container'],
        visibility: 'private',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("readFile with visibility 'private' downloads from the private container into a Buffer", async () => {
    const { service, getContainerClient } = buildService();
    const download = vi.fn().mockResolvedValue({
      readableStreamBody: Readable.from([Buffer.from('top '), Buffer.from('secret')]),
    });
    const getBlockBlobClient = vi.fn(() => ({ download }));
    getContainerClient.mockReturnValue({ getBlockBlobClient });

    const content = await service.readFile({
      filename: 'invoice.pdf',
      relativePathSegments: ['documents'],
      visibility: 'private',
    });

    expect(getContainerClient).toHaveBeenCalledWith(PRIVATE_CONTAINER);
    expect(getBlockBlobClient).toHaveBeenCalledWith('documents/invoice.pdf');
    expect(content.toString()).toBe('top secret');
  });

  it('readFile without visibility keeps using the public container and still rejects the private one', async () => {
    const { service, getContainerClient } = buildService();
    const download = vi
      .fn()
      .mockResolvedValue({ readableStreamBody: Readable.from([Buffer.from('x')]) });
    getContainerClient.mockReturnValue({ getBlockBlobClient: vi.fn(() => ({ download })) });

    await service.readFile({ filename: 'a.pdf', relativePathSegments: ['documents'] });
    expect(getContainerClient).toHaveBeenCalledWith('default-container');

    await expect(service.readFile(privateReference)).rejects.toBeInstanceOf(BadRequestException);
  });

  it("readFile with visibility 'private' fails closed when no private container is configured", async () => {
    delete process.env[PRIVATE_CONTAINER_NAME_ENV_KEY];
    const { service, getContainerClient } = buildService();

    await expect(
      service.readFile({
        filename: 'invoice.pdf',
        relativePathSegments: ['documents'],
        visibility: 'private',
      }),
    ).rejects.toThrow();
    expect(getContainerClient).not.toHaveBeenCalled();
  });

  it("readFile with visibility 'private' still rejects escaping segments", async () => {
    const { service, getContainerClient } = buildService();
    getContainerClient.mockReturnValue({ getBlockBlobClient: vi.fn() });

    await expect(
      service.readFile({
        filename: 'x.pdf',
        relativePathSegments: ['..', 'default-container'],
        visibility: 'private',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  // Only deleteFile and readFile honour `visibility`: a read or copy naming the private side
  // is rejected, so private bytes are reachable only through a signed URL.
  describe("public operations reject visibility 'private'", () => {
    const privateVisibilityReference = {
      filename: 'invoice.pdf',
      relativePathSegments: ['documents'],
      visibility: 'private' as const,
    };

    it('getBase64File', async () => {
      const { service, getContainerClient } = buildService();

      await expect(service.getBase64File(privateVisibilityReference)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(getContainerClient).not.toHaveBeenCalled();
    });

    it('getStreamFile', async () => {
      const { service, getContainerClient } = buildService();

      await expect(service.getStreamFile(privateVisibilityReference)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(getContainerClient).not.toHaveBeenCalled();
    });

    it('copy', async () => {
      const { service, getContainerClient } = buildService();

      await expect(
        service.copy(privateVisibilityReference, {
          filename: 'copy.pdf',
          relativePathSegments: ['documents'],
          visibility: 'private',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(getContainerClient).not.toHaveBeenCalled();
    });
  });

  // The SDK collapses dot segments when it builds the blob URL:
  // `getContainerClient('public').getBlockBlobClient('../private/secret.pdf').url` points at the
  // private container, signed with the shared key. Every segment and filename is therefore
  // rejected before a blob path is built.
  describe('path segments that escape the container', () => {
    function buildServiceWithBlobSpies(): {
      service: StorageAccountAzureFileManagerService;
      download: Mock;
      beginCopyFromURL: Mock;
      uploadStream: Mock;
    } {
      const service = new StorageAccountAzureFileManagerService();
      const download = vi.fn();
      const beginCopyFromURL = vi.fn();
      const uploadStream = vi.fn();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (service as any).blobServiceClient.getContainerClient = vi.fn(() => ({
        getBlockBlobClient: vi.fn(() => ({ download, uploadStream, url: 'https://x/blob' })),
        getBlobClient: vi.fn(() => ({ beginCopyFromURL, url: 'https://x/blob' })),
      }));
      return { service, download, beginCopyFromURL, uploadStream };
    }

    it('rejects getBase64File with relativePathSegments climbing into the private container', async () => {
      const { service, download } = buildServiceWithBlobSpies();

      await expect(
        service.getBase64File({
          filename: 'secret.pdf',
          relativePathSegments: ['..', PRIVATE_CONTAINER],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(download).not.toHaveBeenCalled();
    });

    it('rejects copy whose source escapes into the private container', async () => {
      const { service, beginCopyFromURL } = buildServiceWithBlobSpies();

      await expect(
        service.copy(
          { filename: 'secret.pdf', relativePathSegments: ['..', PRIVATE_CONTAINER] },
          { filename: 'leak.pdf', relativePathSegments: ['public'] },
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(beginCopyFromURL).not.toHaveBeenCalled();
    });

    it('rejects a public upload with `..` in relativePathSegments', async () => {
      const { service, uploadStream } = buildServiceWithBlobSpies();

      await expect(
        service.uploadFile({
          id: 'secret',
          file: {
            stream: Readable.from(Buffer.from('bytes')),
            filename: 'x.pdf',
            mimetype: 'application/pdf',
          },
          relativePathSegments: ['..', PRIVATE_CONTAINER],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(uploadStream).not.toHaveBeenCalled();
    });

    it('rejects a public upload whose id-derived filename carries a path separator', async () => {
      const { service, uploadStream } = buildServiceWithBlobSpies();

      await expect(
        service.uploadFile({
          id: `../${PRIVATE_CONTAINER}/secret`,
          file: {
            stream: Readable.from(Buffer.from('bytes')),
            filename: 'x.pdf',
            mimetype: 'application/pdf',
          },
          relativePathSegments: ['documents'],
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(uploadStream).not.toHaveBeenCalled();
    });
  });

  it('serves public operations on other containers when no private container is configured', async () => {
    delete process.env[PRIVATE_CONTAINER_NAME_ENV_KEY];
    const { service, getContainerClient } = buildService();
    getContainerClient.mockReturnValue({
      getBlockBlobClient: vi.fn(() => ({ deleteIfExists: vi.fn().mockResolvedValue(undefined) })),
    });

    await service.deleteFile({ ...privateReference, containerName: 'other-container' });

    expect(getContainerClient).toHaveBeenCalledWith('other-container');
  });
});
