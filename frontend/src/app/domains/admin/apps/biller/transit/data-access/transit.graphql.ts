/**
 * @aurora-catalyst-generated
 * @source cliter/biller/transit.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateTransitMutation,
  type BillerCreateTransitMutationVariables,
  type BillerCreateTransitsMutation,
  type BillerCreateTransitsMutationVariables,
  type BillerDeleteTransitByIdMutation,
  type BillerDeleteTransitByIdMutationVariables,
  type BillerDeleteTransitsMutation,
  type BillerDeleteTransitsMutationVariables,
  type BillerFindTransitByIdQuery,
  type BillerFindTransitByIdQueryVariables,
  type BillerFindTransitQuery,
  type BillerFindTransitQueryVariables,
  type BillerGetTransitsQuery,
  type BillerGetTransitsQueryVariables,
  type BillerPaginateTransitsQuery,
  type BillerPaginateTransitsQueryVariables,
  type BillerTransitFieldsFragment,
  type BillerUpdateTransitByIdMutation,
  type BillerUpdateTransitByIdMutationVariables,
  type BillerUpdateTransitsMutation,
  type BillerUpdateTransitsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerTransitFields: TypedDocumentNode<BillerTransitFieldsFragment, unknown> = gql`
  fragment BillerTransitFields on BillerTransit {
    rowId
    externalId
    deviceId
    device {
      id
      rowId
      code
      feeMode
      serialNumber
      licensePlate
      status
      deliveredAt
      deregisteredAt
      payPerUseFrom
      payPerUseTo
    }
    customerId
    customer {
      id
      rowId
      code
      name
      surname
      taxId
      address
      postalCode
      city
      country
      iban
      billingCycleId
      status
      registeredAt
      deregisteredAt
      email
      isBillingFailureSimulated
    }
    eventType
    businessLine
    occurredAt
    description
    baseAmount
    discountAmount
    taxRate
    netAmount
    grossAmount
    entry
    route
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateTransitsQuery,
  BillerPaginateTransitsQueryVariables
> = gql`
  query BillerPaginateTransits($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateTransits(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<BillerGetTransitsQuery, BillerGetTransitsQueryVariables> =
  gql`
    query BillerGetTransits($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: billerGetTransits(query: $query, constraint: $constraint) {
        id
        ...BillerTransitFields
      }
    }
    ${billerTransitFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  BillerFindTransitByIdQuery,
  BillerFindTransitByIdQueryVariables
> = gql`
  query BillerFindTransitById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindTransitById(id: $id, constraint: $constraint) {
      id
      ...BillerTransitFields
    }
  }
  ${billerTransitFields}
`;

export const findQuery: TypedDocumentNode<BillerFindTransitQuery, BillerFindTransitQueryVariables> =
  gql`
    query BillerFindTransit($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: billerFindTransit(query: $query, constraint: $constraint) {
        id
        ...BillerTransitFields
      }
    }
    ${billerTransitFields}
  `;

export const createMutation: TypedDocumentNode<
  BillerCreateTransitMutation,
  BillerCreateTransitMutationVariables
> = gql`
  mutation BillerCreateTransit($payload: BillerCreateTransitInput!) {
    billerCreateTransit(payload: $payload) {
      ...BillerTransitFields
    }
  }
  ${billerTransitFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateTransitsMutation,
  BillerCreateTransitsMutationVariables
> = gql`
  mutation BillerCreateTransits($payload: [BillerCreateTransitInput]!) {
    billerCreateTransits(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateTransitByIdMutation,
  BillerUpdateTransitByIdMutationVariables
> = gql`
  mutation BillerUpdateTransitById(
    $payload: BillerUpdateTransitByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateTransitById(payload: $payload, constraint: $constraint) {
      ...BillerTransitFields
    }
  }
  ${billerTransitFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateTransitsMutation,
  BillerUpdateTransitsMutationVariables
> = gql`
  mutation BillerUpdateTransits(
    $payload: BillerUpdateTransitsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateTransits(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerTransitFields
    }
  }
  ${billerTransitFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteTransitByIdMutation,
  BillerDeleteTransitByIdMutationVariables
> = gql`
  mutation BillerDeleteTransitById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteTransitById(id: $id, constraint: $constraint) {
      ...BillerTransitFields
    }
  }
  ${billerTransitFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteTransitsMutation,
  BillerDeleteTransitsMutationVariables
> = gql`
  mutation BillerDeleteTransits($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteTransits(query: $query, constraint: $constraint) {
      ...BillerTransitFields
    }
  }
  ${billerTransitFields}
`;
