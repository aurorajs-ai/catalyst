import { BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT } from '@app/business-partner-portal/agents/index.js';
import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  BusinessPartnerPortalInvoiceOcrService,
  type BusinessPartnerPortalInvoiceOcrInput,
  type BusinessPartnerPortalInvoiceOcrResult,
} from '@app/business-partner-portal/shared/index.js';
import { TOOLS_AGENT_RUNNER, type IToolsAgentRunner } from '@bridges/tools/agent/index.js';
import { Inject, Injectable } from '@nestjs/common';

import {
  businessPartnerPortalIsFinalAgentFailure,
  businessPartnerPortalMapStepOneAnswer,
  businessPartnerPortalToAgentReading,
  businessPartnerPortalToStepOneAgentInput,
} from '../shared/index.js';

/**
 * Step 1 of the extraction: the agent `invoice-step-one` reads the document into the portal's
 * structure and classifies it. Its active version chooses provider and model, so a change applies to
 * the next document. A failure that retrying cannot fix (no version, a missing credential, the
 * monthly limit, a refusal) is an invalid request: the job fails with `CONFIG_INVALID`.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-026
 */
@Injectable()
export class BusinessPartnerPortalAgentInvoiceOcrService extends BusinessPartnerPortalInvoiceOcrService {
  constructor(@Inject(TOOLS_AGENT_RUNNER) private readonly runner: IToolsAgentRunner) {
    super();
  }

  async analyze(
    input: BusinessPartnerPortalInvoiceOcrInput,
  ): Promise<BusinessPartnerPortalInvoiceOcrResult> {
    const definition = BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT;

    try {
      const run = await this.runner.run(
        definition,
        businessPartnerPortalToStepOneAgentInput(input),
      );

      return {
        ...businessPartnerPortalMapStepOneAnswer(run.output),
        reading: businessPartnerPortalToAgentReading(definition.code, run),
      };
    } catch (error) {
      if (businessPartnerPortalIsFinalAgentFailure(error)) {
        throw new BusinessPartnerPortalInvoiceOcrInvalidRequestError(error.message);
      }
      throw error;
    }
  }
}
