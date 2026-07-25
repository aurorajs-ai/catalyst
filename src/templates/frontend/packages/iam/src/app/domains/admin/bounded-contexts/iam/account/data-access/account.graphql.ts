/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  IamAccountFieldsFragment,
  IamCheckPasswordMeAccountQuery,
  IamCheckPasswordMeAccountQueryVariables,
  IamCheckUniqueEmailAccountQuery,
  IamCheckUniqueEmailAccountQueryVariables,
  IamCheckUniqueUsernameAccountQuery,
  IamCheckUniqueUsernameAccountQueryVariables,
  IamCreateAccountMutation,
  IamCreateAccountMutationVariables,
  IamCreateAccountsMutation,
  IamCreateAccountsMutationVariables,
  IamDeleteAccountByIdMutation,
  IamDeleteAccountByIdMutationVariables,
  IamDeleteAccountsMutation,
  IamDeleteAccountsMutationVariables,
  IamFindAccountByIdQuery,
  IamFindAccountByIdQueryVariables,
  IamFindAccountQuery,
  IamFindAccountQueryVariables,
  IamGetAccountsQuery,
  IamGetAccountsQueryVariables,
  IamMeAccountQuery,
  IamMeAccountQueryVariables,
  IamPaginateAccountsQuery,
  IamPaginateAccountsQueryVariables,
  IamPaginateWithTenantConstraintAccountsQuery,
  IamPaginateWithTenantConstraintAccountsQueryVariables,
  IamUpdateAccountByIdMutation,
  IamUpdateAccountByIdMutationVariables,
  IamUpdateAccountsMutation,
  IamUpdateAccountsMutationVariables,
  IamUpdateMeAccountMutation,
  IamUpdateMeAccountMutationVariables,
} from '@src/src/app/aurora.types';

export const iamAccountFields: TypedDocumentNode<
  IamAccountFieldsFragment,
  unknown
> = gql`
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
  query IamPaginateAccounts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: iamPaginateAccounts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  IamGetAccountsQuery,
  IamGetAccountsQueryVariables
> = gql`
  query IamGetAccounts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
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

export const findQuery: TypedDocumentNode<
  IamFindAccountQuery,
  IamFindAccountQueryVariables
> = gql`
  query IamFindAccount(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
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

export const insertMutation: TypedDocumentNode<
  IamCreateAccountsMutation,
  IamCreateAccountsMutationVariables
> = gql`
  mutation IamCreateAccounts($payload: [IamCreateAccountInput]!) {
    iamCreateAccounts(payload: $payload)
  }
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
    iamUpdateAccounts(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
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
  mutation IamDeleteAccounts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteAccounts(query: $query, constraint: $constraint) {
      ...IamAccountFields
    }
  }
  ${iamAccountFields}
`;

// Queries additionalApis
export const meAccountQuery: TypedDocumentNode<
  IamMeAccountQuery,
  IamMeAccountQueryVariables
> = gql`
  query IamMeAccount {
    iamMeAccount {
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
  query IamCheckPasswordMeAccount(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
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
  query IamCheckUniqueUsernameAccount(
    $username: String!
    $avoidUsernames: [String!]
  ) {
    iamCheckUniqueUsernameAccount(
      username: $username
      avoidUsernames: $avoidUsernames
    )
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
    iamPaginateWithTenantConstraintAccounts(
      query: $query
      constraint: $constraint
    ) {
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
