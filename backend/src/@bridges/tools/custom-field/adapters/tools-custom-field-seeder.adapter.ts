import type {
  ToolsCreateCustomFieldDefinitionInput,
  ToolsCreateCustomFieldGroupInput,
} from '@api/graphql.js';
import { ToolsCreateCustomFieldDefinitionsHandler } from '@app/tools/custom-field-definition/index.js';
import {
  ToolsCreateCustomFieldGroupHandler,
  ToolsGetCustomFieldGroupsService,
} from '@app/tools/custom-field-group/index.js';
import {
  DRIZZLE_CONNECTION,
  type DrizzleDatabaseLike,
  type HandlerMeta,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import type { IToolsCustomFieldSeeder } from '../ports/index.js';

/**
 * ToolsCustomFieldSeederAdapter
 *
 * Supplier-side adapter for the `tools/custom-field` seeder port. Registered in `ToolsModule`
 * (zero-leak variant), mirroring `ToolsKeyValueSeederAdapter`.
 *
 * Delegates to the create handlers of the group and the definitions, so the seed goes through the
 * same `@ApplySchema` and locale validation as an admin's write. The group gate makes a seed
 * idempotent without overwriting an admin's edits; the transaction makes it all-or-nothing.
 */
@Injectable()
export class ToolsCustomFieldSeederAdapter implements IToolsCustomFieldSeeder {
  constructor(
    private readonly getGroupsService: ToolsGetCustomFieldGroupsService,
    private readonly createGroupHandler: ToolsCreateCustomFieldGroupHandler,
    private readonly createDefinitionsHandler: ToolsCreateCustomFieldDefinitionsHandler,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  async seedGroup(
    group: ToolsCreateCustomFieldGroupInput,
    definitions: ToolsCreateCustomFieldDefinitionInput[],
  ): Promise<boolean> {
    const existing = await this.getGroupsService.main({
      where: { id: { eq: group.id } },
      limit: 1,
    });

    if (existing.length > 0) return false;

    await this.db.transaction!(async (transaction) => {
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction },
      };

      await this.createGroupHandler.main(group, handlerMeta);
      await this.createDefinitionsHandler.main(definitions, handlerMeta);
    });

    return true;
  }
}
