/**
 * @aurora-catalyst-generated
 * @source cliter/biller/remittance.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreateRemittanceDto } from './dto/biller-create-remittance.dto';
export { BillerRemittanceDto } from './dto/biller-remittance.dto';
export { BillerUpdateRemittanceByIdDto } from './dto/biller-update-remittance-by-id.dto';
export { BillerUpdateRemittancesDto } from './dto/biller-update-remittances.dto';

// 2 - export controllers
export {
  BillerCreateRemittanceController,
  BillerCreateRemittancesController,
  BillerDeleteRemittanceByIdController,
  BillerDeleteRemittancesController,
  BillerFindRemittanceByIdController,
  BillerFindRemittanceController,
  BillerGetRemittancesController,
  BillerPaginateRemittancesController,
  BillerUpdateRemittanceByIdController,
  BillerUpdateRemittancesController,
};

// 3 - export resolvers
export {
  BillerCreateRemittanceResolver,
  BillerCreateRemittancesResolver,
  BillerDeleteRemittanceByIdResolver,
  BillerDeleteRemittancesResolver,
  BillerFindRemittanceByIdResolver,
  BillerFindRemittanceResolver,
  BillerGetRemittancesResolver,
  BillerPaginateRemittancesResolver,
  BillerUpdateRemittanceByIdResolver,
  BillerUpdateRemittancesResolver,
};

// 4 - import controllers
import { BillerCreateRemittanceController } from './controllers/biller-create-remittance.controller';
import { BillerCreateRemittancesController } from './controllers/biller-create-remittances.controller';
import { BillerDeleteRemittanceByIdController } from './controllers/biller-delete-remittance-by-id.controller';
import { BillerDeleteRemittancesController } from './controllers/biller-delete-remittances.controller';
import { BillerFindRemittanceByIdController } from './controllers/biller-find-remittance-by-id.controller';
import { BillerFindRemittanceController } from './controllers/biller-find-remittance.controller';
import { BillerGetRemittancesController } from './controllers/biller-get-remittances.controller';
import { BillerPaginateRemittancesController } from './controllers/biller-paginate-remittances.controller';
import { BillerUpdateRemittanceByIdController } from './controllers/biller-update-remittance-by-id.controller';
import { BillerUpdateRemittancesController } from './controllers/biller-update-remittances.controller';

// 5 - import resolvers
import { BillerCreateRemittanceResolver } from './resolvers/biller-create-remittance.resolver';
import { BillerCreateRemittancesResolver } from './resolvers/biller-create-remittances.resolver';
import { BillerDeleteRemittanceByIdResolver } from './resolvers/biller-delete-remittance-by-id.resolver';
import { BillerDeleteRemittancesResolver } from './resolvers/biller-delete-remittances.resolver';
import { BillerFindRemittanceByIdResolver } from './resolvers/biller-find-remittance-by-id.resolver';
import { BillerFindRemittanceResolver } from './resolvers/biller-find-remittance.resolver';
import { BillerGetRemittancesResolver } from './resolvers/biller-get-remittances.resolver';
import { BillerPaginateRemittancesResolver } from './resolvers/biller-paginate-remittances.resolver';
import { BillerUpdateRemittanceByIdResolver } from './resolvers/biller-update-remittance-by-id.resolver';
import { BillerUpdateRemittancesResolver } from './resolvers/biller-update-remittances.resolver';

export const BillerRemittanceApiControllers = [
  BillerCreateRemittanceController,
  BillerCreateRemittancesController,
  BillerPaginateRemittancesController,
  BillerGetRemittancesController,
  BillerFindRemittanceByIdController,
  BillerFindRemittanceController,
  BillerUpdateRemittanceByIdController,
  BillerUpdateRemittancesController,
  BillerDeleteRemittanceByIdController,
  BillerDeleteRemittancesController,
];

export const BillerRemittanceApiResolvers = [
  BillerCreateRemittanceResolver,
  BillerCreateRemittancesResolver,
  BillerPaginateRemittancesResolver,
  BillerGetRemittancesResolver,
  BillerFindRemittanceByIdResolver,
  BillerFindRemittanceResolver,
  BillerUpdateRemittanceByIdResolver,
  BillerUpdateRemittancesResolver,
  BillerDeleteRemittanceByIdResolver,
  BillerDeleteRemittancesResolver,
];
