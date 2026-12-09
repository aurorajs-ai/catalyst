/**
 * @aurora-catalyst-generated
 * @source blueprint/lacrem/shipment.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type LacremFindShipmentByIdQuery,
  type LacremFindShipmentByIdQueryVariables,
  type LacremFindShipmentQuery,
  type LacremFindShipmentQueryVariables,
  type LacremGetShipmentsQuery,
  type LacremGetShipmentsQueryVariables,
  type LacremPaginateShipmentsQuery,
  type LacremPaginateShipmentsQueryVariables,
  type LacremShipmentFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const lacremShipmentFields: TypedDocumentNode<LacremShipmentFieldsFragment, unknown> = gql`
  fragment LacremShipmentFields on LacremShipment {
    rowId
    executedAt
    status
    attemptNumber
    payload
    response
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  LacremPaginateShipmentsQuery,
  LacremPaginateShipmentsQueryVariables
> = gql`
  query LacremPaginateShipments($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: lacremPaginateShipments(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  LacremGetShipmentsQuery,
  LacremGetShipmentsQueryVariables
> = gql`
  query LacremGetShipments($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: lacremGetShipments(query: $query, constraint: $constraint) {
      id
      ...LacremShipmentFields
    }
  }
  ${lacremShipmentFields}
`;

export const findByIdQuery: TypedDocumentNode<
  LacremFindShipmentByIdQuery,
  LacremFindShipmentByIdQueryVariables
> = gql`
  query LacremFindShipmentById($id: ID, $constraint: QueryStatementInput) {
    object: lacremFindShipmentById(id: $id, constraint: $constraint) {
      id
      ...LacremShipmentFields
    }
  }
  ${lacremShipmentFields}
`;

export const findQuery: TypedDocumentNode<
  LacremFindShipmentQuery,
  LacremFindShipmentQueryVariables
> = gql`
  query LacremFindShipment($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: lacremFindShipment(query: $query, constraint: $constraint) {
      id
      ...LacremShipmentFields
    }
  }
  ${lacremShipmentFields}
`;
