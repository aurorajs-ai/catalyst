import { Readable } from 'node:stream';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxReaderService } from '../mailbox-reader.service.js';
import { MAILBOX_PROVIDER, MailboxConnection } from '../mailbox-reader.types.js';
import { ImapMailboxReaderService } from './imap-mailbox-reader.service.js';
import { encodeMessageRef } from './imap-message-ref.js';

interface FakeFolder {
  path: string;
  delimiter: string;
}

interface FakeMessage {
  uid: number;
  envelope?: { messageId?: string; subject?: string; from?: { address?: string }[] };
  bodyStructure?: unknown;
  internalDate?: Date | string;
}

interface FakeClient {
  options: Record<string, any>;
  calls: string[];
  locks: { path: string; options: unknown }[];
  releases: number;
  fetchQueries: unknown[];
  downloads: unknown[][];
  moves: unknown[][];
  creations: string[];
}

// The library is replaced at the module boundary: no test here touches the network. The fake keeps
// plain recording arrays instead of `vi.fn`, so the project-wide `restoreMocks` cannot reset them.
const harness = vi.hoisted(() => {
  const state = {
    instances: [] as any[],
    folders: [] as { path: string; delimiter: string }[],
    uidValidity: 100n,
    messages: [] as any[],
    downloadBytes: new Map<string, Buffer>(),
    failures: {} as Record<string, unknown>,
    moveResult: {} as unknown,
    createResult: undefined as unknown,
    logoutFails: false,
    usableAfterMove: true,
  };

  class FakeImapFlow {
    options: Record<string, any>;
    calls: string[] = [];
    locks: { path: string; options: unknown }[] = [];
    releases = 0;
    fetchQueries: unknown[] = [];
    downloads: unknown[][] = [];
    moves: unknown[][] = [];
    creations: string[] = [];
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
      this.calls.push('connect');
      this.fail('connect');
    }

    async list(): Promise<unknown[]> {
      this.calls.push('list');
      this.fail('list');
      return state.folders.map((folder) => ({ ...folder, name: folder.path, flags: new Set() }));
    }

    async getMailboxLock(
      path: string,
      options?: unknown,
    ): Promise<{ path: string; release(): void }> {
      this.calls.push('getMailboxLock');
      this.fail('getMailboxLock');
      // Recorded only once acquired, so `locks.length` is the number of releases owed.
      this.locks.push({ path, options });
      this.mailbox = {
        path,
        uidValidity: state.uidValidity,
        exists: state.messages.length,
      };
      return {
        path,
        release: () => {
          this.releases += 1;
        },
      };
    }

    async *fetch(range: string, query: unknown): AsyncGenerator<unknown> {
      this.calls.push('fetch');
      this.fetchQueries.push({ range, query });
      this.fail('fetch');
      for (const message of state.messages) {
        yield message;
      }
    }

    async fetchOne(range: string): Promise<unknown> {
      this.calls.push('fetchOne');
      this.fail('fetchOne');
      return state.messages.find((message) => String(message.uid) === range) ?? false;
    }

    async download(range: string, part: string, options: unknown): Promise<unknown> {
      this.calls.push('download');
      this.downloads.push([range, part, options]);
      this.fail('download');
      const bytes = state.downloadBytes.get(`${range}:${part}`);
      if (!bytes) {
        return {};
      }
      // Two chunks: the adapter must collect all of them.
      const middle = Math.floor(bytes.length / 2);
      return {
        meta: {},
        content: Readable.from([bytes.subarray(0, middle), bytes.subarray(middle)]),
      };
    }

    async messageMove(range: string, destination: string, options: unknown): Promise<unknown> {
      this.calls.push('messageMove');
      this.moves.push([range, destination, options]);
      this.fail('messageMove');
      this.usable = state.usableAfterMove;
      return state.moveResult;
    }

    async mailboxCreate(path: string): Promise<unknown> {
      this.calls.push('mailboxCreate');
      this.creations.push(path);
      this.fail('mailboxCreate');
      return 'createResult' in state && state.createResult !== undefined
        ? state.createResult
        : { path, created: true };
    }

    async logout(): Promise<void> {
      this.calls.push('logout');
      if (state.logoutFails) {
        throw new Error('logout failed');
      }
    }

    close(): void {
      this.calls.push('close');
    }
  }

  return { state, FakeImapFlow };
});

vi.mock('imapflow', () => ({ ImapFlow: harness.FakeImapFlow }));

const state = harness.state;

const ADDRESS = 'invoices@acme.example';
const HOST = 'imap.host-SENTINEL.example';
const USERNAME = 'login-user-SENTINEL';
const PASSWORD = 'password-SENTINEL';
const SERVER_TEXT = 'server-text-SENTINEL';

const DOT_FOLDERS: FakeFolder[] = [
  { path: 'INBOX', delimiter: '.' },
  { path: 'INBOX.Processed', delimiter: '.' },
];

function connectionWith(overrides: Record<string, unknown> = {}): MailboxConnection {
  return {
    address: ADDRESS,
    provider: MAILBOX_PROVIDER.IMAP,
    secret: JSON.stringify({
      host: HOST,
      port: 993,
      secure: true,
      username: USERNAME,
      password: PASSWORD,
      ...overrides,
    }),
  };
}

const connection = connectionWith();

function serverFailure(properties: Record<string, unknown>): Error {
  return Object.assign(new Error(`${USERNAME} ${SERVER_TEXT} ${PASSWORD} ${HOST}`), {
    responseText: `${SERVER_TEXT} ${USERNAME}`,
    ...properties,
  });
}

function pdfPart(part: string, name = 'invoice.pdf'): unknown {
  return {
    part,
    type: 'application/pdf',
    disposition: 'attachment',
    dispositionParameters: { filename: name },
    size: 1234,
  };
}

function bodyStructureWithAttachments(): unknown {
  return {
    type: 'multipart/mixed',
    childNodes: [
      { part: '1', type: 'text/plain', size: 20 },
      pdfPart('2'),
      {
        part: '3',
        type: 'image/png',
        disposition: 'inline',
        dispositionParameters: { filename: 'logo.png' },
        size: 10,
      },
      {
        part: '4',
        type: 'message/rfc822',
        disposition: 'attachment',
        dispositionParameters: { filename: 'forwarded.eml' },
        size: 999,
        childNodes: [pdfPart('4.2', 'nested.pdf')],
      },
    ],
  };
}

function messageOf(uid: number, overrides: Partial<FakeMessage> = {}): FakeMessage {
  return {
    uid,
    envelope: {
      messageId: `<message-${uid}@supplier.example>`,
      subject: `Invoice ${uid}`,
      from: [{ address: `sender-${uid}@supplier.example` }],
    },
    bodyStructure: { part: '1', type: 'text/plain', size: 5 },
    internalDate: new Date(Date.UTC(2026, 0, uid)),
    ...overrides,
  };
}

async function failureOf(promise: Promise<unknown>): Promise<MailboxReaderError> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the call to reject with a MailboxReaderError');
}

function client(): FakeClient {
  expect(state.instances).toHaveLength(1);
  return state.instances[0];
}

function referenceOf(uid: number, path = 'INBOX', uidValidity = 100n): string {
  return encodeMessageRef({ path, uidValidity, uid });
}

describe('ImapMailboxReaderService', () => {
  let service: ImapMailboxReaderService;

  beforeEach(() => {
    state.instances = [];
    state.folders = DOT_FOLDERS;
    state.uidValidity = 100n;
    state.messages = [];
    state.downloadBytes = new Map();
    state.failures = {};
    state.moveResult = { path: 'INBOX', destination: 'INBOX.Processed' };
    state.createResult = undefined;
    state.logoutFails = false;
    state.usableAfterMove = true;
    service = new ImapMailboxReaderService();
  });

  it('is an implementation of the mailbox port', () => {
    expect(service).toBeInstanceOf(MailboxReaderService);
  });

  describe('connection options', () => {
    it('logs in with the username of the secret, never with the mailbox address', async () => {
      await service.testConnection(connection, []);

      expect(client().options.auth).toEqual({ user: USERNAME, pass: PASSWORD });
      expect(JSON.stringify(client().options)).not.toContain(ADDRESS);
    });

    it('disables the library logger', async () => {
      await service.testConnection(connection, []);

      expect(client().options.logger).toBe(false);
    });

    it('uses implicit TLS and no STARTTLS policy when secure is true', async () => {
      await service.testConnection(connection, []);

      expect(client().options.secure).toBe(true);
      expect(client().options.doSTARTTLS).toBeUndefined();
    });

    it('makes STARTTLS mandatory when secure is false', async () => {
      await service.testConnection(connectionWith({ secure: false, port: 143 }), []);

      expect(client().options.secure).toBe(false);
      expect(client().options.doSTARTTLS).toBe(true);
    });

    it('verifies the server certificate and sets no other TLS option', async () => {
      await service.testConnection(connection, []);

      expect(client().options.tls).toEqual({ rejectUnauthorized: true });
    });

    it('takes host and port from the secret and sets bounded timeouts', async () => {
      await service.testConnection(connectionWith({ port: 1993 }), []);

      expect(client().options.host).toBe(HOST);
      expect(client().options.port).toBe(1993);
      for (const timeout of ['connectionTimeout', 'greetingTimeout', 'socketTimeout']) {
        expect(client().options[timeout]).toBeGreaterThan(0);
      }
    });

    it('never forwards a key of the secret that overrides the TLS or logging options', async () => {
      await service.testConnection(
        connectionWith({
          logger: true,
          doSTARTTLS: false,
          tls: { rejectUnauthorized: false },
          rejectUnauthorized: false,
          secure: true,
        }),
        [],
      );

      expect(client().options.logger).toBe(false);
      expect(client().options.doSTARTTLS).toBeUndefined();
      expect(client().options.tls.rejectUnauthorized).toBe(true);
      expect(client().options).not.toHaveProperty('rejectUnauthorized');
    });

    it('opens one client per call and keeps nothing between mailboxes', async () => {
      await service.testConnection(connection, []);
      await service.testConnection(
        connectionWith({ username: 'other', password: 'other-pass' }),
        [],
      );

      expect(state.instances).toHaveLength(2);
      expect(state.instances[0].options.auth).toEqual({ user: USERNAME, pass: PASSWORD });
      expect(state.instances[1].options.auth).toEqual({ user: 'other', pass: 'other-pass' });
    });
  });

  describe('listMessages', () => {
    it('opens the folder read-only so no flag can change', async () => {
      state.messages = [messageOf(1)];

      await service.listMessages(connection, 'Inbox');

      expect(client().locks).toEqual([{ path: 'INBOX', options: { readOnly: true } }]);
    });

    it('addresses a nested folder through the delimiter of the server', async () => {
      await service.listMessages(connection, 'Inbox/Processed');

      expect(client().locks[0].path).toBe('INBOX.Processed');
    });

    it('returns an empty list for an empty folder without fetching', async () => {
      const messages = await service.listMessages(connection, 'Inbox');

      expect(messages).toEqual([]);
      expect(client().calls).not.toContain('fetch');
    });

    it('requests structure and envelope only, never a body or a source', async () => {
      state.messages = [messageOf(1)];

      await service.listMessages(connection, 'Inbox');

      expect(client().fetchQueries).toEqual([
        {
          range: '1:*',
          query: { uid: true, envelope: true, bodyStructure: true, internalDate: true },
        },
      ]);
    });

    it('maps message id, subject, sender, received instant and a reference', async () => {
      state.messages = [messageOf(7)];

      const [message] = await service.listMessages(connection, 'Inbox');

      expect(message).toEqual({
        messageRef: referenceOf(7),
        internetMessageId: '<message-7@supplier.example>',
        subject: 'Invoice 7',
        from: 'sender-7@supplier.example',
        receivedAt: new Date(Date.UTC(2026, 0, 7)),
        attachments: [],
      });
    });

    it('lists a message with no sender and no subject', async () => {
      state.messages = [messageOf(1, { envelope: { messageId: '<a@b>' } })];

      const [message] = await service.listMessages(connection, 'Inbox');

      expect(message.from).toBeNull();
      expect(message.subject).toBe('');
    });

    it('accepts an internal date delivered as a string', async () => {
      state.messages = [messageOf(1, { internalDate: '2026-03-04T05:06:07.000Z' })];

      const [message] = await service.listMessages(connection, 'Inbox');

      expect(message.receivedAt).toEqual(new Date('2026-03-04T05:06:07.000Z'));
    });

    it('skips attached mail items, marks inline parts and keeps the message', async () => {
      state.messages = [messageOf(1, { bodyStructure: bodyStructureWithAttachments() })];

      const [message] = await service.listMessages(connection, 'Inbox');

      expect(message.attachments).toEqual([
        {
          attachmentRef: '2',
          name: 'invoice.pdf',
          contentType: 'application/pdf',
          size: 1234,
          isInline: false,
        },
        {
          attachmentRef: '3',
          name: 'logo.png',
          contentType: 'image/png',
          size: 10,
          isInline: true,
        },
      ]);
    });

    it.each([
      ['base64', 1000, 750],
      ['7bit', 1000, 1000],
    ])('lists a %s part of transfer size %i with size %i', async (encoding, size, expected) => {
      state.messages = [
        messageOf(1, {
          bodyStructure: {
            part: '1',
            type: 'application/pdf',
            disposition: 'attachment',
            dispositionParameters: { filename: 'a.pdf' },
            encoding,
            size,
          },
        }),
      ];

      const [message] = await service.listMessages(connection, 'Inbox');

      expect(message.attachments[0].size).toBe(expected);
    });

    it('treats a single-part message that carries a file name as one attachment', async () => {
      // A root without children has no `part` property: its part number is 1.
      state.messages = [
        messageOf(1, {
          bodyStructure: {
            type: 'application/pdf',
            disposition: 'attachment',
            dispositionParameters: { filename: 'only.pdf' },
            size: 77,
          },
        }),
      ];

      const [message] = await service.listMessages(connection, 'Inbox');

      expect(message.attachments).toEqual([
        {
          attachmentRef: '1',
          name: 'only.pdf',
          contentType: 'application/pdf',
          size: 77,
          isInline: false,
        },
      ]);
    });

    it('falls back to the content type name when the disposition has none', async () => {
      state.messages = [
        messageOf(1, {
          bodyStructure: {
            type: 'multipart/mixed',
            childNodes: [
              { part: '1', type: 'application/xml', parameters: { name: 'invoice.xml' }, size: 5 },
              { part: '2', type: 'text/html', size: 50 },
            ],
          },
        }),
      ];

      const [message] = await service.listMessages(connection, 'Inbox');

      expect(message.attachments.map((attachment) => attachment.name)).toEqual(['invoice.xml']);
    });

    it('orders by received instant, then by UID', async () => {
      const same = new Date(Date.UTC(2026, 5, 1));
      state.messages = [
        messageOf(30, { internalDate: new Date(Date.UTC(2026, 5, 2)) }),
        messageOf(20, { internalDate: same }),
        messageOf(10, { internalDate: same }),
        messageOf(40, { internalDate: new Date(Date.UTC(2026, 4, 1)) }),
      ];

      const messages = await service.listMessages(connection, 'Inbox');

      expect(messages.map((message) => message.internetMessageId)).toEqual([
        '<message-40@supplier.example>',
        '<message-10@supplier.example>',
        '<message-20@supplier.example>',
        '<message-30@supplier.example>',
      ]);
    });

    it('rejects a message without Message-ID as UNEXPECTED_RESPONSE', async () => {
      state.messages = [messageOf(1, { envelope: { subject: 'no id' } })];

      const error = await failureOf(service.listMessages(connection, 'Inbox'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
    });

    it('rejects a message without an internal date as UNEXPECTED_RESPONSE', async () => {
      state.messages = [messageOf(1, { internalDate: undefined })];

      const error = await failureOf(service.listMessages(connection, 'Inbox'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
    });

    it('rejects an unparseable internal date as UNEXPECTED_RESPONSE', async () => {
      state.messages = [messageOf(1, { internalDate: 'yesterday-ish' })];

      const error = await failureOf(service.listMessages(connection, 'Inbox'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
    });

    it('rejects a folder the server does not list as FOLDER_NOT_FOUND without opening it', async () => {
      const error = await failureOf(service.listMessages(connection, 'Inbox/Missing'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(error.message).toContain('Inbox/Missing');
      expect(client().calls).not.toContain('getMailboxLock');
    });
  });

  describe('getAttachmentContent', () => {
    beforeEach(() => {
      state.messages = [messageOf(5)];
      state.downloadBytes.set('5:2', Buffer.from('%PDF-1.7 binary \u0000ÿ bytes'));
    });

    it('returns the exact bytes of one part, opened read-only, and asks for no other part', async () => {
      const content = await service.getAttachmentContent(connection, referenceOf(5), '2');

      expect(content).toEqual(Buffer.from('%PDF-1.7 binary \u0000ÿ bytes'));
      expect(client().locks).toEqual([{ path: 'INBOX', options: { readOnly: true } }]);
      expect(client().downloads).toEqual([['5', '2', { uid: true }]]);
      expect(client().calls).not.toContain('fetch');
    });

    it('needs no source folder from the caller and no folder listing', async () => {
      await service.getAttachmentContent(connection, referenceOf(5, 'INBOX.Processed'), '2');

      expect(client().locks[0].path).toBe('INBOX.Processed');
      expect(client().calls).not.toContain('list');
    });

    it('hands back the bytes the library delivers untouched, downloading by UID', async () => {
      // The library is mocked: this only proves the adapter adds no transformation of its own.
      state.downloadBytes.set('5:1', Buffer.from('línea de texto'));

      const content = await service.getAttachmentContent(connection, referenceOf(5), '1');

      expect(content.toString('utf8')).toBe('línea de texto');
      expect(client().downloads[0][2]).toEqual({ uid: true });
    });

    it('rejects a changed UIDVALIDITY as MESSAGE_NOT_FOUND without downloading', async () => {
      state.uidValidity = 101n;

      const error = await failureOf(service.getAttachmentContent(connection, referenceOf(5), '2'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
      expect(client().calls).not.toContain('download');
    });

    it('rejects a part the server does not have as MESSAGE_NOT_FOUND', async () => {
      const error = await failureOf(service.getAttachmentContent(connection, referenceOf(5), '9'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
    });

    it('rejects a message that left the folder as MESSAGE_NOT_FOUND', async () => {
      const error = await failureOf(service.getAttachmentContent(connection, referenceOf(6), '2'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
    });

    it('rejects a reference whose folder no longer exists as MESSAGE_NOT_FOUND', async () => {
      state.failures['getMailboxLock'] = serverFailure({ responseStatus: 'NO' });

      const error = await failureOf(
        service.getAttachmentContent(connection, referenceOf(5, 'INBOX.Gone'), '2'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
    });

    it.each([
      ['a foreign message reference', 'not-a-reference', '2'],
      ['a malformed attachment reference', referenceOf(5), 'a'],
    ])('rejects %s before opening any connection', async (_label, messageRef, attachmentRef) => {
      const error = await failureOf(
        service.getAttachmentContent(connection, messageRef, attachmentRef),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
      expect(state.instances).toHaveLength(0);
    });
  });

  describe('moveMessage', () => {
    beforeEach(() => {
      state.messages = [messageOf(5)];
    });

    it('moves by UID to the resolved destination, with the source opened read-write', async () => {
      await service.moveMessage(connection, referenceOf(5), 'Inbox/Processed');

      expect(client().moves).toEqual([['5', 'INBOX.Processed', { uid: true }]]);
      expect(client().locks).toEqual([{ path: 'INBOX', options: undefined }]);
    });

    it('rejects a missing destination as FOLDER_NOT_FOUND and touches nothing', async () => {
      const error = await failureOf(
        service.moveMessage(connection, referenceOf(5), 'Inbox/Missing'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(client().calls).not.toContain('messageMove');
      expect(client().calls).not.toContain('getMailboxLock');
    });

    it('rejects a false move result on a dropped connection as PROVIDER_UNAVAILABLE', async () => {
      // The library swallows the failure of the move command and answers false.
      state.moveResult = false;
      state.usableAfterMove = false;

      const error = await failureOf(
        service.moveMessage(connection, referenceOf(5), 'Inbox/Processed'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
    });

    it('rejects a false result of the library move as UNEXPECTED_RESPONSE', async () => {
      state.moveResult = false;

      const error = await failureOf(
        service.moveMessage(connection, referenceOf(5), 'Inbox/Processed'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
    });

    it('rejects a changed UIDVALIDITY as MESSAGE_NOT_FOUND and moves nothing', async () => {
      state.uidValidity = 101n;

      const error = await failureOf(
        service.moveMessage(connection, referenceOf(5), 'Inbox/Processed'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
      expect(client().calls).not.toContain('messageMove');
    });

    it('rejects a UID that is no longer in the folder as MESSAGE_NOT_FOUND and moves nothing', async () => {
      // The library reports success when asked to move a UID that does not exist.
      const error = await failureOf(
        service.moveMessage(connection, referenceOf(6), 'Inbox/Processed'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
      expect(client().calls).not.toContain('messageMove');
    });

    it('rejects a foreign reference before opening any connection', async () => {
      const error = await failureOf(
        service.moveMessage(connection, 'not-a-reference', 'Inbox/Processed'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
      expect(state.instances).toHaveLength(0);
    });
  });

  describe('testConnection', () => {
    it('resolves when every named folder is listed', async () => {
      await expect(
        service.testConnection(connection, ['Inbox', 'Inbox/Processed']),
      ).resolves.toBeUndefined();
    });

    it('rejects one missing folder among several as FOLDER_NOT_FOUND', async () => {
      const error = await failureOf(service.testConnection(connection, ['Inbox', 'Inbox/Missing']));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(error.message).toContain('Inbox/Missing');
    });

    it('never selects a folder and never fetches', async () => {
      await service.testConnection(connection, ['Inbox', 'Inbox/Processed']);

      expect(client().calls).toEqual(['connect', 'list', 'logout']);
    });
  });

  describe('ensureFolder', () => {
    it('returns false and creates nothing when the folder already exists', async () => {
      await expect(service.ensureFolder(connection, 'Inbox/Processed')).resolves.toBe(false);

      expect(client().creations).toEqual([]);
      expect(client().calls).toEqual(['connect', 'list', 'logout']);
    });

    it('creates the missing last segment under its parent with the server delimiter and returns true', async () => {
      state.folders = [{ path: 'INBOX', delimiter: '.' }];

      await expect(service.ensureFolder(connection, 'Inbox/Processed')).resolves.toBe(true);

      expect(client().creations).toEqual(['INBOX.Processed']);
    });

    it('uses a slash delimiter when the server does', async () => {
      state.folders = [{ path: 'INBOX', delimiter: '/' }];

      await service.ensureFolder(connection, 'Inbox/Processed');

      expect(client().creations).toEqual(['INBOX/Processed']);
    });

    it('rejects with FOLDER_NOT_FOUND, creating nothing, when the parent is missing', async () => {
      state.folders = [{ path: 'INBOX', delimiter: '.' }];

      const error = await failureOf(service.ensureFolder(connection, 'Inbox/Archive/Processed'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(client().creations).toEqual([]);
    });

    it('rejects with FOLDER_NOT_FOUND, creating nothing, for a missing single-segment path', async () => {
      const error = await failureOf(service.ensureFolder(connection, 'Missing'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(client().creations).toEqual([]);
    });

    it('rejects with FOLDER_NOT_FOUND when the server reports the folder as not created', async () => {
      state.folders = [{ path: 'INBOX', delimiter: '.' }];
      state.createResult = { path: 'INBOX.Processed', created: false };

      const error = await failureOf(service.ensureFolder(connection, 'Inbox/Processed'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
    });

    it('maps a refused creation onto the port error without leaking server text', async () => {
      state.folders = [{ path: 'INBOX', delimiter: '.' }];
      state.failures['mailboxCreate'] = serverFailure({
        responseStatus: 'NO',
        responseText: SERVER_TEXT,
      });

      const error = await failureOf(service.ensureFolder(connection, 'Inbox/Processed'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
      expect(error.message).not.toContain(SERVER_TEXT);
      expect(client().calls.at(-1)).toBe('logout');
    });
  });

  describe('connection lifecycle', () => {
    it('logs out after a success', async () => {
      state.messages = [messageOf(1)];

      await service.listMessages(connection, 'Inbox');

      expect(client().calls.at(-1)).toBe('logout');
      expect(client().calls).not.toContain('close');
    });

    it('releases the mailbox lock before logging out', async () => {
      state.messages = [messageOf(1)];

      await service.listMessages(connection, 'Inbox');

      expect(client().releases).toBe(1);
      expect(client().calls.at(-1)).toBe('logout');
    });

    it('closes the socket when logout throws', async () => {
      state.logoutFails = true;

      await expect(service.testConnection(connection, [])).resolves.toBeUndefined();

      expect(client().calls.slice(-2)).toEqual(['logout', 'close']);
    });

    it('still reports the original failure when logout throws too', async () => {
      state.logoutFails = true;
      state.failures['list'] = serverFailure({ code: 'ECONNRESET' });

      const error = await failureOf(service.testConnection(connection, ['Inbox']));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
      expect(client().calls.slice(-2)).toEqual(['logout', 'close']);
    });

    it('maps a refused login to INVALID_CREDENTIALS', async () => {
      state.failures['connect'] = serverFailure({
        authenticationFailed: true,
        serverResponseCode: 'AUTHENTICATIONFAILED',
      });

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    });

    it('maps a refused connection to PROVIDER_UNAVAILABLE', async () => {
      state.failures['connect'] = serverFailure({ code: 'ECONNREFUSED' });

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
    });

    it('maps a certificate error to MAILBOX_UNREACHABLE', async () => {
      state.failures['connect'] = serverFailure({ code: 'DEPTH_ZERO_SELF_SIGNED_CERT' });

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
    });

    it('maps a server without STARTTLS to MAILBOX_UNREACHABLE', async () => {
      state.failures['connect'] = serverFailure({ tlsFailed: true });

      const error = await failureOf(
        service.testConnection(connectionWith({ secure: false, port: 143 }), []),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
    });
  });

  describe('failures never leave anything behind', () => {
    const failingCalls: [
      string,
      string,
      unknown,
      (s: ImapMailboxReaderService) => Promise<unknown>,
    ][] = [
      [
        'connect',
        'connect',
        { authenticationFailed: true },
        (s) => s.listMessages(connection, 'Inbox'),
      ],
      ['list', 'list', { code: 'ECONNRESET' }, (s) => s.listMessages(connection, 'Inbox')],
      [
        'getMailboxLock',
        'getMailboxLock',
        { code: 'ECONNRESET' },
        (s) => s.listMessages(connection, 'Inbox'),
      ],
      ['fetch', 'fetch', { code: 'ETIMEOUT' }, (s) => s.listMessages(connection, 'Inbox')],
      [
        'download',
        'download',
        { code: 'ECONNRESET' },
        (s) => s.getAttachmentContent(connection, referenceOf(5), '2'),
      ],
      [
        'messageMove',
        'messageMove',
        { responseStatus: 'NO', serverResponseCode: 'SERVERBUG' },
        (s) => s.moveMessage(connection, referenceOf(5), 'Inbox/Processed'),
      ],
      [
        'testConnection list',
        'list',
        { code: 'EAI_AGAIN' },
        (s) => s.testConnection(connection, ['Inbox']),
      ],
    ];

    it.each(failingCalls)(
      'a failure at %s logs out, releases the lock and leaks neither credential nor server text',
      async (_label, step, properties, run) => {
        state.messages = [messageOf(5)];
        state.downloadBytes.set('5:2', Buffer.from('bytes'));
        state.failures[step] = serverFailure(properties as Record<string, unknown>);

        const error = await failureOf(run(service));

        const exposed = [
          error.message,
          error.stack ?? '',
          JSON.stringify(Object.entries(error)),
        ].join(' ');
        for (const leaked of [PASSWORD, USERNAME, SERVER_TEXT, HOST]) {
          expect(exposed).not.toContain(leaked);
        }
        expect(error.cause).toBeUndefined();
        expect(client().calls).toContain('logout');
        expect(client().releases).toBe(client().locks.length);
      },
    );

    it.each([
      [
        'not JSON',
        { address: ADDRESS, provider: MAILBOX_PROVIDER.IMAP, secret: 'not json' },
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
      ],
      [
        'a missing field',
        connectionWith({ password: undefined }),
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
      ],
      [
        'a bad port',
        connectionWith({ port: 70000 }),
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
      ],
      [
        'a bad address',
        { ...connection, address: 'not an address' },
        MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      ],
    ])('a secret %s fails before any client is created', async (_label, badConnection, code) => {
      const error = await failureOf(service.testConnection(badConnection, []));

      expect(error.code).toBe(code);
      expect(state.instances).toHaveLength(0);
      expect(error.message).not.toContain(PASSWORD);
    });
  });
});
