import { generateKeyPairSync } from 'node:crypto';

import { encodeMessageRef } from '../imap/imap-message-ref.js';
import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxReaderService } from '../mailbox-reader.service.js';
import { MAILBOX_PROVIDER, MailboxConnection } from '../mailbox-reader.types.js';
import { GoogleMailboxReaderService } from './google-mailbox-reader.service.js';

// The library is replaced at the module boundary: no test here touches the network. Plain
// recording arrays instead of `vi.fn`, so the project-wide `restoreMocks` cannot reset them.
const harness = vi.hoisted(() => {
  const state = {
    instances: [] as { options: Record<string, any>; moves: unknown[][]; releases: number }[],
    messages: [] as any[],
    uidValidity: 7n,
    failures: {} as Record<string, unknown>,
  };

  class FakeImapFlow {
    options: Record<string, any>;
    moves: unknown[][] = [];
    releases = 0;
    mailbox: any = false;
    usable = true;

    constructor(options: Record<string, any>) {
      this.options = options;
      state.instances.push(this);
    }

    on(): this {
      return this;
    }

    private fail(step: string): void {
      if (step in state.failures) {
        throw state.failures[step];
      }
    }

    async connect(): Promise<void> {
      this.fail('connect');
    }

    async list(): Promise<unknown[]> {
      return [
        { path: 'INBOX', delimiter: '/', name: 'INBOX', flags: new Set() },
        { path: 'Processed', delimiter: '/', name: 'Processed', flags: new Set() },
      ];
    }

    async getMailboxLock(path: string): Promise<{ release(): void }> {
      this.mailbox = { path, uidValidity: state.uidValidity, exists: state.messages.length };
      return {
        release: () => {
          this.releases += 1;
        },
      };
    }

    async *fetch(): AsyncGenerator<unknown> {
      for (const message of state.messages) {
        yield message;
      }
    }

    async fetchOne(range: string): Promise<unknown> {
      return state.messages.find((message) => String(message.uid) === range) ?? false;
    }

    async messageMove(...args: unknown[]): Promise<unknown> {
      this.moves.push(args);
      return { destination: 'Processed' };
    }

    async logout(): Promise<void> {}

    close(): void {}
  }

  return { state, FakeImapFlow };
});

vi.mock('imapflow', () => ({ ImapFlow: harness.FakeImapFlow }));

const { privateKey: PRIVATE_KEY } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});

const ADDRESS = 'invoices@acme.example';
const SECRET = JSON.stringify({
  clientEmail: 'reader@acme-project.iam.gserviceaccount.example',
  privateKey: PRIVATE_KEY,
});
const connection: MailboxConnection = {
  address: ADDRESS,
  provider: MAILBOX_PROVIDER.GOOGLE,
  secret: SECRET,
};

function tokenResponse(accessToken = 'access-token-SENTINEL'): Response {
  return new Response(JSON.stringify({ access_token: accessToken, expires_in: 3600 }), {
    status: 200,
  });
}

function message(uid: number, receivedAt: string, withAttachment: boolean): unknown {
  return {
    uid,
    envelope: { messageId: `<m${uid}@acme.example>`, subject: `S${uid}`, from: [] },
    internalDate: new Date(receivedAt),
    bodyStructure: withAttachment
      ? {
          type: 'multipart/mixed',
          childNodes: [
            { type: 'text/plain', part: '1' },
            {
              type: 'application/pdf',
              part: '2',
              size: 100,
              encoding: '7bit',
              disposition: 'attachment',
              dispositionParameters: { filename: 'invoice.pdf' },
            },
          ],
        }
      : { type: 'text/plain', part: '1' },
  };
}

async function failureOf(action: () => Promise<unknown>): Promise<MailboxReaderError> {
  try {
    await action();
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the call to reject with a MailboxReaderError');
}

describe('GoogleMailboxReaderService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let service: GoogleMailboxReaderService;

  beforeEach(() => {
    harness.state.instances.length = 0;
    harness.state.messages = [];
    harness.state.failures = {};
    fetchMock = vi.fn().mockImplementation(() => Promise.resolve(tokenResponse()));
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('The global fetch must not be used');
      }),
    );
    service = new GoogleMailboxReaderService(fetchMock as never);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is an implementation of the mailbox port', () => {
    expect(service).toBeInstanceOf(MailboxReaderService);
  });

  it('connects to imap.gmail.com:993 over implicit TLS authenticating with the token as the address', async () => {
    await service.testConnection(connection, ['Inbox']);

    expect(harness.state.instances).toHaveLength(1);
    const { options } = harness.state.instances[0];
    expect(options.host).toBe('imap.gmail.com');
    expect(options.port).toBe(993);
    expect(options.secure).toBe(true);
    expect(options.auth).toEqual({ user: ADDRESS, accessToken: 'access-token-SENTINEL' });
    expect(options.tls).toEqual({ rejectUnauthorized: true });
    expect(options.logger).toBe(false);
  });

  it('lists the inbox oldest first with attachment metadata only', async () => {
    harness.state.messages = [
      message(2, '2026-01-02T00:00:00Z', false),
      message(1, '2026-01-01T00:00:00Z', true),
    ];

    const listed = await service.listMessages(connection, 'Inbox');

    expect(listed.map((entry) => entry.internetMessageId)).toEqual([
      '<m1@acme.example>',
      '<m2@acme.example>',
    ]);
    expect(listed[0].attachments).toEqual([
      {
        attachmentRef: '2',
        name: 'invoice.pdf',
        contentType: 'application/pdf',
        size: 100,
        isInline: false,
      },
    ]);
  });

  it('moves a message to a Gmail label treated as a folder', async () => {
    harness.state.messages = [message(5, '2026-01-01T00:00:00Z', false)];
    const messageRef = encodeMessageRef({ path: 'INBOX', uidValidity: 7n, uid: 5 });

    await service.moveMessage(connection, messageRef, 'Processed');

    expect(harness.state.instances[0].moves).toEqual([['5', 'Processed', { uid: true }]]);
  });

  it('reuses one token for consecutive calls of the same mailbox', async () => {
    await service.testConnection(connection, ['Inbox']);
    await service.testConnection(connection, ['Inbox']);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(harness.state.instances).toHaveLength(2);
  });

  it('maps a refused IMAP login to invalid credentials like the IMAP adapter', async () => {
    harness.state.failures['connect'] = Object.assign(new Error('Command failed'), {
      authenticationFailed: true,
    });

    const error = await failureOf(() => service.testConnection(connection, ['Inbox']));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).not.toContain('SENTINEL');
  });

  it('opens no IMAP connection when Google refuses the assertion', async () => {
    fetchMock.mockResolvedValue(new Response('{"error":"invalid_grant"}', { status: 400 }));

    const error = await failureOf(() => service.listMessages(connection, 'Inbox'));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(harness.state.instances).toHaveLength(0);
  });

  it('rejects a secret without privateKey naming it, with no request and no connection', async () => {
    const error = await failureOf(() =>
      service.testConnection(
        { ...connection, secret: JSON.stringify({ clientEmail: 'reader@acme.example' }) },
        ['Inbox'],
      ),
    );

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).toContain('"privateKey"');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(harness.state.instances).toHaveLength(0);
  });
});
