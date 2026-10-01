/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateRulesEngineRuleMutation,
  type AutomationCreateRulesEngineRuleMutationVariables,
  type AutomationDeleteRulesEngineRuleByIdMutation,
  type AutomationDeleteRulesEngineRuleByIdMutationVariables,
  type AutomationFindRulesEngineRuleByIdQuery,
  type AutomationFindRulesEngineRuleByIdQueryVariables,
  type AutomationFindRulesEngineRuleQuery,
  type AutomationFindRulesEngineRuleQueryVariables,
  type AutomationGetRulesEngineRulesQuery,
  type AutomationGetRulesEngineRulesQueryVariables,
  type AutomationPaginateRulesEngineRulesQuery,
  type AutomationPaginateRulesEngineRulesQueryVariables,
  type AutomationRulesEngineRuleFieldsFragment,
  type AutomationUpdateRulesEngineRuleByIdMutation,
  type AutomationUpdateRulesEngineRuleByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineRuleFields: TypedDocumentNode<
  AutomationRulesEngineRuleFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineRuleFields on AutomationRulesEngineRule {
    rowId
    entityId
    entity {
      id
      rowId
      entityType
      label
    }
    name
    priority
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineRulesQuery,
  AutomationPaginateRulesEngineRulesQueryVariables
> = gql`
  query AutomationPaginateRulesEngineRules(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineRules(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineRulesQuery,
  AutomationGetRulesEngineRulesQueryVariables
> = gql`
  query AutomationGetRulesEngineRules(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineRules(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineRuleFields
    }
  }
  ${automationRulesEngineRuleFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineRuleByIdQuery,
  AutomationFindRulesEngineRuleByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineRuleById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineRuleById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineRuleFields
    }
  }
  ${automationRulesEngineRuleFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineRuleQuery,
  AutomationFindRulesEngineRuleQueryVariables
> = gql`
  query AutomationFindRulesEngineRule(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineRule(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineRuleFields
    }
  }
  ${automationRulesEngineRuleFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateRulesEngineRuleMutation,
  AutomationCreateRulesEngineRuleMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineRule($payload: AutomationCreateRulesEngineRuleInput!) {
    automationCreateRulesEngineRule(payload: $payload) {
      ...AutomationRulesEngineRuleFields
    }
  }
  ${automationRulesEngineRuleFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineRuleByIdMutation,
  AutomationUpdateRulesEngineRuleByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineRuleById(
    $payload: AutomationUpdateRulesEngineRuleByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineRuleById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineRuleFields
    }
  }
  ${automationRulesEngineRuleFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineRuleByIdMutation,
  AutomationDeleteRulesEngineRuleByIdMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineRuleById($id: ID!, $constraint: QueryStatementInput) {
    automationDeleteRulesEngineRuleById(id: $id, constraint: $constraint) {
      ...AutomationRulesEngineRuleFields
    }
  }
  ${automationRulesEngineRuleFields}
`;
