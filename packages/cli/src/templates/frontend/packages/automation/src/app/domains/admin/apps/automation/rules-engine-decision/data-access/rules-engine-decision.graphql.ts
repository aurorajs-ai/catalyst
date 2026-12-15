/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindRulesEngineDecisionByIdQuery,
  type AutomationFindRulesEngineDecisionByIdQueryVariables,
  type AutomationFindRulesEngineDecisionQuery,
  type AutomationFindRulesEngineDecisionQueryVariables,
  type AutomationGetRulesEngineDecisionsQuery,
  type AutomationGetRulesEngineDecisionsQueryVariables,
  type AutomationPaginateRulesEngineDecisionsQuery,
  type AutomationPaginateRulesEngineDecisionsQueryVariables,
  type AutomationRulesEngineDecisionFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineDecisionFields: TypedDocumentNode<
  AutomationRulesEngineDecisionFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineDecisionFields on AutomationRulesEngineDecision {
    rowId
    entityId
    entity {
      id
      rowId
      entityType
      label
    }
    itemId
    accountId
    account {
      id
      rowId
      type
      code
      email
      username
      isActive
      tags
      scopes
      dApplicationCodes
      dPermissions
      dTenants
      dAncestorTenants
      hasAddChildTenants
      meta
      managedBy
    }
    contentHash
    stoppedAtRuleId
    facts
    rules
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineDecisionsQuery,
  AutomationPaginateRulesEngineDecisionsQueryVariables
> = gql`
  query AutomationPaginateRulesEngineDecisions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineDecisions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineDecisionsQuery,
  AutomationGetRulesEngineDecisionsQueryVariables
> = gql`
  query AutomationGetRulesEngineDecisions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineDecisions(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineDecisionFields
    }
  }
  ${automationRulesEngineDecisionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineDecisionByIdQuery,
  AutomationFindRulesEngineDecisionByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineDecisionById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineDecisionById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineDecisionFields
    }
  }
  ${automationRulesEngineDecisionFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineDecisionQuery,
  AutomationFindRulesEngineDecisionQueryVariables
> = gql`
  query AutomationFindRulesEngineDecision(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineDecision(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineDecisionFields
    }
  }
  ${automationRulesEngineDecisionFields}
`;
