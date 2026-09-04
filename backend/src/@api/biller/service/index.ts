/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreateServiceDto } from './dto/biller-create-service.dto';
export { BillerServiceDto } from './dto/biller-service.dto';
export { BillerUpdateServiceByIdDto } from './dto/biller-update-service-by-id.dto';
export { BillerUpdateServicesDto } from './dto/biller-update-services.dto';

// 2 - export controllers
export {
  BillerCreateServiceController,
  BillerCreateServicesController,
  BillerDeleteServiceByIdController,
  BillerDeleteServicesController,
  BillerFindServiceByIdController,
  BillerFindServiceController,
  BillerGetServicesController,
  BillerPaginateServicesController,
  BillerUpdateServiceByIdController,
  BillerUpdateServicesController,
};

// 3 - export resolvers
export {
  BillerCreateServiceResolver,
  BillerCreateServicesResolver,
  BillerDeleteServiceByIdResolver,
  BillerDeleteServicesResolver,
  BillerFindServiceByIdResolver,
  BillerFindServiceResolver,
  BillerGetServicesResolver,
  BillerPaginateServicesResolver,
  BillerUpdateServiceByIdResolver,
  BillerUpdateServicesResolver,
};

// 4 - import controllers
import { BillerCreateServiceController } from './controllers/biller-create-service.controller';
import { BillerCreateServicesController } from './controllers/biller-create-services.controller';
import { BillerDeleteServiceByIdController } from './controllers/biller-delete-service-by-id.controller';
import { BillerDeleteServicesController } from './controllers/biller-delete-services.controller';
import { BillerFindServiceByIdController } from './controllers/biller-find-service-by-id.controller';
import { BillerFindServiceController } from './controllers/biller-find-service.controller';
import { BillerGetServicesController } from './controllers/biller-get-services.controller';
import { BillerPaginateServicesController } from './controllers/biller-paginate-services.controller';
import { BillerUpdateServiceByIdController } from './controllers/biller-update-service-by-id.controller';
import { BillerUpdateServicesController } from './controllers/biller-update-services.controller';

// 5 - import resolvers
import { BillerCreateServiceResolver } from './resolvers/biller-create-service.resolver';
import { BillerCreateServicesResolver } from './resolvers/biller-create-services.resolver';
import { BillerDeleteServiceByIdResolver } from './resolvers/biller-delete-service-by-id.resolver';
import { BillerDeleteServicesResolver } from './resolvers/biller-delete-services.resolver';
import { BillerFindServiceByIdResolver } from './resolvers/biller-find-service-by-id.resolver';
import { BillerFindServiceResolver } from './resolvers/biller-find-service.resolver';
import { BillerGetServicesResolver } from './resolvers/biller-get-services.resolver';
import { BillerPaginateServicesResolver } from './resolvers/biller-paginate-services.resolver';
import { BillerUpdateServiceByIdResolver } from './resolvers/biller-update-service-by-id.resolver';
import { BillerUpdateServicesResolver } from './resolvers/biller-update-services.resolver';

export const BillerServiceApiControllers = [
  BillerCreateServiceController,
  BillerCreateServicesController,
  BillerPaginateServicesController,
  BillerGetServicesController,
  BillerFindServiceByIdController,
  BillerFindServiceController,
  BillerUpdateServiceByIdController,
  BillerUpdateServicesController,
  BillerDeleteServiceByIdController,
  BillerDeleteServicesController,
];

export const BillerServiceApiResolvers = [
  BillerCreateServiceResolver,
  BillerCreateServicesResolver,
  BillerPaginateServicesResolver,
  BillerGetServicesResolver,
  BillerFindServiceByIdResolver,
  BillerFindServiceResolver,
  BillerUpdateServiceByIdResolver,
  BillerUpdateServicesResolver,
  BillerDeleteServiceByIdResolver,
  BillerDeleteServicesResolver,
];
