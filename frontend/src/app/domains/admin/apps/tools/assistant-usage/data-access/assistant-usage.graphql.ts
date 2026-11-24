/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsAskAssistantAssistantUsageMutation,
  type ToolsAskAssistantAssistantUsageMutationVariables,
  type ToolsAssistantUsageFieldsFragment,
  type ToolsFindAssistantUsageByIdQuery,
  type ToolsFindAssistantUsageByIdQueryVariables,
  type ToolsFindAssistantUsageQuery,
  type ToolsFindAssistantUsageQueryVariables,
  type ToolsGetAssistantStatusAssistantUsageQuery,
  type ToolsGetAssistantStatusAssistantUsageQueryVariables,
  type ToolsGetAssistantUsagesQuery,
  type ToolsGetAssistantUsagesQueryVariables,
  type ToolsPaginateAssistantUsagesQuery,
  type ToolsPaginateAssistantUsagesQueryVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsAssistantUsageFields: TypedDocumentNode<
  ToolsAssistantUsageFieldsFragment,
  unknown
> = gql`
  fragment ToolsAssistantUsageFields on ToolsAssistantUsage {
    rowId
    accountId
    accountUsername
    period
    inputTokens
    outputTokens
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateAssistantUsagesQuery,
  ToolsPaginateAssistantUsagesQueryVariables
> = gql`
  query ToolsPaginateAssistantUsages(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateAssistantUsages(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetAssistantUsagesQuery,
  ToolsGetAssistantUsagesQueryVariables
> = gql`
  query ToolsGetAssistantUsages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetAssistantUsages(query: $query, constraint: $constraint) {
      id
      ...ToolsAssistantUsageFields
    }
  }
  ${toolsAssistantUsageFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindAssistantUsageByIdQuery,
  ToolsFindAssistantUsageByIdQueryVariables
> = gql`
  query ToolsFindAssistantUsageById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindAssistantUsageById(id: $id, constraint: $constraint) {
      id
      ...ToolsAssistantUsageFields
    }
  }
  ${toolsAssistantUsageFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindAssistantUsageQuery,
  ToolsFindAssistantUsageQueryVariables
> = gql`
  query ToolsFindAssistantUsage($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindAssistantUsage(query: $query, constraint: $constraint) {
      id
      ...ToolsAssistantUsageFields
    }
  }
  ${toolsAssistantUsageFields}
`;

// Queries additionalApis
export const getAssistantStatusAssistantUsageQuery: TypedDocumentNode<
  ToolsGetAssistantStatusAssistantUsageQuery,
  ToolsGetAssistantStatusAssistantUsageQueryVariables
> = gql`
  query ToolsGetAssistantStatusAssistantUsage {
    toolsGetAssistantStatusAssistantUsage {
      isAvailable
      isPushToTalkEnabled
      isHandsFreeEnabled
    }
  }
`;
// Mutation additionalApis
export const askAssistantAssistantUsageMutation: TypedDocumentNode<
  ToolsAskAssistantAssistantUsageMutation,
  ToolsAskAssistantAssistantUsageMutationVariables
> = gql`
  mutation ToolsAskAssistantAssistantUsage($payload: ToolsAskAssistantInput!) {
    toolsAskAssistantAssistantUsage(payload: $payload) {
      turnId
      answer
      coverage
      citations {
        sectionId
        chapterId
        title
      }
      actions {
        actionId
        label
        route
        kind
        tourId
        detailMode
        prefill {
          field
          value
        }
      }
      formWrites {
        field
        value
      }
      focusField
    }
  }
`;
