/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreatePositionMutation,
  type GapFinderCreatePositionMutationVariables,
  type GapFinderCreatePositionsMutation,
  type GapFinderCreatePositionsMutationVariables,
  type GapFinderDeletePositionByIdMutation,
  type GapFinderDeletePositionByIdMutationVariables,
  type GapFinderDeletePositionsMutation,
  type GapFinderDeletePositionsMutationVariables,
  type GapFinderFindPositionByIdQuery,
  type GapFinderFindPositionByIdQueryVariables,
  type GapFinderFindPositionQuery,
  type GapFinderFindPositionQueryVariables,
  type GapFinderGetPositionsQuery,
  type GapFinderGetPositionsQueryVariables,
  type GapFinderPaginatePositionsQuery,
  type GapFinderPaginatePositionsQueryVariables,
  type GapFinderPositionFieldsFragment,
  type GapFinderUpdatePositionByIdMutation,
  type GapFinderUpdatePositionByIdMutationVariables,
  type GapFinderUpdatePositionsMutation,
  type GapFinderUpdatePositionsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderPositionFields: TypedDocumentNode<GapFinderPositionFieldsFragment, unknown> =
  gql`
    fragment GapFinderPositionFields on GapFinderPosition {
      rowId
      companyId
      company {
        id
        rowId
        ticker
        name
        sector
        industry
        country
        cik
        isin
        fiscalYearEnd
        reportingCurrency
      }
      decisionId
      decision {
        id
        rowId
        outcome
        comment
        discardCategory
        waitKind
        interestPriceLow
        interestPriceHigh
        ownThesis
        killCriteria
        priceAtDecision
        benchmarkSector
        benchmarkMarket
      }
      status
      openedAt
      closedAt
      exitReason
      exitKillCriterion
      realizedPnl
      realizedPnlPct
      benchmarkSectorReturnPct
      benchmarkMarketReturnPct
      alphaVsSectorPct
      alphaVsMarketPct
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginatePositionsQuery,
  GapFinderPaginatePositionsQueryVariables
> = gql`
  query GapFinderPaginatePositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginatePositions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetPositionsQuery,
  GapFinderGetPositionsQueryVariables
> = gql`
  query GapFinderGetPositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetPositions(query: $query, constraint: $constraint) {
      id
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindPositionByIdQuery,
  GapFinderFindPositionByIdQueryVariables
> = gql`
  query GapFinderFindPositionById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindPositionById(id: $id, constraint: $constraint) {
      id
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindPositionQuery,
  GapFinderFindPositionQueryVariables
> = gql`
  query GapFinderFindPosition($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindPosition(query: $query, constraint: $constraint) {
      id
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreatePositionMutation,
  GapFinderCreatePositionMutationVariables
> = gql`
  mutation GapFinderCreatePosition($payload: GapFinderCreatePositionInput!) {
    gapFinderCreatePosition(payload: $payload) {
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreatePositionsMutation,
  GapFinderCreatePositionsMutationVariables
> = gql`
  mutation GapFinderCreatePositions($payload: [GapFinderCreatePositionInput]!) {
    gapFinderCreatePositions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdatePositionByIdMutation,
  GapFinderUpdatePositionByIdMutationVariables
> = gql`
  mutation GapFinderUpdatePositionById(
    $payload: GapFinderUpdatePositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePositionById(payload: $payload, constraint: $constraint) {
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdatePositionsMutation,
  GapFinderUpdatePositionsMutationVariables
> = gql`
  mutation GapFinderUpdatePositions(
    $payload: GapFinderUpdatePositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdatePositions(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeletePositionByIdMutation,
  GapFinderDeletePositionByIdMutationVariables
> = gql`
  mutation GapFinderDeletePositionById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeletePositionById(id: $id, constraint: $constraint) {
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeletePositionsMutation,
  GapFinderDeletePositionsMutationVariables
> = gql`
  mutation GapFinderDeletePositions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    gapFinderDeletePositions(query: $query, constraint: $constraint) {
      ...GapFinderPositionFields
    }
  }
  ${gapFinderPositionFields}
`;
