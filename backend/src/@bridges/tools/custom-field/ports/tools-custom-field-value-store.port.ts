/**
 * Open-host supplier-territory port that saves and reads the custom-field values of ONE item of a
 * `hasCustomFields` entity. It is the only write path for those values: the generated form
 * create/update (values identified by `definitionId`) and any other bounded context writing
 * programmatically (values identified by the definition's immutable `key`, e.g. a backend handler
 * filling fields after OCR) both end in the same `tools` validator, so both get the same type
 * routing, option-membership check and required check over the resulting state.
 *
 * `entityType` is the consuming aggregate's `aggregateName` (e.g. `FixtureCustomFieldChild`); it
 * must have been registered at boot through `IToolsCustomFieldEntityRegistrar.register`, or every
 * call rejects. `itemId` is the id of the item's own row.
 *
 * Transaction contract: when `repositoryOptions.transaction` is present, every read of a save
 * or read call — the item's value rows, the definitions and the options — and every write runs on
 * it; the caller owns commit and rollback, so it can write its own rows and the values
 * atomically. Without it, a save opens its own transaction and runs everything on it, so a
 * multi-value write is all-or-nothing and holds a single pooled connection.
 *
 * Not for: bulk writes (one item per call), reading plaintext of an ENCRYPTED value (the read
 * returns the stored ciphertext; decrypt with `Crypt.decryptWithAuroraPrivateKey` at the point of
 * use), nor managing definitions/options (the `tools` admin API owns those).
 */
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** One submitted value, identified by its definition id (the generated form's shape). */
export interface ToolsCustomFieldValueSubmission {
  definitionId: string;
  // Optional to mirror the GraphQL-codegen'd input type, where a nullable field may be omitted.
  value?: unknown;
}

/**
 * The value of one definition as stored: TEXT/DATE/SELECT/ENCRYPTED → string (ENCRYPTED is the
 * ciphertext), NUMBER → number, BOOLEAN → boolean, MULTISELECT → option ids.
 */
export type ToolsCustomFieldTypedValue = string | number | boolean | string[];

/**
 * `create` checks required definitions against the submission alone; `update` merges it over the
 * item's persisted values first (the resulting-state rule).
 */
export type ToolsCustomFieldValueSaveMode = 'create' | 'update';

export interface IToolsCustomFieldValueStore {
  /**
   * Programmatic write of an EXISTING item: `values` maps definition `key` → value. A `null`
   * value (or `[]` for MULTISELECT) deletes that value; a key left out, or set to `undefined`,
   * keeps its persisted value. A DATE value must be a date string.
   * Runs in `update` mode. Rejects (nothing written) an unknown, soft-deleted or unassociated key
   * (404), a value of the wrong type or an unknown option (400), and a required definition missing
   * from the resulting state (400).
   */
  saveByKey(
    entityType: string,
    itemId: string,
    values: Record<string, unknown>,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void>;

  /**
   * The generated form's write: same validation as `saveByKey`, with values identified by
   * `definitionId` and a duplicated `definitionId` rejected (400).
   */
  saveByDefinitionId(
    entityType: string,
    itemId: string,
    submissions: readonly ToolsCustomFieldValueSubmission[] | null | undefined,
    mode: ToolsCustomFieldValueSaveMode,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void>;

  /**
   * The item's values as `key` → typed value. Fail-closed: a stored value whose definition is
   * soft-deleted, or whose group is no longer associated with `entityType`, is left out.
   */
  readByKey(
    entityType: string,
    itemId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<Record<string, ToolsCustomFieldTypedValue>>;
}
