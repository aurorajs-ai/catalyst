/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamAccountFieldsFragment,
  type IamCheckPasswordMeAccountQuery,
  type IamCheckPasswordMeAccountQueryVariables,
  type IamCheckUniqueEmailAccountQuery,
  type IamCheckUniqueEmailAccountQueryVariables,
  type IamCheckUniqueUsernameAccountQuery,
  type IamCheckUniqueUsernameAccountQueryVariables,
  type IamCreateAccountMutation,
  type IamCreateAccountMutationVariables,
  type IamDeleteAccountByIdMutation,
  type IamDeleteAccountByIdMutationVariables,
  type IamDeleteAccountsMutation,
  type IamDeleteAccountsMutationVariables,
  type IamFindAccountByIdQuery,
  type IamFindAccountByIdQueryVariables,
  type IamFindAccountQuery,
  type IamFindAccountQueryVariables,
  type IamGetAccountsQuery,
  type IamGetAccountsQueryVariables,
  type IamMeAccountQuery,
  type IamMeAccountQueryVariables,
  type IamPaginateAccountsQuery,
  type IamPaginateAccountsQueryVariables,
  type IamPaginateWithTenantConstraintAccountsQuery,
  type IamPaginateWithTenantConstraintAccountsQueryVariables,
  type IamUpdateAccountByIdMutation,
  type IamUpdateAccountByIdMutationVariables,
  type IamUpdateAccountsMutation,
  type IamUpdateAccountsMutationVariables,
  type IamUpdateMeAccountMutation,
  type IamUpdateMeAccountMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamAccountFields: TypedDocumentNode<IamAccountFieldsFragment, unknown> = gql`
  fragment IamAccountFields on IamAccount {
    rowId
    type
    code
    email
    username
    isActive
    clientId
    client {
      id
      rowId
      grantType
      scopeOptions
      name
      isMaster
      authUrl
      redirect
      accessTokenLifetimeSeconds
      refreshTokenLifetimeSeconds
      isActive
    }
    tags
    scopes
    dApplicationCodes
    dPermissions
    dTenants
    meta
    roles {
      id
      rowId
      name
      code
      defaultRedirection
      hasHiddenVerticalNavigation
      isMaster
    }
    tenants {
      id
      rowId
      name
      code
      logo
      isActive
      meta
    }
    user {
      id
      rowId
      name
      surname
      avatar
      mobile
      langId
      isTwoFactorAuthenticationEnabled
      # SECURITY: password / twoFactorAuthenticationSecret / rememberToken omitidos a
      # propósito (sensibles) — NO re-añadir al aceptar el .origin; el template los
      # re-propone en cada regen.
      meta
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateAccountsQuery,
  IamPaginateAccountsQueryVariables
> = gql`
  query IamPaginateAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateAccounts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<IamGetAccountsQuery, IamGetAccountsQueryVariables> = gql`
  query IamGetAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetAccounts(query: $query, constraint: $constraint) {
      id
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindAccountByIdQuery,
  IamFindAccountByIdQueryVariables
> = gql`
  query IamFindAccountById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindAccountById(id: $id, constraint: $constraint) {
      id
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

export const findQuery: TypedDocumentNode<IamFindAccountQuery, IamFindAccountQueryVariables> = gql`
  query IamFindAccount($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindAccount(query: $query, constraint: $constraint) {
      id
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateAccountMutation,
  IamCreateAccountMutationVariables
> = gql`
  mutation IamCreateAccount($payload: IamCreateAccountInput!) {
    iamCreateAccount(payload: $payload) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateAccountByIdMutation,
  IamUpdateAccountByIdMutationVariables
> = gql`
  mutation IamUpdateAccountById(
    $payload: IamUpdateAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateAccountById(payload: $payload, constraint: $constraint) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateAccountsMutation,
  IamUpdateAccountsMutationVariables
> = gql`
  mutation IamUpdateAccounts(
    $payload: IamUpdateAccountsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateAccounts(payload: $payload, query: $query, constraint: $constraint) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteAccountByIdMutation,
  IamDeleteAccountByIdMutationVariables
> = gql`
  mutation IamDeleteAccountById($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteAccountById(id: $id, constraint: $constraint) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteAccountsMutation,
  IamDeleteAccountsMutationVariables
> = gql`
  mutation IamDeleteAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamDeleteAccounts(query: $query, constraint: $constraint) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;
// Queries additionalApis
// static-graphql-documents (R2 additionalApi follow-up): the CLI's generic additionalApi template
// always emits `query`/`constraint` args — wrong for these 3 endpoints (real signatures below);
// `checkPasswordMeAccountQuery` right below IS the generic query/constraint shape and is genuinely
// correct (schema: `iamCheckPasswordMeAccount(query, constraint): [IamAccount]!`), left untouched.
// No separate hand-written documents exist — `current-account.adapter.ts` (login/session load),
// `unique-username.validator.ts` and `unique-email.validator.ts` (form async validators) consume
// THESE exports directly and already send exactly the corrected variable shape below (verified
// against each caller) — a minimal correction to match both the schema and the existing callers,
// not a redesign. Real signatures: `iamMeAccount: IamAccount!` (no args),
// `iamCheckUniqueUsernameAccount(username: String!, avoidUsernames: [String!]): Boolean!`,
// `iamCheckUniqueEmailAccount(email: String!, avoidEmails: [String!]): Boolean!`.
export const meAccountQuery: TypedDocumentNode<IamMeAccountQuery, IamMeAccountQueryVariables> = gql`
  query IamMeAccount {
    iamMeAccount {
      # RUNTIME CONTRACT: curated selection on purpose — do NOT replace with ...IamAccountFields
      # on origin-accept. The backend resolver returns the session principal (JWT shape), not a DB
      # row: schema-valid fields like rowId come back null and blow up the non-nullable contract.
      email
      username
      dPermissions
      user {
        name
        surname
      }
    }
  }
`;
export const checkPasswordMeAccountQuery: TypedDocumentNode<
  IamCheckPasswordMeAccountQuery,
  IamCheckPasswordMeAccountQueryVariables
> = gql`
  query IamCheckPasswordMeAccount($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamCheckPasswordMeAccount(query: $query, constraint: $constraint) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;
export const checkUniqueUsernameAccountQuery: TypedDocumentNode<
  IamCheckUniqueUsernameAccountQuery,
  IamCheckUniqueUsernameAccountQueryVariables
> = gql`
  query IamCheckUniqueUsernameAccount($username: String!, $avoidUsernames: [String!]) {
    iamCheckUniqueUsernameAccount(username: $username, avoidUsernames: $avoidUsernames)
  }
`;
export const checkUniqueEmailAccountQuery: TypedDocumentNode<
  IamCheckUniqueEmailAccountQuery,
  IamCheckUniqueEmailAccountQueryVariables
> = gql`
  query IamCheckUniqueEmailAccount($email: String!, $avoidEmails: [String!]) {
    iamCheckUniqueEmailAccount(email: $email, avoidEmails: $avoidEmails)
  }
`;
export const paginateWithTenantConstraintAccountsQuery: TypedDocumentNode<
  IamPaginateWithTenantConstraintAccountsQuery,
  IamPaginateWithTenantConstraintAccountsQueryVariables
> = gql`
  query IamPaginateWithTenantConstraintAccounts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamPaginateWithTenantConstraintAccounts(query: $query, constraint: $constraint) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;
// Mutation additionalApis
export const updateMeAccountMutation: TypedDocumentNode<
  IamUpdateMeAccountMutation,
  IamUpdateMeAccountMutationVariables
> = gql`
  mutation IamUpdateMeAccount(
    $payload: IamUpdateAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateMeAccount(payload: $payload, constraint: $constraint)
  }
`;
