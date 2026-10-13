/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateProductionOrderPositionEventMutation,
  type ProductionPlanningCreateProductionOrderPositionEventMutationVariables,
  type ProductionPlanningDeleteProductionOrderPositionEventByIdMutation,
  type ProductionPlanningDeleteProductionOrderPositionEventByIdMutationVariables,
  type ProductionPlanningFindProductionOrderPositionEventByIdQuery,
  type ProductionPlanningFindProductionOrderPositionEventByIdQueryVariables,
  type ProductionPlanningFindProductionOrderPositionEventQuery,
  type ProductionPlanningFindProductionOrderPositionEventQueryVariables,
  type ProductionPlanningFinishProductionProductionOrderPositionEventMutation,
  type ProductionPlanningFinishProductionProductionOrderPositionEventMutationVariables,
  type ProductionPlanningGetEventsByAccountProductionOrderPositionEventQuery,
  type ProductionPlanningGetEventsByAccountProductionOrderPositionEventQueryVariables,
  type ProductionPlanningGetProductionOrderPositionEventsQuery,
  type ProductionPlanningGetProductionOrderPositionEventsQueryVariables,
  type ProductionPlanningPaginateProductionOrderPositionEventsQuery,
  type ProductionPlanningPaginateProductionOrderPositionEventsQueryVariables,
  type ProductionPlanningProductionOrderPositionEventFieldsFragment,
  type ProductionPlanningUpdateProductionOrderPositionEventByIdMutation,
  type ProductionPlanningUpdateProductionOrderPositionEventByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningProductionOrderPositionEventFields: TypedDocumentNode<
  ProductionPlanningProductionOrderPositionEventFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningProductionOrderPositionEventFields on ProductionPlanningProductionOrderPositionEvent {
    rowId
    productionOrderPositionId
    productionOrderPosition {
      id
      rowId
      status
      code
      batch
      roomIds
      equipments
      startDate
      endDate
      totalEstimatedWeight
      totalWeight
      totalProcessedWeight
      totalDuration
      # region AI customizations — operator dashboard card needs its own position's product (BR-PROD-EVENT-002, T-203)
      productionOrderHeaderId
      productionOrderHeader {
        id
        product {
          id
          name
        }
      }
      # endregion
    }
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
      meta
    }
    status
    processId
    process {
      id
      rowId
      name
      isWeightRequired
      isEquipmentRequired
    }
    roomId
    room {
      id
      rowId
      name
    }
    equipmentId
    equipment {
      id
      rowId
      name
      type
    }
    startAt
    endAt
    typeStop
    issueTypeId
    issueType {
      id
      rowId
      name
    }
    totalDuration
    observations
    totalWeight
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateProductionOrderPositionEventsQuery,
  ProductionPlanningPaginateProductionOrderPositionEventsQueryVariables
> = gql`
  query ProductionPlanningPaginateProductionOrderPositionEvents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProductionOrderPositionEvents(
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
  ProductionPlanningGetProductionOrderPositionEventsQuery,
  ProductionPlanningGetProductionOrderPositionEventsQueryVariables
> = gql`
  query ProductionPlanningGetProductionOrderPositionEvents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionOrderPositionEvents(
      query: $query
      constraint: $constraint
    ) {
      id
      ...ProductionPlanningProductionOrderPositionEventFields
    }
  }
  ${productionPlanningProductionOrderPositionEventFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindProductionOrderPositionEventByIdQuery,
  ProductionPlanningFindProductionOrderPositionEventByIdQueryVariables
> = gql`
  query ProductionPlanningFindProductionOrderPositionEventById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPositionEventById(
      id: $id
      constraint: $constraint
    ) {
      id
      ...ProductionPlanningProductionOrderPositionEventFields
    }
  }
  ${productionPlanningProductionOrderPositionEventFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindProductionOrderPositionEventQuery,
  ProductionPlanningFindProductionOrderPositionEventQueryVariables
> = gql`
  query ProductionPlanningFindProductionOrderPositionEvent(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPositionEvent(
      query: $query
      constraint: $constraint
    ) {
      id
      ...ProductionPlanningProductionOrderPositionEventFields
    }
  }
  ${productionPlanningProductionOrderPositionEventFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateProductionOrderPositionEventMutation,
  ProductionPlanningCreateProductionOrderPositionEventMutationVariables
> = gql`
  mutation ProductionPlanningCreateProductionOrderPositionEvent(
    $payload: ProductionPlanningCreateProductionOrderPositionEventInput!
  ) {
    productionPlanningCreateProductionOrderPositionEvent(payload: $payload) {
      ...ProductionPlanningProductionOrderPositionEventFields
    }
  }
  ${productionPlanningProductionOrderPositionEventFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateProductionOrderPositionEventByIdMutation,
  ProductionPlanningUpdateProductionOrderPositionEventByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateProductionOrderPositionEventById(
    $payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderPositionEventById(
      payload: $payload
      constraint: $constraint
    ) {
      ...ProductionPlanningProductionOrderPositionEventFields
    }
  }
  ${productionPlanningProductionOrderPositionEventFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteProductionOrderPositionEventByIdMutation,
  ProductionPlanningDeleteProductionOrderPositionEventByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteProductionOrderPositionEventById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderPositionEventById(id: $id, constraint: $constraint) {
      ...ProductionPlanningProductionOrderPositionEventFields
    }
  }
  ${productionPlanningProductionOrderPositionEventFields}
`;

// Queries additionalApis
export const getEventsByAccountProductionOrderPositionEventQuery: TypedDocumentNode<
  ProductionPlanningGetEventsByAccountProductionOrderPositionEventQuery,
  ProductionPlanningGetEventsByAccountProductionOrderPositionEventQueryVariables
> = gql`
  query ProductionPlanningGetEventsByAccountProductionOrderPositionEvent(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningGetEventsByAccountProductionOrderPositionEvent(
      query: $query
      constraint: $constraint
    ) {
      ...ProductionPlanningProductionOrderPositionEventFields
    }
  }
  ${productionPlanningProductionOrderPositionEventFields}
`;
// Mutation additionalApis
export const finishProductionProductionOrderPositionEventMutation: TypedDocumentNode<
  ProductionPlanningFinishProductionProductionOrderPositionEventMutation,
  ProductionPlanningFinishProductionProductionOrderPositionEventMutationVariables
> = gql`
  mutation ProductionPlanningFinishProductionProductionOrderPositionEvent(
    $payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningFinishProductionProductionOrderPositionEvent(
      payload: $payload
      constraint: $constraint
    )
  }
`;
