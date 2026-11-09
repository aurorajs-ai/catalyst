// The testing module provides NO find or update service: a handler that injected one could not be
// built, which is the structural guarantee that an unsaved test writes nothing.
import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageCatalogProviders,
  FileStorageError,
} from '@aurora/modules/file-storage/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsTestUnsavedConnectionFileStorageHandler } from './tools-test-unsaved-connection-file-storage.handler.js';

const SECRET = '{"host":"sftp.acme.example","password":"SUPER-SECRET"}';

describe('ToolsTestUnsavedConnectionFileStorageHandler', () => {
  let handler: ToolsTestUnsavedConnectionFileStorageHandler;
  const parse = vi.fn();
  const testConnection = vi.fn();
  const descriptor = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();
    descriptor.mockReturnValue({ parse, testConnection });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsTestUnsavedConnectionFileStorageHandler,
        { provide: FileStorageCatalogProviders, useValue: { descriptor } },
      ],
    }).compile();

    handler = moduleRef.get(ToolsTestUnsavedConnectionFileStorageHandler);
  });

  it('parses the plaintext secret BEFORE testing it, with the descriptor of the provider', async () => {
    testConnection.mockResolvedValue({ success: true });

    await handler.main({ provider: 'SFTP', secret: SECRET } as never);

    expect(descriptor).toHaveBeenCalledWith('SFTP');
    expect(parse).toHaveBeenCalledWith(SECRET);
    expect(testConnection).toHaveBeenCalledWith(SECRET);
    expect(parse.mock.invocationCallOrder[0]).toBeLessThan(
      testConnection.mock.invocationCallOrder[0],
    );
  });

  it('rejects an invalid secret with a 400 naming the field and never reaches the descriptor test', async () => {
    parse.mockImplementation(() => {
      throw new FileStorageError(
        FILE_STORAGE_ERROR_CODE.INVALID_SECRET,
        '"hostKeyFingerprint" is required',
      );
    });

    const failure = await handler
      .main({ provider: 'SFTP', secret: SECRET } as never)
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    const body = JSON.stringify((failure as BadRequestException).getResponse());
    expect(body).toContain('hostKeyFingerprint');
    expect(body).not.toContain('SUPER-SECRET');
    expect(testConnection).not.toHaveBeenCalled();
  });

  it('returns a failing result exactly as the descriptor gives it', async () => {
    testConnection.mockResolvedValue({ success: false, errorCode: 'HOST_KEY_MISMATCH' });

    await expect(handler.main({ provider: 'SFTP', secret: SECRET } as never)).resolves.toEqual({
      success: false,
      errorCode: 'HOST_KEY_MISMATCH',
    });
  });

  it('returns a passing result exactly as the descriptor gives it', async () => {
    testConnection.mockResolvedValue({ success: true });

    await expect(handler.main({ provider: 'SFTP', secret: SECRET } as never)).resolves.toEqual({
      success: true,
    });
  });

  it('lets an unexpected error of the descriptor surface', async () => {
    const bug = new Error('bug');
    testConnection.mockRejectedValue(bug);

    await expect(handler.main({ provider: 'SFTP', secret: SECRET } as never)).rejects.toBe(bug);
  });
});
