/**
 * Open-host supplier-territory read port: resolves `tools.custom_field_definition`
 * metadata for ANY requesting entity type, without the reader needing to know
 * `tools`' internal model (`ToolsCustomFieldDefinition`, `ToolsCustomFieldGroup`,
 * `ToolsCustomFieldOption`, ...).
 *
 * Platform-capability read-port variant (see the cross-BC ports skill,
 * "Port variants" — the third, supplier-territory READ variant): `tools` is a
 * platform-capability BC and this contract is consumer-agnostic — every
 * method discriminates the caller purely by an `entityType` parameter, and
 * the returned snapshot carries no consumer-specific projection. That is why
 * this port lives in the SUPPLIER's territory
 * (`@bridges/tools/custom-field/ports/`) instead of a consumer's: `tools`
 * owns and evolves a single contract that ANY future consumer injects by one
 * stable token (`TOOLS_CUSTOM_FIELD_DEFINITION_READER`) — zero new port, zero
 * new bridge provider, zero edit to the hand-written `bridges.module.ts`
 * composition root.
 *
 * Every method takes an optional trailing `RepositoryOptions`: a caller validating inside an
 * open transaction passes it so the lookup runs on that transaction's connection.
 *
 * Fail-closed semantics apply to every method: a definition or group that
 * does not exist, is soft-deleted, or is not associated with the requesting
 * `entityType` is REJECTED explicitly — never defaulted silently.
 */
import type { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** Minimal, consumer-agnostic snapshot of a `custom_field_definition`'s metadata. */
export interface ToolsCustomFieldDefinitionSnapshot {
  id: string;
  key: string;
  type: ToolsCustomFieldDefinitionTypeEnum;
  scale: number | null;
  required: boolean;
  searchable: boolean;
  filterable: boolean;
  labelI18n: Record<string, string> | null;
}

/** An ACTIVE option of a SELECT/MULTISELECT definition: the stored id, its machine code and label. */
export interface ToolsCustomFieldOptionSnapshot {
  id: string;
  code: string;
  labelI18n: Record<string, string> | null;
}

export interface IToolsCustomFieldDefinitionReader {
  /**
   * Resolves a `custom_field_definition`'s snapshot, scoped to `entityType`
   * — the requesting aggregate's `aggregateName` (e.g. `"IamTag"`), the same
   * discriminator stored (as an array element) in
   * `custom_field_group.entityTypes`.
   *
   * Rejects (`NotFoundException`), never defaulting silently, when: the
   * definition does not exist or is soft-deleted, OR its
   * `custom_field_group`'s `entityTypes` does not contain `entityType`
   * (array-contains, fail-closed — a group with a NULL/empty `entityTypes`
   * never matches any `entityType`).
   */
  resolveDefinition(
    definitionId: string,
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot>;

  /**
   * Resolves every `required: true` definition among the
   * `custom_field_group`s whose `entityTypes` currently contains
   * `entityType` (array-contains). Lets a consumer enforcing "required at
   * value-submission boundary" detect an OMITTED required definition — not
   * only a null value for one that was submitted, which `resolveDefinition`
   * alone cannot answer (it only resolves a definition the caller already
   * knows the id of). Same fail-closed lifecycle rule as `resolveDefinition`:
   * soft-deleted definitions and disassociated/soft-deleted groups are
   * excluded.
   */
  listRequiredDefinitions(
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot[]>;

  /**
   * Resolves the ACTIVE (non-soft-deleted) `custom_field_option.id`s that
   * belong to `definitionId` — the membership set a SELECT/MULTISELECT
   * submission's `value_option_id(s)` MUST be a subset of, so a consumer can
   * reject (fail closed, BEFORE any upsert) an option id that belongs to a
   * DIFFERENT definition or has been soft-deleted.
   */
  listActiveOptionIds(
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<string[]>;

  /**
   * Resolves every ACTIVE definition (required or not) of the `custom_field_group`s whose
   * `entityTypes` currently contains `entityType` — the fields the entity carries right now.
   * Same fail-closed semantics as `listRequiredDefinitions`: a soft-deleted definition, and a
   * soft-deleted or disassociated group, are left out. Deterministic order: definition `sort`
   * ascending (NULLs last), then `key`. An entity with no definition yields `[]`.
   */
  listActiveDefinitions(
    entityType: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldDefinitionSnapshot[]>;

  /**
   * The ACTIVE options of `definitionId` (id, code, labelI18n), ordered by code. Lets a consumer
   * offer the choices of a SELECT definition; `listActiveOptionIds` only answers membership.
   */
  listActiveOptions(
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldOptionSnapshot[]>;
}
