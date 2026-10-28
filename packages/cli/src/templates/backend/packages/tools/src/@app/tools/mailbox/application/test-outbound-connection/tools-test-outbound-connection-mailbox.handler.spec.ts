// The outbound test sends a REAL e-mail through the sender service, so VERIFIED means the mailbox
// really sends. The sender and the update service are fakes.
import { ToolsUpdateMailboxByIdService } from '@app/tools/mailbox/application/update/tools-update-mailbox-by-id.service.js';
import { ToolsMailboxMailerDisabledException } from '@app/tools/mailbox/shared/functions/index.js';
import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '@aurora/modules/mailbox/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsTestOutboundConnectionMailboxHandler } from './tools-test-outbound-connection-mailbox.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const payload = (recipient: string) => ({ id: MAILBOX_ID, recipient });

describe('ToolsTestOutboundConnectionMailboxHandler', () => {
  let handler: ToolsTestOutboundConnectionMailboxHandler;
  const sender = { send: vi.fn() };
  const updateByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    sender.send.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsTestOutboundConnectionMailboxHandler,
        { provide: ToolsMailboxSenderService, useValue: sender },
        { provide: ToolsUpdateMailboxByIdService, useValue: updateByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ToolsTestOutboundConnectionMailboxHandler);
  });

  it.each(['not-an-address', 'a@example.com, b@example.com', 'a@example.com;b@example.com', ''])(
    'rejects the recipient %j without sending and leaves the status alone',
    async (recipient) => {
      await expect(handler.main(payload(recipient), undefined, handlerMeta)).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(sender.send).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    },
  );

  it('sends one e-mail to the recipient through the mailbox and marks the direction VERIFIED', async () => {
    const result = await handler.main(payload('ops@example.com'), undefined, handlerMeta);

    expect(result).toEqual({ success: true });
    expect(sender.send).toHaveBeenCalledTimes(1);
    expect(sender.send).toHaveBeenCalledWith(
      MAILBOX_ID,
      expect.objectContaining({ to: 'ops@example.com', html: expect.any(String) }),
    );
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: MAILBOX_ID, outboundStatus: 'VERIFIED' },
      undefined,
      handlerMeta,
    );
  });

  it('answers a provider failure with its category and marks the direction CONNECTION_ERROR', async () => {
    sender.send.mockRejectedValue(
      new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'refused'),
    );

    const result = await handler.main(payload('ops@example.com'), undefined, handlerMeta);

    expect(result).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
    expect(updateByIdService.main).toHaveBeenCalledWith(
      { id: MAILBOX_ID, outboundStatus: 'CONNECTION_ERROR' },
      undefined,
      handlerMeta,
    );
  });

  it('says the mailer is disabled and leaves the status unchanged', async () => {
    sender.send.mockRejectedValue(new ToolsMailboxMailerDisabledException());

    const result = await handler.main(payload('ops@example.com'), undefined, handlerMeta);

    expect(result).toEqual({ success: false, errorCode: 'MAILER_DISABLED' });
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('lets an unknown mailbox surface as an error and writes no status', async () => {
    sender.send.mockRejectedValue(new NotFoundException());

    await expect(
      handler.main(payload('ops@example.com'), undefined, handlerMeta),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('lets an unexpected error surface instead of reporting a failed connection', async () => {
    sender.send.mockRejectedValue(new TypeError('bug'));

    await expect(handler.main(payload('ops@example.com'), undefined, handlerMeta)).rejects.toThrow(
      TypeError,
    );

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });
});
