/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateTenantMutation,
  type IamCreateTenantMutationVariables,
  type IamDeleteTenantByIdMutation,
  type IamDeleteTenantByIdMutationVariables,
  type IamFindTenantByIdQuery,
  type IamFindTenantByIdQueryVariables,
  type IamGetTenantsQuery,
  type IamGetTenantsQueryVariables,
  type IamPaginateTenantsQuery,
  type IamPaginateTenantsQueryVariables,
  type IamTenantFieldsFragment,
  type IamUpdateTenantByIdMutation,
  type IamUpdateTenantByIdMutationVariables,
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
