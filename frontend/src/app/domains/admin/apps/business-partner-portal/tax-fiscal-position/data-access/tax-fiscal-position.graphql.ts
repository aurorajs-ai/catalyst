/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateTaxesFiscalPositionsMutation,
  type BusinessPartnerPortalCreateTaxesFiscalPositionsMutationVariables,
  type BusinessPartnerPortalCreateTaxFiscalPositionMutation,
  type BusinessPartnerPortalCreateTaxFiscalPositionMutationVariables,
  type BusinessPartnerPortalDeleteTaxesFiscalPositionsMutation,
  type BusinessPartnerPortalDeleteTaxesFiscalPositionsMutationVariables,
  type BusinessPartnerPortalDeleteTaxFiscalPositionByIdMutation,
  type BusinessPartnerPortalDeleteTaxFiscalPositionByIdMutationVariables,
  type BusinessPartnerPortalFindTaxFiscalPositionByIdQuery,
  type BusinessPartnerPortalFindTaxFiscalPositionByIdQueryVariables,
  type BusinessPartnerPortalFindTaxFiscalPositionQuery,
  type BusinessPartnerPortalFindTaxFiscalPositionQueryVariables,
  type BusinessPartnerPortalGetTaxesFiscalPositionsQuery,
  type BusinessPartnerPortalGetTaxesFiscalPositionsQueryVariables,
  type BusinessPartnerPortalPaginateTaxesFiscalPositionsQuery,
  type BusinessPartnerPortalPaginateTaxesFiscalPositionsQueryVariables,
  type BusinessPartnerPortalTaxFiscalPositionFieldsFragment,
  type BusinessPartnerPortalUpdateTaxesFiscalPositionsMutation,
  type BusinessPartnerPortalUpdateTaxesFiscalPositionsMutationVariables,
  type BusinessPartnerPortalUpdateTaxFiscalPositionByIdMutation,
  type BusinessPartnerPortalUpdateTaxFiscalPositionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalTaxFiscalPositionFields: TypedDocumentNode<
  BusinessPartnerPortalTaxFiscalPositionFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalTaxFiscalPositionFields on BusinessPartnerPortalTaxFiscalPosition {
    tax {
      id
      rowId
      externalId
      code
      name
      percentage
      taxGroup
      category
      scope
      isActive
    }
    fiscalPosition {
      id
      rowId
      code
      name
      description
      isActive
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateTaxesFiscalPositionsQuery,
  BusinessPartnerPortalPaginateTaxesFiscalPositionsQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateTaxesFiscalPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateTaxesFiscalPositions(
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
  BusinessPartnerPortalGetTaxesFiscalPositionsQuery,
  BusinessPartnerPortalGetTaxesFiscalPositionsQueryVariables
> = gql`
  query BusinessPartnerPortalGetTaxesFiscalPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetTaxesFiscalPositions(query: $query, constraint: $constraint) {
      taxId
      fiscalPositionId
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindTaxFiscalPositionByIdQuery,
  BusinessPartnerPortalFindTaxFiscalPositionByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindTaxFiscalPositionById(
    $taxId: ID
    $fiscalPositionId: ID
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindTaxFiscalPositionById(
      taxId: $taxId
      fiscalPositionId: $fiscalPositionId
      constraint: $constraint
    ) {
      taxId
      fiscalPositionId
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindTaxFiscalPositionQuery,
  BusinessPartnerPortalFindTaxFiscalPositionQueryVariables
> = gql`
  query BusinessPartnerPortalFindTaxFiscalPosition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindTaxFiscalPosition(query: $query, constraint: $constraint) {
      taxId
      fiscalPositionId
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateTaxFiscalPositionMutation,
  BusinessPartnerPortalCreateTaxFiscalPositionMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateTaxFiscalPosition(
    $payload: BusinessPartnerPortalCreateTaxFiscalPositionInput!
  ) {
    businessPartnerPortalCreateTaxFiscalPosition(payload: $payload) {
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;

export const insertMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateTaxesFiscalPositionsMutation,
  BusinessPartnerPortalCreateTaxesFiscalPositionsMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateTaxesFiscalPositions(
    $payload: [BusinessPartnerPortalCreateTaxFiscalPositionInput]!
  ) {
    businessPartnerPortalCreateTaxesFiscalPositions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdMutation,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateTaxFiscalPositionById(
    $payload: BusinessPartnerPortalUpdateTaxFiscalPositionByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateTaxFiscalPositionById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateTaxesFiscalPositionsMutation,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateTaxesFiscalPositions(
    $payload: BusinessPartnerPortalUpdateTaxesFiscalPositionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateTaxesFiscalPositions(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdMutation,
  BusinessPartnerPortalDeleteTaxFiscalPositionByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteTaxFiscalPositionById(
    $taxId: ID!
    $fiscalPositionId: ID!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteTaxFiscalPositionById(
      taxId: $taxId
      fiscalPositionId: $fiscalPositionId
      constraint: $constraint
    ) {
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;

export const deleteMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteTaxesFiscalPositionsMutation,
  BusinessPartnerPortalDeleteTaxesFiscalPositionsMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteTaxesFiscalPositions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteTaxesFiscalPositions(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalTaxFiscalPositionFields
    }
  }
  ${businessPartnerPortalTaxFiscalPositionFields}
`;
