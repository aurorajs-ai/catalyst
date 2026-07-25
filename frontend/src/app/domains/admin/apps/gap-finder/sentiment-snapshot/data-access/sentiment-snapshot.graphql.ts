/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateSentimentSnapshotMutation,
  type GapFinderCreateSentimentSnapshotMutationVariables,
  type GapFinderDeleteSentimentSnapshotByIdMutation,
  type GapFinderDeleteSentimentSnapshotByIdMutationVariables,
  type GapFinderDeleteSentimentSnapshotsMutation,
  type GapFinderDeleteSentimentSnapshotsMutationVariables,
  type GapFinderFindSentimentSnapshotByIdQuery,
  type GapFinderFindSentimentSnapshotByIdQueryVariables,
  type GapFinderFindSentimentSnapshotQuery,
  type GapFinderFindSentimentSnapshotQueryVariables,
  type GapFinderGetSentimentSnapshotsQuery,
  type GapFinderGetSentimentSnapshotsQueryVariables,
  type GapFinderPaginateSentimentSnapshotsQuery,
  type GapFinderPaginateSentimentSnapshotsQueryVariables,
  type GapFinderSentimentSnapshotFieldsFragment,
  type GapFinderUpdateSentimentSnapshotByIdMutation,
  type GapFinderUpdateSentimentSnapshotByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderSentimentSnapshotFields: TypedDocumentNode<
  GapFinderSentimentSnapshotFieldsFragment,
  unknown
> = gql`
  fragment GapFinderSentimentSnapshotFields on GapFinderSentimentSnapshot {
    rowId
    scope
    scopeKey
    snapshotDate
    vix
    vixTermRatio
    putCall
    aaiiSpread
    hySpread
    breadthPctAbove200Ma
    relStrength3M
    etfFlows1M
    newsSentiment
    socialBullRatio
    mentionVolume
    shortInterestPct
    daysToCover
    ivRank
    revisionRatio
    insiderNetBuys
    compositeScore
    percentile1Y
    raw
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateSentimentSnapshotsQuery,
  GapFinderPaginateSentimentSnapshotsQueryVariables
> = gql`
  query GapFinderPaginateSentimentSnapshots(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateSentimentSnapshots(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetSentimentSnapshotsQuery,
  GapFinderGetSentimentSnapshotsQueryVariables
> = gql`
  query GapFinderGetSentimentSnapshots(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetSentimentSnapshots(query: $query, constraint: $constraint) {
      id
      ...GapFinderSentimentSnapshotFields
    }
  }
  ${gapFinderSentimentSnapshotFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindSentimentSnapshotByIdQuery,
  GapFinderFindSentimentSnapshotByIdQueryVariables
> = gql`
  query GapFinderFindSentimentSnapshotById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindSentimentSnapshotById(id: $id, constraint: $constraint) {
      id
      ...GapFinderSentimentSnapshotFields
    }
  }
  ${gapFinderSentimentSnapshotFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindSentimentSnapshotQuery,
  GapFinderFindSentimentSnapshotQueryVariables
> = gql`
  query GapFinderFindSentimentSnapshot(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindSentimentSnapshot(query: $query, constraint: $constraint) {
      id
      ...GapFinderSentimentSnapshotFields
    }
  }
  ${gapFinderSentimentSnapshotFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateSentimentSnapshotMutation,
  GapFinderCreateSentimentSnapshotMutationVariables
> = gql`
  mutation GapFinderCreateSentimentSnapshot($payload: GapFinderCreateSentimentSnapshotInput!) {
    gapFinderCreateSentimentSnapshot(payload: $payload) {
      ...GapFinderSentimentSnapshotFields
    }
  }
  ${gapFinderSentimentSnapshotFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateSentimentSnapshotByIdMutation,
  GapFinderUpdateSentimentSnapshotByIdMutationVariables
> = gql`
  mutation GapFinderUpdateSentimentSnapshotById(
    $payload: GapFinderUpdateSentimentSnapshotByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateSentimentSnapshotById(payload: $payload, constraint: $constraint) {
      ...GapFinderSentimentSnapshotFields
    }
  }
  ${gapFinderSentimentSnapshotFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteSentimentSnapshotByIdMutation,
  GapFinderDeleteSentimentSnapshotByIdMutationVariables
> = gql`
  mutation GapFinderDeleteSentimentSnapshotById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteSentimentSnapshotById(id: $id, constraint: $constraint) {
      ...GapFinderSentimentSnapshotFields
    }
  }
  ${gapFinderSentimentSnapshotFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteSentimentSnapshotsMutation,
  GapFinderDeleteSentimentSnapshotsMutationVariables
> = gql`
  mutation GapFinderDeleteSentimentSnapshots(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteSentimentSnapshots(query: $query, constraint: $constraint) {
      ...GapFinderSentimentSnapshotFields
    }
  }
  ${gapFinderSentimentSnapshotFields}
`;
