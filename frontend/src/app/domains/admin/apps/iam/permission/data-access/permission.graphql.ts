/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreatePermissionMutation,
  type IamCreatePermissionMutationVariables,
  type IamDeletePermissionByIdMutation,
  type IamDeletePermissionByIdMutationVariables,
  type IamFindPermissionByIdQuery,
  type IamFindPermissionByIdQueryVariables,
  type IamPaginatePermissionsQuery,
  type IamPaginatePermissionsQueryVariables,
  type IamPermissionFieldsFragment,
  type IamUpdatePermissionByIdMutation,
  type IamUpdatePermissionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamPermissionFields: TypedDocumentNode<IamPermissionFieldsFragment, unknown> = gql`
  fragment IamPermissionFields on IamPermission {
    rowId
    name
    boundedContextId
    boundedContext {
      id
      rowId
      name
      root
      sort
      isActive
    }
    roles {
      id
      rowId
      name
      code
      defaultRedirection
      hasHiddenVerticalNavigation
      isMaster
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginatePermissionsQuery,
  IamPaginatePermissionsQueryVariables
> = gql`
  query IamPaginatePermissions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginatePermissions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindPermissionByIdQuery,
  IamFindPermissionByIdQueryVariables
> = gql`
  query IamFindPermissionById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindPermissionById(id: $id, constraint: $constraint) {
      id
      ...IamPermissionFields
    }
  }
  ${iamPermissionFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreatePermissionMutation,
  IamCreatePermissionMutationVariables
> = gql`
  mutation IamCreatePermission($payload: IamCreatePermissionInput!) {
    iamCreatePermission(payload: $payload) {
      ...IamPermissionFields
    }
  }
  ${iamPermissionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdatePermissionByIdMutation,
  IamUpdatePermissionByIdMutationVariables
> = gql`
  mutation IamUpdatePermissionById(
    $payload: IamUpdatePermissionByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdatePermissionById(payload: $payload, constraint: $constraint) {
      ...IamPermissionFields
    }
  }
  ${iamPermissionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeletePermissionByIdMutation,
  IamDeletePermissionByIdMutationVariables
> = gql`
  mutation IamDeletePermissionById($id: ID!, $constraint: QueryStatementInput) {
    iamDeletePermissionById(id: $id, constraint: $constraint) {
      ...IamPermissionFields
    }
  }
  ${iamPermissionFields}
`;
