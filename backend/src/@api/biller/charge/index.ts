/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
// 1 - export DTOs
export { BillerChargeDto } from './dto/biller-charge.dto';
export { BillerCreateChargeDto } from './dto/biller-create-charge.dto';
export { BillerUpdateChargeByIdDto } from './dto/biller-update-charge-by-id.dto';
export { BillerUpdateChargesDto } from './dto/biller-update-charges.dto';

// 2 - export controllers
export {
  BillerCreateChargeController,
  BillerCreateChargesController,
  BillerDeleteChargeByIdController,
  BillerDeleteChargesController,
  BillerFindChargeByIdController,
  BillerFindChargeController,
  BillerGetChargesController,
  BillerPaginateChargesController,
  BillerUpdateChargeByIdController,
  BillerUpdateChargesController,
};

// 3 - export resolvers
export {
  BillerCreateChargeResolver,
  BillerCreateChargesResolver,
  BillerDeleteChargeByIdResolver,
  BillerDeleteChargesResolver,
  BillerFindChargeByIdResolver,
  BillerFindChargeResolver,
  BillerGetChargesResolver,
  BillerPaginateChargesResolver,
  BillerUpdateChargeByIdResolver,
  BillerUpdateChargesResolver,
};

// 4 - import controllers
import { BillerCreateChargeController } from './controllers/biller-create-charge.controller';
import { BillerCreateChargesController } from './controllers/biller-create-charges.controller';
import { BillerDeleteChargeByIdController } from './controllers/biller-delete-charge-by-id.controller';
import { BillerDeleteChargesController } from './controllers/biller-delete-charges.controller';
import { BillerFindChargeByIdController } from './controllers/biller-find-charge-by-id.controller';
import { BillerFindChargeController } from './controllers/biller-find-charge.controller';
import { BillerGetChargesController } from './controllers/biller-get-charges.controller';
import { BillerPaginateChargesController } from './controllers/biller-paginate-charges.controller';
import { BillerUpdateChargeByIdController } from './controllers/biller-update-charge-by-id.controller';
import { BillerUpdateChargesController } from './controllers/biller-update-charges.controller';

// 5 - import resolvers
import { BillerCreateChargeResolver } from './resolvers/biller-create-charge.resolver';
import { BillerCreateChargesResolver } from './resolvers/biller-create-charges.resolver';
import { BillerDeleteChargeByIdResolver } from './resolvers/biller-delete-charge-by-id.resolver';
import { BillerDeleteChargesResolver } from './resolvers/biller-delete-charges.resolver';
import { BillerFindChargeByIdResolver } from './resolvers/biller-find-charge-by-id.resolver';
import { BillerFindChargeResolver } from './resolvers/biller-find-charge.resolver';
import { BillerGetChargesResolver } from './resolvers/biller-get-charges.resolver';
import { BillerPaginateChargesResolver } from './resolvers/biller-paginate-charges.resolver';
import { BillerUpdateChargeByIdResolver } from './resolvers/biller-update-charge-by-id.resolver';
import { BillerUpdateChargesResolver } from './resolvers/biller-update-charges.resolver';

export const BillerChargeApiControllers = [
  BillerCreateChargeController,
  BillerCreateChargesController,
  BillerPaginateChargesController,
  BillerGetChargesController,
  BillerFindChargeByIdController,
  BillerFindChargeController,
  BillerUpdateChargeByIdController,
  BillerUpdateChargesController,
  BillerDeleteChargeByIdController,
  BillerDeleteChargesController,
];

export const BillerChargeApiResolvers = [
  BillerCreateChargeResolver,
  BillerCreateChargesResolver,
  BillerPaginateChargesResolver,
  BillerGetChargesResolver,
  BillerFindChargeByIdResolver,
  BillerFindChargeResolver,
  BillerUpdateChargeByIdResolver,
  BillerUpdateChargesResolver,
  BillerDeleteChargeByIdResolver,
  BillerDeleteChargesResolver,
];
