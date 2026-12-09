import { FileStorageCatalogProviders } from '@aurora/modules/file-storage/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsGetSecretTemplateFileStorageHandler } from './tools-get-secret-template-file-storage.handler.js';

describe('ToolsGetSecretTemplateFileStorageHandler', () => {
  let handler: ToolsGetSecretTemplateFileStorageHandler;
  const providers = { descriptor: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    providers.descriptor.mockReturnValue({ parse: vi.fn(), template: 'SFTP-TEMPLATE' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsGetSecretTemplateFileStorageHandler,
        { provide: FileStorageCatalogProviders, useValue: providers },
      ],
    }).compile();

    handler = moduleRef.get(ToolsGetSecretTemplateFileStorageHandler);
  });

  it('returns the descriptor template of a supported provider', async () => {
    const result = await handler.main('SFTP');

    expect(result).toEqual({ template: 'SFTP-TEMPLATE' });
    expect(providers.descriptor).toHaveBeenCalledWith('SFTP');
  });

  it.each(['AWS_S3', 'AZURE_BLOB', 'NOT_A_PROVIDER', 'toString', ''])(
    'rejects the provider "%s" outside the supported set without a lookup',
    async (provider) => {
      const failure = await handler.main(provider).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(BadRequestException);
      expect((failure as BadRequestException).getResponse()).toMatchObject({
        translation: 'tools.error.fileStorageProviderNotSupported',
      });
      expect(providers.descriptor).not.toHaveBeenCalled();
    },
  );
});
