// The handler resolves the linked catalog mailbox through the `tools` inbound port and checks the
// two folders the ingestion needs. A failure is an outcome of the test, never an exception, and
// the test writes nothing: the mailbox status belongs to the catalog's own test.
import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '@aurora/modules/mailbox/index.js';
import { NotFoundException } from '@nestjs/common';

import { BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler } from './business-partner-portal-test-mailbox-connection-legal-entity.handler.js';

const LEGAL_ENTITY_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const MAILBOX_ID = '0b6a8f5e-3f3c-4c1e-9d7a-2b1c3d4e5f60';
const SECRET = '{"tenantId":"t","clientId":"c","clientSecret":"very-secret-value"}';
const CONNECTION = { provider: 'MICROSOFT_365', address: 'invoices@acme.example', secret: SECRET };

describe('BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler', () => {
  const findByIdService = { main: vi.fn() };
  const mailboxInbound = { resolveConnection: vi.fn(), reportCredentialsRejected: vi.fn() };
  const mailboxReader = { testConnection: vi.fn() };
  const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
  let handler: BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler;

  beforeEach(() => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: LEGAL_ENTITY_ID, mailboxId: MAILBOX_ID });
    mailboxInbound.resolveConnection.mockResolvedValue({
      status: 'READY',
      connection: CONNECTION,
      inboundStatus: 'VERIFIED',
    });
    mailboxReader.testConnection.mockResolvedValue(undefined);

    handler = new BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler(
      findByIdService as never,
      mailboxInbound as never,
      mailboxReader as never,
    );
  });

  it('resolves the mailbox the legal entity references and tests the Inbox and the processed folder with that connection', async () => {
    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: true,
    });

    expect(findByIdService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID, undefined, handlerMeta);
    expect(mailboxInbound.resolveConnection).toHaveBeenCalledWith(MAILBOX_ID);
    expect(mailboxReader.testConnection).toHaveBeenCalledWith(CONNECTION, [
      'Inbox',
      'Inbox/Processed',
    ]);
  });

  it('writes nothing, not even the credential rejection of a failed test', async () => {
    mailboxReader.testConnection.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
    );

    await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

    expect(mailboxInbound.reportCredentialsRejected).not.toHaveBeenCalled();
  });

  it('never returns the secret, nor the port message that echoes it, on success or failure', async () => {
    const portMessage = 'auth failed for clientSecret very-secret-value';
    const succeeded = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);
    mailboxReader.testConnection.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, portMessage),
    );
    const failed = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

    const serialized = JSON.stringify([succeeded, failed]);
    expect(failed).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
    expect(serialized).not.toContain('very-secret-value');
    expect(serialized).not.toContain(portMessage);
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

  it('reports MAILBOX_NOT_LINKED, without resolving or connecting, when the legal entity references no mailbox', async () => {
    findByIdService.main.mockResolvedValue({ id: LEGAL_ENTITY_ID, mailboxId: null });

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: 'MAILBOX_NOT_LINKED',
    });
    expect(mailboxInbound.resolveConnection).not.toHaveBeenCalled();
    expect(mailboxReader.testConnection).not.toHaveBeenCalled();
  });

  it.each([
    ['NOT_CONFIGURED', 'MAILBOX_NOT_CONFIGURED'],
    ['CONNECTION_ERROR', 'MAILBOX_CONNECTION_ERROR'],
    ['UNDECRYPTABLE', 'INVALID_CREDENTIALS'],
  ])('reports %s as %s without connecting', async (status, errorCode) => {
    mailboxInbound.resolveConnection.mockResolvedValue({ status });

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode,
    });
    expect(mailboxReader.testConnection).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for an unknown legal entity', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );
    expect(mailboxInbound.resolveConnection).not.toHaveBeenCalled();
  });

  it('lets a failure that is not a mailbox error surface instead of reporting it as a test result', async () => {
    mailboxReader.testConnection.mockRejectedValue(new TypeError('a bug'));

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).rejects.toThrow(
      TypeError,
    );
  });
});
