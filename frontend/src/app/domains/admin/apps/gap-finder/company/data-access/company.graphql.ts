/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCompanyFieldsFragment,
  type GapFinderCreateCompaniesMutation,
  type GapFinderCreateCompaniesMutationVariables,
  type GapFinderCreateCompanyMutation,
  type GapFinderCreateCompanyMutationVariables,
  type GapFinderDeleteCompaniesMutation,
  type GapFinderDeleteCompaniesMutationVariables,
  type GapFinderDeleteCompanyByIdMutation,
  type GapFinderDeleteCompanyByIdMutationVariables,
  type GapFinderFindCompanyByIdQuery,
  type GapFinderFindCompanyByIdQueryVariables,
  type GapFinderFindCompanyQuery,
  type GapFinderFindCompanyQueryVariables,
  type GapFinderGetCompaniesQuery,
  type GapFinderGetCompaniesQueryVariables,
  type GapFinderPaginateCompaniesQuery,
  type GapFinderPaginateCompaniesQueryVariables,
  type GapFinderUpdateCompaniesMutation,
  type GapFinderUpdateCompaniesMutationVariables,
  type GapFinderUpdateCompanyByIdMutation,
  type GapFinderUpdateCompanyByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderCompanyFields: TypedDocumentNode<GapFinderCompanyFieldsFragment, unknown> =
  gql`
    fragment GapFinderCompanyFields on GapFinderCompany {
      rowId
      ticker
      name
      sector
      industry
      country
      cik
      isin
      fiscalYearEnd
      reportingCurrency
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateCompaniesQuery,
  GapFinderPaginateCompaniesQueryVariables
> = gql`
  query GapFinderPaginateCompanies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateCompanies(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetCompaniesQuery,
  GapFinderGetCompaniesQueryVariables
> = gql`
  query GapFinderGetCompanies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetCompanies(query: $query, constraint: $constraint) {
      id
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindCompanyByIdQuery,
  GapFinderFindCompanyByIdQueryVariables
> = gql`
  query GapFinderFindCompanyById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindCompanyById(id: $id, constraint: $constraint) {
      id
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindCompanyQuery,
  GapFinderFindCompanyQueryVariables
> = gql`
  query GapFinderFindCompany($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindCompany(query: $query, constraint: $constraint) {
      id
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateCompanyMutation,
  GapFinderCreateCompanyMutationVariables
> = gql`
  mutation GapFinderCreateCompany($payload: GapFinderCreateCompanyInput!) {
    gapFinderCreateCompany(payload: $payload) {
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateCompaniesMutation,
  GapFinderCreateCompaniesMutationVariables
> = gql`
  mutation GapFinderCreateCompanies($payload: [GapFinderCreateCompanyInput]!) {
    gapFinderCreateCompanies(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateCompanyByIdMutation,
  GapFinderUpdateCompanyByIdMutationVariables
> = gql`
  mutation GapFinderUpdateCompanyById(
    $payload: GapFinderUpdateCompanyByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateCompanyById(payload: $payload, constraint: $constraint) {
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateCompaniesMutation,
  GapFinderUpdateCompaniesMutationVariables
> = gql`
  mutation GapFinderUpdateCompanies(
    $payload: GapFinderUpdateCompaniesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateCompanies(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteCompanyByIdMutation,
  GapFinderDeleteCompanyByIdMutationVariables
> = gql`
  mutation GapFinderDeleteCompanyById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteCompanyById(id: $id, constraint: $constraint) {
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteCompaniesMutation,
  GapFinderDeleteCompaniesMutationVariables
> = gql`
  mutation GapFinderDeleteCompanies($query: QueryStatementInput, $constraint: QueryStatementInput) {
    gapFinderDeleteCompanies(query: $query, constraint: $constraint) {
      ...GapFinderCompanyFields
    }
  }
  ${gapFinderCompanyFields}
`;
