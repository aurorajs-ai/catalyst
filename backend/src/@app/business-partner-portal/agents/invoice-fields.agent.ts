/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/agents/invoice-fields.agent
 */
import type { ToolsAgentDefinition, ToolsAgentDocument } from '@bridges/tools/agent/index.js';

export interface BusinessPartnerPortalInvoiceFieldsAgentInput {
  document: ToolsAgentDocument;
  requestedFields: {
    scope: 'HEADER' | 'LINE';
    code: string;
    valueType:
      | 'TEXT'
      | 'NUMBER'
      | 'DATE'
      | 'BOOLEAN'
      | 'SELECT'
      | 'MULTISELECT'
      | 'ENCRYPTED'
      | 'UNSUPPORTED';
    dictionaryContext: string | null;
    profileContext: string | null;
    admittedValues: string[];
    choices: {
      isMultiple: boolean;
      codes: string[];
    } | null;
  }[];
  positions: {
    positionNumber: number;
    description: string;
    quantity: number;
    unitPrice: number;
    positionTotal: number;
    discountAmount: number;
    discountPercent: number;
    taxRate: number | null;
  }[];
  legalEntityTin: string | null;
}

export interface BusinessPartnerPortalInvoiceFieldsAgentOutput {
  header: {
    code: string;
    value: string | string[] | null;
  }[];
  lines: {
    positionNumber: number;
    fields: {
      code: string;
      value: string | string[] | null;
    }[];
  }[];
}

export const BUSINESS_PARTNER_PORTAL_INVOICE_FIELDS_AGENT: ToolsAgentDefinition<
  BusinessPartnerPortalInvoiceFieldsAgentInput,
  BusinessPartnerPortalInvoiceFieldsAgentOutput
> = {
  code: 'invoice-fields',
  boundedContext: 'business-partner-portal',
  major: 1,
  input: {
    document: {
      type: 'document',
    },
    requestedFields: {
      type: 'list',
      items: {
        type: 'object',
        fields: {
          scope: {
            type: 'text',
            enum: ['HEADER', 'LINE'],
          },
          code: {
            type: 'text',
          },
          valueType: {
            type: 'text',
            enum: [
              'TEXT',
              'NUMBER',
              'DATE',
              'BOOLEAN',
              'SELECT',
              'MULTISELECT',
              'ENCRYPTED',
              'UNSUPPORTED',
            ],
          },
          dictionaryContext: {
            type: 'text',
            nullable: true,
          },
          profileContext: {
            type: 'text',
            nullable: true,
          },
          admittedValues: {
            type: 'list',
            items: {
              type: 'text',
            },
          },
          choices: {
            type: 'object',
            nullable: true,
            fields: {
              isMultiple: {
                type: 'boolean',
              },
              codes: {
                type: 'list',
                items: {
                  type: 'text',
                },
              },
            },
          },
        },
      },
    },
    positions: {
      type: 'list',
      items: {
        type: 'object',
        fields: {
          positionNumber: {
            type: 'number',
          },
          description: {
            type: 'text',
          },
          quantity: {
            type: 'number',
          },
          unitPrice: {
            type: 'number',
          },
          positionTotal: {
            type: 'number',
          },
          discountAmount: {
            type: 'number',
          },
          discountPercent: {
            type: 'number',
          },
          taxRate: {
            type: 'number',
            nullable: true,
          },
        },
      },
    },
    legalEntityTin: {
      type: 'text',
      nullable: true,
    },
  },
  outputSchema:
    '{"type":"object","additionalProperties":false,"required":["header","lines"],"properties":{"header":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["code","value"],"properties":{"code":{"type":"string"},"value":{"anyOf":[{"type":"string"},{"type":"array","items":{"type":"string"}},{"type":"null"}]}}}},"lines":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["positionNumber","fields"],"properties":{"positionNumber":{"type":"integer"},"fields":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["code","value"],"properties":{"code":{"type":"string"},"value":{"anyOf":[{"type":"string"},{"type":"array","items":{"type":"string"}},{"type":"null"}]}}}}}}}}}',
  comparators: {
    fields: {
      'header[].code': {
        compare: 'exact',
      },
      'header[].value': {
        compare: 'exact',
      },
      'lines[].positionNumber': {
        compare: 'exact',
      },
      'lines[].fields[].code': {
        compare: 'exact',
      },
      'lines[].fields[].value': {
        compare: 'exact',
      },
    },
    listKeys: {
      header: ['code'],
      lines: ['positionNumber'],
      'lines[].fields': ['code'],
    },
  },
  notStored: {
    input: [],
    output: [],
  },
  shapeHash: '442a117d7b39dc40a0c0415f56f9c399197f0c0de6fce7d03db921ef8ff15803',
  content: {
    provider: 'anthropic',
    model: 'claude-sonnet-5-5',
    effort: 'low',
    maxTokens: 16000,
    systemPrompt:
      'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.\nLook for exactly the fields you are asked for, using the context given for each one.\nCopy a text exactly as printed. Answer a number, a date or a boolean in the format given for each field, whatever format the document prints.\nNever invent a value: use null for a field the document does not show.\nA field marked HEADER is answered once. A field marked LINE is answered for every listed position, matched by its positionNumber.\nFor a listed position, unit price x quantity - line discount = total, so a discounted line is not an error to correct.\nWhen admitted values are listed, prefer one of them, but answer what is printed if none matches.\nWhen option codes are listed for a field, answer only with those codes, exactly as written: one code, or a list of codes when a list is asked for. Use null when none applies.',
    messageTemplate:
      'Read the attached invoice and answer the fields below.\n\nRequested fields:{{#each requestedFields}}\n- {{scope}} {{code}} ({{#if (eq valueType "NUMBER")}}number{{else if (eq valueType "DATE")}}date{{else if (eq valueType "BOOLEAN")}}boolean{{else if (eq valueType "SELECT")}}option code{{else if (eq valueType "MULTISELECT")}}option code{{else}}text{{/if}}){{#if (eq valueType "NUMBER")}}\n  Answer format: a number with a dot as decimal separator and no thousands separator, such as 1234.56{{else if (eq valueType "DATE")}}\n  Answer format: a date as YYYY-MM-DD{{else if (eq valueType "BOOLEAN")}}\n  Answer format: true or false{{/if}}{{#if dictionaryContext}}\n  Dictionary context: {{dictionaryContext}}{{/if}}{{#if profileContext}}\n  Profile context: {{profileContext}}{{/if}}{{#if admittedValues}}\n  Admitted values: {{join admittedValues ", "}}{{/if}}{{#if choices}}\n  {{#if choices.isMultiple}}Answer with a list of the option codes that apply, using only these codes{{else}}Answer with exactly one of these option codes{{/if}}: {{join choices.codes ", "}}{{/if}}{{else}}\n- none{{/each}}{{#if legalEntityTin}}\n\nThe tax id of our company is {{legalEntityTin}}: it is the customer, never the supplier.{{/if}}\n\nPositions already stored for this invoice (use positionNumber to answer the LINE fields):{{#each positions}}\n- positionNumber {{positionNumber}}: {{description}} (quantity {{quantity}}, unit price {{unitPrice}}{{#unless (eq discountAmount 0)}} before a line discount of {{discountAmount}}{{#unless (eq discountPercent 0)}} ({{discountPercent}} %){{/unless}}{{/unless}}, total {{positionTotal}}, {{#if (eq taxRate null)}}no tax{{else}}tax rate {{taxRate}}{{/if}}){{else}}\n- none{{/each}}',
    descriptions: {
      header: 'One entry per requested HEADER field',
      'header[].code': 'Exactly one of the requested field codes',
      'header[].value':
        'A text as printed in the document; a number, a date or a boolean in the answer format of its field; a list of option codes for a field that asks for a list; null when the document does not show it',
      lines:
        'One entry per listed position, with one field entry per requested LINE field of that position',
      'lines[].positionNumber': 'The positionNumber of a listed line',
      'lines[].fields[].code': 'Exactly one of the requested field codes',
      'lines[].fields[].value':
        'A text as printed in the document; a number, a date or a boolean in the answer format of its field; a list of option codes for a field that asks for a list; null when the document does not show it',
    },
  },
};
