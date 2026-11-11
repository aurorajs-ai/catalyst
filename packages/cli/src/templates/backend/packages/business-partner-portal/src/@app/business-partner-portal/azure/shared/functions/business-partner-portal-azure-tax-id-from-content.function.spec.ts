import { businessPartnerPortalAzureTaxIdFromContent } from './business-partner-portal-azure-tax-id-from-content.function.js';

describe('businessPartnerPortalAzureTaxIdFromContent', () => {
  it.each([
    ['a label glued to the value', 'Pie: C.I.F.B82597345 - Paseo Reina Cristina', 'B82597345'],
    ['a label with a colon and a separator inside', 'CIF: B-82597345', 'B82597345'],
    ['a label separated by a space', 'NIF B82597345', 'B82597345'],
    ['a NIF', 'NIF: 12345678Z', '12345678Z'],
    ['a NIE', 'NIE X-1234567-L', 'X1234567L'],
    ['dots between the digits', 'CIF B.82.597.345', 'B82597345'],
  ])('recognizes %s', (_label, content, expected) => {
    expect(businessPartnerPortalAzureTaxIdFromContent(content, [null])).toBe(expected);
  });

  it('does not absorb the letters of a glued label into the candidate', () => {
    // «C.I.F.» ends in F and «N.I.F.» in F: neither is a CIF letter followed by 7 digits.
    expect(businessPartnerPortalAzureTaxIdFromContent('N.I.F.A12345674', [null])).toBe('A12345674');
  });

  it('counts the same id printed twice as one candidate', () => {
    expect(
      businessPartnerPortalAzureTaxIdFromContent('CIF B82597345 ... C.I.F. B-82597345', [null]),
    ).toBe('B82597345');
  });

  it('discards the customer id, also when it is printed with the ES prefix', () => {
    const content = 'Cliente CIF: A84523505 Proveedor C.I.F.B82597345';

    expect(businessPartnerPortalAzureTaxIdFromContent(content, [null, 'A84523505'])).toBe(
      'B82597345',
    );
    expect(businessPartnerPortalAzureTaxIdFromContent(content, [null, 'ESA84523505'])).toBe(
      'B82597345',
    );
    expect(
      businessPartnerPortalAzureTaxIdFromContent('Cliente ESA84523505', [null, 'A84523505']),
    ).toBeNull();
  });

  it('drops the ES prefix printed before the supplier id', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent('ESB82597345', [null])).toBe('B82597345');
  });

  it('ignores an id glued on the left to a reference', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent('REF XB82597345', [null])).toBeNull();
  });

  it('ignores an id followed by one more digit', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent('B825973451', [null])).toBeNull();
  });

  it('returns null when the text has no tax id', () => {
    expect(
      businessPartnerPortalAzureTaxIdFromContent('Factura 2026/0001 total 100,00', [null]),
    ).toBeNull();
  });

  it('returns null when two different candidates remain', () => {
    expect(
      businessPartnerPortalAzureTaxIdFromContent('CIF B82597345 y CIF A12345674', [null]),
    ).toBeNull();
  });

  it('returns null for an empty or missing text', () => {
    expect(businessPartnerPortalAzureTaxIdFromContent(undefined, [null])).toBeNull();
    expect(businessPartnerPortalAzureTaxIdFromContent('', [null])).toBeNull();
  });

  describe('discarded ids', () => {
    // Real text of invoice 2026/000312: the legal entity's CIF and the supplier's, ES-prefixed.
    const incident = 'Español S.A.\nA84523505\nESA28047884\nC/ VILLAMARÍ Nº 110';

    it('discards the legal entity tin so the supplier is the only candidate left', () => {
      expect(businessPartnerPortalAzureTaxIdFromContent(incident, [null, 'A84523505'])).toBe(
        'A28047884',
      );
    });

    it.each([
      ['plain', 'A84523505'],
      ['ES-prefixed', 'ESA84523505'],
    ])('discards a %s id regardless of the prefix printed in the text', (_label, discarded) => {
      expect(businessPartnerPortalAzureTaxIdFromContent(incident, [discarded])).toBe('A28047884');
      expect(
        businessPartnerPortalAzureTaxIdFromContent(
          incident.replace('\nA84523505', '\nESA84523505'),
          [discarded],
        ),
      ).toBe('A28047884');
    });

    it('discards both the customer id and the legal entity tin', () => {
      expect(
        businessPartnerPortalAzureTaxIdFromContent('A84523505 B82597345 A28047884', [
          'B82597345',
          'A84523505',
        ]),
      ).toBe('A28047884');
    });

    it('returns null when nothing is discarded and two candidates remain', () => {
      expect(businessPartnerPortalAzureTaxIdFromContent(incident, [null, null])).toBeNull();
    });
  });
});
