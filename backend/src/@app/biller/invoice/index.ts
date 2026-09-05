/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export type {
  BillerCreateInvoicePayload,
  BillerUpdateInvoiceByIdPayload,
  BillerUpdateInvoicesPayload,
} from './application/biller-invoice.payload-types';
export { BillerDrizzleInvoiceRepository } from './infrastructure/drizzle/biller-drizzle-invoice.repository';
export { billerInvoiceTable } from './infrastructure/drizzle/biller-drizzle-invoice.schema';

// 3 - import services
import { BillerCreateInvoiceService } from './application/create/biller-create-invoice.service';
import { BillerCreateInvoicesService } from './application/create/biller-create-invoices.service';
import { BillerDeleteInvoiceByIdService } from './application/delete/biller-delete-invoice-by-id.service';
import { BillerDeleteInvoicesService } from './application/delete/biller-delete-invoices.service';
import { BillerFindInvoiceByIdService } from './application/find/biller-find-invoice-by-id.service';
import { BillerFindInvoiceService } from './application/find/biller-find-invoice.service';
import { BillerGetInvoicesService } from './application/get/biller-get-invoices.service';
import { BillerPaginateInvoicesService } from './application/paginate/biller-paginate-invoices.service';
import { BillerUpdateInvoiceByIdService } from './application/update/biller-update-invoice-by-id.service';
import { BillerUpdateInvoicesService } from './application/update/biller-update-invoices.service';

// 4 - import handlers
import { BillerCreateInvoiceHandler } from './application/create/biller-create-invoice.handler';
import { BillerCreateInvoicesHandler } from './application/create/biller-create-invoices.handler';
import { BillerDeleteInvoiceByIdHandler } from './application/delete/biller-delete-invoice-by-id.handler';
import { BillerDeleteInvoicesHandler } from './application/delete/biller-delete-invoices.handler';
import { BillerFindInvoiceByIdHandler } from './application/find/biller-find-invoice-by-id.handler';
import { BillerFindInvoiceHandler } from './application/find/biller-find-invoice.handler';
import { BillerGetInvoicesHandler } from './application/get/biller-get-invoices.handler';
import { BillerPaginateInvoicesHandler } from './application/paginate/biller-paginate-invoices.handler';
import { BillerUpdateInvoiceByIdHandler } from './application/update/biller-update-invoice-by-id.handler';
import { BillerUpdateInvoicesHandler } from './application/update/biller-update-invoices.handler';

// 5 - export services
export {
  BillerCreateInvoiceService,
  BillerCreateInvoicesService,
  BillerDeleteInvoiceByIdService,
  BillerDeleteInvoicesService,
  BillerFindInvoiceByIdService,
  BillerFindInvoiceService,
  BillerGetInvoicesService,
  BillerPaginateInvoicesService,
  BillerUpdateInvoiceByIdService,
  BillerUpdateInvoicesService,
};

// 6 - export handlers
export {
  BillerCreateInvoiceHandler,
  BillerCreateInvoicesHandler,
  BillerDeleteInvoiceByIdHandler,
  BillerDeleteInvoicesHandler,
  BillerFindInvoiceByIdHandler,
  BillerFindInvoiceHandler,
  BillerGetInvoicesHandler,
  BillerPaginateInvoicesHandler,
  BillerUpdateInvoiceByIdHandler,
  BillerUpdateInvoicesHandler,
};

export const BillerInvoiceHandlers = [
  BillerCreateInvoiceHandler,
  BillerCreateInvoicesHandler,
  BillerPaginateInvoicesHandler,
  BillerGetInvoicesHandler,
  BillerFindInvoiceByIdHandler,
  BillerFindInvoiceHandler,
  BillerUpdateInvoiceByIdHandler,
  BillerUpdateInvoicesHandler,
  BillerDeleteInvoiceByIdHandler,
  BillerDeleteInvoicesHandler,
];

export const BillerInvoiceServices = [
  BillerCreateInvoiceService,
  BillerCreateInvoicesService,
  BillerPaginateInvoicesService,
  BillerGetInvoicesService,
  BillerFindInvoiceService,
  BillerFindInvoiceByIdService,
  BillerUpdateInvoiceByIdService,
  BillerUpdateInvoicesService,
  BillerDeleteInvoiceByIdService,
  BillerDeleteInvoicesService,
];
