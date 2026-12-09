/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import {
  IamCreateTenantInput,
  IamUpdateTenantByIdInput,
  IamUpdateTenantsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for IamTenant — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type IamCreateTenantPayload = IamCreateTenantInput & {
  managedBy?: string;
};

export type IamUpdateTenantByIdPayload = IamUpdateTenantByIdInput & {
  managedBy?: string;
};

export type IamUpdateTenantsPayload = IamUpdateTenantsInput & {
  managedBy?: string;
};
