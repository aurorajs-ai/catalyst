/**
 * @aurora-catalyst-generated
 * @source cliter/fiscal
 */
import { FiscalHandlers, FiscalRepositories, FiscalServices } from '@app/fiscal/index.js';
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
