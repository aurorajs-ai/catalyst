/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/room.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateRoomMutation,
  type ProductionPlanningCreateRoomMutationVariables,
  type ProductionPlanningDeleteRoomByIdMutation,
  type ProductionPlanningDeleteRoomByIdMutationVariables,
  type ProductionPlanningFindRoomByIdQuery,
  type ProductionPlanningFindRoomByIdQueryVariables,
  type ProductionPlanningFindRoomQuery,
  type ProductionPlanningFindRoomQueryVariables,
  type ProductionPlanningGetRoomsQuery,
  type ProductionPlanningGetRoomsQueryVariables,
  type ProductionPlanningPaginateRoomsQuery,
  type ProductionPlanningPaginateRoomsQueryVariables,
  type ProductionPlanningRoomFieldsFragment,
  type ProductionPlanningUpdateRoomByIdMutation,
  type ProductionPlanningUpdateRoomByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningRoomFields: TypedDocumentNode<
  ProductionPlanningRoomFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningRoomFields on ProductionPlanningRoom {
    rowId
    name
    productionCenterId
    productionCenter {
      id
      rowId
      name
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateRoomsQuery,
  ProductionPlanningPaginateRoomsQueryVariables
> = gql`
  query ProductionPlanningPaginateRooms(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateRooms(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ProductionPlanningGetRoomsQuery,
  ProductionPlanningGetRoomsQueryVariables
> = gql`
  query ProductionPlanningGetRooms($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: productionPlanningGetRooms(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningRoomFields
    }
  }
  ${productionPlanningRoomFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindRoomByIdQuery,
  ProductionPlanningFindRoomByIdQueryVariables
> = gql`
  query ProductionPlanningFindRoomById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindRoomById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningRoomFields
    }
  }
  ${productionPlanningRoomFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindRoomQuery,
  ProductionPlanningFindRoomQueryVariables
> = gql`
  query ProductionPlanningFindRoom($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: productionPlanningFindRoom(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningRoomFields
    }
  }
  ${productionPlanningRoomFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateRoomMutation,
  ProductionPlanningCreateRoomMutationVariables
> = gql`
  mutation ProductionPlanningCreateRoom($payload: ProductionPlanningCreateRoomInput!) {
    productionPlanningCreateRoom(payload: $payload) {
      ...ProductionPlanningRoomFields
    }
  }
  ${productionPlanningRoomFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateRoomByIdMutation,
  ProductionPlanningUpdateRoomByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateRoomById(
    $payload: ProductionPlanningUpdateRoomByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateRoomById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningRoomFields
    }
  }
  ${productionPlanningRoomFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteRoomByIdMutation,
  ProductionPlanningDeleteRoomByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteRoomById($id: ID!, $constraint: QueryStatementInput) {
    productionPlanningDeleteRoomById(id: $id, constraint: $constraint) {
      ...ProductionPlanningRoomFields
    }
  }
  ${productionPlanningRoomFields}
`;
