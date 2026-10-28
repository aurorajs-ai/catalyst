import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { microsoft365InboundDescriptor } from './microsoft-365-descriptor.js';

const VALID_SECRET = {
  tenantId: 'contoso.onmicrosoft.com',
  clientId: '11111111-2222-3333-4444-555555555555',
  clientSecret: 'client-secret-SENTINEL',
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

describe('microsoft365InboundDescriptor', () => {
  it('accepts a valid secret', () => {
    expect(() => microsoft365InboundDescriptor.parse(JSON.stringify(VALID_SECRET))).not.toThrow();
  });

  it('rejects a secret without clientSecret naming the field and echoing no value', () => {
    const { clientSecret: _omitted, ...withoutSecret } = VALID_SECRET;

    const error = failureOf(() =>
      microsoft365InboundDescriptor.parse(JSON.stringify(withoutSecret)),
    );

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
    expect(error.message).toContain('"clientSecret"');
    expect(error.message).not.toContain(VALID_SECRET.clientId);
  });

  it('rejects an invalid clientId naming the field only', () => {
    const error = failureOf(() =>
      microsoft365InboundDescriptor.parse(
        JSON.stringify({ ...VALID_SECRET, clientId: 'not-a-guid-SENTINEL' }),
      ),
    );

    expect(error.message).toContain('"clientId"');
    expect(error.message).not.toContain('not-a-guid-SENTINEL');
  });

  it('publishes a template with exactly the fields the parser reads', () => {
    expect(Object.keys(JSON.parse(microsoft365InboundDescriptor.template)).sort()).toEqual(
      Object.keys(VALID_SECRET).sort(),
    );
  });

  it('publishes a template whose unedited content is rejected by the parser', () => {
    const error = failureOf(() =>
      microsoft365InboundDescriptor.parse(microsoft365InboundDescriptor.template),
    );

    expect(error.code).toBe(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS);
  });
});
