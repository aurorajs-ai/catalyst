/**
 * @aurora-catalyst-generated
 * @source cliter/biller/customer.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateCustomerMutation,
  type BillerCreateCustomerMutationVariables,
  type BillerCreateCustomersMutation,
  type BillerCreateCustomersMutationVariables,
  type BillerCustomerFieldsFragment,
  type BillerDeleteCustomerByIdMutation,
  type BillerDeleteCustomerByIdMutationVariables,
  type BillerDeleteCustomersMutation,
  type BillerDeleteCustomersMutationVariables,
  type BillerFindCustomerByIdQuery,
  type BillerFindCustomerByIdQueryVariables,
  type BillerFindCustomerQuery,
  type BillerFindCustomerQueryVariables,
  type BillerGetCustomersQuery,
  type BillerGetCustomersQueryVariables,
  type BillerPaginateCustomersQuery,
  type BillerPaginateCustomersQueryVariables,
  type BillerUpdateCustomerByIdMutation,
  type BillerUpdateCustomerByIdMutationVariables,
  type BillerUpdateCustomersMutation,
  type BillerUpdateCustomersMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerCustomerFields: TypedDocumentNode<BillerCustomerFieldsFragment, unknown> = gql`
  fragment BillerCustomerFields on BillerCustomer {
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
    billingCycle {
      id
      rowId
      code
      name
      isActive
    }
    status
    registeredAt
    deregisteredAt
    email
    isBillingFailureSimulated
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateCustomersQuery,
  BillerPaginateCustomersQueryVariables
> = gql`
  query BillerPaginateCustomers($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateCustomers(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BillerGetCustomersQuery,
  BillerGetCustomersQueryVariables
> = gql`
  query BillerGetCustomers($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: billerGetCustomers(query: $query, constraint: $constraint) {
      id
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BillerFindCustomerByIdQuery,
  BillerFindCustomerByIdQueryVariables
> = gql`
  query BillerFindCustomerById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindCustomerById(id: $id, constraint: $constraint) {
      id
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;

export const findQuery: TypedDocumentNode<
  BillerFindCustomerQuery,
  BillerFindCustomerQueryVariables
> = gql`
  query BillerFindCustomer($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: billerFindCustomer(query: $query, constraint: $constraint) {
      id
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;

export const createMutation: TypedDocumentNode<
  BillerCreateCustomerMutation,
  BillerCreateCustomerMutationVariables
> = gql`
  mutation BillerCreateCustomer($payload: BillerCreateCustomerInput!) {
    billerCreateCustomer(payload: $payload) {
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateCustomersMutation,
  BillerCreateCustomersMutationVariables
> = gql`
  mutation BillerCreateCustomers($payload: [BillerCreateCustomerInput]!) {
    billerCreateCustomers(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateCustomerByIdMutation,
  BillerUpdateCustomerByIdMutationVariables
> = gql`
  mutation BillerUpdateCustomerById(
    $payload: BillerUpdateCustomerByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateCustomerById(payload: $payload, constraint: $constraint) {
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateCustomersMutation,
  BillerUpdateCustomersMutationVariables
> = gql`
  mutation BillerUpdateCustomers(
    $payload: BillerUpdateCustomersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateCustomers(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteCustomerByIdMutation,
  BillerDeleteCustomerByIdMutationVariables
> = gql`
  mutation BillerDeleteCustomerById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteCustomerById(id: $id, constraint: $constraint) {
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteCustomersMutation,
  BillerDeleteCustomersMutationVariables
> = gql`
  mutation BillerDeleteCustomers($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteCustomers(query: $query, constraint: $constraint) {
      ...BillerCustomerFields
    }
  }
  ${billerCustomerFields}
`;
