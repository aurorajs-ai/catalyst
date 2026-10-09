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
 * It also keeps, in memory, the value repository each entity registers, so
 * `ToolsCustomFieldValueStoreAdapter` can reach a consumer's satellite table
 * by `entityType` (`valueRepositoryFor`). Boot providers run before the app
 * serves any request, so the map is complete by the first write.
 */
import {
  ToolsCreateCustomFieldEntityHandler,
  ToolsFindCustomFieldEntityService,
  ToolsUpdateCustomFieldEntityByIdHandler,
} from '@app/tools/custom-field-entity/index.js';
import { QueryStatement, uuid } from '@aurorajs.dev/core-back';
import type { IToolsCustomFieldValueRepository } from '@bridges/tools/custom-field/ports/index.js';
import { Injectable } from '@nestjs/common';
import type { IToolsCustomFieldEntityRegistrar } from '../ports/index.js';

@Injectable()
export class ToolsCustomFieldEntityRegistrarAdapter implements IToolsCustomFieldEntityRegistrar {
  private readonly valueRepositories = new Map<string, IToolsCustomFieldValueRepository>();

  constructor(
    private readonly findService: ToolsFindCustomFieldEntityService,
    private readonly createHandler: ToolsCreateCustomFieldEntityHandler,
    private readonly updateHandler: ToolsUpdateCustomFieldEntityByIdHandler,
  ) {}

  async register(
    entityType: string,
    label: string | null,
    valueRepository: IToolsCustomFieldValueRepository,
  ): Promise<void> {
    this.valueRepositories.set(entityType, valueRepository);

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

  /** The value repository `entityType` registered at boot; throws when it never registered one. */
  valueRepositoryFor(entityType: string): IToolsCustomFieldValueRepository {
    const valueRepository = this.valueRepositories.get(entityType);
    if (!valueRepository) {
      throw new Error(
        `No custom-field value repository registered for entityType "${entityType}" — only a module generated with hasCustomFields registers one at boot`,
      );
    }
    return valueRepository;
  }
}
