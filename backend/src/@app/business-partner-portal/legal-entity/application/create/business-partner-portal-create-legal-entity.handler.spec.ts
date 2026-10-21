// Unit tests for BusinessPartnerPortalCreateLegalEntityHandler — BR-BPP-LEGAL-ENTITY-003
// (isConfigurationComplete is computed server-side) and BR-BPP-LEGAL-ENTITY-002
// (mailboxCredentials is encrypted at rest, never accepted from the client).
//
// Decorators run FOR REAL here (no @aurorajs.dev/core-back mock): @ApplySchema wraps
// the handler with the real Sanitize/Format pipeline against the real
// BusinessPartnerPortalLegalEntityFieldSchema, which is the only way to prove (a) the
// readOnly guard rejects a client-supplied isConfigurationComplete and (b) what reaches
// the create service for mailboxCredentials is real ciphertext, not the plaintext.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BusinessPartnerPortalCreateLegalEntityService } from '@app/business-partner-portal/legal-entity/application/create/business-partner-portal-create-legal-entity.service.js';
import { BusinessPartnerPortalLegalEntityCustomFieldValueService } from '@app/business-partner-portal/legal-entity/application/custom-field-value/business-partner-portal-legal-entity-custom-field-value.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { Crypt, DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalCreateLegalEntityHandler } from './business-partner-portal-create-legal-entity.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const TX = { marker: 'LEGAL_ENTITY_TX' };
// The create service runs inside the transaction the handler opens, so it receives the handler
// meta with that transaction handle merged into its repository options.
const txMeta = expect.objectContaining({
  repositoryOptions: expect.objectContaining({ auditing: null, transaction: TX }),
});

const buildPayload = (overrides: Record<string, unknown> = {}) => ({
  id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  code: 'ES-MAD-01',
  name: 'Acme Iberia',
  tin: 'B12345678',
  countryId: '7be2de38-b26b-5549-ba9e-8d04d32b1e03',
  sendWithUnmatchedTaxes: false,
  rowAmountTolerance: 0.02,
  totalAmountTolerance: 0.1,
  isActive: true,
  ...overrides,
});

describe('BusinessPartnerPortalCreateLegalEntityHandler', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-legal-entity-create-handler-keys-'));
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

  let handler: BusinessPartnerPortalCreateLegalEntityHandler;
  const eventEmitter = { emit: vi.fn() };
  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const customFieldValueService = { save: vi.fn() };
  const db = { transaction: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) =>
      callback(TX),
    );
    findByIdService.main.mockResolvedValue({ id: 'legal-entity-uuid-1111' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalCreateLegalEntityHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalCreateLegalEntityService, useValue: createService },
        { provide: BusinessPartnerPortalFindLegalEntityByIdService, useValue: findByIdService },
        {
          provide: BusinessPartnerPortalLegalEntityCustomFieldValueService,
          useValue: customFieldValueService,
        },
        { provide: DRIZZLE_CONNECTION, useValue: db },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalCreateLegalEntityHandler);
  });

  it('persists isConfigurationComplete=true when externalId, mailboxProvider, mailboxAddress and mailboxCredentials are all present', async () => {
    await handler.main(
      buildPayload({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'mailbox-secret',
      }),
      handlerMeta as any,
    );

    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ isConfigurationComplete: true }),
      txMeta,
    );
  });

  it('persists isConfigurationComplete=false when mailboxProvider is missing', async () => {
    await handler.main(
      buildPayload({
        externalId: '1000',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'mailbox-secret',
      }),
      handlerMeta as any,
    );

    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ isConfigurationComplete: false }),
      txMeta,
    );
  });

  it('persists isConfigurationComplete=false when externalId is missing', async () => {
    await handler.main(
      buildPayload({
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: 'mailbox-secret',
      }),
      handlerMeta as any,
    );

    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ isConfigurationComplete: false }),
      txMeta,
    );
  });

  it('persists isConfigurationComplete=false when neither mailboxAddress nor mailboxCredentials is supplied', async () => {
    await handler.main(buildPayload({ externalId: '1000' }), handlerMeta as any);

    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ isConfigurationComplete: false }),
      txMeta,
    );
  });

  it('encrypts mailboxCredentials before it reaches the create service — not the plaintext', async () => {
    const plaintext = 'mailbox-secret-plaintext';

    await handler.main(
      buildPayload({
        externalId: '1000',
        mailboxProvider: 'IMAP',
        mailboxAddress: 'invoices@acme.example',
        mailboxCredentials: plaintext,
      }),
      handlerMeta as any,
    );

    const persisted = createService.main.mock.calls[0][0];
    expect(persisted.mailboxCredentials).not.toBe(plaintext);
    // documented ciphertext shape: wrappedKey:iv:authTag:cipherText, each base64.
    expect(persisted.mailboxCredentials).toMatch(
      /^[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/,
    );
    expect(Crypt.decryptWithAuroraPrivateKey(persisted.mailboxCredentials)).toBe(plaintext);
  });

  it('rejects a client payload that carries isConfigurationComplete — readOnly guard, never reaches the service', async () => {
    const payload = buildPayload({ isConfigurationComplete: true } as any);

    await expect(handler.main(payload as any, handlerMeta as any)).rejects.toThrow(
      BadRequestException,
    );
    expect(createService.main).not.toHaveBeenCalled();
  });

  describe('custom field values', () => {
    const customFieldValues = [
      { definitionId: '8f0f6c3e-7d0a-4a43-9a43-0c0d4f1d2b11', value: 'sftp.acme.example' },
    ];

    it('saves the custom field values in the SAME transaction as the legal entity, in create mode', async () => {
      const sequence: string[] = [];
      createService.main.mockImplementation(async () => {
        sequence.push('create');
      });
      customFieldValueService.save.mockImplementation(async () => {
        sequence.push('values');
      });
      db.transaction.mockImplementation(async (callback: (tx: unknown) => Promise<void>) => {
        sequence.push('begin');
        await callback(TX);
        sequence.push('commit');
      });

      await handler.main(buildPayload({ customFieldValues }), handlerMeta as any);

      expect(sequence).toEqual(['begin', 'create', 'values', 'commit']);
      expect(customFieldValueService.save).toHaveBeenCalledWith(
        'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        customFieldValues,
        'create',
        { transaction: TX },
      );
    });

    it('never hands customFieldValues to the legal entity create service', async () => {
      await handler.main(buildPayload({ customFieldValues }), handlerMeta as any);

      expect(createService.main.mock.calls[0][0]).not.toHaveProperty('customFieldValues');
    });

    it('rolls the transaction back when the values are rejected', async () => {
      customFieldValueService.save.mockRejectedValue(new Error('required value missing'));

      await expect(
        handler.main(buildPayload({ customFieldValues }), handlerMeta as any),
      ).rejects.toThrow('required value missing');
    });
  });
});
