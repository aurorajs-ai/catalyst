/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationCreateRulesEngineConditionMutation,
  type AutomationCreateRulesEngineConditionMutationVariables,
  type AutomationDeleteRulesEngineConditionByIdMutation,
  type AutomationDeleteRulesEngineConditionByIdMutationVariables,
  type AutomationFindRulesEngineConditionByIdQuery,
  type AutomationFindRulesEngineConditionByIdQueryVariables,
  type AutomationFindRulesEngineConditionQuery,
  type AutomationFindRulesEngineConditionQueryVariables,
  type AutomationGetRulesEngineConditionsQuery,
  type AutomationGetRulesEngineConditionsQueryVariables,
  type AutomationPaginateRulesEngineConditionsQuery,
  type AutomationPaginateRulesEngineConditionsQueryVariables,
  type AutomationRulesEngineConditionFieldsFragment,
  type AutomationUpdateRulesEngineConditionByIdMutation,
  type AutomationUpdateRulesEngineConditionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineConditionFields: TypedDocumentNode<
  AutomationRulesEngineConditionFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineConditionFields on AutomationRulesEngineCondition {
    rowId
    ruleId
    rule {
      id
      rowId
      name
      priority
      isActive
    }
    fieldId
    field {
      id
      rowId
      code
      label
    }
    operatorId
    operator {
      id
      rowId
      code
      label
      requiresValue
    }
    value
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineConditionsQuery,
  AutomationPaginateRulesEngineConditionsQueryVariables
> = gql`
  query AutomationPaginateRulesEngineConditions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineConditions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineConditionsQuery,
  AutomationGetRulesEngineConditionsQueryVariables
> = gql`
  query AutomationGetRulesEngineConditions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineConditions(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineConditionFields
    }
  }
  ${automationRulesEngineConditionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineConditionByIdQuery,
  AutomationFindRulesEngineConditionByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineConditionById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineConditionById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineConditionFields
    }
  }
  ${automationRulesEngineConditionFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineConditionQuery,
  AutomationFindRulesEngineConditionQueryVariables
> = gql`
  query AutomationFindRulesEngineCondition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineCondition(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineConditionFields
    }
  }
  ${automationRulesEngineConditionFields}
`;

export const createMutation: TypedDocumentNode<
  AutomationCreateRulesEngineConditionMutation,
  AutomationCreateRulesEngineConditionMutationVariables
> = gql`
  mutation AutomationCreateRulesEngineCondition(
    $payload: AutomationCreateRulesEngineConditionInput!
  ) {
    automationCreateRulesEngineCondition(payload: $payload) {
      ...AutomationRulesEngineConditionFields
    }
  }
  ${automationRulesEngineConditionFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineConditionByIdMutation,
  AutomationUpdateRulesEngineConditionByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineConditionById(
    $payload: AutomationUpdateRulesEngineConditionByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineConditionById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineConditionFields
    }
  }
  ${automationRulesEngineConditionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  AutomationDeleteRulesEngineConditionByIdMutation,
  AutomationDeleteRulesEngineConditionByIdMutationVariables
> = gql`
  mutation AutomationDeleteRulesEngineConditionById($id: ID!, $constraint: QueryStatementInput) {
    automationDeleteRulesEngineConditionById(id: $id, constraint: $constraint) {
      ...AutomationRulesEngineConditionFields
    }
  }
  ${automationRulesEngineConditionFields}
`;
