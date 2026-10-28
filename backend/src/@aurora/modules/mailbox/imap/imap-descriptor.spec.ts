import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { imapInboundDescriptor } from './imap-descriptor.js';

const VALID_SECRET = {
  host: 'imap.acme.example',
  port: 993,
  secure: true,
  username: 'login-user-SENTINEL',
  password: 'password-SENTINEL',
};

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

describe('imapInboundDescriptor', () => {
  it('accepts a valid secret', () => {
    expect(() => imapInboundDescriptor.parse(JSON.stringify(VALID_SECRET))).not.toThrow();
  });

  it('rejects a secret without password naming the field and echoing no value', () => {
    const { password: _omitted, ...withoutPassword } = VALID_SECRET;

    const error = failureOf(() => imapInboundDescriptor.parse(JSON.stringify(withoutPassword)));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).toContain('"password"');
    expect(error.message).not.toContain(VALID_SECRET.host);
    expect(error.message).not.toContain(VALID_SECRET.username);
  });

  it('rejects a secret that is not JSON without quoting it', () => {
    const error = failureOf(() => imapInboundDescriptor.parse('{host: password-SENTINEL'));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).not.toContain('password-SENTINEL');
  });

  it('publishes a template with exactly the fields the parser reads', () => {
    expect(Object.keys(JSON.parse(imapInboundDescriptor.template)).sort()).toEqual(
      Object.keys(VALID_SECRET).sort(),
    );
  });

  it('publishes a template whose unedited content is rejected by the parser', () => {
    const error = failureOf(() => imapInboundDescriptor.parse(imapInboundDescriptor.template));

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
  });
});
