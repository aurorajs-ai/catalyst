/**
 * @aurora-catalyst-generated
 * @source cliter/biller/billing-period.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { BillerDrizzleBillingPeriodRepository } from './infrastructure/drizzle/biller-drizzle-billing-period.repository';
export { billerBillingPeriodTable } from './infrastructure/drizzle/biller-drizzle-billing-period.schema';

// 3 - import services
import { BillerCreateBillingPeriodService } from './application/create/biller-create-billing-period.service';
import { BillerCreateBillingPeriodsService } from './application/create/biller-create-billing-periods.service';
import { BillerDeleteBillingPeriodByIdService } from './application/delete/biller-delete-billing-period-by-id.service';
import { BillerDeleteBillingPeriodsService } from './application/delete/biller-delete-billing-periods.service';
import { BillerFindBillingPeriodByIdService } from './application/find/biller-find-billing-period-by-id.service';
import { BillerFindBillingPeriodService } from './application/find/biller-find-billing-period.service';
import { BillerGetBillingPeriodsService } from './application/get/biller-get-billing-periods.service';
import { BillerPaginateBillingPeriodsService } from './application/paginate/biller-paginate-billing-periods.service';
import { BillerUpdateBillingPeriodByIdService } from './application/update/biller-update-billing-period-by-id.service';
import { BillerUpdateBillingPeriodsService } from './application/update/biller-update-billing-periods.service';

// 4 - import handlers
import { BillerCreateBillingPeriodHandler } from './application/create/biller-create-billing-period.handler';
import { BillerCreateBillingPeriodsHandler } from './application/create/biller-create-billing-periods.handler';
import { BillerDeleteBillingPeriodByIdHandler } from './application/delete/biller-delete-billing-period-by-id.handler';
import { BillerDeleteBillingPeriodsHandler } from './application/delete/biller-delete-billing-periods.handler';
import { BillerFindBillingPeriodByIdHandler } from './application/find/biller-find-billing-period-by-id.handler';
import { BillerFindBillingPeriodHandler } from './application/find/biller-find-billing-period.handler';
import { BillerGetBillingPeriodsHandler } from './application/get/biller-get-billing-periods.handler';
import { BillerPaginateBillingPeriodsHandler } from './application/paginate/biller-paginate-billing-periods.handler';
import { BillerUpdateBillingPeriodByIdHandler } from './application/update/biller-update-billing-period-by-id.handler';
import { BillerUpdateBillingPeriodsHandler } from './application/update/biller-update-billing-periods.handler';

// 5 - export services
export {
  BillerCreateBillingPeriodService,
  BillerCreateBillingPeriodsService,
  BillerDeleteBillingPeriodByIdService,
  BillerDeleteBillingPeriodsService,
  BillerFindBillingPeriodByIdService,
  BillerFindBillingPeriodService,
  BillerGetBillingPeriodsService,
  BillerPaginateBillingPeriodsService,
  BillerUpdateBillingPeriodByIdService,
  BillerUpdateBillingPeriodsService,
};

// 6 - export handlers
export {
  BillerCreateBillingPeriodHandler,
  BillerCreateBillingPeriodsHandler,
  BillerDeleteBillingPeriodByIdHandler,
  BillerDeleteBillingPeriodsHandler,
  BillerFindBillingPeriodByIdHandler,
  BillerFindBillingPeriodHandler,
  BillerGetBillingPeriodsHandler,
  BillerPaginateBillingPeriodsHandler,
  BillerUpdateBillingPeriodByIdHandler,
  BillerUpdateBillingPeriodsHandler,
};

export const BillerBillingPeriodHandlers = [
  BillerCreateBillingPeriodHandler,
  BillerCreateBillingPeriodsHandler,
  BillerPaginateBillingPeriodsHandler,
  BillerGetBillingPeriodsHandler,
  BillerFindBillingPeriodByIdHandler,
  BillerFindBillingPeriodHandler,
  BillerUpdateBillingPeriodByIdHandler,
  BillerUpdateBillingPeriodsHandler,
  BillerDeleteBillingPeriodByIdHandler,
  BillerDeleteBillingPeriodsHandler,
];

export const BillerBillingPeriodServices = [
  BillerCreateBillingPeriodService,
  BillerCreateBillingPeriodsService,
  BillerPaginateBillingPeriodsService,
  BillerGetBillingPeriodsService,
  BillerFindBillingPeriodService,
  BillerFindBillingPeriodByIdService,
  BillerUpdateBillingPeriodByIdService,
  BillerUpdateBillingPeriodsService,
  BillerDeleteBillingPeriodByIdService,
  BillerDeleteBillingPeriodsService,
];
