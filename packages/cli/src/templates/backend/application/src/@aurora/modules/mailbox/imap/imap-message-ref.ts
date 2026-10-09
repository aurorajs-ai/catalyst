import { MAILBOX_READER_ERROR_CODE, MailboxReaderError } from '../mailbox-reader.error.js';

export interface ImapMessageReference {
  // Server folder path, already resolved: fetch and move need no new LIST round trip.
  path: string;
  uidValidity: bigint;
  uid: number;
}

// The version tag leaves room to change the format without misreading old references.
const REFERENCE_PREFIX = 'imap1.';
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;
const DECIMAL_PATTERN = /^[0-9]+$/;
const PART_NUMBER_PATTERN = /^[0-9]+(\.[0-9]+)*$/;

function notFound(reason: string): MailboxReaderError {
  return new MailboxReaderError(MAILBOX_READER_ERROR_CODE.MESSAGE_NOT_FOUND, reason);
}

function foreignReference(): MailboxReaderError {
  return notFound('The message reference was not produced by this adapter');
}

export function encodeMessageRef(reference: ImapMessageReference): string {
  const payload = JSON.stringify({
    p: reference.path,
    // A bigint: JSON has no such type.
    v: reference.uidValidity.toString(),
    u: reference.uid,
  });
  return `${REFERENCE_PREFIX}${Buffer.from(payload, 'utf8').toString('base64url')}`;
}

export function decodeMessageRef(messageRef: string): ImapMessageReference {
  if (!messageRef.startsWith(REFERENCE_PREFIX)) {
    throw foreignReference();
  }
  const encoded = messageRef.slice(REFERENCE_PREFIX.length);
  if (!BASE64URL_PATTERN.test(encoded)) {
    throw foreignReference();
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    throw foreignReference();
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw foreignReference();
  }

  const { p, v, u } = payload as Record<string, unknown>;
  if (typeof p !== 'string' || p.length === 0) {
    throw foreignReference();
  }
  if (typeof v !== 'string' || !DECIMAL_PATTERN.test(v)) {
    throw foreignReference();
  }
  if (typeof u !== 'number' || !Number.isSafeInteger(u) || u < 1) {
    throw foreignReference();
  }
  return { path: p, uidValidity: BigInt(v), uid: u };
}

// The MIME part number taken from the body structure (`2`, `1.2`).
export function parseAttachmentRef(attachmentRef: string): string {
  if (!PART_NUMBER_PATTERN.test(attachmentRef)) {
    throw notFound('The attachment reference was not produced by this adapter');
  }
  return attachmentRef;
}
