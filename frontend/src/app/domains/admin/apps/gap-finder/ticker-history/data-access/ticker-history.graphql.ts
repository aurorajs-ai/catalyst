/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateTickerHistoriesMutation,
  type GapFinderCreateTickerHistoriesMutationVariables,
  type GapFinderCreateTickerHistoryMutation,
  type GapFinderCreateTickerHistoryMutationVariables,
  type GapFinderDeleteTickerHistoriesMutation,
  type GapFinderDeleteTickerHistoriesMutationVariables,
  type GapFinderDeleteTickerHistoryByIdMutation,
  type GapFinderDeleteTickerHistoryByIdMutationVariables,
  type GapFinderFindTickerHistoryByIdQuery,
  type GapFinderFindTickerHistoryByIdQueryVariables,
  type GapFinderFindTickerHistoryQuery,
  type GapFinderFindTickerHistoryQueryVariables,
  type GapFinderGetTickerHistoriesQuery,
  type GapFinderGetTickerHistoriesQueryVariables,
  type GapFinderPaginateTickerHistoriesQuery,
  type GapFinderPaginateTickerHistoriesQueryVariables,
  type GapFinderTickerHistoryFieldsFragment,
  type GapFinderUpdateTickerHistoriesMutation,
  type GapFinderUpdateTickerHistoriesMutationVariables,
  type GapFinderUpdateTickerHistoryByIdMutation,
  type GapFinderUpdateTickerHistoryByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderTickerHistoryFields: TypedDocumentNode<
  GapFinderTickerHistoryFieldsFragment,
  unknown
> = gql`
  fragment GapFinderTickerHistoryFields on GapFinderTickerHistory {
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
    ticker
    validFrom
    validTo
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateTickerHistoriesQuery,
  GapFinderPaginateTickerHistoriesQueryVariables
> = gql`
  query GapFinderPaginateTickerHistories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateTickerHistories(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetTickerHistoriesQuery,
  GapFinderGetTickerHistoriesQueryVariables
> = gql`
  query GapFinderGetTickerHistories($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetTickerHistories(query: $query, constraint: $constraint) {
      id
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindTickerHistoryByIdQuery,
  GapFinderFindTickerHistoryByIdQueryVariables
> = gql`
  query GapFinderFindTickerHistoryById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindTickerHistoryById(id: $id, constraint: $constraint) {
      id
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindTickerHistoryQuery,
  GapFinderFindTickerHistoryQueryVariables
> = gql`
  query GapFinderFindTickerHistory($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindTickerHistory(query: $query, constraint: $constraint) {
      id
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateTickerHistoryMutation,
  GapFinderCreateTickerHistoryMutationVariables
> = gql`
  mutation GapFinderCreateTickerHistory($payload: GapFinderCreateTickerHistoryInput!) {
    gapFinderCreateTickerHistory(payload: $payload) {
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateTickerHistoriesMutation,
  GapFinderCreateTickerHistoriesMutationVariables
> = gql`
  mutation GapFinderCreateTickerHistories($payload: [GapFinderCreateTickerHistoryInput]!) {
    gapFinderCreateTickerHistories(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateTickerHistoryByIdMutation,
  GapFinderUpdateTickerHistoryByIdMutationVariables
> = gql`
  mutation GapFinderUpdateTickerHistoryById(
    $payload: GapFinderUpdateTickerHistoryByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateTickerHistoryById(payload: $payload, constraint: $constraint) {
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateTickerHistoriesMutation,
  GapFinderUpdateTickerHistoriesMutationVariables
> = gql`
  mutation GapFinderUpdateTickerHistories(
    $payload: GapFinderUpdateTickerHistoriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateTickerHistories(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteTickerHistoryByIdMutation,
  GapFinderDeleteTickerHistoryByIdMutationVariables
> = gql`
  mutation GapFinderDeleteTickerHistoryById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteTickerHistoryById(id: $id, constraint: $constraint) {
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteTickerHistoriesMutation,
  GapFinderDeleteTickerHistoriesMutationVariables
> = gql`
  mutation GapFinderDeleteTickerHistories(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteTickerHistories(query: $query, constraint: $constraint) {
      ...GapFinderTickerHistoryFields
    }
  }
  ${gapFinderTickerHistoryFields}
`;
