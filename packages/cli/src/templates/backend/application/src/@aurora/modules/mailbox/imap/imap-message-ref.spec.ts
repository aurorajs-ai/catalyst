import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';
import { decodeMessageRef, encodeMessageRef, parseAttachmentRef } from './imap-message-ref.js';

function base64urlOf(value: unknown): string {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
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

describe('encodeMessageRef / decodeMessageRef', () => {
  it.each([
    { path: 'INBOX', uidValidity: 1n, uid: 1 },
    { path: 'INBOX.Processed', uidValidity: 1700000000n, uid: 42 },
    { path: 'INBOX/Facturas: 2026/Año Ñandú', uidValidity: 7n, uid: 9 },
    { path: 'INBOX', uidValidity: 2n ** 64n - 1n, uid: Number.MAX_SAFE_INTEGER },
  ])('round-trips the reference #%#', (reference) => {
    expect(decodeMessageRef(encodeMessageRef(reference))).toEqual(reference);
  });

  it('keeps a UIDVALIDITY above 2^53 exact', () => {
    const uidValidity = 2n ** 53n + 1n;

    expect(
      decodeMessageRef(encodeMessageRef({ path: 'INBOX', uidValidity, uid: 1 })).uidValidity,
    ).toBe(uidValidity);
  });

  it('tags the reference with its format version', () => {
    expect(encodeMessageRef({ path: 'INBOX', uidValidity: 1n, uid: 1 }).startsWith('imap1.')).toBe(
      true,
    );
  });

  it.each([
    ['a missing prefix', base64urlOf({ p: 'INBOX', v: '1', u: 1 })],
    ['another version prefix', `imap2.${base64urlOf({ p: 'INBOX', v: '1', u: 1 })}`],
    ['bad base64url', 'imap1.***not-base64***'],
    ['an empty payload', 'imap1.'],
    ['non-JSON', `imap1.${Buffer.from('not json').toString('base64url')}`],
    ['a JSON array', `imap1.${base64urlOf([])}`],
    ['null', `imap1.${base64urlOf(null)}`],
    ['an empty path', `imap1.${base64urlOf({ p: '', v: '1', u: 1 })}`],
    ['a non-string path', `imap1.${base64urlOf({ p: 3, v: '1', u: 1 })}`],
    ['a non-decimal UIDVALIDITY', `imap1.${base64urlOf({ p: 'INBOX', v: '0x10', u: 1 })}`],
    ['a numeric UIDVALIDITY', `imap1.${base64urlOf({ p: 'INBOX', v: 1, u: 1 })}`],
    ['an empty UIDVALIDITY', `imap1.${base64urlOf({ p: 'INBOX', v: '', u: 1 })}`],
    ['a zero UID', `imap1.${base64urlOf({ p: 'INBOX', v: '1', u: 0 })}`],
    ['a negative UID', `imap1.${base64urlOf({ p: 'INBOX', v: '1', u: -3 })}`],
    ['a fractional UID', `imap1.${base64urlOf({ p: 'INBOX', v: '1', u: 1.5 })}`],
    ['a string UID', `imap1.${base64urlOf({ p: 'INBOX', v: '1', u: '1' })}`],
    ['an unsafe UID', `imap1.${base64urlOf({ p: 'INBOX', v: '1', u: 2 ** 53 })}`],
    ['an empty reference', ''],
  ])('rejects %s as MESSAGE_NOT_FOUND', (_label, reference) => {
    expect(failureOf(() => decodeMessageRef(reference)).code).toBe(
      MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
    );
  });
});

describe('parseAttachmentRef', () => {
  it.each(['2', '1.2', '10.3.1'])('accepts the part number %j', (reference) => {
    expect(parseAttachmentRef(reference)).toBe(reference);
  });

  it.each(['1.', 'a', '', '.1', '1..2', '1.a', ' 1', '1 ', '1\n'])(
    'rejects %j as MESSAGE_NOT_FOUND',
    (reference) => {
      expect(failureOf(() => parseAttachmentRef(reference)).code).toBe(
        MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND,
      );
    },
  );
});
