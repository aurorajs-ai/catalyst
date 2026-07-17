/**
 * @aurora-catalyst-generated
 * @source cliter/common
 */
import { CommonHandlers, CommonRepositories, CommonServices } from '@app/common';
import { CommonLangSeeder } from '@app/common/shared';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { CommonSeeder } from './common.seeder';
import { CommonCountryApiControllers, CommonCountryApiResolvers } from './country';
import { CommonLangApiControllers, CommonLangApiResolvers } from './lang';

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
