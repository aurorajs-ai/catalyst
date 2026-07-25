/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderBacktestRunFieldsFragment,
  type GapFinderCreateBacktestRunMutation,
  type GapFinderCreateBacktestRunMutationVariables,
  type GapFinderCreateBacktestRunsMutation,
  type GapFinderCreateBacktestRunsMutationVariables,
  type GapFinderDeleteBacktestRunByIdMutation,
  type GapFinderDeleteBacktestRunByIdMutationVariables,
  type GapFinderDeleteBacktestRunsMutation,
  type GapFinderDeleteBacktestRunsMutationVariables,
  type GapFinderFindBacktestRunByIdQuery,
  type GapFinderFindBacktestRunByIdQueryVariables,
  type GapFinderFindBacktestRunQuery,
  type GapFinderFindBacktestRunQueryVariables,
  type GapFinderGetBacktestRunsQuery,
  type GapFinderGetBacktestRunsQueryVariables,
  type GapFinderPaginateBacktestRunsQuery,
  type GapFinderPaginateBacktestRunsQueryVariables,
  type GapFinderUpdateBacktestRunByIdMutation,
  type GapFinderUpdateBacktestRunByIdMutationVariables,
  type GapFinderUpdateBacktestRunsMutation,
  type GapFinderUpdateBacktestRunsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderBacktestRunFields: TypedDocumentNode<
  GapFinderBacktestRunFieldsFragment,
  unknown
> = gql`
  fragment GapFinderBacktestRunFields on GapFinderBacktestRun {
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
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateBacktestRunsQuery,
  GapFinderPaginateBacktestRunsQueryVariables
> = gql`
  query GapFinderPaginateBacktestRuns(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateBacktestRuns(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetBacktestRunsQuery,
  GapFinderGetBacktestRunsQueryVariables
> = gql`
  query GapFinderGetBacktestRuns($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetBacktestRuns(query: $query, constraint: $constraint) {
      id
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindBacktestRunByIdQuery,
  GapFinderFindBacktestRunByIdQueryVariables
> = gql`
  query GapFinderFindBacktestRunById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestRunById(id: $id, constraint: $constraint) {
      id
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindBacktestRunQuery,
  GapFinderFindBacktestRunQueryVariables
> = gql`
  query GapFinderFindBacktestRun($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindBacktestRun(query: $query, constraint: $constraint) {
      id
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateBacktestRunMutation,
  GapFinderCreateBacktestRunMutationVariables
> = gql`
  mutation GapFinderCreateBacktestRun($payload: GapFinderCreateBacktestRunInput!) {
    gapFinderCreateBacktestRun(payload: $payload) {
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateBacktestRunsMutation,
  GapFinderCreateBacktestRunsMutationVariables
> = gql`
  mutation GapFinderCreateBacktestRuns($payload: [GapFinderCreateBacktestRunInput]!) {
    gapFinderCreateBacktestRuns(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateBacktestRunByIdMutation,
  GapFinderUpdateBacktestRunByIdMutationVariables
> = gql`
  mutation GapFinderUpdateBacktestRunById(
    $payload: GapFinderUpdateBacktestRunByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateBacktestRunById(payload: $payload, constraint: $constraint) {
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateBacktestRunsMutation,
  GapFinderUpdateBacktestRunsMutationVariables
> = gql`
  mutation GapFinderUpdateBacktestRuns(
    $payload: GapFinderUpdateBacktestRunsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateBacktestRuns(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteBacktestRunByIdMutation,
  GapFinderDeleteBacktestRunByIdMutationVariables
> = gql`
  mutation GapFinderDeleteBacktestRunById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteBacktestRunById(id: $id, constraint: $constraint) {
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteBacktestRunsMutation,
  GapFinderDeleteBacktestRunsMutationVariables
> = gql`
  mutation GapFinderDeleteBacktestRuns(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteBacktestRuns(query: $query, constraint: $constraint) {
      ...GapFinderBacktestRunFields
    }
  }
  ${gapFinderBacktestRunFields}
`;
