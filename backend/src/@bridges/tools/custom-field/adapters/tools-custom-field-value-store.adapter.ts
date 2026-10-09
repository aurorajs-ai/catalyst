/**
 * Supplier-side adapter for the open-host `IToolsCustomFieldValueStore` port: the one entry point
 * for writing and reading custom-field values. Both save methods only translate their input and
 * hand it to `ToolsCustomFieldValueValidatorService`, so the generated form path and the
 * programmatic key path run the same validation.
 *
 * The item's rows live in the CONSUMER's satellite table; this adapter reaches it through the
 * value repository the consumer registered at boot (`ToolsCustomFieldEntityRegistrarAdapter`),
 * dispatching by `entityType`.
 *
 * Zero-leak variant: registered and exported in `ToolsModule`; `BridgesModule` maps
 * `TOOLS_CUSTOM_FIELD_VALUE_STORE` to it with `useExisting`.
 */
// File specifier, not the shared barrel, to keep the import graph acyclic (the validator imports
// the reader adapter from this folder).
import type { ToolsCustomFieldValueValidationInput } from '@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.js';
import { ToolsCustomFieldValueValidatorService } from '@app/tools/custom-field-definition/shared/services/tools-custom-field-value-validator.service.js';
import {
  DRIZZLE_CONNECTION,
  type DrizzleDatabaseLike,
  type RepositoryOptions,
  Uuid,
} from '@aurorajs.dev/core-back';
import { ToolsCustomFieldEntityRegistrarAdapter } from '@bridges/tools/custom-field-entity/adapters/tools-custom-field-entity-registrar.adapter.js';
import type {
  IToolsCustomFieldValueRepository,
  IToolsCustomFieldValueStore,
  ToolsCustomFieldTypedValue,
  ToolsCustomFieldValueSaveMode,
  ToolsCustomFieldValueSubmission,
} from '@bridges/tools/custom-field/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { ToolsCustomFieldDefinitionReaderAdapter } from './tools-custom-field-definition-reader.adapter.js';

@Injectable()
export class ToolsCustomFieldValueStoreAdapter implements IToolsCustomFieldValueStore {
  constructor(
    private readonly validator: ToolsCustomFieldValueValidatorService,
    private readonly definitionReader: ToolsCustomFieldDefinitionReaderAdapter,
    private readonly entityRegistrar: ToolsCustomFieldEntityRegistrarAdapter,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
  ) {}

  async saveByKey(
    entityType: string,
    itemId: string,
    values: Record<string, unknown>,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void> {
    await this.save(
      entityType,
      itemId,
      'key',
      Object.entries(values).map(([key, value]) => ({ identifier: key, value })),
      'update',
      repositoryOptions,
    );
  }

  async saveByDefinitionId(
    entityType: string,
    itemId: string,
    submissions: readonly ToolsCustomFieldValueSubmission[] | null | undefined,
    mode: ToolsCustomFieldValueSaveMode,
    repositoryOptions?: RepositoryOptions,
  ): Promise<void> {
    await this.save(
      entityType,
      itemId,
      'definitionId',
      (submissions ?? []).map(({ definitionId, value }) => ({ identifier: definitionId, value })),
      mode,
      repositoryOptions,
    );
  }

  async readByKey(
    entityType: string,
    itemId: string,
    repositoryOptions?: RepositoryOptions,
  ): Promise<Record<string, ToolsCustomFieldTypedValue>> {
    const valueRepository = this.entityRegistrar.valueRepositoryFor(entityType);
    const [rows, definitions] = await Promise.all([
      valueRepository.findByItemId(itemId, repositoryOptions),
      this.definitionReader.listDefinitions(entityType),
    ]);
    const definitionsById = new Map(definitions.map((definition) => [definition.id, definition]));

    const values: Record<string, ToolsCustomFieldTypedValue> = {};
    for (const row of rows) {
      // A row whose definition is no longer live for this entity is left out (fail closed).
      const definition = definitionsById.get(row.definitionId);
      if (!definition) continue;

      const value = this.validator.toTypedValue(definition, row);
      if (value !== null) values[definition.key] = value;
    }
    return values;
  }

  private async save(
    entityType: string,
    itemId: string,
    identifiedBy: ToolsCustomFieldValueValidationInput['identifiedBy'],
    submissions: ToolsCustomFieldValueValidationInput['submissions'],
    mode: ToolsCustomFieldValueSaveMode,
    repositoryOptions: RepositoryOptions | undefined,
  ): Promise<void> {
    const valueRepository = this.entityRegistrar.valueRepositoryFor(entityType);

    if (repositoryOptions?.transaction) {
      await this.validateAndWrite(
        valueRepository,
        entityType,
        itemId,
        identifiedBy,
        submissions,
        mode,
        repositoryOptions,
      );
      return;
    }

    // Without a caller transaction, the persisted-rows read and every write still share one.
    await this.db.transaction(async (tx) => {
      await this.validateAndWrite(
        valueRepository,
        entityType,
        itemId,
        identifiedBy,
        submissions,
        mode,
        { ...repositoryOptions, transaction: tx },
      );
    });
  }

  private async validateAndWrite(
    valueRepository: IToolsCustomFieldValueRepository,
    entityType: string,
    itemId: string,
    identifiedBy: ToolsCustomFieldValueValidationInput['identifiedBy'],
    submissions: ToolsCustomFieldValueValidationInput['submissions'],
    mode: ToolsCustomFieldValueSaveMode,
    repositoryOptions: RepositoryOptions,
  ): Promise<void> {
    const persistedRows =
      mode === 'update' ? await valueRepository.findByItemId(itemId, repositoryOptions) : [];

    const plan = await this.validator.buildWritePlan({
      entityType,
      identifiedBy,
      submissions,
      persistedDefinitionIds: persistedRows.map((row) => row.definitionId),
    });

    // createdAt/updatedAt are bigint epoch-millis columns on the satellite table.
    const now = Date.now();
    for (const upsert of plan.upserts) {
      await valueRepository.upsert(
        itemId,
        { id: Uuid.generate(), ...upsert, createdAt: now, updatedAt: now },
        repositoryOptions,
      );
    }
    for (const definitionId of plan.deletes) {
      await valueRepository.deleteByDefinitionId(itemId, definitionId, repositoryOptions);
    }
  }
}
