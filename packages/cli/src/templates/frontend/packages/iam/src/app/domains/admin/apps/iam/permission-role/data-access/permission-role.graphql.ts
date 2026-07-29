/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreatePermissionRoleMutation,
  type IamCreatePermissionRoleMutationVariables,
  type IamCreatePermissionsRolesMutation,
  type IamCreatePermissionsRolesMutationVariables,
  type IamDeletePermissionRoleByIdMutation,
  type IamDeletePermissionRoleByIdMutationVariables,
  type IamDeletePermissionsRolesMutation,
  type IamDeletePermissionsRolesMutationVariables,
  type IamFindPermissionRoleByIdQuery,
  type IamFindPermissionRoleByIdQueryVariables,
  type IamFindPermissionRoleQuery,
  type IamFindPermissionRoleQueryVariables,
  type IamGetPermissionsRolesQuery,
  type IamGetPermissionsRolesQueryVariables,
  type IamPaginatePermissionsRolesQuery,
  type IamPaginatePermissionsRolesQueryVariables,
  type IamPermissionRoleFieldsFragment,
  type IamUpdatePermissionRoleByIdMutation,
  type IamUpdatePermissionRoleByIdMutationVariables,
  type IamUpdatePermissionsRolesMutation,
  type IamUpdatePermissionsRolesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamPermissionRoleFields: TypedDocumentNode<IamPermissionRoleFieldsFragment, unknown> =
  gql`
    fragment IamPermissionRoleFields on IamPermissionRole {
      permission {
        id
        rowId
        name
      }
      role {
        id
        rowId
        name
        code
        defaultRedirection
        hasHiddenVerticalNavigation
        isMaster
      }
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginatePermissionsRolesQuery,
  IamPaginatePermissionsRolesQueryVariables
> = gql`
  query IamPaginatePermissionsRoles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginatePermissionsRoles(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  IamGetPermissionsRolesQuery,
  IamGetPermissionsRolesQueryVariables
> = gql`
  query IamGetPermissionsRoles($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetPermissionsRoles(query: $query, constraint: $constraint) {
      permissionId
      roleId
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindPermissionRoleByIdQuery,
  IamFindPermissionRoleByIdQueryVariables
> = gql`
  query IamFindPermissionRoleById(
    $permissionId: ID
    $roleId: ID
    $constraint: QueryStatementInput
  ) {
    object: iamFindPermissionRoleById(
      permissionId: $permissionId
      roleId: $roleId
      constraint: $constraint
    ) {
      permissionId
      roleId
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;

export const findQuery: TypedDocumentNode<
  IamFindPermissionRoleQuery,
  IamFindPermissionRoleQueryVariables
> = gql`
  query IamFindPermissionRole($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindPermissionRole(query: $query, constraint: $constraint) {
      permissionId
      roleId
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreatePermissionRoleMutation,
  IamCreatePermissionRoleMutationVariables
> = gql`
  mutation IamCreatePermissionRole($payload: IamCreatePermissionRoleInput!) {
    iamCreatePermissionRole(payload: $payload) {
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreatePermissionsRolesMutation,
  IamCreatePermissionsRolesMutationVariables
> = gql`
  mutation IamCreatePermissionsRoles($payload: [IamCreatePermissionRoleInput]!) {
    iamCreatePermissionsRoles(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdatePermissionRoleByIdMutation,
  IamUpdatePermissionRoleByIdMutationVariables
> = gql`
  mutation IamUpdatePermissionRoleById(
    $payload: IamUpdatePermissionRoleByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdatePermissionRoleById(payload: $payload, constraint: $constraint) {
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdatePermissionsRolesMutation,
  IamUpdatePermissionsRolesMutationVariables
> = gql`
  mutation IamUpdatePermissionsRoles(
    $payload: IamUpdatePermissionsRolesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdatePermissionsRoles(payload: $payload, query: $query, constraint: $constraint) {
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeletePermissionRoleByIdMutation,
  IamDeletePermissionRoleByIdMutationVariables
> = gql`
  mutation IamDeletePermissionRoleById(
    $permissionId: ID!
    $roleId: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeletePermissionRoleById(
      permissionId: $permissionId
      roleId: $roleId
      constraint: $constraint
    ) {
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeletePermissionsRolesMutation,
  IamDeletePermissionsRolesMutationVariables
> = gql`
  mutation IamDeletePermissionsRoles(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeletePermissionsRoles(query: $query, constraint: $constraint) {
      ...IamPermissionRoleFields
    }
  }
  ${iamPermissionRoleFields}
`;
