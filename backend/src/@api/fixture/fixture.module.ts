/**
 * @aurora-catalyst-generated
 * @source cliter/fixture
 */
import { FixtureHandlers, FixtureRepositories, FixtureServices } from '@app/fixture/index.js';
import {
  FixtureRulesEngineRegistration,
  FixtureStateMachineRegistration,
} from '@app/fixture/shared/index.js';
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
import {
  FixtureStatefulItemApiControllers,
  FixtureStatefulItemApiResolvers,
} from './stateful-item/index.js';

@Module({
  imports: [SharedModule],
  controllers: [
    ...FixtureCustomFieldParentApiControllers,
    ...FixtureCustomFieldChildApiControllers,
    ...FixtureStatefulItemApiControllers,
  ],
  providers: [
    FixtureSeeder,
    FixtureStateMachineRegistration,
    FixtureRulesEngineRegistration,
    ...FixtureHandlers,
    ...FixtureServices,
    ...FixtureRepositories,
    ...FixtureCustomFieldParentApiResolvers,
    ...FixtureCustomFieldChildApiResolvers,
    ...FixtureStatefulItemApiResolvers,
  ],
})
export class FixtureModule {}
