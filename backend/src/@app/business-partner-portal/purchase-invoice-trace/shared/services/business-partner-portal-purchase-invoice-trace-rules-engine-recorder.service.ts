import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import type { AutomationRulesEngineEvaluationResult } from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';

/**
 * Records in the invoice trace what one rules-engine execution did: one `RULE_ACTION` row per
 * executed action, with its parameters and its result. The engine persists none of it, so the
 * caller hands the evaluation result here right after `evaluate()`.
 *
 * Pass the same `handlerMeta` the evaluation ran with: the rows are written through its
 * repository options, inside the caller's transaction, so they commit or roll back with the
 * operation they describe. A rule that did not match has no actions and writes nothing.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceTraceRulesEngineRecorderService {
  constructor(
    private readonly createService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
  ) {}

  /** `accountId` is the account that caused the evaluation, null when the system acted. */
  async main(
    result: AutomationRulesEngineEvaluationResult,
    accountId: string | null,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // Sequential: rowId is the tie-break of rows sharing an instant, so the insert order is the
    // execution order.
    for (const rule of result.rules) {
      for (const action of rule.actions) {
        await this.createService.main(
          {
            id: uuid(),
            purchaseInvoiceHeaderId: result.itemId,
            eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.RULE_ACTION,
            accountId,
            detail: {
              ruleId: rule.ruleId,
              ruleName: rule.ruleName,
              priority: rule.priority,
              actionId: action.actionId,
              actionTypeCode: action.actionTypeCode,
              sort: action.sort,
              parameters: action.parameters,
              status: action.status,
              output: action.output ?? null,
              error: action.error ?? null,
            },
          },
          handlerMeta,
        );
      }
    }
  }
}
