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
import { StorageAccountFileManagerFileInput } from '@api/graphql.js';
import {
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager/index.js';

import { StorageAccountGetBase64FileFileManagerController } from './storage-account-get-base64-file-file-manager.controller.js';

describe('StorageAccountGetBase64FileFileManagerController', () => {
  const fileManagerService = {
    getBase64File: vi.fn(),
  } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountGetBase64FileFileManagerController;

  beforeEach(() => {
    vi.clearAllMocks();
    controller = new StorageAccountGetBase64FileFileManagerController(fileManagerService);
  });

  it('delegates the request body to StorageAccountFileManagerService.getBase64File and returns its result', async () => {
    const file: StorageAccountFileManagerFileInput = {
      filename: 'report.pdf',
      relativePathSegments: ['documents'],
    };
    const base64Result: StorageAccountFileManagerBase64 = { base64: 'ZmFrZS1jb250ZW50cw==' };
    (fileManagerService.getBase64File as Mock).mockResolvedValue(base64Result);

    const result = await controller.getBase64File(file);

    expect(fileManagerService.getBase64File).toHaveBeenCalledWith(file);
    expect(result).toBe(base64Result);
  });
});
