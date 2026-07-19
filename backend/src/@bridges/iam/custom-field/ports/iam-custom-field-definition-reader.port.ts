/**
 * Consumer-side read port: resolves `tools.custom_field_definition` metadata
 * for an `iam` aggregate that opted into custom fields, without `@app/iam/`
 * importing `@app/tools/` directly (HR-BRIDGES-001).
 *
 * Read port: `iam` reduces the supplier's full `ToolsCustomFieldDefinition`
 * model to the minimal shape a consumer needs to route a submitted value into
 * its typed column, round it to `scale`, and build search predicates — the
 * Anti-Corruption Layer (design.md D1). Port lives in the consumer's
 * territory (`@bridges/iam/custom-field/ports/`), per the cross-BC ports
 * skill's "read port" variant.
 *
 * See: openspec/changes/add-custom-fields/design.md — D1.
 */
import type { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql';

/** The subset of a custom_field_definition's metadata any iam aggregate ever needs. */
export interface IamCustomFieldDefinition {
  id: string;
  key: string;
  type: ToolsCustomFieldDefinitionTypeEnum;
  scale: number | null;
  required: boolean;
  searchable: boolean;
  filterable: boolean;
  labelI18N: Record<string, string> | null;
}

export interface IIamCustomFieldDefinitionReader {
  /**
   * Resolves a `custom_field_definition`'s consumer-shaped metadata, scoped
   * to `entityType` — the requesting aggregate's `aggregateName` (e.g.
   * `"IamTag"`), the same discriminator stored (as an array element) in
   * `custom_field_group.entityTypes` (remodel-custom-field-group-association,
   * design.md D2 — replaces the retired `custom_field_group_entity` pivot).
   *
   * Rejects explicitly (`NotFoundException`), never defaulting silently,
   * when: the definition does not exist or is soft-deleted/inactive, OR its
   * `custom_field_group`'s `entityTypes` does not contain `entityType`
   * (array-contains, fail-closed).
   */
  resolveDefinition(definitionId: string, entityType: string): Promise<IamCustomFieldDefinition>;

  /**
   * Resolves every `required: true` definition among the `custom_field_group`s
   * whose `entityTypes` currently contains `entityType` (array-contains).
   *
   * Added for task 5.14/5.15 (design.md D6 / FIX F3): a consumer enforcing
   * "required at value-submission boundary" needs the FULL required set for
   * its entity type — not just the definitions referenced in the incoming
   * submission — so it can detect an OMITTED required definition, not only a
   * null value for one that was submitted. `resolveDefinition` alone cannot
   * answer that (it only resolves a definition the caller already knows the
   * id of). Soft-deleted definitions and disassociated groups are excluded,
   * same lifecycle rule as `resolveDefinition` (design.md D6 lifecycle).
   */
  listRequiredDefinitions(entityType: string): Promise<IamCustomFieldDefinition[]>;

  /**
   * Resolves the ACTIVE (non-soft-deleted) `custom_field_option.id`s that
   * belong to `definitionId` — the membership set a SELECT/MULTISELECT
   * submission's `value_option_id(s)` MUST be a subset of.
   *
   * Added so the value-submission boundary can reject (fail closed, BEFORE
   * any upsert) an option id that belongs to a DIFFERENT definition or that
   * has been soft-deleted — today the submit handler stores whatever id it
   * receives without checking it actually exists in the definition's own
   * option catalog.
   */
  listActiveOptionIds(definitionId: string): Promise<string[]>;
}
