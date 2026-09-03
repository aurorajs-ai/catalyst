/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreateTransitDto } from './dto/biller-create-transit.dto';
export { BillerTransitDto } from './dto/biller-transit.dto';
export { BillerUpdateTransitByIdDto } from './dto/biller-update-transit-by-id.dto';
export { BillerUpdateTransitsDto } from './dto/biller-update-transits.dto';

// 2 - export controllers
export {
  BillerCreateTransitController,
  BillerCreateTransitsController,
  BillerDeleteTransitByIdController,
  BillerDeleteTransitsController,
  BillerFindTransitByIdController,
  BillerFindTransitController,
  BillerGetTransitsController,
  BillerPaginateTransitsController,
  BillerUpdateTransitByIdController,
  BillerUpdateTransitsController,
};

// 3 - export resolvers
export {
  BillerCreateTransitResolver,
  BillerCreateTransitsResolver,
  BillerDeleteTransitByIdResolver,
  BillerDeleteTransitsResolver,
  BillerFindTransitByIdResolver,
  BillerFindTransitResolver,
  BillerGetTransitsResolver,
  BillerPaginateTransitsResolver,
  BillerUpdateTransitByIdResolver,
  BillerUpdateTransitsResolver,
};

// 4 - import controllers
import { BillerCreateTransitController } from './controllers/biller-create-transit.controller';
import { BillerCreateTransitsController } from './controllers/biller-create-transits.controller';
import { BillerDeleteTransitByIdController } from './controllers/biller-delete-transit-by-id.controller';
import { BillerDeleteTransitsController } from './controllers/biller-delete-transits.controller';
import { BillerFindTransitByIdController } from './controllers/biller-find-transit-by-id.controller';
import { BillerFindTransitController } from './controllers/biller-find-transit.controller';
import { BillerGetTransitsController } from './controllers/biller-get-transits.controller';
import { BillerPaginateTransitsController } from './controllers/biller-paginate-transits.controller';
import { BillerUpdateTransitByIdController } from './controllers/biller-update-transit-by-id.controller';
import { BillerUpdateTransitsController } from './controllers/biller-update-transits.controller';

// 5 - import resolvers
import { BillerCreateTransitResolver } from './resolvers/biller-create-transit.resolver';
import { BillerCreateTransitsResolver } from './resolvers/biller-create-transits.resolver';
import { BillerDeleteTransitByIdResolver } from './resolvers/biller-delete-transit-by-id.resolver';
import { BillerDeleteTransitsResolver } from './resolvers/biller-delete-transits.resolver';
import { BillerFindTransitByIdResolver } from './resolvers/biller-find-transit-by-id.resolver';
import { BillerFindTransitResolver } from './resolvers/biller-find-transit.resolver';
import { BillerGetTransitsResolver } from './resolvers/biller-get-transits.resolver';
import { BillerPaginateTransitsResolver } from './resolvers/biller-paginate-transits.resolver';
import { BillerUpdateTransitByIdResolver } from './resolvers/biller-update-transit-by-id.resolver';
import { BillerUpdateTransitsResolver } from './resolvers/biller-update-transits.resolver';

export const BillerTransitApiControllers = [
  BillerCreateTransitController,
  BillerCreateTransitsController,
  BillerPaginateTransitsController,
  BillerGetTransitsController,
  BillerFindTransitByIdController,
  BillerFindTransitController,
  BillerUpdateTransitByIdController,
  BillerUpdateTransitsController,
  BillerDeleteTransitByIdController,
  BillerDeleteTransitsController,
];

export const BillerTransitApiResolvers = [
  BillerCreateTransitResolver,
  BillerCreateTransitsResolver,
  BillerPaginateTransitsResolver,
  BillerGetTransitsResolver,
  BillerFindTransitByIdResolver,
  BillerFindTransitResolver,
  BillerUpdateTransitByIdResolver,
  BillerUpdateTransitsResolver,
  BillerDeleteTransitByIdResolver,
  BillerDeleteTransitsResolver,
];
