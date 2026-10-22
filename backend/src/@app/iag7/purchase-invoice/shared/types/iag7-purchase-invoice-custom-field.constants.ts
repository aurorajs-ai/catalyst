import {
  ToolsCustomFieldDefinitionTypeEnum,
  type ToolsCreateCustomFieldDefinitionInput,
  type ToolsCreateCustomFieldGroupInput,
} from '@api/graphql.js';
import { IAG7_LOCATOR_CUSTOM_FIELD_KEY } from '@app/iag7/btp/index.js';

/**
 * The `aggregateName` of the purchase invoice header, the discriminator `tools` stores in
 * `custom_field_group.entityTypes`. A literal on purpose: `@app/iag7` never imports the portal.
 */
export const IAG7_PURCHASE_INVOICE_HEADER_ENTITY_TYPE =
  'BusinessPartnerPortalPurchaseInvoiceHeader';

/** The `aggregateName` of the purchase invoice line (same discriminator rule as the header). */
export const IAG7_PURCHASE_INVOICE_LINE_ENTITY_TYPE =
  'BusinessPartnerPortalPurchaseInvoicePosition';

/** The key of the header custom field the rules engine exposes as `CF_agencyCode`. */
export const IAG7_AGENCY_CODE_CUSTOM_FIELD_KEY = 'agencyCode';

// Literal ids, chosen once: the seeding gate recognises its own group by id on every boot.
export const IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP_ID =
  'ad5884a7-9797-4610-aa51-7de80d3f6b50';
export const IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP_ID =
  'c3db6913-430f-4b43-a309-0bb829fffe89';

// Two groups, not one: a definition applies to every entity type of its group, so a shared group
// would put both fields on both entities.
export const IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP: ToolsCreateCustomFieldGroupInput = {
  id: IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP_ID,
  code: 'iag7PurchaseInvoiceHeader',
  labelI18n: { en: 'IAG7 invoice data', es: 'Datos IAG7 de la factura' },
  sort: 10,
  isTab: false,
  entityTypes: [IAG7_PURCHASE_INVOICE_HEADER_ENTITY_TYPE],
};

export const IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP: ToolsCreateCustomFieldGroupInput = {
  id: IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP_ID,
  code: 'iag7PurchaseInvoiceLine',
  labelI18n: { en: 'IAG7 line data', es: 'Datos IAG7 de la línea' },
  sort: 10,
  isTab: false,
  entityTypes: [IAG7_PURCHASE_INVOICE_LINE_ENTITY_TYPE],
};

/** The agency code of the invoice, optional: the rules engine reads it as `CF_agencyCode`. */
export const IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_DEFINITIONS: ToolsCreateCustomFieldDefinitionInput[] =
  [
    {
      id: 'ac31218e-0dea-4e38-b4c1-e86cdc5cb927',
      groupId: IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP_ID,
      key: IAG7_AGENCY_CODE_CUSTOM_FIELD_KEY,
      type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
      labelI18n: { en: 'Agency code', es: 'Código de agencia' },
      required: false,
      searchable: false,
      filterable: false,
      sort: 10,
    },
  ];

/** The locator of a line, optional: the BTP sender reads it into the `assignment` field. */
export const IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_DEFINITIONS: ToolsCreateCustomFieldDefinitionInput[] =
  [
    {
      id: '3aab980d-8572-4d9d-97b6-28b3998f0363',
      groupId: IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP_ID,
      key: IAG7_LOCATOR_CUSTOM_FIELD_KEY,
      type: ToolsCustomFieldDefinitionTypeEnum.TEXT,
      labelI18n: { en: 'Locator', es: 'Localizador' },
      required: false,
      searchable: false,
      filterable: false,
      sort: 10,
    },
  ];
