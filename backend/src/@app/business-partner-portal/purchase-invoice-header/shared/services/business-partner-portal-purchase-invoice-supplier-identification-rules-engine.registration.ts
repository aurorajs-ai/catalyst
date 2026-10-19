/**
 * Boot registration of the purchase invoice's SUPPLIER-IDENTIFICATION rules table in the
 * `automation` rules engine: the second of the portal's two entities for the same invoice.
 *
 * - Identification only: it binds NO state machine (so it offers no `MOVE_TO_STATE`) and declares
 *   one action, `ASSOCIATE_TO_SUPPLIER`. Its entity type differs from the state machine's, which
 *   the business registration keeps: two consumers must never share a state-machine entity type.
 * - Evaluated right after resolve and BEFORE the business table, so the business rules (and the
 *   verdict) see the supplier it chose. That order is the identification pipeline's, not rule
 *   priority's: priorities are per entity.
 * - Fields: the invoice and supplier-master fields the business table shares, declared once by the
 *   fields service. `STATE`, the supplier/legal-entity condition and custom fields are business-only.
 *
 * The action writes through the `options` of its savepoint, like every rules-engine action.
 */
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-identification.types.js';
import { BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-purchase-invoice-master-data-copy.service.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_RULES_ENGINE_REGISTRAR,
  type AutomationRulesEngineEntityDeclaration,
  type AutomationRulesEngineOptionsResolver,
  type IAutomationRulesEngineRegistrar,
} from '@bridges/automation/rules-engine/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
  type BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineItem as Item,
} from './business-partner-portal-purchase-invoice-header-rules-engine-fields.service.js';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE =
  'BusinessPartnerPortalPurchaseInvoiceSupplierIdentification';

export const BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ACTION = {
  ASSOCIATE_TO_SUPPLIER: 'ASSOCIATE_TO_SUPPLIER',
} as const;

const ACTION = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ACTION;

/** Postgres `LIKE` reads `\`, `%` and `_` as pattern syntax; a person's search text is plain text. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, '\\$&');

/**
 * `ASSOCIATE_TO_SUPPLIER` repeats the copy of the supplier's fiscal data into the header, as any
 * other assignment of a supplier does.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-006
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-025
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceSupplierIdentificationRulesEngineRegistration implements OnApplicationBootstrap {
  constructor(
    @Inject(AUTOMATION_RULES_ENGINE_REGISTRAR)
    private readonly registrar: IAutomationRulesEngineRegistrar,
    private readonly fieldsService: BusinessPartnerPortalPurchaseInvoiceHeaderRulesEngineFieldsService,
    private readonly updateInvoiceService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly getPartnersService: BusinessPartnerPortalGetBusinessPartnersService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly copyService: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.registrar.registerEntity(this.declaration());
  }

  private declaration(): AutomationRulesEngineEntityDeclaration<Item> {
    return {
      entityType: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SUPPLIER_IDENTIFICATION_ENTITY_TYPE,
      label: 'Purchase invoice supplier identification',
      fields: this.fieldsService.fields(),
      actions: [
        {
          code: ACTION.ASSOCIATE_TO_SUPPLIER,
          label: 'Associate to supplier',
          parameters: [
            {
              code: 'supplierExternalId',
              label: 'Supplier',
              type: 'REFERENCE',
              required: true,
              options: this.supplierOptions(),
            },
          ],
          execute: async ({ item, parameters, options }) => {
            const { supplierExternalId } = parameters;

            if (typeof supplierExternalId !== 'string' || supplierExternalId === '') {
              throw new Error(
                'ASSOCIATE_TO_SUPPLIER requires the parameter "supplierExternalId" as a non-empty string',
              );
            }

            const meta = { repositoryOptions: options };
            const suppliers = await this.getPartnersService.main(
              {
                where: {
                  and: [
                    { type: { contains: ['SUPPLIER'] } },
                    { externalId: { eq: supplierExternalId } },
                  ],
                },
              },
              undefined,
              meta,
            );

            if (suppliers.length === 0) {
              throw new Error(`No supplier has the external id "${supplierExternalId}"`);
            }
            if (suppliers.length > 1) {
              throw new Error(
                `${suppliers.length} suppliers share the external id "${supplierExternalId}"`,
              );
            }

            const businessPartnerId = suppliers[0].id;
            const invoice = await this.fieldsService.persisted(item.id, options);
            const copy = await this.copyService.supplier({
              invoice,
              businessPartnerId,
              origin: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_IDENTIFICATION_ORIGIN.RULES_ENGINE,
              accountId: null,
            });

            await this.updateInvoiceService.main(
              { id: item.id, businessPartnerId, ...copy.changes },
              undefined,
              meta,
            );
            await this.createTraceService.main(copy.trace, meta);

            return { businessPartnerId, supplierExternalId };
          },
        },
      ],
    };
  }

  /** Only suppliers that carry an `externalId`: it is the code a rule stores and the action reads. */
  private supplierOptions(): AutomationRulesEngineOptionsResolver {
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
}
