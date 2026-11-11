import {
  BusinessPartnerPortalInvoiceOcrInput,
  BusinessPartnerPortalInvoiceOcrInvalidRequestError,
  BusinessPartnerPortalInvoiceOcrResult,
  BusinessPartnerPortalInvoiceOcrService,
} from '@app/business-partner-portal/shared/index.js';
import DocumentIntelligence, {
  type AnalyzeOperationOutput,
  type DocumentIntelligenceClient,
  getLongRunningPoller,
  isUnexpected,
} from '@azure-rest/ai-document-intelligence';
import { Injectable } from '@nestjs/common';

import {
  businessPartnerPortalAzureClassifyInvoice,
  businessPartnerPortalAzureMapInvoiceResult,
  businessPartnerPortalResolveAzureDocumentIntelligenceCredentials,
} from '../shared/index.js';

const API_VERSION = '2024-11-30';
const MODEL_ID = 'prebuilt-invoice';
const MAX_QUERY_FIELDS = 20;

@Injectable()
export class BusinessPartnerPortalAzureInvoiceOcrService extends BusinessPartnerPortalInvoiceOcrService {
  private readonly client: DocumentIntelligenceClient;

  constructor() {
    super();
    const { endpoint, key } = businessPartnerPortalResolveAzureDocumentIntelligenceCredentials();
    this.client = DocumentIntelligence(endpoint, { key }, { apiVersion: API_VERSION });
  }

  async analyze(
    input: BusinessPartnerPortalInvoiceOcrInput,
  ): Promise<BusinessPartnerPortalInvoiceOcrResult> {
    // Rejected before any call: a split into several paid requests would be silent spend.
    if (input.extraFieldNames.length > MAX_QUERY_FIELDS) {
      throw new BusinessPartnerPortalInvoiceOcrInvalidRequestError(
        `Azure Document Intelligence accepts at most ${MAX_QUERY_FIELDS} query fields per request; received ${input.extraFieldNames.length}.`,
      );
    }

    // `queryFields` is a paid add-on: it is only requested when extra fields are asked for.
    const queryParameters =
      input.extraFieldNames.length > 0
        ? { features: ['queryFields'], queryFields: [...input.extraFieldNames] }
        : undefined;

    const initialResponse = await this.client
      .path('/documentModels/{modelId}:analyze', MODEL_ID)
      .post({
        contentType: 'application/json',
        body: { base64Source: input.content.toString('base64') },
        queryParameters,
      });

    if (isUnexpected(initialResponse)) {
      const { code, message } = initialResponse.body.error;
      throw new Error(`Azure Document Intelligence analysis failed: ${code}: ${message}`);
    }

    const finalResponse = await getLongRunningPoller(this.client, initialResponse).pollUntilDone();
    const operation = finalResponse.body;

    if (!isAnalyzeOperation(operation) || !operation.analyzeResult) {
      throw new Error('Azure Document Intelligence finished without an analyzeResult.');
    }

    const analyzeResult = operation.analyzeResult;

    return {
      classification: businessPartnerPortalAzureClassifyInvoice(analyzeResult.documents?.[0]),
      ...businessPartnerPortalAzureMapInvoiceResult(
        analyzeResult,
        input.extraFieldNames,
        input.legalEntityTin,
      ),
      rawResponse: operation,
    };
  }
}

// The SDK types the poller's final body as `unknown`; it is the operation object Azure returned.
function isAnalyzeOperation(
  body: unknown,
): body is AnalyzeOperationOutput & Record<string, unknown> {
  return typeof body === 'object' && body !== null;
}
