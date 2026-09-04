/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreateCustomerDto } from './dto/biller-create-customer.dto';
export { BillerCustomerDto } from './dto/biller-customer.dto';
export { BillerUpdateCustomerByIdDto } from './dto/biller-update-customer-by-id.dto';
export { BillerUpdateCustomersDto } from './dto/biller-update-customers.dto';

// 2 - export controllers
export {
  BillerCreateCustomerController,
  BillerCreateCustomersController,
  BillerDeleteCustomerByIdController,
  BillerDeleteCustomersController,
  BillerFindCustomerByIdController,
  BillerFindCustomerController,
  BillerGetCustomersController,
  BillerPaginateCustomersController,
  BillerUpdateCustomerByIdController,
  BillerUpdateCustomersController,
};

// 3 - export resolvers
export {
  BillerCreateCustomerResolver,
  BillerCreateCustomersResolver,
  BillerDeleteCustomerByIdResolver,
  BillerDeleteCustomersResolver,
  BillerFindCustomerByIdResolver,
  BillerFindCustomerResolver,
  BillerGetCustomersResolver,
  BillerPaginateCustomersResolver,
  BillerUpdateCustomerByIdResolver,
  BillerUpdateCustomersResolver,
};

// 4 - import controllers
import { BillerCreateCustomerController } from './controllers/biller-create-customer.controller';
import { BillerCreateCustomersController } from './controllers/biller-create-customers.controller';
import { BillerDeleteCustomerByIdController } from './controllers/biller-delete-customer-by-id.controller';
import { BillerDeleteCustomersController } from './controllers/biller-delete-customers.controller';
import { BillerFindCustomerByIdController } from './controllers/biller-find-customer-by-id.controller';
import { BillerFindCustomerController } from './controllers/biller-find-customer.controller';
import { BillerGetCustomersController } from './controllers/biller-get-customers.controller';
import { BillerPaginateCustomersController } from './controllers/biller-paginate-customers.controller';
import { BillerUpdateCustomerByIdController } from './controllers/biller-update-customer-by-id.controller';
import { BillerUpdateCustomersController } from './controllers/biller-update-customers.controller';

// 5 - import resolvers
import { BillerCreateCustomerResolver } from './resolvers/biller-create-customer.resolver';
import { BillerCreateCustomersResolver } from './resolvers/biller-create-customers.resolver';
import { BillerDeleteCustomerByIdResolver } from './resolvers/biller-delete-customer-by-id.resolver';
import { BillerDeleteCustomersResolver } from './resolvers/biller-delete-customers.resolver';
import { BillerFindCustomerByIdResolver } from './resolvers/biller-find-customer-by-id.resolver';
import { BillerFindCustomerResolver } from './resolvers/biller-find-customer.resolver';
import { BillerGetCustomersResolver } from './resolvers/biller-get-customers.resolver';
import { BillerPaginateCustomersResolver } from './resolvers/biller-paginate-customers.resolver';
import { BillerUpdateCustomerByIdResolver } from './resolvers/biller-update-customer-by-id.resolver';
import { BillerUpdateCustomersResolver } from './resolvers/biller-update-customers.resolver';

export const BillerCustomerApiControllers = [
  BillerCreateCustomerController,
  BillerCreateCustomersController,
  BillerPaginateCustomersController,
  BillerGetCustomersController,
  BillerFindCustomerByIdController,
  BillerFindCustomerController,
  BillerUpdateCustomerByIdController,
  BillerUpdateCustomersController,
  BillerDeleteCustomerByIdController,
  BillerDeleteCustomersController,
];

export const BillerCustomerApiResolvers = [
  BillerCreateCustomerResolver,
  BillerCreateCustomersResolver,
  BillerPaginateCustomersResolver,
  BillerGetCustomersResolver,
  BillerFindCustomerByIdResolver,
  BillerFindCustomerResolver,
  BillerUpdateCustomerByIdResolver,
  BillerUpdateCustomersResolver,
  BillerDeleteCustomerByIdResolver,
  BillerDeleteCustomersResolver,
];
