/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture
 */
import { boundedContexts, permissions } from '@app/fixture/fixture.seed.js';
import { FixtureHandlers, FixtureRepositories, FixtureServices } from '@app/fixture/index.js';
import {
  FixtureRulesEngineRegistration,
  FixtureStateMachineRegistration,
} from '@app/fixture/shared/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { BoundedContextDeclaration } from '@aurorajs.dev/core-back';
import { Module } from '@nestjs/common';
import {
  FixtureCustomFieldChildApiControllers,
  FixtureCustomFieldChildApiResolvers,
} from './custom-field-child/index.js';
import {
  FixtureCustomFieldParentApiControllers,
  FixtureCustomFieldParentApiResolvers,
} from './custom-field-parent/index.js';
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
    {
      provide: BoundedContextDeclaration,
      useValue: new BoundedContextDeclaration(boundedContexts, permissions),
    },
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
