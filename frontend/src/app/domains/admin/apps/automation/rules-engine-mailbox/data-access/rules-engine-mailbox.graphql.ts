/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-mailbox.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateRulesEngineMailboxesMutation,
  type AutomationCreateRulesEngineMailboxesMutationVariables,
  type AutomationCreateRulesEngineMailboxMutation,
  type AutomationCreateRulesEngineMailboxMutationVariables,
  type AutomationDeleteRulesEngineMailboxByIdMutation,
  type AutomationDeleteRulesEngineMailboxByIdMutationVariables,
  type AutomationDeleteRulesEngineMailboxesMutation,
  type AutomationDeleteRulesEngineMailboxesMutationVariables,
  type AutomationFindRulesEngineMailboxByIdQuery,
  type AutomationFindRulesEngineMailboxByIdQueryVariables,
  type AutomationFindRulesEngineMailboxQuery,
  type AutomationFindRulesEngineMailboxQueryVariables,
  type AutomationGetRulesEngineMailboxesQuery,
  type AutomationGetRulesEngineMailboxesQueryVariables,
  type AutomationPaginateRulesEngineMailboxesQuery,
  type AutomationPaginateRulesEngineMailboxesQueryVariables,
  type AutomationRulesEngineMailboxFieldsFragment,
  type AutomationUpdateRulesEngineMailboxByIdMutation,
  type AutomationUpdateRulesEngineMailboxByIdMutationVariables,
  type AutomationUpdateRulesEngineMailboxesMutation,
  type AutomationUpdateRulesEngineMailboxesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineMailboxFields: TypedDocumentNode<
  AutomationRulesEngineMailboxFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineMailboxFields on AutomationRulesEngineMailbox {
    rowId
    name
    email
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineMailboxesQuery,
  AutomationPaginateRulesEngineMailboxesQueryVariables
> = gql`
  query AutomationPaginateRulesEngineMailboxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineMailboxes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineMailboxesQuery,
  AutomationGetRulesEngineMailboxesQueryVariables
> = gql`
  query AutomationGetRulesEngineMailboxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineMailboxes(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineMailboxByIdQuery,
  AutomationFindRulesEngineMailboxByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineMailboxById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineMailboxById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineMailboxQuery,
  AutomationFindRulesEngineMailboxQueryVariables
> = gql`
  query AutomationFindRulesEngineMailbox(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineMailbox(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateRulesEngineMailboxMutation,
  AutomationCreateRulesEngineMailboxMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineMailbox($payload: AutomationCreateRulesEngineMailboxInput!) {
    automationCreateRulesEngineMailbox(payload: $payload) {
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;

export const insertMutation: TypedDocumentNode<
  AutomationCreateRulesEngineMailboxesMutation,
  AutomationCreateRulesEngineMailboxesMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineMailboxes(
    $payload: [AutomationCreateRulesEngineMailboxInput]!
  ) {
    automationCreateRulesEngineMailboxes(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineMailboxByIdMutation,
  AutomationUpdateRulesEngineMailboxByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineMailboxById(
    $payload: AutomationUpdateRulesEngineMailboxByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineMailboxById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;

export const updateMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineMailboxesMutation,
  AutomationUpdateRulesEngineMailboxesMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineMailboxes(
    $payload: AutomationUpdateRulesEngineMailboxesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineMailboxes(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineMailboxByIdMutation,
  AutomationDeleteRulesEngineMailboxByIdMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineMailboxById($id: ID!, $constraint: QueryStatementInput) {
    automationDeleteRulesEngineMailboxById(id: $id, constraint: $constraint) {
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;

export const deleteMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineMailboxesMutation,
  AutomationDeleteRulesEngineMailboxesMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineMailboxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationDeleteRulesEngineMailboxes(query: $query, constraint: $constraint) {
      ...AutomationRulesEngineMailboxFields
    }
  }
  ${automationRulesEngineMailboxFields}
`;
