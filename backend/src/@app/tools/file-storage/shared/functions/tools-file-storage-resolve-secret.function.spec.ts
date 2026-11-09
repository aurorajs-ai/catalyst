// The secret rule of a create or update: the function receives a payload that already went through
// `@ApplySchema`, so a secret arrives ENCRYPTED and a status never (an empty secret is rejected by the schema's
// minimum length before it gets here). Encryption
// runs for real with a throwaway key pair; the descriptor is a fake whose parser rejects a secret
// containing "MALFORMED".
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  FILE_STORAGE_ERROR_CODE,
  FileStorageError,
  type FileStorageCatalogProviders,
} from '@aurora/modules/file-storage/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';

import { toolsFileStorageResolveSecret } from './tools-file-storage-resolve-secret.function.js';

const VALID = '{"host":"sftp.acme.example"}';
const MALFORMED = '{"MALFORMED":"SUPER-SECRET-VALUE"}';

describe('toolsFileStorageResolveSecret', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-file-storage-resolve-secret-keys-'));
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    writeFileSync(join(tmpKeysDir, 'oauth-public.key'), publicKey);
    writeFileSync(join(tmpKeysDir, 'oauth-private.key'), privateKey);
    process.env.OAUTH_PUBLIC_KEY_PATH = join(tmpKeysDir, 'oauth-public.key');
    process.env.OAUTH_PRIVATE_KEY_PATH = join(tmpKeysDir, 'oauth-private.key');
  });

  afterAll(() => {
    if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
    else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;
    if (previousPrivateKeyPath === undefined) delete process.env.OAUTH_PRIVATE_KEY_PATH;
    else process.env.OAUTH_PRIVATE_KEY_PATH = previousPrivateKeyPath;
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  const parse = vi.fn();
  const descriptor = vi.fn();
  const providers = { descriptor } as unknown as FileStorageCatalogProviders;
  const encrypted = (plain: string) => Crypt.encryptWithAuroraPublicKey(plain);
  const stored = { id: 'fs-1', provider: 'SFTP', secret: 'STORED-CIPHERTEXT', status: 'VERIFIED' };
  // The catalog has a single real provider today, so "the other one" is a stored legacy value.
  const otherStored = { ...stored, provider: 'OTHER' };

  beforeEach(() => {
    vi.clearAllMocks();
    parse.mockImplementation((secret: string) => {
      if (secret.includes('MALFORMED')) {
        throw new FileStorageError(
          FILE_STORAGE_ERROR_CODE.INVALID_SECRET,
          '"port" must be a TCP port',
        );
      }
    });
    descriptor.mockReturnValue({ parse, template: '{}' });
  });

  it('parses the DECRYPTED secret with the descriptor of the provider and sets CONFIGURED', () => {
    const payload = { id: 'fs-1', name: 'Archive', provider: 'SFTP', secret: encrypted(VALID) };

    const resolved = toolsFileStorageResolveSecret(providers, null, payload);

    expect(descriptor).toHaveBeenCalledWith('SFTP');
    expect(parse).toHaveBeenCalledWith(VALID);
    expect(resolved).toEqual({ ...payload, status: 'CONFIGURED' });
  });

  it('resets a failing file storage to CONFIGURED when a new valid secret arrives', () => {
    const payload = { id: 'fs-1', secret: encrypted(VALID) };

    const resolved = toolsFileStorageResolveSecret(
      providers,
      { ...stored, status: 'CONNECTION_ERROR' },
      payload,
    );

    expect(resolved).toMatchObject({ status: 'CONFIGURED' });
    expect(descriptor).toHaveBeenCalledWith('SFTP');
  });

  it('rejects a malformed secret naming the field and never carrying a value of it', () => {
    const failure = (() => {
      try {
        toolsFileStorageResolveSecret(providers, null, {
          provider: 'SFTP',
          secret: encrypted(MALFORMED),
        });
      } catch (error) {
        return error;
      }
    })();

    expect(failure).toBeInstanceOf(BadRequestException);
    const body = JSON.stringify((failure as BadRequestException).getResponse());
    expect(body).toContain('port');
    expect(body).toContain('tools.error.fileStorageSecretInvalid');
    expect(body).toContain('"detail":"\\"port\\" must be a TCP port"');
    expect(body).not.toContain('SUPER-SECRET-VALUE');
  });

  it('keeps the stored secret when an update omits it', () => {
    const resolved = toolsFileStorageResolveSecret(providers, stored, { id: 'fs-1', name: 'N' });

    expect(resolved).toEqual({ id: 'fs-1', name: 'N' });
    expect(parse).not.toHaveBeenCalled();
  });

  it('requires a new secret when the provider changes', () => {
    expect(() =>
      toolsFileStorageResolveSecret(providers, otherStored, { id: 'fs-1', provider: 'SFTP' }),
    ).toThrow(BadRequestException);
    expect(parse).not.toHaveBeenCalled();
  });

  it('accepts a provider change that comes with a new secret, parsed by the NEW provider', () => {
    toolsFileStorageResolveSecret(providers, otherStored, {
      id: 'fs-1',
      provider: 'SFTP',
      secret: encrypted(VALID),
    });

    expect(descriptor).toHaveBeenCalledWith('SFTP');
  });

  it('requires a secret on create', () => {
    expect(() =>
      toolsFileStorageResolveSecret(providers, null, { id: 'fs-1', provider: 'SFTP' }),
    ).toThrow(BadRequestException);
  });

  it('rejects a secret that arrives without any provider', () => {
    const failure = (() => {
      try {
        toolsFileStorageResolveSecret(providers, null, { secret: encrypted(VALID) });
      } catch (error) {
        return error;
      }
    })() as BadRequestException;

    expect(failure).toBeInstanceOf(BadRequestException);
    expect(JSON.stringify(failure.getResponse())).toContain(
      'tools.error.fileStorageSecretWithoutProvider',
    );
    expect(parse).not.toHaveBeenCalled();
  });

  it('lets an unexpected parser error surface instead of reporting it as a bad secret', () => {
    parse.mockImplementation(() => {
      throw new TypeError('bug');
    });

    expect(() =>
      toolsFileStorageResolveSecret(providers, null, {
        provider: 'SFTP',
        secret: encrypted(VALID),
      }),
    ).toThrow(TypeError);
  });
});
