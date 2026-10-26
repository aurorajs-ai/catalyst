import { businessPartnerPortalBuildAttachmentContentDisposition } from './business-partner-portal-build-attachment-content-disposition.function.js';

describe('businessPartnerPortalBuildAttachmentContentDisposition', () => {
  it('builds an attachment with the plain name and its encoded twin', () => {
    expect(businessPartnerPortalBuildAttachmentContentDisposition('invoice 1.pdf')).toBe(
      `attachment; filename="invoice 1.pdf"; filename*=UTF-8''invoice%201.pdf`,
    );
  });

  it('cannot be used to inject a header: CR, LF, quotes and backslashes never reach the value', () => {
    const value = businessPartnerPortalBuildAttachmentContentDisposition(
      'a"b\\c\r\nSet-Cookie: x=1.pdf',
    );

    expect(value).not.toMatch(/[\r\n]/);
    expect(value.split('"')).toHaveLength(3);
    expect(value).not.toContain('\\');
  });

  it('keeps the real name of a non-ASCII file in the encoded parameter and an ASCII fallback', () => {
    const value = businessPartnerPortalBuildAttachmentContentDisposition('factura ñandú.pdf');

    expect(value).toContain(`filename*=UTF-8''factura%20%C3%B1and%C3%BA.pdf`);
    expect(value).toContain('filename="factura _and_.pdf"');
    expect(value).toMatch(/^[\x20-\x7e]+$/);
  });

  it('falls back to a fixed name when nothing usable is left', () => {
    expect(businessPartnerPortalBuildAttachmentContentDisposition('\r\n')).toContain(
      'filename="document"',
    );
  });
});
