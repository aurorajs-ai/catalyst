import {
  type BusinessPartnerPortalBusinessPartner,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import type { QueryStatement, RepositoryOptions } from '@aurorajs.dev/core-back';
import type {
  AutomationRulesEngineFieldDeclaration,
  AutomationRulesEngineOptionsResolver,
  AutomationRulesEngineValueType,
} from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';

/** What the engine hands a declaration: the item as it was read when the evaluation started. */
export type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem = Pick<
  BusinessPartnerPortalPurchaseInvoiceHeader,
  'id' | 'stateId' | 'businessPartnerId' | 'legalEntityId'
>;

type Item = BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem;
type Invoice = BusinessPartnerPortalPurchaseInvoiceHeader;
type Partner = BusinessPartnerPortalBusinessPartner;

interface ReadField<TSource> {
  code: string;
  label: string;
  valueType: Extract<AutomationRulesEngineValueType, 'TEXT' | 'NUMBER' | 'REFERENCE'>;
  read: (source: TSource) => unknown;
}

const INVOICE_FIELDS: ReadField<Invoice>[] = [
  {
    code: 'SUPPLIER_INVOICE_NUMBER',
    label: 'Supplier invoice number',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierInvoiceNumber,
  },
  {
    code: 'ORIGINAL_SUPPLIER_INVOICE_NUMBER',
    label: 'Original invoice number (credit note)',
    valueType: 'TEXT',
    read: (invoice) => invoice.originalSupplierInvoiceNumber,
  },
  {
    code: 'SUPPLIER_TIN',
    label: 'Supplier tax id (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierTin,
  },
  {
    code: 'SUPPLIER_LEGAL_NAME',
    label: 'Supplier legal name (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierLegalName,
  },
  {
    code: 'SUPPLIER_COUNTRY_CODE',
    label: 'Supplier country (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.supplierCountryCode,
  },
  {
    code: 'LEGAL_ENTITY_TIN',
    label: 'Legal entity tax id (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.legalEntityTin,
  },
  {
    code: 'LEGAL_ENTITY_LEGAL_NAME',
    label: 'Legal entity legal name (invoice)',
    valueType: 'TEXT',
    read: (invoice) => invoice.legalEntityLegalName,
  },
  {
    code: 'CURRENCY_CODE',
    label: 'Currency',
    valueType: 'TEXT',
    read: (invoice) => invoice.currencyCode,
  },
  { code: 'SUBTOTAL', label: 'Subtotal', valueType: 'NUMBER', read: (invoice) => invoice.subtotal },
  {
    code: 'TAX_AMOUNT',
    label: 'Tax amount',
    valueType: 'NUMBER',
    read: (invoice) => invoice.taxAmount,
  },
  {
    code: 'TOTAL_AMOUNT',
    label: 'Total amount',
    valueType: 'NUMBER',
    read: (invoice) => invoice.totalAmount,
  },
];

const SUPPLIER_MASTER_FIELDS: ReadField<Partner>[] = [
  {
    code: 'SUPPLIER_MASTER_TIN',
    label: 'Supplier tax id (master)',
    valueType: 'TEXT',
    read: (partner) => partner.tin,
  },
  {
    code: 'SUPPLIER_MASTER_EXTERNAL_ID',
    label: 'Supplier external id (master)',
    // A rule picks the supplier from the master instead of typing its code.
    valueType: 'REFERENCE',
    read: (partner) => partner.externalId,
  },
  {
    code: 'SUPPLIER_MASTER_NAME',
    label: 'Supplier name (master)',
    valueType: 'TEXT',
    read: (partner) => partner.tenant?.name,
  },
  {
    code: 'SUPPLIER_MASTER_EMAIL',
    label: 'Supplier e-mail (master)',
    valueType: 'TEXT',
    read: (partner) => partner.email,
  },
];

/** Postgres `LIKE` reads `\`, `%` and `_` as pattern syntax; a person's search text is plain text. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, '\\$&');

/** A number comes back as a number whatever the stored representation (`100.00` equals `100`). */
const asNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : Number(value);

/**
 * The comparable fields both purchase-invoice rules entities (supplier identification and business)
 * offer: the invoice's own columns, whether it has a supplier and the supplier master's columns,
 * declared once. Every one is read from PERSISTED state through the run's options: the engine never
 * refreshes the item, so the business table, a LATER step (a second `evaluate` call after the
 * identification table's), sees the supplier an `ASSOCIATE_TO_SUPPLIER` set only this way. Within
 * one step every fact is frozen.
 *
 * Also owns the two persisted readers the registrations' actions share.
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService {
  constructor(
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly getPartnersService: BusinessPartnerPortalGetBusinessPartnersService,
  ) {}

  fields(): AutomationRulesEngineFieldDeclaration<Item>[] {
    return [
      ...INVOICE_FIELDS.map(({ code, label, valueType, read }) => ({
        code,
        label,
        valueType,
        resolve: async (item: Item, options: RepositoryOptions) => {
          const value = read(await this.persisted(item.id, options));

          return valueType === 'NUMBER' ? asNumber(value) : value;
        },
      })),
      {
        code: 'SUPPLIER_EXISTS',
        label: 'Supplier exists',
        // `true` with a supplier and `null` without: the engine's EXISTS operator counts `false` as a
        // present fact, so only null makes EXISTS / NOT_EXISTS mean what their labels say. A rule
        // can also compare the text `true` with EQUALS.
        valueType: 'TEXT',
        resolve: async (item, options) =>
          (await this.persisted(item.id, options)).businessPartnerId ? true : null,
      },
      ...SUPPLIER_MASTER_FIELDS.map(({ code, label, valueType, read }) => ({
        code,
        label,
        valueType,
        options: valueType === 'REFERENCE' ? this.supplierOptions() : undefined,
        resolve: async (item: Item, options: RepositoryOptions) => {
          const partner = await this.persistedSupplier(item.id, options);

          return partner ? read(partner) : null;
        },
      })),
    ];
  }

  /**
   * Only suppliers that carry an `externalId`: it is the code a rule stores, the action reads and the
   * SUPPLIER_MASTER_EXTERNAL_ID condition compares.
   */
  supplierOptions(): AutomationRulesEngineOptionsResolver {
    return async ({ codes, search, limit }) => {
      const clauses: Record<string, unknown>[] = [
        { type: { contains: ['SUPPLIER'] } },
        { externalId: { isNull: false } },
      ];

      if (codes) clauses.push({ externalId: { in: codes } });

      if (search) {
        const pattern = `%${escapeLike(search)}%`;

        clauses.push({ or: [{ externalId: { iLike: pattern } }, { tin: { iLike: pattern } }] });
      }

      const partners = await this.getPartnersService.main({
        where: { and: clauses },
        relations: { tenant: true },
        limit,
      } as QueryStatement);

      return partners.map((partner) => ({
        code: partner.externalId!,
        label: `${partner.tenant?.name ?? partner.tin ?? partner.externalId} (${partner.externalId})`,
      }));
    };
  }

  persisted(invoiceId: string, options: RepositoryOptions): Promise<Invoice> {
    return this.findInvoiceService.main(
      invoiceId,
      { relations: { state: true } },
      { repositoryOptions: options },
    );
  }

  /** The partner of the PERSISTED `businessPartnerId`, or null when the invoice has none. */
  async persistedSupplier(invoiceId: string, options: RepositoryOptions): Promise<Partner | null> {
    const { businessPartnerId } = await this.persisted(invoiceId, options);

    if (!businessPartnerId) return null;

    const [partner] = await this.getPartnersService.main(
      { where: { id: { eq: businessPartnerId } }, relations: { tenant: true } },
      undefined,
      { repositoryOptions: options },
    );

    return partner ?? null;
  }
}
