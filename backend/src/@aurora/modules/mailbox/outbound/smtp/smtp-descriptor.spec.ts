import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../../mailbox-reader.error.js';
import {
  MAILBOX_OUTBOUND_PROVIDER,
  MailboxOutboundConnection,
} from '../../mailbox-reader.types.js';
import { smtpOutboundDescriptor } from './smtp-descriptor.js';

const ADDRESS = 'invoices@acme.example';
const VALID_SECRET = {
  host: 'smtp.acme.example',
  port: 465,
  secure: true,
  username: 'login-user-SENTINEL',
  password: 'password-SENTINEL',
};

function connectionOf(
  overrides: Record<string, unknown> = {},
  address = ADDRESS,
): MailboxOutboundConnection {
  return {
    address,
    provider: MAILBOX_OUTBOUND_PROVIDER.SMTP,
    secret: JSON.stringify({ ...VALID_SECRET, ...overrides }),
  };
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

describe('smtpOutboundDescriptor', () => {
  describe('parse', () => {
    it('accepts a valid secret', () => {
      expect(() => smtpOutboundDescriptor.parse(JSON.stringify(VALID_SECRET))).not.toThrow();
    });

    it('rejects a secret without password naming the field and echoing neither host nor username', () => {
      const { password: _omitted, ...withoutPassword } = VALID_SECRET;

      const error = failureOf(() => smtpOutboundDescriptor.parse(JSON.stringify(withoutPassword)));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(error.message).toContain('"password"');
      expect(error.message).not.toContain(VALID_SECRET.host);
      expect(error.message).not.toContain(VALID_SECRET.username);
    });

    it.each([
      ['host', { host: 'not a host!' }],
      ['port', { port: 70000 }],
      ['secure', { secure: 'yes' }],
      ['username', { username: '' }],
    ])('rejects an invalid %s naming the field', (field, override) => {
      const error = failureOf(() =>
        smtpOutboundDescriptor.parse(JSON.stringify({ ...VALID_SECRET, ...override })),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(error.message).toContain(`"${field}"`);
    });

    it('publishes a template with exactly the fields the parser reads', () => {
      expect(Object.keys(JSON.parse(smtpOutboundDescriptor.template)).sort()).toEqual(
        Object.keys(VALID_SECRET).sort(),
      );
    });

    it('publishes a template whose unedited content is rejected by the parser', () => {
      const error = failureOf(() => smtpOutboundDescriptor.parse(smtpOutboundDescriptor.template));

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    });
  });

  describe('createTransport', () => {
    it('uses implicit TLS without a STARTTLS requirement when secure is true', () => {
      expect(smtpOutboundDescriptor.createTransport(connectionOf())).toEqual({
        host: 'smtp.acme.example',
        port: 465,
        secure: true,
        requireTLS: false,
        auth: { user: 'login-user-SENTINEL', pass: 'password-SENTINEL' },
        tls: { rejectUnauthorized: true },
        logger: false,
        debug: false,
      });
    });

    it('requires the STARTTLS upgrade before authenticating when secure is false', () => {
      const transport = smtpOutboundDescriptor.createTransport(
        connectionOf({ secure: false, port: 587 }),
      );

      expect(transport).toMatchObject({ secure: false, requireTLS: true, port: 587 });
    });

    it('always verifies the server certificate, whatever the secret carries', () => {
      const transport = smtpOutboundDescriptor.createTransport(
        connectionOf({ tls: { rejectUnauthorized: false }, rejectUnauthorized: false }),
      );

      expect(transport).toMatchObject({ tls: { rejectUnauthorized: true } });
      expect(JSON.stringify(transport)).not.toContain('"rejectUnauthorized":false');
    });

    it('rejects an invalid secret before building any transport', () => {
      const error = failureOf(() =>
        smtpOutboundDescriptor.createTransport(connectionOf({ port: 0 })),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
      expect(error.message).toContain('"port"');
    });

    it('rejects an address that is not a single e-mail address', () => {
      const error = failureOf(() =>
        smtpOutboundDescriptor.createTransport(connectionOf({}, 'a@b.example, c@d.example')),
      );

      expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE);
    });
  });
});
