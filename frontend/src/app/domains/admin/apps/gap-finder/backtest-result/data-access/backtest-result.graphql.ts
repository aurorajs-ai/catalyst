/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderBacktestResultFieldsFragment,
  type GapFinderCreateBacktestResultMutation,
  type GapFinderCreateBacktestResultMutationVariables,
  type GapFinderDeleteBacktestResultByIdMutation,
  type GapFinderDeleteBacktestResultByIdMutationVariables,
  type GapFinderDeleteBacktestResultsMutation,
  type GapFinderDeleteBacktestResultsMutationVariables,
  type GapFinderFindBacktestResultByIdQuery,
  type GapFinderFindBacktestResultByIdQueryVariables,
  type GapFinderFindBacktestResultQuery,
  type GapFinderFindBacktestResultQueryVariables,
  type GapFinderGetBacktestResultsQuery,
  type GapFinderGetBacktestResultsQueryVariables,
  type GapFinderPaginateBacktestResultsQuery,
  type GapFinderPaginateBacktestResultsQueryVariables,
  type GapFinderUpdateBacktestResultByIdMutation,
  type GapFinderUpdateBacktestResultByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderBacktestResultFields: TypedDocumentNode<
  GapFinderBacktestResultFieldsFragment,
  unknown
> = gql`
  fragment GapFinderBacktestResultFields on GapFinderBacktestResult {
    rowId
    backtestRunId
    backtestRun {
      id
      rowId
      engineVersion
      universe
      periodStart
      periodEnd
      rebalance
      params
      status
      currentStep
      error
      startedAt
      finishedAt
    }
    asOf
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
    verdict
    compositeScore
    fwdReturn6M
    fwdReturn12M
    fwdReturn24M
    sectorReturn12M
    marketReturn12M
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateBacktestResultsQuery,
  GapFinderPaginateBacktestResultsQueryVariables
> = gql`
  query GapFinderPaginateBacktestResults(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateBacktestResults(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetBacktestResultsQuery,
  GapFinderGetBacktestResultsQueryVariables
> = gql`
  query GapFinderGetBacktestResults($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetBacktestResults(query: $query, constraint: $constraint) {
      id
      ...GapFinderBacktestResultFields
    }
  }
  ${gapFinderBacktestResultFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindBacktestResultByIdQuery,
  GapFinderFindBacktestResultByIdQueryVariables
> = gql`
  query GapFinderFindBacktestResultById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestResultById(id: $id, constraint: $constraint) {
      id
      ...GapFinderBacktestResultFields
    }
  }
  ${gapFinderBacktestResultFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindBacktestResultQuery,
  GapFinderFindBacktestResultQueryVariables
> = gql`
  query GapFinderFindBacktestResult($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestResult(query: $query, constraint: $constraint) {
      id
      ...GapFinderBacktestResultFields
    }
  }
  ${gapFinderBacktestResultFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateBacktestResultMutation,
  GapFinderCreateBacktestResultMutationVariables
> = gql`
  mutation GapFinderCreateBacktestResult($payload: GapFinderCreateBacktestResultInput!) {
    gapFinderCreateBacktestResult(payload: $payload) {
      ...GapFinderBacktestResultFields
    }
  }
  ${gapFinderBacktestResultFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateBacktestResultByIdMutation,
  GapFinderUpdateBacktestResultByIdMutationVariables
> = gql`
  mutation GapFinderUpdateBacktestResultById(
    $payload: GapFinderUpdateBacktestResultByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateBacktestResultById(payload: $payload, constraint: $constraint) {
      ...GapFinderBacktestResultFields
    }
  }
  ${gapFinderBacktestResultFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteBacktestResultByIdMutation,
  GapFinderDeleteBacktestResultByIdMutationVariables
> = gql`
  mutation GapFinderDeleteBacktestResultById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteBacktestResultById(id: $id, constraint: $constraint) {
      ...GapFinderBacktestResultFields
    }
  }
  ${gapFinderBacktestResultFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteBacktestResultsMutation,
  GapFinderDeleteBacktestResultsMutationVariables
> = gql`
  mutation GapFinderDeleteBacktestResults(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteBacktestResults(query: $query, constraint: $constraint) {
      ...GapFinderBacktestResultFields
    }
  }
  ${gapFinderBacktestResultFields}
`;
