import type Anthropic from '@anthropic-ai/sdk';
import {
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoDocument,
  type BusinessPartnerPortalExtractionStepTwoPosition,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoRequestedField,
  type BusinessPartnerPortalExtractionStepTwoValueType,
} from '@app/business-partner-portal/shared/index.js';

import { BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA } from '../types/index.js';

type ImageMediaType = 'image/png' | 'image/jpeg' | 'image/webp';

const VALUE_TYPE_LABEL: Record<BusinessPartnerPortalExtractionStepTwoValueType, string> = {
  TEXT: 'text',
  ENCRYPTED: 'text',
  UNSUPPORTED: 'text',
  NUMBER: 'number',
  DATE: 'date',
  BOOLEAN: 'boolean',
  SELECT: 'option code',
  MULTISELECT: 'option code',
};

// The converter that stores an answer accepts one format per type: a regional one ("109,67",
// "31/10/2026") would be discarded as not found, so the model is told the accepted format.
const ANSWER_FORMAT: Partial<Record<BusinessPartnerPortalExtractionStepTwoValueType, string>> = {
  NUMBER: 'a number with a dot as decimal separator and no thousands separator, such as 1234.56',
  DATE: 'a date as YYYY-MM-DD',
  BOOLEAN: 'true or false',
};

// Fixed and first in the request, so every document shares the same cacheable prefix.
const SYSTEM_PROMPT = [
  'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.',
  'Look for exactly the fields you are asked for, using the context given for each one.',
  'Copy a text exactly as printed. Answer a number, a date or a boolean in the format given for each field, whatever format the document prints.',
  'Never invent a value: use null for a field the document does not show.',
  'A field marked HEADER is answered once. A field marked LINE is answered for every listed position, matched by its positionNumber.',
  'When admitted values are listed, prefer one of them, but answer what is printed if none matches.',
  'When option codes are listed for a field, answer only with those codes, exactly as written: one code, or a list of codes when a list is asked for. Use null when none applies.',
].join('\n');

// One request shape for both modes: the direct call and the single request of a batch.
export function businessPartnerPortalAnthropicBuildStepTwoRequest(
  request: BusinessPartnerPortalExtractionStepTwoRequest,
  model: string,
): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model,
    max_tokens: 16000,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          documentBlock(request.document),
          { type: 'text', text: userText(request.requestedFields, request.positions) },
        ],
      },
    ],
    // Thinking is left at the model default: Claude Sonnet 5.5 rejects `{ type: 'disabled' }`.
    output_config: {
      format: {
        type: 'json_schema',
        schema: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA,
      },
      effort: 'low',
    },
  };
}

function documentBlock(
  document: BusinessPartnerPortalExtractionStepTwoDocument,
): Anthropic.DocumentBlockParam | Anthropic.ImageBlockParam {
  const data = document.content.toString('base64');

  if (document.mediaType === 'application/pdf') {
    return { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } };
  }

  if (isImageMediaType(document.mediaType)) {
    return { type: 'image', source: { type: 'base64', media_type: document.mediaType, data } };
  }

  throw new BusinessPartnerPortalExtractionStepTwoUnrecoverableError(
    `The Anthropic provider reads PDF, PNG, JPEG and WebP documents; received "${document.mediaType}".`,
  );
}

function isImageMediaType(mediaType: string): mediaType is ImageMediaType {
  return mediaType === 'image/png' || mediaType === 'image/jpeg' || mediaType === 'image/webp';
}

function userText(
  fields: readonly BusinessPartnerPortalExtractionStepTwoRequestedField[],
  positions: readonly BusinessPartnerPortalExtractionStepTwoPosition[],
): string {
  return [
    'Read the attached invoice and answer the fields below.',
    '',
    'Requested fields:',
    ...fields.flatMap(fieldLines),
    '',
    'Positions already stored for this invoice (use positionNumber to answer the LINE fields):',
    ...(positions.length === 0 ? ['- none'] : positions.map(positionLine)),
  ].join('\n');
}

function fieldLines(field: BusinessPartnerPortalExtractionStepTwoRequestedField): string[] {
  const lines = [`- ${field.scope} ${field.code} (${VALUE_TYPE_LABEL[field.valueType]})`];

  const answerFormat = ANSWER_FORMAT[field.valueType];
  if (answerFormat) {
    lines.push(`  Answer format: ${answerFormat}`);
  }
  if (field.dictionaryContext) {
    lines.push(`  Dictionary context: ${field.dictionaryContext}`);
  }
  if (field.profileContext) {
    lines.push(`  Profile context: ${field.profileContext}`);
  }
  if (field.admittedValues.length > 0) {
    lines.push(`  Admitted values: ${field.admittedValues.join(', ')}`);
  }
  if (field.choices) {
    const instruction = field.choices.isMultiple
      ? 'Answer with a list of the option codes that apply, using only these codes'
      : 'Answer with exactly one of these option codes';
    lines.push(`  ${instruction}: ${field.choices.codes.join(', ')}`);
  }

  return lines;
}

function positionLine(position: BusinessPartnerPortalExtractionStepTwoPosition): string {
  return `- positionNumber ${position.positionNumber}: ${position.description} (quantity ${position.quantity}, unit price ${position.unitPrice}, total ${position.positionTotal})`;
}
