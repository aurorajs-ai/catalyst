/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateTenantMutation,
  type IamCreateTenantMutationVariables,
  type IamCreateTenantsMutation,
  type IamCreateTenantsMutationVariables,
  type IamDeleteTenantByIdMutation,
  type IamDeleteTenantByIdMutationVariables,
  type IamDeleteTenantsMutation,
  type IamDeleteTenantsMutationVariables,
  type IamFindTenantByIdQuery,
  type IamFindTenantByIdQueryVariables,
  type IamFindTenantQuery,
  type IamFindTenantQueryVariables,
  type IamGetTenantsQuery,
  type IamGetTenantsQueryVariables,
  type IamGetWithTenantConstraintTenantsQuery,
  type IamGetWithTenantConstraintTenantsQueryVariables,
  type IamPaginateTenantsQuery,
  type IamPaginateTenantsQueryVariables,
  type IamPaginateWithTenantConstraintTenantsQuery,
  type IamPaginateWithTenantConstraintTenantsQueryVariables,
  type IamTenantFieldsFragment,
  type IamUpdateTenantByIdMutation,
  type IamUpdateTenantByIdMutationVariables,
  type IamUpdateTenantsMutation,
  type IamUpdateTenantsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamTenantFields: TypedDocumentNode<IamTenantFieldsFragment, unknown> = gql`
  fragment IamTenantFields on IamTenant {
    rowId
    parentId
    parent {
      id
      rowId
      name
      code
      logo
      isActive
      meta
      managedBy
    }
    name
    code
    logo
    isActive
    meta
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
      managedBy
    }
    managedBy
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateTenantsQuery,
  IamPaginateTenantsQueryVariables
> = gql`
  query IamPaginateTenants($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateTenants(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<IamGetTenantsQuery, IamGetTenantsQueryVariables> = gql`
  query IamGetTenants($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetTenants(query: $query, constraint: $constraint) {
      id
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindTenantByIdQuery,
  IamFindTenantByIdQueryVariables
> = gql`
  query IamFindTenantById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindTenantById(id: $id, constraint: $constraint) {
      id
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;

export const findQuery: TypedDocumentNode<IamFindTenantQuery, IamFindTenantQueryVariables> = gql`
  query IamFindTenant($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindTenant(query: $query, constraint: $constraint) {
      id
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateTenantMutation,
  IamCreateTenantMutationVariables
> = gql`
  mutation IamCreateTenant($payload: IamCreateTenantInput!) {
    iamCreateTenant(payload: $payload) {
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreateTenantsMutation,
  IamCreateTenantsMutationVariables
> = gql`
  mutation IamCreateTenants($payload: [IamCreateTenantInput]!) {
    iamCreateTenants(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateTenantByIdMutation,
  IamUpdateTenantByIdMutationVariables
> = gql`
  mutation IamUpdateTenantById(
    $payload: IamUpdateTenantByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateTenantById(payload: $payload, constraint: $constraint) {
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateTenantsMutation,
  IamUpdateTenantsMutationVariables
> = gql`
  mutation IamUpdateTenants(
    $payload: IamUpdateTenantsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateTenants(payload: $payload, query: $query, constraint: $constraint) {
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteTenantByIdMutation,
  IamDeleteTenantByIdMutationVariables
> = gql`
  mutation IamDeleteTenantById($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteTenantById(id: $id, constraint: $constraint) {
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteTenantsMutation,
  IamDeleteTenantsMutationVariables
> = gql`
  mutation IamDeleteTenants($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamDeleteTenants(query: $query, constraint: $constraint) {
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;
// Queries additionalApis
export const getWithTenantConstraintTenantsQuery: TypedDocumentNode<
  IamGetWithTenantConstraintTenantsQuery,
  IamGetWithTenantConstraintTenantsQueryVariables
> = gql`
  query IamGetWithTenantConstraintTenants(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamGetWithTenantConstraintTenants(query: $query, constraint: $constraint) {
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;
export const paginateWithTenantConstraintTenantsQuery: TypedDocumentNode<
  IamPaginateWithTenantConstraintTenantsQuery,
  IamPaginateWithTenantConstraintTenantsQueryVariables
> = gql`
  query IamPaginateWithTenantConstraintTenants(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamPaginateWithTenantConstraintTenants(query: $query, constraint: $constraint) {
      ...IamTenantFields
    }
  }
  ${iamTenantFields}
`;
