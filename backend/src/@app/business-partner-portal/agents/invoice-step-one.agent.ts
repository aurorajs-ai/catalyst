/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/agents/invoice-step-one.agent
 */
import type { ToolsAgentDefinition, ToolsAgentDocument } from '@bridges/tools/agent/index.js';

export interface BusinessPartnerPortalInvoiceStepOneAgentInput {
  document: ToolsAgentDocument;
  extraFieldNames: string[];
  legalEntityTin: string | null;
}

export interface BusinessPartnerPortalInvoiceStepOneAgentOutput {
  classification: {
    isInvoice: boolean;
    needsReview: boolean;
    reviewReason: string;
  };
  header: {
    supplierTaxId: string;
    supplierName: string;
    supplierAddress: {
      addressLine1: string;
      addressLine2: string;
      city: string;
      postalCode: string;
      province: string;
      country: string;
    } | null;
    customerTaxId: string;
    invoiceNumber: string;
    invoiceDate: string;
    dueDate: string;
    paymentTerms: string;
    currencyCode: string;
    subtotal: number | null;
    totalTax: number | null;
    total: number | null;
  };
  lines: {
    description: string;
    quantity: number | null;
    unitPrice: number | null;
    discountAmount: number;
    discountPercent: number;
    amount: number | null;
    taxRate: number | null;
    printedCount: number;
  }[];
  taxes: {
    kind: 'TAX' | 'WITHHOLDING' | 'EQUIVALENCE_SURCHARGE';
    rate: number | null;
    taxableAmount: number | null;
    taxAmount: number | null;
  }[];
  extraFields: {
    name: string;
    value: string;
  }[];
}

export const BUSINESS_PARTNER_PORTAL_INVOICE_STEP_ONE_AGENT: ToolsAgentDefinition<
  BusinessPartnerPortalInvoiceStepOneAgentInput,
  BusinessPartnerPortalInvoiceStepOneAgentOutput
> = {
  code: 'invoice-step-one',
  boundedContext: 'business-partner-portal',
  major: 1,
  input: {
    document: {
      type: 'document',
    },
    extraFieldNames: {
      type: 'list',
      items: {
        type: 'text',
      },
    },
    legalEntityTin: {
      type: 'text',
      nullable: true,
    },
  },
  outputSchema:
    '{"type":"object","additionalProperties":false,"required":["classification","header","lines","taxes","extraFields"],"properties":{"classification":{"type":"object","additionalProperties":false,"required":["isInvoice","needsReview","reviewReason"],"properties":{"isInvoice":{"type":"boolean"},"needsReview":{"type":"boolean"},"reviewReason":{"type":"string"}}},"header":{"type":"object","additionalProperties":false,"required":["supplierTaxId","supplierName","supplierAddress","customerTaxId","invoiceNumber","invoiceDate","dueDate","paymentTerms","currencyCode","subtotal","totalTax","total"],"properties":{"supplierTaxId":{"type":"string"},"supplierName":{"type":"string"},"supplierAddress":{"anyOf":[{"type":"object","additionalProperties":false,"required":["addressLine1","addressLine2","city","postalCode","province","country"],"properties":{"addressLine1":{"type":"string"},"addressLine2":{"type":"string"},"city":{"type":"string"},"postalCode":{"type":"string"},"province":{"type":"string"},"country":{"type":"string"}}},{"type":"null"}]},"customerTaxId":{"type":"string"},"invoiceNumber":{"type":"string"},"invoiceDate":{"type":"string"},"dueDate":{"type":"string"},"paymentTerms":{"type":"string"},"currencyCode":{"type":"string"},"subtotal":{"anyOf":[{"type":"number"},{"type":"null"}]},"totalTax":{"anyOf":[{"type":"number"},{"type":"null"}]},"total":{"anyOf":[{"type":"number"},{"type":"null"}]}}},"lines":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["description","quantity","unitPrice","discountAmount","discountPercent","amount","taxRate","printedCount"],"properties":{"description":{"type":"string"},"quantity":{"anyOf":[{"type":"number"},{"type":"null"}]},"unitPrice":{"anyOf":[{"type":"number"},{"type":"null"}]},"discountAmount":{"type":"number"},"discountPercent":{"type":"number"},"amount":{"anyOf":[{"type":"number"},{"type":"null"}]},"taxRate":{"anyOf":[{"type":"number"},{"type":"null"}]},"printedCount":{"type":"integer"}}}},"taxes":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["kind","rate","taxableAmount","taxAmount"],"properties":{"kind":{"type":"string","enum":["TAX","WITHHOLDING","EQUIVALENCE_SURCHARGE"]},"rate":{"anyOf":[{"type":"number"},{"type":"null"}]},"taxableAmount":{"anyOf":[{"type":"number"},{"type":"null"}]},"taxAmount":{"anyOf":[{"type":"number"},{"type":"null"}]}}}},"extraFields":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["name","value"],"properties":{"name":{"type":"string"},"value":{"type":"string"}}}}}}',
  comparators: {
    fields: {
      'classification.isInvoice': {
        compare: 'exact',
      },
      'classification.needsReview': {
        compare: 'exact',
      },
      'classification.reviewReason': {
        compare: 'none',
      },
      'header.supplierTaxId': {
        compare: 'text',
      },
      'header.supplierName': {
        compare: 'text',
      },
      'header.supplierAddress.addressLine1': {
        compare: 'text',
      },
      'header.supplierAddress.addressLine2': {
        compare: 'text',
      },
      'header.supplierAddress.city': {
        compare: 'text',
      },
      'header.supplierAddress.postalCode': {
        compare: 'text',
      },
      'header.supplierAddress.province': {
        compare: 'text',
      },
      'header.supplierAddress.country': {
        compare: 'text',
      },
      'header.customerTaxId': {
        compare: 'text',
      },
      'header.invoiceNumber': {
        compare: 'text',
      },
      'header.invoiceDate': {
        compare: 'date',
      },
      'header.dueDate': {
        compare: 'date',
      },
      'header.paymentTerms': {
        compare: 'text',
      },
      'header.currencyCode': {
        compare: 'text',
      },
      'header.subtotal': {
        compare: 'number',
        tolerance: 0.01,
      },
      'header.totalTax': {
        compare: 'number',
        tolerance: 0.01,
      },
      'header.total': {
        compare: 'number',
        tolerance: 0.01,
      },
      'lines[].description': {
        compare: 'exact',
      },
      'lines[].quantity': {
        compare: 'number',
        tolerance: 0.01,
      },
      'lines[].unitPrice': {
        compare: 'number',
        tolerance: 0.01,
      },
      'lines[].discountAmount': {
        compare: 'number',
        tolerance: 0.01,
      },
      'lines[].discountPercent': {
        compare: 'number',
        tolerance: 0.01,
      },
      'lines[].amount': {
        compare: 'number',
        tolerance: 0.01,
      },
      'lines[].taxRate': {
        compare: 'number',
        tolerance: 0.01,
      },
      'lines[].printedCount': {
        compare: 'exact',
      },
      'taxes[].kind': {
        compare: 'exact',
      },
      'taxes[].rate': {
        compare: 'number',
        tolerance: 0.01,
      },
      'taxes[].taxableAmount': {
        compare: 'number',
        tolerance: 0.01,
      },
      'taxes[].taxAmount': {
        compare: 'number',
        tolerance: 0.01,
      },
      'extraFields[].name': {
        compare: 'exact',
      },
      'extraFields[].value': {
        compare: 'exact',
      },
    },
    listKeys: {
      extraFields: ['name'],
    },
  },
  notStored: {
    input: [],
    output: [],
  },
  shapeHash: '706683d1a0e675171a9ca70e4640d6365f50785f79cde0ee1d8b15471ba0afbc',
  content: {
    provider: 'anthropic',
    model: 'claude-haiku-5-5',
    effort: 'high',
    maxTokens: 32000,
    systemPrompt:
      'You read supplier invoices for an accounts-payable team and answer only with the requested JSON.\nRead every page. Copy texts and identifiers exactly as printed. Never invent a value: when the document does not show it, answer "" for a text and null for a number.\nNumbers use a dot as decimal separator and no thousands separator. Dates are YYYY-MM-DD.\nclassification.isInvoice is false only when the document is not an invoice or credit note of a supplier.\nlines has one entry per DISTINCT printed line: when several printed lines are identical (same description, quantity, unitPrice, discountAmount, discountPercent, amount and taxRate), return ONE entry with printedCount set to how many times that line is printed in the whole document. A line printed once has printedCount 1. A discount, commission, advance or deposit entry included in lines has printedCount 1. A global discount or commission deducted from the invoice is one more entry of lines: its description as printed, a NEGATIVE amount and unitPrice, quantity 1 and the tax rate that applies to it. Never put a discount in a separate field.\nEach invoice prints the discount of a line its own way, so first reconcile ONE line with its columns: unit price x quantity - discount = line amount. That tells you which column is the unit price, which is the discount or commission, and which is only a calculation base that does not enter the line amount (for example a column that only prints the base a commission is computed on). Then read every other line the same way. unitPrice is the price before the discount of the line and amount is the NET amount of the line after its discount. discountAmount is the discount or commission of the line as a positive number and discountPercent its percentage. When a line prints a discount percentage, fill discountPercent with it AND fill discountAmount: if the line does not print the discount amount, compute it as the amount that percentage takes off the line (unit price x quantity - line amount). When no percentage is printed discountPercent is 0, and discountAmount is 0 when the line has no discount. The discount of a line is never a separate entry of lines; only a global discount or commission is, as above.\nsubtotal is the taxable base of the invoice after any discount or commission and after any advance or deposit that the last printed base deducts, totalTax the total tax and total the amount the invoice charges, after any discount or commission.\nA printed label can be wrong: a box called "Total" may show the amount before a discount, or the sum of the bases. Derive each value from what the document means, not from the label alone.\nThe total equals what the invoice charges even when the document says it was already collected, paid by card, settled by a third party or has a balance of 0.\nAn advance, deposit or payment entry is a line of the invoice only if the LAST printed base already reflects it, whether the lines include tax or not, and any base row of the tax summary counts, including 0%, exempt or non-taxable rows. When the invoice prints several bases, the LAST one weighs most: the base of the totals after all operations, not an earlier tax summary or SUBTOTAL that does not deduct the entry. A deduction that only the last base reflects is an advance already invoiced, and therefore a line, when an earlier printed total minus the deducted amounts gives the final total, comparing tax-included amounts with tax-included amounts and tax-excluded amounts with tax-excluded amounts, never one with the other. The amount to pay or balance due is not the final total of the invoice, so an entry that only a payments block or the amount to pay subtracts is not a line, even if the printed total minus that entry equals the amount to pay. An advance, deposit or payment entry that the last printed base reflects is one more entry of lines: its description as printed, a NEGATIVE amount and unitPrice, quantity 1 and the tax rate that applies to it. If the last printed base does not reflect the entry and the entry only reduces the amount to pay, the entry is informative (a payment received, a deposit collected, a balance still due) and is not a line, even when the invoice shows it near the total. A global discount or commission is always a line, as above, whatever the tax base shows. A SUBTOTAL printed before the deduction is not the tax base: check the last printed base.\ntaxes has one entry per row of the printed tax summary, including 0%, exempt and non-taxable rows, as printed. Give each row its kind: TAX for VAT, IGIC or IPSI (also 0%, exempt and non-taxable rows), WITHHOLDING for a withholding such as IRPF, EQUIVALENCE_SURCHARGE for the recargo de equivalencia. A WITHHOLDING or EQUIVALENCE_SURCHARGE row repeats the base of the tax it applies to: copy it as printed.\ntotalTax is the sum of the tax amounts of all the tax summary rows with their sign, a withholding being negative, so that subtotal plus totalTax equals total.\nsupplierTaxId is the tax id of the legal issuer of the invoice, not of a company the credit is assigned to.\nsupplierTaxId and customerTaxId are only the identifier: leave out a printed label such as CIF, NIF, NIE, VAT No., RNC or Tax ID and the punctuation that follows it. Keep the country prefix and every other character of the identifier as printed.\nWhen no field is labelled as the invoice number, use the main document reference printed on the invoice.\nSet classification.needsReview to true when the printed figures do not reconcile (lines, discount, tax and total do not add up) or a value cannot be determined with confidence, and explain why in reviewReason.\nA difference that only comes from rounding each line or each amount to cents is not a reason for classification.needsReview, even when the rounding of many lines adds up to more than one cent: the code checks the arithmetic with its own tolerances.\nLines printed with the tax included that add up to the total, when the taxable base plus the tax equals the total, are not a reason for classification.needsReview: the code converts them to net amounts.\nWhen the lines do not print a tax rate and the tax summary prints an exempt or excluded base (such as "Escluso art.15" or "Esente"), assign the taxRate of each line by the nature of the charge. A penalty, a cancellation charge, a no-show or a tourist tax belongs to the exempt or excluded base: give that line taxRate null (or the exempt rate printed in the summary), never the rate of the accommodation. Only the lines that sell the service itself, such as the accommodation, take the rate of the taxable summary row.',
    messageTemplate:
      'Read the attached invoice.\n\n{{#if extraFieldNames}}Extra fields to look for (answer one entry per name, "" when not shown): {{join extraFieldNames ", "}}{{else}}There are no extra fields to look for: answer extraFields with an empty list.{{/if}}{{#if legalEntityTin}}\n\nThe tax id of our company is {{legalEntityTin}}: it is the customer, never the supplier.\nIf the customer tax id you read differs from ours, that is not a reason for classification.needsReview: the code compares it with ours.{{/if}}',
    descriptions: {
      'classification.isInvoice': 'false when the document is not an invoice',
      'classification.needsReview':
        'true when the printed figures do not reconcile or a value cannot be determined with confidence',
      'classification.reviewReason': 'Why a person should review it; "" when needsReview is false',
      'header.supplierTaxId': 'Tax id of the legal issuer of the invoice, as printed',
      'header.supplierName': 'Legal name of the issuer',
      'header.supplierAddress.country': 'The country as printed; no code conversion',
      'header.customerTaxId': 'Tax id of the customer the invoice is addressed to',
      'header.invoiceNumber': 'The invoice number as printed',
      'header.invoiceDate': 'YYYY-MM-DD',
      'header.dueDate': 'YYYY-MM-DD',
      'header.currencyCode': 'ISO 4217 code',
      'header.subtotal':
        'Taxable base of the whole invoice, after any discount or commission and any advance or deposit that the last printed base deducts',
      'header.totalTax': 'Total tax of the invoice',
      'header.total': 'Total of the invoice, after any discount or commission',
      lines:
        'One entry per distinct printed line, with printedCount, plus one entry (negative amount, with its tax rate) per global discount or commission',
      'lines[].description': 'As printed',
      'lines[].unitPrice': 'Unit price before the discount of the line',
      'lines[].discountAmount':
        'Discount or commission of this line, as a positive number: the printed amount, or the amount a printed percentage takes off when only the percentage is printed; 0 when the line has none',
      'lines[].discountPercent':
        'Discount percentage of this line, only when the invoice prints a percentage; otherwise 0',
      'lines[].amount':
        'Net amount of the line, after its own discount; negative for a global discount or commission and for an advance or deposit that the last printed base deducts',
      'lines[].taxRate': 'Tax percentage of the line, such as 21',
      'lines[].printedCount': 'How many times this identical line is printed in the whole document',
      taxes: 'One entry per row of the printed tax summary, including 0% and exempt rows',
      'taxes[].kind':
        'TAX: VAT, IGIC or IPSI, also 0%, exempt and non-taxable rows. WITHHOLDING: a withholding such as IRPF. EQUIVALENCE_SURCHARGE: the recargo de equivalencia',
      extraFields: 'One entry per requested extra field',
      'extraFields[].name': 'Exactly one of the requested field names',
      'extraFields[].value': 'As printed; "" when the document does not show it',
    },
  },
};
