/**
 * Resolves `tools.custom_field_definition` metadata for a requesting entity type and reduces it
 * to the published `ToolsCustomFieldDefinitionSnapshot`. Fail-closed throughout: a definition or
 * group that is missing, soft-deleted (the base repository does not filter `deletedAt`) or not
 * associated with `entityType` (array-contains on `custom_field_group.entity_types`, no
 * `IS NULL OR` branch) is rejected or left out, never defaulted.
 *
 * Every method takes the caller's `RepositoryOptions`: a value write validates inside an open
 * transaction, and a lookup without it would hold a second pooled connection while the
 * transaction's own is busy.
 *
 * The `IToolsCustomFieldDefinitionReader` adapter delegates here; the value validator and the
 * value-store adapter use it directly.
 *
 * @rule BR-TOOLS-CUSTOM-FIELD-004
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
import { QueryStatement, type RepositoryOptions } from '@aurorajs.dev/core-back';
import type {
  ToolsCustomFieldDefinitionSnapshot,
  ToolsCustomFieldOptionSnapshot,
} from '@bridges/tools/custom-field/index.js';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ToolsCustomFieldDefinitionResolverService {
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
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot> {
    const definition = await this.findByIdService.main(definitionId, undefined, {
      repositoryOptions,
    });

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

    return this.assertAssociated(definition, entityType, repositoryOptions);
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
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot> {
    const definition = await this.findService.main(
      { where: { key: { eq: key } } } satisfies QueryStatement,
      undefined,
      { repositoryOptions },
    );

    if (!definition || definition.deletedAt) {
      throw new NotFoundException({
        statusCode: 404,
        message: `ToolsCustomFieldDefinition with key: ${key}, not found`,
        translation: 'tools.error.customFieldDefinitionKeyNotFound',
        placeholders: { key },
      });
    }

    return this.assertAssociated(definition, entityType, repositoryOptions);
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
  async listRequiredDefinitions(
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot[]> {
    const associatedGroupIds = await this.listAssociatedGroupIds(entityType, repositoryOptions);

    if (associatedGroupIds.length === 0) {
      return [];
    }

    const definitions = await this.getDefinitionsService.main(
      {
        where: {
          groupId: { in: associatedGroupIds },
          required: { eq: true },
        },
      } satisfies QueryStatement,
      undefined,
      { repositoryOptions },
    );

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
   * what a reader needs to translate persisted value rows back to their keys, or to enumerate the
   * fields an entity currently carries. Same fail-closed rules as `listRequiredDefinitions`.
   * Deterministic order: definition `sort` ascending, NULLs last, then `key`.
   */
  async listActiveDefinitions(
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot[]> {
    const associatedGroupIds = await this.listAssociatedGroupIds(entityType, repositoryOptions);

    if (associatedGroupIds.length === 0) {
      return [];
    }

    const definitions = await this.getDefinitionsService.main(
      { where: { groupId: { in: associatedGroupIds } } } satisfies QueryStatement,
      undefined,
      { repositoryOptions },
    );

    return definitions
      .filter((definition) => !definition.deletedAt)
      .sort(
        (a, b) =>
          (a.sort ?? Number.POSITIVE_INFINITY) - (b.sort ?? Number.POSITIVE_INFINITY) ||
          a.key.localeCompare(b.key),
      )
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
  async listActiveOptionIds(
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<string[]> {
    const options = await this.getOptionsService.main(
      { where: { definitionId: { eq: definitionId } } } satisfies QueryStatement,
      undefined,
      { repositoryOptions },
    );

    return options.filter((option) => !option.deletedAt).map((option) => option.id);
  }

  /**
   * The ACTIVE options of `definitionId` with the code and the translatable label a consumer needs
   * to offer them (`listActiveOptionIds` only answers membership). Ordered by `code`.
   */
  async listActiveOptions(
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldOptionSnapshot[]> {
    const options = await this.getOptionsService.main(
      { where: { definitionId: { eq: definitionId } } } satisfies QueryStatement,
      undefined,
      { repositoryOptions },
    );

    return options
      .filter((option) => !option.deletedAt)
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((option) => ({
        id: option.id,
        code: option.code,
        labelI18n: option.labelI18n ?? null,
      }));
  }

  // Soft-deleted groups are still returned by the base repository, so `deletedAt` is filtered
  // here. Plain `contains`, no `IS NULL OR` branch (fail-closed).
  private async listAssociatedGroupIds(
    entityType: string,
    repositoryOptions: RepositoryOptions | undefined,
  ): Promise<string[]> {
    const groups = await this.getGroupsService.main(
      { where: { entityTypes: { contains: entityType } } } satisfies QueryStatement,
      undefined,
      { repositoryOptions },
    );

    return groups.filter((group) => !group.deletedAt).map((group) => group.id);
  }

  // Checked AFTER the existence check so a missing definition surfaces its own, more specific
  // error. Plain `contains`, deliberately no `IS NULL OR` branch: a NULL/empty entity_types row
  // never matches (fail-closed). A soft-deleted group is still returned by the base repository,
  // so `deletedAt` is checked explicitly.
  private async assertAssociated(
    definition: ToolsCustomFieldDefinition,
    entityType: string,
    repositoryOptions: RepositoryOptions | undefined,
  ): Promise<ToolsCustomFieldDefinitionSnapshot> {
    const group = await this.findGroupService.main(
      {
        where: {
          id: { eq: definition.groupId },
          entityTypes: { contains: entityType },
        },
      } satisfies QueryStatement,
      undefined,
      { repositoryOptions },
    );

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
