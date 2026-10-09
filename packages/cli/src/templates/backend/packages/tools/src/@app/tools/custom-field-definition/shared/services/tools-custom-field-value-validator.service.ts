/**
 * The single validator of custom-field values. Every write — the generated form's create/update
 * and any other bounded context writing through `IToolsCustomFieldValueStore` — builds its plan
 * here, so the rules below exist once. `buildWritePlan` has no side effects: it rejects or returns
 * the upserts and deletes for the caller to apply.
 *
 *  1. reject a duplicated identifier in the same submission;
 *  2. resolve every definition, fail-closed, scoped to `entityType` (by id or by key);
 *  3. route each non-empty value to its typed column, with a type guard per definition type;
 *  4. check SELECT/MULTISELECT option ids against the definition's OWN active options;
 *  5. check required definitions over the RESULTING state (persisted ⊕ submitted).
 */
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import { Crypt, type RepositoryOptions } from '@aurorajs.dev/core-back';
import type {
  ToolsCustomFieldDefinitionSnapshot,
  ToolsCustomFieldTypedValue,
  ToolsCustomFieldValueColumns,
} from '@bridges/tools/custom-field/index.js';
import { BadRequestException, Injectable } from '@nestjs/common';
import { ToolsCustomFieldDefinitionResolverService } from './tools-custom-field-definition-resolver.service.js';

export interface ToolsCustomFieldValueValidationInput {
  entityType: string;
  /** Whether each `identifier` is a definition id (generated form) or a definition key. */
  identifiedBy: 'definitionId' | 'key';
  submissions: readonly { identifier: string; value?: unknown }[];
  /** Definition ids already stored for the item — empty for a create. */
  persistedDefinitionIds: readonly string[];
  /** The write's options; every definition lookup runs on its transaction. */
  repositoryOptions: RepositoryOptions;
}

export interface ToolsCustomFieldValueWritePlan {
  upserts: (ToolsCustomFieldValueColumns & { definitionId: string })[];
  /** Definition ids whose stored value is removed. */
  deletes: string[];
}

const EMPTY_COLUMNS: ToolsCustomFieldValueColumns = {
  valueText: null,
  valueNumber: null,
  valueDate: null,
  valueBoolean: null,
  valueOptionId: null,
  valueOptionIds: null,
  valueEncrypted: null,
};

@Injectable()
export class ToolsCustomFieldValueValidatorService {
  constructor(private readonly definitionReader: ToolsCustomFieldDefinitionResolverService) {}

  /**
   * @rule BR-TOOLS-CUSTOM-FIELD-006 — required check over the resulting state.
   * @rule BR-TOOLS-CUSTOM-FIELD-007 — an ENCRYPTED value must be a string, stored as ciphertext.
   */
  async buildWritePlan(
    input: ToolsCustomFieldValueValidationInput,
  ): Promise<ToolsCustomFieldValueWritePlan> {
    const seenIdentifiers = new Set<string>();
    for (const { identifier } of input.submissions) {
      if (seenIdentifiers.has(identifier)) {
        throw new BadRequestException({
          statusCode: 400,
          message: `Duplicated custom field definitionId "${identifier}" in the submitted values`,
          translation: 'tools.error.customFieldValueDuplicateDefinition',
          placeholders: { definitionId: identifier },
        });
      }
      seenIdentifiers.add(identifier);
    }

    const resultingDefinitionIds = new Set(input.persistedDefinitionIds);
    const upserts: ToolsCustomFieldValueWritePlan['upserts'] = [];
    const deletes: string[] = [];

    for (const submission of input.submissions) {
      const definition =
        input.identifiedBy === 'key'
          ? await this.definitionReader.resolveDefinitionByKey(
              submission.identifier,
              input.entityType,
              input.repositoryOptions,
            )
          : await this.definitionReader.resolveDefinition(
              submission.identifier,
              input.entityType,
              input.repositoryOptions,
            );

      const isEmpty =
        submission.value === null ||
        submission.value === undefined ||
        (Array.isArray(submission.value) && submission.value.length === 0);

      if (isEmpty) {
        resultingDefinitionIds.delete(definition.id);
        deletes.push(definition.id);
        continue;
      }

      resultingDefinitionIds.add(definition.id);
      upserts.push({
        definitionId: definition.id,
        ...(await this.routeValue(definition, submission.value, input.repositoryOptions)),
      });
    }

    const requiredDefinitions = await this.definitionReader.listRequiredDefinitions(
      input.entityType,
      input.repositoryOptions,
    );
    const missingKeys = requiredDefinitions
      .filter((definition) => !resultingDefinitionIds.has(definition.id))
      .map((definition) => definition.key)
      .join(', ');
    if (missingKeys) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Missing required custom field value(s): ${missingKeys}`,
        translation: 'tools.error.customFieldValueRequired',
        placeholders: { keys: missingKeys },
      });
    }

    return { upserts, deletes };
  }

  /** The stored value of `definition` read from its own typed column; `null` when that column is empty. */
  toTypedValue(
    definition: ToolsCustomFieldDefinitionSnapshot,
    row: ToolsCustomFieldValueColumns,
  ): ToolsCustomFieldTypedValue | null {
    switch (definition.type) {
      case ToolsCustomFieldDefinitionTypeEnum.TEXT:
        return row.valueText;
      case ToolsCustomFieldDefinitionTypeEnum.NUMBER:
        return row.valueNumber === null ? null : Number(row.valueNumber);
      case ToolsCustomFieldDefinitionTypeEnum.DATE:
        return row.valueDate;
      case ToolsCustomFieldDefinitionTypeEnum.BOOLEAN:
        return row.valueBoolean;
      case ToolsCustomFieldDefinitionTypeEnum.SELECT:
        return row.valueOptionId;
      case ToolsCustomFieldDefinitionTypeEnum.MULTISELECT:
        return row.valueOptionIds;
      case ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED:
        return row.valueEncrypted;
      default:
        return null;
    }
  }

  private async routeValue(
    definition: ToolsCustomFieldDefinitionSnapshot,
    value: unknown,
    repositoryOptions: RepositoryOptions,
  ): Promise<ToolsCustomFieldValueColumns> {
    switch (definition.type) {
      case ToolsCustomFieldDefinitionTypeEnum.TEXT: {
        if (typeof value === 'object') {
          throw this.invalidType(
            definition,
            `expects a primitive value, received: ${Array.isArray(value) ? 'an array' : 'an object'}`,
          );
        }
        return { ...EMPTY_COLUMNS, valueText: String(value) };
      }

      case ToolsCustomFieldDefinitionTypeEnum.NUMBER: {
        const numeric = typeof value === 'number' ? value : Number(value);
        if (Number.isNaN(numeric)) {
          throw this.invalidType(definition, `expects a numeric value, received: ${String(value)}`);
        }
        return { ...EMPTY_COLUMNS, valueNumber: numeric.toFixed(definition.scale ?? 0) };
      }

      case ToolsCustomFieldDefinitionTypeEnum.DATE: {
        // Strings only: String() of a JS Date is a locale-formatted text Date.parse accepts.
        if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
          throw this.invalidType(
            definition,
            `expects a parseable date string, received: ${typeof value === 'string' ? value : typeof value}`,
          );
        }
        return { ...EMPTY_COLUMNS, valueDate: value };
      }

      case ToolsCustomFieldDefinitionTypeEnum.BOOLEAN: {
        if (typeof value !== 'boolean') {
          throw this.invalidType(definition, `expects a boolean value, received: ${typeof value}`);
        }
        return { ...EMPTY_COLUMNS, valueBoolean: value };
      }

      case ToolsCustomFieldDefinitionTypeEnum.SELECT: {
        if (typeof value !== 'string') {
          throw this.invalidType(
            definition,
            `expects a single option id (string), received: ${typeof value}`,
          );
        }
        await this.assertKnownOptionIds(definition, [value], repositoryOptions);
        return { ...EMPTY_COLUMNS, valueOptionId: value };
      }

      case ToolsCustomFieldDefinitionTypeEnum.MULTISELECT: {
        if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
          throw this.invalidType(
            definition,
            `expects an array of option ids (strings), received: ${typeof value}`,
          );
        }
        await this.assertKnownOptionIds(definition, value as string[], repositoryOptions);
        return { ...EMPTY_COLUMNS, valueOptionIds: value as string[] };
      }

      case ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED: {
        if (typeof value !== 'string') {
          throw this.invalidType(definition, `expects a string value, received: ${typeof value}`);
        }
        // The only place plaintext becomes ciphertext: value rows never pass through
        // sanitizeRecord, so no FieldSchema handler encrypts them on the way in.
        return { ...EMPTY_COLUMNS, valueEncrypted: Crypt.encryptWithAuroraPublicKey(value) };
      }

      default:
        throw this.invalidType(definition, `has an unsupported type: ${String(definition.type)}`);
    }
  }

  private async assertKnownOptionIds(
    definition: ToolsCustomFieldDefinitionSnapshot,
    optionIds: readonly string[],
    repositoryOptions: RepositoryOptions,
  ): Promise<void> {
    const activeOptionIds = new Set(
      await this.definitionReader.listActiveOptionIds(definition.id, repositoryOptions),
    );
    const unknownOptionIds = optionIds.filter((optionId) => !activeOptionIds.has(optionId));
    if (unknownOptionIds.length === 0) return;

    throw new BadRequestException({
      statusCode: 400,
      message: `Custom field "${definition.key}" received option id(s) not in its active option catalog: ${unknownOptionIds.join(', ')}`,
      translation: 'tools.error.customFieldValueInvalidOption',
      placeholders: { key: definition.key, optionIds: unknownOptionIds.join(', ') },
    });
  }

  // `statusCode` in the body is what lets @nestjs/apollo surface the error as a GraphQL 400
  // instead of masking it as a 500.
  private invalidType(
    definition: ToolsCustomFieldDefinitionSnapshot,
    detail: string,
  ): BadRequestException {
    return new BadRequestException({
      statusCode: 400,
      message: `Custom field "${definition.key}" ${detail}`,
      translation: 'tools.error.customFieldValueInvalidType',
      placeholders: { key: definition.key },
    });
  }
}
