import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import { Test } from '@nestjs/testing';

import { ToolsMailboxSenderAdapter } from './tools-mailbox-sender.adapter.js';

const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

describe('ToolsMailboxSenderAdapter', () => {
  let adapter: ToolsMailboxSenderAdapter;
  const sender = { send: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    sender.send.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsMailboxSenderAdapter,
        { provide: ToolsMailboxSenderService, useValue: sender },
      ],
    }).compile();

    adapter = moduleRef.get(ToolsMailboxSenderAdapter);
  });

  it('delegates the send to ToolsMailboxSenderService with the mailbox id and the mail', async () => {
    const attachments = [{ filename: 'a.pdf', content: Buffer.from('pdf') }];

    await adapter.send(MAILBOX_ID, {
      to: 'ops@example.com',
      subject: 'S',
      text: 'T',
      html: '<p>T</p>',
      attachments,
    });

    expect(sender.send).toHaveBeenCalledTimes(1);
    expect(sender.send).toHaveBeenCalledWith(MAILBOX_ID, {
      to: 'ops@example.com',
      subject: 'S',
      text: 'T',
      html: '<p>T</p>',
      attachments,
    });
  });

  it('accepts no `from` from the caller: it never reaches the service', async () => {
    await adapter.send(MAILBOX_ID, {
      to: 'ops@example.com',
      subject: 'S',
      html: '<p>T</p>',
      from: 'ceo@acme.example',
    } as never);

    expect(sender.send.mock.calls[0][1]).not.toHaveProperty('from');
  });

  it('propagates a failure of the service unchanged', async () => {
    const failure = new Error('boom');
    sender.send.mockRejectedValue(failure);

    await expect(
      adapter.send(MAILBOX_ID, { to: 'ops@example.com', subject: 'S', html: '<p>T</p>' }),
    ).rejects.toBe(failure);
  });
});
