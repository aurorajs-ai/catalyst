/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-entity.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type AutomationFindRulesEngineEntityByIdQuery,
  type AutomationFindRulesEngineEntityByIdQueryVariables,
  type AutomationFindRulesEngineEntityQuery,
  type AutomationFindRulesEngineEntityQueryVariables,
  type AutomationGetRulesEngineEntitiesQuery,
  type AutomationGetRulesEngineEntitiesQueryVariables,
  type AutomationPaginateRulesEngineEntitiesQuery,
  type AutomationPaginateRulesEngineEntitiesQueryVariables,
  type AutomationRulesEngineEntityFieldsFragment,
  type AutomationUpdateRulesEngineEntityByIdMutation,
  type AutomationUpdateRulesEngineEntityByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const automationRulesEngineEntityFields: TypedDocumentNode<
  AutomationRulesEngineEntityFieldsFragment,
  unknown
> = gql`
  fragment AutomationRulesEngineEntityFields on AutomationRulesEngineEntity {
    rowId
    entityType
    label
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  AutomationPaginateRulesEngineEntitiesQuery,
  AutomationPaginateRulesEngineEntitiesQueryVariables
> = gql`
  query AutomationPaginateRulesEngineEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: automationPaginateRulesEngineEntities(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  AutomationGetRulesEngineEntitiesQuery,
  AutomationGetRulesEngineEntitiesQueryVariables
> = gql`
  query AutomationGetRulesEngineEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: automationGetRulesEngineEntities(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineEntityFields
    }
  }
  ${automationRulesEngineEntityFields}
`;

export const findByIdQuery: TypedDocumentNode<
  AutomationFindRulesEngineEntityByIdQuery,
  AutomationFindRulesEngineEntityByIdQueryVariables
> = gql`
  query AutomationFindRulesEngineEntityById($id: ID, $constraint: QueryStatementInput) {
    object: automationFindRulesEngineEntityById(id: $id, constraint: $constraint) {
      id
      ...AutomationRulesEngineEntityFields
    }
  }
  ${automationRulesEngineEntityFields}
`;

export const findQuery: TypedDocumentNode<
  AutomationFindRulesEngineEntityQuery,
  AutomationFindRulesEngineEntityQueryVariables
> = gql`
  query AutomationFindRulesEngineEntity(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: automationFindRulesEngineEntity(query: $query, constraint: $constraint) {
      id
      ...AutomationRulesEngineEntityFields
    }
  }
  ${automationRulesEngineEntityFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  AutomationUpdateRulesEngineEntityByIdMutation,
  AutomationUpdateRulesEngineEntityByIdMutationVariables
> = gql`
  mutation AutomationUpdateRulesEngineEntityById(
    $payload: AutomationUpdateRulesEngineEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    automationUpdateRulesEngineEntityById(payload: $payload, constraint: $constraint) {
      ...AutomationRulesEngineEntityFields
    }
  }
  ${automationRulesEngineEntityFields}
`;
