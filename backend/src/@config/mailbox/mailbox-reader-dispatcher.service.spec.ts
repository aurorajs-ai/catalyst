import {
  MAILBOX_PROVIDER,
  MAILBOX_READER_ERROR_CODE,
  MailboxConnection,
  MailboxProvider,
  MailboxReaderError,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';

import { MailboxReaderDispatcherService } from './mailbox-reader-dispatcher.service.js';

class FakeAdapter extends MailboxReaderService {
  readonly listMessages = vi.fn<MailboxReaderService['listMessages']>();
  readonly getAttachmentContent = vi.fn<MailboxReaderService['getAttachmentContent']>();
  readonly moveMessage = vi.fn<MailboxReaderService['moveMessage']>();
  readonly testConnection = vi.fn<MailboxReaderService['testConnection']>();
  readonly ensureFolder = vi.fn<MailboxReaderService['ensureFolder']>();
}

function connectionOf(provider: MailboxProvider): MailboxConnection {
  return { address: 'invoices@acme.example', provider, secret: `secret-of-${provider}` };
}

describe('MailboxReaderDispatcherService', () => {
  let microsoft365: FakeAdapter;
  let imap: FakeAdapter;
  let google: FakeAdapter;
  let dispatcher: MailboxReaderDispatcherService;

  const fakes = (): Record<MailboxProvider, FakeAdapter> => ({
    [MAILBOX_PROVIDER.MICROSOFT_365]: microsoft365,
    [MAILBOX_PROVIDER.IMAP]: imap,
    [MAILBOX_PROVIDER.GOOGLE]: google,
  });

  beforeEach(() => {
    microsoft365 = new FakeAdapter();
    imap = new FakeAdapter();
    google = new FakeAdapter();
    dispatcher = new MailboxReaderDispatcherService(microsoft365, imap, google);
  });

  it('is an implementation of the mailbox port', () => {
    expect(dispatcher).toBeInstanceOf(MailboxReaderService);
  });

  describe.each(Object.values(MAILBOX_PROVIDER))('a connection of provider %s', (provider) => {
    const others = (): FakeAdapter[] =>
      Object.values(fakes()).filter((adapter) => adapter !== fakes()[provider]);

    it('routes listMessages to its adapter with the arguments unchanged', async () => {
      const connection = connectionOf(provider);
      const messages = [{ messageRef: 'ref' }] as never;
      fakes()[provider].listMessages.mockResolvedValue(messages);

      await expect(dispatcher.listMessages(connection, 'Inbox/Pending')).resolves.toBe(messages);

      expect(fakes()[provider].listMessages).toHaveBeenCalledExactlyOnceWith(
        connection,
        'Inbox/Pending',
      );
      others().forEach((adapter) => expect(adapter.listMessages).not.toHaveBeenCalled());
    });

    it('routes getAttachmentContent to its adapter with the arguments unchanged', async () => {
      const connection = connectionOf(provider);
      const content = Buffer.from('pdf-bytes');
      fakes()[provider].getAttachmentContent.mockResolvedValue(content);

      await expect(dispatcher.getAttachmentContent(connection, 'msg-ref', 'att-ref')).resolves.toBe(
        content,
      );

      expect(fakes()[provider].getAttachmentContent).toHaveBeenCalledExactlyOnceWith(
        connection,
        'msg-ref',
        'att-ref',
      );
      others().forEach((adapter) => expect(adapter.getAttachmentContent).not.toHaveBeenCalled());
    });

    it('routes moveMessage to its adapter with the arguments unchanged', async () => {
      const connection = connectionOf(provider);
      fakes()[provider].moveMessage.mockResolvedValue(undefined);

      await dispatcher.moveMessage(connection, 'msg-ref', 'Inbox/Processed');

      expect(fakes()[provider].moveMessage).toHaveBeenCalledExactlyOnceWith(
        connection,
        'msg-ref',
        'Inbox/Processed',
      );
      others().forEach((adapter) => expect(adapter.moveMessage).not.toHaveBeenCalled());
    });

    it('routes testConnection to its adapter with the arguments unchanged', async () => {
      const connection = connectionOf(provider);
      const folders = ['Inbox', 'Inbox/Processed'];
      fakes()[provider].testConnection.mockResolvedValue(undefined);

      await dispatcher.testConnection(connection, folders);

      expect(fakes()[provider].testConnection).toHaveBeenCalledExactlyOnceWith(connection, folders);
      others().forEach((adapter) => expect(adapter.testConnection).not.toHaveBeenCalled());
    });

    it('routes ensureFolder to its adapter with the arguments unchanged and returns its answer', async () => {
      const connection = connectionOf(provider);
      fakes()[provider].ensureFolder.mockResolvedValue(true);

      await expect(dispatcher.ensureFolder(connection, 'Inbox/Processed')).resolves.toBe(true);

      expect(fakes()[provider].ensureFolder).toHaveBeenCalledExactlyOnceWith(
        connection,
        'Inbox/Processed',
      );
      others().forEach((adapter) => expect(adapter.ensureFolder).not.toHaveBeenCalled());
    });

    it('rethrows the adapter error as the same instance', async () => {
      const failure = new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
        'The folder does not exist',
      );
      fakes()[provider].listMessages.mockRejectedValue(failure);

      await expect(dispatcher.listMessages(connectionOf(provider), 'Inbox')).rejects.toBe(failure);
    });
  });

  it('serves two mailboxes of different providers through one instance, each by its own provider', async () => {
    imap.listMessages.mockResolvedValue([]);
    microsoft365.listMessages.mockResolvedValue([]);

    await dispatcher.listMessages(connectionOf(MAILBOX_PROVIDER.IMAP), 'Inbox');
    await dispatcher.listMessages(connectionOf(MAILBOX_PROVIDER.MICROSOFT_365), 'Inbox');

    expect(imap.listMessages).toHaveBeenCalledTimes(1);
    expect(microsoft365.listMessages).toHaveBeenCalledTimes(1);
  });
});
