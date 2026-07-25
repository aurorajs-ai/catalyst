/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderAnnualFinancialFieldsFragment,
  type GapFinderCreateAnnualFinancialMutation,
  type GapFinderCreateAnnualFinancialMutationVariables,
  type GapFinderCreateAnnualFinancialsMutation,
  type GapFinderCreateAnnualFinancialsMutationVariables,
  type GapFinderDeleteAnnualFinancialByIdMutation,
  type GapFinderDeleteAnnualFinancialByIdMutationVariables,
  type GapFinderDeleteAnnualFinancialsMutation,
  type GapFinderDeleteAnnualFinancialsMutationVariables,
  type GapFinderFindAnnualFinancialByIdQuery,
  type GapFinderFindAnnualFinancialByIdQueryVariables,
  type GapFinderFindAnnualFinancialQuery,
  type GapFinderFindAnnualFinancialQueryVariables,
  type GapFinderGetAnnualFinancialsQuery,
  type GapFinderGetAnnualFinancialsQueryVariables,
  type GapFinderPaginateAnnualFinancialsQuery,
  type GapFinderPaginateAnnualFinancialsQueryVariables,
  type GapFinderUpdateAnnualFinancialByIdMutation,
  type GapFinderUpdateAnnualFinancialByIdMutationVariables,
  type GapFinderUpdateAnnualFinancialsMutation,
  type GapFinderUpdateAnnualFinancialsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderAnnualFinancialFields: TypedDocumentNode<
  GapFinderAnnualFinancialFieldsFragment,
  unknown
> = gql`
  fragment GapFinderAnnualFinancialFields on GapFinderAnnualFinancial {
    rowId
    companyId
    company {
      id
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
    }
    fiscalYear
    revenue
    ebitda
    ebit
    netIncome
    fcf
    totalDebt
    netDebt
    cash
    equity
    sharesOutstanding
    grossMargin
    ebitdaMargin
    netMargin
    roic
    roe
    filingDate
    fiscalPeriodEnd
    reportedCurrency
    source
    ingestedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateAnnualFinancialsQuery,
  GapFinderPaginateAnnualFinancialsQueryVariables
> = gql`
  query GapFinderPaginateAnnualFinancials(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateAnnualFinancials(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetAnnualFinancialsQuery,
  GapFinderGetAnnualFinancialsQueryVariables
> = gql`
  query GapFinderGetAnnualFinancials(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: gapFinderGetAnnualFinancials(query: $query, constraint: $constraint) {
      id
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindAnnualFinancialByIdQuery,
  GapFinderFindAnnualFinancialByIdQueryVariables
> = gql`
  query GapFinderFindAnnualFinancialById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAnnualFinancialById(id: $id, constraint: $constraint) {
      id
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindAnnualFinancialQuery,
  GapFinderFindAnnualFinancialQueryVariables
> = gql`
  query GapFinderFindAnnualFinancial(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: gapFinderFindAnnualFinancial(query: $query, constraint: $constraint) {
      id
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateAnnualFinancialMutation,
  GapFinderCreateAnnualFinancialMutationVariables
> = gql`
  mutation GapFinderCreateAnnualFinancial($payload: GapFinderCreateAnnualFinancialInput!) {
    gapFinderCreateAnnualFinancial(payload: $payload) {
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateAnnualFinancialsMutation,
  GapFinderCreateAnnualFinancialsMutationVariables
> = gql`
  mutation GapFinderCreateAnnualFinancials($payload: [GapFinderCreateAnnualFinancialInput]!) {
    gapFinderCreateAnnualFinancials(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateAnnualFinancialByIdMutation,
  GapFinderUpdateAnnualFinancialByIdMutationVariables
> = gql`
  mutation GapFinderUpdateAnnualFinancialById(
    $payload: GapFinderUpdateAnnualFinancialByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAnnualFinancialById(payload: $payload, constraint: $constraint) {
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateAnnualFinancialsMutation,
  GapFinderUpdateAnnualFinancialsMutationVariables
> = gql`
  mutation GapFinderUpdateAnnualFinancials(
    $payload: GapFinderUpdateAnnualFinancialsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAnnualFinancials(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteAnnualFinancialByIdMutation,
  GapFinderDeleteAnnualFinancialByIdMutationVariables
> = gql`
  mutation GapFinderDeleteAnnualFinancialById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteAnnualFinancialById(id: $id, constraint: $constraint) {
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteAnnualFinancialsMutation,
  GapFinderDeleteAnnualFinancialsMutationVariables
> = gql`
  mutation GapFinderDeleteAnnualFinancials(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteAnnualFinancials(query: $query, constraint: $constraint) {
      ...GapFinderAnnualFinancialFields
    }
  }
  ${gapFinderAnnualFinancialFields}
`;
