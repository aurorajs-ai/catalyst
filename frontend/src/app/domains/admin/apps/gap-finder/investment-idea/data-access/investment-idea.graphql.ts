/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderCreateInvestmentIdeaMutation,
  type GapFinderCreateInvestmentIdeaMutationVariables,
  type GapFinderCreateInvestmentIdeasMutation,
  type GapFinderCreateInvestmentIdeasMutationVariables,
  type GapFinderDeleteInvestmentIdeaByIdMutation,
  type GapFinderDeleteInvestmentIdeaByIdMutationVariables,
  type GapFinderDeleteInvestmentIdeasMutation,
  type GapFinderDeleteInvestmentIdeasMutationVariables,
  type GapFinderFindInvestmentIdeaByIdQuery,
  type GapFinderFindInvestmentIdeaByIdQueryVariables,
  type GapFinderFindInvestmentIdeaQuery,
  type GapFinderFindInvestmentIdeaQueryVariables,
  type GapFinderGetInvestmentIdeasQuery,
  type GapFinderGetInvestmentIdeasQueryVariables,
  type GapFinderInvestmentIdeaFieldsFragment,
  type GapFinderPaginateInvestmentIdeasQuery,
  type GapFinderPaginateInvestmentIdeasQueryVariables,
  type GapFinderUpdateInvestmentIdeaByIdMutation,
  type GapFinderUpdateInvestmentIdeaByIdMutationVariables,
  type GapFinderUpdateInvestmentIdeasMutation,
  type GapFinderUpdateInvestmentIdeasMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderInvestmentIdeaFields: TypedDocumentNode<
  GapFinderInvestmentIdeaFieldsFragment,
  unknown
> = gql`
  fragment GapFinderInvestmentIdeaFields on GapFinderInvestmentIdea {
    rowId
    ticker
    source
    investor
    action
    capturedAt
    raw
    isStudied
    discardCategory
    discardComment
    discardedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateInvestmentIdeasQuery,
  GapFinderPaginateInvestmentIdeasQueryVariables
> = gql`
  query GapFinderPaginateInvestmentIdeas(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: gapFinderPaginateInvestmentIdeas(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetInvestmentIdeasQuery,
  GapFinderGetInvestmentIdeasQueryVariables
> = gql`
  query GapFinderGetInvestmentIdeas($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetInvestmentIdeas(query: $query, constraint: $constraint) {
      id
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindInvestmentIdeaByIdQuery,
  GapFinderFindInvestmentIdeaByIdQueryVariables
> = gql`
  query GapFinderFindInvestmentIdeaById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindInvestmentIdeaById(id: $id, constraint: $constraint) {
      id
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindInvestmentIdeaQuery,
  GapFinderFindInvestmentIdeaQueryVariables
> = gql`
  query GapFinderFindInvestmentIdea($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindInvestmentIdea(query: $query, constraint: $constraint) {
      id
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateInvestmentIdeaMutation,
  GapFinderCreateInvestmentIdeaMutationVariables
> = gql`
  mutation GapFinderCreateInvestmentIdea($payload: GapFinderCreateInvestmentIdeaInput!) {
    gapFinderCreateInvestmentIdea(payload: $payload) {
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateInvestmentIdeasMutation,
  GapFinderCreateInvestmentIdeasMutationVariables
> = gql`
  mutation GapFinderCreateInvestmentIdeas($payload: [GapFinderCreateInvestmentIdeaInput]!) {
    gapFinderCreateInvestmentIdeas(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateInvestmentIdeaByIdMutation,
  GapFinderUpdateInvestmentIdeaByIdMutationVariables
> = gql`
  mutation GapFinderUpdateInvestmentIdeaById(
    $payload: GapFinderUpdateInvestmentIdeaByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateInvestmentIdeaById(payload: $payload, constraint: $constraint) {
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateInvestmentIdeasMutation,
  GapFinderUpdateInvestmentIdeasMutationVariables
> = gql`
  mutation GapFinderUpdateInvestmentIdeas(
    $payload: GapFinderUpdateInvestmentIdeasInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateInvestmentIdeas(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteInvestmentIdeaByIdMutation,
  GapFinderDeleteInvestmentIdeaByIdMutationVariables
> = gql`
  mutation GapFinderDeleteInvestmentIdeaById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteInvestmentIdeaById(id: $id, constraint: $constraint) {
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteInvestmentIdeasMutation,
  GapFinderDeleteInvestmentIdeasMutationVariables
> = gql`
  mutation GapFinderDeleteInvestmentIdeas(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderDeleteInvestmentIdeas(query: $query, constraint: $constraint) {
      ...GapFinderInvestmentIdeaFields
    }
  }
  ${gapFinderInvestmentIdeaFields}
`;
