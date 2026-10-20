import type { BusinessPartnerPortalPurchaseInvoiceHeader } from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService } from '@app/business-partner-portal/purchase-invoice-trace/shared/index.js';
import {
  BusinessPartnerPortalDeleteSupplierDocumentByIdService,
  type BusinessPartnerPortalDeletedSupplierDocumentFile,
} from '@app/business-partner-portal/supplier-document/application/delete/business-partner-portal-delete-supplier-document-by-id.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  DRIZZLE_CONNECTION,
  HandlerMeta,
  type DrizzleDatabaseLike,
  type QueryStatement,
} from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_EVALUATOR,
  type AutomationRulesEngineEvaluationResult,
  type AutomationRulesEngineItem,
  type IAutomationRulesEngineEvaluator,
} from '@bridges/automation/rules-engine/index.js';
import { Inject, Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalExtractionStepTwoFieldRead } from '../../../shared/extraction-step-two/business-partner-portal-extraction-step-two-reconciliation.types.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService } from './business-partner-portal-purchase-invoice-header-hold-release-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService } from './business-partner-portal-purchase-invoice-header-pdf-forwarder.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION } from './business-partner-portal-purchase-invoice-header-rules-engine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from './business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ACTION,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
} from './business-partner-portal-purchase-invoice-supplier-identification-rules-engine.registration.js';

const ACTION = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_RULES_ENGINE_ACTION;
const IDENTIFICATION_ACTION =
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ACTION;

const STATE_RELATIONS: QueryStatement = {
  relations: { state: { relations: { category: true } } },
};

type InvoiceHandlerMeta = HandlerMeta & { currentAccount?: AuthenticatedAccount };

export interface BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluation {
  result: AutomationRulesEngineEvaluationResult;
  /** A `DELETE` action succeeded: the invoice no longer exists. */
  isDeleted: boolean;
}

export interface BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationEvaluation {
  result: AutomationRulesEngineEvaluationResult;
  /** An `ASSOCIATE_TO_SUPPLIER` action succeeded: the invoice has a supplier it did not have. */
  isSupplierAssociated: boolean;
}

/**
 * The two rules-engine tables of an invoice, each evaluated by its own entry method: `identifySupplier()`
 * for the supplier-identification table and `main()` for the business table. Each execution and the
 * trace of what it did commit in ONE transaction of its own (the recorder writes through the same
 * repository options), so the identification commits before the business evaluation starts and
 * nothing slow ever has to run inside a transaction between them.
 *
 * Only `main()` has post-commit effects, because only business actions can produce them: after the
 * commit the state the invoice ended in announces itself, so a notice never describes a move that
 * rolled back. The same goes for the deferred release of a `HOLD`: its job is enqueued only once
 * the invoice is committed as HELD, and a `FORWARD_PDF` mail leaves only after the commit too, on
 * every evaluation (the PRD wants a re-evaluation to forward again). Both the identification
 * pipeline and the manual correction run the two entry methods, identification first.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-034
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-021
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-022
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluationService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    @Inject(AUTOMATION_RULES_ENGINE_EVALUATOR)
    private readonly evaluator: IAutomationRulesEngineEvaluator,
    private readonly recorder: BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService,
    private readonly stateEnteredService: BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
    private readonly holdReleaseProducer: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaseProducerService,
    private readonly pdfForwarder: BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService,
    private readonly deleteSupplierDocumentService: BusinessPartnerPortalDeleteSupplierDocumentByIdService,
  ) {}

  /** Evaluates the supplier-identification table: it only decides the supplier, so it has no post-commit effect. */
  async identifySupplier({
    invoiceId,
    handlerMeta,
  }: {
    invoiceId: string;
    handlerMeta?: InvoiceHandlerMeta;
  }): Promise<BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationEvaluation> {
    const { result } = await this.evaluateAndRecord(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
      invoiceId,
      handlerMeta,
    );

    return {
      result,
      isSupplierAssociated: this.hasSucceeded(result, IDENTIFICATION_ACTION.ASSOCIATE_TO_SUPPLIER),
    };
  }

  /**
   * `stepTwoFieldReads` is what makes a discrepancy visible: only the resume that follows a step 2
   * run passes them, so every other evaluation sees none.
   *
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-033
   */
  async main({
    invoiceId,
    handlerMeta,
    stepTwoFieldReads,
  }: {
    invoiceId: string;
    handlerMeta?: InvoiceHandlerMeta;
    stepTwoFieldReads?: readonly BusinessPartnerPortalExtractionStepTwoFieldRead[];
  }): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderRulesEvaluation> {
    const { result, before, accountId } = await this.evaluateAndRecord(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      invoiceId,
      handlerMeta,
      (invoice) => ({ ...invoice, stepTwoFieldReads: stepTwoFieldReads ?? null }),
    );

    const succeeded = (actionTypeCode: string): boolean =>
      this.hasSucceeded(result, actionTypeCode);
    const isDeleted = succeeded(ACTION.DELETE);
    // Only the HOLD that moved the invoice reports its days: a later HOLD that found it already
    // HELD succeeds with `isUnchanged` and no days.
    const heldDays = result.rules
      .flatMap((rule) => rule.actions)
      .findLast(
        (action) =>
          action.actionTypeCode === ACTION.HOLD &&
          action.status === 'succeeded' &&
          typeof action.output?.days === 'number',
      )?.output?.days;

    // The document row went with the invoice inside the transaction; its file leaves only now,
    // after the commit (a failed delete is logged by the service, never thrown).
    for (const deleted of this.deletedSupplierDocuments(result)) {
      await this.deleteSupplierDocumentService.deleteStoredFile(deleted);
    }

    if (!isDeleted) {
      const after = await this.findInvoiceService.main(invoiceId, STATE_RELATIONS, handlerMeta);

      if (after.stateId !== before.stateId && after.state) {
        await this.stateEnteredService.main(after, {
          code: after.state.code,
          categoryCode: after.state.category?.code ?? '',
        });
      }

      // The hold counts only if the invoice ENDED held: a later action may have moved it on, and an
      // invoice that was already held has its job from the earlier hold.
      if (
        typeof heldDays === 'number' &&
        before.stateId !== after.stateId &&
        after.state?.code === BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE.HELD
      ) {
        await this.holdReleaseProducer.schedule({
          invoiceId,
          days: heldDays,
          heldAt: new Date(),
        });
      }

      // Last on purpose: a hanging or crashing mail must not skip the notice or the hold release.
      for (const forward of this.forwardedPdfs(result)) {
        await this.pdfForwarder.main({ invoiceId, ...forward, accountId });
      }
    }

    return { result, isDeleted };
  }

  /**
   * Reads the invoice, evaluates `entityType` on it and records the trace in ONE transaction.
   * `before` is the invoice as read when the evaluation started, with its state and category, which
   * the business entry method compares with the state the invoice ends in. `toItem` shapes what the
   * engine receives from it; the identification table gets the invoice unchanged.
   */
  private async evaluateAndRecord(
    entityType: string,
    invoiceId: string,
    handlerMeta?: InvoiceHandlerMeta,
    toItem: (invoice: BusinessPartnerPortalPurchaseInvoiceHeader) => AutomationRulesEngineItem = (
      invoice,
    ) => invoice,
  ) {
    const before = await this.findInvoiceService.main(invoiceId, STATE_RELATIONS, handlerMeta);
    const accountId = handlerMeta?.currentAccount?.id ?? null;

    // `db.transaction` types its result as `unknown`: the callback returns the evaluation result.
    const result = (await this.db.transaction(async (tx) => {
      const txHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
      };
      const evaluated = await this.evaluator.evaluate(
        entityType,
        toItem(before),
        txHandlerMeta.repositoryOptions!,
      );

      // A succeeded DELETE removed the invoice together with its traces (BR-BPP-PURCHASE-INVOICE-HEADER-022):
      // recording now would insert rows for an invoice that no longer exists. The deletion is audited only
      // when the caller passes auditing; the identification pipeline does not, so it leaves no record.
      if (!this.hasSucceeded(evaluated, ACTION.DELETE)) {
        await this.recorder.main(evaluated, accountId, txHandlerMeta);
      }

      return evaluated;
    })) as AutomationRulesEngineEvaluationResult;

    return { result, before, accountId };
  }

  private hasSucceeded(
    result: AutomationRulesEngineEvaluationResult,
    actionTypeCode: string,
  ): boolean {
    return result.rules.some((rule) =>
      rule.actions.some(
        (action) => action.actionTypeCode === actionTypeCode && action.status === 'succeeded',
      ),
    );
  }

  /** The stored file of every linked document a succeeded `DELETE` removed with its invoice. */
  private deletedSupplierDocuments(
    result: AutomationRulesEngineEvaluationResult,
  ): BusinessPartnerPortalDeletedSupplierDocumentFile[] {
    return result.rules
      .flatMap((rule) => rule.actions)
      .filter((action) => action.actionTypeCode === ACTION.DELETE && action.status === 'succeeded')
      .map((action) => action.output?.deletedSupplierDocument)
      .filter((deleted): deleted is BusinessPartnerPortalDeletedSupplierDocumentFile => !!deleted);
  }

  /**
   * The mailboxes and the optional subject and body of every `FORWARD_PDF` that succeeded, one
   * entry per action, in execution order.
   */
  private forwardedPdfs(
    result: AutomationRulesEngineEvaluationResult,
  ): { recipients: string[]; subject: string | null; body: string | null }[] {
    // The output is untyped jsonb: anything that is not a string becomes null.
    const text = (value: unknown): string | null => (typeof value === 'string' ? value : null);

    return result.rules
      .flatMap((rule) => rule.actions)
      .filter(
        (action) => action.actionTypeCode === ACTION.FORWARD_PDF && action.status === 'succeeded',
      )
      .flatMap((action) =>
        Array.isArray(action.output?.recipients)
          ? [
              {
                recipients: action.output.recipients as string[],
                subject: text(action.output.subject),
                body: text(action.output.body),
              },
            ]
          : [],
      );
  }
}
