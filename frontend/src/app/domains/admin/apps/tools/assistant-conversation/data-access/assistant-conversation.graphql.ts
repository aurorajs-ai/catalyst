/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-conversation.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsAssistantConversationFieldsFragment,
  type ToolsFindAssistantConversationByIdQuery,
  type ToolsFindAssistantConversationByIdQueryVariables,
  type ToolsFindAssistantConversationQuery,
  type ToolsFindAssistantConversationQueryVariables,
  type ToolsGetAssistantConversationsQuery,
  type ToolsGetAssistantConversationsQueryVariables,
  type ToolsPaginateAssistantConversationsQuery,
  type ToolsPaginateAssistantConversationsQueryVariables,
  type ToolsRateAssistantAnswerAssistantConversationMutation,
  type ToolsRateAssistantAnswerAssistantConversationMutationVariables,
  type ToolsReportAssistantActionAssistantConversationMutation,
  type ToolsReportAssistantActionAssistantConversationMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsAssistantConversationFields: TypedDocumentNode<
  ToolsAssistantConversationFieldsFragment,
  unknown
> = gql`
  fragment ToolsAssistantConversationFields on ToolsAssistantConversation {
    rowId
    accountId
    conversationId
    lang
    question
    answer
    coverage
    sentSectionIds
    citedSectionIds
    inputTokens
    outputTokens
    offeredActionIds
    openedActionId
    isTourCompleted
    feedback
    feedbackReason
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateAssistantConversationsQuery,
  ToolsPaginateAssistantConversationsQueryVariables
> = gql`
  query ToolsPaginateAssistantConversations(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateAssistantConversations(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetAssistantConversationsQuery,
  ToolsGetAssistantConversationsQueryVariables
> = gql`
  query ToolsGetAssistantConversations(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetAssistantConversations(query: $query, constraint: $constraint) {
      id
      ...ToolsAssistantConversationFields
    }
  }
  ${toolsAssistantConversationFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindAssistantConversationByIdQuery,
  ToolsFindAssistantConversationByIdQueryVariables
> = gql`
  query ToolsFindAssistantConversationById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindAssistantConversationById(id: $id, constraint: $constraint) {
      id
      ...ToolsAssistantConversationFields
    }
  }
  ${toolsAssistantConversationFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindAssistantConversationQuery,
  ToolsFindAssistantConversationQueryVariables
> = gql`
  query ToolsFindAssistantConversation(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindAssistantConversation(query: $query, constraint: $constraint) {
      id
      ...ToolsAssistantConversationFields
    }
  }
  ${toolsAssistantConversationFields}
`;

// Mutation additionalApis
export const rateAssistantAnswerAssistantConversationMutation: TypedDocumentNode<
  ToolsRateAssistantAnswerAssistantConversationMutation,
  ToolsRateAssistantAnswerAssistantConversationMutationVariables
> = gql`
  mutation ToolsRateAssistantAnswerAssistantConversation(
    $payload: ToolsUpdateAssistantConversationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsRateAssistantAnswerAssistantConversation(payload: $payload, constraint: $constraint)
  }
`;
export const reportAssistantActionAssistantConversationMutation: TypedDocumentNode<
  ToolsReportAssistantActionAssistantConversationMutation,
  ToolsReportAssistantActionAssistantConversationMutationVariables
> = gql`
  mutation ToolsReportAssistantActionAssistantConversation(
    $payload: ToolsUpdateAssistantConversationByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsReportAssistantActionAssistantConversation(payload: $payload, constraint: $constraint)
  }
`;
