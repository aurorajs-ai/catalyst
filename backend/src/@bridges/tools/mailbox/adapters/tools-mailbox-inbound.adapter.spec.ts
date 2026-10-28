import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  ToolsDrizzleMailboxRepository,
  ToolsFindMailboxByIdService,
} from '@app/tools/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsMailboxInboundAdapter } from './tools-mailbox-inbound.adapter.js';

const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const SECRET = '{"host":"imap.acme.example","password":"TOP-SECRET-PASSWORD"}';

describe('ToolsMailboxInboundAdapter', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-mailbox-inbound-adapter-keys-'));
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

  let adapter: ToolsMailboxInboundAdapter;
  const findByIdService = { main: vi.fn() };
  const repository = { markInboundCredentialsRejected: vi.fn() };

  const persisted = (overrides: Record<string, unknown> = {}) => ({
    id: MAILBOX_ID,
    address: 'invoices@acme.example',
    inboundProvider: 'IMAP',
    inboundSecret: Crypt.encryptWithAuroraPublicKey(SECRET),
    inboundStatus: 'VERIFIED',
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(persisted());

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsMailboxInboundAdapter,
        { provide: ToolsFindMailboxByIdService, useValue: findByIdService },
        { provide: ToolsDrizzleMailboxRepository, useValue: repository },
      ],
    }).compile();

    adapter = moduleRef.get(ToolsMailboxInboundAdapter);
  });

  describe('resolveConnection', () => {
    it.each(['CONFIGURED', 'VERIFIED'])(
      'hands out the connection with the decrypted secret and the %s status',
      async (inboundStatus) => {
        findByIdService.main.mockResolvedValue(persisted({ inboundStatus }));

        const result = await adapter.resolveConnection(MAILBOX_ID);

        expect(result).toEqual({
          status: 'READY',
          connection: { address: 'invoices@acme.example', provider: 'IMAP', secret: SECRET },
          inboundStatus,
        });
      },
    );

    it.each([
      ['no provider', { inboundProvider: null }],
      ['no secret', { inboundSecret: null }],
    ])('answers NOT_CONFIGURED with %s, and no secret', async (_label, overrides) => {
      findByIdService.main.mockResolvedValue(persisted(overrides));

      const result = await adapter.resolveConnection(MAILBOX_ID);

      expect(result).toEqual({ status: 'NOT_CONFIGURED' });
    });

    it('answers CONNECTION_ERROR without the secret when the mailbox is failing', async () => {
      findByIdService.main.mockResolvedValue(persisted({ inboundStatus: 'CONNECTION_ERROR' }));

      const result = await adapter.resolveConnection(MAILBOX_ID);

      expect(result).toEqual({ status: 'CONNECTION_ERROR' });
      expect(JSON.stringify(result)).not.toContain('TOP-SECRET-PASSWORD');
    });

    it('answers UNDECRYPTABLE without a secret when this server cannot decrypt it', async () => {
      findByIdService.main.mockResolvedValue(
        persisted({ inboundSecret: 'not:a:valid:ciphertext' }),
      );

      const result = await adapter.resolveConnection(MAILBOX_ID);

      expect(result).toEqual({ status: 'UNDECRYPTABLE' });
    });

    it('rejects an unknown id with the mailbox-not-found error instead of a result', async () => {
      findByIdService.main.mockResolvedValue(null);

      const failure = await adapter.resolveConnection(MAILBOX_ID).catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(NotFoundException);
      expect((failure as NotFoundException).getResponse()).toMatchObject({
        translation: 'tools.error.mailboxNotFound',
      });
    });
  });

  describe('reportCredentialsRejected', () => {
    it('answers true only for the call whose conditional update changed the status', async () => {
      repository.markInboundCredentialsRejected
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);

      await expect(adapter.reportCredentialsRejected(MAILBOX_ID)).resolves.toBe(true);
      await expect(adapter.reportCredentialsRejected(MAILBOX_ID)).resolves.toBe(false);

      expect(repository.markInboundCredentialsRejected).toHaveBeenCalledWith(MAILBOX_ID);
    });

    it('rejects an unknown id instead of answering false, which would read as "already reported"', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expect(adapter.reportCredentialsRejected(MAILBOX_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );

      expect(repository.markInboundCredentialsRejected).not.toHaveBeenCalled();
    });
  });
});
