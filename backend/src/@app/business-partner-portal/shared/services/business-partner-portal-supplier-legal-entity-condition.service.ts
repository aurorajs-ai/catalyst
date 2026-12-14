// Deep import, NOT the '@app/business-partner-portal/business-partner-legal-entity' barrel: same
// self-referencing-cycle reasoning as BusinessPartnerPortalNoticeNotificationService.
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/get/business-partner-portal-get-business-partners-legal-entities.service.js';
import type { AutomationRulesEngineFieldDeclaration } from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';

export const BUSINESS_PARTNER_PORTAL_SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY_FIELD_CODE =
  'SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY';

/** The part of an invoice this condition reads: the supplier and the legal entity it names. */
export interface BusinessPartnerPortalSupplierLegalEntityConditionItem {
  id: string;
  businessPartnerId?: string | null;
  legalEntityId?: string | null;
}

/**
 * Rules-engine condition of PRD F8: "the supplier belongs to the legal entity of the invoice".
 *
 * The engine compares a FACT with an operator, and an operator never sees the item, so the
 * condition is a boolean field: a rule reads it with `EQUALS` `true` (assigned) or `EQUALS` `false`.
 * It is `false` when the invoice names no supplier or no legal entity, never an error. The entity
 * declaration that lists this field is the invoice rules-engine registration, which feeds `resolve`
 * the persisted ids so the field sees what an earlier evaluation wrote (e.g. the business table sees
 * the association the identification table made); no rule sees an action of its own evaluation.
 */
@Injectable()
export class BusinessPartnerPortalSupplierLegalEntityConditionService {
  constructor(
    private readonly getBusinessPartnersLegalEntitiesService: BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService,
  ) {}

  field(): AutomationRulesEngineFieldDeclaration<BusinessPartnerPortalSupplierLegalEntityConditionItem> {
    return {
      code: BUSINESS_PARTNER_PORTAL_SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY_FIELD_CODE,
      label: 'Supplier assigned to the legal entity',
      // The vocabulary has no boolean type: a rule compares the text form, `true` or `false`.
      valueType: 'TEXT',
      resolve: async ({ businessPartnerId, legalEntityId }, options) => {
        if (!businessPartnerId || !legalEntityId) return false;

        const assignments = await this.getBusinessPartnersLegalEntitiesService.main(
          {
            where: {
              and: [
                { businessPartnerId: { eq: businessPartnerId } },
                { legalEntityId: { eq: legalEntityId } },
              ],
            },
          },
          undefined,
          { repositoryOptions: options },
        );

        return assignments.length > 0;
      },
    };
  }
}
