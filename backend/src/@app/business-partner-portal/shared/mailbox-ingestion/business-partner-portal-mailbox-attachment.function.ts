import type { MailboxAttachment } from '@aurora/modules/mailbox/index.js';

// Canonical extension per attachment type a legal entity's mailbox may feed into the portal: PDF,
// JPG and PNG. A subset of what a supplier-document accepts; the keys are the whole allow-list.
const ACCEPTED_ATTACHMENT_EXTENSIONS: Readonly<Record<string, string>> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
};

const FALLBACK_BASE_NAME = 'attachment';

/**
 * The normalized mimetype of an attachment that creates a document, or `null` when it is ignored:
 * anything other than PDF, JPG or PNG, and any inline attachment (a signature logo is not an
 * invoice).
 */
export function businessPartnerPortalMailboxAttachmentMimetype(
  attachment: MailboxAttachment,
): string | null {
  if (attachment.isInline) return null;

  const mimetype = attachment.contentType.split(';')[0].trim().toLowerCase();

  return Object.hasOwn(ACCEPTED_ATTACHMENT_EXTENSIONS, mimetype) ? mimetype : null;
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
