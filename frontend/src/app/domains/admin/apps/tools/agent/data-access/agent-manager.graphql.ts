/**
 * Documents of the agent detail screen: its major versions, versions and activations. Those
 * modules have no screen of their own, so they are not generated.
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsActivateAgentVersionForManagerMutation,
  type ToolsActivateAgentVersionForManagerMutationVariables,
  type ToolsCheckStateAgentMajorForManagerMutation,
  type ToolsCheckStateAgentMajorForManagerMutationVariables,
  type ToolsCreateDraftAgentVersionForManagerMutation,
  type ToolsCreateDraftAgentVersionForManagerMutationVariables,
  type ToolsDeleteDraftAgentVersionForManagerMutation,
  type ToolsDeleteDraftAgentVersionForManagerMutationVariables,
  type ToolsExportAgentVersionForManagerQuery,
  type ToolsExportAgentVersionForManagerQueryVariables,
  type ToolsGetAgentActivationsForManagerQuery,
  type ToolsGetAgentActivationsForManagerQueryVariables,
  type ToolsGetAgentMajorsForManagerQuery,
  type ToolsGetAgentMajorsForManagerQueryVariables,
  type ToolsGetAgentVersionsForManagerQuery,
  type ToolsGetAgentVersionsForManagerQueryVariables,
  type ToolsImportAgentVersionForManagerMutation,
  type ToolsImportAgentVersionForManagerMutationVariables,
  type ToolsUpdateDraftAgentVersionForManagerMutation,
  type ToolsUpdateDraftAgentVersionForManagerMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

const agentMajorFields = gql`
  fragment ToolsAgentMajorForManagerFields on ToolsAgentMajor {
    id
    number
    inputDefinition
    state
    stateMessage
    checkedAt
    modelRetiresAt
    modelWarning
  }
`;

const agentVersionFields = gql`
  fragment ToolsAgentVersionForManagerFields on ToolsAgentVersion {
    id
    majorId
    minor
    status
    provider
    model
    effort
    maxTokens
    systemPrompt
    messageTemplate
    descriptions
    updatedAt
  }
`;

export const getAgentMajorsQuery: TypedDocumentNode<
  ToolsGetAgentMajorsForManagerQuery,
  ToolsGetAgentMajorsForManagerQueryVariables
> = gql`
  query ToolsGetAgentMajorsForManager($query: QueryStatementInput) {
    toolsGetAgentMajors(query: $query) {
      ...ToolsAgentMajorForManagerFields
    }
  }
  ${agentMajorFields}
`;

export const checkStateAgentMajorMutation: TypedDocumentNode<
  ToolsCheckStateAgentMajorForManagerMutation,
  ToolsCheckStateAgentMajorForManagerMutationVariables
> = gql`
  mutation ToolsCheckStateAgentMajorForManager($id: ID!) {
    toolsCheckStateAgentMajor(id: $id) {
      ...ToolsAgentMajorForManagerFields
    }
  }
  ${agentMajorFields}
`;

export const getAgentVersionsQuery: TypedDocumentNode<
  ToolsGetAgentVersionsForManagerQuery,
  ToolsGetAgentVersionsForManagerQueryVariables
> = gql`
  query ToolsGetAgentVersionsForManager($query: QueryStatementInput) {
    toolsGetAgentVersions(query: $query) {
      ...ToolsAgentVersionForManagerFields
    }
  }
  ${agentVersionFields}
`;

export const createDraftAgentVersionMutation: TypedDocumentNode<
  ToolsCreateDraftAgentVersionForManagerMutation,
  ToolsCreateDraftAgentVersionForManagerMutationVariables
> = gql`
  mutation ToolsCreateDraftAgentVersionForManager($payload: ToolsCreateDraftAgentVersionInput!) {
    toolsCreateDraftAgentVersion(payload: $payload) {
      ...ToolsAgentVersionForManagerFields
    }
  }
  ${agentVersionFields}
`;

export const updateDraftAgentVersionMutation: TypedDocumentNode<
  ToolsUpdateDraftAgentVersionForManagerMutation,
  ToolsUpdateDraftAgentVersionForManagerMutationVariables
> = gql`
  mutation ToolsUpdateDraftAgentVersionForManager($payload: ToolsUpdateDraftAgentVersionInput!) {
    toolsUpdateDraftAgentVersion(payload: $payload)
  }
`;

export const activateAgentVersionMutation: TypedDocumentNode<
  ToolsActivateAgentVersionForManagerMutation,
  ToolsActivateAgentVersionForManagerMutationVariables
> = gql`
  mutation ToolsActivateAgentVersionForManager($payload: ToolsActivateAgentVersionInput!) {
    toolsActivateAgentVersion(payload: $payload)
  }
`;

export const deleteDraftAgentVersionMutation: TypedDocumentNode<
  ToolsDeleteDraftAgentVersionForManagerMutation,
  ToolsDeleteDraftAgentVersionForManagerMutationVariables
> = gql`
  mutation ToolsDeleteDraftAgentVersionForManager($id: ID!) {
    toolsDeleteDraftAgentVersion(id: $id)
  }
`;

export const exportAgentVersionQuery: TypedDocumentNode<
  ToolsExportAgentVersionForManagerQuery,
  ToolsExportAgentVersionForManagerQueryVariables
> = gql`
  query ToolsExportAgentVersionForManager($id: ID!) {
    toolsExportAgentVersion(id: $id) {
      fileName
      content
    }
  }
`;

export const importAgentVersionMutation: TypedDocumentNode<
  ToolsImportAgentVersionForManagerMutation,
  ToolsImportAgentVersionForManagerMutationVariables
> = gql`
  mutation ToolsImportAgentVersionForManager($payload: ToolsImportAgentVersionInput!) {
    toolsImportAgentVersion(payload: $payload) {
      ...ToolsAgentVersionForManagerFields
    }
  }
  ${agentVersionFields}
`;

export const getAgentActivationsQuery: TypedDocumentNode<
  ToolsGetAgentActivationsForManagerQuery,
  ToolsGetAgentActivationsForManagerQueryVariables
> = gql`
  query ToolsGetAgentActivationsForManager($query: QueryStatementInput) {
    toolsGetAgentActivations(query: $query) {
      id
      accountUsername
      reason
      createdAt
      version {
        minor
        major {
          number
        }
      }
      previousVersion {
        minor
        major {
          number
        }
      }
      batteryRun {
        id
        createdAt
      }
    }
  }
`;
