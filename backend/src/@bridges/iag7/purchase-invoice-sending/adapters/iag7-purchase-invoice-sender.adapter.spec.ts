import { Iag7BtpClient, Iag7BtpClientError, type Iag7BtpInvoiceDto } from '@app/iag7/btp/index.js';
import {
  BusinessPartnerPortalPurchaseInvoiceSendError,
  type BusinessPartnerPortalPurchaseInvoiceSendPayload,
} from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { Test } from '@nestjs/testing';
import { Iag7PurchaseInvoiceSenderAdapter } from './iag7-purchase-invoice-sender.adapter.js';

/**
 * The fixtures are the doc-13 probes 01, 04, 05 and 06 (the QAS probes BTP accepted), expressed as
 * the neutral snapshot the portal hands over and as the `InvoiceDTO` the adapter must produce. What
 * the probes sent and doc-13 marks as not sent (`beginDate`, `endDate`, the probe `pax`) is absent
 * from the expected bodies on purpose.
 */
describe('Iag7PurchaseInvoiceSenderAdapter', () => {
  const client = { sendInvoice: vi.fn() };
  let adapter: Iag7PurchaseInvoiceSenderAdapter;

  const snapshot = (
    overrides: Partial<BusinessPartnerPortalPurchaseInvoiceSendPayload> = {},
  ): BusinessPartnerPortalPurchaseInvoiceSendPayload => ({
    id: 'a1b2c3d4-0000-4000-8000-000000000001',
    supplierInvoiceNumber: 'AURORA-T158-001',
    originalSupplierInvoiceNumber: null,
    invoiceDate: '2026-10-15',
    totalAmount: 110,
    supplierTin: 'B88500376',
    supplierLegalName: 'Maromesa, S.L.U. (Be Casa Rivas Madrid)',
    legalEntityLegalName: 'INTEGRACION AGENCIAS DE VIAJES, S.A.',
    legalEntityTin: 'A84523505',
    supplier: { externalId: null },
    legalEntity: { externalId: null, addressLine1: 'C. del Dr. Esquerdo, 136', city: 'MADRID' },
    positions: [
      {
        quantity: 1,
        description: 'PRUEBA AURORA T-158 - NO CONTABILIZAR',
        positionTotal: 100,
        customValues: { locator: 'AURORA-T158-LOC' },
        taxes: [{ percentage: 10, amount: 10, isWithholding: false }],
      },
    ],
    taxBreakdowns: [{ percentage: 10, base: 100, amount: 10, isWithholding: false }],
    ...overrides,
  });

  const expectedInvoice = (overrides: Partial<Iag7BtpInvoiceDto> = {}): Iag7BtpInvoiceDto => ({
    internalId: 'a1b2c3d4-0000-4000-8000-000000000001',
    invoiceDate: '2026-10-15T00:00:00.000Z',
    reference: 'AURORA-T158-001',
    supplierNumber: '',
    supplierDocument: 'B88500376',
    supplierName: 'Maromesa, S.L.U. (Be Casa Rivas Madrid)',
    invoiceAmount: 110,
    referenceInvoice: '',
    companyCode: '',
    companyName: 'INTEGRACION AGENCIAS DE VIAJES, S.A.',
    companyDocument: 'A84523505',
    companyAddress: 'C. del Dr. Esquerdo, 136',
    companyCity: 'MADRID',
    invoicePositionDTO: [
      {
        assignment: 'AURORA-T158-LOC',
        quantity: 1,
        netAmount: 100,
        totalAmount: 110,
        description: 'PRUEBA AURORA T-158 - NO CONTABILIZAR',
        text: 'PRUEBA AURORA T-158 - NO CONTABILIZAR',
        pax: '',
        debitCreditIndicator: 'S',
        invoicePositionTaxDTO: [{ taxPercent: 10, amount: 10, netAmount: 100 }],
      },
    ],
    invoiceTaxDTO: [{ taxPercent: 10, amount: 10, netAmount: 100 }],
    ...overrides,
  });

  const sentBody = (): Iag7BtpInvoiceDto => client.sendInvoice.mock.calls[0]![0];

  beforeEach(async () => {
    vi.clearAllMocks();
    client.sendInvoice.mockResolvedValue({ id: 'btp-id-1', messages: [] });

    const moduleRef = await Test.createTestingModule({
      providers: [Iag7PurchaseInvoiceSenderAdapter, { provide: Iag7BtpClient, useValue: client }],
    }).compile();

    adapter = moduleRef.get(Iag7PurchaseInvoiceSenderAdapter);
  });

  describe('probe 01: a basic invoice', () => {
    it('builds the InvoiceDTO of the probe, with no pax and none of the fields doc-13 omits', async () => {
      await adapter.send(snapshot());

      expect(sentBody()).toStrictEqual(expectedInvoice());
    });

    it('sends exactly the keys of the contract: no taxCode, clientId, clientDocument, taxType, rate, taxAmount, validateAmount, glAccount, dates or commissions', async () => {
      await adapter.send(snapshot());

      const body = sentBody();
      const omitted = [
        'taxCode',
        'clientId',
        'clientDocument',
        'taxType',
        'rate',
        'taxAmount',
        'validateAmount',
        'glAccount',
        'beginDate',
        'endDate',
      ];
      for (const key of [...Object.keys(body), ...Object.keys(body.invoicePositionDTO[0]!)]) {
        expect(omitted).not.toContain(key);
      }
      expect(Object.keys(body.invoicePositionDTO[0]!.invoicePositionTaxDTO[0]!).sort()).toEqual([
        'amount',
        'netAmount',
        'taxPercent',
      ]);
    });

    it('returns the BTP id as the acknowledgement', async () => {
      await expect(adapter.send(snapshot())).resolves.toStrictEqual({ externalId: 'btp-id-1' });
    });

    it('keeps the non-error messages of BTP in the acknowledgement', async () => {
      const messages = [{ messageType: 'W', message: 'Check the address' }];
      client.sendInvoice.mockResolvedValue({ id: 'btp-id-1', messages });

      await expect(adapter.send(snapshot())).resolves.toStrictEqual({
        externalId: 'btp-id-1',
        messages,
      });
    });

    it('calls the client once, with the invoice', async () => {
      await adapter.send(snapshot());

      expect(client.sendInvoice).toHaveBeenCalledTimes(1);
    });
  });

  describe('probe 04: VAT plus surcharge on the same line', () => {
    it('sends two entries and a line total that adds both', async () => {
      await adapter.send(
        snapshot({
          totalAmount: 126.2,
          positions: [
            {
              quantity: 1,
              description: 'Hotel',
              positionTotal: 100,
              customValues: {},
              taxes: [
                { percentage: 21, amount: 21, isWithholding: false },
                { percentage: 5.2, amount: 5.2, isWithholding: false },
              ],
            },
          ],
          taxBreakdowns: [],
        }),
      );

      const [line] = sentBody().invoicePositionDTO;
      expect(line!.invoicePositionTaxDTO).toStrictEqual([
        { taxPercent: 21, amount: 21, netAmount: 100 },
        { taxPercent: 5.2, amount: 5.2, netAmount: 100 },
      ]);
      expect(line!.totalAmount).toBe(126.2);
      expect(line!.debitCreditIndicator).toBe('S');
      expect(sentBody().invoiceAmount).toBe(126.2);
    });
  });

  describe('two decimals', () => {
    it('rounds every figure of the body to two decimals, because SAP rejects four', async () => {
      await adapter.send(
        snapshot({
          totalAmount: 121.0049,
          positions: [
            {
              quantity: 1.1251,
              description: 'Hotel',
              positionTotal: 100.0049,
              customValues: {},
              taxes: [
                { percentage: 21.0049, amount: 21.0012, isWithholding: false },
                { percentage: 15.0051, amount: 15.0071, isWithholding: true },
              ],
            },
          ],
          taxBreakdowns: [
            { percentage: 21.0049, base: 100.0049, amount: 21.0012, isWithholding: false },
            { percentage: 15.0051, base: 100.0049, amount: 15.0071, isWithholding: true },
          ],
        }),
      );

      const body = sentBody();
      const taxes = [
        { taxPercent: 21, amount: 21, netAmount: 100 },
        { taxPercent: -15.01, amount: -15.01, netAmount: 100 },
      ];
      expect(body.invoiceAmount).toBe(121);
      expect(body.invoiceTaxDTO).toStrictEqual(taxes);
      expect(body.invoicePositionDTO[0]).toMatchObject({
        quantity: 1.13,
        netAmount: 100,
        totalAmount: 105.99,
        invoicePositionTaxDTO: taxes,
      });
    });
  });

  describe('probe 05: a withholding', () => {
    const withholdingInvoice = (amount: number) =>
      snapshot({
        totalAmount: 106,
        positions: [
          {
            quantity: 1,
            description: 'Service',
            positionTotal: 100,
            customValues: {},
            taxes: [
              { percentage: 21, amount: 21, isWithholding: false },
              { percentage: 15, amount, isWithholding: true },
            ],
          },
        ],
        taxBreakdowns: [
          { percentage: 21, base: 100, amount: 21, isWithholding: false },
          { percentage: 15, base: 100, amount, isWithholding: true },
        ],
      });

    it.each([
      ['stored positive', 15],
      ['stored negative', -15],
    ])('sends it as a negative entry, %s, and reduces the line total', async (_name, amount) => {
      await adapter.send(withholdingInvoice(amount));

      const [line] = sentBody().invoicePositionDTO;
      expect(line!.invoicePositionTaxDTO).toStrictEqual([
        { taxPercent: 21, amount: 21, netAmount: 100 },
        { taxPercent: -15, amount: -15, netAmount: 100 },
      ]);
      expect(line!.totalAmount).toBe(106);
    });

    it('sends the header breakdown row as a negative entry too', async () => {
      await adapter.send(withholdingInvoice(15));

      expect(sentBody().invoiceTaxDTO).toStrictEqual([
        { taxPercent: 21, amount: 21, netAmount: 100 },
        { taxPercent: -15, amount: -15, netAmount: 100 },
      ]);
    });

    it('never sends a negative zero for a zero-rated withholding', async () => {
      await adapter.send(
        snapshot({
          positions: [
            {
              quantity: 1,
              description: 'Service',
              positionTotal: 100,
              customValues: {},
              taxes: [{ percentage: 0, amount: 0, isWithholding: true }],
            },
          ],
        }),
      );

      const [entry] = sentBody().invoicePositionDTO[0]!.invoicePositionTaxDTO;
      expect(Object.is(entry!.taxPercent, -0)).toBe(false);
      expect(Object.is(entry!.amount, -0)).toBe(false);
    });
  });

  describe('probe 06: a credit note', () => {
    const creditNote = () =>
      snapshot({
        originalSupplierInvoiceNumber: 'AURORA-T158-001',
        supplierInvoiceNumber: 'AURORA-T158-006',
        totalAmount: -110,
        positions: [
          {
            quantity: -1,
            description: 'Refund',
            positionTotal: -100,
            customValues: {},
            taxes: [{ percentage: 10, amount: -10, isWithholding: false }],
          },
        ],
        taxBreakdowns: [{ percentage: 10, base: -100, amount: -10, isWithholding: false }],
      });

    it('sends H lines, every amount in absolute value and the original invoice number', async () => {
      await adapter.send(creditNote());

      expect(sentBody()).toMatchObject({
        reference: 'AURORA-T158-006',
        referenceInvoice: 'AURORA-T158-001',
        invoiceAmount: 110,
        invoicePositionDTO: [
          {
            quantity: 1,
            netAmount: 100,
            totalAmount: 110,
            debitCreditIndicator: 'H',
            invoicePositionTaxDTO: [{ taxPercent: 10, amount: 10, netAmount: 100 }],
          },
        ],
        invoiceTaxDTO: [{ taxPercent: 10, amount: 10, netAmount: 100 }],
      });
    });

    it('keeps the withholding sign relative to the line on an H line', async () => {
      await adapter.send(
        snapshot({
          totalAmount: -106,
          positions: [
            {
              quantity: 1,
              description: 'Refund',
              positionTotal: -100,
              customValues: {},
              taxes: [
                { percentage: 21, amount: -21, isWithholding: false },
                { percentage: 15, amount: 15, isWithholding: true },
              ],
            },
          ],
          taxBreakdowns: [],
        }),
      );

      const [line] = sentBody().invoicePositionDTO;
      expect(line!.debitCreditIndicator).toBe('H');
      expect(line!.invoicePositionTaxDTO).toStrictEqual([
        { taxPercent: 21, amount: 21, netAmount: 100 },
        { taxPercent: -15, amount: -15, netAmount: 100 },
      ]);
      expect(line!.totalAmount).toBe(106);
    });

    it('treats a zero line as a charge', async () => {
      await adapter.send(
        snapshot({
          positions: [
            { quantity: 1, description: 'Free', positionTotal: 0, customValues: {}, taxes: [] },
          ],
        }),
      );

      expect(sentBody().invoicePositionDTO[0]!.debitCreditIndicator).toBe('S');
    });
  });

  describe('supplier, legal entity and texts', () => {
    it('carries the consolidated supplier of the snapshot: external id, tax id and name', async () => {
      await adapter.send(
        snapshot({
          supplierTin: 'ESB11111111',
          supplierLegalName: 'Proveedor Español, S.L.',
          supplier: { externalId: 'SAP-SUPPLIER-77' },
        }),
      );

      expect(sentBody()).toMatchObject({
        supplierNumber: 'SAP-SUPPLIER-77',
        supplierDocument: 'ESB11111111',
        supplierName: 'Proveedor Español, S.L.',
      });
    });

    it('carries the legal entity external id as the company code', async () => {
      await adapter.send(
        snapshot({
          legalEntity: { externalId: 'LE-EXT', addressLine1: 'Calle 1', city: 'SEVILLA' },
        }),
      );

      expect(sentBody()).toMatchObject({
        companyCode: 'LE-EXT',
        companyAddress: 'Calle 1',
        companyCity: 'SEVILLA',
      });
    });

    it('sends an empty string for every text without value', async () => {
      await adapter.send(
        snapshot({
          originalSupplierInvoiceNumber: null,
          supplierTin: null,
          supplierLegalName: null,
          legalEntityLegalName: null,
          legalEntityTin: null,
          supplier: { externalId: null },
          legalEntity: { externalId: null, addressLine1: null, city: null },
        }),
      );

      expect(sentBody()).toMatchObject({
        supplierNumber: '',
        supplierDocument: '',
        supplierName: '',
        referenceInvoice: '',
        companyCode: '',
        companyName: '',
        companyDocument: '',
        companyAddress: '',
        companyCity: '',
      });
    });

    it.each([
      ['has no locator value', {}, ''],
      ['has a null locator value', { locator: null }, ''],
      ['has a locator value', { locator: 'LOC-9' }, 'LOC-9'],
    ])('sends the assignment of a line that %s', async (_name, customValues, expected) => {
      const base = snapshot();
      await adapter.send(snapshot({ positions: [{ ...base.positions[0]!, customValues }] }));

      expect(sentBody().invoicePositionDTO[0]!.assignment).toBe(expected);
    });

    it('reads the assignment from the locator key only', async () => {
      const base = snapshot();
      await adapter.send(
        snapshot({
          positions: [{ ...base.positions[0]!, customValues: { passenger: 'ANA', other: 'x' } }],
        }),
      );

      const [line] = sentBody().invoicePositionDTO;
      expect(line!.assignment).toBe('');
      expect(line!.pax).toBe('');
    });
  });

  describe('dates', () => {
    it.each([
      ['2026-10-15', '2026-10-15T00:00:00.000Z'],
      ['2026-01-01', '2026-01-01T00:00:00.000Z'],
      ['2026-12-31', '2026-12-31T00:00:00.000Z'],
    ])(
      'sends %s as the UTC instant at midnight %s, with no time-zone shift',
      async (date, expected) => {
        await adapter.send(snapshot({ invoiceDate: date }));

        expect(sentBody().invoiceDate).toBe(expected);
      },
    );
  });

  describe('failures of the client', () => {
    it('translates a transport failure keeping kind, status and messages, and it stays retryable', async () => {
      client.sendInvoice.mockRejectedValue(
        new Iag7BtpClientError('BTP invoice request failed with HTTP 503', {
          kind: 'TRANSPORT',
          httpStatus: 503,
        }),
      );

      const failure = await adapter.send(snapshot()).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(BusinessPartnerPortalPurchaseInvoiceSendError);
      expect(failure).toMatchObject({
        kind: 'TRANSPORT',
        httpStatus: 503,
        isRetryable: true,
        message: 'BTP invoice request failed with HTTP 503',
      });
    });

    it('translates a rejection keeping the messages, and it is not retryable', async () => {
      const messages = [{ messageType: 'E' as const, message: 'Supplier does not exist' }];
      client.sendInvoice.mockRejectedValue(
        new Iag7BtpClientError('BTP invoice request failed with HTTP 200', {
          kind: 'REJECTED',
          httpStatus: 200,
          messages,
        }),
      );

      const failure = await adapter.send(snapshot()).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(BusinessPartnerPortalPurchaseInvoiceSendError);
      expect(failure).toMatchObject({
        kind: 'REJECTED',
        httpStatus: 200,
        isRetryable: false,
        messages,
      });
    });

    it('lets an error that is not a client failure through untouched', async () => {
      const failure = new TypeError('a bug');
      client.sendInvoice.mockRejectedValue(failure);

      await expect(adapter.send(snapshot())).rejects.toBe(failure);
    });
  });
});
