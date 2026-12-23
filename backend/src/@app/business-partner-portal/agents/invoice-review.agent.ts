/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/agents/invoice-review.agent
 */
import type { ToolsAgentDefinition, ToolsAgentDocument } from '@bridges/tools/agent/index.js';

export interface BusinessPartnerPortalInvoiceReviewAgentInput {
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
  doubtReview: {
    reasonsJson: string;
    firstReadingJson: string;
    printedTaxSummaryJson: string;
    catalogTaxPercentages: number[] | null;
  };
}

export interface BusinessPartnerPortalInvoiceReviewAgentOutput {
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
  review: {
    fields: {
      header: {
        code: string;
        value: string;
      }[];
      lines: {
        positionNumber: number;
        code: string;
        value: string;
      }[];
      taxBreakdowns: {
        breakdownNumber: number;
        code: string;
        value: string;
      }[];
    };
    actions: {
      field: string;
      kind: 'confirm' | 'correct' | 'discard' | 'reclassify';
      from: string;
      to: string;
      evidence: string[];
      explanation: string;
      operation: {
        operands: number[];
        operator: 'add' | 'subtract' | 'none';
        result: number;
      };
    }[];
    reconciled: boolean;
    humanReviewReason: string;
    reasonAnswers: {
      reasonIndex: number;
      answered: boolean;
      explanation: string;
    }[];
    lineTaxCorrections: {
      positionNumber: number;
      to: number | null;
      evidence: string;
    }[];
    removedTaxBreakdowns: {
      breakdownNumber: number;
      evidence: string;
    }[];
  };
}

export const BUSINESS_PARTNER_PORTAL_INVOICE_REVIEW_AGENT: ToolsAgentDefinition<
  BusinessPartnerPortalInvoiceReviewAgentInput,
  BusinessPartnerPortalInvoiceReviewAgentOutput
> = {
  code: 'invoice-review',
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
    doubtReview: {
      type: 'object',
      fields: {
        reasonsJson: {
          type: 'text',
        },
        firstReadingJson: {
          type: 'text',
        },
        printedTaxSummaryJson: {
          type: 'text',
        },
        catalogTaxPercentages: {
          type: 'list',
          nullable: true,
          items: {
            type: 'number',
          },
        },
      },
    },
  },
  outputSchema:
    '{"type":"object","additionalProperties":false,"required":["header","lines","review"],"properties":{"header":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["code","value"],"properties":{"code":{"type":"string"},"value":{"anyOf":[{"type":"string"},{"type":"array","items":{"type":"string"}},{"type":"null"}]}}}},"lines":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["positionNumber","fields"],"properties":{"positionNumber":{"type":"integer"},"fields":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["code","value"],"properties":{"code":{"type":"string"},"value":{"anyOf":[{"type":"string"},{"type":"array","items":{"type":"string"}},{"type":"null"}]}}}}}}},"review":{"type":"object","additionalProperties":false,"required":["fields","actions","reconciled","humanReviewReason","reasonAnswers","lineTaxCorrections","removedTaxBreakdowns"],"properties":{"fields":{"type":"object","additionalProperties":false,"required":["header","lines","taxBreakdowns"],"properties":{"header":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["code","value"],"properties":{"code":{"type":"string"},"value":{"type":"string"}}}},"lines":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["positionNumber","code","value"],"properties":{"positionNumber":{"type":"integer"},"code":{"type":"string"},"value":{"type":"string"}}}},"taxBreakdowns":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["breakdownNumber","code","value"],"properties":{"breakdownNumber":{"type":"integer"},"code":{"type":"string"},"value":{"type":"string"}}}}}},"actions":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["field","kind","from","to","evidence","explanation","operation"],"properties":{"field":{"type":"string"},"kind":{"type":"string","enum":["confirm","correct","discard","reclassify"]},"from":{"type":"string"},"to":{"type":"string"},"evidence":{"type":"array","items":{"type":"string"}},"explanation":{"type":"string"},"operation":{"type":"object","additionalProperties":false,"required":["operands","operator","result"],"properties":{"operands":{"type":"array","items":{"type":"number"}},"operator":{"type":"string","enum":["add","subtract","none"]},"result":{"type":"number"}}}}}},"reconciled":{"type":"boolean"},"humanReviewReason":{"type":"string"},"reasonAnswers":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["reasonIndex","answered","explanation"],"properties":{"reasonIndex":{"type":"integer"},"answered":{"type":"boolean"},"explanation":{"type":"string"}}}},"lineTaxCorrections":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["positionNumber","to","evidence"],"properties":{"positionNumber":{"type":"integer"},"to":{"type":["number","null"]},"evidence":{"type":"string"}}}},"removedTaxBreakdowns":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["breakdownNumber","evidence"],"properties":{"breakdownNumber":{"type":"integer"},"evidence":{"type":"string"}}}}}}}}',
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
      'review.fields.header[].code': {
        compare: 'exact',
      },
      'review.fields.header[].value': {
        compare: 'exact',
      },
      'review.fields.lines[].positionNumber': {
        compare: 'exact',
      },
      'review.fields.lines[].code': {
        compare: 'exact',
      },
      'review.fields.lines[].value': {
        compare: 'exact',
      },
      'review.fields.taxBreakdowns[].breakdownNumber': {
        compare: 'exact',
      },
      'review.fields.taxBreakdowns[].code': {
        compare: 'exact',
      },
      'review.fields.taxBreakdowns[].value': {
        compare: 'exact',
      },
      'review.actions[].field': {
        compare: 'exact',
      },
      'review.actions[].kind': {
        compare: 'exact',
      },
      'review.actions[].from': {
        compare: 'exact',
      },
      'review.actions[].to': {
        compare: 'exact',
      },
      'review.actions[].evidence': {
        compare: 'none',
      },
      'review.actions[].explanation': {
        compare: 'none',
      },
      'review.actions[].operation.operands': {
        compare: 'exact',
      },
      'review.actions[].operation.operator': {
        compare: 'exact',
      },
      'review.actions[].operation.result': {
        compare: 'number',
        tolerance: 0.01,
      },
      'review.reconciled': {
        compare: 'exact',
      },
      'review.humanReviewReason': {
        compare: 'none',
      },
      'review.reasonAnswers[].reasonIndex': {
        compare: 'exact',
      },
      'review.reasonAnswers[].answered': {
        compare: 'exact',
      },
      'review.reasonAnswers[].explanation': {
        compare: 'none',
      },
      'review.lineTaxCorrections[].positionNumber': {
        compare: 'exact',
      },
      'review.lineTaxCorrections[].to': {
        compare: 'number',
        tolerance: 0.01,
      },
      'review.lineTaxCorrections[].evidence': {
        compare: 'none',
      },
      'review.removedTaxBreakdowns[].breakdownNumber': {
        compare: 'exact',
      },
      'review.removedTaxBreakdowns[].evidence': {
        compare: 'none',
      },
    },
    listKeys: {
      header: ['code'],
      lines: ['positionNumber'],
      'lines[].fields': ['code'],
      'review.fields.header': ['code'],
      'review.fields.lines': ['positionNumber', 'code'],
      'review.fields.taxBreakdowns': ['breakdownNumber', 'code'],
      'review.reasonAnswers': ['reasonIndex'],
      'review.lineTaxCorrections': ['positionNumber'],
      'review.removedTaxBreakdowns': ['breakdownNumber'],
    },
  },
  notStored: {
    input: [],
    output: [],
  },
  shapeHash: '0dce9c021b03c018ab97549724e47d8ee33fad6c2eb20ac76ece7885cc830fc4',
  content: {
    provider: 'anthropic',
    model: 'claude-sonnet-5-5',
    effort: 'high',
    maxTokens: 32000,
    systemPrompt:
      'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.\nLook for exactly the fields you are asked for, using the context given for each one.\nCopy a text exactly as printed. Answer a number, a date or a boolean in the format given for each field, whatever format the document prints.\nNever invent a value: use null for a field the document does not show.\nA field marked HEADER is answered once. A field marked LINE is answered for every listed position, matched by its positionNumber.\nFor a listed position, unit price x quantity - line discount = total, so a discounted line is not an error to correct.\nWhen admitted values are listed, prefer one of them, but answer what is printed if none matches.\nWhen option codes are listed for a field, answer only with those codes, exactly as written: one code, or a list of codes when a list is asked for. Use null when none applies.\nThe code found that the first reading of this invoice does not reconcile, or the first model asked for review. A doubt review is asked: validate every value of the first reading against the document, then make the figures reconcile so that the tax base plus the tax amount equal the total.\nHard rules for the review:\n- Never invent a figure. Every amount you use must be printed on the document or be in the first reading. You may sum or subtract printed figures, discard a printed figure that does not belong to this invoice, or move it to another field.\n- Every action quotes in evidence the exact fragments of the document that justify it, one fragment per item, never joined with separators or ellipses, and explains it in one sentence.\n- Record a confirm action for each key field (supplierInvoiceNumber, invoiceDate, totalAmount) you verified without change.\n- Each action declares its operation: add or subtract over the figures it used with their result, or none with the figure copied as printed as its single operand and the same figure as its result. The code checks the arithmetic.\n- The code applies a numeric value only when an action backs it: for every numeric value you set in review.fields (a header, line or tax breakdown amount), one action names that field and the result of its operation is exactly that value. A confirm action has no arithmetic to show: none carries the figure copied as printed as its single operand. A numeric value no operation backs is discarded and the invoice goes to a person.\n- review.fields holds only the values that change, for header fields, for the listed positions and for the tax breakdown rows of the first reading. Never add or remove a position, and never add a row; a row of the first reading that is not a tax is listed in removedTaxBreakdowns, never removed any other way. An empty text in review.fields means the value was not found and changes nothing: leave out the entry instead of sending it.\n- A tax breakdown row is numbered from 1 in the order of taxBreakdowns in the first reading; set its percentage, base or amount in review.fields.taxBreakdowns and name it in the field of the action as taxBreakdowns[N].base, taxBreakdowns[N].amount or taxBreakdowns[N].percentage (N is the row number).\n- Name a line field of the action as lines[N].positionTotal (the code of the field after the dot), N being the positionNumber of the listed position; a header field is named by its code alone.\n- A commission or discount with its own tax counts only its net amount in the tax base; its tax reduces the tax amount.\n- The total equals what the invoice charges even when the document says it was already collected or paid.\n- A printed box labelled "Total" may show the amount before a discount or the sum of the bases: derive the meaning, not the label.\n- reasonAnswers has one entry per reason of the doubt, by its position in the list given (from 0): answered true only when the document settles that reason, quoting in explanation the literal fragments that settle it; answered false when it does not. Never answer a reason you cannot settle from the document.\n- lineTaxCorrections lists a line whose tax percentage is wrong, by its nature of the charge (a penalty, a cancellation charge, a no-show or a tourist tax is not accommodation) and by the printed tax summary. Propose one only when catalog percentages are given: to is one of them, or null when the line carries no tax; evidence is one text with the literal fragments that justify it, separated by " | ". Never invent a percentage and never propose one that is not in the catalog; without catalog percentages leave lineTaxCorrections empty. The code validates the whole set against the printed summary and applies all of it or none.\n- removedTaxBreakdowns lists a row of taxBreakdowns in the first reading that is not a tax, for example a printed line that only repeats discounts or amounts already inside the base of other rows. List it by its row number with evidence, the literal printed fragments that show it, instead of correcting its values to zero. Never list a row that is a real tax. The code validates the whole set against the header totals (the remaining bases add up to the subtotal and subtotal plus the remaining amounts equals the total) and applies all of it or none.\n- If the figures cannot reconcile with printed figures and a documented reason, set reconciled to false and explain in humanReviewReason what is missing. Never force the result.',
    messageTemplate:
      'Read the attached invoice and answer the fields below.\n\nRequested fields:{{#each requestedFields}}\n- {{scope}} {{code}} ({{#if (eq valueType "NUMBER")}}number{{else if (eq valueType "DATE")}}date{{else if (eq valueType "BOOLEAN")}}boolean{{else if (eq valueType "SELECT")}}option code{{else if (eq valueType "MULTISELECT")}}option code{{else}}text{{/if}}){{#if (eq valueType "NUMBER")}}\n  Answer format: a number with a dot as decimal separator and no thousands separator, such as 1234.56{{else if (eq valueType "DATE")}}\n  Answer format: a date as YYYY-MM-DD{{else if (eq valueType "BOOLEAN")}}\n  Answer format: true or false{{/if}}{{#if dictionaryContext}}\n  Dictionary context: {{dictionaryContext}}{{/if}}{{#if profileContext}}\n  Profile context: {{profileContext}}{{/if}}{{#if admittedValues}}\n  Admitted values: {{join admittedValues ", "}}{{/if}}{{#if choices}}\n  {{#if choices.isMultiple}}Answer with a list of the option codes that apply, using only these codes{{else}}Answer with exactly one of these option codes{{/if}}: {{join choices.codes ", "}}{{/if}}{{else}}\n- none{{/each}}{{#if legalEntityTin}}\n\nThe tax id of our company is {{legalEntityTin}}: it is the customer, never the supplier.{{/if}}\n\nPositions already stored for this invoice (use positionNumber to answer the LINE fields):{{#each positions}}\n- positionNumber {{positionNumber}}: {{description}} (quantity {{quantity}}, unit price {{unitPrice}}{{#unless (eq discountAmount 0)}} before a line discount of {{discountAmount}}{{#unless (eq discountPercent 0)}} ({{discountPercent}} %){{/unless}}{{/unless}}, total {{positionTotal}}, {{#if (eq taxRate null)}}no tax{{else}}tax rate {{taxRate}}{{/if}}){{else}}\n- none{{/each}}\n\nDoubt review:\nReasons the invoice is doubtful: {{doubtReview.reasonsJson}}\nFirst reading: {{doubtReview.firstReadingJson}}\nPrinted tax summary: {{doubtReview.printedTaxSummaryJson}}\n{{#if doubtReview.catalogTaxPercentages}}Tax percentages of the supplier country, the only ones a line tax correction may use: {{join doubtReview.catalogTaxPercentages ", "}}{{else}}The invoice has no supplier, or its country has no purchase taxes: no catalog percentages are given, so propose no line tax correction.{{/if}}',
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
      review: 'The doubt review that was asked',
      'review.fields': 'The values after the review, only for fields that exist, never new ones',
      'review.fields.header': 'One entry per header field the review sets',
      'review.fields.header[].value': 'The value after the review, as text',
      'review.fields.lines': 'One entry per value of a listed position that changes',
      'review.fields.lines[].positionNumber': 'The positionNumber of a listed line',
      'review.fields.lines[].value': 'The value after the review, as text',
      'review.fields.taxBreakdowns':
        'One entry per value of a tax breakdown row of the first reading that changes: breakdownNumber counts from 1 in the order of taxBreakdowns of the first reading; code is percentage, base or amount',
      'review.fields.taxBreakdowns[].breakdownNumber': 'The number of an existing row',
      'review.fields.taxBreakdowns[].value': 'The value after the review, as text',
      'review.actions[].field':
        'A header field by its code; a line field as lines[N].code (N is the positionNumber); a tax breakdown field as taxBreakdowns[N].code (N is the row number)',
      'review.actions[].from': 'The value of the first reading; empty when none',
      'review.actions[].to': 'The value after the action; empty when discarded',
      'review.actions[].evidence':
        'Literal fragments of the document that justify the action, one per item',
      'review.actions[].explanation': 'One sentence explaining the action',
      'review.actions[].operation.operator':
        'add: the operands sum to the result. subtract: the first operand minus the rest equals the result. none: exactly one operand, the figure copied as printed, equal to the result',
      'review.actions[].operation.result':
        'The result of the operation: the numeric value this action sets in review.fields, or the printed figure for none',
      'review.humanReviewReason': 'What is missing when reconciled is false, otherwise empty',
      'review.reasonAnswers':
        'One entry per reason of the doubt, by its position in the list given',
      'review.reasonAnswers[].reasonIndex':
        'The position of the reason in the list given, counted from 0',
      'review.reasonAnswers[].answered':
        'True only when the document settles the reason; false otherwise',
      'review.reasonAnswers[].explanation':
        'One sentence with the answer to the reason, quoting the literal fragments of the document that settle it',
      'review.lineTaxCorrections':
        'The lines whose tax percentage must change; empty when none does or when no catalog percentages were given',
      'review.lineTaxCorrections[].positionNumber': 'The positionNumber of a listed line',
      'review.lineTaxCorrections[].to':
        'The tax percentage the line must carry, one of the catalog percentages; null when the line carries no tax',
      'review.lineTaxCorrections[].evidence':
        'Literal fragments of the document that justify the tax of the line',
      'review.removedTaxBreakdowns':
        'The rows of taxBreakdowns that are not a tax; empty when none is. Never a row that is a real tax',
      'review.removedTaxBreakdowns[].breakdownNumber': 'The number of a row of taxBreakdowns',
      'review.removedTaxBreakdowns[].evidence':
        'Literal fragments of the document showing the row is not a tax',
    },
  },
};
