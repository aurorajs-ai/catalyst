// The inbound test reads the PERSISTED mailbox, decrypts its secret and asks the reading port to
// reach the Inbox. Encryption runs for real; the reading port and the update service are fakes.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsUpdateMailboxByIdService } from '@app/tools/mailbox/application/update/tools-update-mailbox-by-id.service.js';
import {
  MAILBOX_INBOX_FOLDER,
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsTestInboundConnectionMailboxHandler } from './tools-test-inbound-connection-mailbox.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const SECRET = '{"host":"imap.acme.example","password":"TOP-SECRET-PASSWORD"}';

describe('ToolsTestInboundConnectionMailboxHandler', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-mailbox-test-inbound-keys-'));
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

  let handler: ToolsTestInboundConnectionMailboxHandler;
  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const mailboxReader = { testConnection: vi.fn() };

  const persisted = (overrides: Record<string, unknown> = {}) => ({
    id: MAILBOX_ID,
    address: 'invoices@acme.example',
    inboundProvider: 'IMAP',
    inboundSecret: Crypt.encryptWithAuroraPublicKey(SECRET),
    inboundStatus: 'CONFIGURED',
    ...overrides,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    mailboxReader.testConnection.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsTestInboundConnectionMailboxHandler,
        { provide: ToolsFindMailboxByIdService, useValue: findByIdService },
        { provide: ToolsUpdateMailboxByIdService, useValue: updateByIdService },
        { provide: MailboxReaderService, useValue: mailboxReader },
      ],
    }).compile();

    handler = moduleRef.get(ToolsTestInboundConnectionMailboxHandler);
  });

  it('rejects an unknown mailbox', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: MAILBOX_ID }, undefined, handlerMeta)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it.each([
    ['no provider', { inboundProvider: null }],
    ['no secret', { inboundSecret: null }],
  ])(
    'rejects a mailbox with %s without connecting and leaves the status alone',
    async (_label, overrides) => {
      findByIdService.main.mockResolvedValue(persisted(overrides));

      await expect(handler.main({ id: MAILBOX_ID }, undefined, handlerMeta)).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(mailboxReader.testConnection).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    },
  );

  it('resolves the Inbox only, with the decrypted secret, and marks the direction VERIFIED', async () => {
    findByIdService.main.mockResolvedValue(persisted());

    const result = await handler.main({ id: MAILBOX_ID }, undefined, handlerMeta);

    expect(result).toEqual({ success: true });
    expect(mailboxReader.testConnection).toHaveBeenCalledWith(
      { address: 'invoices@acme.example', provider: 'IMAP', secret: SECRET },
      [MAILBOX_INBOX_FOLDER],
    );
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: MAILBOX_ID, inboundStatus: 'VERIFIED' },
      undefined,
      handlerMeta,
    );
  });

  it('answers a port error with its category and marks the direction CONNECTION_ERROR', async () => {
    findByIdService.main.mockResolvedValue(persisted());
    mailboxReader.testConnection.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'refused'),
    );

    const result = await handler.main({ id: MAILBOX_ID }, undefined, handlerMeta);

    expect(result).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: MAILBOX_ID, inboundStatus: 'CONNECTION_ERROR' },
      undefined,
      handlerMeta,
    );
  });

  it('lets an unexpected error surface instead of reporting a failed connection', async () => {
    findByIdService.main.mockResolvedValue(persisted());
    mailboxReader.testConnection.mockRejectedValue(new TypeError('bug'));

    await expect(handler.main({ id: MAILBOX_ID }, undefined, handlerMeta)).rejects.toThrow(
      TypeError,
    );

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('reports a secret that cannot be decrypted as invalid credentials without calling the port', async () => {
    findByIdService.main.mockResolvedValue(persisted({ inboundSecret: 'not:a:valid:ciphertext' }));

    const result = await handler.main({ id: MAILBOX_ID }, undefined, handlerMeta);

    expect(result).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
    expect(mailboxReader.testConnection).not.toHaveBeenCalled();
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: MAILBOX_ID, inboundStatus: 'CONNECTION_ERROR' },
      undefined,
      handlerMeta,
    );
  });

  it('never puts the secret in the response, whatever the outcome', async () => {
    findByIdService.main.mockResolvedValue(persisted());
    // The port's own message echoes the secret, as a careless adapter could.
    const portMessage = 'login failed with password TOP-SECRET-PASSWORD';
    mailboxReader.testConnection.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE, portMessage),
    );

    const failed = await handler.main({ id: MAILBOX_ID }, undefined, handlerMeta);
    mailboxReader.testConnection.mockResolvedValue(undefined);
    const succeeded = await handler.main({ id: MAILBOX_ID }, undefined, handlerMeta);

    const serialized = JSON.stringify([failed, succeeded]);
    expect(failed).toEqual({ success: false, errorCode: 'PROVIDER_UNAVAILABLE' });
    expect(serialized).not.toContain('TOP-SECRET-PASSWORD');
    expect(serialized).not.toContain(portMessage);
  });
});
