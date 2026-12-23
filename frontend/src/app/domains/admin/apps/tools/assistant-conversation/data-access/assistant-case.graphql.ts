import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateAssistantCaseForConversationsMutation,
  type ToolsCreateAssistantCaseForConversationsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const createAssistantCaseMutation: TypedDocumentNode<
  ToolsCreateAssistantCaseForConversationsMutation,
  ToolsCreateAssistantCaseForConversationsMutationVariables
> = gql`
  mutation ToolsCreateAssistantCaseForConversations($payload: ToolsCreateAssistantCaseInput!) {
    toolsCreateAssistantCaseAssistantConversation(payload: $payload)
  }
`;
