/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
// 1 - export DTOs
export { BillerCreateTariffDto } from './dto/biller-create-tariff.dto';
export { BillerTariffDto } from './dto/biller-tariff.dto';
export { BillerUpdateTariffByIdDto } from './dto/biller-update-tariff-by-id.dto';
export { BillerUpdateTariffsDto } from './dto/biller-update-tariffs.dto';

// 2 - export controllers
export {
  BillerCreateTariffController,
  BillerCreateTariffsController,
  BillerDeleteTariffByIdController,
  BillerDeleteTariffsController,
  BillerFindTariffByIdController,
  BillerFindTariffController,
  BillerGetTariffsController,
  BillerPaginateTariffsController,
  BillerUpdateTariffByIdController,
  BillerUpdateTariffsController,
};

// 3 - export resolvers
export {
  BillerCreateTariffResolver,
  BillerCreateTariffsResolver,
  BillerDeleteTariffByIdResolver,
  BillerDeleteTariffsResolver,
  BillerFindTariffByIdResolver,
  BillerFindTariffResolver,
  BillerGetTariffsResolver,
  BillerPaginateTariffsResolver,
  BillerUpdateTariffByIdResolver,
  BillerUpdateTariffsResolver,
};

// 4 - import controllers
import { BillerCreateTariffController } from './controllers/biller-create-tariff.controller';
import { BillerCreateTariffsController } from './controllers/biller-create-tariffs.controller';
import { BillerDeleteTariffByIdController } from './controllers/biller-delete-tariff-by-id.controller';
import { BillerDeleteTariffsController } from './controllers/biller-delete-tariffs.controller';
import { BillerFindTariffByIdController } from './controllers/biller-find-tariff-by-id.controller';
import { BillerFindTariffController } from './controllers/biller-find-tariff.controller';
import { BillerGetTariffsController } from './controllers/biller-get-tariffs.controller';
import { BillerPaginateTariffsController } from './controllers/biller-paginate-tariffs.controller';
import { BillerUpdateTariffByIdController } from './controllers/biller-update-tariff-by-id.controller';
import { BillerUpdateTariffsController } from './controllers/biller-update-tariffs.controller';

// 5 - import resolvers
import { BillerCreateTariffResolver } from './resolvers/biller-create-tariff.resolver';
import { BillerCreateTariffsResolver } from './resolvers/biller-create-tariffs.resolver';
import { BillerDeleteTariffByIdResolver } from './resolvers/biller-delete-tariff-by-id.resolver';
import { BillerDeleteTariffsResolver } from './resolvers/biller-delete-tariffs.resolver';
import { BillerFindTariffByIdResolver } from './resolvers/biller-find-tariff-by-id.resolver';
import { BillerFindTariffResolver } from './resolvers/biller-find-tariff.resolver';
import { BillerGetTariffsResolver } from './resolvers/biller-get-tariffs.resolver';
import { BillerPaginateTariffsResolver } from './resolvers/biller-paginate-tariffs.resolver';
import { BillerUpdateTariffByIdResolver } from './resolvers/biller-update-tariff-by-id.resolver';
import { BillerUpdateTariffsResolver } from './resolvers/biller-update-tariffs.resolver';

export const BillerTariffApiControllers = [
  BillerCreateTariffController,
  BillerCreateTariffsController,
  BillerPaginateTariffsController,
  BillerGetTariffsController,
  BillerFindTariffByIdController,
  BillerFindTariffController,
  BillerUpdateTariffByIdController,
  BillerUpdateTariffsController,
  BillerDeleteTariffByIdController,
  BillerDeleteTariffsController,
];

export const BillerTariffApiResolvers = [
  BillerCreateTariffResolver,
  BillerCreateTariffsResolver,
  BillerPaginateTariffsResolver,
  BillerGetTariffsResolver,
  BillerFindTariffByIdResolver,
  BillerFindTariffResolver,
  BillerUpdateTariffByIdResolver,
  BillerUpdateTariffsResolver,
  BillerDeleteTariffByIdResolver,
  BillerDeleteTariffsResolver,
];
