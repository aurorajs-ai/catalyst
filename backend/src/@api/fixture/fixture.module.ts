/**
 * @aurora-catalyst-generated
 * @source cliter/fixture
 */
import { FixtureHandlers, FixtureRepositories, FixtureServices } from '@app/fixture/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import {
  FixtureCustomFieldChildApiControllers,
  FixtureCustomFieldChildApiResolvers,
} from './custom-field-child/index.js';
import {
  FixtureCustomFieldParentApiControllers,
  FixtureCustomFieldParentApiResolvers,
} from './custom-field-parent/index.js';
import { FixtureSeeder } from './fixture.seeder.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...FixtureCustomFieldParentApiControllers,
    ...FixtureCustomFieldChildApiControllers,
  ],
  providers: [
    FixtureSeeder,
    ...FixtureHandlers,
    ...FixtureServices,
    ...FixtureRepositories,
    ...FixtureCustomFieldParentApiResolvers,
    ...FixtureCustomFieldChildApiResolvers,
  ],
})
export class FixtureModule {}
