/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateRoleAccountMutation,
  type IamCreateRoleAccountMutationVariables,
  type IamCreateRolesAccountsMutation,
  type IamCreateRolesAccountsMutationVariables,
  type IamDeleteRoleAccountByIdMutation,
  type IamDeleteRoleAccountByIdMutationVariables,
  type IamDeleteRolesAccountsMutation,
  type IamDeleteRolesAccountsMutationVariables,
  type IamFindRoleAccountByIdQuery,
  type IamFindRoleAccountByIdQueryVariables,
  type IamFindRoleAccountQuery,
  type IamFindRoleAccountQueryVariables,
  type IamGetRolesAccountsQuery,
  type IamGetRolesAccountsQueryVariables,
  type IamPaginateRolesAccountsQuery,
  type IamPaginateRolesAccountsQueryVariables,
  type IamRoleAccountFieldsFragment,
  type IamUpdateRoleAccountByIdMutation,
  type IamUpdateRoleAccountByIdMutationVariables,
  type IamUpdateRolesAccountsMutation,
  type IamUpdateRolesAccountsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamRoleAccountFields: TypedDocumentNode<IamRoleAccountFieldsFragment, unknown> = gql`
  fragment IamRoleAccountFields on IamRoleAccount {
    role {
      id
      rowId
      name
      code
      defaultRedirection
      hasHiddenVerticalNavigation
      isMaster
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
  IamPaginateRolesAccountsQuery,
  IamPaginateRolesAccountsQueryVariables
> = gql`
  query IamPaginateRolesAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateRolesAccounts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  IamGetRolesAccountsQuery,
  IamGetRolesAccountsQueryVariables
> = gql`
  query IamGetRolesAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetRolesAccounts(query: $query, constraint: $constraint) {
      roleId
      accountId
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindRoleAccountByIdQuery,
  IamFindRoleAccountByIdQueryVariables
> = gql`
  query IamFindRoleAccountById($roleId: ID, $accountId: ID, $constraint: QueryStatementInput) {
    object: iamFindRoleAccountById(
      roleId: $roleId
      accountId: $accountId
      constraint: $constraint
    ) {
      roleId
      accountId
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;

export const findQuery: TypedDocumentNode<
  IamFindRoleAccountQuery,
  IamFindRoleAccountQueryVariables
> = gql`
  query IamFindRoleAccount($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindRoleAccount(query: $query, constraint: $constraint) {
      roleId
      accountId
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateRoleAccountMutation,
  IamCreateRoleAccountMutationVariables
> = gql`
  mutation IamCreateRoleAccount($payload: IamCreateRoleAccountInput!) {
    iamCreateRoleAccount(payload: $payload) {
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreateRolesAccountsMutation,
  IamCreateRolesAccountsMutationVariables
> = gql`
  mutation IamCreateRolesAccounts($payload: [IamCreateRoleAccountInput]!) {
    iamCreateRolesAccounts(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateRoleAccountByIdMutation,
  IamUpdateRoleAccountByIdMutationVariables
> = gql`
  mutation IamUpdateRoleAccountById(
    $payload: IamUpdateRoleAccountByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateRoleAccountById(payload: $payload, constraint: $constraint) {
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateRolesAccountsMutation,
  IamUpdateRolesAccountsMutationVariables
> = gql`
  mutation IamUpdateRolesAccounts(
    $payload: IamUpdateRolesAccountsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateRolesAccounts(payload: $payload, query: $query, constraint: $constraint) {
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteRoleAccountByIdMutation,
  IamDeleteRoleAccountByIdMutationVariables
> = gql`
  mutation IamDeleteRoleAccountById(
    $roleId: ID!
    $accountId: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteRoleAccountById(roleId: $roleId, accountId: $accountId, constraint: $constraint) {
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteRolesAccountsMutation,
  IamDeleteRolesAccountsMutationVariables
> = gql`
  mutation IamDeleteRolesAccounts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamDeleteRolesAccounts(query: $query, constraint: $constraint) {
      ...IamRoleAccountFields
    }
  }
  ${iamRoleAccountFields}
`;
