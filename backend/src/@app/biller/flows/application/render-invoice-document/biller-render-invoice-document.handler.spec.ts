import { NotFoundException } from '@nestjs/common';

import { BillerRenderInvoiceDocumentHandler } from './biller-render-invoice-document.handler';

describe('BillerRenderInvoiceDocumentHandler', () => {
  let readDataService: { readInvoice: jest.Mock; readDetail: jest.Mock };
  let pdfRenderer: { render: jest.Mock };
  let handler: BillerRenderInvoiceDocumentHandler;

  const invoice = {
    id: 'invoice-1',
    customerId: 'customer-1',
    number: 'CI0012081237-0725',
    period: '202507',
    issuedAt: '2025-07-31 00:00:00+00',
    periodStart: '2025-07-01 00:00:00+00',
    periodEnd: '2025-07-31 00:00:00+00',
    dueDate: '2025-08-07 00:00:00+00',
    netTotal: '19.96',
    taxTotal: '4.19',
    grossTotal: '24.15',
    customer: { id: 'customer-1', name: 'Pablo', surname: 'Virseda' },
    lines: [
      {
        id: 'line-1',
        concept: 'Cuota de Servicio',
        deviceCount: 1,
        netAmount: '19.96',
        taxRate: '0.21',
        sort: 1,
      },
    ],
  };

  beforeEach(() => {
    readDataService = {
      readInvoice: jest.fn().mockResolvedValue(invoice),
      readDetail: jest.fn().mockResolvedValue({ devices: [], transits: [], services: [] }),
    };
    pdfRenderer = { render: jest.fn().mockResolvedValue(Buffer.from('%PDF-fake')) };

    handler = new BillerRenderInvoiceDocumentHandler(
      readDataService as never,
      pdfRenderer as never,
    );
  });

  it('reads the invoice, reads the detail for its customer/period, and renders through the port', async () => {
    const result = await handler.main('invoice-1');

    expect(readDataService.readInvoice).toHaveBeenCalledWith('invoice-1', undefined);
    expect(readDataService.readDetail).toHaveBeenCalledWith('customer-1', '202507', undefined);
    expect(pdfRenderer.render).toHaveBeenCalledTimes(1);
    expect(result.buffer).toEqual(Buffer.from('%PDF-fake'));
  });

  it('derives the filename from the invoice number', async () => {
    const result = await handler.main('invoice-1');

    expect(result.filename).toBe('CI0012081237-0725.pdf');
  });

  it('propagates a not-found for an unknown invoice without reading the detail or rendering', async () => {
    readDataService.readInvoice.mockRejectedValue(new NotFoundException());

    await expect(handler.main('missing')).rejects.toBeInstanceOf(NotFoundException);
    expect(readDataService.readDetail).not.toHaveBeenCalled();
    expect(pdfRenderer.render).not.toHaveBeenCalled();
  });
});
