import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MailboxReaderService } from '../mailbox-reader.service.js';
import { MAILBOX_PROVIDER, MailboxConnection } from '../mailbox-reader.types.js';
import { Microsoft365MailboxReaderService } from './microsoft-365-mailbox-reader.service.js';

const TENANT = 'contoso.onmicrosoft.com';
const CLIENT_ID = '11111111-2222-3333-4444-555555555555';
const CLIENT_SECRET = 'client-secret-SENTINEL';
const ADDRESS = 'invoices@acme.example';
const TOKEN = 'graph-access-token-SENTINEL';

function connectionWith(clientSecret = CLIENT_SECRET, address = ADDRESS): MailboxConnection {
  return {
    address,
    provider: MAILBOX_PROVIDER.MICROSOFT_365,
    secret: JSON.stringify({ tenantId: TENANT, clientId: CLIENT_ID, clientSecret }),
  };
}

const connection = connectionWith();

interface Route {
  match: (url: URL, init: RequestInit) => boolean;
  respond: (url: URL, init: RequestInit) => Response;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

// Decoded path, so a matcher can name `/mailFolders/inbox` without caring about `%40` and friends.
function pathOf(url: URL): string {
  return decodeURIComponent(url.pathname);
}

// Every body the adapter sends is a string; anything else is a test bug worth failing on.
function bodyText(init: RequestInit): string {
  if (typeof init.body !== 'string') {
    throw new Error('Expected a string request body');
  }
  return init.body;
}

const tokenRoute = (token = TOKEN): Route => ({
  match: (url) => url.host === 'login.microsoftonline.com',
  respond: () => json({ access_token: token, expires_in: 3600 }),
});

const inboxRoute: Route = {
  match: (url) => pathOf(url).endsWith('/mailFolders/inbox'),
  respond: () => json({ id: 'ID-INBOX' }),
};

function childFoldersRoute(
  parentId: string,
  children: Array<{ id: string; displayName: string }>,
): Route {
  return {
    match: (url) => pathOf(url).endsWith(`/mailFolders/${parentId}/childFolders`),
    respond: () => json({ value: children }),
  };
}

const processedRoute = childFoldersRoute('ID-INBOX', [
  { id: 'ID-PROCESSED', displayName: 'Processed' },
]);

describe('Microsoft365MailboxReaderService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let service: Microsoft365MailboxReaderService;

  function script(...routes: Route[]): void {
    fetchMock.mockImplementation((rawUrl: string, init: RequestInit) => {
      const url = new URL(rawUrl);
      const route = routes.find((candidate) => candidate.match(url, init));
      if (!route) {
        throw new Error(`Unscripted request: ${init.method} ${rawUrl}`);
      }
      return Promise.resolve(route.respond(url, init));
    });
  }

  function requests(): Array<{ url: URL; method: string; init: RequestInit }> {
    return fetchMock.mock.calls.map(([rawUrl, init]: [string, RequestInit]) => ({
      url: new URL(rawUrl),
      method: String(init.method),
      init,
    }));
  }

  function graphRequests(): Array<{ url: URL; method: string; init: RequestInit }> {
    return requests().filter((request) => request.url.host === 'graph.microsoft.com');
  }

  async function failureOf(promise: Promise<unknown>): Promise<MailboxReaderError> {
    const error = await promise.then(
      () => undefined,
      (caught: unknown) => caught,
    );
    if (!(error instanceof MailboxReaderError)) {
      throw new Error(`Expected a MailboxReaderError, got ${String(error)}`);
    }
    return error;
  }

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('The global fetch must not be used');
      }),
    );
    vi.useFakeTimers();
    service = new Microsoft365MailboxReaderService(fetchMock as never);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('is the MailboxReaderService port', () => {
    expect(service).toBeInstanceOf(MailboxReaderService);
  });

  describe('input validation', () => {
    it('rejects a malformed secret before any request', async () => {
      const error = await failureOf(
        service.listMessages(
          { address: ADDRESS, provider: MAILBOX_PROVIDER.MICROSOFT_365, secret: 'not json' },
          'Inbox',
        ),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('rejects an address that alters the request path before any request', async () => {
      const error = await failureOf(
        service.listMessages(connectionWith(CLIENT_SECRET, 'a/../b@acme.example'), 'Inbox'),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  describe('two mailboxes through one instance', () => {
    it('authenticates each call with the secret passed in that call', async () => {
      script(tokenRoute(), inboxRoute, {
        match: (url) => pathOf(url).endsWith('/mailFolders/ID-INBOX/messages'),
        respond: () => json({ value: [] }),
      });

      await service.listMessages(connectionWith('secret-A', 'a@acme.example'), 'Inbox');
      await service.listMessages(connectionWith('secret-B', 'b@acme.example'), 'Inbox');

      const tokenBodies = requests()
        .filter((request) => request.url.host === 'login.microsoftonline.com')
        .map((request) => new URLSearchParams(bodyText(request.init)).get('client_secret'));
      expect(tokenBodies).toEqual(['secret-A', 'secret-B']);
      const mailboxes = graphRequests().map((request) => pathOf(request.url).split('/')[3]);
      expect(mailboxes).toContain('a@acme.example');
      expect(mailboxes).toContain('b@acme.example');
    });
  });

  describe('listMessages', () => {
    const messagesPath = '/mailFolders/ID-INBOX/messages';

    function message(id: string, receivedDateTime = '2026-01-01T10:00:00Z') {
      return {
        id,
        internetMessageId: `<${id}@mail.example>`,
        subject: `Subject ${id}`,
        from: { emailAddress: { address: `sender-${id}@supplier.example` } },
        receivedDateTime,
      };
    }

    // Every listed message gets an attachment request, so a script without one would be unscripted.
    const noAttachmentsRoute: Route = {
      match: (url) => pathOf(url).endsWith('/attachments'),
      respond: () => json({ value: [] }),
    };

    it('follows @odata.nextLink across pages, keeping the provider order, with no duplicate', async () => {
      const nextLink =
        'https://graph.microsoft.com/v1.0/users/invoices%40acme.example/mailFolders/ID-INBOX/messages?$skiptoken=PAGE2';
      script(
        tokenRoute(),
        inboxRoute,
        noAttachmentsRoute,
        {
          match: (url) => url.searchParams.get('$skiptoken') === 'PAGE2',
          respond: () => json({ value: [message('m3')] }),
        },
        {
          match: (url) => pathOf(url).endsWith(messagesPath),
          respond: () =>
            json({
              value: [message('m1'), message('m2')],
              '@odata.nextLink': nextLink,
            }),
        },
      );

      const messages = await service.listMessages(connection, 'Inbox');

      expect(messages.map((item) => item.messageRef)).toEqual(['m1', 'm2', 'm3']);
    });

    it('maps identity, subject, sender and received instant', async () => {
      script(tokenRoute(), inboxRoute, noAttachmentsRoute, {
        match: (url) => pathOf(url).endsWith(messagesPath),
        respond: () => json({ value: [message('m1', '2026-03-04T05:06:07Z')] }),
      });

      const [first] = await service.listMessages(connection, 'Inbox');

      expect(first).toEqual({
        messageRef: 'm1',
        internetMessageId: '<m1@mail.example>',
        subject: 'Subject m1',
        from: 'sender-m1@supplier.example',
        receivedAt: new Date('2026-03-04T05:06:07Z'),
        attachments: [],
      });
    });

    it('returns a null sender when the message has none', async () => {
      script(tokenRoute(), inboxRoute, noAttachmentsRoute, {
        match: (url) => pathOf(url).endsWith(messagesPath),
        respond: () => json({ value: [{ ...message('m1'), from: null }] }),
      });

      const [first] = await service.listMessages(connection, 'Inbox');

      expect(first.from).toBeNull();
    });

    it('asks oldest first, 50 per page, and never selects or patches the read flag', async () => {
      script(tokenRoute(), inboxRoute, noAttachmentsRoute, {
        match: (url) => pathOf(url).endsWith(messagesPath),
        respond: () => json({ value: [message('m1')] }),
      });

      await service.listMessages(connection, 'Inbox');

      const listing = graphRequests().find((request) => pathOf(request.url).endsWith(messagesPath));
      expect(listing?.url.searchParams.get('$orderby')).toBe('receivedDateTime asc');
      expect(listing?.url.searchParams.get('$top')).toBe('50');
      expect(listing?.url.searchParams.get('$select')).toBe(
        'id,internetMessageId,subject,from,receivedDateTime',
      );
      for (const request of requests()) {
        expect(request.url.href).not.toMatch(/isRead/i);
        expect(request.method).not.toBe('PATCH');
      }
    });

    it('lists attachments of every message, selecting no content', async () => {
      script(tokenRoute(), inboxRoute, noAttachmentsRoute, {
        match: (url) => pathOf(url).endsWith(messagesPath),
        respond: () => json({ value: [message('m1'), message('m2')] }),
      });

      await service.listMessages(connection, 'Inbox');

      const attachmentCalls = graphRequests().filter((request) =>
        pathOf(request.url).endsWith('/attachments'),
      );
      expect(attachmentCalls.map((call) => pathOf(call.url))).toEqual([
        `/v1.0/users/${ADDRESS}/messages/m1/attachments`,
        `/v1.0/users/${ADDRESS}/messages/m2/attachments`,
      ]);
      for (const call of attachmentCalls) {
        expect(call.url.searchParams.get('$select')).toBe('id,name,contentType,size,isInline');
        expect(call.url.href).not.toContain('contentBytes');
      }
    });

    it('returns an inline attachment of a message Graph reports with hasAttachments false', async () => {
      script(
        tokenRoute(),
        inboxRoute,
        {
          match: (url) => pathOf(url).endsWith('/messages/m1/attachments'),
          respond: () =>
            json({
              value: [
                {
                  '@odata.type': '#microsoft.graph.fileAttachment',
                  id: 'att-logo',
                  name: 'logo.png',
                  contentType: 'image/png',
                  size: 77,
                  isInline: true,
                },
              ],
            }),
        },
        {
          match: (url) => pathOf(url).endsWith(messagesPath),
          // Graph's hasAttachments excludes inline attachments, so it is false here.
          respond: () => json({ value: [{ ...message('m1'), hasAttachments: false }] }),
        },
      );

      const [first] = await service.listMessages(connection, 'Inbox');

      expect(first.attachments).toEqual([
        {
          attachmentRef: 'att-logo',
          name: 'logo.png',
          contentType: 'image/png',
          size: 77,
          isInline: true,
        },
      ]);
    });

    it('skips a message whose attachments answer 404 and keeps listing the others', async () => {
      script(
        tokenRoute(),
        inboxRoute,
        {
          match: (url) => pathOf(url).endsWith('/messages/m1/attachments'),
          respond: () => json({}, 404),
        },
        noAttachmentsRoute,
        {
          match: (url) => pathOf(url).endsWith(messagesPath),
          respond: () => json({ value: [message('m1'), message('m2')] }),
        },
      );

      const messages = await service.listMessages(connection, 'Inbox');

      expect(messages.map((item) => item.messageRef)).toEqual(['m2']);
    });

    it.each([
      [403, MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE],
      [503, MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE],
    ])('still rejects the whole call when attachments answer %i', async (status, code) => {
      script(
        tokenRoute(),
        inboxRoute,
        {
          match: (url) => pathOf(url).endsWith('/messages/m1/attachments'),
          respond: () => json({}, status),
        },
        noAttachmentsRoute,
        {
          match: (url) => pathOf(url).endsWith(messagesPath),
          respond: () => json({ value: [message('m1'), message('m2')] }),
        },
      );

      const outcome = failureOf(service.listMessages(connection, 'Inbox'));
      await vi.runAllTimersAsync();
      const error = await outcome;

      expect(error.code).toBe(code);
    });

    it('maps file attachments with isInline and skips item and reference attachments', async () => {
      script(
        tokenRoute(),
        inboxRoute,
        {
          match: (url) => pathOf(url).endsWith('/messages/m1/attachments'),
          respond: () =>
            json({
              value: [
                {
                  '@odata.type': '#microsoft.graph.fileAttachment',
                  id: 'att-pdf',
                  name: 'invoice.pdf',
                  contentType: 'application/pdf',
                  size: 1234,
                  isInline: false,
                },
                {
                  '@odata.type': '#microsoft.graph.itemAttachment',
                  id: 'att-item',
                  name: 'forwarded mail',
                  contentType: 'message/rfc822',
                  size: 10,
                  isInline: false,
                },
                {
                  '@odata.type': '#microsoft.graph.referenceAttachment',
                  id: 'att-link',
                  name: 'cloud file',
                  contentType: 'text/html',
                  size: 5,
                  isInline: false,
                },
                {
                  '@odata.type': '#microsoft.graph.fileAttachment',
                  id: 'att-logo',
                  name: 'logo.png',
                  contentType: 'image/png',
                  size: 77,
                  isInline: true,
                },
              ],
            }),
        },
        {
          match: (url) => pathOf(url).endsWith(messagesPath),
          respond: () => json({ value: [message('m1')] }),
        },
      );

      const [first] = await service.listMessages(connection, 'Inbox');

      expect(first.attachments).toEqual([
        {
          attachmentRef: 'att-pdf',
          name: 'invoice.pdf',
          contentType: 'application/pdf',
          size: 1234,
          isInline: false,
        },
        {
          attachmentRef: 'att-logo',
          name: 'logo.png',
          contentType: 'image/png',
          size: 77,
          isInline: true,
        },
      ]);
    });

    it('follows paging of the attachment listing too', async () => {
      const nextLink =
        'https://graph.microsoft.com/v1.0/users/invoices%40acme.example/messages/m1/attachments?$skiptoken=A2';
      const file = (id: string) => ({
        '@odata.type': '#microsoft.graph.fileAttachment',
        id,
        name: id,
        contentType: 'application/pdf',
        size: 1,
        isInline: false,
      });
      script(
        tokenRoute(),
        inboxRoute,
        {
          match: (url) => url.searchParams.get('$skiptoken') === 'A2',
          respond: () => json({ value: [file('att-2')] }),
        },
        {
          match: (url) => pathOf(url).endsWith('/messages/m1/attachments'),
          respond: () => json({ value: [file('att-1')], '@odata.nextLink': nextLink }),
        },
        {
          match: (url) => pathOf(url).endsWith(messagesPath),
          respond: () => json({ value: [message('m1')] }),
        },
      );

      const [first] = await service.listMessages(connection, 'Inbox');

      expect(first.attachments.map((attachment) => attachment.attachmentRef)).toEqual([
        'att-1',
        'att-2',
      ]);
    });

    it('refuses to follow a nextLink that leaves the Graph host, without sending it', async () => {
      script(tokenRoute(), inboxRoute, {
        match: (url) => pathOf(url).endsWith(messagesPath),
        respond: () =>
          json({
            value: [message('m1')],
            '@odata.nextLink': 'https://evil.example/v1.0/steal',
          }),
      });

      const error = await failureOf(service.listMessages(connection, 'Inbox'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
      expect(requests().some((request) => request.url.host === 'evil.example')).toBe(false);
    });

    it('rejects a message without a Message-ID as UNEXPECTED_RESPONSE', async () => {
      script(tokenRoute(), inboxRoute, noAttachmentsRoute, {
        match: (url) => pathOf(url).endsWith(messagesPath),
        respond: () => json({ value: [{ ...message('m1'), internetMessageId: null }] }),
      });

      const error = await failureOf(service.listMessages(connection, 'Inbox'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
    });

    it('sends the bearer token on Graph requests', async () => {
      script(tokenRoute(), inboxRoute, {
        match: (url) => pathOf(url).endsWith(messagesPath),
        respond: () => json({ value: [] }),
      });

      await service.listMessages(connection, 'Inbox');

      for (const request of graphRequests()) {
        expect((request.init.headers as Record<string, string>).Authorization).toBe(
          `Bearer ${TOKEN}`,
        );
      }
    });
  });

  describe('folder addressing', () => {
    const emptyListing: Route = {
      match: (url) => pathOf(url).endsWith('/messages'),
      respond: () => json({ value: [] }),
    };

    it('resolves Inbox/Processed through the well-known inbox, whatever its display name', async () => {
      script(tokenRoute(), inboxRoute, processedRoute, emptyListing);

      await service.listMessages(connection, 'inbox/Processed');

      const paths = graphRequests().map((request) => pathOf(request.url));
      expect(paths.some((path) => path.endsWith('/mailFolders/inbox'))).toBe(true);
      expect(paths.some((path) => path.endsWith('/mailFolders/ID-INBOX/childFolders'))).toBe(true);
      expect(paths.some((path) => path.endsWith('/mailFolders/ID-PROCESSED/messages'))).toBe(true);
    });

    it('resolves a non-inbox first segment among the children of the mailbox root', async () => {
      script(
        tokenRoute(),
        childFoldersRoute('msgfolderroot', [{ id: 'ID-ARCHIVE', displayName: 'Archive' }]),
        emptyListing,
      );

      await service.listMessages(connection, 'Archive');

      const paths = graphRequests().map((request) => pathOf(request.url));
      expect(paths.some((path) => path.endsWith('/mailFolders/msgfolderroot/childFolders'))).toBe(
        true,
      );
      expect(paths.some((path) => path.endsWith('/mailFolders/ID-ARCHIVE/messages'))).toBe(true);
    });

    it('reports a missing segment as FOLDER_NOT_FOUND', async () => {
      script(tokenRoute(), inboxRoute, childFoldersRoute('ID-INBOX', []));

      const error = await failureOf(service.listMessages(connection, 'Inbox/Missing'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(error.message).toContain('Inbox/Missing');
    });

    it.each(['', 'Inbox//Processed', '/Inbox'])(
      'rejects the malformed path %j as FOLDER_NOT_FOUND',
      async (path) => {
        script(tokenRoute(), inboxRoute, processedRoute, emptyListing);

        const error = await failureOf(service.listMessages(connection, path));

        expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      },
    );

    it('doubles a single quote in the $filter literal and URL-encodes the value', async () => {
      script(
        tokenRoute(),
        childFoldersRoute('msgfolderroot', [{ id: 'ID-OB', displayName: "O'Brien & Co" }]),
        emptyListing,
      );

      await service.listMessages(connection, "O'Brien & Co");

      const lookup = graphRequests().find((request) =>
        pathOf(request.url).endsWith('/childFolders'),
      );
      expect(lookup?.url.searchParams.get('$filter')).toBe("displayName eq 'O''Brien & Co'");
      // The ampersand must not split the query: it stays inside the encoded value.
      expect(lookup?.url.href).toContain('%26');
    });

    it('URL-encodes a resolved folder id placed in a path', async () => {
      script(
        tokenRoute(),
        childFoldersRoute('msgfolderroot', [{ id: 'AA/BB==', displayName: 'Odd' }]),
        emptyListing,
      );

      await service.listMessages(connection, 'Odd');

      const listing = graphRequests().find((request) => request.url.pathname.endsWith('/messages'));
      expect(listing?.url.pathname).toContain('/mailFolders/AA%2FBB%3D%3D/messages');
    });
  });

  describe('getAttachmentContent', () => {
    it('fetches /$value of exactly one attachment and returns its exact bytes', async () => {
      const bytes = Uint8Array.from([0, 1, 2, 250, 255, 10, 13]);
      script(tokenRoute(), {
        match: (url) => pathOf(url).endsWith('/messages/m1/attachments/att-1/$value'),
        respond: () => new Response(bytes, { status: 200 }),
      });

      const content = await service.getAttachmentContent(connection, 'm1', 'att-1');

      expect(Buffer.isBuffer(content)).toBe(true);
      expect([...content]).toEqual([...bytes]);
      expect(graphRequests()).toHaveLength(1);
    });

    it('reports a vanished message or attachment as MESSAGE_NOT_FOUND', async () => {
      script(tokenRoute(), {
        match: (url) => url.host === 'graph.microsoft.com',
        respond: () => json({}, 404),
      });

      const error = await failureOf(service.getAttachmentContent(connection, 'm1', 'att-1'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
    });
  });

  describe('body read failures', () => {
    const transportFailures: Array<[string, () => Error]> = [
      ['TimeoutError', () => new DOMException('timed out', 'TimeoutError')],
      ['AbortError', () => new DOMException('aborted', 'AbortError')],
      ['stream TypeError', () => new TypeError('terminated')],
    ];

    function brokenBody(error: Error): Response {
      const response = new Response('{}', { status: 200 });
      response.arrayBuffer = () => Promise.reject(error);
      response.json = () => Promise.reject(error);
      return response;
    }

    it.each(transportFailures)(
      'maps a %s while downloading an attachment to PROVIDER_UNAVAILABLE without a cause',
      async (_name, makeError) => {
        script(tokenRoute(), {
          match: (url) => url.host === 'graph.microsoft.com',
          respond: () => brokenBody(makeError()),
        });

        const error = await failureOf(service.getAttachmentContent(connection, 'm1', 'att-1'));

        expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
        expect(error.cause).toBeUndefined();
      },
    );

    it.each(transportFailures)(
      'maps a %s while reading a Graph JSON body to PROVIDER_UNAVAILABLE without a cause',
      async (_name, makeError) => {
        script(tokenRoute(), {
          match: (url) => url.host === 'graph.microsoft.com',
          respond: () => brokenBody(makeError()),
        });

        const error = await failureOf(service.testConnection(connection, []));

        expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
        expect(error.cause).toBeUndefined();
      },
    );

    it('keeps a body that arrived whole but is not JSON as UNEXPECTED_RESPONSE', async () => {
      script(tokenRoute(), {
        match: (url) => url.host === 'graph.microsoft.com',
        respond: () => new Response('<html>', { status: 200 }),
      });

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE);
    });
  });

  describe('Accept header', () => {
    it('sends no JSON Accept on the raw attachment download', async () => {
      script(tokenRoute(), {
        match: (url) => pathOf(url).endsWith('/$value'),
        respond: () => new Response(Uint8Array.from([1, 2]), { status: 200 }),
      });

      await service.getAttachmentContent(connection, 'm1', 'att-1');

      const headers = graphRequests()[0].init.headers as Record<string, string>;
      expect(headers.Accept).not.toBe('application/json');
    });

    it('keeps application/json on JSON calls', async () => {
      script(tokenRoute(), inboxRoute);

      await service.testConnection(connection, []);

      const headers = graphRequests()[0].init.headers as Record<string, string>;
      expect(headers.Accept).toBe('application/json');
    });
  });

  describe('moveMessage', () => {
    it('posts the resolved destination id', async () => {
      script(tokenRoute(), inboxRoute, processedRoute, {
        match: (url, init) => pathOf(url).endsWith('/messages/m1/move') && init.method === 'POST',
        respond: () => json({ id: 'm1-new' }),
      });

      await expect(
        service.moveMessage(connection, 'm1', 'Inbox/Processed'),
      ).resolves.toBeUndefined();

      const move = graphRequests().find((request) =>
        pathOf(request.url).endsWith('/messages/m1/move'),
      );
      if (!move) {
        throw new Error('The move request was never sent');
      }
      expect(JSON.parse(bodyText(move.init))).toEqual({ destinationId: 'ID-PROCESSED' });
      expect((move.init.headers as Record<string, string>)['Content-Type']).toBe(
        'application/json',
      );
    });

    it('cancels the ignored body of a successful move', async () => {
      let cancelled = false;
      const body = new ReadableStream<Uint8Array>({
        cancel() {
          cancelled = true;
        },
      });
      script(tokenRoute(), inboxRoute, processedRoute, {
        match: (url, init) => pathOf(url).endsWith('/messages/m1/move') && init.method === 'POST',
        respond: () => new Response(body, { status: 201 }),
      });

      await service.moveMessage(connection, 'm1', 'Inbox/Processed');

      expect(cancelled).toBe(true);
    });

    it('does not move anything when the destination folder is missing', async () => {
      script(tokenRoute(), inboxRoute, childFoldersRoute('ID-INBOX', []));

      const error = await failureOf(service.moveMessage(connection, 'm1', 'Inbox/Processed'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(
        requests().some(
          (request) => request.method === 'POST' && request.url.host === 'graph.microsoft.com',
        ),
      ).toBe(false);
    });

    it('reports a message that is gone as MESSAGE_NOT_FOUND', async () => {
      script(tokenRoute(), inboxRoute, processedRoute, {
        match: (url) => pathOf(url).endsWith('/messages/m1/move'),
        respond: () => json({}, 404),
      });

      const error = await failureOf(service.moveMessage(connection, 'm1', 'Inbox/Processed'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND);
    });
  });

  describe('testConnection', () => {
    it('resolves every named folder and lists no message', async () => {
      script(tokenRoute(), inboxRoute, processedRoute);

      await expect(
        service.testConnection(connection, ['Inbox', 'Inbox/Processed']),
      ).resolves.toBeUndefined();

      const paths = graphRequests().map((request) => pathOf(request.url));
      expect(paths.some((path) => path.endsWith('/childFolders'))).toBe(true);
      expect(paths.some((path) => path.includes('/messages'))).toBe(false);
    });

    it('still reaches the mailbox when no folder is named', async () => {
      script(tokenRoute(), inboxRoute);

      await service.testConnection(connection, []);

      expect(graphRequests().map((request) => pathOf(request.url))).toEqual([
        `/v1.0/users/${ADDRESS}/mailFolders/inbox`,
      ]);
    });

    it('rejects with FOLDER_NOT_FOUND when a named folder does not exist', async () => {
      script(tokenRoute(), inboxRoute, childFoldersRoute('ID-INBOX', []));

      const error = await failureOf(service.testConnection(connection, ['Inbox/Processed']));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
    });

    it('reports a mailbox the app has no access to as MAILBOX_UNREACHABLE', async () => {
      script(tokenRoute(), {
        match: (url) => url.host === 'graph.microsoft.com',
        respond: () => json({}, 403),
      });

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
    });

    it('reports a mailbox that does not exist as MAILBOX_UNREACHABLE', async () => {
      script(tokenRoute(), {
        match: (url) => url.host === 'graph.microsoft.com',
        respond: () => json({}, 404),
      });

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
    });

    it('reports a rejected client secret as INVALID_CREDENTIALS', async () => {
      script({
        match: (url) => url.host === 'login.microsoftonline.com',
        respond: () => json({ error: 'invalid_client' }, 401),
      });

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    });
  });

  describe('ensureFolder', () => {
    const createRoute = (parentId: string, respond: () => Response): Route => ({
      match: (url, init) =>
        pathOf(url).endsWith(`/mailFolders/${parentId}/childFolders`) && init.method === 'POST',
      respond,
    });
    // The lookup and the creation share a path: only the method tells them apart.
    const lookupRoute = (children: Array<{ id: string; displayName: string }>): Route => ({
      match: (url, init) =>
        pathOf(url).endsWith('/mailFolders/ID-INBOX/childFolders') && init.method !== 'POST',
      respond: () => json({ value: children }),
    });

    function posts(): Array<{ url: URL; method: string; init: RequestInit }> {
      return graphRequests().filter((request) => request.method === 'POST');
    }

    it('returns false and posts nothing when the folder already exists', async () => {
      script(tokenRoute(), inboxRoute, processedRoute);

      await expect(service.ensureFolder(connection, 'Inbox/Processed')).resolves.toBe(false);

      expect(posts()).toEqual([]);
    });

    it('creates the missing leaf under the resolved parent id and returns true', async () => {
      script(
        tokenRoute(),
        inboxRoute,
        lookupRoute([]),
        createRoute('ID-INBOX', () => json({ id: 'ID-NEW', displayName: 'Processed' }, 201)),
      );

      await expect(service.ensureFolder(connection, 'Inbox/Processed')).resolves.toBe(true);

      const [created] = posts();
      expect(posts()).toHaveLength(1);
      expect(pathOf(created.url)).toBe(`/v1.0/users/${ADDRESS}/mailFolders/ID-INBOX/childFolders`);
      expect(JSON.parse(bodyText(created.init))).toEqual({ displayName: 'Processed' });
      expect((created.init.headers as Record<string, string>)['Content-Type']).toBe(
        'application/json',
      );
    });

    it('rejects with FOLDER_NOT_FOUND, posting nothing, when the parent is missing', async () => {
      script(tokenRoute(), inboxRoute, lookupRoute([]));

      const error = await failureOf(service.ensureFolder(connection, 'Inbox/Archive/Processed'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(posts()).toEqual([]);
    });

    it('rejects with FOLDER_NOT_FOUND for a missing single-segment path', async () => {
      script(tokenRoute(), childFoldersRoute('msgfolderroot', []));

      const error = await failureOf(service.ensureFolder(connection, 'Missing'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND);
      expect(posts()).toEqual([]);
    });

    it('reports a mailbox that refuses the creation as MAILBOX_UNREACHABLE', async () => {
      script(
        tokenRoute(),
        inboxRoute,
        lookupRoute([]),
        createRoute('ID-INBOX', () => json({}, 403)),
      );

      const error = await failureOf(service.ensureFolder(connection, 'Inbox/Processed'));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
    });

    it('cancels the ignored body of a successful creation', async () => {
      let cancelled = false;
      const body = new ReadableStream<Uint8Array>({
        cancel() {
          cancelled = true;
        },
      });
      script(
        tokenRoute(),
        inboxRoute,
        lookupRoute([]),
        createRoute('ID-INBOX', () => new Response(body, { status: 201 })),
      );

      await service.ensureFolder(connection, 'Inbox/Processed');

      expect(cancelled).toBe(true);
    });
  });

  describe('token refresh on 401', () => {
    it('refreshes the token once and retries the request', async () => {
      let tokenCalls = 0;
      script(
        {
          match: (url) => url.host === 'login.microsoftonline.com',
          respond: () => json({ access_token: `token-${++tokenCalls}`, expires_in: 3600 }),
        },
        {
          match: (url, init) =>
            pathOf(url).endsWith('/mailFolders/inbox') &&
            (init.headers as Record<string, string>).Authorization === 'Bearer token-1',
          respond: () => json({}, 401),
        },
        inboxRoute,
      );

      await expect(service.testConnection(connection, [])).resolves.toBeUndefined();

      expect(tokenCalls).toBe(2);
      expect(graphRequests()).toHaveLength(2);
    });

    it('gives up with INVALID_CREDENTIALS after a single refresh', async () => {
      let tokenCalls = 0;
      script(
        {
          match: (url) => url.host === 'login.microsoftonline.com',
          respond: () => json({ access_token: `token-${++tokenCalls}`, expires_in: 3600 }),
        },
        { match: (url) => url.host === 'graph.microsoft.com', respond: () => json({}, 401) },
      );

      const error = await failureOf(service.testConnection(connection, []));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(tokenCalls).toBe(2);
      expect(graphRequests()).toHaveLength(2);
    });
  });

  describe('secret hygiene', () => {
    // Every failure path must keep both the client secret and the access token out of the error's
    // message, of every own property (code, name, stack, message) and of `cause`. Provider answers
    // and thrown network errors are scripted to ECHO both sentinels, so a leak shows up.
    const echo = `${CLIENT_SECRET} ${TOKEN}`;
    const graphEverything = (respond: () => Response): Route => ({
      match: (url) => url.host === 'graph.microsoft.com',
      respond,
    });

    const scenarios: Array<{ name: string; run: () => Promise<unknown> }> = [
      {
        name: 'malformed secret field that contains the secret',
        run: () => {
          script(tokenRoute());
          return service.testConnection(
            {
              address: ADDRESS,
              provider: MAILBOX_PROVIDER.MICROSOFT_365,
              secret: JSON.stringify({
                tenantId: 'bad tenant',
                clientId: CLIENT_ID,
                clientSecret: CLIENT_SECRET,
              }),
            },
            [],
          );
        },
      },
      {
        name: 'unparseable secret that quotes the secret',
        run: () => {
          script(tokenRoute());
          return service.testConnection(
            {
              address: ADDRESS,
              provider: MAILBOX_PROVIDER.MICROSOFT_365,
              secret: `{"clientSecret":"${CLIENT_SECRET}`,
            },
            [],
          );
        },
      },
      {
        name: 'token endpoint rejecting the client with an echoing body',
        run: () => {
          script({
            match: (url) => url.host === 'login.microsoftonline.com',
            respond: () => json({ error: 'invalid_client', error_description: echo }, 401),
          });
          return service.testConnection(connection, []);
        },
      },
      {
        name: 'token endpoint answering 400 with an echoing body',
        run: () => {
          script({
            match: (url) => url.host === 'login.microsoftonline.com',
            respond: () => json({ error: 'invalid_request', error_description: echo }, 400),
          });
          return service.testConnection(connection, []);
        },
      },
      {
        name: 'persistent 401 from Graph with an echoing body',
        run: () => {
          script(
            tokenRoute(),
            graphEverything(() => json({ error: { message: echo } }, 401)),
          );
          return service.testConnection(connection, []);
        },
      },
      {
        name: '403 from Graph with an echoing body',
        run: () => {
          script(
            tokenRoute(),
            graphEverything(() => json({ error: { message: echo } }, 403)),
          );
          return service.testConnection(connection, []);
        },
      },
      {
        name: '404 on an attachment with an echoing body',
        run: () => {
          script(
            tokenRoute(),
            graphEverything(() => json({ error: { message: echo } }, 404)),
          );
          return service.getAttachmentContent(connection, 'm1', 'att-1');
        },
      },
      {
        name: 'unexpected status with an echoing body',
        run: () => {
          script(
            tokenRoute(),
            graphEverything(() => json({ error: { message: echo } }, 400)),
          );
          return service.testConnection(connection, []);
        },
      },
      {
        name: 'invalid JSON answer that contains the token',
        run: () => {
          script(
            tokenRoute(),
            graphEverything(() => new Response(`<html>${echo}</html>`, { status: 200 })),
          );
          return service.testConnection(connection, []);
        },
      },
      {
        name: 'network failure whose message contains both',
        run: async () => {
          fetchMock.mockImplementation((rawUrl: string) =>
            String(rawUrl).includes('login.microsoftonline.com')
              ? Promise.resolve(json({ access_token: TOKEN, expires_in: 3600 }))
              : Promise.reject(new TypeError(`fetch failed ${echo}`)),
          );
          const outcome = service.testConnection(connection, []).catch((error: unknown) => error);
          await vi.advanceTimersByTimeAsync(60_000);
          throw await outcome;
        },
      },
      {
        name: 'throttling that outlasts the retries',
        run: async () => {
          script(
            tokenRoute(),
            graphEverything(() => json({ error: { message: echo } }, 503)),
          );
          const outcome = service.testConnection(connection, []).catch((error: unknown) => error);
          await vi.advanceTimersByTimeAsync(60_000);
          throw await outcome;
        },
      },
    ];

    it.each(scenarios)('keeps secret and token out of the error: $name', async ({ run }) => {
      const error = await failureOf(run());

      const everything = JSON.stringify(
        Object.getOwnPropertyNames(error).map((name) => [
          name,
          (error as unknown as Record<string, unknown>)[name],
        ]),
      );
      expect(everything).not.toContain('SENTINEL');
      expect(error.cause).toBeUndefined();
    });
  });
});
