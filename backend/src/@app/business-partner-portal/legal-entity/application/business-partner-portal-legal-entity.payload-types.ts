/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityInput,
  BusinessPartnerPortalUpdateLegalEntitiesInput,
  BusinessPartnerPortalUpdateLegalEntityByIdInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for BusinessPartnerPortalLegalEntity — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BusinessPartnerPortalCreateLegalEntityPayload =
  BusinessPartnerPortalCreateLegalEntityInput & {
    isConfigurationComplete?: boolean;
  };

export type BusinessPartnerPortalUpdateLegalEntityByIdPayload =
  BusinessPartnerPortalUpdateLegalEntityByIdInput & {
    isConfigurationComplete?: boolean;
  };

export type BusinessPartnerPortalUpdateLegalEntitiesPayload =
  BusinessPartnerPortalUpdateLegalEntitiesInput & {
    isConfigurationComplete?: boolean;
  };
