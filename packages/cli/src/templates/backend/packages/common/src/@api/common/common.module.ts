/**
 * @aurora-catalyst-generated
 * @source blueprint/common
 */
import { CommonFindAdministrativeAreaLevel1Handler } from '@app/common/administrative-area-level-1/index.js';
import { boundedContexts, permissions } from '@app/common/common.seed.js';
import { CommonFindCountryHandler } from '@app/common/country/index.js';
import { CommonHandlers, CommonRepositories, CommonServices } from '@app/common/index.js';
import { CommonGeographySeeder, CommonLangSeeder } from '@app/common/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import {
  CommonAdministrativeAreaLevel1ApiControllers,
  CommonAdministrativeAreaLevel1ApiResolvers,
} from './administrative-area-level-1/index.js';
import {
  CommonAdministrativeAreaLevel2ApiControllers,
  CommonAdministrativeAreaLevel2ApiResolvers,
} from './administrative-area-level-2/index.js';
import {
  CommonAdministrativeAreaLevel3ApiControllers,
  CommonAdministrativeAreaLevel3ApiResolvers,
} from './administrative-area-level-3/index.js';
import { CommonCountryApiControllers, CommonCountryApiResolvers } from './country/index.js';
import { CommonLangApiControllers, CommonLangApiResolvers } from './lang/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...CommonLangApiControllers,
    ...CommonCountryApiControllers,
    ...CommonAdministrativeAreaLevel1ApiControllers,
    ...CommonAdministrativeAreaLevel2ApiControllers,
    ...CommonAdministrativeAreaLevel3ApiControllers,
  ],
  providers: [
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
    // manually maintained, re-apply after regen: boot-time data seed for CommonLang
    // (design D4) — preserves the coreLangs UUIDs; distinct from the BoundedContextDeclaration
    // above, which only hands the IAM bounded context and permissions to the IAM collector.
    CommonLangSeeder,
    // manually maintained, re-apply after regen: boot-time data seed for CommonCountry (with
    // every language row) and CommonAdministrativeAreaLevel1 from common.seed.ts. No dependency
    // on CommonLangSeeder: country i18n's langId carries no FK, and the write language comes
    // from the JSON-adapter common/langs cache. Runs before FiscalCatalogSeeder because
    // CommonModule is deeper in the module tree — the global BridgesModule imports it.
    CommonGeographySeeder,
    ...CommonHandlers,
    ...CommonServices,
    ...CommonRepositories,
    ...CommonLangApiResolvers,
    ...CommonCountryApiResolvers,
    ...CommonAdministrativeAreaLevel1ApiResolvers,
    ...CommonAdministrativeAreaLevel2ApiResolvers,
    ...CommonAdministrativeAreaLevel3ApiResolvers,
  ],
  // manually maintained, re-apply after regen: only the handlers the consumers' adapters inject
  // (HR-BRIDGES-003, E3: CommonGeographyReaderAdapter in @bridges/fiscal, CommonCountryReaderAdapter
  // in @bridges/business-partner-portal) — see
  // .claude/skills/catalyst-cross-bounded-context-ports/SKILL.md
  exports: [CommonFindCountryHandler, CommonFindAdministrativeAreaLevel1Handler],
})
export class CommonModule {}
