// See storage-account-copy-file-manager.controller.spec.ts header — same
// documented "Jest + @Auth ESM limitation" workaround.
vi.mock('@aurora/modules/authentication/infrastructure/strategies/aurora-hub/index.js', () => ({
  AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
    getPassportOptions() {
      return { jwtFromRequest: () => null, secretOrKey: 'mock' };
    }
    validate(): Promise<Record<string, never>> {
      return Promise.resolve({});
    }
  },
}));

import type { Mock } from 'vitest';
import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';
import { BadRequestException } from '@nestjs/common';

import { StorageAccountMulterFile } from '../shared/index.js';
import { StorageAccountUploadFileFileManagerController } from './storage-account-upload-file-file-manager.controller.js';

describe('StorageAccountUploadFileFileManagerController', () => {
  const fileManagerService = {
    uploadFile: vi.fn(),
  } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountUploadFileFileManagerController;

  const multerFile: StorageAccountMulterFile = {
    buffer: Buffer.from('hello world'),
    originalname: 'hello.txt',
    mimetype: 'text/plain',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new StorageAccountUploadFileFileManagerController(fileManagerService);
  });

  it('parses the payload, maps the multer file, calls uploadFile, and returns its result', async () => {
    const uploaded: StorageAccountFileManagerFile = {
      id: 'uuid-1',
      originFilename: 'hello.txt',
      filename: 'hello.txt',
      mimetype: 'text/plain',
      extension: '.txt',
      relativePathSegments: ['docs'],
      isUploaded: true,
    };
    (fileManagerService.uploadFile as Mock).mockResolvedValue(uploaded);
    const payloadRaw = JSON.stringify({ id: 'uuid-1', relativePathSegments: ['docs'] });

    const result = await controller.uploadFile(multerFile, payloadRaw);

    expect(fileManagerService.uploadFile).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'uuid-1',
        relativePathSegments: ['docs'],
        file: expect.objectContaining({ filename: 'hello.txt', mimetype: 'text/plain' }),
      }),
    );
    expect(result).toBe(uploaded);
  });

  it('throws BadRequestException on malformed JSON payload and never calls the service', async () => {
    await expect(controller.uploadFile(multerFile, '{not-json')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(fileManagerService.uploadFile).not.toHaveBeenCalled();
  });

  it('throws BadRequestException when the binary `file` part is missing and never calls the service', async () => {
    const payloadRaw = JSON.stringify({ id: 'uuid-1', relativePathSegments: ['docs'] });

    await expect(controller.uploadFile(undefined, payloadRaw)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(fileManagerService.uploadFile).not.toHaveBeenCalled();
  });
});
