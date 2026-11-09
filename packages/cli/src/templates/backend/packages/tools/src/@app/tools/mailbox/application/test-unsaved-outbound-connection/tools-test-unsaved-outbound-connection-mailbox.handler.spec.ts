// The testing module provides NO find or update service: a handler that injected one could not be
// built, which is the structural guarantee that an unsaved test writes nothing.
import { ToolsMailboxMailerDisabledException } from '@app/tools/mailbox/shared/functions/index.js';
import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxCatalogProviders,
  MailboxReaderError,
} from '@aurora/modules/mailbox/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsTestUnsavedOutboundConnectionMailboxHandler } from './tools-test-unsaved-outbound-connection-mailbox.handler.js';

const SECRET = '{"host":"smtp.acme.example","password":"TOP-SECRET-PASSWORD"}';
const payload = (overrides: Record<string, unknown> = {}) =>
  ({
    provider: 'SMTP',
    secret: SECRET,
    address: 'invoices@acme.example',
    recipient: 'ops@example.com',
    ...overrides,
  }) as never;

describe('ToolsTestUnsavedOutboundConnectionMailboxHandler', () => {
  let handler: ToolsTestUnsavedOutboundConnectionMailboxHandler;
  const parse = vi.fn();
  const outboundDescriptor = vi.fn();
  const sender = { sendUnsaved: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    outboundDescriptor.mockReturnValue({ parse });
    sender.sendUnsaved.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsTestUnsavedOutboundConnectionMailboxHandler,
        { provide: MailboxCatalogProviders, useValue: { outboundDescriptor } },
        { provide: ToolsMailboxSenderService, useValue: sender },
      ],
    }).compile();

    handler = moduleRef.get(ToolsTestUnsavedOutboundConnectionMailboxHandler);
  });

  it.each([
    ['address', 'not-an-address'],
    ['address', 'a@example.com, b@example.com'],
    ['recipient', 'not-an-address'],
    ['recipient', 'a@example.com;b@example.com'],
    ['recipient', ''],
  ])('rejects the %s %j without parsing or sending', async (field, value) => {
    await expect(handler.main(payload({ [field]: value }))).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(parse).not.toHaveBeenCalled();
    expect(sender.sendUnsaved).not.toHaveBeenCalled();
  });

  it('parses the plaintext secret BEFORE sending, with the outbound descriptor', async () => {
    await handler.main(payload());

    expect(outboundDescriptor).toHaveBeenCalledWith('SMTP');
    expect(parse).toHaveBeenCalledWith(SECRET);
    expect(parse.mock.invocationCallOrder[0]).toBeLessThan(
      sender.sendUnsaved.mock.invocationCallOrder[0],
    );
  });

  it('rejects an invalid secret with a 400 naming the field and never sends', async () => {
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
    expect(sender.sendUnsaved).not.toHaveBeenCalled();
  });

  it('sends one test e-mail from the given address to the recipient and answers success', async () => {
    await expect(handler.main(payload())).resolves.toEqual({ success: true });

    expect(sender.sendUnsaved).toHaveBeenCalledTimes(1);
    expect(sender.sendUnsaved).toHaveBeenCalledWith(
      { address: 'invoices@acme.example', provider: 'SMTP', secret: SECRET },
      expect.objectContaining({ to: 'ops@example.com' }),
    );
  });

  it('answers MAILER_DISABLED when the platform mailer is off', async () => {
    sender.sendUnsaved.mockRejectedValue(new ToolsMailboxMailerDisabledException());

    await expect(handler.main(payload())).resolves.toEqual({
      success: false,
      errorCode: 'MAILER_DISABLED',
    });
  });

  it('answers a port error as a failing result carrying its code and nothing else', async () => {
    sender.sendUnsaved.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
    );

    await expect(handler.main(payload())).resolves.toEqual({
      success: false,
      errorCode: MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    });
  });

  it('lets an unexpected error surface', async () => {
    const bug = new Error('bug');
    sender.sendUnsaved.mockRejectedValue(bug);

    await expect(handler.main(payload())).rejects.toBe(bug);
  });
});
