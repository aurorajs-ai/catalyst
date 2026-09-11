// The `@Auth` decorator on this controller transitively pulls
// `@aurora/modules/authentication.module.ts`, which references
// `AuroraHubConsumerAdapter` (imports `jwks-rsa`, ESM-only — not transformed
// by ts-jest). Mocked BEFORE any import, per the documented "Jest + @Auth ESM
// limitation" (catalyst-backend-testing SKILL.md) — same workaround used by
// `authentication.module.spec.ts` and the storage-account GraphQL e2e spec.
// Mocked via the `aurora-hub/` sub-barrel (HR-BARRELS-004), NOT the deep file: production code
// (`authentication.module.ts`, `authentication-strategy.factory.ts`) ALSO imports
// `AuroraHubConsumerAdapter` from this same sub-barrel now, so this specifier resolves to the
// exact same module Jest must intercept. Mocking a DIFFERENT specifier (e.g. the deep file, while
// production imports the barrel — or vice versa) resolves to a different file and Jest's mock
// never intercepts the real require, letting `jwks-rsa` load for real.
jest.mock('@aurora/modules/authentication/infrastructure/strategies/aurora-hub', () => ({
  AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
    getPassportOptions() {
      return { jwtFromRequest: () => null, secretOrKey: 'mock' };
    }
    validate(): Promise<Record<string, never>> {
      return Promise.resolve({});
    }
  },
}));

import { StorageAccountFileManagerFileInput } from '@api/graphql';
import {
  StorageAccountFileManagerFile,
  StorageAccountFileManagerService,
} from '@app/storage-account/file-manager';

import { StorageAccountCopyFileManagerController } from './storage-account-copy-file-manager.controller';

describe('StorageAccountCopyFileManagerController', () => {
  const fileManagerService = { copy: jest.fn() } as unknown as StorageAccountFileManagerService;
  let controller: StorageAccountCopyFileManagerController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new StorageAccountCopyFileManagerController(fileManagerService);
  });

  it('delegates to StorageAccountFileManagerService.copy(src, dest) and returns its result', async () => {
    const src: StorageAccountFileManagerFileInput = {
      filename: 'source.txt',
      relativePathSegments: ['a'],
    };
    const dest: StorageAccountFileManagerFileInput = {
      filename: 'destination.txt',
      relativePathSegments: ['b'],
    };
    const copied: StorageAccountFileManagerFile = {
      id: 'uuid-1',
      originFilename: 'source.txt',
      filename: 'destination.txt',
      mimetype: 'text/plain',
      extension: '.txt',
      relativePathSegments: ['b'],
      isUploaded: true,
    };
    (fileManagerService.copy as jest.Mock).mockResolvedValue(copied);

    const result = await controller.copy(src, dest);

    expect(fileManagerService.copy).toHaveBeenCalledWith(src, dest);
    expect(result).toBe(copied);
  });
});
