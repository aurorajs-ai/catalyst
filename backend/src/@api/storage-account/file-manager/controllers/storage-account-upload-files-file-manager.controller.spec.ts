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
import { StorageAccountUploadFilesFileManagerController } from './storage-account-upload-files-file-manager.controller.js';

describe('StorageAccountUploadFilesFileManagerController', () => {
  const fileManagerService = {
    uploadFiles: vi.fn(),
  } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountUploadFilesFileManagerController;

  const multerFiles: StorageAccountMulterFile[] = [
    { buffer: Buffer.from('one'), originalname: 'one.txt', mimetype: 'text/plain' },
    { buffer: Buffer.from('two'), originalname: 'two.txt', mimetype: 'text/plain' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new StorageAccountUploadFilesFileManagerController(fileManagerService);
  });

  it('parses the payload array, maps each multer file index-correlated, calls uploadFiles, and returns its result', async () => {
    const uploaded: StorageAccountFileManagerFile[] = [
      {
        id: 'uuid-1',
        originFilename: 'one.txt',
        filename: 'one.txt',
        mimetype: 'text/plain',
        extension: '.txt',
        relativePathSegments: ['docs'],
        isUploaded: true,
      },
      {
        id: 'uuid-2',
        originFilename: 'two.txt',
        filename: 'two.txt',
        mimetype: 'text/plain',
        extension: '.txt',
        relativePathSegments: ['docs'],
        isUploaded: true,
      },
    ];
    (fileManagerService.uploadFiles as Mock).mockResolvedValue(uploaded);
    const payloadRaw = JSON.stringify([
      { id: 'uuid-1', relativePathSegments: ['docs'] },
      { id: 'uuid-2', relativePathSegments: ['docs'] },
    ]);

    const result = await controller.uploadFiles(multerFiles, payloadRaw);

    expect(fileManagerService.uploadFiles).toHaveBeenCalledWith([
      expect.objectContaining({
        id: 'uuid-1',
        file: expect.objectContaining({ filename: 'one.txt' }),
      }),
      expect.objectContaining({
        id: 'uuid-2',
        file: expect.objectContaining({ filename: 'two.txt' }),
      }),
    ]);
    expect(result).toBe(uploaded);
  });

  it('throws BadRequestException when files.length !== payload.length and never calls the service', async () => {
    const payloadRaw = JSON.stringify([{ id: 'uuid-1', relativePathSegments: ['docs'] }]); // length 1, files length 2

    await expect(controller.uploadFiles(multerFiles, payloadRaw)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(fileManagerService.uploadFiles).not.toHaveBeenCalled();
  });

  it('throws BadRequestException on malformed JSON payload and never calls the service', async () => {
    await expect(controller.uploadFiles(multerFiles, '{not-json')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(fileManagerService.uploadFiles).not.toHaveBeenCalled();
  });

  it('throws BadRequestException when payload is not a JSON array and never calls the service', async () => {
    const payloadRaw = JSON.stringify({ id: 'uuid-1', relativePathSegments: ['docs'] });

    await expect(controller.uploadFiles(multerFiles, payloadRaw)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(fileManagerService.uploadFiles).not.toHaveBeenCalled();
  });
});
