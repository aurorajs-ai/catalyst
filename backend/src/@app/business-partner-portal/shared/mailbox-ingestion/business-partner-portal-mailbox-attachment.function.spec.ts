import type { MailboxAttachment } from '@aurora/modules/mailbox/index.js';

import {
  businessPartnerPortalMailboxAttachmentFilename,
  businessPartnerPortalMailboxAttachmentMimetype,
} from './business-partner-portal-mailbox-attachment.function.js';

const attachment = (overrides: Partial<MailboxAttachment> = {}): MailboxAttachment => ({
  attachmentRef: 'att-1',
  name: 'invoice.pdf',
  contentType: 'application/pdf',
  size: 1024,
  isInline: false,
  ...overrides,
});

describe('businessPartnerPortalMailboxAttachmentMimetype', () => {
  it.each(['application/pdf', 'image/jpeg', 'image/png'])('accepts %s', (contentType) => {
    expect(businessPartnerPortalMailboxAttachmentMimetype(attachment({ contentType }))).toBe(
      contentType,
    );
  });

  it('normalizes case, spaces and parameters before comparing', () => {
    expect(
      businessPartnerPortalMailboxAttachmentMimetype(
        attachment({ contentType: ' Application/PDF; name="a.pdf" ' }),
      ),
    ).toBe('application/pdf');
  });

  it.each([
    'application/zip',
    'text/html',
    'image/gif',
    'image/webp',
    'application/octet-stream',
    'constructor',
    '',
  ])('ignores %s', (contentType) => {
    expect(businessPartnerPortalMailboxAttachmentMimetype(attachment({ contentType }))).toBeNull();
  });

  it('ignores an inline attachment even when its type is accepted (a signature logo)', () => {
    expect(
      businessPartnerPortalMailboxAttachmentMimetype(
        attachment({ contentType: 'image/png', isInline: true }),
      ),
    ).toBeNull();
  });
});

describe('businessPartnerPortalMailboxAttachmentFilename', () => {
  it('keeps a clean name', () => {
    expect(businessPartnerPortalMailboxAttachmentFilename('invoice.pdf', 'application/pdf')).toBe(
      'invoice.pdf',
    );
  });

  it('pins the extension to the validated mimetype, never to the name the sender chose', () => {
    expect(businessPartnerPortalMailboxAttachmentFilename('evil.svg', 'image/png')).toBe(
      'evil.png',
    );
    expect(businessPartnerPortalMailboxAttachmentFilename('scan', 'image/jpeg')).toBe('scan.jpg');
  });

  it('removes path separators: a real invoice name such as "2026/10" must not reach the storage', () => {
    expect(
      businessPartnerPortalMailboxAttachmentFilename('Factura 2026/10.pdf', 'application/pdf'),
    ).toBe('Factura 2026_10.pdf');
    expect(
      businessPartnerPortalMailboxAttachmentFilename('..\\..\\secret.pdf', 'application/pdf'),
    ).toBe('.._.._secret.pdf');
  });

  it('falls back to a fixed base name when nothing is left of the original', () => {
    expect(businessPartnerPortalMailboxAttachmentFilename('', 'application/pdf')).toBe(
      'attachment.pdf',
    );
    expect(businessPartnerPortalMailboxAttachmentFilename('.pdf', 'application/pdf')).toBe(
      'attachment.pdf',
    );
  });
});
