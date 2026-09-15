/**
 * @aurora-catalyst-generated
 * @source cliter/biller/charge.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerChargeFieldsFragment,
  type BillerCreateChargeMutation,
  type BillerCreateChargeMutationVariables,
  type BillerCreateChargesMutation,
  type BillerCreateChargesMutationVariables,
  type BillerDeleteChargeByIdMutation,
  type BillerDeleteChargeByIdMutationVariables,
  type BillerDeleteChargesMutation,
  type BillerDeleteChargesMutationVariables,
  type BillerFindChargeByIdQuery,
  type BillerFindChargeByIdQueryVariables,
  type BillerFindChargeQuery,
  type BillerFindChargeQueryVariables,
  type BillerGetChargesQuery,
  type BillerGetChargesQueryVariables,
  type BillerPaginateChargesQuery,
  type BillerPaginateChargesQueryVariables,
  type BillerUpdateChargeByIdMutation,
  type BillerUpdateChargeByIdMutationVariables,
  type BillerUpdateChargesMutation,
  type BillerUpdateChargesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerChargeFields: TypedDocumentNode<BillerChargeFieldsFragment, unknown> = gql`
  fragment BillerChargeFields on BillerCharge {
    rowId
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
    concept
    amount
    chargedAt
    billedAt
    billedByBillingRunId
    billedByBillingRun {
      id
      rowId
      period
      reservedPeriod
      state
      customersTotal
      customersOk
      customersFailed
      invoicesCreated
      parameters
      failureReason
      startedAt
      finishedAt
      cancelledAt
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateChargesQuery,
  BillerPaginateChargesQueryVariables
> = gql`
  query BillerPaginateCharges($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateCharges(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<BillerGetChargesQuery, BillerGetChargesQueryVariables> =
  gql`
    query BillerGetCharges($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: billerGetCharges(query: $query, constraint: $constraint) {
        id
        ...BillerChargeFields
      }
    }
    ${billerChargeFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  BillerFindChargeByIdQuery,
  BillerFindChargeByIdQueryVariables
> = gql`
  query BillerFindChargeById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindChargeById(id: $id, constraint: $constraint) {
      id
      ...BillerChargeFields
    }
  }
  ${billerChargeFields}
`;

export const findQuery: TypedDocumentNode<BillerFindChargeQuery, BillerFindChargeQueryVariables> =
  gql`
    query BillerFindCharge($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: billerFindCharge(query: $query, constraint: $constraint) {
        id
        ...BillerChargeFields
      }
    }
    ${billerChargeFields}
  `;

export const createMutation: TypedDocumentNode<
  BillerCreateChargeMutation,
  BillerCreateChargeMutationVariables
> = gql`
  mutation BillerCreateCharge($payload: BillerCreateChargeInput!) {
    billerCreateCharge(payload: $payload) {
      ...BillerChargeFields
    }
  }
  ${billerChargeFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateChargesMutation,
  BillerCreateChargesMutationVariables
> = gql`
  mutation BillerCreateCharges($payload: [BillerCreateChargeInput]!) {
    billerCreateCharges(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateChargeByIdMutation,
  BillerUpdateChargeByIdMutationVariables
> = gql`
  mutation BillerUpdateChargeById(
    $payload: BillerUpdateChargeByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateChargeById(payload: $payload, constraint: $constraint) {
      ...BillerChargeFields
    }
  }
  ${billerChargeFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateChargesMutation,
  BillerUpdateChargesMutationVariables
> = gql`
  mutation BillerUpdateCharges(
    $payload: BillerUpdateChargesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateCharges(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerChargeFields
    }
  }
  ${billerChargeFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteChargeByIdMutation,
  BillerDeleteChargeByIdMutationVariables
> = gql`
  mutation BillerDeleteChargeById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteChargeById(id: $id, constraint: $constraint) {
      ...BillerChargeFields
    }
  }
  ${billerChargeFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteChargesMutation,
  BillerDeleteChargesMutationVariables
> = gql`
  mutation BillerDeleteCharges($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteCharges(query: $query, constraint: $constraint) {
      ...BillerChargeFields
    }
  }
  ${billerChargeFields}
`;
