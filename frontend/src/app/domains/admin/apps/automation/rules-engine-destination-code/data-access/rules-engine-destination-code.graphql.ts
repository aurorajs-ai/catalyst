/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-destination-code.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateRulesEngineDestinationCodeMutation,
  type AutomationCreateRulesEngineDestinationCodeMutationVariables,
  type AutomationCreateRulesEngineDestinationCodesMutation,
  type AutomationCreateRulesEngineDestinationCodesMutationVariables,
  type AutomationDeleteRulesEngineDestinationCodeByIdMutation,
  type AutomationDeleteRulesEngineDestinationCodeByIdMutationVariables,
  type AutomationDeleteRulesEngineDestinationCodesMutation,
  type AutomationDeleteRulesEngineDestinationCodesMutationVariables,
  type AutomationFindRulesEngineDestinationCodeByIdQuery,
  type AutomationFindRulesEngineDestinationCodeByIdQueryVariables,
  type AutomationFindRulesEngineDestinationCodeQuery,
  type AutomationFindRulesEngineDestinationCodeQueryVariables,
  type AutomationGetRulesEngineDestinationCodesQuery,
  type AutomationGetRulesEngineDestinationCodesQueryVariables,
  type AutomationPaginateRulesEngineDestinationCodesQuery,
  type AutomationPaginateRulesEngineDestinationCodesQueryVariables,
  type AutomationRulesEngineDestinationCodeFieldsFragment,
  type AutomationUpdateRulesEngineDestinationCodeByIdMutation,
  type AutomationUpdateRulesEngineDestinationCodeByIdMutationVariables,
  type AutomationUpdateRulesEngineDestinationCodesMutation,
  type AutomationUpdateRulesEngineDestinationCodesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineDestinationCodeFields: TypedDocumentNode<
  AutomationRulesEngineDestinationCodeFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineDestinationCodeFields on AutomationRulesEngineDestinationCode {
    rowId
    code
    name
    mailboxes {
      id
      rowId
      name
      email
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineDestinationCodesQuery,
  AutomationPaginateRulesEngineDestinationCodesQueryVariables
> = gql`
  query AutomationPaginateRulesEngineDestinationCodes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineDestinationCodes(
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
  AutomationGetRulesEngineDestinationCodesQuery,
  AutomationGetRulesEngineDestinationCodesQueryVariables
> = gql`
  query AutomationGetRulesEngineDestinationCodes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineDestinationCodes(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineDestinationCodeByIdQuery,
  AutomationFindRulesEngineDestinationCodeByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineDestinationCodeById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineDestinationCodeById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineDestinationCodeQuery,
  AutomationFindRulesEngineDestinationCodeQueryVariables
> = gql`
  query AutomationFindRulesEngineDestinationCode(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineDestinationCode(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateRulesEngineDestinationCodeMutation,
  AutomationCreateRulesEngineDestinationCodeMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineDestinationCode(
    $payload: AutomationCreateRulesEngineDestinationCodeInput!
  ) {
    automationCreateRulesEngineDestinationCode(payload: $payload) {
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;

export const insertMutation: TypedDocumentNode<
  AutomationCreateRulesEngineDestinationCodesMutation,
  AutomationCreateRulesEngineDestinationCodesMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineDestinationCodes(
    $payload: [AutomationCreateRulesEngineDestinationCodeInput]!
  ) {
    automationCreateRulesEngineDestinationCodes(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineDestinationCodeByIdMutation,
  AutomationUpdateRulesEngineDestinationCodeByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineDestinationCodeById(
    $payload: AutomationUpdateRulesEngineDestinationCodeByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineDestinationCodeById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;

export const updateMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineDestinationCodesMutation,
  AutomationUpdateRulesEngineDestinationCodesMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineDestinationCodes(
    $payload: AutomationUpdateRulesEngineDestinationCodesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineDestinationCodes(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineDestinationCodeByIdMutation,
  AutomationDeleteRulesEngineDestinationCodeByIdMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineDestinationCodeById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    automationDeleteRulesEngineDestinationCodeById(id: $id, constraint: $constraint) {
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;

export const deleteMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineDestinationCodesMutation,
  AutomationDeleteRulesEngineDestinationCodesMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineDestinationCodes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    automationDeleteRulesEngineDestinationCodes(query: $query, constraint: $constraint) {
      ...AutomationRulesEngineDestinationCodeFields
    }
  }
  ${automationRulesEngineDestinationCodeFields}
`;
