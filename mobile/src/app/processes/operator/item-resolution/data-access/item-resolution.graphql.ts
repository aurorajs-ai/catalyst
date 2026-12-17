import { gql, type TypedDocumentNode } from '@apollo/client/core';
import type {
  FixtureItemResolutionErrorStateQuery,
  FixtureItemResolutionErrorStateQueryVariables,
  FixtureItemResolutionFindQuery,
  FixtureItemResolutionFindQueryVariables,
  FixtureItemResolutionPaginateQuery,
  FixtureItemResolutionPaginateQueryVariables,
  FixtureItemResolutionResolveMutation,
  FixtureItemResolutionResolveMutationVariables,
} from '../../../../aurora.types';

/** The `ERROR` state of the fixture machine, found by its code: a client never holds state ids. */
export const errorStateQuery: TypedDocumentNode<
  FixtureItemResolutionErrorStateQuery,
  FixtureItemResolutionErrorStateQueryVariables
> = gql`
  query FixtureItemResolutionErrorState($query: QueryStatementInput) {
    automationFindStateMachineState(query: $query) {
      id
      code
    }
  }
`;

export const paginateQuery: TypedDocumentNode<
  FixtureItemResolutionPaginateQuery,
  FixtureItemResolutionPaginateQueryVariables
> = gql`
  query FixtureItemResolutionPaginate($query: QueryStatementInput) {
    fixturePaginateStatefulItems(query: $query) {
      total
      count
      rows
    }
  }
`;

export const findQuery: TypedDocumentNode<
  FixtureItemResolutionFindQuery,
  FixtureItemResolutionFindQueryVariables
> = gql`
  query FixtureItemResolutionFind($id: ID) {
    fixtureFindStatefulItemById(id: $id) {
      id
      code
      channel
      stateId
    }
  }
`;

/** `photo` is an `Upload`: the transport sends it as a multipart request. */
export const resolveMutation: TypedDocumentNode<
  FixtureItemResolutionResolveMutation,
  FixtureItemResolutionResolveMutationVariables
> = gql`
  mutation FixtureItemResolutionResolve($payload: FixtureResolveStatefulItemInput!) {
    fixtureResolveStatefulItem(payload: $payload) {
      id
      stateId
      quantity
      photo
    }
  }
`;
