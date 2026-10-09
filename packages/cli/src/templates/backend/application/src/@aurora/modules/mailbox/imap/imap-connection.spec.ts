import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { MAILBOX_PROVIDER } from '../mailbox-reader.types.js';
import { parseImapConnection } from './imap-connection.js';

const ADDRESS = 'invoices@acme.example';
const HOST = 'imap.acme.example';
const USERNAME = 'login-user-SENTINEL';
const PASSWORD = 'password-SENTINEL';

const VALID_SECRET = {
  host: HOST,
  port: 993,
  secure: true,
  username: USERNAME,
  password: PASSWORD,
};

function secretOf(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({ ...VALID_SECRET, ...overrides });
}

function parse(secret: string, address = ADDRESS) {
  return parseImapConnection({ address, provider: MAILBOX_PROVIDER.IMAP, secret });
}

function failureOf(action: () => unknown): MailboxReaderError {
  try {
    action();
  } catch (error) {
    if (error instanceof MailboxReaderError) {
      return error;
    }
    throw error;
  }
  throw new Error('Expected the call to throw a MailboxReaderError');
}

describe('parseImapConnection', () => {
  it('returns the validated connection', () => {
    expect(parse(secretOf())).toEqual({
      address: ADDRESS,
      host: HOST,
      port: 993,
      secure: true,
      username: USERNAME,
      password: PASSWORD,
    });
  });

  it('accepts a secure flag of false', () => {
    expect(parse(secretOf({ secure: false, port: 143 })).secure).toBe(false);
  });

  it.each(['imap.acme.example', 'mailserver', 'imap-1.mail.acme.example', '10.0.0.5', '::1'])(
    'accepts the host %j, a host name or an IP literal',
    (host) => {
      expect(parse(secretOf({ host })).host).toBe(host);
    },
  );

  it.each([1, 143, 993, 65535])('accepts the port %d', (port) => {
    expect(parse(secretOf({ port })).port).toBe(port);
  });

  it('rejects a secret that is not JSON as INVALID_CREDENTIALS', () => {
    const error = failureOf(() => parse('not json'));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error).not.toHaveProperty('cause');
  });

  it.each(['null', '[]', '"text"', '42'])(
    'rejects the JSON value %s that is not an object as INVALID_CREDENTIALS',
    (secret) => {
      expect(failureOf(() => parse(secret)).code).toBe(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
      );
    },
  );

  it.each(['host', 'port', 'secure', 'username', 'password'])(
    'rejects a secret missing %s, naming it and leaking none of the other values',
    (field) => {
      const error = failureOf(() => parse(secretOf({ [field]: undefined })));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(error.message).toContain(`"${field}"`);
      for (const leaked of [HOST, USERNAME, PASSWORD]) {
        expect(error.message).not.toContain(leaked);
      }
    },
  );

  it.each([
    ['port', 0, '0'],
    ['port', 70000, '70000'],
    ['port', 1.5, '1.5'],
    ['port', '993', '993'],
    ['secure', 'yes', 'yes'],
    ['secure', 1, '1'],
    ['host', 'imap acme.example', 'imap acme.example'],
    ['host', 'imap.acme.example/path', 'imap.acme.example/path'],
    ['host', '-bad.example', '-bad.example'],
    ['host', '', 'x'],
    ['username', '', 'x'],
    ['password', '', 'x'],
    ['username', 42, '42'],
    ['password', 42, '42'],
  ])('rejects %s = %j, naming the field and never echoing the value', (field, value, echo) => {
    const error = failureOf(() => parse(secretOf({ [field]: value })));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).toContain(`"${field}"`);
    expect(error.message).not.toContain(` ${echo}`);
    expect(error.message).not.toContain(`"${echo}"`);
    for (const leaked of [HOST, USERNAME, PASSWORD]) {
      expect(error.message).not.toContain(leaked);
    }
  });

  it('never echoes a password that sits next to an invalid field', () => {
    const error = failureOf(() => parse(secretOf({ port: 70000 })));

    expect(error.message).not.toContain(PASSWORD);
    expect(error.message).not.toContain(USERNAME);
    expect(error.message).not.toContain(HOST);
  });

  it.each(['a/b@acme.example', 'a b@acme.example', 'a@acme.example\n', 'no-at-sign', ''])(
    'rejects the address %j as MAILBOX_UNREACHABLE',
    (address) => {
      expect(failureOf(() => parse(secretOf(), address)).code).toBe(
        MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      );
    },
  );

  it('validates the address before reading the secret', () => {
    expect(failureOf(() => parse('not json', 'no-at-sign')).code).toBe(
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
    );
  });

  it('ignores extra keys and leaves them out of the result', () => {
    const parsed = parse(
      secretOf({ rejectUnauthorized: false, tls: { rejectUnauthorized: false }, logger: true }),
    );

    expect(Object.keys(parsed).sort()).toEqual([
      'address',
      'host',
      'password',
      'port',
      'secure',
      'username',
    ]);
  });
});
