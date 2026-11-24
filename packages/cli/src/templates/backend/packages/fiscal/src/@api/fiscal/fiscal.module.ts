/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal
 */
import { boundedContexts, permissions } from '@app/fiscal/fiscal.seed.js';
import { FiscalHandlers, FiscalRepositories, FiscalServices } from '@app/fiscal/index.js';
import { FiscalCatalogSeeder } from '@app/fiscal/shared/index.js';
import { FiscalGetTaxesPositionsService } from '@app/fiscal/tax-position/index.js';
import { FiscalGetTaxesService } from '@app/fiscal/tax/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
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
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    // manually maintained, re-apply after regen: boot-time seed of the default fiscal catalog —
    // seeds once, only when no FiscalTaxGroup row exists yet, inside one transaction; distinct
    // from the BoundedContextDeclaration above, which only hands the IAM bounded context and
    // permissions to the IAM collector.
    FiscalCatalogSeeder,
    ...FiscalHandlers,
    ...FiscalServices,
    ...FiscalRepositories,
    ...FiscalTaxGroupApiResolvers,
    ...FiscalPositionApiResolvers,
    ...FiscalTaxApiResolvers,
    ...FiscalTaxPositionApiResolvers,
  ],
  // manually maintained, re-apply after regen: only the services the portal's
  // FiscalPurchaseTaxReaderAdapter injects (HR-BRIDGES-003, E3) — see
  // .claude/skills/catalyst-cross-bounded-context-ports/SKILL.md
  exports: [FiscalGetTaxesService, FiscalGetTaxesPositionsService],
})
export class FiscalModule {}
