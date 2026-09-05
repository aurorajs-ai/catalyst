/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
// 1 - export DTOs
export { BillerBillingPeriodDto } from './dto/biller-billing-period.dto';
export { BillerCreateBillingPeriodDto } from './dto/biller-create-billing-period.dto';
export { BillerUpdateBillingPeriodByIdDto } from './dto/biller-update-billing-period-by-id.dto';
export { BillerUpdateBillingPeriodsDto } from './dto/biller-update-billing-periods.dto';

// 2 - export controllers
export {
  BillerCreateBillingPeriodController,
  BillerCreateBillingPeriodsController,
  BillerDeleteBillingPeriodByIdController,
  BillerDeleteBillingPeriodsController,
  BillerFindBillingPeriodByIdController,
  BillerFindBillingPeriodController,
  BillerGetBillingPeriodsController,
  BillerPaginateBillingPeriodsController,
  BillerUpdateBillingPeriodByIdController,
  BillerUpdateBillingPeriodsController,
};

// 3 - export resolvers
export {
  BillerCreateBillingPeriodResolver,
  BillerCreateBillingPeriodsResolver,
  BillerDeleteBillingPeriodByIdResolver,
  BillerDeleteBillingPeriodsResolver,
  BillerFindBillingPeriodByIdResolver,
  BillerFindBillingPeriodResolver,
  BillerGetBillingPeriodsResolver,
  BillerPaginateBillingPeriodsResolver,
  BillerUpdateBillingPeriodByIdResolver,
  BillerUpdateBillingPeriodsResolver,
};

// 4 - import controllers
import { BillerCreateBillingPeriodController } from './controllers/biller-create-billing-period.controller';
import { BillerCreateBillingPeriodsController } from './controllers/biller-create-billing-periods.controller';
import { BillerDeleteBillingPeriodByIdController } from './controllers/biller-delete-billing-period-by-id.controller';
import { BillerDeleteBillingPeriodsController } from './controllers/biller-delete-billing-periods.controller';
import { BillerFindBillingPeriodByIdController } from './controllers/biller-find-billing-period-by-id.controller';
import { BillerFindBillingPeriodController } from './controllers/biller-find-billing-period.controller';
import { BillerGetBillingPeriodsController } from './controllers/biller-get-billing-periods.controller';
import { BillerPaginateBillingPeriodsController } from './controllers/biller-paginate-billing-periods.controller';
import { BillerUpdateBillingPeriodByIdController } from './controllers/biller-update-billing-period-by-id.controller';
import { BillerUpdateBillingPeriodsController } from './controllers/biller-update-billing-periods.controller';

// 5 - import resolvers
import { BillerCreateBillingPeriodResolver } from './resolvers/biller-create-billing-period.resolver';
import { BillerCreateBillingPeriodsResolver } from './resolvers/biller-create-billing-periods.resolver';
import { BillerDeleteBillingPeriodByIdResolver } from './resolvers/biller-delete-billing-period-by-id.resolver';
import { BillerDeleteBillingPeriodsResolver } from './resolvers/biller-delete-billing-periods.resolver';
import { BillerFindBillingPeriodByIdResolver } from './resolvers/biller-find-billing-period-by-id.resolver';
import { BillerFindBillingPeriodResolver } from './resolvers/biller-find-billing-period.resolver';
import { BillerGetBillingPeriodsResolver } from './resolvers/biller-get-billing-periods.resolver';
import { BillerPaginateBillingPeriodsResolver } from './resolvers/biller-paginate-billing-periods.resolver';
import { BillerUpdateBillingPeriodByIdResolver } from './resolvers/biller-update-billing-period-by-id.resolver';
import { BillerUpdateBillingPeriodsResolver } from './resolvers/biller-update-billing-periods.resolver';

export const BillerBillingPeriodApiControllers = [
  BillerCreateBillingPeriodController,
  BillerCreateBillingPeriodsController,
  BillerPaginateBillingPeriodsController,
  BillerGetBillingPeriodsController,
  BillerFindBillingPeriodByIdController,
  BillerFindBillingPeriodController,
  BillerUpdateBillingPeriodByIdController,
  BillerUpdateBillingPeriodsController,
  BillerDeleteBillingPeriodByIdController,
  BillerDeleteBillingPeriodsController,
];

export const BillerBillingPeriodApiResolvers = [
  BillerCreateBillingPeriodResolver,
  BillerCreateBillingPeriodsResolver,
  BillerPaginateBillingPeriodsResolver,
  BillerGetBillingPeriodsResolver,
  BillerFindBillingPeriodByIdResolver,
  BillerFindBillingPeriodResolver,
  BillerUpdateBillingPeriodByIdResolver,
  BillerUpdateBillingPeriodsResolver,
  BillerDeleteBillingPeriodByIdResolver,
  BillerDeleteBillingPeriodsResolver,
];
