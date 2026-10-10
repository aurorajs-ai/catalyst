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

  it.each(['application/zip', 'text/html', 'image/gif', 'image/webp', 'constructor', ''])(
    'ignores %s',
    (contentType) => {
      expect(
        businessPartnerPortalMailboxAttachmentMimetype(attachment({ contentType })),
      ).toBeNull();
    },
  );

  it.each(['image/png', 'image/jpeg'])(
    'ignores an inline %s attachment (a signature logo)',
    (contentType) => {
      expect(
        businessPartnerPortalMailboxAttachmentMimetype(attachment({ contentType, isInline: true })),
      ).toBeNull();
    },
  );

  it('accepts an inline PDF: Apple Mail declares a real invoice as inline', () => {
    expect(
      businessPartnerPortalMailboxAttachmentMimetype(
        attachment({ contentType: 'application/pdf', isInline: true }),
      ),
    ).toBe('application/pdf');
  });

  it.each([
    ['invoice.pdf', 'application/pdf'],
    ['INVOICE.PDF', 'application/pdf'],
    ['scan.jpg', 'image/jpeg'],
    ['scan.JPEG', 'image/jpeg'],
    ['scan.png', 'image/png'],
  ])('derives the type of an octet-stream attachment named %s', (name, expected) => {
    expect(
      businessPartnerPortalMailboxAttachmentMimetype(
        attachment({ name, contentType: ' Application/Octet-Stream; x=y ' }),
      ),
    ).toBe(expected);
  });

  it.each(['data.zip', 'noextension', 'doc.pdf.exe', ''])(
    'ignores an octet-stream attachment named "%s"',
    (name) => {
      expect(
        businessPartnerPortalMailboxAttachmentMimetype(
          attachment({ name, contentType: 'application/octet-stream' }),
        ),
      ).toBeNull();
    },
  );

  it('applies the inline-image rule to the derived type too', () => {
    expect(
      businessPartnerPortalMailboxAttachmentMimetype(
        attachment({ name: 'logo.png', contentType: 'application/octet-stream', isInline: true }),
      ),
    ).toBeNull();
    expect(
      businessPartnerPortalMailboxAttachmentMimetype(
        attachment({
          name: 'invoice.pdf',
          contentType: 'application/octet-stream',
          isInline: true,
        }),
      ),
    ).toBe('application/pdf');
  });

  it('does not derive the type from the name when the declared type is a real, rejected one', () => {
    expect(
      businessPartnerPortalMailboxAttachmentMimetype(
        attachment({ name: 'invoice.pdf', contentType: 'application/zip' }),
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
