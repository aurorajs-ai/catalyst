import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT,
  BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT,
  type BusinessPartnerPortalInvoiceFieldsAgentInput,
  type BusinessPartnerPortalInvoiceFieldsAgentOutput,
  type BusinessPartnerPortalInvoiceReviewAgentInput,
  type BusinessPartnerPortalInvoiceReviewAgentOutput,
} from '@app/business-partner-portal/agents/index.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  BusinessPartnerPortalExtractionStepTwoService,
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoResult,
} from '@app/business-partner-portal/shared/index.js';
import {
  TOOLS_AGENT_RUNNER,
  type IToolsAgentRunner,
  type ToolsAgentDefinition,
  type ToolsAgentRunResult,
} from '@bridges/tools/agent/index.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';

import {
  businessPartnerPortalIsFinalAgentFailure,
  businessPartnerPortalMapStepTwoAnswer,
  businessPartnerPortalToAgentReading,
  businessPartnerPortalToStepTwoAgentInput,
} from '../shared/index.js';

type Definition = ToolsAgentDefinition<
  BusinessPartnerPortalInvoiceFieldsAgentInput | BusinessPartnerPortalInvoiceReviewAgentInput,
  BusinessPartnerPortalInvoiceFieldsAgentOutput | BusinessPartnerPortalInvoiceReviewAgentOutput
>;

/**
 * Step 2 of the extraction: one run of `invoice-review` reads the profile fields and reviews the
 * doubt of a doubtful invoice; one run of `invoice-fields` reads the fields otherwise. The reference
 * of a deferred run is `<agent>:<reference of the runner>`, because `collect` needs the definition.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-069
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-080
 * @rule BR-BPP-SUPPLIER-DOCUMENT-031
 */
@Injectable()
export class BusinessPartnerPortalAgentExtractionStepTwoService extends BusinessPartnerPortalExtractionStepTwoService {
  constructor(
    @Inject(TOOLS_AGENT_RUNNER) private readonly runner: IToolsAgentRunner,
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {
    super();
  }

  async submit(
    request: BusinessPartnerPortalExtractionStepTwoRequest,
  ): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    // An ENCRYPTED answer is never written or traced, so it is not asked: the field stays `NOT_FOUND`.
    const requestedFields = request.requestedFields.filter(
      ({ valueType }) => valueType !== 'ENCRYPTED',
    );

    if (requestedFields.length === 0 && !request.doubtReview) {
      return {
        status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED,
        answer: { header: [], lines: [] },
      };
    }

    const isBatch = await this.readBatchMode();
    const definition: Definition = request.doubtReview
      ? BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT
      : BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT;
    const input = businessPartnerPortalToStepTwoAgentInput({ ...request, requestedFields });

    return await this.failingForGood(async () => {
      if (!isBatch) {
        return this.toResult(definition, await this.runner.run(definition, input));
      }

      const { reference } = await this.runner.submit(definition, input);

      return {
        status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING,
        ref: `${definition.code}:${reference}`,
      };
    });
  }

  async collect(ref: string): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    // A reference without an agent is from before the agent manager: the runner does not know it.
    const [, code, reference] = /^(?:([^:]+):)?(.*)$/s.exec(ref)!;
    const definition: Definition =
      code === BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT.code
        ? BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT
        : BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT;

    return await this.failingForGood(async () => {
      const collected = await this.runner.collect(definition, reference!);

      return collected.status === 'PENDING'
        ? { status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING, ref }
        : this.toResult(definition, collected);
    });
  }

  private toResult(
    definition: Definition,
    run: ToolsAgentRunResult<
      BusinessPartnerPortalInvoiceFieldsAgentOutput | BusinessPartnerPortalInvoiceReviewAgentOutput
    >,
  ): BusinessPartnerPortalExtractionStepTwoResult {
    return {
      status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED,
      answer: businessPartnerPortalMapStepTwoAnswer(run.output),
      reading: businessPartnerPortalToAgentReading(definition.code, run),
    };
  }

  private async failingForGood<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (error) {
      if (businessPartnerPortalIsFinalAgentFailure(error)) {
        throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(error.message);
      }
      throw error;
    }
  }

  // Read on every call, so an operator's change applies to the next invoice.
  private async readBatchMode(): Promise<boolean> {
    const key = BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_BATCH_MODE;
    const value = await this.keyValueConfig.getKeyValue(key);

    if (typeof value !== 'boolean') {
      throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(
        `Key-value "${key}" must be a boolean.`,
      );
    }

    return value;
  }
}
