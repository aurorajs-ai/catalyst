/**
 * Boot registration of the purchase invoice in the `automation` rules engine (PRD F8). The
 * declaration is the vocabulary the client composes rules with:
 *
 * - Fields: the invoice and supplier-master fields the identification table shares (declared once
 *   by the fields service), the T-136 condition "the supplier belongs to the legal entity of the
 *   invoice", and the fields that follow the extraction field dictionary (custom values and
 *   discrepancies, built by the dictionary-fields service). Every value is read from PERSISTED
 *   state through the run's options: the engine never refreshes the item, and within one step every
 *   fact is frozen, so this is what a LATER step (this table runs after the identification one)
 *   sees. There is no `STATE` field: the table runs only after the `PROCESSING` claim.
 * - Actions: `DELETE`, `APPROVE`, `HOLD`, `REVIEW` and `FORWARD_PDF`. No `stateMachines` binding is
 *   declared, so the engine offers no free `MOVE_TO_STATE` that could skip the flow: each action
 *   moves the invoice itself through the edges out of `PROCESSING`. `APPROVE` moves to `APPROVED`
 *   and is excluded by a `HOLD` or a `REVIEW` collected in the same step, whatever their outcome;
 *   it keeps no state guard because the table runs only after the `PROCESSING` claim (design
 *   Decision 5). `HOLD` sets `HELD` and moves to `BLOCKED`, its `days` parameter configured per
 *   rule; `REVIEW` sets `RULE_REVIEW` and moves to `IN_REVIEW`; `FORWARD_PDF` only reports its
 *   `recipients` and its optional `subject` and `body`.
 * - `ASSOCIATE_TO_SUPPLIER` is NOT here: it belongs to the supplier-identification table, which
 *   `PROCESSING` evaluates BEFORE this one, in its own step, so these rules see the supplier it
 *   chose.
 *
 * Every action writes through the `options` of its savepoint and sends nothing, and enqueues
 * nothing: the notice a state entry implies, the deferred release of a hold and the forwarded PDF
 * are the evaluation service's job, after the transaction commits.
 */
import { BusinessPartnerPortalDeletePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/delete/business-partner-portal-delete-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE } from '@app/business-partner-portal/shared/purchase-invoice-extraction/business-partner-portal-purchase-invoice-custom-field-entity-type.constant.js';
import { BusinessPartnerPortalSupplierLegalEntityConditionService } from '@app/business-partner-portal/shared/services/business-partner-portal-supplier-legal-entity-condition.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineFieldDeclaration,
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
  TOOLS_CUSTOM_FIELD_DEFINITION_READER,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { businessPartnerPortalApplyPurchaseInvoiceIssueChanges } from '../functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE,
  type BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode,
} from './business-partner-portal-purchase-invoice-header-issue.types.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryDefinitions as DictionaryDefinitions,
} from './business-partner-portal-purchase-invoice-header-rules-engine-dictionary-fields.service.js';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem as Item,
} from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION = {
  DELETE: 'DELETE',
  APPROVE: 'APPROVE',
  HOLD: 'HOLD',
  REVIEW: 'REVIEW',
  FORWARD_PDF: 'FORWARD_PDF',
} as const;

const ACTION = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION;
const ENTITY_TYPE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE;
const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

/**
 * The custom fields are the comparable vocabulary the client adds without a deploy: the portal
 * names none. Their definitions (header and line) are listed once at boot, because the registrar is
 * static per process, so a definition created after boot appears in the rules only after a restart.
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
    private readonly dictionaryFields: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineDictionaryFieldsService,
  ) {}

  /** @rule BR-BPP-PURCHASE-INVOICE-HEADER-087 */
  @WithSystemContext('business-partner-portal.seeder')
  async onApplicationBootstrap(): Promise<void> {
    // Read once, here: the registration cannot be repeated in the process.
    const definitions: DictionaryDefinitions = {
      header: await this.customFieldDefinitions.listActiveDefinitions(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.HEADER,
      ),
      line: await this.customFieldDefinitions.listActiveDefinitions(
        BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE.POSITION,
      ),
    };

    await this.registrar.registerEntity(this.declaration(definitions));
  }

  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-021
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-091
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-092
   */
  private declaration(
    definitions: DictionaryDefinitions,
  ): AutomationRulesEngineEntityDeclaration<Item> {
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
          // The seeded machine has BLOCKED -> APPROVED (hold expiry), so the machine alone would not
          // stop an APPROVE after a HOLD or a REVIEW: the exclusion does, in the same step.
          excludes: [ACTION.HOLD, ACTION.REVIEW],
          execute: ({ item, options }) => this.moveFromProcessing(item.id, STATE.APPROVED, options),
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

            return {
              ...(await this.moveFromProcessing(item.id, STATE.BLOCKED, options, ISSUE.HELD)),
              days,
            };
          },
        },
        {
          code: ACTION.REVIEW,
          label: 'Review',
          execute: async ({ item, options }) =>
            await this.moveFromProcessing(item.id, STATE.IN_REVIEW, options, ISSUE.RULE_REVIEW),
        },
        {
          code: ACTION.FORWARD_PDF,
          label: 'Forward PDF',
          parameters: [
            { code: 'recipients', label: 'Recipients', type: 'EMAIL_LIST', required: true },
            { code: 'subject', label: 'Subject', type: 'TEXT', required: false },
            { code: 'body', label: 'Body', type: 'MULTILINE_TEXT', required: false },
          ],
          execute: async ({ parameters }) => {
            const recipients = parameters.recipients as string[];
            // The engine treats undefined, null and '' as a missing optional parameter; whitespace-only
            // counts as missing too. Blank becomes null and any other text is trimmed, once, here.
            const text = (value: unknown): string | null =>
              typeof value === 'string' && value.trim() ? value.trim() : null;
            const subject = text(parameters.subject);
            const body = text(parameters.body);

            return { recipients, subject, body };
          },
        },
      ],
    };
  }

  private fields(
    definitions: DictionaryDefinitions,
  ): AutomationRulesEngineFieldDeclaration<Item>[] {
    return [
      ...this.fieldsService.fields(),
      this.supplierAssignedToLegalEntity(),
      ...this.dictionaryFields.fields(definitions),
    ];
  }

  /** The T-136 condition, fed with the persisted ids so it too reads persisted state, like every field. */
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

  /**
   * Moves the invoice through an automatic edge from its PERSISTED state and writes the new state,
   * with the issue the action sets, in the savepoint of the action. The business table runs only
   * after the `PROCESSING` claim, so every action starts from `PROCESSING` unless an action applied
   * before it already moved the invoice; the machine rejects an edge the invoice cannot take, and
   * the failure rolls back only this action.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-091
   */
  private async moveFromProcessing(
    invoiceId: string,
    targetCode: string,
    options: RepositoryOptions,
    issue?: BusinessPartnerPortalPurchaseInvoiceHeaderIssueCode,
  ) {
    const target = await this.stateReader.findStateByCode(
      ENTITY_TYPE,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
      targetCode,
    );

    if (!target) {
      throw new Error(
        `State "${targetCode}" is not configured for purchase invoices: invoice ${invoiceId} cannot move on`,
      );
    }

    const { stateId: fromStateId, issues } = await this.fieldsService.persisted(invoiceId, options);

    await this.transitioner.transition(
      ENTITY_TYPE,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE_FIELD,
      invoiceId,
      fromStateId,
      target.id,
      true,
      null,
      options,
    );
    await this.updateInvoiceService.main(
      {
        id: invoiceId,
        stateId: target.id,
        ...(issue && {
          issues: businessPartnerPortalApplyPurchaseInvoiceIssueChanges(issues, [
            { set: [issue], clear: [] },
          ]),
        }),
      },
      undefined,
      { repositoryOptions: options },
    );

    return { fromStateId, toStateId: target.id, toStateCode: target.code };
  }
}
