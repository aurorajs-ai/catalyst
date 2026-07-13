/**
 * Supplier-side adapter for the `IIamCustomFieldDefinitionReader` port
 * (design.md D1). Resolves a `tools.custom_field_definition` by id, reduces
 * it to the consumer-shaped DTO, and rejects explicitly — never defaulting
 * silently — when the definition is missing/soft-deleted OR its
 * `custom_field_group` is not associated (via `custom_field_group_entity`)
 * with the requesting `entityType`.
 *
 * Zero-leak variant: registered in `ToolsModule.providers` (not
 * `BridgesModule`), so `ToolsFindCustomFieldDefinitionByIdService` and
 * `ToolsFindCustomFieldGroupEntityService` never need to be exported
 * wholesale. `BridgesModule` maps the port token via `useExisting` from the
 * exported adapter — mirrors `ToolsKeyValueConfigAdapter` /
 * `OAuthClientReaderAdapter`.
 *
 * Uses the internal *Services* (not the *Handlers*) directly, like
 * `OAuthClientReaderAdapter`, so the adapter owns the not-found error shape
 * instead of inheriting the handler's generic message.
 *
 * See: openspec/changes/add-custom-fields/design.md — D1.
 */
import {
  ToolsFindCustomFieldDefinitionByIdService,
  ToolsGetCustomFieldDefinitionsService,
} from '@app/tools/custom-field-definition';
import {
  ToolsFindCustomFieldGroupEntityService,
  ToolsGetCustomFieldGroupEntitiesService,
} from '@app/tools/custom-field-group-entity';
import { ToolsGetCustomFieldOptionsService } from '@app/tools/custom-field-option';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { IamCustomFieldDefinition, IIamCustomFieldDefinitionReader } from '@bridges/iam/custom-field';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsCustomFieldDefinitionReaderAdapter implements IIamCustomFieldDefinitionReader {
  constructor(
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
    private readonly findGroupEntityService: ToolsFindCustomFieldGroupEntityService,
    private readonly getGroupEntitiesService: ToolsGetCustomFieldGroupEntitiesService,
    private readonly getDefinitionsService: ToolsGetCustomFieldDefinitionsService,
    private readonly getOptionsService: ToolsGetCustomFieldOptionsService,
  ) {}

  async resolveDefinition(
    definitionId: string,
    entityType: string,
  ): Promise<IamCustomFieldDefinition> {
    const definition = await this.findByIdService.main(definitionId);

    // The base DrizzleRepository.findById does NOT auto-exclude soft-deleted
    // rows (no deletedAt filtering happens anywhere in the criteria/repository
    // layer) — `deletedAt` must be checked explicitly here, or a soft-deleted
    // definition would resolve as if it were still active (design.md D6: "the
    // reader raises not-found/inactive, so they stop surfacing").
    if (!definition || definition.deletedAt) {
      throw new NotFoundException({
        message: `ToolsCustomFieldDefinition with id: ${definitionId}, not found`,
        translation: 'tools.error.customFieldDefinitionNotFound',
        placeholders: { id: definitionId },
      });
    }

    // Task 4.6/4.7 — a definition that exists is still rejected when its
    // group has not been associated (custom_field_group_entity) with the
    // requesting entityType. Checked AFTER the existence check so a missing
    // definition surfaces its own, more specific error.
    const groupEntity = await this.findGroupEntityService.main({
      where: {
        groupId: { eq: definition.groupId },
        entityType: { eq: entityType },
      },
    } satisfies QueryStatement);

    // Same gotcha as the definition check above — a disassociated
    // (soft-deleted) custom_field_group_entity row is still returned by the
    // base repository unless deletedAt is checked explicitly.
    if (!groupEntity || groupEntity.deletedAt) {
      throw new NotFoundException({
        message: `ToolsCustomFieldDefinition with id: ${definitionId}, not associated with entityType: ${entityType}`,
        translation: 'tools.error.customFieldDefinitionNotAssociated',
        placeholders: { id: definitionId, entityType },
      });
    }

    return {
      id: definition.id,
      key: definition.key,
      type: definition.type,
      scale: definition.scale ?? null,
      required: definition.required,
      searchable: definition.searchable,
      filterable: definition.filterable,
      labelI18N: definition.labelI18N ?? null,
    };
  }

  /**
   * Task 5.14/5.15 (design.md D6 / FIX F3) — resolves every `required: true`
   * definition among the groups currently associated with `entityType`, so a
   * consumer can detect an OMITTED required definition at the value-submission
   * boundary (not just a null value for one it happened to submit).
   *
   * Same lifecycle rule as `resolveDefinition`: soft-deleted definitions and
   * disassociated (soft-deleted) group-entity rows are excluded explicitly —
   * the base repository does not auto-filter `deletedAt`.
   */
  async listRequiredDefinitions(entityType: string): Promise<IamCustomFieldDefinition[]> {
    const groupEntities = await this.getGroupEntitiesService.main({
      where: { entityType: { eq: entityType } },
    } satisfies QueryStatement);

    const associatedGroupIds = groupEntities
      .filter((groupEntity) => !groupEntity.deletedAt)
      .map((groupEntity) => groupEntity.groupId);

    if (associatedGroupIds.length === 0) {
      return [];
    }

    const definitions = await this.getDefinitionsService.main({
      where: {
        groupId: { in: associatedGroupIds },
        required: { eq: true },
      },
    } satisfies QueryStatement);

    // Defensive re-check, same posture as `resolveDefinition`'s explicit
    // `deletedAt` guard above: never trust the query alone to have applied
    // `required`/`deletedAt` — filter client-side too, so a query-building
    // regression fails closed (hides a definition) rather than open (leaks a
    // non-required or soft-deleted one into the "required" set).
    return definitions
      .filter((definition) => definition.required && !definition.deletedAt)
      .map((definition) => ({
        id: definition.id,
        key: definition.key,
        type: definition.type,
        scale: definition.scale ?? null,
        required: definition.required,
        searchable: definition.searchable,
        filterable: definition.filterable,
        labelI18N: definition.labelI18N ?? null,
      }));
  }

  /**
   * Resolves the ACTIVE `custom_field_option.id`s for `definitionId` — the
   * membership set a SELECT/MULTISELECT submission's option id(s) MUST
   * belong to (design.md D1 extension, cross-BC ports read-port variant).
   *
   * Same lifecycle rule as `resolveDefinition`/`listRequiredDefinitions`:
   * `deletedAt` is checked explicitly, the base repository does not
   * auto-exclude soft-deleted rows.
   */
  async listActiveOptionIds(definitionId: string): Promise<string[]> {
    const options = await this.getOptionsService.main({
      where: { definitionId: { eq: definitionId } },
    } satisfies QueryStatement);

    return options.filter((option) => !option.deletedAt).map((option) => option.id);
  }
}
