/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindRulesEngineOperatorByIdQuery,
  type AutomationFindRulesEngineOperatorByIdQueryVariables,
  type AutomationFindRulesEngineOperatorQuery,
  type AutomationFindRulesEngineOperatorQueryVariables,
  type AutomationGetRulesEngineOperatorsQuery,
  type AutomationGetRulesEngineOperatorsQueryVariables,
  type AutomationPaginateRulesEngineOperatorsQuery,
  type AutomationPaginateRulesEngineOperatorsQueryVariables,
  type AutomationRulesEngineOperatorFieldsFragment,
  type AutomationUpdateRulesEngineOperatorByIdMutation,
  type AutomationUpdateRulesEngineOperatorByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineOperatorFields: TypedDocumentNode<
  AutomationRulesEngineOperatorFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineOperatorFields on AutomationRulesEngineOperator {
    rowId
    code
    label
    valueKind
    valueTypes
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineOperatorsQuery,
  AutomationPaginateRulesEngineOperatorsQueryVariables
> = gql`
  query AutomationPaginateRulesEngineOperators(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineOperators(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineOperatorsQuery,
  AutomationGetRulesEngineOperatorsQueryVariables
> = gql`
  query AutomationGetRulesEngineOperators(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineOperators(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineOperatorFields
    }
  }
  ${automationRulesEngineOperatorFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineOperatorByIdQuery,
  AutomationFindRulesEngineOperatorByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineOperatorById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineOperatorById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineOperatorFields
    }
  }
  ${automationRulesEngineOperatorFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineOperatorQuery,
  AutomationFindRulesEngineOperatorQueryVariables
> = gql`
  query AutomationFindRulesEngineOperator(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineOperator(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineOperatorFields
    }
  }
  ${automationRulesEngineOperatorFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineOperatorByIdMutation,
  AutomationUpdateRulesEngineOperatorByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineOperatorById(
    $payload: AutomationUpdateRulesEngineOperatorByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineOperatorById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineOperatorFields
    }
  }
  ${automationRulesEngineOperatorFields}
`;
