/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsAgentFieldsFragment,
  type ToolsFindAgentByIdQuery,
  type ToolsFindAgentByIdQueryVariables,
  type ToolsFindAgentQuery,
  type ToolsFindAgentQueryVariables,
  type ToolsGetAgentsQuery,
  type ToolsGetAgentsQueryVariables,
  type ToolsGetUsageAgentQuery,
  type ToolsGetUsageAgentQueryVariables,
  type ToolsPaginateAgentsQuery,
  type ToolsPaginateAgentsQueryVariables,
  type ToolsUpdateAgentByIdMutation,
  type ToolsUpdateAgentByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsAgentFields: TypedDocumentNode<ToolsAgentFieldsFragment, unknown> = gql`
  fragment ToolsAgentFields on ToolsAgent {
    rowId
    code
    boundedContext
    threshold
    monthlyTokenLimit
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateAgentsQuery,
  ToolsPaginateAgentsQueryVariables
> = gql`
  query ToolsPaginateAgents($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateAgents(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<ToolsGetAgentsQuery, ToolsGetAgentsQueryVariables> = gql`
  query ToolsGetAgents($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetAgents(query: $query, constraint: $constraint) {
      id
      ...ToolsAgentFields
    }
  }
  ${toolsAgentFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindAgentByIdQuery,
  ToolsFindAgentByIdQueryVariables
> = gql`
  query ToolsFindAgentById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindAgentById(id: $id, constraint: $constraint) {
      id
      ...ToolsAgentFields
    }
  }
  ${toolsAgentFields}
`;

export const findQuery: TypedDocumentNode<ToolsFindAgentQuery, ToolsFindAgentQueryVariables> = gql`
  query ToolsFindAgent($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindAgent(query: $query, constraint: $constraint) {
      id
      ...ToolsAgentFields
    }
  }
  ${toolsAgentFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateAgentByIdMutation,
  ToolsUpdateAgentByIdMutationVariables
> = gql`
  mutation ToolsUpdateAgentById(
    $payload: ToolsUpdateAgentByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateAgentById(payload: $payload, constraint: $constraint) {
      ...ToolsAgentFields
    }
  }
  ${toolsAgentFields}
`;

// Queries additionalApis
export const getUsageAgentQuery: TypedDocumentNode<
  ToolsGetUsageAgentQuery,
  ToolsGetUsageAgentQueryVariables
> = gql`
  query ToolsGetUsageAgent($id: ID!, $from: GraphQLISODateTime!, $to: GraphQLISODateTime!) {
    toolsGetUsageAgent(id: $id, from: $from, to: $to) {
      versions {
        versionId
        version
        runs
        failures
        medianDurationMs
        p95DurationMs
        inputTokens
        outputTokens
      }
      monthTokens
      monthlyTokenLimit
      isLimitReached
    }
  }
`;
