// See storage-account-copy-file-manager.controller.spec.ts header — same
// documented "Jest + @Auth ESM limitation" workaround.
jest.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { StorageAccountFileManagerFileInput } from '@api/graphql';
import {
  StorageAccountFileManagerBase64,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager';

import { StorageAccountGetBase64FileFileManagerController } from './storage-account-get-base64-file-file-manager.controller';

describe('StorageAccountGetBase64FileFileManagerController', () => {
  const fileManagerService = { getBase64File: jest.fn() } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountGetBase64FileFileManagerController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new StorageAccountGetBase64FileFileManagerController(fileManagerService);
  });

  it('delegates the request body to StorageAccountFileManagerService.getBase64File and returns its result', async () => {
    const file: StorageAccountFileManagerFileInput = {
      filename: 'report.pdf',
      relativePathSegments: ['documents'],
    };
    const base64Result: StorageAccountFileManagerBase64 = { base64: 'ZmFrZS1jb250ZW50cw==' };
    (fileManagerService.getBase64File as jest.Mock).mockResolvedValue(base64Result);

    const result = await controller.getBase64File(file);

    expect(fileManagerService.getBase64File).toHaveBeenCalledWith(file);
    expect(result).toBe(base64Result);
  });
});
