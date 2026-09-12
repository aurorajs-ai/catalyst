/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import {
  IamCreateAccountInput,
  IamUpdateAccountByIdInput,
  IamUpdateAccountsInput,
} from '@api/graphql';

/**
 * Internal service payload types for IamAccount — the public
 * write input intersected with its readonly properties as optional members.
 * Only the generated write SERVICES type their payload with these; handlers,
 * resolvers and controllers keep the narrower public input (design.md D8).
 */
export type IamCreateAccountPayload = IamCreateAccountInput & {
  dApplicationCodes?: string[];
  dPermissions?: any;
  dTenants?: string[];
};

export type IamUpdateAccountByIdPayload = IamUpdateAccountByIdInput & {
  dApplicationCodes?: string[];
  dPermissions?: any;
  dTenants?: string[];
};

export type IamUpdateAccountsPayload = IamUpdateAccountsInput & {
  dApplicationCodes?: string[];
  dPermissions?: any;
  dTenants?: string[];
};
