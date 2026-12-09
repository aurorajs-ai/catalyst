/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateRoleMutation,
  type IamCreateRoleMutationVariables,
  type IamDeleteRoleByIdMutation,
  type IamDeleteRoleByIdMutationVariables,
  type IamFindRoleByIdQuery,
  type IamFindRoleByIdQueryVariables,
  type IamPaginateRolesQuery,
  type IamPaginateRolesQueryVariables,
  type IamRoleFieldsFragment,
  type IamUpdateRoleByIdMutation,
  type IamUpdateRoleByIdMutationVariables,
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
