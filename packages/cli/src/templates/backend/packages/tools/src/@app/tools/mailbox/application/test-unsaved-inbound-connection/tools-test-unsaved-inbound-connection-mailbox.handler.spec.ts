// The testing module provides NO find or update service: a handler that injected one could not be
// built, which is the structural guarantee that an unsaved test writes nothing.
import {
  MAILBOX_INBOX_FOLDER,
  MAILBOX_READER_ERROR_CODE,
  MailboxCatalogProviders,
  MailboxReaderError,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsTestUnsavedInboundConnectionMailboxHandler } from './tools-test-unsaved-inbound-connection-mailbox.handler.js';

const SECRET = '{"host":"imap.acme.example","password":"TOP-SECRET-PASSWORD"}';
const payload = (overrides: Record<string, unknown> = {}) =>
  ({ provider: 'IMAP', secret: SECRET, address: 'invoices@acme.example', ...overrides }) as never;

describe('ToolsTestUnsavedInboundConnectionMailboxHandler', () => {
  let handler: ToolsTestUnsavedInboundConnectionMailboxHandler;
  const parse = vi.fn();
  const inboundDescriptor = vi.fn();
  const mailboxReader = { testConnection: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    inboundDescriptor.mockReturnValue({ parse });
    mailboxReader.testConnection.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsTestUnsavedInboundConnectionMailboxHandler,
        { provide: MailboxCatalogProviders, useValue: { inboundDescriptor } },
        { provide: MailboxReaderService, useValue: mailboxReader },
      ],
    }).compile();

    handler = moduleRef.get(ToolsTestUnsavedInboundConnectionMailboxHandler);
  });

  it.each(['not-an-address', 'a@example.com, b@example.com', 'Name <a@example.com>', ''])(
    'rejects the address %j without parsing or connecting',
    async (address) => {
      await expect(handler.main(payload({ address }))).rejects.toBeInstanceOf(BadRequestException);

      expect(parse).not.toHaveBeenCalled();
      expect(mailboxReader.testConnection).not.toHaveBeenCalled();
    },
  );

  it('parses the plaintext secret BEFORE the reader, with the inbound descriptor', async () => {
    await handler.main(payload());

    expect(inboundDescriptor).toHaveBeenCalledWith('IMAP');
    expect(parse).toHaveBeenCalledWith(SECRET);
    expect(parse.mock.invocationCallOrder[0]).toBeLessThan(
      mailboxReader.testConnection.mock.invocationCallOrder[0],
    );
  });

  it('rejects an invalid secret with a 400 naming the field and never reaches the reader', async () => {
    parse.mockImplementation(() => {
      throw new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        '"host" is required',
      );
    });

    const failure = await handler.main(payload()).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    const body = JSON.stringify((failure as BadRequestException).getResponse());
    expect(body).toContain('\\"host\\" is required');
    expect(body).not.toContain('TOP-SECRET-PASSWORD');
    expect(mailboxReader.testConnection).not.toHaveBeenCalled();
  });

  it('asks the reader to resolve the Inbox only, with the given address, provider and secret', async () => {
    await expect(handler.main(payload())).resolves.toEqual({ success: true });

    expect(mailboxReader.testConnection).toHaveBeenCalledWith(
      { address: 'invoices@acme.example', provider: 'IMAP', secret: SECRET },
      [MAILBOX_INBOX_FOLDER],
    );
  });

  it('answers a port error as a failing result carrying its code and nothing else', async () => {
    mailboxReader.testConnection.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
    );

    await expect(handler.main(payload())).resolves.toEqual({
      success: false,
      errorCode: MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    });
  });

  it('lets an unexpected error surface', async () => {
    const bug = new Error('bug');
    mailboxReader.testConnection.mockRejectedValue(bug);

    await expect(handler.main(payload())).rejects.toBe(bug);
  });
});
