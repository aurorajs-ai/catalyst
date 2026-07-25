/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreatePermissionMutation,
  type IamCreatePermissionMutationVariables,
  type IamCreatePermissionsMutation,
  type IamCreatePermissionsMutationVariables,
  type IamDeletePermissionByIdMutation,
  type IamDeletePermissionByIdMutationVariables,
  type IamDeletePermissionsMutation,
  type IamDeletePermissionsMutationVariables,
  type IamFindPermissionByIdQuery,
  type IamFindPermissionByIdQueryVariables,
  type IamFindPermissionQuery,
  type IamFindPermissionQueryVariables,
  type IamGetPermissionsQuery,
  type IamGetPermissionsQueryVariables,
  type IamPaginatePermissionsQuery,
  type IamPaginatePermissionsQueryVariables,
  type IamPermissionFieldsFragment,
  type IamUpdatePermissionByIdMutation,
  type IamUpdatePermissionByIdMutationVariables,
  type IamUpdatePermissionsMutation,
  type IamUpdatePermissionsMutationVariables,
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

export const getQuery: TypedDocumentNode<IamGetPermissionsQuery, IamGetPermissionsQueryVariables> =
  gql`
    query IamGetPermissions($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: iamGetPermissions(query: $query, constraint: $constraint) {
        id
        ...IamPermissionFields
      }
    }
    ${iamPermissionFields}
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

export const findQuery: TypedDocumentNode<IamFindPermissionQuery, IamFindPermissionQueryVariables> =
  gql`
    query IamFindPermission($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: iamFindPermission(query: $query, constraint: $constraint) {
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

export const insertMutation: TypedDocumentNode<
  IamCreatePermissionsMutation,
  IamCreatePermissionsMutationVariables
> = gql`
  mutation IamCreatePermissions($payload: [IamCreatePermissionInput]!) {
    iamCreatePermissions(payload: $payload)
  }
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

export const updateMutation: TypedDocumentNode<
  IamUpdatePermissionsMutation,
  IamUpdatePermissionsMutationVariables
> = gql`
  mutation IamUpdatePermissions(
    $payload: IamUpdatePermissionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdatePermissions(payload: $payload, query: $query, constraint: $constraint) {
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

export const deleteMutation: TypedDocumentNode<
  IamDeletePermissionsMutation,
  IamDeletePermissionsMutationVariables
> = gql`
  mutation IamDeletePermissions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamDeletePermissions(query: $query, constraint: $constraint) {
      ...IamPermissionFields
    }
  }
  ${iamPermissionFields}
`;
