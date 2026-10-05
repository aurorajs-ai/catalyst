import type {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerFileInput,
  StorageAccountFileManagerFileUploadedInput,
} from '@app/storage-account/file-manager/index.js';
import { StorageAccountFileManagerService } from '@app/storage-account/file-manager/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';

import { StorageAccountFileManagerAdapter } from './storage-account-file-manager.adapter.js';

describe('StorageAccountFileManagerAdapter', () => {
  let adapter: StorageAccountFileManagerAdapter;
  let fileManagerService: { uploadFiles: Mock; deleteFile: Mock; readFile: Mock };

  beforeEach(async () => {
    fileManagerService = { uploadFiles: vi.fn(), deleteFile: vi.fn(), readFile: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageAccountFileManagerAdapter,
        { provide: StorageAccountFileManagerService, useValue: fileManagerService },
      ],
    }).compile();

    adapter = module.get(StorageAccountFileManagerAdapter);
  });

  describe('uploadFiles', () => {
    const filePayloads: StorageAccountFileManagerFileUploadedInput[] = [
      {
        id: 'uuid-1',
        file: { stream: {} as never, filename: 'invoice.pdf', mimetype: 'application/pdf' },
        relativePathSegments: ['supplier-document'],
      },
    ];
    const uploaded: StorageAccountFileManagerFile[] = [
      {
        id: 'uuid-1',
        originFilename: 'invoice.pdf',
        filename: 'uuid-1.pdf',
        mimetype: 'application/pdf',
        extension: '.pdf',
        relativePathSegments: ['supplier-document'],
        isUploaded: true,
      },
    ];

    it('delegates to the internal service and returns its result untouched (type-faithful passthrough)', async () => {
      fileManagerService.uploadFiles.mockResolvedValue(uploaded);

      const result = await adapter.uploadFiles(filePayloads);

      expect(fileManagerService.uploadFiles).toHaveBeenCalledWith(filePayloads, undefined);
      expect(result).toBe(uploaded);
    });

    it('threads optional upload props through to the internal service (would fail if props are dropped)', async () => {
      fileManagerService.uploadFiles.mockResolvedValue(uploaded);

      await adapter.uploadFiles(filePayloads, { filenameFormat: 'filename' });

      expect(fileManagerService.uploadFiles).toHaveBeenCalledWith(filePayloads, {
        filenameFormat: 'filename',
      });
    });
  });

  describe('deleteFile', () => {
    it('delegates to the internal service (would fail if the adapter swallowed the call)', async () => {
      const filePayload: StorageAccountFileManagerFileInput = {
        filename: 'uuid-1.pdf',
        relativePathSegments: ['supplier-document'],
      };
      fileManagerService.deleteFile.mockResolvedValue(undefined);

      await adapter.deleteFile(filePayload);

      expect(fileManagerService.deleteFile).toHaveBeenCalledTimes(1);
      expect(fileManagerService.deleteFile).toHaveBeenCalledWith(filePayload);
    });
  });

  describe('readFile', () => {
    it('returns the bytes the internal service read for the same reference', async () => {
      const filePayload: StorageAccountFileManagerFileInput = {
        filename: 'uuid-1.pdf',
        relativePathSegments: ['supplier-document'],
        visibility: 'private',
      };
      const bytes = Buffer.from('%PDF-1.7');
      fileManagerService.readFile.mockResolvedValue(bytes);

      const result = await adapter.readFile(filePayload);

      expect(fileManagerService.readFile).toHaveBeenCalledWith(filePayload);
      expect(result).toBe(bytes);
    });
  });

  describe('type conformance', () => {
    it('adapter implements IStorageAccountFileManager contract (uploadFiles + deleteFile present)', () => {
      expect(typeof adapter.uploadFiles).toBe('function');
      expect(typeof adapter.deleteFile).toBe('function');
    });
  });
});
