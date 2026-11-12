import { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import {
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoRequestedField,
  type BusinessPartnerPortalExtractionStepTwoValueType,
} from '@app/business-partner-portal/shared/index.js';

import { BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA } from '../types/index.js';
import {
  BUSINESS_PARTNER_PORTAL_STEP_TWO_PROMPT_VERSION,
  businessPartnerPortalAnthropicBuildStepTwoRequest,
} from './business-partner-portal-anthropic-build-step-two-request.function.js';

const CONTENT = Buffer.from('fictitious document bytes');
const MODEL = 'claude-fictitious-model';

const request = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoRequest> = {},
  mediaType = 'application/pdf',
): BusinessPartnerPortalExtractionStepTwoRequest => ({
  document: { content: CONTENT, mediaType },
  requestedFields: [
    {
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'agencyCode',
      dictionaryContext: 'Code of the issuing travel agency',
      profileContext: 'Printed top right, next to the logo',
      admittedValues: ['MAD01', 'BCN02'],
      choices: null,
      valueType: 'TEXT',
    },
    {
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
      code: 'locator',
      dictionaryContext: 'Booking locator of the line',
      profileContext: null,
      admittedValues: [],
      choices: null,
      valueType: 'TEXT',
    },
    {
      scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      code: 'supplierTin',
      dictionaryContext: null,
      profileContext: null,
      admittedValues: [],
      choices: null,
      valueType: 'TEXT',
    },
  ],
  positions: [
    {
      positionNumber: 1,
      description: 'Flight MAD-BCN',
      quantity: 2,
      unitPrice: 40,
      positionTotal: 80,
    },
    { positionNumber: 2, description: 'Hotel', quantity: 1, unitPrice: 120, positionTotal: 120 },
  ],
  reconciliation: null,
  ...overrides,
});

const build = (
  overrides: Partial<BusinessPartnerPortalExtractionStepTwoRequest> = {},
  mediaType = 'application/pdf',
) => businessPartnerPortalAnthropicBuildStepTwoRequest(request(overrides, mediaType), MODEL);

const userContent = (built: ReturnType<typeof build>) => {
  const [message] = built.messages;
  if (!message || typeof message.content === 'string') {
    throw new Error('Expected one user message with content blocks');
  }
  return message.content;
};

const userText = (built: ReturnType<typeof build>): string => {
  const block = userContent(built)[1];
  if (!block || block.type !== 'text') {
    throw new Error('Expected a text block after the document');
  }
  return block.text;
};

describe('businessPartnerPortalAnthropicBuildStepTwoRequest', () => {
  it('uses the model it receives', () => {
    expect(build().model).toBe(MODEL);
  });

  it('sends a PDF as a base64 document block with its media type', () => {
    expect(userContent(build())[0]).toEqual({
      type: 'document',
      source: { type: 'base64', media_type: 'application/pdf', data: CONTENT.toString('base64') },
    });
  });

  it.each(['image/png', 'image/jpeg', 'image/webp', 'image/gif'] as const)(
    'sends %s as a base64 image block with the declared media type',
    (mediaType) => {
      expect(userContent(build({}, mediaType))[0]).toEqual({
        type: 'image',
        source: { type: 'base64', media_type: mediaType, data: CONTENT.toString('base64') },
      });
    },
  );

  it.each(['image/tiff', 'text/plain', ''])(
    'rejects the media type %j as unrecoverable, naming it',
    (mediaType) => {
      expect(() => build({}, mediaType)).toThrow(
        BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
      );
      expect(() => build({}, mediaType)).toThrow(`"${mediaType}"`);
    },
  );

  it('lists every requested field with its scope and code', () => {
    const text = userText(build());

    expect(text).toContain('HEADER agencyCode');
    expect(text).toContain('LINE locator');
    expect(text).toContain('HEADER supplierTin');
  });

  it('carries the dictionary context, the profile context and the admitted values of a field', () => {
    const text = userText(build());

    expect(text).toContain('Code of the issuing travel agency');
    expect(text).toContain('Printed top right, next to the logo');
    expect(text).toContain('MAD01');
    expect(text).toContain('BCN02');
    expect(text).toContain('Booking locator of the line');
  });

  it('writes no context and no admitted values line for a field that has none', () => {
    const text = userText(
      build({
        requestedFields: [
          {
            scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
            code: 'supplierTin',
            dictionaryContext: null,
            profileContext: null,
            admittedValues: [],
            choices: null,
            valueType: 'TEXT',
          },
        ],
      }),
    );

    expect(text).toContain('HEADER supplierTin');
    expect(text).not.toContain('Dictionary context');
    expect(text).not.toContain('Profile context');
    expect(text).not.toContain('Admitted values');
  });

  it('lists the active option codes of a SELECT field and asks for exactly one of them', () => {
    const text = userText(
      build({
        requestedFields: [
          {
            scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
            code: 'cabinClass',
            dictionaryContext: null,
            profileContext: null,
            admittedValues: [],
            choices: { isMultiple: false, codes: ['ECONOMY', 'BUSINESS'] },
            valueType: 'SELECT',
          },
        ],
      }),
    );

    expect(text).toContain('HEADER cabinClass');
    expect(text).toContain('exactly one of these option codes: ECONOMY, BUSINESS');
  });

  it('lists the active option codes of a MULTISELECT field and asks for a list', () => {
    const text = userText(
      build({
        requestedFields: [
          {
            scope: BusinessPartnerPortalExtractionFieldScopeEnum.LINE,
            code: 'services',
            dictionaryContext: null,
            profileContext: null,
            admittedValues: [],
            choices: { isMultiple: true, codes: ['BAGGAGE', 'MEAL'] },
            valueType: 'MULTISELECT',
          },
        ],
      }),
    );

    expect(text).toContain('LINE services');
    expect(text).toContain(
      'a list of the option codes that apply, using only these codes: BAGGAGE, MEAL',
    );
  });

  it('writes no option line for a field without choices', () => {
    expect(userText(build())).not.toContain('option codes');
  });

  const typedField = (
    code: string,
    valueType: BusinessPartnerPortalExtractionStepTwoValueType,
  ): BusinessPartnerPortalExtractionStepTwoRequestedField => ({
    scope: BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
    code,
    dictionaryContext: null,
    profileContext: null,
    admittedValues: [],
    choices: null,
    valueType,
  });

  it('labels a NUMBER field and asks for a dot as decimal separator with no thousands separator', () => {
    const text = userText(build({ requestedFields: [typedField('totalAmount', 'NUMBER')] }));

    expect(text).toContain(
      [
        '- HEADER totalAmount (number)',
        '  Answer format: a number with a dot as decimal separator and no thousands separator, such as 1234.56',
      ].join('\n'),
    );
  });

  it('labels a DATE field and asks for YYYY-MM-DD', () => {
    const text = userText(build({ requestedFields: [typedField('invoiceDate', 'DATE')] }));

    expect(text).toContain(
      ['- HEADER invoiceDate (date)', '  Answer format: a date as YYYY-MM-DD'].join('\n'),
    );
  });

  it('labels a BOOLEAN field and asks for true or false', () => {
    const text = userText(build({ requestedFields: [typedField('isPaid', 'BOOLEAN')] }));

    expect(text).toContain(
      ['- HEADER isPaid (boolean)', '  Answer format: true or false'].join('\n'),
    );
  });

  it.each([
    ['TEXT', 'text'],
    ['ENCRYPTED', 'text'],
    ['UNSUPPORTED', 'text'],
    ['SELECT', 'option code'],
    ['MULTISELECT', 'option code'],
  ] as const)('labels a %s field as %s and gives it no answer format line', (valueType, label) => {
    const text = userText(build({ requestedFields: [typedField('someField', valueType)] }));

    expect(text).toContain(`- HEADER someField (${label})`);
    expect(text).not.toContain('Answer format');
  });

  it('tells the model to copy only texts as printed and to answer typed values in their field format', () => {
    const system = String(build().system).split('\n');

    expect(system).toContain(
      'Copy a text exactly as printed. Answer a number, a date or a boolean in the format given for each field, whatever format the document prints.',
    );
    expect(system.filter((line) => /as printed/.test(line))).toHaveLength(1);
  });

  it('describes the answer value in the JSON schema with the same split between texts and typed values', () => {
    const value = (
      BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA as {
        properties: { header: { items: { properties: { value: { description: string } } } } };
      }
    ).properties.header.items.properties.value;

    expect(value.description).toContain(
      'A text as printed in the document; a number, a date or a boolean in the answer format of its field',
    );
  });

  it('lists the stored positions as locators for the LINE fields', () => {
    const text = userText(build());

    expect(text).toContain('Flight MAD-BCN');
    expect(text).toContain('Hotel');
    expect(text).toMatch(/1.*Flight MAD-BCN/);
    expect(text).toMatch(/2.*Hotel/);
  });

  it('constrains the answer with the JSON schema through output_config.format', () => {
    expect(build().output_config?.format).toEqual({
      type: 'json_schema',
      schema: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA,
    });
  });

  it('describes an answer with header[] and lines[].positionNumber', () => {
    const schema = BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA as {
      required: string[];
      properties: { lines: { items: { required: string[] } } };
    };

    expect(schema.required).toEqual(['header', 'lines']);
    expect(schema.properties.lines.items.required).toEqual(['positionNumber', 'fields']);
  });

  describe('call parameters', () => {
    it('uses the measured parameters: 32 000 output tokens and a high effort', () => {
      const built = build();

      expect(built.max_tokens).toBe(32000);
      expect(built.output_config?.effort).toBe('high');
    });

    it('names the prompt version', () => {
      expect(BUSINESS_PARTNER_PORTAL_STEP_TWO_PROMPT_VERSION).toBe('step-two-2');
    });
  });

  describe('reconciliation', () => {
    const reconciliation = {
      stepOneReading: {
        header: { subtotal: 221.21, taxAmount: 40.15, totalAmount: 235.54 },
        positions: [
          { position: { positionNumber: 1, description: 'Rental' }, taxes: [{ percentage: 21 }] },
        ],
        taxBreakdowns: [{ percentage: 21, base: 221.21, amount: 40.15 }],
      },
      doubtReasons: [
        {
          code: 'TOTALS_DO_NOT_RECONCILE' as const,
          detail: { subtotal: 221.21, taxAmount: 40.15, totalAmount: 235.54, difference: 25.82 },
        },
      ],
      fieldContexts: [
        {
          code: 'totalAmount',
          dictionaryContext: 'Amount the invoice charges',
          profileContext: 'Bottom right box',
          admittedValues: [],
        },
      ],
    };
    const schemaOf = (built: ReturnType<typeof build>) =>
      (built.output_config?.format as { schema: Record<string, any> }).schema;

    it('adds nothing about the reconciliation when it is not requested', () => {
      const built = build();

      expect(userText(built)).not.toMatch(/reconcil/i);
      expect(String(built.system)).not.toMatch(/reconcil/i);
      expect(schemaOf(built).properties.reconciliation).toBeUndefined();
      expect(schemaOf(built).required).toEqual(['header', 'lines']);
    });

    it('carries the step 1 reading from the snapshot, the doubt reasons and the field contexts', () => {
      const text = userText(build({ reconciliation }));

      expect(text).toContain('"totalAmount":235.54');
      expect(text).toContain('"taxBreakdowns"');
      expect(text).toContain('"difference":25.82');
      expect(text).toContain('TOTALS_DO_NOT_RECONCILE');
      expect(text).toContain('Amount the invoice charges');
      expect(text).toContain('Bottom right box');
    });

    it('asks the model to make subtotal + taxAmount = totalAmount and to read a commission as a negative line', () => {
      const system = String(build({ reconciliation }).system);

      expect(system).toContain('subtotal + taxAmount = totalAmount');
      expect(system).toContain('negative line');
      expect(system).toContain('Never invent a figure');
      expect(system).toContain('reconciled to false');
    });

    it('puts the reconciliation in the answer schema with evidence as a list and the operation as an object', () => {
      const schema = schemaOf(build({ reconciliation }));
      const action = schema.properties.reconciliation.properties.actions.items;

      expect(schema.required).toEqual(['header', 'lines', 'reconciliation']);
      expect(schema.properties.reconciliation.required).toEqual([
        'actions',
        'reconciled',
        'humanReviewReason',
        'values',
      ]);
      expect(action.properties.evidence).toMatchObject({
        type: 'array',
        items: { type: 'string' },
      });
      expect(action.properties.kind.enum).toEqual(['confirm', 'correct', 'discard', 'reclassify']);
      expect(JSON.stringify(action.properties.operation)).toContain('"operator"');
      expect(action.properties.operation.anyOf[0].properties.operator.enum).toEqual([
        'add',
        'subtract',
        'none',
      ]);
      expect(Object.keys(schema.properties.reconciliation.properties.values.properties)).toEqual([
        'supplierInvoiceNumber',
        'invoiceDate',
        'supplierTin',
        'currencyCode',
        'subtotal',
        'taxAmount',
        'totalAmount',
      ]);
    });

    it('does not put the profile context of a reconciled field in the profile field list', () => {
      const text = userText(build({ reconciliation }));

      expect(text.match(/Bottom right box/g)).toHaveLength(1);
    });
  });

  it('does not touch the request it receives', () => {
    const received = request();
    const snapshot = structuredClone({ ...received, document: undefined });

    businessPartnerPortalAnthropicBuildStepTwoRequest(received, MODEL);

    expect({ ...received, document: undefined }).toEqual(snapshot);
  });
});
