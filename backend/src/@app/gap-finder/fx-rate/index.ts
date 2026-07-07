/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/fx-rate.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { GapFinderDrizzleFxRateRepository } from './infrastructure/drizzle/gap-finder-drizzle-fx-rate.repository';
export { gapFinderFxRateTable } from './infrastructure/drizzle/gap-finder-drizzle-fx-rate.schema';

// 3 - import services
import { GapFinderCreateFxRateService } from './application/create/gap-finder-create-fx-rate.service';
import { GapFinderCreateFxRatesService } from './application/create/gap-finder-create-fx-rates.service';
import { GapFinderDeleteFxRateByIdService } from './application/delete/gap-finder-delete-fx-rate-by-id.service';
import { GapFinderDeleteFxRatesService } from './application/delete/gap-finder-delete-fx-rates.service';
import { GapFinderFindFxRateByIdService } from './application/find/gap-finder-find-fx-rate-by-id.service';
import { GapFinderFindFxRateService } from './application/find/gap-finder-find-fx-rate.service';
import { GapFinderGetFxRatesService } from './application/get/gap-finder-get-fx-rates.service';
import { GapFinderPaginateFxRatesService } from './application/paginate/gap-finder-paginate-fx-rates.service';
import { GapFinderUpdateFxRateByIdService } from './application/update/gap-finder-update-fx-rate-by-id.service';
import { GapFinderUpdateFxRatesService } from './application/update/gap-finder-update-fx-rates.service';

// 4 - import handlers
import { GapFinderCreateFxRateHandler } from './application/create/gap-finder-create-fx-rate.handler';
import { GapFinderCreateFxRatesHandler } from './application/create/gap-finder-create-fx-rates.handler';
import { GapFinderDeleteFxRateByIdHandler } from './application/delete/gap-finder-delete-fx-rate-by-id.handler';
import { GapFinderDeleteFxRatesHandler } from './application/delete/gap-finder-delete-fx-rates.handler';
import { GapFinderFindFxRateByIdHandler } from './application/find/gap-finder-find-fx-rate-by-id.handler';
import { GapFinderFindFxRateHandler } from './application/find/gap-finder-find-fx-rate.handler';
import { GapFinderGetFxRatesHandler } from './application/get/gap-finder-get-fx-rates.handler';
import { GapFinderPaginateFxRatesHandler } from './application/paginate/gap-finder-paginate-fx-rates.handler';
import { GapFinderUpdateFxRateByIdHandler } from './application/update/gap-finder-update-fx-rate-by-id.handler';
import { GapFinderUpdateFxRatesHandler } from './application/update/gap-finder-update-fx-rates.handler';

export const GapFinderFxRateHandlers = [
  GapFinderCreateFxRateHandler,
  GapFinderCreateFxRatesHandler,
  GapFinderPaginateFxRatesHandler,
  GapFinderGetFxRatesHandler,
  GapFinderFindFxRateByIdHandler,
  GapFinderFindFxRateHandler,
  GapFinderUpdateFxRateByIdHandler,
  GapFinderUpdateFxRatesHandler,
  GapFinderDeleteFxRateByIdHandler,
  GapFinderDeleteFxRatesHandler,
];

export const GapFinderFxRateServices = [
  GapFinderCreateFxRateService,
  GapFinderCreateFxRatesService,
  GapFinderPaginateFxRatesService,
  GapFinderGetFxRatesService,
  GapFinderFindFxRateService,
  GapFinderFindFxRateByIdService,
  GapFinderUpdateFxRateByIdService,
  GapFinderUpdateFxRatesService,
  GapFinderDeleteFxRateByIdService,
  GapFinderDeleteFxRatesService,
];
// 5 - export services
export {
  GapFinderCreateFxRateService,
  GapFinderCreateFxRatesService,
  GapFinderDeleteFxRateByIdService,
  GapFinderDeleteFxRatesService,
  GapFinderFindFxRateByIdService,
  GapFinderFindFxRateService,
  GapFinderGetFxRatesService,
  GapFinderPaginateFxRatesService,
  GapFinderUpdateFxRateByIdService,
  GapFinderUpdateFxRatesService,
};

// 6 - export handlers
export {
  GapFinderCreateFxRateHandler,
  GapFinderCreateFxRatesHandler,
  GapFinderDeleteFxRateByIdHandler,
  GapFinderDeleteFxRatesHandler,
  GapFinderFindFxRateByIdHandler,
  GapFinderFindFxRateHandler,
  GapFinderGetFxRatesHandler,
  GapFinderPaginateFxRatesHandler,
  GapFinderUpdateFxRateByIdHandler,
  GapFinderUpdateFxRatesHandler,
};

