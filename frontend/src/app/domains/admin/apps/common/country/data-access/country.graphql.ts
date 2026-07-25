/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type CommonAdministrativeAreasCountryQuery,
  type CommonAdministrativeAreasCountryQueryVariables,
  type CommonCountryFieldsFragment,
  type CommonCreateCountriesMutation,
  type CommonCreateCountriesMutationVariables,
  type CommonCreateCountryMutation,
  type CommonCreateCountryMutationVariables,
  type CommonDeleteCountriesMutation,
  type CommonDeleteCountriesMutationVariables,
  type CommonDeleteCountryByIdMutation,
  type CommonDeleteCountryByIdMutationVariables,
  type CommonFindCountryByIdQuery,
  type CommonFindCountryByIdQueryVariables,
  type CommonFindCountryQuery,
  type CommonFindCountryQueryVariables,
  type CommonGetCountriesQuery,
  type CommonGetCountriesQueryVariables,
  type CommonPaginateCountriesQuery,
  type CommonPaginateCountriesQueryVariables,
  type CommonUpdateCountriesMutation,
  type CommonUpdateCountriesMutationVariables,
  type CommonUpdateCountryByIdMutation,
  type CommonUpdateCountryByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const commonCountryFields: TypedDocumentNode<CommonCountryFieldsFragment, unknown> = gql`
  fragment CommonCountryFields on CommonCountry {
    rowId
    iso3166Alpha2
    iso3166Alpha3
    iso3166Numeric
    customCode
    prefix
    image
    sort
    administrativeAreas
    latitude
    longitude
    zoom
    mapType
    createdAt
    updatedAt
    name
    slug
    administrativeAreaLevel1
    administrativeAreaLevel2
    administrativeAreaLevel3
    translatedLocales
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  CommonPaginateCountriesQuery,
  CommonPaginateCountriesQueryVariables
> = gql`
  query CommonPaginateCountries($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: commonPaginateCountries(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  CommonGetCountriesQuery,
  CommonGetCountriesQueryVariables
> = gql`
  query CommonGetCountries($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: commonGetCountries(query: $query, constraint: $constraint) {
      id
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;

export const findByIdQuery: TypedDocumentNode<
  CommonFindCountryByIdQuery,
  CommonFindCountryByIdQueryVariables
> = gql`
  query CommonFindCountryById($id: ID, $constraint: QueryStatementInput) {
    object: commonFindCountryById(id: $id, constraint: $constraint) {
      id
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;

export const findQuery: TypedDocumentNode<CommonFindCountryQuery, CommonFindCountryQueryVariables> =
  gql`
    query CommonFindCountry($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: commonFindCountry(query: $query, constraint: $constraint) {
        id
        ...CommonCountryFields
      }
    }
    ${commonCountryFields}
  `;

export const createMutation: TypedDocumentNode<
  CommonCreateCountryMutation,
  CommonCreateCountryMutationVariables
> = gql`
  mutation CommonCreateCountry($payload: CommonCreateCountryInput!) {
    commonCreateCountry(payload: $payload) {
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;

export const insertMutation: TypedDocumentNode<
  CommonCreateCountriesMutation,
  CommonCreateCountriesMutationVariables
> = gql`
  mutation CommonCreateCountries($payload: [CommonCreateCountryInput]!) {
    commonCreateCountries(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  CommonUpdateCountryByIdMutation,
  CommonUpdateCountryByIdMutationVariables
> = gql`
  mutation CommonUpdateCountryById(
    $payload: CommonUpdateCountryByIdInput!
    $constraint: QueryStatementInput
  ) {
    commonUpdateCountryById(payload: $payload, constraint: $constraint) {
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;

export const updateMutation: TypedDocumentNode<
  CommonUpdateCountriesMutation,
  CommonUpdateCountriesMutationVariables
> = gql`
  mutation CommonUpdateCountries(
    $payload: CommonUpdateCountriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    commonUpdateCountries(payload: $payload, query: $query, constraint: $constraint) {
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  CommonDeleteCountryByIdMutation,
  CommonDeleteCountryByIdMutationVariables
> = gql`
  mutation CommonDeleteCountryById($id: ID!, $constraint: QueryStatementInput) {
    commonDeleteCountryById(id: $id, constraint: $constraint) {
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;

export const deleteMutation: TypedDocumentNode<
  CommonDeleteCountriesMutation,
  CommonDeleteCountriesMutationVariables
> = gql`
  mutation CommonDeleteCountries($query: QueryStatementInput, $constraint: QueryStatementInput) {
    commonDeleteCountries(query: $query, constraint: $constraint) {
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;
// Queries additionalApis
export const administrativeAreasCountryQuery: TypedDocumentNode<
  CommonAdministrativeAreasCountryQuery,
  CommonAdministrativeAreasCountryQueryVariables
> = gql`
  query CommonAdministrativeAreasCountry(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    commonAdministrativeAreasCountry(query: $query, constraint: $constraint) {
      ...CommonCountryFields
    }
  }
  ${commonCountryFields}
`;
