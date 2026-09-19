/**
 * @aurora-catalyst-generated
 * @source cliter/common
 */
import { CommonHandlers, CommonRepositories, CommonServices } from '@app/common/index.js';
import { CommonLangSeeder } from '@app/common/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import { CommonSeeder } from './common.seeder.js';
import { CommonCountryApiControllers, CommonCountryApiResolvers } from './country/index.js';
import { CommonLangApiControllers, CommonLangApiResolvers } from './lang/index.js';

@Module({
  imports: [SharedModule],
  controllers: [...CommonLangApiControllers, ...CommonCountryApiControllers],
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
  ],
})
export class CommonModule {}
