/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { BillerDrizzleTariffRepository } from './infrastructure/drizzle/biller-drizzle-tariff.repository';
export { billerTariffTable } from './infrastructure/drizzle/biller-drizzle-tariff.schema';

// 3 - import services
import { BillerCreateTariffService } from './application/create/biller-create-tariff.service';
import { BillerCreateTariffsService } from './application/create/biller-create-tariffs.service';
import { BillerDeleteTariffByIdService } from './application/delete/biller-delete-tariff-by-id.service';
import { BillerDeleteTariffsService } from './application/delete/biller-delete-tariffs.service';
import { BillerFindTariffByIdService } from './application/find/biller-find-tariff-by-id.service';
import { BillerFindTariffService } from './application/find/biller-find-tariff.service';
import { BillerGetTariffsService } from './application/get/biller-get-tariffs.service';
import { BillerPaginateTariffsService } from './application/paginate/biller-paginate-tariffs.service';
import { BillerUpdateTariffByIdService } from './application/update/biller-update-tariff-by-id.service';
import { BillerUpdateTariffsService } from './application/update/biller-update-tariffs.service';

// 4 - import handlers
import { BillerCreateTariffHandler } from './application/create/biller-create-tariff.handler';
import { BillerCreateTariffsHandler } from './application/create/biller-create-tariffs.handler';
import { BillerDeleteTariffByIdHandler } from './application/delete/biller-delete-tariff-by-id.handler';
import { BillerDeleteTariffsHandler } from './application/delete/biller-delete-tariffs.handler';
import { BillerFindTariffByIdHandler } from './application/find/biller-find-tariff-by-id.handler';
import { BillerFindTariffHandler } from './application/find/biller-find-tariff.handler';
import { BillerGetTariffsHandler } from './application/get/biller-get-tariffs.handler';
import { BillerPaginateTariffsHandler } from './application/paginate/biller-paginate-tariffs.handler';
import { BillerUpdateTariffByIdHandler } from './application/update/biller-update-tariff-by-id.handler';
import { BillerUpdateTariffsHandler } from './application/update/biller-update-tariffs.handler';

// 5 - export services
export {
  BillerCreateTariffService,
  BillerCreateTariffsService,
  BillerDeleteTariffByIdService,
  BillerDeleteTariffsService,
  BillerFindTariffByIdService,
  BillerFindTariffService,
  BillerGetTariffsService,
  BillerPaginateTariffsService,
  BillerUpdateTariffByIdService,
  BillerUpdateTariffsService,
};

// 6 - export handlers
export {
  BillerCreateTariffHandler,
  BillerCreateTariffsHandler,
  BillerDeleteTariffByIdHandler,
  BillerDeleteTariffsHandler,
  BillerFindTariffByIdHandler,
  BillerFindTariffHandler,
  BillerGetTariffsHandler,
  BillerPaginateTariffsHandler,
  BillerUpdateTariffByIdHandler,
  BillerUpdateTariffsHandler,
};

export const BillerTariffHandlers = [
  BillerCreateTariffHandler,
  BillerCreateTariffsHandler,
  BillerPaginateTariffsHandler,
  BillerGetTariffsHandler,
  BillerFindTariffByIdHandler,
  BillerFindTariffHandler,
  BillerUpdateTariffByIdHandler,
  BillerUpdateTariffsHandler,
  BillerDeleteTariffByIdHandler,
  BillerDeleteTariffsHandler,
];

export const BillerTariffServices = [
  BillerCreateTariffService,
  BillerCreateTariffsService,
  BillerPaginateTariffsService,
  BillerGetTariffsService,
  BillerFindTariffService,
  BillerFindTariffByIdService,
  BillerUpdateTariffByIdService,
  BillerUpdateTariffsService,
  BillerDeleteTariffByIdService,
  BillerDeleteTariffsService,
];
