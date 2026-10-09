import {
  MAILBOX_PROVIDER,
  MAILBOX_READER_ERROR_CODE,
  MailboxConnection,
  MailboxProvider,
  MailboxReaderError,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';

import {
  MailboxReaderAdapters,
  MailboxReaderDispatcherService,
} from './mailbox-reader-dispatcher.service.js';

class FakeAdapter extends MailboxReaderService {
  readonly listMessages = vi.fn<MailboxReaderService['listMessages']>();
  readonly getAttachmentContent = vi.fn<MailboxReaderService['getAttachmentContent']>();
  readonly moveMessage = vi.fn<MailboxReaderService['moveMessage']>();
  readonly testConnection = vi.fn<MailboxReaderService['testConnection']>();
}

function connectionOf(provider: MailboxProvider): MailboxConnection {
  return { address: 'invoices@acme.example', provider, secret: `secret-of-${provider}` };
}

describe('MailboxReaderDispatcherService', () => {
  let microsoft365: FakeAdapter;
  let imap: FakeAdapter;
  let dispatcher: MailboxReaderDispatcherService;

  const fakes = (): Record<MailboxProvider, FakeAdapter> => ({
    [MAILBOX_PROVIDER.MICROSOFT_365]: microsoft365,
    [MAILBOX_PROVIDER.IMAP]: imap,
  });

  beforeEach(() => {
    microsoft365 = new FakeAdapter();
    imap = new FakeAdapter();
    dispatcher = new MailboxReaderDispatcherService(microsoft365, imap);
  });

  it('is an implementation of the mailbox port', () => {
    expect(dispatcher).toBeInstanceOf(MailboxReaderService);
  });

  describe.each(Object.values(MAILBOX_PROVIDER))('a connection of provider %s', (provider) => {
    const other = (): FakeAdapter => (provider === MAILBOX_PROVIDER.IMAP ? microsoft365 : imap);

    it('routes listMessages to its adapter with the arguments unchanged', async () => {
      const connection = connectionOf(provider);
      const messages = [{ messageRef: 'ref' }] as never;
      fakes()[provider].listMessages.mockResolvedValue(messages);

      await expect(dispatcher.listMessages(connection, 'Inbox/Pending')).resolves.toBe(messages);

      expect(fakes()[provider].listMessages).toHaveBeenCalledExactlyOnceWith(
        connection,
        'Inbox/Pending',
      );
      expect(other().listMessages).not.toHaveBeenCalled();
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
      expect(other().getAttachmentContent).not.toHaveBeenCalled();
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
      expect(other().moveMessage).not.toHaveBeenCalled();
    });

    it('routes testConnection to its adapter with the arguments unchanged', async () => {
      const connection = connectionOf(provider);
      const folders = ['Inbox', 'Inbox/Processed'];
      fakes()[provider].testConnection.mockResolvedValue(undefined);

      await dispatcher.testConnection(connection, folders);

      expect(fakes()[provider].testConnection).toHaveBeenCalledExactlyOnceWith(connection, folders);
      expect(other().testConnection).not.toHaveBeenCalled();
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

  it('fails type checking when the registration of a provider is missing', () => {
    // The alias is the type of the dispatcher's own field. `tsc` is the check: if the alias were
    // loosened, this directive would be unused and the type check would report it.
    // @ts-expect-error The IMAP provider has no adapter registered in this literal.
    const incomplete: MailboxReaderAdapters = {
      [MAILBOX_PROVIDER.MICROSOFT_365]: microsoft365,
    };

    expect(Object.keys(incomplete)).toEqual([MAILBOX_PROVIDER.MICROSOFT_365]);
  });
});
