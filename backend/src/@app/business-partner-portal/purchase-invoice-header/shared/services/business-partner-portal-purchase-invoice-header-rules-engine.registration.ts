/**
 * Boot registration of the purchase invoice in the `automation` rules engine (PRD F8). The
 * declaration is the vocabulary the client composes rules with:
 *
 * - Fields: the invoice's own columns, the supplier master's columns, whether the invoice has a
 *   supplier, the T-136 condition "the supplier belongs to the legal entity of the invoice", and one
 *   field per active header custom field definition (see `customField`).
 *   Every one is read from PERSISTED state through the run's options: the engine never refreshes the
 *   item, so a rule placed after an `ASSOCIATE_TO_SUPPLIER` sees the supplier it set only this way.
 *   That is also what makes the order the PRD asks for ("associate before the rules that depend on
 *   the supplier") a matter of rule priority alone.
 * - Actions: `DELETE`, `APPROVE`, `ASSOCIATE_TO_SUPPLIER`, `HOLD` and `FORWARD_PDF`; `stateMachine`
 *   opts in to the built-in `MOVE_TO_STATE`. `APPROVE` is the automatic move to `READY_TO_SEND`
 *   through the same state binding; `HOLD` is the move to `HELD`, its `days` parameter configured
 *   per rule; `FORWARD_PDF` only reports the mailboxes of its `recipients` parameter.
 *
 * Every action writes through the `options` of its savepoint and sends nothing, and enqueues
 * nothing: the notice a state entry implies, the deferred release of a hold and the forwarded PDF
 * are the evaluation service's job, after the transaction commits.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  ToolsCustomFieldDefinitionTypeEnum,
  type BusinessPartnerPortalBusinessPartner,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN,
  BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
  BusinessPartnerPortalSupplierLegalEntityConditionService,
} from '@app/business-partner-portal/shared/index.js';
import type { QueryStatement, RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineFieldDeclaration,
  type AutomationRulesEngineOption,
  type AutomationRulesEngineOptionsResolver,
  type AutomationRulesEngineStateBindingDeclaration,
  type AutomationRulesEngineValueType,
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
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION = {
  DELETE: 'DELETE',
  APPROVE: 'APPROVE',
  ASSOCIATE_TO_SUPPLIER: 'ASSOCIATE_TO_SUPPLIER',
  HOLD: 'HOLD',
  FORWARD_PDF: 'FORWARD_PDF',
} as const;

const ACTION = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/** What the engine hands the declaration: the item as it was read when the evaluation started. */
type Item = Pick<
  BusinessPartnerPortalPurchaseInvoiceHeader,
  'id' | 'stateId' | 'businessPartnerId' | 'legalEntityId'
>;

type Invoice = BusinessPartnerPortalPurchaseInvoiceHeader;
type Partner = BusinessPartnerPortalBusinessPartner;

interface ReadField<TSource> {
  code: string;
  label: string;
  valueType: Extract<AutomationRulesEngineValueType, 'TEXT' | 'NUMBER'>;
  read: (source: TSource) => unknown;
}

const INVOICE_FIELDS: ReadField<Invoice>[] = [
  {
    code: 'SUPPLIER_INVOICE_NUMBER',
    label: 'Supplier invoice number',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierInvoiceNumber,
  },
  {
    code: 'SUPPLIER_TIN',
    label: 'Supplier tax id (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierTin,
  },
  {
    code: 'SUPPLIER_LEGAL_NAME',
    label: 'Supplier legal name (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierLegalName,
  },
  {
    code: 'SUPPLIER_COUNTRY_CODE',
    label: 'Supplier country (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierCountryCode,
  },
  {
    code: 'LEGAL_ENTITY_TIN',
    label: 'Legal entity tax id (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.legalEntityTin,
  },
  {
    code: 'LEGAL_ENTITY_LEGAL_NAME',
    label: 'Legal entity legal name (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.legalEntityLegalName,
  },
  {
    code: 'CURRENCY_CODE',
    label: 'Currency',
    valueType: 'TEXT',
    read: (invoice) => invoice.currencyCode,
  },
  { code: 'SUBTOTAL', label: 'Subtotal', valueType: 'NUMBER', read: (invoice) => invoice.subtotal },
  {
    code: 'TAX_AMOUNT',
    label: 'Tax amount',
    valueType: 'NUMBER',
    read: (invoice) => invoice.taxAmount,
  },
  {
    code: 'TOTAL_AMOUNT',
    label: 'Total amount',
    valueType: 'NUMBER',
    read: (invoice) => invoice.totalAmount,
  },
];

const SUPPLIER_MASTER_FIELDS: ReadField<Partner>[] = [
  {
    code: 'SUPPLIER_MASTER_TIN',
    label: 'Supplier tax id (master)',
    valueType: 'TEXT',
    read: (partner) => partner.tin,
  },
  {
    code: 'SUPPLIER_MASTER_EXTERNAL_ID',
    label: 'Supplier external id (master)',
    valueType: 'TEXT',
    read: (partner) => partner.externalId,
  },
  {
    code: 'SUPPLIER_MASTER_NAME',
    label: 'Supplier name (master)',
    valueType: 'TEXT',
    read: (partner) => partner.tenant?.name,
  },
  {
    code: 'SUPPLIER_MASTER_EMAIL',
    label: 'Supplier e-mail (master)',
    valueType: 'TEXT',
    read: (partner) => partner.email,
  },
];

const STATE_OPTIONS: AutomationRulesEngineOption[] = Object.values(STATE).map((code) => ({
  code,
  label: code.charAt(0) + code.slice(1).toLowerCase().replaceAll('_', ' '),
}));

/** Postgres `LIKE` reads `\`, `%` and `_` as pattern syntax; a person's search text is plain text. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, '\\$&');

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
 * `ASSOCIATE_TO_SUPPLIER` repeats the copy of the supplier's fiscal data into the header, as any
 * other assignment of a supplier does.
 *
 * The custom fields are the comparable vocabulary the client adds without a deploy: the portal
 * names none. Their definitions are listed once at boot, because the registrar is static per
 * process, so a definition created after boot appears in the rules only after a restart.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-016
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_RULES_ENGINE_REGISTRAR)
    private readonly registrar: IAutomationRulesEngineRegistrar,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateInvoiceService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly deleteInvoiceService: BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService,
    private readonly getPartnersService: BusinessPartnerPortalGetBusinessPartnersService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly copyService: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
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

            const { stateId: fromStateId } = await this.persisted(item.id, options);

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

            const { stateId: fromStateId } = await this.persisted(item.id, options);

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
        {
          code: ACTION.ASSOCIATE_TO_SUPPLIER,
          label: 'Associate to supplier',
          parameters: [
            {
              code: 'supplierExternalId',
              label: 'Supplier',
              type: 'REFERENCE',
              required: true,
              options: this.supplierOptions(),
            },
          ],
          execute: async ({ item, parameters, options }) => {
            const { supplierExternalId } = parameters;

            if (typeof supplierExternalId !== 'string' || supplierExternalId === '') {
              throw new Error(
                'ASSOCIATE_TO_SUPPLIER requires the parameter "supplierExternalId" as a non-empty string',
              );
            }

            const meta = { repositoryOptions: options };
            const suppliers = await this.getPartnersService.main(
              {
                where: {
                  and: [
                    { type: { contains: ['SUPPLIER'] } },
                    { externalId: { eq: supplierExternalId } },
                  ],
                },
              },
              undefined,
              meta,
            );

            if (suppliers.length === 0) {
              throw new Error(`No supplier has the external id "${supplierExternalId}"`);
            }
            if (suppliers.length > 1) {
              throw new Error(
                `${suppliers.length} suppliers share the external id "${supplierExternalId}"`,
              );
            }

            const businessPartnerId = suppliers[0].id;
            const invoice = await this.persisted(item.id, options);
            const copy = await this.copyService.supplier({
              invoice,
              businessPartnerId,
              origin: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RULES_ENGINE,
              accountId: null,
            });

            await this.updateInvoiceService.main(
              { id: item.id, businessPartnerId, ...copy.changes },
              undefined,
              meta,
            );
            await this.createTraceService.main(copy.trace, meta);

            return { businessPartnerId, supplierExternalId };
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
      ...INVOICE_FIELDS.map(({ code, label, valueType, read }) => ({
        code,
        label,
        valueType,
        resolve: async (item: Item, options: RepositoryOptions) => {
          const value = read(await this.persisted(item.id, options));

          return valueType === 'NUMBER' ? asNumber(value) : value;
        },
      })),
      {
        code: 'STATE',
        label: 'State',
        valueType: 'OPTIONS',
        options: this.stateOptions(),
        resolve: async (item, options) => (await this.persisted(item.id, options)).state?.code,
      },
      {
        code: 'SUPPLIER_EXISTS',
        label: 'Supplier exists',
        // `true` with a supplier and `null` without: the engine's EXISTS operator counts `false` as a
        // present fact, so only null makes EXISTS / NOT_EXISTS mean what their labels say. A rule
        // can also compare the text `true` with EQUALS.
        valueType: 'TEXT',
        resolve: async (item, options) =>
          (await this.persisted(item.id, options)).businessPartnerId ? true : null,
      },
      ...SUPPLIER_MASTER_FIELDS.map(({ code, label, valueType, read }) => ({
        code,
        label,
        valueType,
        resolve: async (item: Item, options: RepositoryOptions) => {
          const partner = await this.persistedSupplier(item.id, options);

          return partner ? read(partner) : null;
        },
      })),
      this.supplierAssignedToLegalEntity(),
      ...definitions.flatMap((definition) => this.customField(definition)),
    ];
  }

  /**
   * The field of one definition, read from PERSISTED state through the run's options like the
   * others. TEXT and NUMBER keep their type, SELECT is OPTIONS over the definition's active options;
   * DATE and BOOLEAN have no engine type of their own and compare as TEXT. MULTISELECT and ENCRYPTED
   * have no comparable form and are not registered.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-016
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
      case ToolsCustomFieldDefinitionTypeEnum.BOOLEAN:
        return [{ ...base, valueType: 'TEXT', resolve: read }];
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
        const { businessPartnerId, legalEntityId } = await this.persisted(item.id, options);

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

  private persisted(invoiceId: string, options: RepositoryOptions): Promise<Invoice> {
    return this.findInvoiceService.main(
      invoiceId,
      { relations: { state: true } },
      { repositoryOptions: options },
    );
  }

  /** The partner of the PERSISTED `businessPartnerId`, or null when the invoice has none. */
  private async persistedSupplier(
    invoiceId: string,
    options: RepositoryOptions,
  ): Promise<Partner | null> {
    const { businessPartnerId } = await this.persisted(invoiceId, options);

    if (!businessPartnerId) return null;

    const [partner] = await this.getPartnersService.main(
      { where: { id: { eq: businessPartnerId } }, relations: { tenant: true } },
      undefined,
      { repositoryOptions: options },
    );

    return partner ?? null;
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

  /** Only suppliers that carry an `externalId`: it is the code a rule stores and the action reads. */
  private supplierOptions(): AutomationRulesEngineOptionsResolver {
    return async ({ codes, search, limit }) => {
      const clauses: Record<string, unknown>[] = [
        { type: { contains: ['SUPPLIER'] } },
        { externalId: { isNull: false } },
      ];

      if (codes) clauses.push({ externalId: { in: codes } });

      if (search) {
        const pattern = `%${escapeLike(search)}%`;

        clauses.push({ or: [{ externalId: { iLike: pattern } }, { tin: { iLike: pattern } }] });
      }

      const partners = await this.getPartnersService.main({
        where: { and: clauses },
        relations: { tenant: true },
        limit,
      } as QueryStatement);

      return partners.map((partner) => ({
        code: partner.externalId!,
        label: `${partner.tenant?.name ?? partner.tin ?? partner.externalId} (${partner.externalId})`,
      }));
    };
  }
}
