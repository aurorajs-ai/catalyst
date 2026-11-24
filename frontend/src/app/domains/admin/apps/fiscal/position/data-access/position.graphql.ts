/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/position.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FiscalCreatePositionMutation,
  type FiscalCreatePositionMutationVariables,
  type FiscalDeletePositionByIdMutation,
  type FiscalDeletePositionByIdMutationVariables,
  type FiscalDeletePositionsMutation,
  type FiscalDeletePositionsMutationVariables,
  type FiscalFindPositionByIdQuery,
  type FiscalFindPositionByIdQueryVariables,
  type FiscalFindPositionQuery,
  type FiscalFindPositionQueryVariables,
  type FiscalGetPositionsQuery,
  type FiscalGetPositionsQueryVariables,
  type FiscalPaginatePositionsQuery,
  type FiscalPaginatePositionsQueryVariables,
  type FiscalPositionFieldsFragment,
  type FiscalUpdatePositionByIdMutation,
  type FiscalUpdatePositionByIdMutationVariables,
  type FiscalUpdatePositionsMutation,
  type FiscalUpdatePositionsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fiscalPositionFields: TypedDocumentNode<FiscalPositionFieldsFragment, unknown> = gql`
  fragment FiscalPositionFields on FiscalPosition {
    rowId
    code
    name
    description
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  FiscalPaginatePositionsQuery,
  FiscalPaginatePositionsQueryVariables
> = gql`
  query FiscalPaginatePositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: fiscalPaginatePositions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FiscalGetPositionsQuery,
  FiscalGetPositionsQueryVariables
> = gql`
  query FiscalGetPositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fiscalGetPositions(query: $query, constraint: $constraint) {
      id
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FiscalFindPositionByIdQuery,
  FiscalFindPositionByIdQueryVariables
> = gql`
  query FiscalFindPositionById($id: ID, $constraint: QueryStatementInput) {
    object: fiscalFindPositionById(id: $id, constraint: $constraint) {
      id
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;

export const findQuery: TypedDocumentNode<
  FiscalFindPositionQuery,
  FiscalFindPositionQueryVariables
> = gql`
  query FiscalFindPosition($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fiscalFindPosition(query: $query, constraint: $constraint) {
      id
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;

export const createMutation: TypedDocumentNode<
  FiscalCreatePositionMutation,
  FiscalCreatePositionMutationVariables
> = gql`
  mutation FiscalCreatePosition($payload: FiscalCreatePositionInput!) {
    fiscalCreatePosition(payload: $payload) {
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  FiscalUpdatePositionByIdMutation,
  FiscalUpdatePositionByIdMutationVariables
> = gql`
  mutation FiscalUpdatePositionById(
    $payload: FiscalUpdatePositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    fiscalUpdatePositionById(payload: $payload, constraint: $constraint) {
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;

export const updateMutation: TypedDocumentNode<
  FiscalUpdatePositionsMutation,
  FiscalUpdatePositionsMutationVariables
> = gql`
  mutation FiscalUpdatePositions(
    $payload: FiscalUpdatePositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fiscalUpdatePositions(payload: $payload, query: $query, constraint: $constraint) {
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FiscalDeletePositionByIdMutation,
  FiscalDeletePositionByIdMutationVariables
> = gql`
  mutation FiscalDeletePositionById($id: ID!, $constraint: QueryStatementInput) {
    fiscalDeletePositionById(id: $id, constraint: $constraint) {
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;

export const deleteMutation: TypedDocumentNode<
  FiscalDeletePositionsMutation,
  FiscalDeletePositionsMutationVariables
> = gql`
  mutation FiscalDeletePositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    fiscalDeletePositions(query: $query, constraint: $constraint) {
      ...FiscalPositionFields
    }
  }
  ${fiscalPositionFields}
`;
