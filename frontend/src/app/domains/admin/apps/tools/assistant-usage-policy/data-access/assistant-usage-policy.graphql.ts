/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsAssistantUsagePolicyFieldsFragment,
  type ToolsCreateAssistantUsagePoliciesMutation,
  type ToolsCreateAssistantUsagePoliciesMutationVariables,
  type ToolsCreateAssistantUsagePolicyMutation,
  type ToolsCreateAssistantUsagePolicyMutationVariables,
  type ToolsDeleteAssistantUsagePoliciesMutation,
  type ToolsDeleteAssistantUsagePoliciesMutationVariables,
  type ToolsDeleteAssistantUsagePolicyByIdMutation,
  type ToolsDeleteAssistantUsagePolicyByIdMutationVariables,
  type ToolsFindAssistantUsagePolicyByIdQuery,
  type ToolsFindAssistantUsagePolicyByIdQueryVariables,
  type ToolsFindAssistantUsagePolicyQuery,
  type ToolsFindAssistantUsagePolicyQueryVariables,
  type ToolsGetAssistantUsagePoliciesQuery,
  type ToolsGetAssistantUsagePoliciesQueryVariables,
  type ToolsPaginateAssistantUsagePoliciesQuery,
  type ToolsPaginateAssistantUsagePoliciesQueryVariables,
  type ToolsUpdateAssistantUsagePoliciesMutation,
  type ToolsUpdateAssistantUsagePoliciesMutationVariables,
  type ToolsUpdateAssistantUsagePolicyByIdMutation,
  type ToolsUpdateAssistantUsagePolicyByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsAssistantUsagePolicyFields: TypedDocumentNode<
  ToolsAssistantUsagePolicyFieldsFragment,
  unknown
> = gql`
  fragment ToolsAssistantUsagePolicyFields on ToolsAssistantUsagePolicy {
    rowId
    roleId
    role {
      id
      rowId
      name
      code
      defaultRedirection
      hasHiddenVerticalNavigation
      isMaster
    }
    monthlyTokenLimit
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateAssistantUsagePoliciesQuery,
  ToolsPaginateAssistantUsagePoliciesQueryVariables
> = gql`
  query ToolsPaginateAssistantUsagePolicies(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateAssistantUsagePolicies(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetAssistantUsagePoliciesQuery,
  ToolsGetAssistantUsagePoliciesQueryVariables
> = gql`
  query ToolsGetAssistantUsagePolicies(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetAssistantUsagePolicies(query: $query, constraint: $constraint) {
      id
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindAssistantUsagePolicyByIdQuery,
  ToolsFindAssistantUsagePolicyByIdQueryVariables
> = gql`
  query ToolsFindAssistantUsagePolicyById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindAssistantUsagePolicyById(id: $id, constraint: $constraint) {
      id
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindAssistantUsagePolicyQuery,
  ToolsFindAssistantUsagePolicyQueryVariables
> = gql`
  query ToolsFindAssistantUsagePolicy(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindAssistantUsagePolicy(query: $query, constraint: $constraint) {
      id
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateAssistantUsagePolicyMutation,
  ToolsCreateAssistantUsagePolicyMutationVariables
> = gql`
  mutation ToolsCreateAssistantUsagePolicy($payload: ToolsCreateAssistantUsagePolicyInput!) {
    toolsCreateAssistantUsagePolicy(payload: $payload) {
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;

export const insertMutation: TypedDocumentNode<
  ToolsCreateAssistantUsagePoliciesMutation,
  ToolsCreateAssistantUsagePoliciesMutationVariables
> = gql`
  mutation ToolsCreateAssistantUsagePolicies($payload: [ToolsCreateAssistantUsagePolicyInput]!) {
    toolsCreateAssistantUsagePolicies(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateAssistantUsagePolicyByIdMutation,
  ToolsUpdateAssistantUsagePolicyByIdMutationVariables
> = gql`
  mutation ToolsUpdateAssistantUsagePolicyById(
    $payload: ToolsUpdateAssistantUsagePolicyByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateAssistantUsagePolicyById(payload: $payload, constraint: $constraint) {
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;

export const updateMutation: TypedDocumentNode<
  ToolsUpdateAssistantUsagePoliciesMutation,
  ToolsUpdateAssistantUsagePoliciesMutationVariables
> = gql`
  mutation ToolsUpdateAssistantUsagePolicies(
    $payload: ToolsUpdateAssistantUsagePoliciesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateAssistantUsagePolicies(payload: $payload, query: $query, constraint: $constraint) {
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteAssistantUsagePolicyByIdMutation,
  ToolsDeleteAssistantUsagePolicyByIdMutationVariables
> = gql`
  mutation ToolsDeleteAssistantUsagePolicyById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteAssistantUsagePolicyById(id: $id, constraint: $constraint) {
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteAssistantUsagePoliciesMutation,
  ToolsDeleteAssistantUsagePoliciesMutationVariables
> = gql`
  mutation ToolsDeleteAssistantUsagePolicies(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteAssistantUsagePolicies(query: $query, constraint: $constraint) {
      ...ToolsAssistantUsagePolicyFields
    }
  }
  ${toolsAssistantUsagePolicyFields}
`;
