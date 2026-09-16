/**
 * Hand-maintained — biller protocol flows API surface (REST only, no GraphQL surface for this
 * flow — HR-FLOWS-001 case 1 reads "REST y/o GraphQL").
 */

// 1 - export controllers
export { BillerGetInvoiceDocumentController };

// 2 - import controllers
import { BillerGetInvoiceDocumentController } from './controllers/biller-get-invoice-document.controller';

export const BillerFlowsApiControllers = [BillerGetInvoiceDocumentController];
