/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderAiTaskConfigFieldsFragment,
  type GapFinderCreateAiTaskConfigMutation,
  type GapFinderCreateAiTaskConfigMutationVariables,
  type GapFinderCreateAiTaskConfigsMutation,
  type GapFinderCreateAiTaskConfigsMutationVariables,
  type GapFinderDeleteAiTaskConfigByIdMutation,
  type GapFinderDeleteAiTaskConfigByIdMutationVariables,
  type GapFinderDeleteAiTaskConfigsMutation,
  type GapFinderDeleteAiTaskConfigsMutationVariables,
  type GapFinderFindAiTaskConfigByIdQuery,
  type GapFinderFindAiTaskConfigByIdQueryVariables,
  type GapFinderFindAiTaskConfigQuery,
  type GapFinderFindAiTaskConfigQueryVariables,
  type GapFinderGetAiTaskConfigsQuery,
  type GapFinderGetAiTaskConfigsQueryVariables,
  type GapFinderPaginateAiTaskConfigsQuery,
  type GapFinderPaginateAiTaskConfigsQueryVariables,
  type GapFinderUpdateAiTaskConfigByIdMutation,
  type GapFinderUpdateAiTaskConfigByIdMutationVariables,
  type GapFinderUpdateAiTaskConfigsMutation,
  type GapFinderUpdateAiTaskConfigsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderAiTaskConfigFields: TypedDocumentNode<
  GapFinderAiTaskConfigFieldsFragment,
  unknown
> = gql`
  fragment GapFinderAiTaskConfigFields on GapFinderAiTaskConfig {
    rowId
    task
    provider
    model
    params
    fallback
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateAiTaskConfigsQuery,
  GapFinderPaginateAiTaskConfigsQueryVariables
> = gql`
  query GapFinderPaginateAiTaskConfigs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateAiTaskConfigs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetAiTaskConfigsQuery,
  GapFinderGetAiTaskConfigsQueryVariables
> = gql`
  query GapFinderGetAiTaskConfigs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetAiTaskConfigs(query: $query, constraint: $constraint) {
      id
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindAiTaskConfigByIdQuery,
  GapFinderFindAiTaskConfigByIdQueryVariables
> = gql`
  query GapFinderFindAiTaskConfigById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAiTaskConfigById(id: $id, constraint: $constraint) {
      id
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindAiTaskConfigQuery,
  GapFinderFindAiTaskConfigQueryVariables
> = gql`
  query GapFinderFindAiTaskConfig($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindAiTaskConfig(query: $query, constraint: $constraint) {
      id
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateAiTaskConfigMutation,
  GapFinderCreateAiTaskConfigMutationVariables
> = gql`
  mutation GapFinderCreateAiTaskConfig($payload: GapFinderCreateAiTaskConfigInput!) {
    gapFinderCreateAiTaskConfig(payload: $payload) {
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateAiTaskConfigsMutation,
  GapFinderCreateAiTaskConfigsMutationVariables
> = gql`
  mutation GapFinderCreateAiTaskConfigs($payload: [GapFinderCreateAiTaskConfigInput]!) {
    gapFinderCreateAiTaskConfigs(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateAiTaskConfigByIdMutation,
  GapFinderUpdateAiTaskConfigByIdMutationVariables
> = gql`
  mutation GapFinderUpdateAiTaskConfigById(
    $payload: GapFinderUpdateAiTaskConfigByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiTaskConfigById(payload: $payload, constraint: $constraint) {
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateAiTaskConfigsMutation,
  GapFinderUpdateAiTaskConfigsMutationVariables
> = gql`
  mutation GapFinderUpdateAiTaskConfigs(
    $payload: GapFinderUpdateAiTaskConfigsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiTaskConfigs(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteAiTaskConfigByIdMutation,
  GapFinderDeleteAiTaskConfigByIdMutationVariables
> = gql`
  mutation GapFinderDeleteAiTaskConfigById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteAiTaskConfigById(id: $id, constraint: $constraint) {
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteAiTaskConfigsMutation,
  GapFinderDeleteAiTaskConfigsMutationVariables
> = gql`
  mutation GapFinderDeleteAiTaskConfigs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAiTaskConfigs(query: $query, constraint: $constraint) {
      ...GapFinderAiTaskConfigFields
    }
  }
  ${gapFinderAiTaskConfigFields}
`;
