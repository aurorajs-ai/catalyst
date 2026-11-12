import Anthropic from '@anthropic-ai/sdk';
import { BusinessPartnerKeysEnum } from '@api/business-partner-portal/shared/types/index.js';
import {
  BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS,
  BusinessPartnerPortalExtractionStepTwoService,
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoResult,
} from '@app/business-partner-portal/shared/index.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/ports/index.js';
import { Inject, Injectable } from '@nestjs/common';

import {
  BUSINESS_PARTNER_PORTAL_STEP_TWO_PROMPT_VERSION,
  businessPartnerPortalAnthropicBuildStepTwoRequest,
  businessPartnerPortalAnthropicMapStepTwoAnswer,
  businessPartnerPortalResolveAnthropicApiKey,
} from '../shared/index.js';

// A batch holds one request, so any fixed id identifies it.
const BATCH_REQUEST_CUSTOM_ID = 'step-two';

@Injectable()
export class BusinessPartnerPortalAnthropicExtractionStepTwoService extends BusinessPartnerPortalExtractionStepTwoService {
  private readonly client: Anthropic;

  // Fail-closed: the resolver throws without the API key, so boot fails while this adapter is wired.
  constructor(
    @Inject(TOOLS_KEY_VALUE_CONFIG) private readonly keyValueConfig: IToolsKeyValueConfig,
  ) {
    super();
    this.client = new Anthropic({ apiKey: businessPartnerPortalResolveAnthropicApiKey() });
  }

  async submit(
    request: BusinessPartnerPortalExtractionStepTwoRequest,
  ): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    // Both keys are read on every call so an operator's change applies to the next invoice.
    const model = await this.readKey(
      BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_MODEL,
      isNonBlankString,
      'a non-blank text',
    );
    const batchMode = await this.readKey(
      BusinessPartnerKeysEnum.BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_BATCH_MODE,
      isBoolean,
      'a boolean',
    );
    const params = businessPartnerPortalAnthropicBuildStepTwoRequest(request, model);

    if (batchMode) {
      const batch = await this.client.messages.batches.create({
        requests: [{ custom_id: BATCH_REQUEST_CUSTOM_ID, params }],
      });

      // The batch id is all `collect` needs: the answer mapper does not depend on the request.
      return { status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING, ref: batch.id };
    }

    // 32 000 output tokens need a streamed call; the final message is the complete answer.
    return this.toResult(await this.client.messages.stream(params).finalMessage());
  }

  async collect(ref: string): Promise<BusinessPartnerPortalExtractionStepTwoResult> {
    const batch = await this.client.messages.batches.retrieve(ref);

    if (batch.processing_status !== 'ended') {
      return { status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.PENDING, ref };
    }

    // The batch holds exactly one request, so the first (and only) entry is the invoice's.
    for await (const entry of await this.client.messages.batches.results(ref)) {
      if (entry.result.type !== 'succeeded') {
        throw new Error(
          `Anthropic batch ${ref} ended with a ${entry.result.type} result; the invoice was not read.`,
        );
      }

      return this.toResult(entry.result.message);
    }

    throw new Error(`Anthropic batch ${ref} ended without a result for the invoice.`);
  }

  private toResult(message: Anthropic.Message): BusinessPartnerPortalExtractionStepTwoResult {
    // A refusal and a cut-off answer come back the same on every retry: retrying only burns attempts.
    if (message.stop_reason === 'refusal' || message.stop_reason === 'max_tokens') {
      throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(
        `The Anthropic model did not finish reading the invoice (stop_reason: ${message.stop_reason}).`,
      );
    }

    const textBlock = message.content.find((block) => block.type === 'text');
    if (!textBlock) {
      throw new Error('The Anthropic answer carries no text block.');
    }

    return {
      status: BUSINESS_PARTNER_PORTAL_EXTRACTION_STEP_TWO_STATUS.COMPLETED,
      answer: businessPartnerPortalAnthropicMapStepTwoAnswer(textBlock.text),
      // The model that answered, so a collected batch is traced like a direct call.
      reader: {
        model: message.model,
        promptVersion: BUSINESS_PARTNER_PORTAL_STEP_TWO_PROMPT_VERSION,
      },
    };
  }

  private async readKey<T>(
    key: string,
    isValid: (value: unknown) => value is T,
    expected: string,
  ): Promise<T> {
    // A failure to read propagates untouched: the database may be back on the next attempt.
    const value = await this.keyValueConfig.getKeyValue(key);

    if (value === null || value === undefined) {
      throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(
        `Key-value "${key}" has no value; set it in the key-value configuration.`,
      );
    }

    if (!isValid(value)) {
      throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(
        `Key-value "${key}" must be ${expected}.`,
      );
    }

    return value;
  }
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}
