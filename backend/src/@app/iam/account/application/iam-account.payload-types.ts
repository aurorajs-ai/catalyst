/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import {
  IamCreateAccountInput,
  IamUpdateAccountByIdInput,
  IamUpdateAccountsInput,
} from '@api/graphql.js';

/**
 * Internal service payload types for IamAccount — the public
 * write input intersected with its readonly properties as optional members.
 * The generated write SERVICES type their payload with these, and so does any
 * handler that assigns server-computed values onto the payload before calling
 * the service; resolvers and controllers keep the narrower public input.
 */
export type IamCreateAccountPayload = IamCreateAccountInput & {
  dApplicationCodes?: string[];
  dPermissions?: any;
  dTenants?: string[];
  dAncestorTenants?: string[];
  managedBy?: string;
};

export type IamUpdateAccountByIdPayload = IamUpdateAccountByIdInput & {
  dApplicationCodes?: string[];
  dPermissions?: any;
  dTenants?: string[];
  dAncestorTenants?: string[];
  managedBy?: string;
};

export type IamUpdateAccountsPayload = IamUpdateAccountsInput & {
  dApplicationCodes?: string[];
  dPermissions?: any;
  dTenants?: string[];
  dAncestorTenants?: string[];
  managedBy?: string;
};
