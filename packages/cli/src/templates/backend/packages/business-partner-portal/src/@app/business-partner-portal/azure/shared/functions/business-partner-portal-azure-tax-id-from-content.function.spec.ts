import { businessPartnerPortalAzureTaxIdFromContent } from './business-partner-portal-azure-tax-id-from-content.function.js';

describe('businessPartnerPortalAzureTaxIdFromContent', () => {
  it.each([
    ['a label glued to the value', 'Pie: C.I.F.B70000039 - Calle Ejemplo', 'B70000039'],
    ['a label with a colon and a separator inside', 'CIF: B-70000039', 'B70000039'],
    ['a label separated by a space', 'NIF B70000039', 'B70000039'],
    ['a NIF', 'NIF: 12345678Z', '12345678Z'],
    ['a NIE', 'NIE X-1234567-L', 'X1234567L'],
    ['dots between the digits', 'CIF B.70.000.039', 'B70000039'],
  ])('recognizes %s', (_label, content, expected) => {
    expect(businessPartnerPortalAzureTaxIdFromContent(content, null)).toBe(expected);
  });

  it('does not absorb the letters of a glued label into the candidate', () => {
    // «C.I.F.» ends in F and «N.I.F.» in F: neither is a CIF letter followed by 7 digits.
    expect(businessPartnerPortalAzureTaxIdFromContent('N.I.F.A12345674', null)).toBe('A12345674');
  });

  it('counts the same id printed twice as one candidate', () => {
    expect(
      businessPartnerPortalAzureTaxIdFromContent('CIF B70000039 ... C.I.F. B-70000039', null),
    ).toBe('B70000039');
  });

  it('discards the customer id, also when it is printed with the ES prefix', () => {
    const content = 'Cliente CIF: A70000021 Proveedor C.I.F.B70000039';

    expect(businessPartnerPortalAzureTaxIdFromContent(content, 'A70000021')).toBe('B70000039');
    expect(businessPartnerPortalAzureTaxIdFromContent(content, 'ESA70000021')).toBe('B70000039');
    expect(
      businessPartnerPortalAzureTaxIdFromContent('Cliente ESA70000021', 'A70000021'),
    ).toBeNull();
  });

  it('drops the ES prefix printed before the supplier id', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent('ESB70000039', null)).toBe('B70000039');
  });

  it('ignores an id glued on the left to a reference', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent('REF XB70000039', null)).toBeNull();
  });

  it('ignores an id followed by one more digit', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent('B700000391', null)).toBeNull();
  });

  it('returns null when the text has no tax id', () => {
    expect(
      businessPartnerPortalAzureTaxIdFromContent('Factura 2026/0001 total 100,00', null),
    ).toBeNull();
  });

  it('returns null when two different candidates remain', () => {
    expect(
      businessPartnerPortalAzureTaxIdFromContent('CIF B70000039 y CIF A12345674', null),
    ).toBeNull();
  });

  it('returns null for an empty or missing text', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent(undefined, null)).toBeNull();
    expect(businessPartnerPortalAzureTaxIdFromContent('', null)).toBeNull();
  });
});
