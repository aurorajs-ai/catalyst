/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code-mailbox.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateRulesEngineDestinationCodeMailboxesMutation,
  type AutomationCreateRulesEngineDestinationCodeMailboxesMutationVariables,
  type AutomationCreateRulesEngineDestinationCodeMailboxMutation,
  type AutomationCreateRulesEngineDestinationCodeMailboxMutationVariables,
  type AutomationDeleteRulesEngineDestinationCodeMailboxByIdMutation,
  type AutomationDeleteRulesEngineDestinationCodeMailboxByIdMutationVariables,
  type AutomationDeleteRulesEngineDestinationCodeMailboxesMutation,
  type AutomationDeleteRulesEngineDestinationCodeMailboxesMutationVariables,
  type AutomationFindRulesEngineDestinationCodeMailboxByIdQuery,
  type AutomationFindRulesEngineDestinationCodeMailboxByIdQueryVariables,
  type AutomationFindRulesEngineDestinationCodeMailboxQuery,
  type AutomationFindRulesEngineDestinationCodeMailboxQueryVariables,
  type AutomationGetRulesEngineDestinationCodeMailboxesQuery,
  type AutomationGetRulesEngineDestinationCodeMailboxesQueryVariables,
  type AutomationPaginateRulesEngineDestinationCodeMailboxesQuery,
  type AutomationPaginateRulesEngineDestinationCodeMailboxesQueryVariables,
  type AutomationRulesEngineDestinationCodeMailboxFieldsFragment,
  type AutomationUpdateRulesEngineDestinationCodeMailboxByIdMutation,
  type AutomationUpdateRulesEngineDestinationCodeMailboxByIdMutationVariables,
  type AutomationUpdateRulesEngineDestinationCodeMailboxesMutation,
  type AutomationUpdateRulesEngineDestinationCodeMailboxesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineDestinationCodeMailboxFields: TypedDocumentNode<
  AutomationRulesEngineDestinationCodeMailboxFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineDestinationCodeMailboxFields on AutomationRulesEngineDestinationCodeMailbox {
    rulesEngineDestinationCode {
      id
      rowId
      code
      name
    }
    mailbox {
      id
      rowId
      name
      email
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineDestinationCodeMailboxesQuery,
  AutomationPaginateRulesEngineDestinationCodeMailboxesQueryVariables
> = gql`
  query AutomationPaginateRulesEngineDestinationCodeMailboxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineDestinationCodeMailboxes(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineDestinationCodeMailboxesQuery,
  AutomationGetRulesEngineDestinationCodeMailboxesQueryVariables
> = gql`
  query AutomationGetRulesEngineDestinationCodeMailboxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineDestinationCodeMailboxes(
      query: $query
      constraint: $constraint
    ) {
      rulesEngineDestinationCodeId
      mailboxId
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineDestinationCodeMailboxByIdQuery,
  AutomationFindRulesEngineDestinationCodeMailboxByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineDestinationCodeMailboxById(
    $rulesEngineDestinationCodeId: ID
    $mailboxId: ID
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineDestinationCodeMailboxById(
      rulesEngineDestinationCodeId: $rulesEngineDestinationCodeId
      mailboxId: $mailboxId
      constraint: $constraint
    ) {
      rulesEngineDestinationCodeId
      mailboxId
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineDestinationCodeMailboxQuery,
  AutomationFindRulesEngineDestinationCodeMailboxQueryVariables
> = gql`
  query AutomationFindRulesEngineDestinationCodeMailbox(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineDestinationCodeMailbox(
      query: $query
      constraint: $constraint
    ) {
      rulesEngineDestinationCodeId
      mailboxId
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateRulesEngineDestinationCodeMailboxMutation,
  AutomationCreateRulesEngineDestinationCodeMailboxMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineDestinationCodeMailbox(
    $payload: AutomationCreateRulesEngineDestinationCodeMailboxInput!
  ) {
    automationCreateRulesEngineDestinationCodeMailbox(payload: $payload) {
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;

export const insertMutation: TypedDocumentNode<
  AutomationCreateRulesEngineDestinationCodeMailboxesMutation,
  AutomationCreateRulesEngineDestinationCodeMailboxesMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineDestinationCodeMailboxes(
    $payload: [AutomationCreateRulesEngineDestinationCodeMailboxInput]!
  ) {
    automationCreateRulesEngineDestinationCodeMailboxes(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdMutation,
  AutomationUpdateRulesEngineDestinationCodeMailboxByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineDestinationCodeMailboxById(
    $payload: AutomationUpdateRulesEngineDestinationCodeMailboxByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineDestinationCodeMailboxById(
      payload: $payload
      constraint: $constraint
    ) {
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;

export const updateMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineDestinationCodeMailboxesMutation,
  AutomationUpdateRulesEngineDestinationCodeMailboxesMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineDestinationCodeMailboxes(
    $payload: AutomationUpdateRulesEngineDestinationCodeMailboxesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineDestinationCodeMailboxes(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineDestinationCodeMailboxByIdMutation,
  AutomationDeleteRulesEngineDestinationCodeMailboxByIdMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineDestinationCodeMailboxById(
    $rulesEngineDestinationCodeId: ID!
    $mailboxId: ID!
    $constraint: QueryStatementInput
  ) {
    automationDeleteRulesEngineDestinationCodeMailboxById(
      rulesEngineDestinationCodeId: $rulesEngineDestinationCodeId
      mailboxId: $mailboxId
      constraint: $constraint
    ) {
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;

export const deleteMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineDestinationCodeMailboxesMutation,
  AutomationDeleteRulesEngineDestinationCodeMailboxesMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineDestinationCodeMailboxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationDeleteRulesEngineDestinationCodeMailboxes(query: $query, constraint: $constraint) {
      ...AutomationRulesEngineDestinationCodeMailboxFields
    }
  }
  ${automationRulesEngineDestinationCodeMailboxFields}
`;
