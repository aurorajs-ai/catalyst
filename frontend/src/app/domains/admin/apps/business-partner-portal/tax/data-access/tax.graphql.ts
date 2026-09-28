/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type BusinessPartnerPortalCreateTaxMutation,
  type BusinessPartnerPortalCreateTaxMutationVariables,
  type BusinessPartnerPortalDeleteTaxByIdMutation,
  type BusinessPartnerPortalDeleteTaxByIdMutationVariables,
  type BusinessPartnerPortalDeleteTaxesMutation,
  type BusinessPartnerPortalDeleteTaxesMutationVariables,
  type BusinessPartnerPortalFindTaxByIdQuery,
  type BusinessPartnerPortalFindTaxByIdQueryVariables,
  type BusinessPartnerPortalFindTaxQuery,
  type BusinessPartnerPortalFindTaxQueryVariables,
  type BusinessPartnerPortalGetTaxesQuery,
  type BusinessPartnerPortalGetTaxesQueryVariables,
  type BusinessPartnerPortalPaginateTaxesQuery,
  type BusinessPartnerPortalPaginateTaxesQueryVariables,
  type BusinessPartnerPortalTaxFieldsFragment,
  type BusinessPartnerPortalUpdateTaxByIdMutation,
  type BusinessPartnerPortalUpdateTaxByIdMutationVariables,
  type BusinessPartnerPortalUpdateTaxesMutation,
  type BusinessPartnerPortalUpdateTaxesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const businessPartnerPortalTaxFields: TypedDocumentNode<
  BusinessPartnerPortalTaxFieldsFragment,
  unknown
> = gql`
  fragment BusinessPartnerPortalTaxFields on BusinessPartnerPortalTax {
    rowId
    externalId
    code
    name
    percentage
    taxGroupId
    taxGroup {
      id
      rowId
      code
      name
      isActive
    }
    category
    scope
    countryId
    country {
      id
      rowId
      iso3166Alpha2
      iso3166Alpha3
      iso3166Numeric
      externalId
      prefix
      image
      sort
      administrativeAreas
      latitude
      longitude
      zoom
      mapType
      name
      slug
      administrativeAreaLevel1
      administrativeAreaLevel2
      administrativeAreaLevel3
    }
    fiscalPositions {
      id
      rowId
      code
      name
      description
      isActive
    }
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  BusinessPartnerPortalPaginateTaxesQuery,
  BusinessPartnerPortalPaginateTaxesQueryVariables
> = gql`
  query BusinessPartnerPortalPaginateTaxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: businessPartnerPortalPaginateTaxes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  BusinessPartnerPortalGetTaxesQuery,
  BusinessPartnerPortalGetTaxesQueryVariables
> = gql`
  query BusinessPartnerPortalGetTaxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: businessPartnerPortalGetTaxes(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;

export const findByIdQuery: TypedDocumentNode<
  BusinessPartnerPortalFindTaxByIdQuery,
  BusinessPartnerPortalFindTaxByIdQueryVariables
> = gql`
  query BusinessPartnerPortalFindTaxById($id: ID, $constraint: QueryStatementInput) {
    object: businessPartnerPortalFindTaxById(id: $id, constraint: $constraint) {
      id
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;

export const findQuery: TypedDocumentNode<
  BusinessPartnerPortalFindTaxQuery,
  BusinessPartnerPortalFindTaxQueryVariables
> = gql`
  query BusinessPartnerPortalFindTax(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: businessPartnerPortalFindTax(query: $query, constraint: $constraint) {
      id
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;

export const createMutation: TypedDocumentNode<
  BusinessPartnerPortalCreateTaxMutation,
  BusinessPartnerPortalCreateTaxMutationVariables
> = gql`
  mutation BusinessPartnerPortalCreateTax($payload: BusinessPartnerPortalCreateTaxInput!) {
    businessPartnerPortalCreateTax(payload: $payload) {
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateTaxByIdMutation,
  BusinessPartnerPortalUpdateTaxByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateTaxById(
    $payload: BusinessPartnerPortalUpdateTaxByIdInput!
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateTaxById(payload: $payload, constraint: $constraint) {
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;

export const updateMutation: TypedDocumentNode<
  BusinessPartnerPortalUpdateTaxesMutation,
  BusinessPartnerPortalUpdateTaxesMutationVariables
> = gql`
  mutation BusinessPartnerPortalUpdateTaxes(
    $payload: BusinessPartnerPortalUpdateTaxesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalUpdateTaxes(payload: $payload, query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteTaxByIdMutation,
  BusinessPartnerPortalDeleteTaxByIdMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteTaxById($id: ID!, $constraint: QueryStatementInput) {
    businessPartnerPortalDeleteTaxById(id: $id, constraint: $constraint) {
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;

export const deleteMutation: TypedDocumentNode<
  BusinessPartnerPortalDeleteTaxesMutation,
  BusinessPartnerPortalDeleteTaxesMutationVariables
> = gql`
  mutation BusinessPartnerPortalDeleteTaxes(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    businessPartnerPortalDeleteTaxes(query: $query, constraint: $constraint) {
      ...BusinessPartnerPortalTaxFields
    }
  }
  ${businessPartnerPortalTaxFields}
`;
