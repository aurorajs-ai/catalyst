/**
 * Boot registration of the purchase invoice in the `automation` rules engine (PRD F8). The
 * declaration is the vocabulary the client composes rules with:
 *
 * - Fields: the invoice and supplier-master fields the identification table shares (declared once
 *   by the fields service), then `STATE`, the T-136 condition "the supplier belongs to the legal
 *   entity of the invoice", and one field per active header custom field definition (see
 *   `customField`). Every one is read from PERSISTED state through the run's options: the engine
 *   never refreshes the item, so a rule sees what an earlier action wrote only this way.
 * - Actions: `DELETE`, `APPROVE`, `HOLD` and `FORWARD_PDF`; `stateMachine` opts in to the built-in
 *   `MOVE_TO_STATE`. `APPROVE` is the automatic move to `READY_TO_SEND` through the same state
 *   binding; `HOLD` is the move to `HELD`, its `days` parameter configured per rule; `FORWARD_PDF`
 *   only reports the mailboxes of its `recipients` parameter.
 * - `ASSOCIATE_TO_SUPPLIER` is NOT here: it belongs to the supplier-identification table, which the
 *   pipeline evaluates BEFORE this one, so these rules already see the supplier it chose. The order
 *   between the two tables is the pipeline's, not rule priority's.
 *
 * Every action writes through the `options` of its savepoint and sends nothing, and enqueues
 * nothing: the notice a state entry implies, the deferred release of a hold and the forwarded PDF
 * are the evaluation service's job, after the transaction commits.
 */
import { ToolsCustomFieldDefinitionTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import { BusinessPartnerPortalSupplierLegalEntityConditionService } from '@app/business-partner-portal/shared/services/business-partner-portal-supplier-legal-entity-condition.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineFieldDeclaration,
  type AutomationRulesEngineOption,
  type AutomationRulesEngineOptionsResolver,
  type AutomationRulesEngineStateBindingDeclaration,
  type IAutomationRulesEngineRegistrar,
} from '@bridges/automation/rules-engine/index.js';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
  type IAutomationStateMachineReader,
  type IAutomationStateMachineTransitioner,
} from '@bridges/automation/state-machine/index.js';
import {
  IToolsCustomFieldDefinitionReader,
  IToolsCustomFieldValueStore,
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
  TOOLS_CUSTOM_FIELD_VALUE_STORE,
  type ToolsCustomFieldDefinitionSnapshot,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem as Item,
} from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION = {
  DELETE: 'DELETE',
  APPROVE: 'APPROVE',
  HOLD: 'HOLD',
  FORWARD_PDF: 'FORWARD_PDF',
} as const;

const ACTION = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

const STATE_OPTIONS: AutomationRulesEngineOption[] = Object.values(STATE).map((code) => ({
  code,
  label: code.charAt(0) + code.slice(1).toLowerCase().replaceAll('_', ' '),
}));

/** A number comes back as a number whatever the stored representation (`100.00` equals `100`). */
const asNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

/**
 * A rule's code for the field of a custom field definition; the prefix keeps it clear of the static
 * codes. The definition id is unique and immutable, unlike a key, whose normalisation would merge
 * `Locator` with `locator`, and a 64-character key would overflow the 64-character code column.
 */
const customFieldCode = (definitionId: string): string => `CF_${definitionId}`;

/** The text a person reads: English first (the static labels are English), else any, else the fallback. */
const translatedText = (labelI18n: Record<string, string> | null, fallback: string): string =>
  labelI18n?.en ?? Object.values(labelI18n ?? {})[0] ?? fallback;

/**
 * The custom fields are the comparable vocabulary the client adds without a deploy: the portal
 * names none. Their definitions are listed once at boot, because the registrar is static per
 * process, so a definition created after boot appears in the rules only after a restart.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-025
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_RULES_ENGINE_REGISTRAR)
    private readonly registrar: IAutomationRulesEngineRegistrar,
    private readonly fieldsService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
    private readonly updateInvoiceService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly deleteInvoiceService: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
    private readonly supplierLegalEntityCondition: BusinessPartnerPortalSupplierLegalEntityConditionService,
    @Inject(AUTOMATION_STATE_MACHINE_TRANSITIONER)
    private readonly transitioner: IAutomationStateMachineTransitioner,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    @Inject(TOOLS_CUSTOM_FIELD_DEFINITION_READER)
    private readonly customFieldDefinitions: IToolsCustomFieldDefinitionReader,
    @Inject(TOOLS_CUSTOM_FIELD_VALUE_STORE)
    private readonly customFieldValues: IToolsCustomFieldValueStore,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    // Read once, here: the registration cannot be repeated in the process.
    const definitions = await this.customFieldDefinitions.listActiveDefinitions(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.HEADER,
    );

    await this.registrar.registerEntity(this.declaration(definitions));
  }

  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-021
   */
  private declaration(
    definitions: ToolsCustomFieldDefinitionSnapshot[],
  ): AutomationRulesEngineEntityDeclaration<Item> {
    const stateMachine = this.stateBinding();

    return {
      entityType: ENTITY_TYPE,
      label: 'Purchase invoices',
      fields: this.fields(definitions),
      actions: [
        {
          code: ACTION.DELETE,
          label: 'Delete',
          execute: async ({ item, options }) => {
            // The linked document row goes in the same savepoint; its file is only REPORTED here
            // and removed by the evaluation service after the commit.
            const deletedSupplierDocument = await this.deleteInvoiceService.main(
              item.id,
              undefined,
              { repositoryOptions: options },
            );

            return {
              deletedInvoiceId: item.id,
              ...(deletedSupplierDocument && { deletedSupplierDocument }),
            };
          },
        },
        {
          code: ACTION.APPROVE,
          label: 'Approve',
          execute: async ({ item, options }) => {
            const target = await this.stateReader.findStateByCode(ENTITY_TYPE, STATE.READY_TO_SEND);

            if (!target) {
              throw new Error(
                `State "${STATE.READY_TO_SEND}" is not configured for purchase invoices: invoice ${item.id} cannot be approved`,
              );
            }

            const { stateId: fromStateId } = await this.fieldsService.persisted(item.id, options);

            if (fromStateId === target.id) return { isUnchanged: true };

            await this.transitioner.transition(
              ENTITY_TYPE,
              item.id,
              fromStateId,
              target.id,
              true,
              null,
              options,
            );
            await stateMachine.writeStateId(item.id, target.id, options);

            return { fromStateId, toStateId: target.id, toStateCode: target.code };
          },
        },
        {
          code: ACTION.HOLD,
          label: 'Hold',
          parameters: [{ code: 'days', label: 'Days on hold', type: 'NUMBER', required: true }],
          execute: async ({ item, parameters, options }) => {
            // A rule's NUMBER parameter may reach the action as numeric text.
            const days =
              typeof parameters.days === 'string' && parameters.days.trim() !== ''
                ? Number(parameters.days)
                : parameters.days;

            if (typeof days !== 'number' || !Number.isInteger(days) || days <= 0) {
              throw new Error('HOLD requires the parameter "days" as an integer greater than 0');
            }

            const target = await this.stateReader.findStateByCode(ENTITY_TYPE, STATE.HELD);

            if (!target) {
              throw new Error(
                `State "${STATE.HELD}" is not configured for purchase invoices: invoice ${item.id} cannot be held`,
              );
            }

            const { stateId: fromStateId } = await this.fieldsService.persisted(item.id, options);

            if (fromStateId === target.id) return { isUnchanged: true };

            await this.transitioner.transition(
              ENTITY_TYPE,
              item.id,
              fromStateId,
              target.id,
              true,
              null,
              options,
            );
            await stateMachine.writeStateId(item.id, target.id, options);

            return { fromStateId, toStateId: target.id, toStateCode: target.code, days };
          },
        },
        {
          code: ACTION.FORWARD_PDF,
          label: 'Forward PDF',
          parameters: [
            { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
          ],
          execute: async ({ parameters }) => {
            const recipients = parameters.recipients as string[];

            return { recipients };
          },
        },
      ],
      stateMachine,
    };
  }

  private fields(
    definitions: ToolsCustomFieldDefinitionSnapshot[],
  ): AutomationRulesEngineFieldDeclaration<Item>[] {
    return [
      ...this.fieldsService.fields(),
      {
        code: 'STATE',
        label: 'State',
        valueType: 'OPTIONS',
        options: this.stateOptions(),
        resolve: async (item, options) =>
          (await this.fieldsService.persisted(item.id, options)).state?.code,
      },
      this.supplierAssignedToLegalEntity(),
      ...definitions.flatMap((definition) => this.customField(definition)),
    ];
  }

  /**
   * The field of one definition, read from PERSISTED state through the run's options like the
   * others. TEXT, NUMBER and BOOLEAN keep their type (a stored boolean is compared by its text form,
   * `true` or `false`), SELECT is OPTIONS over the definition's active options; DATE has no engine
   * type of its own and compares as TEXT. MULTISELECT and ENCRYPTED have no comparable form and are
   * not registered.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-025
   */
  private customField(
    definition: ToolsCustomFieldDefinitionSnapshot,
  ): AutomationRulesEngineFieldDeclaration<Item>[] {
    const { key, type } = definition;
    const base = {
      code: customFieldCode(definition.id),
      label: translatedText(definition.labelI18n, key),
    };
    const entityType = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.HEADER;
    const read = async (item: Item, options: RepositoryOptions) =>
      (await this.customFieldValues.readByKey(entityType, item.id, options))[key] ?? null;

    switch (type) {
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
            resolve: async (item, options) => asNumber(await read(item, options)),
          },
        ];
      case ToolsCustomFieldDefinitionTypeEnum.SELECT:
        return [
          {
            ...base,
            valueType: 'OPTIONS',
            options: this.customFieldOptions(definition),
            resolve: async (item, options) => {
              const optionId = await read(item, options);

              if (optionId === null) return null;

              const active = await this.customFieldDefinitions.listActiveOptions(
                definition.id,
                options,
              );

              return active.find((option) => option.id === optionId)?.code ?? null;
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

  /** The T-136 condition, fed with the persisted ids so it too sees what an earlier action wrote. */
  private supplierAssignedToLegalEntity(): AutomationRulesEngineFieldDeclaration<Item> {
    const condition = this.supplierLegalEntityCondition.field();

    return {
      ...condition,
      resolve: async (item, options) => {
        const { businessPartnerId, legalEntityId } = await this.fieldsService.persisted(
          item.id,
          options,
        );

        return condition.resolve({ id: item.id, businessPartnerId, legalEntityId }, options);
      },
    };
  }

  private stateBinding(): AutomationRulesEngineStateBindingDeclaration<Item> {
    return {
      readStateId: (item) => item.stateId,
      writeStateId: async (itemId, stateId, options) => {
        await this.updateInvoiceService.main({ id: itemId, stateId }, undefined, {
          repositoryOptions: options,
        });
      },
    };
  }

  private stateOptions(): AutomationRulesEngineOptionsResolver {
    return async ({ codes, search, limit }) => {
      const needle = search?.toLowerCase();

      return STATE_OPTIONS.filter((option) => !codes || codes.includes(option.code))
        .filter(
          (option) =>
            !needle ||
            option.code.toLowerCase().includes(needle) ||
            option.label.toLowerCase().includes(needle),
        )
        .slice(0, limit);
    };
  }
}
