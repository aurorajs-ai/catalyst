/**
 * The `entityType` under which each purchase invoice entity registers its custom fields: its
 * `aggregateName`, the discriminator `custom_field_group.entityTypes` stores.
 */
export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_CUSTOM_FIELD_ENTITY_TYPE = {
  HEADER: 'BusinessPartnerPortalPurchaseInvoiceHeader',
  POSITION: 'BusinessPartnerPortalPurchaseInvoicePosition',
} as const;
