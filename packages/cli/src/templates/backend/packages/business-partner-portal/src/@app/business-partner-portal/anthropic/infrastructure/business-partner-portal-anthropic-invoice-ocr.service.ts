import Anthropic from '@anthropic-ai/sdk';
import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE,
  BusinessPartnerPortalInvoiceOcrService,
  BusinessPartnerPortalInvoiceOcrUnrecoverableError,
  type BusinessPartnerPortalInvoiceOcrInput,
  type BusinessPartnerPortalInvoiceOcrResult,
} from '@app/business-partner-portal/shared/index.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';

import {
  BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION,
  businessPartnerPortalAnthropicBuildStepOneRequest,
  businessPartnerPortalAnthropicMapStepOneAnswer,
  businessPartnerPortalResolveAnthropicApiKey,
} from '../shared/index.js';

const { CONFIG_MISSING, CONFIG_INVALID, MODEL_REFUSED, ANSWER_TRUNCATED, ANSWER_INVALID } =
  BUSINESS_PARTNER_PORTAL_INVOICE_OCR_ERROR_CODE;

/**
 * Step 1 of the extraction: a Claude model reads the stored document and answers the portal's
 * structure. The model id comes from key-value on every call, so an operator's change applies to
 * the next document. A network, rate-limit or server error of the API is rethrown untouched so the
 * extraction job retries it; every failure retrying cannot fix is the provider-neutral unrecoverable
 * error with its code.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-007
 */
@Injectable()
export class BusinessPartnerPortalAnthropicInvoiceOcrService extends BusinessPartnerPortalInvoiceOcrService {
  private readonly client: Anthropic;

  // Fail-closed: the resolver throws without the API key, so boot fails while this adapter is wired.
  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {
    super();
    this.client = new Anthropic({ apiKey: businessPartnerPortalResolveAnthropicApiKey() });
  }

  async analyze(
    input: BusinessPartnerPortalInvoiceOcrInput,
  ): Promise<BusinessPartnerPortalInvoiceOcrResult> {
    const model = await this.readModel();
    const params = businessPartnerPortalAnthropicBuildStepOneRequest(input, model);

    // 32 000 output tokens need a streamed call; the final message is the complete answer.
    const message = await this.client.messages.stream(params).finalMessage();

    // The content of a refused or cut answer is never read: it would parse as a partial reading.
    if (message.stop_reason === 'refusal') {
      throw new BusinessPartnerPortalInvoiceOcrUnrecoverableError(
        MODEL_REFUSED,
        'The Anthropic model refused to read the document (stop_reason: refusal).',
      );
    }

    if (message.stop_reason === 'max_tokens') {
      throw new BusinessPartnerPortalInvoiceOcrUnrecoverableError(
        ANSWER_TRUNCATED,
        'The Anthropic answer was cut by the output limit (stop_reason: max_tokens).',
      );
    }

    const textBlock = message.content.find((block) => block.type === 'text');
    if (!textBlock) {
      throw new BusinessPartnerPortalInvoiceOcrUnrecoverableError(
        ANSWER_INVALID,
        'The Anthropic answer carries no text block.',
      );
    }

    const reading = businessPartnerPortalAnthropicMapStepOneAnswer(
      textBlock.text,
      input.extraFieldNames,
    );

    return {
      ...reading,
      reader: { model, promptVersion: BUSINESS_PARTNER_PORTAL_STEP_ONE_PROMPT_VERSION },
    };
  }

  private async readModel(): Promise<string> {
    const key = BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_DOCUMENT_EXTRACTION_MODEL;
    // A failure to read propagates untouched: the database may be back on the next attempt.
    const value = await this.keyValueConfig.getKeyValue(key);

    if (value === null || value === undefined) {
      throw new BusinessPartnerPortalInvoiceOcrUnrecoverableError(
        CONFIG_MISSING,
        `Key-value "${key}" has no value; set it in the key-value configuration.`,
      );
    }

    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new BusinessPartnerPortalInvoiceOcrUnrecoverableError(
        CONFIG_INVALID,
        `Key-value "${key}" must be a non-blank text.`,
      );
    }

    return value;
  }
}
