// The parse-to-400 mapping shared by the save path and the stateless unsaved test. The descriptor is
// a fake whose parser rejects a secret containing "MALFORMED".
import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageError,
  type FileStorageCatalogProviders,
} from '@aurora/modules/file-storage/index.js';
import { BadRequestException } from '@nestjs/common';

import { toolsFileStorageParseSecret } from './tools-file-storage-parse-secret.function.js';

describe('toolsFileStorageParseSecret', () => {
  const parse = vi.fn();
  const descriptor = vi.fn();
  const providers = { descriptor } as unknown as FileStorageCatalogProviders;

  beforeEach(() => {
    vi.clearAllMocks();
    parse.mockImplementation((secret: string) => {
      if (secret.includes('MALFORMED')) {
        throw new FileStorageError(
          FILE_STORAGE_ERROR_CODE.INVALID_SECRET,
          '"hostKeyFingerprint" is required',
        );
      }
    });
    descriptor.mockReturnValue({ parse });
  });

  it('parses the plaintext with the descriptor chosen by the provider', () => {
    toolsFileStorageParseSecret(providers, 'SFTP', '{"host":"sftp.acme.example"}');

    expect(descriptor).toHaveBeenCalledWith('SFTP');
    expect(parse).toHaveBeenCalledWith('{"host":"sftp.acme.example"}');
  });

  it('maps a FileStorageError to a 400 that names the field and never carries a value', () => {
    const failure = (() => {
      try {
        toolsFileStorageParseSecret(providers, 'SFTP', '{"MALFORMED":"SUPER-SECRET-VALUE"}');
      } catch (error) {
        return error;
      }
    })();

    expect(failure).toBeInstanceOf(BadRequestException);
    const body = JSON.stringify((failure as BadRequestException).getResponse());
    expect(body).toContain('tools.error.fileStorageSecretInvalid');
    expect(body).toContain('hostKeyFingerprint');
    expect(body).not.toContain('SUPER-SECRET-VALUE');
  });

  it.each(['NOPE', 'toString'])(
    'rejects an unknown provider (%s) with a 400 before any lookup',
    (provider) => {
      const failure = (() => {
        try {
          toolsFileStorageParseSecret(providers, provider, '{"MALFORMED":"SUPER-SECRET-VALUE"}');
        } catch (error) {
          return error;
        }
      })();

      expect(failure).toBeInstanceOf(BadRequestException);
      const response = (failure as BadRequestException).getResponse();
      expect(response).toEqual({
        statusCode: 400,
        message: `Provider ${provider} is not supported`,
        translation: 'tools.error.fileStorageProviderNotSupported',
        placeholders: { provider },
      });
      expect(JSON.stringify(response)).not.toContain('SUPER-SECRET-VALUE');
      expect(descriptor).not.toHaveBeenCalled();
      expect(parse).not.toHaveBeenCalled();
    },
  );

  it('rethrows any other error instead of reporting it as a bad secret', () => {
    parse.mockImplementation(() => {
      throw new TypeError('bug');
    });

    expect(() => toolsFileStorageParseSecret(providers, 'SFTP', '{}')).toThrow(TypeError);
  });
});
