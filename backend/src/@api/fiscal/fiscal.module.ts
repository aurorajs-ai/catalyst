/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal
 */
import { FiscalHandlers, FiscalRepositories, FiscalServices } from '@app/fiscal/index.js';
import { FiscalCatalogSeeder } from '@app/fiscal/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import { FiscalSeeder } from './fiscal.seeder.js';
import { FiscalPositionApiControllers, FiscalPositionApiResolvers } from './position/index.js';
import { FiscalTaxGroupApiControllers, FiscalTaxGroupApiResolvers } from './tax-group/index.js';
import {
  FiscalTaxPositionApiControllers,
  FiscalTaxPositionApiResolvers,
} from './tax-position/index.js';
import { FiscalTaxApiControllers, FiscalTaxApiResolvers } from './tax/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...FiscalTaxGroupApiControllers,
    ...FiscalPositionApiControllers,
    ...FiscalTaxApiControllers,
    ...FiscalTaxPositionApiControllers,
  ],
  providers: [
    FiscalSeeder,
    // manually maintained, re-apply after regen: boot-time seed of the default fiscal catalog —
    // seeds once, only when no FiscalTaxGroup row exists yet, inside one transaction; distinct
    // from FiscalSeeder above, which only seeds IAM bounded-context/permission rows.
    FiscalCatalogSeeder,
    ...FiscalHandlers,
    ...FiscalServices,
    ...FiscalRepositories,
    ...FiscalTaxGroupApiResolvers,
    ...FiscalPositionApiResolvers,
    ...FiscalTaxApiResolvers,
    ...FiscalTaxPositionApiResolvers,
  ],
})
export class FiscalModule {}
