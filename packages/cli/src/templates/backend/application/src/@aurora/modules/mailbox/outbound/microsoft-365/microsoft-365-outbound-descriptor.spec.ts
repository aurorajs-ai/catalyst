import { createTransport } from 'nodemailer';

import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../../mailbox-reader.error.js';
import {
  MAILBOX_OUTBOUND_PROVIDER,
  MailboxOutboundConnection,
} from '../../mailbox-reader.types.js';
import { createMicrosoft365OutboundDescriptor } from './microsoft-365-outbound-descriptor.js';

const ADDRESS = 'invoices@acme.example';
const SECRET = {
  tenantId: 'contoso.onmicrosoft.com',
  clientId: '11111111-2222-3333-4444-555555555555',
  clientSecret: 'client-secret-SENTINEL',
};
const SEND_URL = `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(ADDRESS)}/sendMail`;
const TOKEN_URL = 'https://login.microsoftonline.com/contoso.onmicrosoft.com/oauth2/v2.0/token';
const PDF_BYTES = Buffer.from('%PDF-1.4 fake-pdf-bytes-SENTINEL');

// The descriptor keeps one token cache for the process, so each test signs in with a client secret
// of its own; sharing one would let an earlier test's token answer a later test's request.
let secretCounter = 0;

function connectionOf(overrides: Record<string, unknown> = {}): MailboxOutboundConnection {
  secretCounter += 1;
  return {
    address: ADDRESS,
    provider: MAILBOX_OUTBOUND_PROVIDER.MICROSOFT_365,
    secret: JSON.stringify({
      ...SECRET,
      clientSecret: `${SECRET.clientSecret}-${secretCounter}`,
      ...overrides,
    }),
  };
}

function tokenResponse(accessToken = 'graph-token-SENTINEL'): Response {
  return new Response(JSON.stringify({ access_token: accessToken, expires_in: 3600 }), {
    status: 200,
  });
}

function sendableMessage() {
  return {
    from: ADDRESS,
    to: 'supplier@partner.example',
    subject: 'Purchase invoice',
    text: 'plain-body-SENTINEL',
    html: '<p>html-body-SENTINEL</p>',
    attachments: [{ filename: 'invoice.pdf', content: PDF_BYTES, contentType: 'application/pdf' }],
  };
}

function sendCalls(fetchMock: ReturnType<typeof vi.fn>): unknown[][] {
  return fetchMock.mock.calls.filter(([url]) => url === SEND_URL);
}

async function failureOf(action: () => Promise<unknown>): Promise<unknown> {
  try {
    await action();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the send to reject');
}

describe('createMicrosoft365OutboundDescriptor', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let microsoft365OutboundDescriptor: ReturnType<typeof createMicrosoft365OutboundDescriptor>;

  beforeEach(() => {
    fetchMock = vi.fn();
    microsoft365OutboundDescriptor = createMicrosoft365OutboundDescriptor(fetchMock as never);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        throw new Error('The global fetch must not be used');
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function transporter(connection = connectionOf()) {
    return createTransport(microsoft365OutboundDescriptor.createTransport(connection));
  }

  it('makes one send-mail request carrying the composed message with text, HTML and the PDF', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    await transporter().sendMail(sendableMessage());

    expect(sendCalls(fetchMock)).toHaveLength(1);
    const [url, init] = sendCalls(fetchMock)[0] as [string, any];
    expect(url).toBe(SEND_URL);
    expect(init.method).toBe('POST');
    expect(init.headers['Authorization']).toBe('Bearer graph-token-SENTINEL');
    expect(init.headers['Content-Type']).toBe('text/plain');
    const mime = Buffer.from(init.body, 'base64').toString('utf8');
    expect(mime).toContain(`From: ${ADDRESS}`);
    expect(mime).toContain('To: supplier@partner.example');
    expect(mime).toContain('Subject: Purchase invoice');
    expect(mime).toContain('text/plain');
    expect(mime).toContain('text/html');
    expect(mime).toContain('filename=invoice.pdf');
    expect(mime).toContain(PDF_BYTES.toString('base64'));
  });

  it('keeps no token cache between descriptors: each one asks the fetch it was built with', async () => {
    const otherFetch = vi.fn();
    const connection = connectionOf();
    fetchMock
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response(null, { status: 202 }));
    otherFetch
      .mockResolvedValueOnce(tokenResponse('other-token-SENTINEL'))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    await transporter(connection).sendMail(sendableMessage());
    await createTransport(
      createMicrosoft365OutboundDescriptor(otherFetch as never).createTransport(connection),
    ).sendMail(sendableMessage());

    expect(otherFetch.mock.calls.map(([url]) => url)).toEqual([TOKEN_URL, SEND_URL]);
    const [, init] = sendCalls(otherFetch)[0] as [string, any];
    expect(init.headers['Authorization']).toBe('Bearer other-token-SENTINEL');
  });

  it('keeps the Bcc header in the submitted message, because Graph reads the recipients from it', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    await transporter().sendMail({ ...sendableMessage(), bcc: 'hidden@partner.example' });

    const [, init] = sendCalls(fetchMock)[0] as [string, any];
    expect(Buffer.from(init.body, 'base64').toString('utf8')).toContain(
      'Bcc: hidden@partner.example',
    );
  });

  it('asks the identity platform for a client-credentials token with the secret fields', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    const connection = connectionOf();
    await transporter(connection).sendMail(sendableMessage());

    const [url, init] = fetchMock.mock.calls[0] as [string, any];
    expect(url).toBe(TOKEN_URL);
    const form = new URLSearchParams(init.body);
    expect(form.get('grant_type')).toBe('client_credentials');
    expect(form.get('client_id')).toBe(SECRET.clientId);
    expect(form.get('client_secret')).toBe(JSON.parse(connection.secret).clientSecret);
  });

  it('reuses the token for a second send with the same tenant, client and secret', async () => {
    fetchMock.mockImplementation((url: string) =>
      Promise.resolve(url === TOKEN_URL ? tokenResponse() : new Response(null, { status: 202 })),
    );
    const sender = transporter();

    await sender.sendMail(sendableMessage());
    await sender.sendMail(sendableMessage());

    expect(fetchMock.mock.calls.filter(([url]) => url === TOKEN_URL)).toHaveLength(1);
    expect(sendCalls(fetchMock)).toHaveLength(2);
  });

  it('sends once and fails as provider unavailable when Graph answers 503, so the e-mail is never sent twice', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValue(new Response('', { status: 503 }));

    const error = await failureOf(() => transporter().sendMail(sendableMessage()));

    expect(error).toBeInstanceOf(MailboxReaderError);
    expect((error as MailboxReaderError).code).toBe(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE);
    expect(sendCalls(fetchMock)).toHaveLength(1);
  });

  it('retries a throttled send (429) and succeeds on the next attempt', async () => {
    fetchMock
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '0' } }))
      .mockResolvedValueOnce(new Response(null, { status: 202 }));

    await transporter().sendMail(sendableMessage());

    expect(sendCalls(fetchMock)).toHaveLength(2);
  });

  it('fails with invalid credentials when the token request is refused, leaking no secret or token', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'invalid_client' }), { status: 400 }),
    );

    const error = await failureOf(() => transporter().sendMail(sendableMessage()));

    expect(error).toBeInstanceOf(MailboxReaderError);
    expect((error as MailboxReaderError).code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(JSON.stringify(error, Object.getOwnPropertyNames(error))).not.toContain('SENTINEL');
    expect(sendCalls(fetchMock)).toHaveLength(0);
  });

  it('rejects an invalid secret naming the field before any request', () => {
    expect(() =>
      microsoft365OutboundDescriptor.createTransport(connectionOf({ clientId: 'not-a-guid' })),
    ).toThrow(/"clientId"/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shares the inbound parser: its parse and template match the Microsoft 365 secret', () => {
    expect(() => microsoft365OutboundDescriptor.parse(JSON.stringify(SECRET))).not.toThrow();
    expect(Object.keys(JSON.parse(microsoft365OutboundDescriptor.template)).sort()).toEqual(
      Object.keys(SECRET).sort(),
    );
    expect(() =>
      microsoft365OutboundDescriptor.parse(microsoft365OutboundDescriptor.template),
    ).toThrow(MailboxReaderError);
  });
});
