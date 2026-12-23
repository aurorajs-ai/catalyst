/**
 * Documents of the agent detail screen: its major versions, versions, activations, test cases,
 * batteries and corrections. Those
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
  type ToolsDeleteAgentCaseForManagerMutation,
  type ToolsDeleteAgentCaseForManagerMutationVariables,
  type ToolsDeleteDraftAgentVersionForManagerMutation,
  type ToolsDeleteDraftAgentVersionForManagerMutationVariables,
  type ToolsExportAgentVersionForManagerQuery,
  type ToolsExportAgentVersionForManagerQueryVariables,
  type ToolsFindAgentCaseForManagerQuery,
  type ToolsFindAgentCaseForManagerQueryVariables,
  type ToolsGetAgentActivationsForManagerQuery,
  type ToolsGetAgentActivationsForManagerQueryVariables,
  type ToolsGetAgentBatteryComparisonForManagerQuery,
  type ToolsGetAgentBatteryComparisonForManagerQueryVariables,
  type ToolsGetAgentBatteryResultsForManagerQuery,
  type ToolsGetAgentBatteryResultsForManagerQueryVariables,
  type ToolsGetAgentBatteryRunsForManagerQuery,
  type ToolsGetAgentBatteryRunsForManagerQueryVariables,
  type ToolsGetAgentCaseExpectationsForManagerQuery,
  type ToolsGetAgentCaseExpectationsForManagerQueryVariables,
  type ToolsGetAgentCasesForManagerQuery,
  type ToolsGetAgentCasesForManagerQueryVariables,
  type ToolsGetAgentCorrectionsForManagerQuery,
  type ToolsGetAgentCorrectionsForManagerQueryVariables,
  type ToolsGetAgentMajorsForManagerQuery,
  type ToolsGetAgentMajorsForManagerQueryVariables,
  type ToolsGetAgentVersionsForManagerQuery,
  type ToolsGetAgentVersionsForManagerQueryVariables,
  type ToolsImportAgentVersionForManagerMutation,
  type ToolsImportAgentVersionForManagerMutationVariables,
  type ToolsLoadAgentCasesForManagerMutation,
  type ToolsLoadAgentCasesForManagerMutationVariables,
  type ToolsReviewAgentCorrectionForManagerMutation,
  type ToolsReviewAgentCorrectionForManagerMutationVariables,
  type ToolsStartAgentBatteryRunForManagerMutation,
  type ToolsStartAgentBatteryRunForManagerMutationVariables,
  type ToolsUpdateDraftAgentVersionForManagerMutation,
  type ToolsUpdateDraftAgentVersionForManagerMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

const agentMajorFields = gql`
  fragment ToolsAgentMajorForManagerFields on ToolsAgentMajor {
    id
    number
    inputDefinition
    comparators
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

export const getAgentCasesQuery: TypedDocumentNode<
  ToolsGetAgentCasesForManagerQuery,
  ToolsGetAgentCasesForManagerQueryVariables
> = gql`
  query ToolsGetAgentCasesForManager($query: QueryStatementInput) {
    toolsGetAgentCases(query: $query) {
      id
      name
      runId
      createdAt
    }
  }
`;

export const findAgentCaseQuery: TypedDocumentNode<
  ToolsFindAgentCaseForManagerQuery,
  ToolsFindAgentCaseForManagerQueryVariables
> = gql`
  query ToolsFindAgentCaseForManager($id: ID) {
    toolsFindAgentCaseById(id: $id) {
      id
      input
      startingData
      expectedValues
    }
  }
`;

export const deleteAgentCaseMutation: TypedDocumentNode<
  ToolsDeleteAgentCaseForManagerMutation,
  ToolsDeleteAgentCaseForManagerMutationVariables
> = gql`
  mutation ToolsDeleteAgentCaseForManager($id: ID!) {
    toolsDeleteAgentCaseById(id: $id) {
      id
    }
  }
`;

export const loadAgentCasesMutation: TypedDocumentNode<
  ToolsLoadAgentCasesForManagerMutation,
  ToolsLoadAgentCasesForManagerMutationVariables
> = gql`
  mutation ToolsLoadAgentCasesForManager($payload: ToolsLoadAgentCaseInput!) {
    toolsLoadAgentCase(payload: $payload)
  }
`;

export const getAgentCaseExpectationsQuery: TypedDocumentNode<
  ToolsGetAgentCaseExpectationsForManagerQuery,
  ToolsGetAgentCaseExpectationsForManagerQueryVariables
> = gql`
  query ToolsGetAgentCaseExpectationsForManager($query: QueryStatementInput) {
    toolsGetAgentCases(query: $query) {
      id
      name
      expectedValues
    }
  }
`;

export const getAgentBatteryRunsQuery: TypedDocumentNode<
  ToolsGetAgentBatteryRunsForManagerQuery,
  ToolsGetAgentBatteryRunsForManagerQueryVariables
> = gql`
  query ToolsGetAgentBatteryRunsForManager($query: QueryStatementInput) {
    toolsGetAgentBatteryRuns(query: $query) {
      id
      candidateVersionId
      activeVersionId
      repetitions
      status
      hasPassed
      accountUsername
      createdAt
    }
  }
`;

export const startAgentBatteryRunMutation: TypedDocumentNode<
  ToolsStartAgentBatteryRunForManagerMutation,
  ToolsStartAgentBatteryRunForManagerMutationVariables
> = gql`
  mutation ToolsStartAgentBatteryRunForManager($payload: ToolsStartAgentBatteryRunInput!) {
    toolsStartAgentBatteryRun(payload: $payload)
  }
`;

export const getAgentBatteryComparisonQuery: TypedDocumentNode<
  ToolsGetAgentBatteryComparisonForManagerQuery,
  ToolsGetAgentBatteryComparisonForManagerQueryVariables
> = gql`
  query ToolsGetAgentBatteryComparisonForManager($id: ID!) {
    toolsGetComparisonAgentBatteryResult(id: $id) {
      comparedCases
      errorCaseIds
      differingCases {
        agentCaseId
        fields
      }
      fields {
        field
        cases
        candidateHits
        activeHits
        difference
        isWorse
        isUnstable
      }
      versions {
        versionId
        inputTokens
        outputTokens
      }
    }
  }
`;

export const getAgentBatteryResultsQuery: TypedDocumentNode<
  ToolsGetAgentBatteryResultsForManagerQuery,
  ToolsGetAgentBatteryResultsForManagerQueryVariables
> = gql`
  query ToolsGetAgentBatteryResultsForManager($query: QueryStatementInput) {
    toolsGetAgentBatteryResults(query: $query) {
      id
      agentCaseId
      versionId
      repetition
      output
      durationMs
      error
    }
  }
`;

export const getAgentCorrectionsQuery: TypedDocumentNode<
  ToolsGetAgentCorrectionsForManagerQuery,
  ToolsGetAgentCorrectionsForManagerQueryVariables
> = gql`
  query ToolsGetAgentCorrectionsForManager($query: QueryStatementInput) {
    toolsGetAgentCorrections(query: $query) {
      id
      runId
      fieldPath
      answeredValue
      finalValue
      status
      createdAt
    }
  }
`;

export const reviewAgentCorrectionMutation: TypedDocumentNode<
  ToolsReviewAgentCorrectionForManagerMutation,
  ToolsReviewAgentCorrectionForManagerMutationVariables
> = gql`
  mutation ToolsReviewAgentCorrectionForManager($payload: ToolsReviewAgentCorrectionInput!) {
    toolsReviewAgentCorrection(payload: $payload)
  }
`;
