import {
  BillerCustomer,
  BillerDevice,
  BillerInvoice,
  BillerInvoiceLine,
  BillerTransit,
} from '@api/graphql';
import { PdfContentNode } from '@aurora/modules/pdf';

import { billerBuildPageFooter, billerBuildPageHeader } from './biller-build-page-header-footer.function';
import { billerComposeInvoiceDocument } from './biller-compose-invoice-document.function';

// Counts EXPLICIT `pageBreak: 'before'` marker nodes at the top level of `document.content` —
// checking the typed field directly, not grepping the whole node tree as a JSON string (a string
// search cannot tell whether the match is the marker itself, on what node, or with what value).
// This is NOT a page count: pdfmake can still overflow onto extra pages with no explicit marker at
// all. The real, rendered page count is asserted end-to-end in
// `test/acceptance/biller/biller-render-invoice-document.e2e-spec.ts`, the one place in this change
// allowed to render through the `pdfmake` adapter (the `biller` bounded context itself may not —
// design D2, `pdf-isolation.spec.ts`).
function countPageBreakMarkers(content: PdfContentNode[]): number {
  return content.filter((node) => node.pageBreak === 'before').length;
}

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

  // `periodStart`/`periodEnd`/`issuedAt`/`dueDate` are `timestamp(mode:'string',
  // withTimezone:true)` columns; Postgres returns them as `YYYY-MM-DD HH:mm:ss+00`, never as a
  // bare calendar date — this fixture mirrors that shape.
  const invoice = {
    id: 'invoice-1',
    customerId: 'customer-1',
    number: 'CI0012081237-0725',
    issuedAt: '2025-07-31 00:00:00+00',
    periodStart: '2025-07-01 00:00:00+00',
    periodEnd: '2025-07-31 00:00:00+00',
    dueDate: '2025-08-07 00:00:00+00',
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
  it('emits no pageBreak marker when the period has no detail activity', () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    expect(countPageBreakMarkers(document.content)).toBe(0);
  });

  it('emits exactly one pageBreak marker when a device has activity in the period', () => {
    const document = billerComposeInvoiceDocument(
      buildInput({
        devices: [{ id: 'd1', serialNumber: 'PAN-1', code: 'A1' }],
        transits: [
          {
            id: 't1',
            deviceId: 'd1',
            occurredAt: '2025-07-10 15:05:00+00',
            netAmount: '4.96',
            discountAmount: '0.00',
          },
        ],
      }),
    );

    expect(countPageBreakMarkers(document.content)).toBe(1);
  });

  it("registers the logo asset under the header's image name", () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    expect(document.images).toMatchObject({ logo: 'pdf/bipdrive-logo.jpg' });
  });

  it('wires the SAME page header/footer builders the document actually uses on every page', () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    // Identity, not `typeof === 'function'`: a no-op function of the right shape would have passed
    // the old assertion while printing no logo, no `Pág. N / M` and no legal footer at all.
    expect(document.header).toBe(billerBuildPageHeader);
    expect(document.footer).toBe(billerBuildPageFooter);

    // And what invoking the wired builders actually PRODUCES, not just that they are callable.
    const headerOutput = document.header!({ currentPage: 1, pageCount: 2 });
    expect(JSON.stringify(headerOutput)).toContain('"image":"logo"');
    expect(JSON.stringify(headerOutput)).toContain('Pág. 1 / 2');

    const footerOutput = document.footer!({ currentPage: 1, pageCount: 2 });
    expect(JSON.stringify(footerOutput)).toContain('Bip&Drive, E.D.E., S.A.');
  });

  it('reserves page margins wide enough for the header and footer builders', () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    expect(document.pageMargins).toBeDefined();
    const [, top, , bottom] = document.pageMargins!;
    expect(top).toBeGreaterThan(40);
    expect(bottom).toBeGreaterThan(40);
  });

  it('resolves the sectionTitle style every section title node references, with a size above body text', () => {
    const document = billerComposeInvoiceDocument(buildInput({}));

    const sectionTitleNodes = document.content.filter(
      (node) => (node as { style?: unknown }).style === 'sectionTitle',
    );
    expect(sectionTitleNodes.length).toBeGreaterThan(0);

    const sectionTitleStyle = document.styles?.sectionTitle as { fontSize?: number } | undefined;
    expect(sectionTitleStyle).toBeDefined();
    // pdfmake's own default body size is 12pt (unset here, so it applies) — the style must exceed
    // it, or the "mayor cuerpo" (larger body) requirement from PRD 4b.1 silently stops holding.
    expect(sectionTitleStyle!.fontSize).toBeGreaterThan(12);
  });
});
