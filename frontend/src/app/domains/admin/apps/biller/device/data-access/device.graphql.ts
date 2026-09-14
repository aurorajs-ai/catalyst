/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateDeviceMutation,
  type BillerCreateDeviceMutationVariables,
  type BillerCreateDevicesMutation,
  type BillerCreateDevicesMutationVariables,
  type BillerDeleteDeviceByIdMutation,
  type BillerDeleteDeviceByIdMutationVariables,
  type BillerDeleteDevicesMutation,
  type BillerDeleteDevicesMutationVariables,
  type BillerDeviceFieldsFragment,
  type BillerFindDeviceByIdQuery,
  type BillerFindDeviceByIdQueryVariables,
  type BillerFindDeviceQuery,
  type BillerFindDeviceQueryVariables,
  type BillerGetDevicesQuery,
  type BillerGetDevicesQueryVariables,
  type BillerPaginateDevicesQuery,
  type BillerPaginateDevicesQueryVariables,
  type BillerUpdateDeviceByIdMutation,
  type BillerUpdateDeviceByIdMutationVariables,
  type BillerUpdateDevicesMutation,
  type BillerUpdateDevicesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerDeviceFields: TypedDocumentNode<BillerDeviceFieldsFragment, unknown> = gql`
  fragment BillerDeviceFields on BillerDevice {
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
    code
    tariffId
    tariff {
      id
      rowId
      code
      name
      feeAmount
      feeMode
      validFrom
      validTo
      isActive
    }
    feeMode
    serialNumber
    licensePlate
    status
    deliveredAt
    deregisteredAt
    payPerUseFrom
    payPerUseTo
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateDevicesQuery,
  BillerPaginateDevicesQueryVariables
> = gql`
  query BillerPaginateDevices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateDevices(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<BillerGetDevicesQuery, BillerGetDevicesQueryVariables> =
  gql`
    query BillerGetDevices($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: billerGetDevices(query: $query, constraint: $constraint) {
        id
        ...BillerDeviceFields
      }
    }
    ${billerDeviceFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  BillerFindDeviceByIdQuery,
  BillerFindDeviceByIdQueryVariables
> = gql`
  query BillerFindDeviceById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindDeviceById(id: $id, constraint: $constraint) {
      id
      ...BillerDeviceFields
    }
  }
  ${billerDeviceFields}
`;

export const findQuery: TypedDocumentNode<BillerFindDeviceQuery, BillerFindDeviceQueryVariables> =
  gql`
    query BillerFindDevice($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: billerFindDevice(query: $query, constraint: $constraint) {
        id
        ...BillerDeviceFields
      }
    }
    ${billerDeviceFields}
  `;

export const createMutation: TypedDocumentNode<
  BillerCreateDeviceMutation,
  BillerCreateDeviceMutationVariables
> = gql`
  mutation BillerCreateDevice($payload: BillerCreateDeviceInput!) {
    billerCreateDevice(payload: $payload) {
      ...BillerDeviceFields
    }
  }
  ${billerDeviceFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateDevicesMutation,
  BillerCreateDevicesMutationVariables
> = gql`
  mutation BillerCreateDevices($payload: [BillerCreateDeviceInput]!) {
    billerCreateDevices(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateDeviceByIdMutation,
  BillerUpdateDeviceByIdMutationVariables
> = gql`
  mutation BillerUpdateDeviceById(
    $payload: BillerUpdateDeviceByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateDeviceById(payload: $payload, constraint: $constraint) {
      ...BillerDeviceFields
    }
  }
  ${billerDeviceFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateDevicesMutation,
  BillerUpdateDevicesMutationVariables
> = gql`
  mutation BillerUpdateDevices(
    $payload: BillerUpdateDevicesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateDevices(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerDeviceFields
    }
  }
  ${billerDeviceFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteDeviceByIdMutation,
  BillerDeleteDeviceByIdMutationVariables
> = gql`
  mutation BillerDeleteDeviceById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteDeviceById(id: $id, constraint: $constraint) {
      ...BillerDeviceFields
    }
  }
  ${billerDeviceFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteDevicesMutation,
  BillerDeleteDevicesMutationVariables
> = gql`
  mutation BillerDeleteDevices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteDevices(query: $query, constraint: $constraint) {
      ...BillerDeviceFields
    }
  }
  ${billerDeviceFields}
`;
