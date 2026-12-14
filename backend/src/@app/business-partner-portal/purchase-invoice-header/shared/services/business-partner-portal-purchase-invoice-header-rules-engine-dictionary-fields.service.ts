import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
  ToolsCustomFieldDefinitionTypeEnum,
} from '@api/graphql.js';
// Leaf paths, like the other invoice services the identification pipeline reaches: a barrel import
// would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED } from '@app/business-partner-portal/extraction-field/shared/services/business-partner-portal-extraction-field-fixed-seed.data.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionsService } from '@app/business-partner-portal/purchase-invoice-position/application/get/business-partner-portal-get-purchase-invoice-positions.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEngineFieldDeclaration,
  AutomationRulesEngineOptionsResolver,
} from '@bridges/automation/rules-engine/index.js';
import {
  IToolsCustomFieldDefinitionReader,
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
  type ToolsCustomFieldDefinitionSnapshot,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable } from '@nestjs/common';
import {
  businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact,
  businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact,
} from '../functions/business-partner-portal-purchase-invoice-discrepancy-fact.function.js';
import {
  businessPartnerPortalPurchaseInvoiceCustomValueFieldCode,
  businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode,
} from '../functions/business-partner-portal-purchase-invoice-rules-engine-field-code.function.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem,
} from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';
import type { BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy } from './business-partner-portal-purchase-invoice-header-step-two-discrepancy.types.js';

const Scope = BusinessPartnerPortalExtractionFieldScopeEnum;
const Origin = BusinessPartnerPortalExtractionFieldOriginEnum;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE;

type Item = BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem;
type Field = AutomationRulesEngineFieldDeclaration<Item>;

/** The active custom field definitions of the invoice, header and line, read once at boot. */
export interface BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryDefinitions {
  header: ToolsCustomFieldDefinitionSnapshot[];
  line: ToolsCustomFieldDefinitionSnapshot[];
}

/** A number comes back as a number whatever the stored representation (`100.00` equals `100`). */
const asNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

/** The text a person reads: English first (the static labels are English), else any, else the fallback. */
const translatedText = (labelI18n: Record<string, string> | null, fallback: string): string =>
  labelI18n?.en ?? Object.values(labelI18n ?? {})[0] ?? fallback;

/**
 * The business table's vocabulary that follows the extraction field dictionary, built from the
 * dictionary's own sources instead of its table (the seed constant plus the active header and line
 * definitions), because the dictionary seeder and reconciler bootstrap concurrently with the
 * registration that calls this. Three families, in this order: `CF_<key>` (header custom value),
 * `LINE_CF_<key>` (line custom value, one per position) and one `DISCREPANCY_*` per dictionary field.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService {
  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly customFieldDefinitions: IToolsCustomFieldDefinitionReader,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
    private readonly getPositionsService: BusinessPartnerPortalGetPurchaseInvoicePositionsService,
    private readonly fieldsService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  ) {}

  /** @rule BR-BPP-PURCHASE-INVOICE-HEADER-087 */
  fields(
    definitions: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryDefinitions,
  ): Field[] {
    return [
      ...definitions.header.flatMap((definition) => this.headerValueField(definition)),
      ...definitions.line.flatMap((definition) => this.lineValueField(definition)),
      ...this.discrepancyFields(definitions),
    ];
  }

  /**
   * The field of one header definition, read from PERSISTED state through the run's options.
   * TEXT, NUMBER and BOOLEAN keep their type (a stored boolean is compared by its text form, `true`
   * or `false`), SELECT is OPTIONS over the definition's active options; DATE has no engine type of
   * its own and compares as TEXT. MULTISELECT and ENCRYPTED have no comparable form and are not
   * registered.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-087
   */
  private headerValueField(definition: ToolsCustomFieldDefinitionSnapshot): Field[] {
    const read = async (item: Item, options: RepositoryOptions) =>
      (await this.customFieldValues.readByKey(ENTITY_TYPE.HEADER, item.id, options))[
        definition.key
      ] ?? null;

    return this.valueField(
      definition,
      {
        code: businessPartnerPortalPurchaseInvoiceCustomValueFieldCode(
          Scope.HEADER,
          definition.key,
        ),
        label: translatedText(definition.labelI18n, definition.key),
      },
      read,
    );
  }

  /** Same typing as the header, one value per stored position of the invoice (null without value). */
  private lineValueField(definition: ToolsCustomFieldDefinitionSnapshot): Field[] {
    const readPositions = async (item: Item, options: RepositoryOptions) => {
      const positions = await this.readOrderedPositions(item, options);

      // One at a time: the run's options may carry a transaction, which serialises its queries.
      const values: unknown[] = [];
      for (const position of positions) {
        const stored = await this.customFieldValues.readByKey(
          ENTITY_TYPE.POSITION,
          position.id,
          options,
        );
        values.push(stored[definition.key] ?? null);
      }

      return values;
    };

    return this.valueField(
      definition,
      {
        code: businessPartnerPortalPurchaseInvoiceCustomValueFieldCode(Scope.LINE, definition.key),
        label: `${translatedText(definition.labelI18n, definition.key)} (line)`,
        isLine: true,
      },
      readPositions,
    );
  }

  /** The positions of the invoice ordered by `positionNumber`, read with the run's options. */
  private readOrderedPositions(item: Item, options: RepositoryOptions) {
    return this.getPositionsService.main(
      {
        where: { purchaseInvoiceHeaderId: { eq: item.id } },
        order: [{ field: 'positionNumber', dir: 'asc' }],
      },
      undefined,
      { repositoryOptions: options },
    );
  }

  private valueField(
    definition: ToolsCustomFieldDefinitionSnapshot,
    base: { code: string; label: string; isLine?: boolean },
    read: (item: Item, options: RepositoryOptions) => Promise<unknown>,
  ): Field[] {
    // A line field reads a list, a header field a single value: the mapping applies to each value.
    const each = (value: unknown, map: (single: unknown) => unknown): unknown =>
      base.isLine ? (value as unknown[]).map(map) : map(value);

    switch (definition.type) {
      case ToolsCustomFieldDefinitionTypeEnum.TEXT:
      case ToolsCustomFieldDefinitionTypeEnum.DATE:
        return [{ ...base, valueType: 'TEXT', resolve: read }];
      case ToolsCustomFieldDefinitionTypeEnum.BOOLEAN:
        return [{ ...base, valueType: 'BOOLEAN', resolve: read }];
      case ToolsCustomFieldDefinitionTypeEnum.NUMBER:
        return [
          {
            ...base,
            valueType: 'NUMBER',
            resolve: async (item, options) => each(await read(item, options), asNumber),
          },
        ];
      case ToolsCustomFieldDefinitionTypeEnum.SELECT:
        return [
          {
            ...base,
            valueType: 'OPTIONS',
            options: this.customFieldOptions(definition),
            resolve: async (item, options) => {
              const value = await read(item, options);
              const hasValue = base.isLine
                ? (value as unknown[]).some((single) => single !== null)
                : value !== null;

              if (!hasValue) return value;

              const active = await this.customFieldDefinitions.listActiveOptions(
                definition.id,
                options,
              );

              return each(value, (optionId) =>
                optionId === null
                  ? null
                  : (active.find((option) => option.id === optionId)?.code ?? null),
              );
            },
          },
        ];
      default:
        return [];
    }
  }

  private customFieldOptions(
    definition: ToolsCustomFieldDefinitionSnapshot,
  ): AutomationRulesEngineOptionsResolver {
    return async ({ codes, search, limit }) => {
      const needle = search?.toLowerCase();

      return (await this.customFieldDefinitions.listActiveOptions(definition.id))
        .map(({ code, labelI18n }) => ({
          code,
          label: translatedText(labelI18n, code),
        }))
        .filter((option) => !codes || codes.includes(option.code))
        .filter(
          (option) =>
            !needle ||
            option.code.toLowerCase().includes(needle) ||
            option.label.toLowerCase().includes(needle),
        )
        .slice(0, limit);
    };
  }

  /**
   * One discrepancy field per dictionary field: the seeded FIXED rows, then every active header
   * and line definition whatever its type. Every field is BOOLEAN, without options (a rule reads
   * `DISCREPANCY_<field> EQUALS true`). A HEADER field resolves to one boolean; a LINE field is
   * `isLine` and resolves to one boolean per position of the invoice. Both read the persisted
   * `stepTwoDiscrepancies` column through the options of the run.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-048
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-087
   */
  private discrepancyFields(
    definitions: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryDefinitions,
  ): Field[] {
    const dictionary = [
      ...BUSINESS_PARTNER_PORTAL_EXTRACTION_FIELD_FIXED_SEED.map((row) => ({
        scope: row.scope,
        origin: Origin.FIXED,
        code: row.code as string,
        label: row.code as string,
      })),
      ...definitions.header.map((definition) => this.customEntry(Scope.HEADER, definition)),
      ...definitions.line.map((definition) => this.customEntry(Scope.LINE, definition)),
    ];

    return dictionary.map(({ scope, origin, code, label }): Field => {
      const fieldCode = businessPartnerPortalPurchaseInvoiceDiscrepancyFieldCode(
        scope,
        origin,
        code,
      );

      const base = {
        code: fieldCode,
        label: scope === Scope.LINE ? `Discrepancy (line): ${label}` : `Discrepancy: ${label}`,
        valueType: 'BOOLEAN' as const,
      };

      if (scope === Scope.LINE) {
        return {
          ...base,
          isLine: true,
          resolve: async (item, options) =>
            businessPartnerPortalPurchaseInvoiceLineDiscrepancyFact(
              await this.storedDiscrepancies(item, options),
              { scope, origin, code },
              await this.readOrderedPositions(item, options),
            ),
        };
      }

      return {
        ...base,
        resolve: async (item, options) =>
          businessPartnerPortalPurchaseInvoiceScalarDiscrepancyFact(
            await this.storedDiscrepancies(item, options),
            { scope, origin, code },
          ),
      };
    });
  }

  /** The discrepancies of the last step 2 run, read from the invoice column, never from the trace. */
  private async storedDiscrepancies(
    item: Item,
    options: RepositoryOptions,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceStepTwoDiscrepancy[]> {
    return (await this.fieldsService.persisted(item.id, options)).stepTwoDiscrepancies;
  }

  private customEntry(
    scope: BusinessPartnerPortalExtractionFieldScopeEnum,
    definition: ToolsCustomFieldDefinitionSnapshot,
  ) {
    return {
      scope,
      origin: Origin.CUSTOM,
      code: definition.key,
      label: translatedText(definition.labelI18n, definition.key),
    };
  }
}
