/**
 * Per-entity persistence contract for custom-field values. Each `hasCustomFields` module
 * implements it with its GENERATED value repository (the satellite table
 * `<bc>_<module>_custom_field_value`) and hands it to `tools` at boot through
 * `IToolsCustomFieldEntityRegistrar.register`. `tools` never imports a consumer's table: it reaches
 * every satellite table through this neutral shape, where `itemId` is the consumer's parent row id
 * (the implementation maps it to its own FK column, e.g. `customFieldChildId`).
 *
 * Every method receives the caller's `RepositoryOptions` and MUST pass `transaction` through to
 * the database call — the value store's atomicity and its required check depend on it.
 */
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

/** One typed column per definition type; exactly one is non-null in a stored row. */
export interface ToolsCustomFieldValueColumns {
  valueText: string | null;
  /** Decimal string, already rounded to the definition's `scale`. */
  valueNumber: string | null;
  valueDate: string | null;
  valueBoolean: boolean | null;
  valueOptionId: string | null;
  valueOptionIds: string[] | null;
  /** Ciphertext of an ENCRYPTED definition — never plaintext. */
  valueEncrypted: string | null;
}

export interface ToolsCustomFieldValueRow extends ToolsCustomFieldValueColumns {
  id: string;
  definitionId: string;
  /** Epoch millis — the satellite table's timestamp columns are bigint. */
  createdAt: number;
  updatedAt: number;
}

export interface IToolsCustomFieldValueRepository {
  /** Every persisted value row of `itemId`. */
  findByItemId(
    itemId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<ToolsCustomFieldValueRow[]>;

  /** Insert-or-update on the (item, definitionId) unique pair; `id`/`createdAt` are kept on conflict. */
  upsert(
    itemId: string,
    row: ToolsCustomFieldValueRow,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void>;

  /** Removes the one row of the (item, definitionId) pair, if any. */
  deleteByDefinitionId(
    itemId: string,
    definitionId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void>;
}
