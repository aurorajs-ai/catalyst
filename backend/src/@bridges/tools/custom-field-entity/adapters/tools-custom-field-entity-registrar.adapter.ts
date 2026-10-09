/**
 * Supplier-side adapter for the `IToolsCustomFieldEntityRegistrar` port
 * (remodel-custom-field-group-association, design.md D5 amendment).
 *
 * Zero-leak variant: registered in `ToolsModule.providers` (not
 * `BridgesModule`), so the generated find/create/update services/handlers
 * never need to be exported wholesale — mirrors
 * `ToolsCustomFieldDefinitionReaderAdapter` / `ToolsKeyValueConfigAdapter`.
 *
 * Registration semantics — ENSURE EXISTENCE, NEVER OWN `isActive`: find by
 * `entityType` (uses the generated *service*, not the handler, so a miss
 * resolves to a falsy value instead of throwing — same pattern as
 * `ToolsFindCustomFieldGroupService` in the custom-field reader adapter). If
 * missing, create with `isActive: true`. If present, update `label` ONLY
 * when it changed, and NEVER touch `isActive` — an operator's manual
 * deactivation via the `custom-field-entity` admin screen MUST survive every
 * reboot of the registering BC. Both the create and update paths go through
 * the generated HANDLERS (not the services) so `@ApplySchema`/`@EmitEvent`
 * fire, mirroring `IamBoundedContextWriterAdapter`.
 *
 * The entity's value repository goes to `ToolsCustomFieldValueRepositoryRegistryService`, through
 * which the value store reaches the consumer's satellite table.
 */
import {
  ToolsCreateCustomFieldEntityHandler,
  ToolsFindCustomFieldEntityService,
  ToolsUpdateCustomFieldEntityByIdHandler,
} from '@app/tools/custom-field-entity/index.js';
import { ToolsCustomFieldValueRepositoryRegistryService } from '@app/tools/custom-field-entity/shared/services/index.js';
import { QueryStatement, uuid } from '@aurorajs.dev/core-back';
import type { IToolsCustomFieldValueRepository } from '@bridges/tools/custom-field/ports/index.js';
import { Injectable } from '@nestjs/common';
import type { IToolsCustomFieldEntityRegistrar } from '../ports/index.js';

@Injectable()
export class ToolsCustomFieldEntityRegistrarAdapter implements IToolsCustomFieldEntityRegistrar {
  constructor(
    private readonly findService: ToolsFindCustomFieldEntityService,
    private readonly createHandler: ToolsCreateCustomFieldEntityHandler,
    private readonly updateHandler: ToolsUpdateCustomFieldEntityByIdHandler,
    private readonly valueRepositoryRegistry: ToolsCustomFieldValueRepositoryRegistryService,
  ) {}

  async register(
    entityType: string,
    label: string | null,
    valueRepository: IToolsCustomFieldValueRepository,
  ): Promise<void> {
    this.valueRepositoryRegistry.register(entityType, valueRepository);

    const existing = await this.findService.main({
      where: { entityType: { eq: entityType } },
    } satisfies QueryStatement);

    if (!existing) {
      await this.createHandler.main(
        { id: uuid(), entityType, label, isActive: true },
        { timezone: process.env.TZ, repositoryOptions: { auditing: null } },
      );
      return;
    }

    if (existing.label !== label) {
      await this.updateHandler.main({ id: existing.id, label }, undefined, {
        timezone: process.env.TZ,
        repositoryOptions: { auditing: null },
      });
    }

    // isActive is intentionally NEVER written here — operator-owned, must
    // survive every reboot of the registering BC (design.md D5 amendment).
  }
}
