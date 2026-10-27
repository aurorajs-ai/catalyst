import { ParseUUIDPipe, RequestMethod, StreamableFile } from '@nestjs/common';
import { BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderController as Controller } from './business-partner-portal-download-supplier-document-purchase-invoice-header.controller.js';

describe('BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderController', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const handler = { main: vi.fn() };

  it('is protected by its own download permission, not the generic get one', () => {
    expect(Reflect.getMetadata('permissions', Controller)).toEqual([
      'businessPartnerPortal.purchaseInvoiceHeader.downloadSupplierDocument',
    ]);
  });

  it('is a GET route with the invoice id as a path parameter', () => {
    expect(Reflect.getMetadata('path', Controller)).toBe(
      'business-partner-portal/purchase-invoice-header/download-supplier-document',
    );
    expect(Reflect.getMetadata('path', Controller.prototype.main)).toBe(':id');
    expect(Reflect.getMetadata('method', Controller.prototype.main)).toBe(RequestMethod.GET);
  });

  it('validates the id as a UUID before the handler runs', () => {
    const args = Reflect.getMetadata('__routeArguments__', Controller, 'main') as Record<
      string,
      { data: string; pipes: unknown[] }
    >;
    const idArg = Object.values(args).find((arg) => arg.data === 'id');

    expect(idArg?.pipes).toContain(ParseUUIDPipe);
  });

  it('declares the two security headers of the private file route', () => {
    const headers = Reflect.getMetadata('__headers__', Controller.prototype.main) as {
      name: string;
      value: string;
    }[];

    expect(headers).toEqual(
      expect.arrayContaining([
        { name: 'Content-Security-Policy', value: "script-src 'none'" },
        { name: 'X-Content-Type-Options', value: 'nosniff' },
      ]),
    );
  });

  it('streams the bytes with the real mimetype and a safe attachment disposition', async () => {
    handler.main.mockResolvedValue({
      content: Buffer.from('%PDF'),
      mimetype: 'application/pdf',
      originFilename: 'a"b\r\n.pdf',
    });
    const controller = new Controller(handler as never);

    const result = await controller.main(INVOICE_ID);
    const headers = result.getHeaders();

    expect(result).toBeInstanceOf(StreamableFile);
    expect(handler.main).toHaveBeenCalledWith(INVOICE_ID);
    expect(headers.type).toBe('application/pdf');
    expect(headers.disposition).toMatch(/^attachment; filename="/);
    expect(headers.disposition).not.toMatch(/[\r\n]/);
    expect(headers.length).toBe(4);
  });
});
