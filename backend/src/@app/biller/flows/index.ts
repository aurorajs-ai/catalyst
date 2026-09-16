/**
 * Hand-maintained — biller protocol flows API surface (transports only), following the SAME
 * barrel-and-spread convention `@app/o-auth/flows` uses (`HR-FLOWS-001`).
 */

// 1 - export handlers
export { BillerRenderInvoiceDocumentHandler } from './application/render-invoice-document/biller-render-invoice-document.handler';

// 2 - export services
export { BillerReadInvoiceDocumentDataService } from './application/render-invoice-document/biller-read-invoice-document-data.service';

// 3 - import handlers
import { BillerRenderInvoiceDocumentHandler } from './application/render-invoice-document/biller-render-invoice-document.handler';

// 4 - import services
import { BillerReadInvoiceDocumentDataService } from './application/render-invoice-document/biller-read-invoice-document-data.service';

export const BillerFlowsHandlers = [BillerRenderInvoiceDocumentHandler];
export const BillerFlowsServices = [BillerReadInvoiceDocumentDataService];
