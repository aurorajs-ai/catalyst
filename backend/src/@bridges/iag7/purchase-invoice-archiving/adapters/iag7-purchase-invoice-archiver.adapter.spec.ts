import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  IAG7_SFTP_CLIENT_ERROR_KIND,
  Iag7SftpClient,
  Iag7SftpClientError,
} from '@app/iag7/sftp/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import {
  BusinessPartnerPortalPurchaseInvoiceArchiveError,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_ERROR_CODE as CODE,
  type BusinessPartnerPortalPurchaseInvoiceArchivePayload,
} from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { TOOLS_CUSTOM_FIELD_VALUE_STORE } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { Iag7PurchaseInvoiceArchiverAdapter } from './iag7-purchase-invoice-archiver.adapter.js';

describe('Iag7PurchaseInvoiceArchiverAdapter', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-iag7-archiver-keys-'));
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

  const client = { upload: vi.fn(), testConnection: vi.fn() };
  const valueStore = { readByKey: vi.fn() };
  let adapter: Iag7PurchaseInvoiceArchiverAdapter;

  const PASSWORD = 'sftp-secret-plaintext';
  const FINGERPRINT = 'SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s';
  const storedValues = (overrides: Record<string, unknown> = {}) => ({
    sftpHost: 'sftp.iag7.example',
    sftpPort: 2222,
    sftpBasePath: '/archive',
    sftpUser: 'archiver',
    sftpPassword: Crypt.encryptWithAuroraPublicKey(PASSWORD),
    sftpHostKeyFingerprint: FINGERPRINT,
    ...overrides,
  });

  const payload = (
    overrides: Partial<BusinessPartnerPortalPurchaseInvoiceArchivePayload> = {},
  ): BusinessPartnerPortalPurchaseInvoiceArchivePayload => ({
    invoiceId: 'inv-1',
    invoiceDate: '2026-10-15',
    supplierInvoiceNumber: 'F-1',
    supplierExternalId: 'S-100',
    legalEntityId: 'le-1',
    legalEntityExternalId: '1000',
    paymentMethodCode: 'TRANSFER',
    file: {
      content: Buffer.from('%PDF-1.7'),
      originFilename: 'F-1.pdf',
      extension: 'pdf',
      mimetype: 'application/pdf',
    },
    ...overrides,
  });

  const portFailureOf = async (action: () => Promise<unknown>) => {
    const thrown = await action().catch((error: unknown) => error);
    expect(thrown).toBeInstanceOf(BusinessPartnerPortalPurchaseInvoiceArchiveError);
    return thrown as BusinessPartnerPortalPurchaseInvoiceArchiveError;
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    valueStore.readByKey.mockResolvedValue(storedValues());
    client.upload.mockResolvedValue(undefined);
    client.testConnection.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        Iag7PurchaseInvoiceArchiverAdapter,
        { provide: Iag7SftpClient, useValue: client },
        { provide: TOOLS_CUSTOM_FIELD_VALUE_STORE, useValue: valueStore },
      ],
    }).compile();

    adapter = moduleRef.get(Iag7PurchaseInvoiceArchiverAdapter);
  });

  it('declares the archive enabled', () => {
    expect(adapter.isEnabled).toBe(true);
  });

  describe('archive', () => {
    it('reads the SFTP settings of the legal entity from its custom fields', async () => {
      await adapter.archive(payload());

      expect(valueStore.readByKey).toHaveBeenCalledWith('BusinessPartnerPortalLegalEntity', 'le-1');
    });

    it('uploads the bytes to base/year/month/supplier/legal entity/payment method/file with the decrypted settings', async () => {
      const content = Buffer.from('%PDF-1.7');

      const acknowledgement = await adapter.archive(
        payload({ file: { ...payload().file, content } }),
      );

      expect(client.upload).toHaveBeenCalledTimes(1);
      expect(client.upload).toHaveBeenCalledWith(
        {
          host: 'sftp.iag7.example',
          port: 2222,
          basePath: '/archive',
          username: 'archiver',
          password: PASSWORD,
          hostKeyFingerprint: FINGERPRINT,
        },
        '/archive/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
        content,
      );
      expect(acknowledgement).toEqual({
        remotePath: '/archive/2026/10/S-100/1000/TRANSFER/F-1_inv-1.pdf',
      });
    });

    it('leaves the payment method level out when the invoice has none', async () => {
      const { remotePath } = await adapter.archive(payload({ paymentMethodCode: null }));

      expect(remotePath).toBe('/archive/2026/10/S-100/1000/F-1_inv-1.pdf');
    });

    it('names the file after the invoice id alone when the supplier invoice number is missing', async () => {
      const { remotePath } = await adapter.archive(payload({ supplierInvoiceNumber: null }));

      expect(remotePath).toBe('/archive/2026/10/S-100/1000/TRANSFER/inv-1.pdf');
    });

    it('cannot be tricked into another folder by the codes of the data', async () => {
      const { remotePath } = await adapter.archive(
        payload({ supplierExternalId: '../../etc', legalEntityExternalId: '..\\..\\x' }),
      );

      expect(remotePath.split('/')).not.toContain('..');
      expect(remotePath.startsWith('/archive/2026/10/')).toBe(true);
      expect(remotePath.split('/').length).toBe(8);
    });

    describe('a legal entity that cannot be archived to', () => {
      it.each(['sftpHost', 'sftpUser', 'sftpPassword', 'sftpHostKeyFingerprint'])(
        'fails with CONFIGURATION_INCOMPLETE, before connecting, when %s is missing',
        async (key) => {
          valueStore.readByKey.mockResolvedValue(storedValues({ [key]: undefined }));

          const failure = await portFailureOf(() => adapter.archive(payload()));

          expect(failure.code).toBe(CODE.CONFIGURATION_INCOMPLETE);
          expect(failure.isConfigurationError).toBe(true);
          expect(client.upload).not.toHaveBeenCalled();
        },
      );

      it('fails with CONFIGURATION_INCOMPLETE when the legal entity has no values at all', async () => {
        valueStore.readByKey.mockResolvedValue({});

        const failure = await portFailureOf(() => adapter.archive(payload()));

        expect(failure.code).toBe(CODE.CONFIGURATION_INCOMPLETE);
      });

      it('fails with INVALID_CREDENTIALS, before connecting, when the password cannot be decrypted', async () => {
        valueStore.readByKey.mockResolvedValue(storedValues({ sftpPassword: 'not-a-ciphertext' }));

        const failure = await portFailureOf(() => adapter.archive(payload()));

        expect(failure.code).toBe(CODE.INVALID_CREDENTIALS);
        expect(failure.isConfigurationError).toBe(true);
        expect(client.upload).not.toHaveBeenCalled();
      });
    });

    describe('a failure of the SFTP client', () => {
      it.each([
        [IAG7_SFTP_CLIENT_ERROR_KIND.INVALID_CREDENTIALS, CODE.INVALID_CREDENTIALS, true],
        [IAG7_SFTP_CLIENT_ERROR_KIND.HOST_KEY_MISMATCH, CODE.HOST_KEY_MISMATCH, true],
        [IAG7_SFTP_CLIENT_ERROR_KIND.CONNECTION_FAILED, CODE.CONNECTION_FAILED, false],
        [IAG7_SFTP_CLIENT_ERROR_KIND.UPLOAD_FAILED, CODE.UPLOAD_FAILED, false],
      ])('%s becomes %s (configuration error: %s)', async (kind, code, isConfigurationError) => {
        client.upload.mockRejectedValue(new Iag7SftpClientError('client failure', kind));

        const failure = await portFailureOf(() => adapter.archive(payload()));

        expect(failure.code).toBe(code);
        expect(failure.isConfigurationError).toBe(isConfigurationError);
        expect(failure.message).toBe('client failure');
      });

      it('lets an unexpected error through as it is: a bug is not a port failure', async () => {
        const failure = new TypeError('boom');
        client.upload.mockRejectedValue(failure);

        await expect(adapter.archive(payload())).rejects.toBe(failure);
      });
    });

    it('never puts the decrypted password in a failure', async () => {
      client.upload.mockRejectedValue(
        new Iag7SftpClientError('The SFTP server did not accept the file', 'UPLOAD_FAILED'),
      );

      const failure = await portFailureOf(() => adapter.archive(payload()));

      expect(`${failure.message} ${JSON.stringify(failure)}`).not.toContain(PASSWORD);
    });
  });

  describe('testConnection', () => {
    it('tests the connection with the settings of the legal entity and answers success', async () => {
      await expect(adapter.testConnection('le-1')).resolves.toEqual({ success: true });

      expect(valueStore.readByKey).toHaveBeenCalledWith('BusinessPartnerPortalLegalEntity', 'le-1');
      expect(client.testConnection).toHaveBeenCalledWith({
        host: 'sftp.iag7.example',
        port: 2222,
        basePath: '/archive',
        username: 'archiver',
        password: PASSWORD,
        hostKeyFingerprint: FINGERPRINT,
      });
    });

    it('answers CONFIGURATION_INCOMPLETE without connecting when the configuration is incomplete', async () => {
      valueStore.readByKey.mockResolvedValue(storedValues({ sftpHost: undefined }));

      await expect(adapter.testConnection('le-1')).resolves.toEqual({
        success: false,
        errorCode: 'CONFIGURATION_INCOMPLETE',
      });
      expect(client.testConnection).not.toHaveBeenCalled();
    });

    it('answers INVALID_CREDENTIALS without connecting when the password cannot be decrypted', async () => {
      valueStore.readByKey.mockResolvedValue(storedValues({ sftpPassword: 'not-a-ciphertext' }));

      await expect(adapter.testConnection('le-1')).resolves.toEqual({
        success: false,
        errorCode: 'INVALID_CREDENTIALS',
      });
      expect(client.testConnection).not.toHaveBeenCalled();
    });

    it.each([
      [IAG7_SFTP_CLIENT_ERROR_KIND.INVALID_CREDENTIALS, 'INVALID_CREDENTIALS'],
      [IAG7_SFTP_CLIENT_ERROR_KIND.HOST_KEY_MISMATCH, 'HOST_KEY_MISMATCH'],
      [IAG7_SFTP_CLIENT_ERROR_KIND.CONNECTION_FAILED, 'CONNECTION_FAILED'],
      [IAG7_SFTP_CLIENT_ERROR_KIND.UPLOAD_FAILED, 'UPLOAD_FAILED'],
    ])(
      'answers a %s failure of the client as the result %s, never as an exception',
      async (kind, errorCode) => {
        client.testConnection.mockRejectedValue(new Iag7SftpClientError('client failure', kind));

        await expect(adapter.testConnection('le-1')).resolves.toEqual({
          success: false,
          errorCode,
        });
      },
    );

    it('lets an unexpected error through as it is', async () => {
      const failure = new TypeError('boom');
      client.testConnection.mockRejectedValue(failure);

      await expect(adapter.testConnection('le-1')).rejects.toBe(failure);
    });
  });
});
