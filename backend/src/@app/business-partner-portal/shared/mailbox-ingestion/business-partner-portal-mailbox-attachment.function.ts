import type { MailboxAttachment } from '@aurora/modules/mailbox/index.js';

// Canonical extension per attachment type a legal entity's mailbox may feed into the portal: PDF,
// JPG and PNG. A subset of what a supplier-document accepts; the keys are the whole allow-list.
const ACCEPTED_ATTACHMENT_EXTENSIONS: Readonly<Record<string, string>> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const FALLBACK_BASE_NAME = 'attachment';

// Senders (scanners, ERPs) and the M365 adapter's null-contentType fallback declare a real invoice
// as a generic binary: for that one declared type the file name's extension is the only evidence.
const GENERIC_BINARY_MIMETYPE = 'application/octet-stream';
const MIMETYPE_BY_EXTENSION: Readonly<Record<string, string>> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

/**
 * The normalized mimetype of an attachment that creates a document, or `null` when it is ignored:
 * anything other than PDF, JPG or PNG, and an inline IMAGE (a signature logo is not an invoice).
 * An inline PDF is accepted: Apple Mail declares real invoices as inline. A generic
 * `application/octet-stream` takes its type from the name's extension.
 */
export function businessPartnerPortalMailboxAttachmentMimetype(
  attachment: MailboxAttachment,
): string | null {
  const declared = attachment.contentType.split(';')[0].trim().toLowerCase();
  const mimetype =
    declared === GENERIC_BINARY_MIMETYPE ? mimetypeFromName(attachment.name) : declared;

  if (mimetype === null || !Object.hasOwn(ACCEPTED_ATTACHMENT_EXTENSIONS, mimetype)) return null;
  if (attachment.isInline && mimetype.startsWith('image/')) return null;

  return mimetype;
}

function mimetypeFromName(name: string): string | null {
  const extension = /\.[^.]*$/.exec(name)?.[0].toLowerCase() ?? '';

  return Object.hasOwn(MIMETYPE_BY_EXTENSION, extension) ? MIMETYPE_BY_EXTENSION[extension] : null;
}

/**
 * The file name stored for an attachment: the sender's name without path separators (a name such
 * as "Factura 2026/10.pdf" is plausible, and the storage rejects separators), with its extension
 * pinned to the one canonical for the VALIDATED mimetype rather than the one the sender wrote.
 */
export function businessPartnerPortalMailboxAttachmentFilename(
  name: string,
  validatedMimetype: string,
): string {
  const baseName = name
    .replace(/[\\/]/g, '_')
    .replace(/\.[^.]*$/, '')
    .trim();

  return `${baseName || FALLBACK_BASE_NAME}${ACCEPTED_ATTACHMENT_EXTENSIONS[validatedMimetype]}`;
}
