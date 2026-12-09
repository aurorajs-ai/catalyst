/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FiscalCreateTaxMutation,
  type FiscalCreateTaxMutationVariables,
  type FiscalDeleteTaxByIdMutation,
  type FiscalDeleteTaxByIdMutationVariables,
  type FiscalDeleteTaxesMutation,
  type FiscalDeleteTaxesMutationVariables,
  type FiscalFindTaxByIdQuery,
  type FiscalFindTaxByIdQueryVariables,
  type FiscalFindTaxQuery,
  type FiscalFindTaxQueryVariables,
  type FiscalGetTaxesQuery,
  type FiscalGetTaxesQueryVariables,
  type FiscalPaginateTaxesQuery,
  type FiscalPaginateTaxesQueryVariables,
  type FiscalTaxFieldsFragment,
  type FiscalUpdateTaxByIdMutation,
  type FiscalUpdateTaxByIdMutationVariables,
  type FiscalUpdateTaxesMutation,
  type FiscalUpdateTaxesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fiscalTaxFields: TypedDocumentNode<FiscalTaxFieldsFragment, unknown> = gql`
  fragment FiscalTaxFields on FiscalTax {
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
    administrativeAreaLevel1Id
    administrativeAreaLevel1 {
      id
      rowId
      code
      externalId
      name
      slug
      latitude
      longitude
      zoom
      mapType
    }
    positions {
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
  FiscalPaginateTaxesQuery,
  FiscalPaginateTaxesQueryVariables
> = gql`
  query FiscalPaginateTaxes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: fiscalPaginateTaxes(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<FiscalGetTaxesQuery, FiscalGetTaxesQueryVariables> = gql`
  query FiscalGetTaxes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fiscalGetTaxes(query: $query, constraint: $constraint) {
      id
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FiscalFindTaxByIdQuery,
  FiscalFindTaxByIdQueryVariables
> = gql`
  query FiscalFindTaxById($id: ID, $constraint: QueryStatementInput) {
    object: fiscalFindTaxById(id: $id, constraint: $constraint) {
      id
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;

export const findQuery: TypedDocumentNode<FiscalFindTaxQuery, FiscalFindTaxQueryVariables> = gql`
  query FiscalFindTax($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fiscalFindTax(query: $query, constraint: $constraint) {
      id
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;

export const createMutation: TypedDocumentNode<
  FiscalCreateTaxMutation,
  FiscalCreateTaxMutationVariables
> = gql`
  mutation FiscalCreateTax($payload: FiscalCreateTaxInput!) {
    fiscalCreateTax(payload: $payload) {
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  FiscalUpdateTaxByIdMutation,
  FiscalUpdateTaxByIdMutationVariables
> = gql`
  mutation FiscalUpdateTaxById(
    $payload: FiscalUpdateTaxByIdInput!
    $constraint: QueryStatementInput
  ) {
    fiscalUpdateTaxById(payload: $payload, constraint: $constraint) {
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;

export const updateMutation: TypedDocumentNode<
  FiscalUpdateTaxesMutation,
  FiscalUpdateTaxesMutationVariables
> = gql`
  mutation FiscalUpdateTaxes(
    $payload: FiscalUpdateTaxesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fiscalUpdateTaxes(payload: $payload, query: $query, constraint: $constraint) {
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FiscalDeleteTaxByIdMutation,
  FiscalDeleteTaxByIdMutationVariables
> = gql`
  mutation FiscalDeleteTaxById($id: ID!, $constraint: QueryStatementInput) {
    fiscalDeleteTaxById(id: $id, constraint: $constraint) {
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;

export const deleteMutation: TypedDocumentNode<
  FiscalDeleteTaxesMutation,
  FiscalDeleteTaxesMutationVariables
> = gql`
  mutation FiscalDeleteTaxes($query: QueryStatementInput, $constraint: QueryStatementInput) {
    fiscalDeleteTaxes(query: $query, constraint: $constraint) {
      ...FiscalTaxFields
    }
  }
  ${fiscalTaxFields}
`;
