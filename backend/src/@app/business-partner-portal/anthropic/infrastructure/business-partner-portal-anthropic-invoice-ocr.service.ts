import Anthropic from '@anthropic-ai/sdk';
import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  BusinessPartnerPortalInvoiceOcrService,
  type BusinessPartnerPortalInvoiceOcrInput,
  type BusinessPartnerPortalInvoiceOcrResult,
} from '@app/business-partner-portal/shared/index.js';
import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';

import {
  BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION,
  businessPartnerPortalAnthropicBuildStepOneRequest,
  businessPartnerPortalAnthropicIsNonBlankString,
  businessPartnerPortalAnthropicMapStepOneAnswer,
  businessPartnerPortalAnthropicReadKeyValue,
  businessPartnerPortalResolveAnthropicApiKey,
} from '../shared/index.js';

/**
 * Step 1 of the extraction: one Claude model reads the document into the portal's structure and
 * classifies it. The model comes from the key-value on EVERY call, so an operator's change applies
 * to the next document; without a value, or with one that is not a text, the call fails as an
 * invalid request (the job then fails with `CONFIG_INVALID` and is not retried).
 *
 * The call streams: the answer can be long and the SDK refuses a non-streaming request with this
 * token budget. A refusal and a cut-off answer come back the same on every retry, so they are
 * invalid requests too.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-026
 */
@Injectable()
export class BusinessPartnerPortalAnthropicInvoiceOcrService extends BusinessPartnerPortalInvoiceOcrService {
  private readonly client: Anthropic;

  // Fail-closed: the resolver throws without the API key, so boot fails while this adapter is wired.
  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
  ) {
    super();
    this.client = new Anthropic({
      apiKey: businessPartnerPortalResolveAnthropicApiKey(),
      fetch: httpMonitor.createFetch({ system: 'anthropic', level: 'METADATA' }),
    });
  }

  async analyze(
    input: BusinessPartnerPortalInvoiceOcrInput,
  ): Promise<BusinessPartnerPortalInvoiceOcrResult> {
    const model = await this.readModel();
    const params = businessPartnerPortalAnthropicBuildStepOneRequest(input, model);
    const message = await this.client.messages.stream(params).finalMessage();

    if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
      throw new BusinessPartnerPortalInvoiceOcrInvalidRequestError(
        `The Anthropic model did not finish reading the invoice (stop_reason: ${message.stop_reason}).`,
      );
    }

    const textBlock = message.content.find((block) => block.type === 'text');
    if (!textBlock) {
      throw new Error('The Anthropic answer carries no text block.');
    }

    return {
      ...businessPartnerPortalAnthropicMapStepOneAnswer(textBlock.text),
      reading: {
        model: message.model,
        promptVersion: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_ONE_PROMPT_VERSION,
      },
    };
  }

  private async readModel(): Promise<string> {
    return await businessPartnerPortalAnthropicReadKeyValue(
      this.keyValueConfig,
      BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_ONE_MODEL,
      businessPartnerPortalAnthropicIsNonBlankString,
      'a non-blank text',
      (message) => new BusinessPartnerPortalInvoiceOcrInvalidRequestError(message),
    );
  }
}
