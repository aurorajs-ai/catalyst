import { BillerCustomer, BillerInvoiceLine } from '@api/graphql';
import { PdfRendererService } from '@aurora/modules/pdf';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

import { billerComposeInvoiceDocument } from './biller-compose-invoice-document.function';
import { BillerReadInvoiceDocumentDataService } from './biller-read-invoice-document-data.service';

export interface BillerInvoiceDocumentResult {
  filename: string;
  buffer: Buffer;
}

/**
 * The composite handler behind the download endpoint (design D3): reads the invoice (page one),
 * re-reads the detail for its customer and period (pages two and after), composes the document
 * definition, and renders it through the PDF port. Nothing here is persisted — the buffer is
 * returned to the transport, never written to disk.
 */
@Injectable()
export class BillerRenderInvoiceDocumentHandler {
  constructor(
    private readonly readDataService: BillerReadInvoiceDocumentDataService,
    private readonly pdfRenderer: PdfRendererService,
  ) {}

  async main(id: string, handlerMeta?: HandlerMeta): Promise<BillerInvoiceDocumentResult> {
    const invoice = await this.readDataService.readInvoice(id, handlerMeta);
    const detail = await this.readDataService.readDetail(
      invoice.customerId,
      invoice.periodStart,
      invoice.periodEnd,
      handlerMeta,
    );

    const document = billerComposeInvoiceDocument({
      invoice,
      customer: invoice.customer as BillerCustomer,
      lines: (invoice.lines ?? []) as BillerInvoiceLine[],
      devices: detail.devices,
      transits: detail.transits,
      services: detail.services,
    });

    const buffer = await this.pdfRenderer.render(document);

    return { filename: `${invoice.number}.pdf`, buffer };
  }
}
