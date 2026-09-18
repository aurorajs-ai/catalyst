/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateRoleMutation,
  type IamCreateRoleMutationVariables,
  type IamCreateRolesMutation,
  type IamCreateRolesMutationVariables,
  type IamDeleteRoleByIdMutation,
  type IamDeleteRoleByIdMutationVariables,
  type IamDeleteRolesMutation,
  type IamDeleteRolesMutationVariables,
  type IamFindRoleByIdQuery,
  type IamFindRoleByIdQueryVariables,
  type IamFindRoleQuery,
  type IamFindRoleQueryVariables,
  type IamGetRolesQuery,
  type IamGetRolesQueryVariables,
  type IamInheritPermissionsRoleRoleMutation,
  type IamInheritPermissionsRoleRoleMutationVariables,
  type IamPaginateRolesQuery,
  type IamPaginateRolesQueryVariables,
  type IamRoleFieldsFragment,
  type IamUpdateRoleByIdMutation,
  type IamUpdateRoleByIdMutationVariables,
  type IamUpdateRolesMutation,
  type IamUpdateRolesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamRoleFields: TypedDocumentNode<IamRoleFieldsFragment, unknown> = gql`
  fragment IamRoleFields on IamRole {
    rowId
    name
    code
    defaultRedirection
    hasHiddenVerticalNavigation
    isMaster
    permissions {
      id
      rowId
      name
    }
    accounts {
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
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateRolesQuery,
  IamPaginateRolesQueryVariables
> = gql`
  query IamPaginateRoles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateRoles(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<IamGetRolesQuery, IamGetRolesQueryVariables> = gql`
  query IamGetRoles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetRoles(query: $query, constraint: $constraint) {
      id
      ...IamRoleFields
    }
  }
  ${iamRoleFields}
`;

export const findByIdQuery: TypedDocumentNode<IamFindRoleByIdQuery, IamFindRoleByIdQueryVariables> =
  gql`
    query IamFindRoleById($id: ID, $constraint: QueryStatementInput) {
      object: iamFindRoleById(id: $id, constraint: $constraint) {
        id
        ...IamRoleFields
      }
    }
    ${iamRoleFields}
  `;

export const findQuery: TypedDocumentNode<IamFindRoleQuery, IamFindRoleQueryVariables> = gql`
  query IamFindRole($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindRole(query: $query, constraint: $constraint) {
      id
      ...IamRoleFields
    }
  }
  ${iamRoleFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateRoleMutation,
  IamCreateRoleMutationVariables
> = gql`
  mutation IamCreateRole($payload: IamCreateRoleInput!) {
    iamCreateRole(payload: $payload) {
      ...IamRoleFields
    }
  }
  ${iamRoleFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreateRolesMutation,
  IamCreateRolesMutationVariables
> = gql`
  mutation IamCreateRoles($payload: [IamCreateRoleInput]!) {
    iamCreateRoles(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateRoleByIdMutation,
  IamUpdateRoleByIdMutationVariables
> = gql`
  mutation IamUpdateRoleById($payload: IamUpdateRoleByIdInput!, $constraint: QueryStatementInput) {
    iamUpdateRoleById(payload: $payload, constraint: $constraint) {
      ...IamRoleFields
    }
  }
  ${iamRoleFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateRolesMutation,
  IamUpdateRolesMutationVariables
> = gql`
  mutation IamUpdateRoles(
    $payload: IamUpdateRolesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateRoles(payload: $payload, query: $query, constraint: $constraint) {
      ...IamRoleFields
    }
  }
  ${iamRoleFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteRoleByIdMutation,
  IamDeleteRoleByIdMutationVariables
> = gql`
  mutation IamDeleteRoleById($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteRoleById(id: $id, constraint: $constraint) {
      ...IamRoleFields
    }
  }
  ${iamRoleFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteRolesMutation,
  IamDeleteRolesMutationVariables
> = gql`
  mutation IamDeleteRoles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamDeleteRoles(query: $query, constraint: $constraint) {
      ...IamRoleFields
    }
  }
  ${iamRoleFields}
`;
// Mutation additionalApis
export const inheritPermissionsRoleRoleMutation: TypedDocumentNode<
  IamInheritPermissionsRoleRoleMutation,
  IamInheritPermissionsRoleRoleMutationVariables
> = gql`
  mutation IamInheritPermissionsRoleRole(
    $payload: IamUpdateRoleByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamInheritPermissionsRoleRole(payload: $payload, constraint: $constraint)
  }
`;
