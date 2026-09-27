/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateTenantAccountMutation,
  type IamCreateTenantAccountMutationVariables,
  type IamCreateTenantsAccountsMutation,
  type IamCreateTenantsAccountsMutationVariables,
  type IamDeleteTenantAccountByIdMutation,
  type IamDeleteTenantAccountByIdMutationVariables,
  type IamDeleteTenantsAccountsMutation,
  type IamDeleteTenantsAccountsMutationVariables,
  type IamFindTenantAccountByIdQuery,
  type IamFindTenantAccountByIdQueryVariables,
  type IamFindTenantAccountQuery,
  type IamFindTenantAccountQueryVariables,
  type IamGetTenantsAccountsQuery,
  type IamGetTenantsAccountsQueryVariables,
  type IamPaginateTenantsAccountsQuery,
  type IamPaginateTenantsAccountsQueryVariables,
  type IamTenantAccountFieldsFragment,
  type IamUpdateTenantAccountByIdMutation,
  type IamUpdateTenantAccountByIdMutationVariables,
  type IamUpdateTenantsAccountsMutation,
  type IamUpdateTenantsAccountsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamTenantAccountFields: TypedDocumentNode<IamTenantAccountFieldsFragment, unknown> =
  gql`
    fragment IamTenantAccountFields on IamTenantAccount {
      tenant {
        id
        rowId
        name
        code
        logo
        isActive
        meta
        managedBy
      }
      account {
        id
        rowId
        type
        code
        email
        username
        isActive
        tags
        scopes
        dApplicationCodes
        dPermissions
        dTenants
        hasAddChildTenants
        meta
        managedBy
      }
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateTenantsAccountsQuery,
  IamPaginateTenantsAccountsQueryVariables
> = gql`
  query IamPaginateTenantsAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateTenantsAccounts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  IamGetTenantsAccountsQuery,
  IamGetTenantsAccountsQueryVariables
> = gql`
  query IamGetTenantsAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetTenantsAccounts(query: $query, constraint: $constraint) {
      tenantId
      accountId
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindTenantAccountByIdQuery,
  IamFindTenantAccountByIdQueryVariables
> = gql`
  query IamFindTenantAccountById($tenantId: ID, $accountId: ID, $constraint: QueryStatementInput) {
    object: iamFindTenantAccountById(
      tenantId: $tenantId
      accountId: $accountId
      constraint: $constraint
    ) {
      tenantId
      accountId
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;

export const findQuery: TypedDocumentNode<
  IamFindTenantAccountQuery,
  IamFindTenantAccountQueryVariables
> = gql`
  query IamFindTenantAccount($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindTenantAccount(query: $query, constraint: $constraint) {
      tenantId
      accountId
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateTenantAccountMutation,
  IamCreateTenantAccountMutationVariables
> = gql`
  mutation IamCreateTenantAccount($payload: IamCreateTenantAccountInput!) {
    iamCreateTenantAccount(payload: $payload) {
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreateTenantsAccountsMutation,
  IamCreateTenantsAccountsMutationVariables
> = gql`
  mutation IamCreateTenantsAccounts($payload: [IamCreateTenantAccountInput]!) {
    iamCreateTenantsAccounts(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateTenantAccountByIdMutation,
  IamUpdateTenantAccountByIdMutationVariables
> = gql`
  mutation IamUpdateTenantAccountById(
    $payload: IamUpdateTenantAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateTenantAccountById(payload: $payload, constraint: $constraint) {
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateTenantsAccountsMutation,
  IamUpdateTenantsAccountsMutationVariables
> = gql`
  mutation IamUpdateTenantsAccounts(
    $payload: IamUpdateTenantsAccountsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateTenantsAccounts(payload: $payload, query: $query, constraint: $constraint) {
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteTenantAccountByIdMutation,
  IamDeleteTenantAccountByIdMutationVariables
> = gql`
  mutation IamDeleteTenantAccountById(
    $tenantId: ID!
    $accountId: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteTenantAccountById(
      tenantId: $tenantId
      accountId: $accountId
      constraint: $constraint
    ) {
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteTenantsAccountsMutation,
  IamDeleteTenantsAccountsMutationVariables
> = gql`
  mutation IamDeleteTenantsAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamDeleteTenantsAccounts(query: $query, constraint: $constraint) {
      ...IamTenantAccountFields
    }
  }
  ${iamTenantAccountFields}
`;
