/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { BillerDrizzleCustomerRepository } from './infrastructure/drizzle/biller-drizzle-customer.repository';
export { billerCustomerTable } from './infrastructure/drizzle/biller-drizzle-customer.schema';

// 3 - import services
import { BillerCreateCustomerService } from './application/create/biller-create-customer.service';
import { BillerCreateCustomersService } from './application/create/biller-create-customers.service';
import { BillerDeleteCustomerByIdService } from './application/delete/biller-delete-customer-by-id.service';
import { BillerDeleteCustomersService } from './application/delete/biller-delete-customers.service';
import { BillerFindCustomerByIdService } from './application/find/biller-find-customer-by-id.service';
import { BillerFindCustomerService } from './application/find/biller-find-customer.service';
import { BillerGetCustomersService } from './application/get/biller-get-customers.service';
import { BillerPaginateCustomersService } from './application/paginate/biller-paginate-customers.service';
import { BillerUpdateCustomerByIdService } from './application/update/biller-update-customer-by-id.service';
import { BillerUpdateCustomersService } from './application/update/biller-update-customers.service';

// 4 - import handlers
import { BillerCreateCustomerHandler } from './application/create/biller-create-customer.handler';
import { BillerCreateCustomersHandler } from './application/create/biller-create-customers.handler';
import { BillerDeleteCustomerByIdHandler } from './application/delete/biller-delete-customer-by-id.handler';
import { BillerDeleteCustomersHandler } from './application/delete/biller-delete-customers.handler';
import { BillerFindCustomerByIdHandler } from './application/find/biller-find-customer-by-id.handler';
import { BillerFindCustomerHandler } from './application/find/biller-find-customer.handler';
import { BillerGetCustomersHandler } from './application/get/biller-get-customers.handler';
import { BillerPaginateCustomersHandler } from './application/paginate/biller-paginate-customers.handler';
import { BillerUpdateCustomerByIdHandler } from './application/update/biller-update-customer-by-id.handler';
import { BillerUpdateCustomersHandler } from './application/update/biller-update-customers.handler';

// 5 - export services
export {
  BillerCreateCustomerService,
  BillerCreateCustomersService,
  BillerDeleteCustomerByIdService,
  BillerDeleteCustomersService,
  BillerFindCustomerByIdService,
  BillerFindCustomerService,
  BillerGetCustomersService,
  BillerPaginateCustomersService,
  BillerUpdateCustomerByIdService,
  BillerUpdateCustomersService,
};

// 6 - export handlers
export {
  BillerCreateCustomerHandler,
  BillerCreateCustomersHandler,
  BillerDeleteCustomerByIdHandler,
  BillerDeleteCustomersHandler,
  BillerFindCustomerByIdHandler,
  BillerFindCustomerHandler,
  BillerGetCustomersHandler,
  BillerPaginateCustomersHandler,
  BillerUpdateCustomerByIdHandler,
  BillerUpdateCustomersHandler,
};

export const BillerCustomerHandlers = [
  BillerCreateCustomerHandler,
  BillerCreateCustomersHandler,
  BillerPaginateCustomersHandler,
  BillerGetCustomersHandler,
  BillerFindCustomerByIdHandler,
  BillerFindCustomerHandler,
  BillerUpdateCustomerByIdHandler,
  BillerUpdateCustomersHandler,
  BillerDeleteCustomerByIdHandler,
  BillerDeleteCustomersHandler,
];

export const BillerCustomerServices = [
  BillerCreateCustomerService,
  BillerCreateCustomersService,
  BillerPaginateCustomersService,
  BillerGetCustomersService,
  BillerFindCustomerService,
  BillerFindCustomerByIdService,
  BillerUpdateCustomerByIdService,
  BillerUpdateCustomersService,
  BillerDeleteCustomerByIdService,
  BillerDeleteCustomersService,
];
