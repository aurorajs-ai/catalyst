/**
 * @aurora-catalyst-generated
 * @source cliter/biller/invoice.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreateInvoiceDto } from './dto/biller-create-invoice.dto';
export { BillerInvoiceDto } from './dto/biller-invoice.dto';
export { BillerUpdateInvoiceByIdDto } from './dto/biller-update-invoice-by-id.dto';
export { BillerUpdateInvoicesDto } from './dto/biller-update-invoices.dto';

// 2 - export controllers
export {
  BillerCreateInvoiceController,
  BillerCreateInvoicesController,
  BillerDeleteInvoiceByIdController,
  BillerDeleteInvoicesController,
  BillerFindInvoiceByIdController,
  BillerFindInvoiceController,
  BillerGetInvoicesController,
  BillerPaginateInvoicesController,
  BillerUpdateInvoiceByIdController,
  BillerUpdateInvoicesController,
};

// 3 - export resolvers
export {
  BillerCreateInvoiceResolver,
  BillerCreateInvoicesResolver,
  BillerDeleteInvoiceByIdResolver,
  BillerDeleteInvoicesResolver,
  BillerFindInvoiceByIdResolver,
  BillerFindInvoiceResolver,
  BillerGetInvoicesResolver,
  BillerPaginateInvoicesResolver,
  BillerUpdateInvoiceByIdResolver,
  BillerUpdateInvoicesResolver,
};

// 4 - import controllers
import { BillerCreateInvoiceController } from './controllers/biller-create-invoice.controller';
import { BillerCreateInvoicesController } from './controllers/biller-create-invoices.controller';
import { BillerDeleteInvoiceByIdController } from './controllers/biller-delete-invoice-by-id.controller';
import { BillerDeleteInvoicesController } from './controllers/biller-delete-invoices.controller';
import { BillerFindInvoiceByIdController } from './controllers/biller-find-invoice-by-id.controller';
import { BillerFindInvoiceController } from './controllers/biller-find-invoice.controller';
import { BillerGetInvoicesController } from './controllers/biller-get-invoices.controller';
import { BillerPaginateInvoicesController } from './controllers/biller-paginate-invoices.controller';
import { BillerUpdateInvoiceByIdController } from './controllers/biller-update-invoice-by-id.controller';
import { BillerUpdateInvoicesController } from './controllers/biller-update-invoices.controller';

// 5 - import resolvers
import { BillerCreateInvoiceResolver } from './resolvers/biller-create-invoice.resolver';
import { BillerCreateInvoicesResolver } from './resolvers/biller-create-invoices.resolver';
import { BillerDeleteInvoiceByIdResolver } from './resolvers/biller-delete-invoice-by-id.resolver';
import { BillerDeleteInvoicesResolver } from './resolvers/biller-delete-invoices.resolver';
import { BillerFindInvoiceByIdResolver } from './resolvers/biller-find-invoice-by-id.resolver';
import { BillerFindInvoiceResolver } from './resolvers/biller-find-invoice.resolver';
import { BillerGetInvoicesResolver } from './resolvers/biller-get-invoices.resolver';
import { BillerPaginateInvoicesResolver } from './resolvers/biller-paginate-invoices.resolver';
import { BillerUpdateInvoiceByIdResolver } from './resolvers/biller-update-invoice-by-id.resolver';
import { BillerUpdateInvoicesResolver } from './resolvers/biller-update-invoices.resolver';

export const BillerInvoiceApiControllers = [
  BillerCreateInvoiceController,
  BillerCreateInvoicesController,
  BillerPaginateInvoicesController,
  BillerGetInvoicesController,
  BillerFindInvoiceByIdController,
  BillerFindInvoiceController,
  BillerUpdateInvoiceByIdController,
  BillerUpdateInvoicesController,
  BillerDeleteInvoiceByIdController,
  BillerDeleteInvoicesController,
];

export const BillerInvoiceApiResolvers = [
  BillerCreateInvoiceResolver,
  BillerCreateInvoicesResolver,
  BillerPaginateInvoicesResolver,
  BillerGetInvoicesResolver,
  BillerFindInvoiceByIdResolver,
  BillerFindInvoiceResolver,
  BillerUpdateInvoiceByIdResolver,
  BillerUpdateInvoicesResolver,
  BillerDeleteInvoiceByIdResolver,
  BillerDeleteInvoicesResolver,
];
