/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderAiUsageFieldsFragment,
  type GapFinderCreateAiUsageMutation,
  type GapFinderCreateAiUsageMutationVariables,
  type GapFinderDeleteAiUsageByIdMutation,
  type GapFinderDeleteAiUsageByIdMutationVariables,
  type GapFinderDeleteAiUsagesMutation,
  type GapFinderDeleteAiUsagesMutationVariables,
  type GapFinderFindAiUsageByIdQuery,
  type GapFinderFindAiUsageByIdQueryVariables,
  type GapFinderFindAiUsageQuery,
  type GapFinderFindAiUsageQueryVariables,
  type GapFinderGetAiUsagesQuery,
  type GapFinderGetAiUsagesQueryVariables,
  type GapFinderPaginateAiUsagesQuery,
  type GapFinderPaginateAiUsagesQueryVariables,
  type GapFinderUpdateAiUsageByIdMutation,
  type GapFinderUpdateAiUsageByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderAiUsageFields: TypedDocumentNode<GapFinderAiUsageFieldsFragment, unknown> =
  gql`
    fragment GapFinderAiUsageFields on GapFinderAiUsage {
      rowId
      calledAt
      provider
      model
      task
      inputTokens
      outputTokens
      cachedTokens
      costUsd
      studyRunId
      studyRun {
        id
        rowId
        ticker
        origin
        note
        status
        currentStep
        error
        startedAt
        finishedAt
      }
      promptVersion
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateAiUsagesQuery,
  GapFinderPaginateAiUsagesQueryVariables
> = gql`
  query GapFinderPaginateAiUsages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateAiUsages(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetAiUsagesQuery,
  GapFinderGetAiUsagesQueryVariables
> = gql`
  query GapFinderGetAiUsages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetAiUsages(query: $query, constraint: $constraint) {
      id
      ...GapFinderAiUsageFields
    }
  }
  ${gapFinderAiUsageFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindAiUsageByIdQuery,
  GapFinderFindAiUsageByIdQueryVariables
> = gql`
  query GapFinderFindAiUsageById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAiUsageById(id: $id, constraint: $constraint) {
      id
      ...GapFinderAiUsageFields
    }
  }
  ${gapFinderAiUsageFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindAiUsageQuery,
  GapFinderFindAiUsageQueryVariables
> = gql`
  query GapFinderFindAiUsage($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindAiUsage(query: $query, constraint: $constraint) {
      id
      ...GapFinderAiUsageFields
    }
  }
  ${gapFinderAiUsageFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateAiUsageMutation,
  GapFinderCreateAiUsageMutationVariables
> = gql`
  mutation GapFinderCreateAiUsage($payload: GapFinderCreateAiUsageInput!) {
    gapFinderCreateAiUsage(payload: $payload) {
      ...GapFinderAiUsageFields
    }
  }
  ${gapFinderAiUsageFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateAiUsageByIdMutation,
  GapFinderUpdateAiUsageByIdMutationVariables
> = gql`
  mutation GapFinderUpdateAiUsageById(
    $payload: GapFinderUpdateAiUsageByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiUsageById(payload: $payload, constraint: $constraint) {
      ...GapFinderAiUsageFields
    }
  }
  ${gapFinderAiUsageFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteAiUsageByIdMutation,
  GapFinderDeleteAiUsageByIdMutationVariables
> = gql`
  mutation GapFinderDeleteAiUsageById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteAiUsageById(id: $id, constraint: $constraint) {
      ...GapFinderAiUsageFields
    }
  }
  ${gapFinderAiUsageFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteAiUsagesMutation,
  GapFinderDeleteAiUsagesMutationVariables
> = gql`
  mutation GapFinderDeleteAiUsages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    gapFinderDeleteAiUsages(query: $query, constraint: $constraint) {
      ...GapFinderAiUsageFields
    }
  }
  ${gapFinderAiUsageFields}
`;
