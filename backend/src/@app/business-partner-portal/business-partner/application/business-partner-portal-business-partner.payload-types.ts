/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import {
  BusinessPartnerPortalCreateBusinessPartnerInput,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
  BusinessPartnerPortalUpdateBusinessPartnersInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for BusinessPartnerPortalBusinessPartner — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type BusinessPartnerPortalCreateBusinessPartnerPayload =
  BusinessPartnerPortalCreateBusinessPartnerInput & {
    tinKeys?: string[];
  };

export type BusinessPartnerPortalUpdateBusinessPartnerByIdPayload =
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput & {
    tinKeys?: string[];
  };

export type BusinessPartnerPortalUpdateBusinessPartnersPayload =
  BusinessPartnerPortalUpdateBusinessPartnersInput & {
    tinKeys?: string[];
  };
