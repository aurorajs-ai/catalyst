/**
 * @aurora-catalyst-generated
 * @source cliter/fixture/custom-field-parent.aurora.yaml
 *
 * complete-custom-fields-capability, group 1, task 1.5 (design.md D2/D3). The
 * module's ONE generated validation point, shared by create and update-by-id
 * (D1) — every rejection here runs BEFORE any row is written:
 *  1. reject a duplicated definitionId in the same payload;
 *  2. resolve every submitted definition through `TOOLS_CUSTOM_FIELD_DEFINITION_READER`,
 *     scoped to entityType "FixtureCustomFieldParent" (fail-closed: unknown/soft-deleted/
 *     unassociated definitions reject through the port's own error);
 *  3. route each non-null value to its typed column, with a type guard per
 *     `custom_field_definition.type`;
 *  4. check SELECT/MULTISELECT option membership against the definition's
 *     OWN active options;
 *  5. run the required check over the RESULTING state — persisted rows
 *     (update only) merged with the submission (a submitted null removes,
 *     a submitted non-null replaces, an unsubmitted definition is kept).
 * `buildWritePlan` performs steps 1-5 and returns upserts/deletes with NO
 * side effects; `applyWritePlan` is the ONLY method that writes, inside the
 * caller's transaction (`tx`, threaded via `repositoryOptions.transaction`).
 */
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import { Crypt, Uuid } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldDefinitionReader,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  type ToolsCustomFieldDefinitionSnapshot,
} from '@bridges/tools/custom-field/index.js';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { FixtureDrizzleCustomFieldParentCustomFieldValueRepository } from '../../infrastructure/drizzle/fixture-drizzle-custom-field-parent-custom-field-value.repository.js';

export interface FixtureCustomFieldParentCustomFieldValueSubmission {
  definitionId: string;
  // Optional to mirror the GraphQL-codegen'd Input type (`@api/graphql.js`):
  // a nullable SDL field renders `value?: Nullable<JSON>`, and an Input
  // object may omit the key entirely. `isEmpty` below already treats
  // `undefined` the same as `null`.
  value?: unknown;
}

interface FixtureCustomFieldParentCustomFieldValueColumns {
  valueText: string | null;
  valueNumber: string | null;
  valueDate: string | null;
  valueBoolean: boolean | null;
  valueOptionId: string | null;
  valueOptionIds: string[] | null;
  valueEncrypted: string | null;
}

const EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS: FixtureCustomFieldParentCustomFieldValueColumns =
  {
    valueText: null,
    valueNumber: null,
    valueDate: null,
    valueBoolean: null,
    valueOptionId: null,
    valueOptionIds: null,
    valueEncrypted: null,
  };

export interface FixtureCustomFieldParentCustomFieldValueWritePlan {
  upserts: (FixtureCustomFieldParentCustomFieldValueColumns & { definitionId: string })[];
  deletes: string[];
}

@Injectable()
export class FixtureCustomFieldParentCustomFieldValueService {
  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly definitionReader: IToolsCustomFieldDefinitionReader,
    private readonly repository: FixtureDrizzleCustomFieldParentCustomFieldValueRepository,
  ) {}

  /**
   * Validation + write-plan construction — NO write happens here (steps 1-5,
   * design.md D2). `parentId` is required (and used) only in `'update'` mode,
   * to read the persisted rows the required check merges against (D3).
   */
  async buildWritePlan(
    items: FixtureCustomFieldParentCustomFieldValueSubmission[] | null | undefined,
    mode: 'create' | 'update',
    parentId?: string,
  ): Promise<FixtureCustomFieldParentCustomFieldValueWritePlan> {
    const submissions = items ?? [];

    // 1. reject a duplicated definitionId in the same payload
    const seenDefinitionIds = new Set<string>();
    for (const item of submissions) {
      if (seenDefinitionIds.has(item.definitionId)) {
        throw new BadRequestException({
          statusCode: 400,
          message: `Duplicated custom field definitionId "${item.definitionId}" in the submitted values`,
          translation: 'tools.error.customFieldValueDuplicateDefinition',
          placeholders: { definitionId: item.definitionId },
        });
      }
      seenDefinitionIds.add(item.definitionId);
    }

    // the RESULTING state starts from what is already persisted (empty on create) and is
    // adjusted below per submitted item — unifies D3's create/update required-check wording
    // into one algorithm.
    const persistedRows =
      mode === 'update' && parentId ? await this.repository.findByParentId(parentId) : [];
    const resultingDefinitionIds = new Set(persistedRows.map((row) => row.definitionId as string));

    const upserts: (FixtureCustomFieldParentCustomFieldValueColumns & { definitionId: string })[] =
      [];
    const deletes: string[] = [];

    for (const item of submissions) {
      // 2. resolve — fails closed (NotFoundException) on unknown / soft-deleted / unassociated
      const definition = await this.definitionReader.resolveDefinition(
        item.definitionId,
        'FixtureCustomFieldParent',
      );

      const isEmpty =
        item.value === null ||
        item.value === undefined ||
        (Array.isArray(item.value) && item.value.length === 0);

      if (isEmpty) {
        resultingDefinitionIds.delete(item.definitionId);
        deletes.push(item.definitionId);
        continue;
      }

      resultingDefinitionIds.add(item.definitionId);

      // 3-4. route to the typed column + option-membership check
      const columns = await this.routeValue(definition, item.value);
      upserts.push({ definitionId: item.definitionId, ...columns });
    }

    // 5. required check over the resulting state
    const requiredDefinitions = await this.definitionReader.listRequiredDefinitions(
      'FixtureCustomFieldParent',
    );
    const missingDefinitions = requiredDefinitions.filter(
      (definition) => !resultingDefinitionIds.has(definition.id),
    );
    if (missingDefinitions.length > 0) {
      throw new BadRequestException({
        statusCode: 400,
        message: `Missing required custom field value(s): ${missingDefinitions.map((definition) => definition.key).join(', ')}`,
        translation: 'tools.error.customFieldValueRequired',
        placeholders: { keys: missingDefinitions.map((definition) => definition.key).join(', ') },
      });
    }

    return { upserts, deletes };
  }

  /** The ONLY method that writes — applies a plan already validated by `buildWritePlan`, inside `tx`. */
  async applyWritePlan(
    parentId: string,
    plan: FixtureCustomFieldParentCustomFieldValueWritePlan,
    tx: unknown,
  ): Promise<void> {
    const repositoryOptions = { transaction: tx };
    // The value table's createdAt/updatedAt are FieldSchema `timestamp` — a bigint
    // (epoch millis) column, not a Postgres timestamp — so this must be a number,
    // never an ISO string (design.md D2; DRIZZLE_COLUMNS.timestamp).
    const now = Date.now();

    for (const upsert of plan.upserts) {
      await this.repository.upsert(
        {
          id: Uuid.generate(),
          customFieldParentId: parentId,
          createdAt: now,
          updatedAt: now,
          ...upsert,
        },
        repositoryOptions,
      );
    }

    for (const definitionId of plan.deletes) {
      await this.repository.deleteByDefinitionId(parentId, definitionId, repositoryOptions);
    }
  }

  private async routeValue(
    definition: ToolsCustomFieldDefinitionSnapshot,
    value: unknown,
  ): Promise<FixtureCustomFieldParentCustomFieldValueColumns> {
    switch (definition.type) {
      case ToolsCustomFieldDefinitionTypeEnum.TEXT: {
        if (typeof value === 'object') {
          throw new BadRequestException({
            statusCode: 400,
            message: `Custom field "${definition.key}" expects a primitive value, received: ${Array.isArray(value) ? 'an array' : 'an object'}`,
            translation: 'tools.error.customFieldValueInvalidType',
            placeholders: { key: definition.key },
          });
        }
        return {
          ...EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS,
          valueText: String(value),
        };
      }

      case ToolsCustomFieldDefinitionTypeEnum.NUMBER: {
        const numeric = typeof value === 'number' ? value : Number(value);
        if (Number.isNaN(numeric)) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Custom field "${definition.key}" expects a numeric value, received: ${String(value)}`,
            translation: 'tools.error.customFieldValueInvalidType',
            placeholders: { key: definition.key },
          });
        }
        return {
          ...EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS,
          valueNumber: numeric.toFixed(definition.scale ?? 0),
        };
      }

      case ToolsCustomFieldDefinitionTypeEnum.DATE: {
        const dateString = String(value);
        if (Number.isNaN(Date.parse(dateString))) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Custom field "${definition.key}" expects a parseable date value, received: ${dateString}`,
            translation: 'tools.error.customFieldValueInvalidType',
            placeholders: { key: definition.key },
          });
        }
        return {
          ...EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS,
          valueDate: dateString,
        };
      }

      case ToolsCustomFieldDefinitionTypeEnum.BOOLEAN: {
        if (typeof value !== 'boolean') {
          throw new BadRequestException({
            statusCode: 400,
            message: `Custom field "${definition.key}" expects a boolean value, received: ${typeof value}`,
            translation: 'tools.error.customFieldValueInvalidType',
            placeholders: { key: definition.key },
          });
        }
        return {
          ...EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS,
          valueBoolean: value,
        };
      }

      case ToolsCustomFieldDefinitionTypeEnum.SELECT: {
        if (typeof value !== 'string') {
          throw new BadRequestException({
            statusCode: 400,
            message: `Custom field "${definition.key}" expects a single option id (string), received: ${typeof value}`,
            translation: 'tools.error.customFieldValueInvalidType',
            placeholders: { key: definition.key },
          });
        }
        await this.assertKnownOptionIds(definition, [value]);
        return {
          ...EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS,
          valueOptionId: value,
        };
      }

      case ToolsCustomFieldDefinitionTypeEnum.MULTISELECT: {
        if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
          throw new BadRequestException({
            statusCode: 400,
            message: `Custom field "${definition.key}" expects an array of option ids (strings), received: ${typeof value}`,
            translation: 'tools.error.customFieldValueInvalidType',
            placeholders: { key: definition.key },
          });
        }
        await this.assertKnownOptionIds(definition, value as string[]);
        return {
          ...EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS,
          valueOptionIds: value as string[],
        };
      }

      case ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED: {
        if (typeof value !== 'string') {
          throw new BadRequestException({
            statusCode: 400,
            message: `Custom field "${definition.key}" expects a string value, received: ${typeof value}`,
            translation: 'tools.error.customFieldValueInvalidType',
            placeholders: { key: definition.key },
          });
        }
        // The ONLY place plaintext turns into ciphertext (design.md D2): the satellite row
        // never passes through sanitizeRecord, so no FieldSchema handler runs on this write.
        return {
          ...EMPTY_FIXTURE_CUSTOM_FIELD_PARENT_CUSTOM_FIELD_VALUE_COLUMNS,
          valueEncrypted: Crypt.encryptWithAuroraPublicKey(value),
        };
      }

      default:
        throw new BadRequestException({
          statusCode: 400,
          message: `Custom field "${definition.key}" has an unsupported type: ${String(definition.type)}`,
          translation: 'tools.error.customFieldValueInvalidType',
          placeholders: { key: definition.key },
        });
    }
  }

  /** SELECT/MULTISELECT option-membership check — the id(s) must belong to THIS definition's active options. */
  private async assertKnownOptionIds(
    definition: ToolsCustomFieldDefinitionSnapshot,
    optionIds: readonly string[],
  ): Promise<void> {
    const activeOptionIds = new Set(await this.definitionReader.listActiveOptionIds(definition.id));
    const unknownOptionIds = optionIds.filter((optionId) => !activeOptionIds.has(optionId));
    if (unknownOptionIds.length === 0) return;

    throw new BadRequestException({
      statusCode: 400,
      message: `Custom field "${definition.key}" received option id(s) not in its active option catalog: ${unknownOptionIds.join(', ')}`,
      translation: 'tools.error.customFieldValueInvalidOption',
      placeholders: { key: definition.key, optionIds: unknownOptionIds.join(', ') },
    });
  }
}
