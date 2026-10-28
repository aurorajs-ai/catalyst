// The handler resolves the linked catalog mailbox through the `tools` inbound port and checks the
// two folders the ingestion needs. A failure is an outcome of the test, never an exception, and
// the test creates the processed folder when it is missing and writes nothing else: the mailbox
// status belongs to the catalog's own test.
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
  const mailboxReader = { ensureFolder: vi.fn() };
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
    mailboxReader.ensureFolder.mockResolvedValue(false);

    handler = new BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler(
      findByIdService as never,
      mailboxInbound as never,
      mailboxReader as never,
    );
  });

  it('resolves the mailbox the legal entity references, ensures the processed folder with that connection, on one connection', async () => {
    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: true,
      createdFolders: [],
    });

    expect(findByIdService.main).toHaveBeenCalledWith(LEGAL_ENTITY_ID, undefined, handlerMeta);
    expect(mailboxInbound.resolveConnection).toHaveBeenCalledWith(MAILBOX_ID);
    expect(mailboxReader.ensureFolder).toHaveBeenCalledWith(CONNECTION, 'Inbox/Processed');
  });

  it('names the processed folder in createdFolders when the test had to create it', async () => {
    mailboxReader.ensureFolder.mockResolvedValue(true);

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: true,
      createdFolders: ['Inbox/Processed'],
    });
  });

  it('answers FOLDER_NOT_FOUND, creating nothing, when ensuring the folder finds no Inbox', async () => {
    mailboxReader.ensureFolder.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND, 'no inbox'),
    );

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: 'FOLDER_NOT_FOUND',
      createdFolders: [],
    });
  });

  it('answers with the port code, and no created folder, when ensuring the processed folder fails', async () => {
    mailboxReader.ensureFolder.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE, 'refused'),
    );

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: 'MAILBOX_UNREACHABLE',
      createdFolders: [],
    });
  });

  it('lets a failure that is not a mailbox error surface from ensuring the processed folder', async () => {
    mailboxReader.ensureFolder.mockRejectedValue(new TypeError('a bug'));

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).rejects.toThrow(
      TypeError,
    );
  });

  it('writes nothing, not even the credential rejection of a failed test', async () => {
    mailboxReader.ensureFolder.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
    );

    await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

    expect(mailboxInbound.reportCredentialsRejected).not.toHaveBeenCalled();
  });

  it('never returns the secret, nor the port message that echoes it, on success or failure', async () => {
    const portMessage = 'auth failed for clientSecret very-secret-value';
    const succeeded = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);
    mailboxReader.ensureFolder.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, portMessage),
    );
    const failed = await handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta);

    const serialized = JSON.stringify([succeeded, failed]);
    expect(failed).toEqual({
      success: false,
      errorCode: 'INVALID_CREDENTIALS',
      createdFolders: [],
    });
    expect(serialized).not.toContain('very-secret-value');
    expect(serialized).not.toContain(portMessage);
  });

  it('answers with the error code, and does not throw, when the mailbox rejects the credentials', async () => {
    mailboxReader.ensureFolder.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
    );

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: 'INVALID_CREDENTIALS',
      createdFolders: [],
    });
  });

  it.each([
    MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
  ])('answers with the %s code the port reported', async (code) => {
    mailboxReader.ensureFolder.mockRejectedValue(new MailboxReaderError(code, 'failed'));

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: code,
      createdFolders: [],
    });
  });

  it('reports MAILBOX_NOT_LINKED, without resolving or connecting, when the legal entity references no mailbox', async () => {
    findByIdService.main.mockResolvedValue({ id: LEGAL_ENTITY_ID, mailboxId: null });

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).resolves.toEqual({
      success: false,
      errorCode: 'MAILBOX_NOT_LINKED',
      createdFolders: [],
    });
    expect(mailboxInbound.resolveConnection).not.toHaveBeenCalled();
    expect(mailboxReader.ensureFolder).not.toHaveBeenCalled();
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
      createdFolders: [],
    });
    expect(mailboxReader.ensureFolder).not.toHaveBeenCalled();
  });

  it('throws NotFoundException for an unknown legal entity', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(handler.main({ id: LEGAL_ENTITY_ID }, undefined, handlerMeta)).rejects.toThrow(
      NotFoundException,
    );
    expect(mailboxInbound.resolveConnection).not.toHaveBeenCalled();
  });
});
