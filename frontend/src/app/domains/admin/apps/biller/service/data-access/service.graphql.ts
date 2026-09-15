/**
 * @aurora-catalyst-generated
 * @source cliter/biller/service.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateServiceMutation,
  type BillerCreateServiceMutationVariables,
  type BillerCreateServicesMutation,
  type BillerCreateServicesMutationVariables,
  type BillerDeleteServiceByIdMutation,
  type BillerDeleteServiceByIdMutationVariables,
  type BillerDeleteServicesMutation,
  type BillerDeleteServicesMutationVariables,
  type BillerFindServiceByIdQuery,
  type BillerFindServiceByIdQueryVariables,
  type BillerFindServiceQuery,
  type BillerFindServiceQueryVariables,
  type BillerGetServicesQuery,
  type BillerGetServicesQueryVariables,
  type BillerPaginateServicesQuery,
  type BillerPaginateServicesQueryVariables,
  type BillerServiceFieldsFragment,
  type BillerUpdateServiceByIdMutation,
  type BillerUpdateServiceByIdMutationVariables,
  type BillerUpdateServicesMutation,
  type BillerUpdateServicesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerServiceFields: TypedDocumentNode<BillerServiceFieldsFragment, unknown> = gql`
  fragment BillerServiceFields on BillerService {
    rowId
    requestId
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
    deviceCode
    serviceType
    occurredAt
    amount
    discountAmount
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateServicesQuery,
  BillerPaginateServicesQueryVariables
> = gql`
  query BillerPaginateServices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateServices(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<BillerGetServicesQuery, BillerGetServicesQueryVariables> =
  gql`
    query BillerGetServices($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: billerGetServices(query: $query, constraint: $constraint) {
        id
        ...BillerServiceFields
      }
    }
    ${billerServiceFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  BillerFindServiceByIdQuery,
  BillerFindServiceByIdQueryVariables
> = gql`
  query BillerFindServiceById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindServiceById(id: $id, constraint: $constraint) {
      id
      ...BillerServiceFields
    }
  }
  ${billerServiceFields}
`;

export const findQuery: TypedDocumentNode<BillerFindServiceQuery, BillerFindServiceQueryVariables> =
  gql`
    query BillerFindService($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: billerFindService(query: $query, constraint: $constraint) {
        id
        ...BillerServiceFields
      }
    }
    ${billerServiceFields}
  `;

export const createMutation: TypedDocumentNode<
  BillerCreateServiceMutation,
  BillerCreateServiceMutationVariables
> = gql`
  mutation BillerCreateService($payload: BillerCreateServiceInput!) {
    billerCreateService(payload: $payload) {
      ...BillerServiceFields
    }
  }
  ${billerServiceFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateServicesMutation,
  BillerCreateServicesMutationVariables
> = gql`
  mutation BillerCreateServices($payload: [BillerCreateServiceInput]!) {
    billerCreateServices(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateServiceByIdMutation,
  BillerUpdateServiceByIdMutationVariables
> = gql`
  mutation BillerUpdateServiceById(
    $payload: BillerUpdateServiceByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateServiceById(payload: $payload, constraint: $constraint) {
      ...BillerServiceFields
    }
  }
  ${billerServiceFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateServicesMutation,
  BillerUpdateServicesMutationVariables
> = gql`
  mutation BillerUpdateServices(
    $payload: BillerUpdateServicesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateServices(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerServiceFields
    }
  }
  ${billerServiceFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteServiceByIdMutation,
  BillerDeleteServiceByIdMutationVariables
> = gql`
  mutation BillerDeleteServiceById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteServiceById(id: $id, constraint: $constraint) {
      ...BillerServiceFields
    }
  }
  ${billerServiceFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteServicesMutation,
  BillerDeleteServicesMutationVariables
> = gql`
  mutation BillerDeleteServices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteServices(query: $query, constraint: $constraint) {
      ...BillerServiceFields
    }
  }
  ${billerServiceFields}
`;
