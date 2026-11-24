/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FiscalCreateTaxesPositionsMutation,
  type FiscalCreateTaxesPositionsMutationVariables,
  type FiscalCreateTaxPositionMutation,
  type FiscalCreateTaxPositionMutationVariables,
  type FiscalDeleteTaxesPositionsMutation,
  type FiscalDeleteTaxesPositionsMutationVariables,
  type FiscalDeleteTaxPositionByIdMutation,
  type FiscalDeleteTaxPositionByIdMutationVariables,
  type FiscalFindTaxPositionByIdQuery,
  type FiscalFindTaxPositionByIdQueryVariables,
  type FiscalFindTaxPositionQuery,
  type FiscalFindTaxPositionQueryVariables,
  type FiscalGetTaxesPositionsQuery,
  type FiscalGetTaxesPositionsQueryVariables,
  type FiscalPaginateTaxesPositionsQuery,
  type FiscalPaginateTaxesPositionsQueryVariables,
  type FiscalTaxPositionFieldsFragment,
  type FiscalUpdateTaxesPositionsMutation,
  type FiscalUpdateTaxesPositionsMutationVariables,
  type FiscalUpdateTaxPositionByIdMutation,
  type FiscalUpdateTaxPositionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fiscalTaxPositionFields: TypedDocumentNode<FiscalTaxPositionFieldsFragment, unknown> =
  gql`
    fragment FiscalTaxPositionFields on FiscalTaxPosition {
      tax {
        id
        rowId
        externalId
        code
        name
        percentage
        category
        scope
        isActive
      }
      position {
        id
        rowId
        code
        name
        description
        isActive
      }
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  FiscalPaginateTaxesPositionsQuery,
  FiscalPaginateTaxesPositionsQueryVariables
> = gql`
  query FiscalPaginateTaxesPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fiscalPaginateTaxesPositions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FiscalGetTaxesPositionsQuery,
  FiscalGetTaxesPositionsQueryVariables
> = gql`
  query FiscalGetTaxesPositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fiscalGetTaxesPositions(query: $query, constraint: $constraint) {
      taxId
      positionId
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FiscalFindTaxPositionByIdQuery,
  FiscalFindTaxPositionByIdQueryVariables
> = gql`
  query FiscalFindTaxPositionById($taxId: ID, $positionId: ID, $constraint: QueryStatementInput) {
    object: fiscalFindTaxPositionById(
      taxId: $taxId
      positionId: $positionId
      constraint: $constraint
    ) {
      taxId
      positionId
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;

export const findQuery: TypedDocumentNode<
  FiscalFindTaxPositionQuery,
  FiscalFindTaxPositionQueryVariables
> = gql`
  query FiscalFindTaxPosition($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fiscalFindTaxPosition(query: $query, constraint: $constraint) {
      taxId
      positionId
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;

export const createMutation: TypedDocumentNode<
  FiscalCreateTaxPositionMutation,
  FiscalCreateTaxPositionMutationVariables
> = gql`
  mutation FiscalCreateTaxPosition($payload: FiscalCreateTaxPositionInput!) {
    fiscalCreateTaxPosition(payload: $payload) {
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;

export const insertMutation: TypedDocumentNode<
  FiscalCreateTaxesPositionsMutation,
  FiscalCreateTaxesPositionsMutationVariables
> = gql`
  mutation FiscalCreateTaxesPositions($payload: [FiscalCreateTaxPositionInput]!) {
    fiscalCreateTaxesPositions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  FiscalUpdateTaxPositionByIdMutation,
  FiscalUpdateTaxPositionByIdMutationVariables
> = gql`
  mutation FiscalUpdateTaxPositionById(
    $payload: FiscalUpdateTaxPositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    fiscalUpdateTaxPositionById(payload: $payload, constraint: $constraint) {
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;

export const updateMutation: TypedDocumentNode<
  FiscalUpdateTaxesPositionsMutation,
  FiscalUpdateTaxesPositionsMutationVariables
> = gql`
  mutation FiscalUpdateTaxesPositions(
    $payload: FiscalUpdateTaxesPositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fiscalUpdateTaxesPositions(payload: $payload, query: $query, constraint: $constraint) {
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FiscalDeleteTaxPositionByIdMutation,
  FiscalDeleteTaxPositionByIdMutationVariables
> = gql`
  mutation FiscalDeleteTaxPositionById(
    $taxId: ID!
    $positionId: ID!
    $constraint: QueryStatementInput
  ) {
    fiscalDeleteTaxPositionById(taxId: $taxId, positionId: $positionId, constraint: $constraint) {
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;

export const deleteMutation: TypedDocumentNode<
  FiscalDeleteTaxesPositionsMutation,
  FiscalDeleteTaxesPositionsMutationVariables
> = gql`
  mutation FiscalDeleteTaxesPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fiscalDeleteTaxesPositions(query: $query, constraint: $constraint) {
      ...FiscalTaxPositionFields
    }
  }
  ${fiscalTaxPositionFields}
`;
