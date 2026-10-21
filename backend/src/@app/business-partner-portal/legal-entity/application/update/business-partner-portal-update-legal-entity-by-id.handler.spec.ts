// Unit tests for BusinessPartnerPortalUpdateLegalEntityByIdHandler — BR-BPP-LEGAL-ENTITY-003
// (isConfigurationComplete recomputed from the MERGE of the persisted record and the
// payload) and BR-BPP-LEGAL-ENTITY-002 (mailboxCredentials stays encrypted, and an
// unchanged value is never re-encrypted just because the payload omits it).
//
// Decorators run FOR REAL (no @aurorajs.dev/core-back mock) so the readOnly guard and the
// real Obj.diffAtomic persistence-delta logic are actually exercised, not assumed.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BusinessPartnerPortalLegalEntityCustomFieldValueService } from '@app/business-partner-portal/legal-entity/application/custom-field-value/business-partner-portal-legal-entity-custom-field-value.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/update/business-partner-portal-update-legal-entity-by-id.service.js';
import { Crypt, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalUpdateLegalEntityByIdHandler } from './business-partner-portal-update-legal-entity-by-id.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TX = { marker: 'LEGAL_ENTITY_TX' };
// The update service runs inside the transaction the handler opens, so it receives the handler
// meta with that transaction handle merged into its repository options.
const txMeta = expect.objectContaining({
  repositoryOptions: expect.objectContaining({ auditing: null, transaction: TX }),
});

// Mirrors what the SERVICE (not the @Format-decorated handler) returns: raw,
// unmasked persisted values — mailboxCredentials comes back as ciphertext, not
// undefined, because the update handler calls findByIdService.main() (the
// service) directly, bypassing @Format.
const buildPersisted = (overrides: Record<string, unknown> = {}) => ({
  id: LEGAL_ENTITY_ID,
  code: 'ES-MAD-01',
  name: 'Acme Iberia',
  tin: 'B12345678',
  countryId: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  isActive: true,
  externalId: null,
  mailboxProvider: null,
  mailboxAddress: null,
  mailboxCredentials: null,
  isConfigurationComplete: false,
  ...overrides,
});

describe('BusinessPartnerPortalUpdateLegalEntityByIdHandler', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-legal-entity-update-handler-keys-'));
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    writeFileSync(publicKeyPath, publicKey);
    writeFileSync(privateKeyPath, privateKey);

    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
  });

  afterAll(() => {
    if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
    else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;

    if (previousPrivateKeyPath === undefined) delete process.env.OAUTH_PRIVATE_KEY_PATH;
    else process.env.OAUTH_PRIVATE_KEY_PATH = previousPrivateKeyPath;

    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  let handler: BusinessPartnerPortalUpdateLegalEntityByIdHandler;
  const eventEmitter = { emit: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };
  const db = { transaction: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) =>
      callback(TX),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdateLegalEntityByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalUpdateLegalEntityByIdService, useValue: updateByIdService },
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findByIdService },
        {
          provide: BusinessPartnerPortalLegalEntityCustomFieldValueService,
          useValue: customFieldValueService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalUpdateLegalEntityByIdHandler);
  });

  it('flips isConfigurationComplete to true when the payload adds the last missing piece', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
      }),
    );

    await handler.main(
      { id: LEGAL_ENTITY_ID, mailboxCredentials: 'the-missing-secret' },
      undefined,
      handlerMeta as any,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: LEGAL_ENTITY_ID, isConfigurationComplete: true }),
      undefined,
      txMeta,
    );
  });

  it('flips isConfigurationComplete to false when the payload nulls a previously-present field', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
        isConfigurationComplete: true,
      }),
    );

    await handler.main({ id: LEGAL_ENTITY_ID, externalId: null }, undefined, handlerMeta as any);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: LEGAL_ENTITY_ID, isConfigurationComplete: false }),
      undefined,
      txMeta,
    );
  });

  it('flips isConfigurationComplete to true when the payload adds the missing mailboxProvider', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        externalId: '1000',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
      }),
    );

    await handler.main(
      { id: LEGAL_ENTITY_ID, mailboxProvider: 'MICROSOFT_365' } as any,
      undefined,
      handlerMeta as any,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: LEGAL_ENTITY_ID, isConfigurationComplete: true }),
      undefined,
      txMeta,
    );
  });

  it('flips isConfigurationComplete to false when the payload nulls mailboxProvider', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
        isConfigurationComplete: true,
      }),
    );

    await handler.main(
      { id: LEGAL_ENTITY_ID, mailboxProvider: null } as any,
      undefined,
      handlerMeta as any,
    );

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: LEGAL_ENTITY_ID, isConfigurationComplete: false }),
      undefined,
      txMeta,
    );
  });

  it('keeps the persisted verdict when the payload omits all four completeness fields', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
        isConfigurationComplete: true,
      }),
    );

    await handler.main(
      { id: LEGAL_ENTITY_ID, name: 'Acme Iberia SLU' },
      undefined,
      handlerMeta as any,
    );

    const dataToUpdate = updateByIdService.main.mock.calls[0][0];
    // Unchanged (true === true): Obj.diffAtomic must NOT emit isConfigurationComplete at all —
    // proves the verdict is kept, not merely recomputed to the same value by coincidence.
    expect(dataToUpdate).not.toHaveProperty('isConfigurationComplete');
  });

  it('encrypts mailboxCredentials before it reaches the update service — not the plaintext', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'wrapped:iv:tag:cipher',
        isConfigurationComplete: true,
      }),
    );
    const plaintext = 'new-mailbox-secret-plaintext';

    await handler.main(
      { id: LEGAL_ENTITY_ID, mailboxCredentials: plaintext },
      undefined,
      handlerMeta as any,
    );

    const dataToUpdate = updateByIdService.main.mock.calls[0][0];
    expect(dataToUpdate.mailboxCredentials).not.toBe(plaintext);
    // documented ciphertext shape: wrappedKey:iv:authTag:cipherText, each base64.
    expect(dataToUpdate.mailboxCredentials).toMatch(
      /^[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/,
    );
    expect(Crypt.decryptWithAuroraPrivateKey(dataToUpdate.mailboxCredentials)).toBe(plaintext);
  });

  it('rejects a client payload that carries isConfigurationComplete — readOnly guard, never reaches the service', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted());

    await expect(
      handler.main(
        { id: LEGAL_ENTITY_ID, isConfigurationComplete: true } as any,
        undefined,
        handlerMeta as any,
      ),
    ).rejects.toThrow(BadRequestException);
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  describe('custom field values', () => {
    const customFieldValues = [
      { definitionId: '8f0f6c3e-7d0a-4a43-9a43-0c0d4f1d2b11', value: 'sftp.acme.example' },
    ];

    beforeEach(() => {
      findByIdService.main.mockResolvedValue(buildPersisted());
    });

    it('saves the custom field values in the SAME transaction as the update, in update mode', async () => {
      const sequence: string[] = [];
      updateByIdService.main.mockImplementation(async () => {
        sequence.push('update');
      });
      customFieldValueService.save.mockImplementation(async () => {
        sequence.push('values');
      });
      db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) => {
        sequence.push('begin');
        await callback(TX);
        sequence.push('commit');
      });

      await handler.main(
        { id: LEGAL_ENTITY_ID, customFieldValues } as any,
        undefined,
        handlerMeta as any,
      );

      expect(sequence).toEqual(['begin', 'update', 'values', 'commit']);
      expect(customFieldValueService.save).toHaveBeenCalledWith(
        LEGAL_ENTITY_ID,
        customFieldValues,
        'update',
        { transaction: TX },
      );
    });

    it('never hands customFieldValues to the legal entity update service', async () => {
      await handler.main(
        { id: LEGAL_ENTITY_ID, customFieldValues } as any,
        undefined,
        handlerMeta as any,
      );

      expect(updateByIdService.main.mock.calls[0][0]).not.toHaveProperty('customFieldValues');
    });
  });
});
