/**
 * Supplier-side adapter for the `IToolsCustomFieldDefinitionReader` open-host
 * port (design.md D1; relocated to supplier territory by
 * open-host-custom-field-reader-port). Resolves a `tools.custom_field_definition`
 * by id, reduces it to the published DTO, and rejects explicitly — never
 * defaulting silently — when the definition is missing/soft-deleted OR its
 * `custom_field_group` is not associated with the requesting `entityType`.
 *
 * remodel-custom-field-group-association (design.md D2/D6): the association
 * check switched from a `custom_field_group_entity` pivot lookup to an
 * array-contains query on `custom_field_group.entity_types` — plain
 * `{ contains: entityType }`, deliberately with NO `IS NULL OR` branch (a
 * NULL/empty `entity_types` means "associated to nothing", the opposite of
 * the `tenantIds` precedent's "visible to all" semantics — see design.md D2).
 *
 * Zero-leak variant: registered in `ToolsModule.providers` (not
 * `BridgesModule`), so `ToolsFindCustomFieldDefinitionByIdService` and
 * `ToolsFindCustomFieldGroupService` never need to be exported wholesale.
 * `BridgesModule` maps the port token via `useExisting` from the exported
 * adapter — mirrors `ToolsKeyValueConfigAdapter` / `OAuthClientReaderAdapter`.
 *
 * Uses the internal *Services* (not the *Handlers*) directly, like
 * `OAuthClientReaderAdapter`, so the adapter owns the not-found error shape
 * instead of inheriting the handler's generic message.
 *
 * See: openspec/changes/add-custom-fields/design.md — D1.
 * See: openspec/changes/remodel-custom-field-group-association/design.md — D2/D6.
 */
import { ToolsCustomFieldDefinition } from '@api/graphql.js';
import {
  ToolsFindCustomFieldDefinitionByIdService,
  ToolsFindCustomFieldDefinitionService,
  ToolsGetCustomFieldDefinitionsService,
} from '@app/tools/custom-field-definition/index.js';
import {
  ToolsFindCustomFieldGroupService,
  ToolsGetCustomFieldGroupsService,
} from '@app/tools/custom-field-group/index.js';
import { ToolsGetCustomFieldOptionsService } from '@app/tools/custom-field-option/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldDefinitionReader,
  ToolsCustomFieldDefinitionSnapshot,
} from '@bridges/tools/custom-field/index.js';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsCustomFieldDefinitionReaderAdapter implements IToolsCustomFieldDefinitionReader {
  constructor(
    private readonly findByIdService: ToolsFindCustomFieldDefinitionByIdService,
    private readonly findService: ToolsFindCustomFieldDefinitionService,
    private readonly findGroupService: ToolsFindCustomFieldGroupService,
    private readonly getGroupsService: ToolsGetCustomFieldGroupsService,
    private readonly getDefinitionsService: ToolsGetCustomFieldDefinitionsService,
    private readonly getOptionsService: ToolsGetCustomFieldOptionsService,
  ) {}

  async resolveDefinition(
    definitionId: string,
    entityType: string,
  ): Promise<ToolsCustomFieldDefinitionSnapshot> {
    const definition = await this.findByIdService.main(definitionId);

    // The base DrizzleRepository.findById does NOT auto-exclude soft-deleted
    // rows (no deletedAt filtering happens anywhere in the criteria/repository
    // layer) — `deletedAt` must be checked explicitly here, or a soft-deleted
    // definition would resolve as if it were still active (design.md D6: "the
    // reader raises not-found/inactive, so they stop surfacing").
    if (!definition || definition.deletedAt) {
      throw new NotFoundException({
        statusCode: 404,
        message: `ToolsCustomFieldDefinition with id: ${definitionId}, not found`,
        translation: 'tools.error.customFieldDefinitionNotFound',
        placeholders: { id: definitionId },
      });
    }

    return this.assertAssociated(definition, entityType);
  }

  /**
   * Key-based twin of `resolveDefinition`, for a caller that identifies a definition by its
   * immutable, globally unique `key` (programmatic writers, e.g. a backend handler after OCR).
   * Same fail-closed lifecycle and association checks; only the not-found error differs, so it
   * names the key the caller sent.
   */
  async resolveDefinitionByKey(
    key: string,
    entityType: string,
  ): Promise<ToolsCustomFieldDefinitionSnapshot> {
    const definition = await this.findService.main({
      where: { key: { eq: key } },
    } satisfies QueryStatement);

    if (!definition || definition.deletedAt) {
      throw new NotFoundException({
        statusCode: 404,
        message: `ToolsCustomFieldDefinition with key: ${key}, not found`,
        translation: 'tools.error.customFieldDefinitionKeyNotFound',
        placeholders: { key },
      });
    }

    return this.assertAssociated(definition, entityType);
  }

  /**
   * Task 5.14/5.15 (design.md D6 / FIX F3), array-contains resolution per
   * remodel-custom-field-group-association D2 — resolves every
   * `required: true` definition among the groups whose `entity_types`
   * contains `entityType`, so a consumer can detect an OMITTED required
   * definition at the value-submission boundary (not just a null value for
   * one it happened to submit).
   *
   * Same lifecycle rule as `resolveDefinition`: soft-deleted definitions and
   * soft-deleted groups are excluded explicitly — the base repository does
   * not auto-filter `deletedAt`. Plain `contains`, no `IS NULL OR` branch —
   * a group with NULL/empty `entity_types` never contributes an id here
   * (fail-closed).
   */
  async listRequiredDefinitions(entityType: string): Promise<ToolsCustomFieldDefinitionSnapshot[]> {
    const groups = await this.getGroupsService.main({
      where: { entityTypes: { contains: entityType } },
    } satisfies QueryStatement);

    const associatedGroupIds = groups.filter((group) => !group.deletedAt).map((group) => group.id);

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
      .map((definition) => this.toSnapshot(definition));
  }

  /**
   * Every live definition (required or not) of the live groups associated with `entityType` —
   * what a reader needs to translate persisted value rows back to their keys. Same fail-closed
   * rules as `listRequiredDefinitions`.
   */
  async listDefinitions(entityType: string): Promise<ToolsCustomFieldDefinitionSnapshot[]> {
    const groups = await this.getGroupsService.main({
      where: { entityTypes: { contains: entityType } },
    } satisfies QueryStatement);

    const associatedGroupIds = groups.filter((group) => !group.deletedAt).map((group) => group.id);

    if (associatedGroupIds.length === 0) {
      return [];
    }

    const definitions = await this.getDefinitionsService.main({
      where: { groupId: { in: associatedGroupIds } },
    } satisfies QueryStatement);

    return definitions
      .filter((definition) => !definition.deletedAt)
      .map((definition) => this.toSnapshot(definition));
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
  // Checked AFTER the existence check so a missing definition surfaces its own, more specific
  // error. Plain `contains`, deliberately no `IS NULL OR` branch: a NULL/empty entity_types row
  // never matches (fail-closed). A soft-deleted group is still returned by the base repository,
  // so `deletedAt` is checked explicitly.
  private async assertAssociated(
    definition: ToolsCustomFieldDefinition,
    entityType: string,
  ): Promise<ToolsCustomFieldDefinitionSnapshot> {
    const group = await this.findGroupService.main({
      where: {
        id: { eq: definition.groupId },
        entityTypes: { contains: entityType },
      },
    } satisfies QueryStatement);

    if (!group || group.deletedAt) {
      throw new NotFoundException({
        statusCode: 404,
        message: `ToolsCustomFieldDefinition with id: ${definition.id}, not associated with entityType: ${entityType}`,
        translation: 'tools.error.customFieldDefinitionNotAssociated',
        placeholders: { id: definition.id, entityType },
      });
    }

    return this.toSnapshot(definition);
  }

  private toSnapshot(definition: ToolsCustomFieldDefinition): ToolsCustomFieldDefinitionSnapshot {
    return {
      id: definition.id,
      key: definition.key,
      type: definition.type,
      scale: definition.scale ?? null,
      required: definition.required,
      searchable: definition.searchable,
      filterable: definition.filterable,
      labelI18n: definition.labelI18n ?? null,
    };
  }
}
