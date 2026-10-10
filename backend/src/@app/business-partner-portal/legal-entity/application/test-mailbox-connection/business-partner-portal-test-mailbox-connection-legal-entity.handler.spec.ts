// The handler builds the connection from the PERSISTED record, decrypts the credentials server-side
// and answers with a result — a credential failure is an outcome of the test, not an exception.
// Real RSA keys and the real Crypt round trip prove what reaches the port and what never leaves.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { NotFoundException } from '@nestjs/common';

import { BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler } from './business-partner-portal-test-mailbox-connection-legal-entity.handler.js';

const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const SECRET = '{"tenantId":"t","clientId":"c","clientSecret":"very-secret-value"}';

describe('BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-test-mailbox-handler-keys-'));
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

  const findByIdService = { main: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const mailboxReader = { testConnection: vi.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
  let ciphertext: string;
  let handler: BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler;

  const persisted = (overrides: Record<string, unknown> = {}) => ({
    id: LEGAL_ENTITY_ID,
    externalId: '1000',
    isConfigurationComplete: true,
    mailboxProvider: 'MICROSOFT_365',
    mailboxAddress: 'invoices@acme.example',
    mailboxCredentials: ciphertext,
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    ciphertext = Crypt.encryptWithAuroraPublicKey(SECRET);
    findByIdService.main.mockImplementation(async () => persisted());
    mailboxReader.testConnection.mockResolvedValue(undefined);

    handler = new BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler(
      findByIdService as never,
      updateByIdService as never,
      mailboxReader as never,
    );
  });

  it('tests the connection of the PERSISTED record: its provider, its address and the DECRYPTED secret, with the Inbox and the processed folder', async () => {
    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: true,
    });

    expect(findByIdService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID, undefined, handlerMeta);
    expect(mailboxReader.testConnection).toHaveBeenCalledWith(
      { provider: 'MICROSOFT_365', address: 'invoices@acme.example', secret: SECRET },
      ['Inbox', 'Inbox/Processed'],
    );
  });

  describe('isConfigurationComplete recomputation (BR-BPP-LEGAL-ENTITY-003)', () => {
    it('persists true, through the update service, when the test succeeds on a record flagged false that is in fact complete', async () => {
      findByIdService.main.mockImplementation(async () =>
        persisted({ isConfigurationComplete: false }),
      );

      await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
        success: true,
      });

      expect(updateByIdService.main).toHaveBeenCalledTimes(1);
      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id: LEGAL_ENTITY_ID, isConfigurationComplete: true },
        undefined,
        handlerMeta,
      );
    });

    it('persists false when the test succeeds on a record flagged true that lacks a piece the connection does not read (externalId)', async () => {
      findByIdService.main.mockImplementation(async () => persisted({ externalId: null }));

      await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

      expect(updateByIdService.main).toHaveBeenCalledWith(
        { id: LEGAL_ENTITY_ID, isConfigurationComplete: false },
        undefined,
        handlerMeta,
      );
    });

    it('writes nothing when the computed flag already equals the persisted one', async () => {
      await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('writes nothing when the test fails', async () => {
      findByIdService.main.mockImplementation(async () =>
        persisted({ isConfigurationComplete: false }),
      );
      mailboxReader.testConnection.mockRejectedValue(
        new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
      );

      await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });

  it('never returns the secret nor its ciphertext', async () => {
    const result = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

    expect(JSON.stringify(result)).not.toContain('very-secret-value');
    expect(JSON.stringify(result)).not.toContain(ciphertext);
  });

  it('answers with the error code, and does not throw, when the mailbox rejects the credentials', async () => {
    mailboxReader.testConnection.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
    );

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: 'INVALID_CREDENTIALS',
    });
  });

  it.each([
    MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
  ])('answers with the %s code the port reported', async (code) => {
    mailboxReader.testConnection.mockRejectedValue(new MailboxReaderError(code, 'failed'));

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: code,
    });
  });

  it.each([
    ['mailboxProvider', { mailboxProvider: null }],
    ['mailboxAddress', { mailboxAddress: null }],
    ['mailboxCredentials', { mailboxCredentials: null }],
  ])(
    'reports CONFIGURATION_INCOMPLETE, without calling the port, when %s is missing',
    async (_label, overrides) => {
      findByIdService.main.mockImplementation(async () => persisted(overrides));

      await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
        success: false,
        errorCode: 'CONFIGURATION_INCOMPLETE',
      });
      expect(mailboxReader.testConnection).not.toHaveBeenCalled();
    },
  );

  it('reports INVALID_CREDENTIALS, without calling the port, when the stored credentials cannot be decrypted', async () => {
    findByIdService.main.mockImplementation(async () =>
      persisted({ mailboxCredentials: 'not-a-ciphertext' }),
    );

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: 'INVALID_CREDENTIALS',
    });
    expect(mailboxReader.testConnection).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for an unknown legal entity', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );
    expect(mailboxReader.testConnection).not.toHaveBeenCalled();
  });

  it('lets a failure that is not a mailbox error surface instead of reporting it as a test result', async () => {
    mailboxReader.testConnection.mockRejectedValue(new TypeError('a bug'));

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).rejects.toThrow(
      TypeError,
    );
  });
});
