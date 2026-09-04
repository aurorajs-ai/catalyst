/**
 * @aurora-catalyst-generated
 * @source cliter/biller/tariff.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BillerCreateTariffMutation,
  type BillerCreateTariffMutationVariables,
  type BillerCreateTariffsMutation,
  type BillerCreateTariffsMutationVariables,
  type BillerDeleteTariffByIdMutation,
  type BillerDeleteTariffByIdMutationVariables,
  type BillerDeleteTariffsMutation,
  type BillerDeleteTariffsMutationVariables,
  type BillerFindTariffByIdQuery,
  type BillerFindTariffByIdQueryVariables,
  type BillerFindTariffQuery,
  type BillerFindTariffQueryVariables,
  type BillerGetTariffsQuery,
  type BillerGetTariffsQueryVariables,
  type BillerPaginateTariffsQuery,
  type BillerPaginateTariffsQueryVariables,
  type BillerTariffFieldsFragment,
  type BillerUpdateTariffByIdMutation,
  type BillerUpdateTariffByIdMutationVariables,
  type BillerUpdateTariffsMutation,
  type BillerUpdateTariffsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const billerTariffFields: TypedDocumentNode<BillerTariffFieldsFragment, unknown> = gql`
  fragment BillerTariffFields on BillerTariff {
    rowId
    code
    name
    feeAmount
    feeMode
    validFrom
    validTo
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BillerPaginateTariffsQuery,
  BillerPaginateTariffsQueryVariables
> = gql`
  query BillerPaginateTariffs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: billerPaginateTariffs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<BillerGetTariffsQuery, BillerGetTariffsQueryVariables> =
  gql`
    query BillerGetTariffs($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: billerGetTariffs(query: $query, constraint: $constraint) {
        id
        ...BillerTariffFields
      }
    }
    ${billerTariffFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  BillerFindTariffByIdQuery,
  BillerFindTariffByIdQueryVariables
> = gql`
  query BillerFindTariffById($id: ID, $constraint: QueryStatementInput) {
    object: billerFindTariffById(id: $id, constraint: $constraint) {
      id
      ...BillerTariffFields
    }
  }
  ${billerTariffFields}
`;

export const findQuery: TypedDocumentNode<BillerFindTariffQuery, BillerFindTariffQueryVariables> =
  gql`
    query BillerFindTariff($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: billerFindTariff(query: $query, constraint: $constraint) {
        id
        ...BillerTariffFields
      }
    }
    ${billerTariffFields}
  `;

export const createMutation: TypedDocumentNode<
  BillerCreateTariffMutation,
  BillerCreateTariffMutationVariables
> = gql`
  mutation BillerCreateTariff($payload: BillerCreateTariffInput!) {
    billerCreateTariff(payload: $payload) {
      ...BillerTariffFields
    }
  }
  ${billerTariffFields}
`;

export const insertMutation: TypedDocumentNode<
  BillerCreateTariffsMutation,
  BillerCreateTariffsMutationVariables
> = gql`
  mutation BillerCreateTariffs($payload: [BillerCreateTariffInput]!) {
    billerCreateTariffs(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BillerUpdateTariffByIdMutation,
  BillerUpdateTariffByIdMutationVariables
> = gql`
  mutation BillerUpdateTariffById(
    $payload: BillerUpdateTariffByIdInput!
    $constraint: QueryStatementInput
  ) {
    billerUpdateTariffById(payload: $payload, constraint: $constraint) {
      ...BillerTariffFields
    }
  }
  ${billerTariffFields}
`;

export const updateMutation: TypedDocumentNode<
  BillerUpdateTariffsMutation,
  BillerUpdateTariffsMutationVariables
> = gql`
  mutation BillerUpdateTariffs(
    $payload: BillerUpdateTariffsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    billerUpdateTariffs(payload: $payload, query: $query, constraint: $constraint) {
      ...BillerTariffFields
    }
  }
  ${billerTariffFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BillerDeleteTariffByIdMutation,
  BillerDeleteTariffByIdMutationVariables
> = gql`
  mutation BillerDeleteTariffById($id: ID!, $constraint: QueryStatementInput) {
    billerDeleteTariffById(id: $id, constraint: $constraint) {
      ...BillerTariffFields
    }
  }
  ${billerTariffFields}
`;

export const deleteMutation: TypedDocumentNode<
  BillerDeleteTariffsMutation,
  BillerDeleteTariffsMutationVariables
> = gql`
  mutation BillerDeleteTariffs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    billerDeleteTariffs(query: $query, constraint: $constraint) {
      ...BillerTariffFields
    }
  }
  ${billerTariffFields}
`;
