/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreatePermissionsRolesMutation,
  type IamCreatePermissionsRolesMutationVariables,
  type IamDeletePermissionsRolesMutation,
  type IamDeletePermissionsRolesMutationVariables,
  type IamGetPermissionsRolesQuery,
  type IamGetPermissionsRolesQueryVariables,
  type IamPermissionRoleFieldsFragment,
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

export const insertMutation: TypedDocumentNode<
  IamCreatePermissionsRolesMutation,
  IamCreatePermissionsRolesMutationVariables
> = gql`
  mutation IamCreatePermissionsRoles($payload: [IamCreatePermissionRoleInput]!) {
    iamCreatePermissionsRoles(payload: $payload)
  }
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
