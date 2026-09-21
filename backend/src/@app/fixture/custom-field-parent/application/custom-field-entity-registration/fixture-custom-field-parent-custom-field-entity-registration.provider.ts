/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 *
 * complete-custom-fields-capability, group 1, task 1.8 (design.md D6, spec
 * `custom-fields` — "Every hasCustomFields module registers its entity type
 * at boot"). Registers this module's `aggregateName` in `tools`' custom-field
 * entity registry so it appears in the group's `entity_types` selector, with
 * NO hand-written seeder. `register` is idempotent and NEVER overwrites
 * `isActive` (the registrar's own contract — an operator's deactivation
 * survives every reboot).
 */
import {
  IToolsCustomFieldEntityRegistrar,
  TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
} from '@bridges/tools/custom-field-entity/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class FixtureCustomFieldParentCustomFieldEntityRegistrationProvider implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR)
    private readonly entityRegistrar: IToolsCustomFieldEntityRegistrar,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.entityRegistrar.register('FixtureCustomFieldParent', 'Custom Field Parent');
  }
}
