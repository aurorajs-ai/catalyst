// Pure function test: the anti-corruption layer between the raw SAP OData record and the portal.
import { UnprocessableEntityException } from '@nestjs/common';
import { parseSapSupplier } from './business-partner-portal-sap-supplier.parser.js';

const address = (overrides: Record<string, unknown> = {}, usages: string[] = ['XXDEFAULT']) => ({
  AddressID: '28600',
  StreetName: 'Calle Mayor',
  HouseNumber: '12',
  CityName: 'Madrid',
  PostalCode: '28001',
  Country: 'ES',
  to_AddressUsage: { results: usages.map((AddressUsage) => ({ AddressUsage })) },
  ...overrides,
});

const raw = (overrides: Record<string, unknown> = {}) => ({
  BusinessPartner: '1000667',
  Supplier: '1000667',
  BusinessPartnerFullName: ' GLOBE 4 MEET, SLU',
  BusinessPartnerIsBlocked: false,
  IsMarkedForArchiving: false,
  to_BusinessPartnerTax: { results: [{ BPTaxType: 'ES1', BPTaxNumber: 'B12345678' }] },
  to_BusinessPartnerAddress: { results: [address()] },
  to_Supplier: { to_SupplierCompany: { results: [{ CompanyCode: 'I001' }] } },
  ...overrides,
});

describe('parseSapSupplier', () => {
  it('returns null for a business partner that is not a supplier', () => {
    expect(parseSapSupplier(raw({ Supplier: '' }))).toBeNull();
    expect(parseSapSupplier(raw({ Supplier: null }))).toBeNull();
    expect(parseSapSupplier(raw({ Supplier: undefined }))).toBeNull();
  });

  it('does not require the expands of a record that is ignored', () => {
    const notSupplier = raw({
      Supplier: '',
      to_BusinessPartnerTax: { __deferred: { uri: 'x' } },
    });
    expect(parseSapSupplier(notSupplier)).toBeNull();
  });

  it('rejects a payload that is not an object or lacks the BusinessPartner key', () => {
    expect(() => parseSapSupplier(null)).toThrow(UnprocessableEntityException);
    expect(() => parseSapSupplier('x')).toThrow(UnprocessableEntityException);
    expect(() => parseSapSupplier(raw({ BusinessPartner: ' ' }))).toThrow(
      UnprocessableEntityException,
    );
  });

  it('trims the name that SAP sends with a leading space', () => {
    expect(parseSapSupplier(raw())?.name).toBe('GLOBE 4 MEET, SLU');
  });

  it('fails when the supplier has no name instead of inventing one', () => {
    expect(() => parseSapSupplier(raw({ BusinessPartnerFullName: '  ' }))).toThrow(/name/i);
  });

  it.each([
    [{ BusinessPartnerIsBlocked: true }, false],
    [{ IsMarkedForArchiving: true }, false],
    [{ BusinessPartnerIsBlocked: true, IsMarkedForArchiving: true }, false],
    [{}, true],
  ])('derives isActive from the block and archive flags %j', (flags, expected) => {
    expect(parseSapSupplier(raw(flags))?.isActive).toBe(expected);
  });

  describe('tin', () => {
    const taxes = (...pairs: [string, string][]) => ({
      to_BusinessPartnerTax: {
        results: pairs.map(([BPTaxType, BPTaxNumber]) => ({ BPTaxType, BPTaxNumber })),
      },
    });

    it('takes the single number', () => {
      expect(parseSapSupplier(raw(taxes(['ES1', 'B1'])))?.tin).toBe('B1');
    });

    it('prefers ES1 over ES0 whatever the order', () => {
      expect(parseSapSupplier(raw(taxes(['ES0', 'A0'], ['ES1', 'A1'])))?.tin).toBe('A1');
    });

    it('prefers ES1 over a foreign type', () => {
      expect(parseSapSupplier(raw(taxes(['DE1', 'DE9'], ['ES1', 'B1'])))?.tin).toBe('B1');
    });

    it('prefers ES0 over other types when there is no ES1', () => {
      expect(parseSapSupplier(raw(taxes(['FR1', 'F1'], ['ES0', 'B0'])))?.tin).toBe('B0');
    });

    it('then takes the first type that ends in 0', () => {
      expect(parseSapSupplier(raw(taxes(['FR1', 'F1'], ['FR0', 'F0'])))?.tin).toBe('F0');
    });

    it('then takes the first of any type', () => {
      expect(parseSapSupplier(raw(taxes(['DE1', 'D1'], ['FR2', 'F2'])))?.tin).toBe('D1');
    });

    it('is null when the supplier has no tax number', () => {
      expect(parseSapSupplier(raw(taxes()))?.tin).toBeNull();
      expect(parseSapSupplier(raw(taxes(['ES1', ' '])))?.tin).toBeNull();
    });

    it('trims the number', () => {
      expect(parseSapSupplier(raw(taxes(['ES1', ' B1 '])))?.tin).toBe('B1');
    });
  });

  describe('company codes', () => {
    it('lists the company codes of the supplier without duplicates', () => {
      const supplier = raw({
        to_Supplier: {
          to_SupplierCompany: {
            results: [{ CompanyCode: 'I001' }, { CompanyCode: 'I002' }, { CompanyCode: 'I001' }],
          },
        },
      });
      expect(parseSapSupplier(supplier)?.companyCodes).toEqual(['I001', 'I002']);
    });
  });

  describe('default address', () => {
    it('picks only the address used as XXDEFAULT', () => {
      const supplier = raw({
        to_BusinessPartnerAddress: {
          results: [
            address({ AddressID: '1', CityName: 'Other' }, ['XXDEFAULT_X', 'INVOICE']),
            address({ AddressID: '2' }, ['INVOICE', 'XXDEFAULT']),
          ],
        },
      });
      expect(parseSapSupplier(supplier)?.defaultAddress).toEqual({
        addressId: '2',
        street: 'Calle Mayor',
        houseNumber: '12',
        city: 'Madrid',
        postalCode: '28001',
        country: 'ES',
      });
    });

    it('is null when no address is the default', () => {
      const supplier = raw({
        to_BusinessPartnerAddress: { results: [address({}, ['INVOICE'])] },
      });
      expect(parseSapSupplier(supplier)?.defaultAddress).toBeNull();
    });

    it('turns empty strings into null', () => {
      const supplier = raw({
        to_BusinessPartnerAddress: {
          results: [address({ HouseNumber: '', PostalCode: ' ', StreetName: '' })],
        },
      });
      expect(parseSapSupplier(supplier)?.defaultAddress).toMatchObject({
        street: null,
        houseNumber: null,
        postalCode: null,
      });
    });
  });

  describe('missing expands fail visibly', () => {
    const deferred = { __deferred: { uri: 'https://sap/x' } };

    it.each([
      ['to_BusinessPartnerTax', { to_BusinessPartnerTax: deferred }],
      ['to_BusinessPartnerAddress', { to_BusinessPartnerAddress: deferred }],
      ['to_Supplier', { to_Supplier: deferred }],
      ['to_Supplier/to_SupplierCompany', { to_Supplier: { to_SupplierCompany: deferred } }],
      [
        'to_BusinessPartnerAddress/to_AddressUsage',
        { to_BusinessPartnerAddress: { results: [address({ to_AddressUsage: deferred })] } },
      ],
    ])('names the %s expand and the sap-pull-source expand field', (name, override) => {
      let message = '';
      try {
        parseSapSupplier(raw(override));
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).toContain(name);
      expect(message).toContain('expand');
      expect(message).toContain('sap-pull-source');
    });
  });
});
