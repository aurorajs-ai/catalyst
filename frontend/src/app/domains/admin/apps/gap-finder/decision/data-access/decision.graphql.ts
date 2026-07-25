/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateDecisionMutation,
  type GapFinderCreateDecisionMutationVariables,
  type GapFinderCreateDecisionsMutation,
  type GapFinderCreateDecisionsMutationVariables,
  type GapFinderDecisionFieldsFragment,
  type GapFinderDeleteDecisionByIdMutation,
  type GapFinderDeleteDecisionByIdMutationVariables,
  type GapFinderDeleteDecisionsMutation,
  type GapFinderDeleteDecisionsMutationVariables,
  type GapFinderFindDecisionByIdQuery,
  type GapFinderFindDecisionByIdQueryVariables,
  type GapFinderFindDecisionQuery,
  type GapFinderFindDecisionQueryVariables,
  type GapFinderGetDecisionsQuery,
  type GapFinderGetDecisionsQueryVariables,
  type GapFinderPaginateDecisionsQuery,
  type GapFinderPaginateDecisionsQueryVariables,
  type GapFinderUpdateDecisionByIdMutation,
  type GapFinderUpdateDecisionByIdMutationVariables,
  type GapFinderUpdateDecisionsMutation,
  type GapFinderUpdateDecisionsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderDecisionFields: TypedDocumentNode<GapFinderDecisionFieldsFragment, unknown> =
  gql`
    fragment GapFinderDecisionFields on GapFinderDecision {
      rowId
      studyId
      study {
        id
        rowId
        studyDate
        price
        marketCap
        enterpriseValue
        peTtm
        peFwd
        evEbitda
        evSales
        pFcf
        peg
        fcfYield
        netDebtEbitda
        debtEquity
        interestCoverage
        peerMedianPeFwd
        peerMedianEvEbitda
        peerMedianNetDebtEbitda
        sectorAvgPe
        marketAvgPe
        marketSentimentPct
        sectorSentimentPct
        assetSentimentPct
        sentimentContext
        compositeScore
        verdict
        fairValueLow
        fairValueBase
        fairValueHigh
        upsideBasePct
        thesisSummary
        sectorOutlook
        fullReport
      }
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
      outcome
      comment
      discardCategory
      waitKind
      interestPriceLow
      interestPriceHigh
      ownThesis
      killCriteria
      priceAtDecision
      benchmarkSector
      benchmarkMarket
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateDecisionsQuery,
  GapFinderPaginateDecisionsQueryVariables
> = gql`
  query GapFinderPaginateDecisions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateDecisions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetDecisionsQuery,
  GapFinderGetDecisionsQueryVariables
> = gql`
  query GapFinderGetDecisions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetDecisions(query: $query, constraint: $constraint) {
      id
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindDecisionByIdQuery,
  GapFinderFindDecisionByIdQueryVariables
> = gql`
  query GapFinderFindDecisionById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindDecisionById(id: $id, constraint: $constraint) {
      id
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindDecisionQuery,
  GapFinderFindDecisionQueryVariables
> = gql`
  query GapFinderFindDecision($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindDecision(query: $query, constraint: $constraint) {
      id
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateDecisionMutation,
  GapFinderCreateDecisionMutationVariables
> = gql`
  mutation GapFinderCreateDecision($payload: GapFinderCreateDecisionInput!) {
    gapFinderCreateDecision(payload: $payload) {
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateDecisionsMutation,
  GapFinderCreateDecisionsMutationVariables
> = gql`
  mutation GapFinderCreateDecisions($payload: [GapFinderCreateDecisionInput]!) {
    gapFinderCreateDecisions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateDecisionByIdMutation,
  GapFinderUpdateDecisionByIdMutationVariables
> = gql`
  mutation GapFinderUpdateDecisionById(
    $payload: GapFinderUpdateDecisionByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateDecisionById(payload: $payload, constraint: $constraint) {
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateDecisionsMutation,
  GapFinderUpdateDecisionsMutationVariables
> = gql`
  mutation GapFinderUpdateDecisions(
    $payload: GapFinderUpdateDecisionsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateDecisions(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteDecisionByIdMutation,
  GapFinderDeleteDecisionByIdMutationVariables
> = gql`
  mutation GapFinderDeleteDecisionById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteDecisionById(id: $id, constraint: $constraint) {
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteDecisionsMutation,
  GapFinderDeleteDecisionsMutationVariables
> = gql`
  mutation GapFinderDeleteDecisions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    gapFinderDeleteDecisions(query: $query, constraint: $constraint) {
      ...GapFinderDecisionFields
    }
  }
  ${gapFinderDecisionFields}
`;
