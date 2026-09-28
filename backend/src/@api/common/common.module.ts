/**
 * @aurora-catalyst-generated
 * @source cliter/common
 */
import { CommonHandlers, CommonRepositories, CommonServices } from '@app/common/index.js';
import { CommonLangSeeder } from '@app/common/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { CommonGeographyReaderAdapter } from '@bridges/common/geography/adapters/index.js';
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
import { CommonSeeder } from './common.seeder.js';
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
    CommonSeeder,
    // manually maintained, re-apply after regen: boot-time data seed for CommonLang
    // (design D4) — preserves the coreLangs UUIDs; distinct from CommonSeeder above,
    // which only seeds IAM bounded-context/permission rows.
    CommonLangSeeder,
    ...CommonHandlers,
    ...CommonServices,
    ...CommonRepositories,
    ...CommonLangApiResolvers,
    ...CommonCountryApiResolvers,
    ...CommonAdministrativeAreaLevel1ApiResolvers,
    ...CommonAdministrativeAreaLevel2ApiResolvers,
    ...CommonAdministrativeAreaLevel3ApiResolvers,
    // manually maintained, re-apply after regen: cross-BC adapter for the
    // IFiscalGeographyReader port (zero-leak variant) — see
    // .claude/skills/catalyst-cross-bounded-context-ports/SKILL.md
    CommonGeographyReaderAdapter,
  ],
  exports: [CommonGeographyReaderAdapter],
})
export class CommonModule {}
