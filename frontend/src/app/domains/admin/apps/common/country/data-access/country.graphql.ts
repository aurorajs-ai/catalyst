/**
 * @aurora-catalyst-generated
 * @source cliter/common/country.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
`;

// default methods
export const paginationQuery = gql`
  query CommonPaginateCountries($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: commonPaginateCountries(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query CommonGetCountries($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: commonGetCountries(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query CommonFindCountryById($id: ID, $constraint: QueryStatementInput) {
    object: commonFindCountryById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query CommonFindCountry($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: commonFindCountry(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation CommonCreateCountry (
    $payload: CommonCreateCountryInput!
  ) {
    commonCreateCountry (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation CommonCreateCountries($payload: [CommonCreateCountryInput]!) {
    commonCreateCountries(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation CommonUpdateCountryById (
    $payload: CommonUpdateCountryByIdInput!
    $constraint: QueryStatementInput
  ) {
    commonUpdateCountryById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation CommonUpdateCountries (
    $payload: CommonUpdateCountriesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    commonUpdateCountries (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation CommonDeleteCountryById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    commonDeleteCountryById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation CommonDeleteCountries (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    commonDeleteCountries (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
export const administrativeAreasCountryQuery = gql`
  query CommonAdministrativeAreasCountry (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    commonAdministrativeAreasCountry (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
