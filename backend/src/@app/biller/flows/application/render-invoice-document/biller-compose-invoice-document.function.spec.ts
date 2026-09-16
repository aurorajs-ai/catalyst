import {
  BillerCustomer,
  BillerDevice,
  BillerInvoice,
  BillerInvoiceLine,
  BillerTransit,
} from '@api/graphql';

import { billerComposeInvoiceDocument } from './biller-compose-invoice-document.function';

function buildInput(overrides: {
  devices?: Partial<BillerDevice>[];
  transits?: Record<string, unknown>[];
  services?: Record<string, unknown>[];
}) {
  const customer = {
    id: 'customer-1',
    code: 'C-1',
    name: 'Pablo',
    surname: 'Virseda Benito',
    taxId: '51103455P',
    address: 'Playa de Bolnuevo, 38, 1 A A',
    postalCode: '28042',
    city: 'Madrid',
    iban: 'ES1234567890123456007491',
  } as BillerCustomer;

  const invoice = {
    id: 'invoice-1',
    customerId: 'customer-1',
    number: 'CI0012081237-0725',
    issuedAt: '2025-07-31',
    periodStart: '2025-07-01',
    periodEnd: '2025-07-31',
    dueDate: '2025-08-07',
    netTotal: '19.96',
    taxTotal: '4.19',
    grossTotal: '24.15',
    toRefund: false,
  } as BillerInvoice;

  const lines = [
    {
      id: 'line-1',
      concept: 'Cuota de Servicio',
      deviceCount: 1,
      netAmount: '15.00',
      taxRate: '0.21',
      sort: 1,
    },
    {
      id: 'line-2',
      concept: 'Peajes Autopistas',
      deviceCount: 1,
      netAmount: '4.96',
      taxRate: '0.21',
      sort: 2,
    },
  ] as BillerInvoiceLine[];

  return {
    invoice,
    customer,
    lines,
    devices: (overrides.devices ?? []) as BillerDevice[],
    transits: (overrides.transits ?? []) as unknown as BillerTransit[],
    services: (overrides.services ?? []) as never[],
  };
}

describe('billerComposeInvoiceDocument', () => {
  it('produces a single page (no pageBreak) when the period has no detail activity', () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    const hasPageBreak = JSON.stringify(document.content).includes('pageBreak');
    expect(hasPageBreak).toBe(false);
  });

  it('produces a second page when a device has activity in the period', () => {
    const document = billerComposeInvoiceDocument(
      buildInput({
        devices: [{ id: 'd1', serialNumber: 'PAN-1', code: 'A1' }],
        transits: [
          {
            id: 't1',
            deviceId: 'd1',
            occurredAt: '2025-07-10T15:05:00.000Z',
            netAmount: '4.96',
            discountAmount: '0.00',
          },
        ],
      }),
    );

    const pageBreakCount = (JSON.stringify(document.content).match(/pageBreak/g) ?? []).length;
    expect(pageBreakCount).toBe(1);
  });

  it("registers the logo asset under the header's image name", () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    expect(document.images).toMatchObject({ logo: 'pdf/bipdrive-logo.jpg' });
  });

  it('wires the page header and footer builders', () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    expect(typeof document.header).toBe('function');
    expect(typeof document.footer).toBe('function');
  });
});
