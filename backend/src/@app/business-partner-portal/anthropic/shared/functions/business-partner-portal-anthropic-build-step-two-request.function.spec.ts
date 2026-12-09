import { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import {
  BusinessPartnerPortalExtractionStepTwoUnrecoverableError,
  type BusinessPartnerPortalExtractionStepTwoRequest,
  type BusinessPartnerPortalExtractionStepTwoRequestedField,
  type BusinessPartnerPortalExtractionStepTwoValueType,
} from '@app/business-partner-portal/shared/index.js';

import {
  BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA,
  BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROFILE_ANSWER_JSON_SCHEMA,
} from '../types/index.js';
import {
  BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROMPT_VERSION,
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
      discountAmount: 0,
      discountPercent: 0,
      taxRate: null,
    },
    {
      positionNumber: 2,
      description: 'Hotel',
      quantity: 1,
      unitPrice: 120,
      positionTotal: 120,
      discountAmount: 0,
      discountPercent: 0,
      taxRate: 10,
    },
  ],
  doubtReview: null,
  legalEntityTin: null,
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

  it('names the GIF among the accepted types, like step 1 does', () => {
    expect(() => build({}, 'image/tiff')).toThrow('GIF');
  });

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

  it('gives the tax id of our own company in the user text so it is never read as the supplier', () => {
    const built = build({ legalEntityTin: 'ESA70000021' });

    expect(userText(built)).toContain(
      'The tax id of our company is ESA70000021: it is the customer, never the supplier.',
    );
    expect(userText(built).indexOf('ESA70000021')).toBeGreaterThan(
      userText(built).indexOf('Requested fields:'),
    );
    expect(String(built.system)).not.toContain('ESA70000021');
  });

  it('writes no sentence about our company without a tax id', () => {
    expect(userText(build({ legalEntityTin: null }))).not.toMatch(/our company/i);
  });

  it('lists the stored positions as locators for the LINE fields', () => {
    const text = userText(build());

    expect(text).toContain('Flight MAD-BCN');
    expect(text).toContain('Hotel');
    expect(text).toMatch(/1.*Flight MAD-BCN/);
    expect(text).toMatch(/2.*Hotel/);
  });

  it('writes the figures of an undiscounted position exactly as before', () => {
    const text = userText(build());

    expect(text).toContain(
      '- positionNumber 2: Hotel (quantity 1, unit price 120, total 120, tax rate 10)',
    );
    expect(text).not.toContain('line discount');
  });

  it('states that the unit price is before the line discount and the total after it (BR-BPP-PURCHASE-INVOICE-HEADER-083)', () => {
    const base = request();
    const text = userText(
      build({
        positions: [
          {
            ...base.positions[1]!,
            unitPrice: 82.24,
            positionTotal: 67.24,
            discountAmount: 15,
          },
        ],
      }),
    );

    expect(text).toContain(
      '(quantity 1, unit price 82.24 before a line discount of 15, total 67.24, tax rate 10)',
    );
  });

  it('adds the printed percentage of the line discount when there is one', () => {
    const base = request();
    const text = userText(
      build({
        positions: [
          {
            ...base.positions[1]!,
            unitPrice: 100,
            positionTotal: 90,
            discountAmount: 10,
            discountPercent: 10,
          },
        ],
      }),
    );

    expect(text).toContain('unit price 100 before a line discount of 10 (10 %), total 90');
  });

  it('tells the model that a discounted line is not an error (BR-BPP-PURCHASE-INVOICE-HEADER-083)', () => {
    expect(String(build().system)).toContain(
      'unit price x quantity - line discount = total, so a discounted line is not an error to correct',
    );
  });

  it('constrains the answer with the profile schema, which has no review: the full schema blows the grammar limit of the API', () => {
    expect(build().output_config?.format).toEqual({
      type: 'json_schema',
      schema: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROFILE_ANSWER_JSON_SCHEMA,
    });
    expect(JSON.stringify(build().output_config?.format)).not.toMatch(
      /review|reasonAnswers|lineTaxCorrections|actions/,
    );
  });

  it('sends the schema with the review only when a doubt review is asked', () => {
    const doubtReview = {
      reasons: [],
      stepOneReading: {},
      printedTaxSummary: [],
      catalogTaxPercentages: null,
    };

    expect(build({ doubtReview }).output_config?.format).toEqual({
      type: 'json_schema',
      schema: BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA,
    });
  });

  it('describes an answer with header[] and lines[].positionNumber', () => {
    const schema = BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA as {
      required: string[];
      properties: { lines: { items: { required: string[] } } };
    };

    expect(schema.required).toEqual(['header', 'lines', 'review']);
    expect(schema.properties.lines.items.required).toEqual(['positionNumber', 'fields']);
  });

  it('does not touch the request it receives', () => {
    const received = request();
    const snapshot = structuredClone({ ...received, document: undefined });

    businessPartnerPortalAnthropicBuildStepTwoRequest(received, MODEL);

    expect({ ...received, document: undefined }).toEqual(snapshot);
  });
  describe('doubt review', () => {
    const doubtReview = {
      reasons: [{ code: 'TOTALS_MISMATCH', taxBase: 199.87, taxAmount: 35.67, total: 235.54 }],
      stepOneReading: { header: { totalAmount: 235.54 }, positions: [], taxBreakdowns: [] },
      printedTaxSummary: [
        { kind: 'TAX', rate: 10, taxableAmount: 79.09, taxAmount: 7.91 },
        { kind: 'TAX', rate: null, taxableAmount: 348, taxAmount: 0 },
      ],
      catalogTaxPercentages: [4, 10, 21],
    } as const;
    const withReview = () =>
      build({
        doubtReview: {
          ...doubtReview,
          reasons: [...doubtReview.reasons],
          printedTaxSummary: [...doubtReview.printedTaxSummary],
          catalogTaxPercentages: [...doubtReview.catalogTaxPercentages],
        },
      });

    it('names the reasons and the step 1 reading in the user text', () => {
      const text = userText(withReview());

      expect(text).toContain('Doubt review');
      expect(text).toContain('TOTALS_MISMATCH');
      expect(text).toContain(JSON.stringify(doubtReview.stepOneReading));
    });

    it('gives the current tax rate of every position and says when it has none', () => {
      const text = userText(withReview());

      expect(text).toMatch(/positionNumber 1: Flight MAD-BCN .*no tax/);
      expect(text).toMatch(/positionNumber 2: Hotel .*tax rate 10/);
    });

    it('gives the printed tax summary rows', () => {
      const text = userText(withReview());

      expect(text).toContain('Printed tax summary');
      expect(text).toContain(JSON.stringify(doubtReview.printedTaxSummary));
    });

    it('lists the catalog percentages of the supplier country only when the invoice has a supplier', () => {
      expect(userText(withReview())).toMatch(/Tax percentages.*supplier.*4, 10, 21/s);

      const withoutSupplier = userText(
        build({
          doubtReview: {
            ...doubtReview,
            reasons: [...doubtReview.reasons],
            printedTaxSummary: [],
            catalogTaxPercentages: null,
          },
        }),
      );
      expect(withoutSupplier).not.toMatch(/Tax percentages/);
      expect(withoutSupplier).toMatch(/no supplier/i);
    });

    it('says there are no catalog percentages when the catalog is empty, listing none', () => {
      const emptyCatalog = userText(
        build({
          doubtReview: {
            ...doubtReview,
            reasons: [...doubtReview.reasons],
            printedTaxSummary: [],
            catalogTaxPercentages: [],
          },
        }),
      );

      expect(emptyCatalog).not.toMatch(/Tax percentages/);
      expect(emptyCatalog).toMatch(/no catalog percentages are given/i);
    });

    it('tells the model that an empty text in review.fields means the value was not found', () => {
      expect(String(withReview().system)).toMatch(/empty text in review\.fields means.*not found/i);
    });

    it('asks to answer every reason separately and to propose line tax corrections only with the catalog (BR-BPP-PURCHASE-INVOICE-HEADER-080)', () => {
      const system = String(withReview().system);

      expect(system).toMatch(/reasonAnswers has one entry per reason/i);
      expect(system).toMatch(/answered false/i);
      expect(system).toMatch(/Propose one only when catalog percentages are given/i);
      expect(system).toMatch(/never invent a percentage/i);
    });

    it('describes reasonAnswers and lineTaxCorrections in the schema, required in the review', () => {
      const schema = BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA as {
        properties: {
          review: {
            required: string[];
            properties: Record<string, { items: { required: string[] } }>;
          };
        };
      };
      const object = schema.properties.review;

      expect(object.required).toEqual(
        expect.arrayContaining(['reasonAnswers', 'lineTaxCorrections']),
      );
      expect(object.properties.reasonAnswers.items.required).toEqual([
        'reasonIndex',
        'answered',
        'explanation',
      ]);
      expect(object.properties.lineTaxCorrections.items.required).toEqual([
        'positionNumber',
        'to',
        'evidence',
      ]);
    });

    // Strict structured output compiles the schema into a grammar and the API answers 400 "The
    // compiled grammar is too large" past a limit it does not publish. The ceiling is the last
    // review schema the live API compiled: step-two-v8 (T-449, 2026-11-24, probe OK), counted
    // without descriptions. The first v6 schema (3626 characters, 81 types, 11 unions) did not
    // compile. Growing the schema past these counts needs a new live measurement, then a new pin.
    it('keeps the review schema within the last one measured live against the API (step-two-v8, T-449, 2026-11-24)', () => {
      const withoutDescriptions = JSON.stringify(
        BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA,
        (key, value: unknown) => (key === 'description' ? undefined : value),
      );
      const count = (pattern: RegExp) => withoutDescriptions.match(pattern)?.length ?? 0;
      const V8 = { length: 3175, types: 64, unions: 3, enums: 2 };

      expect(withoutDescriptions.length).toBeLessThanOrEqual(V8.length);
      expect(count(/"type":/g)).toBeLessThanOrEqual(V8.types);
      expect(count(/"anyOf"|"type":\[/g)).toBeLessThanOrEqual(V8.unions);
      expect(count(/"enum"/g)).toBeLessThanOrEqual(V8.enums);
    });

    it('keeps the union-typed parameters of the schema within the limit of the API', () => {
      const unions = JSON.stringify(
        BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA,
      ).match(/"anyOf"|"type":\[/g);

      expect(unions?.length ?? 0).toBeLessThanOrEqual(16);
    });

    it('asks for no review when the request has none', () => {
      expect(userText(build())).not.toContain('Doubt review');
      expect(String(build().system)).not.toMatch(/review must be null/);
    });

    it('teaches the review rules in the system prompt only as hard rules about printed figures', () => {
      const system = String(withReview().system);

      expect(system).toContain('Never invent a figure');
      expect(system).toContain('evidence');
      expect(system).toContain('reconciled');
    });

    it('reads at high effort with a doubt review and at low effort with profile fields only', () => {
      expect(withReview().output_config?.effort).toBe('high');
      expect(build().output_config?.effort).toBe('low');
    });

    it('describes review as an object with fields, actions with evidence and operation', () => {
      const schema = BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA as {
        properties: {
          review: {
            required: string[];
            properties: {
              actions: {
                items: {
                  required: string[];
                  properties: { kind: { enum: string[] } };
                };
              };
            };
          };
        };
      };
      const object = schema.properties.review;

      expect(object.required).toEqual([
        'fields',
        'actions',
        'reconciled',
        'humanReviewReason',
        'reasonAnswers',
        'lineTaxCorrections',
        'removedTaxBreakdowns',
      ]);
      expect(object.properties.actions.items.required).toEqual([
        'field',
        'kind',
        'from',
        'to',
        'evidence',
        'explanation',
        'operation',
      ]);
      expect(object.properties.actions.items.properties.kind.enum).toEqual([
        'confirm',
        'correct',
        'discard',
        'reclassify',
      ]);
    });

    it('numbers the tax breakdown rows of the first reading and lets the review set their values', () => {
      expect(String(withReview().system)).toContain('taxBreakdowns[N].base');
      const schema = BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA as {
        properties: {
          review: { properties: { fields: { required: string[] } } };
        };
      };

      expect(schema.properties.review.properties.fields.required).toEqual([
        'header',
        'lines',
        'taxBreakdowns',
      ]);
    });

    it('tells the model to name a line field as lines[N].code, N being the positionNumber', () => {
      expect(String(withReview().system)).toContain('lines[N].positionTotal');
      expect(
        JSON.stringify(BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA),
      ).toContain('lines[N].code');
    });

    it('tells the model that every numeric value it changes is the result of one action, and none carries the printed figure', () => {
      const system = String(withReview().system);

      expect(system).toContain('for every numeric value you set in review.fields');
      expect(system).toContain('the result of its operation is exactly that value');
      expect(system).toContain('none carries the figure copied as printed as its single operand');
      expect(system).not.toContain('or none when it does no arithmetic');
    });

    it('describes the operation contract in the schema: the result is the value and none has one operand', () => {
      const schema = JSON.stringify(BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA);

      expect(schema).toContain('none: exactly one operand, the figure copied as printed');
      expect(schema).toContain('the numeric value this action sets in review.fields');
      expect(schema).not.toContain('none: no arithmetic');
    });

    it('lets the review list a row that is not a tax instead of correcting it to zero (BR-BPP-PURCHASE-INVOICE-HEADER-086)', () => {
      const system = String(withReview().system);
      const schema = BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_ANSWER_JSON_SCHEMA as {
        properties: {
          review: { properties: Record<string, { items: { required: string[] } }> };
        };
      };

      expect(system).toContain('removedTaxBreakdowns');
      expect(system).toContain('applies all of it or none');
      expect(system).toContain('Never add or remove a position, and never add a row');
      expect(system).not.toContain('Never add or remove a position or a row');
      expect(schema.properties.review.properties.removedTaxBreakdowns!.items.required).toEqual([
        'breakdownNumber',
        'evidence',
      ]);
    });

    it('pins the prompt version recorded in every step-two reading', () => {
      expect(BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROMPT_VERSION).toBe('step-two-v8');
    });

    it('carries a versioned prompt identifier', () => {
      expect(BUSINESS_PARTNER_PORTAL_ANTHROPIC_STEP_TWO_PROMPT_VERSION).toMatch(/^step-two-v\d+$/);
    });
  });
});
