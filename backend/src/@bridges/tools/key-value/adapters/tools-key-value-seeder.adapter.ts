import type { ToolsCreateKeyValueInput } from '@api/graphql.js';
import { ToolsCreateKeyValuesHandler } from '@app/tools/key-value/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IToolsKeyValueSeeder } from '../ports/index.js';

/**
 * ToolsKeyValueSeederAdapter
 *
 * Supplier-side adapter for the `tools/key-value` seeder port.
 * Registered in `ToolsModule` (zero-leak variant) — not in `BridgesModule`,
 * mirroring `ToolsKeyValueConfigAdapter` and `IamPermissionSeederAdapter`.
 *
 * Delegates to `ToolsCreateKeyValuesHandler`, which already runs
 * `@ApplySchema`/`@EmitEvent` and SECRET encryption before persisting.
 */
@Injectable()
export class ToolsKeyValueSeederAdapter implements IToolsKeyValueSeeder {
  constructor(private readonly handler: ToolsCreateKeyValuesHandler) {}

  async seedAll(items: ToolsCreateKeyValueInput[], options: RepositoryOptions): Promise<void> {
    await this.handler.main(items, {
      timezone: process.env.TZ,
      repositoryOptions: options,
    });
  }
}
