/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCheckScriptProcedureMutation,
  type ToolsCheckScriptProcedureMutationVariables,
  type ToolsDeleteProcedureByIdMutation,
  type ToolsDeleteProcedureByIdMutationVariables,
  type ToolsDeleteProceduresMutation,
  type ToolsDeleteProceduresMutationVariables,
  type ToolsDownScriptProcedureMutation,
  type ToolsDownScriptProcedureMutationVariables,
  type ToolsFindProcedureByIdQuery,
  type ToolsFindProcedureByIdQueryVariables,
  type ToolsFindProcedureQuery,
  type ToolsFindProcedureQueryVariables,
  type ToolsGetProceduresQuery,
  type ToolsGetProceduresQueryVariables,
  type ToolsPaginateProceduresQuery,
  type ToolsPaginateProceduresQueryVariables,
  type ToolsProcedureFieldsFragment,
  type ToolsRunScriptsProcedureMutation,
  type ToolsRunScriptsProcedureMutationVariables,
  type ToolsUpdateProcedureByIdMutation,
  type ToolsUpdateProcedureByIdMutationVariables,
  type ToolsUpdateProceduresMutation,
  type ToolsUpdateProceduresMutationVariables,
  type ToolsUpScriptProcedureMutation,
  type ToolsUpScriptProcedureMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsProcedureFields: TypedDocumentNode<ToolsProcedureFieldsFragment, unknown> = gql`
  fragment ToolsProcedureFields on ToolsProcedure {
    rowId
    name
    type
    version
    isActive
    isExecuted
    isUpdated
    upScript
    downScript
    sort
    hash
    executedAt
    checkedAt
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateProceduresQuery,
  ToolsPaginateProceduresQueryVariables
> = gql`
  query ToolsPaginateProcedures($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateProcedures(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetProceduresQuery,
  ToolsGetProceduresQueryVariables
> = gql`
  query ToolsGetProcedures($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetProcedures(query: $query, constraint: $constraint) {
      id
      ...ToolsProcedureFields
    }
  }
  ${toolsProcedureFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindProcedureByIdQuery,
  ToolsFindProcedureByIdQueryVariables
> = gql`
  query ToolsFindProcedureById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindProcedureById(id: $id, constraint: $constraint) {
      id
      ...ToolsProcedureFields
    }
  }
  ${toolsProcedureFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindProcedureQuery,
  ToolsFindProcedureQueryVariables
> = gql`
  query ToolsFindProcedure($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindProcedure(query: $query, constraint: $constraint) {
      id
      ...ToolsProcedureFields
    }
  }
  ${toolsProcedureFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateProcedureByIdMutation,
  ToolsUpdateProcedureByIdMutationVariables
> = gql`
  mutation ToolsUpdateProcedureById(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateProcedureById(payload: $payload, constraint: $constraint) {
      ...ToolsProcedureFields
    }
  }
  ${toolsProcedureFields}
`;

export const updateMutation: TypedDocumentNode<
  ToolsUpdateProceduresMutation,
  ToolsUpdateProceduresMutationVariables
> = gql`
  mutation ToolsUpdateProcedures(
    $payload: ToolsUpdateProceduresInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsUpdateProcedures(payload: $payload, query: $query, constraint: $constraint) {
      ...ToolsProcedureFields
    }
  }
  ${toolsProcedureFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteProcedureByIdMutation,
  ToolsDeleteProcedureByIdMutationVariables
> = gql`
  mutation ToolsDeleteProcedureById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteProcedureById(id: $id, constraint: $constraint) {
      ...ToolsProcedureFields
    }
  }
  ${toolsProcedureFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteProceduresMutation,
  ToolsDeleteProceduresMutationVariables
> = gql`
  mutation ToolsDeleteProcedures($query: QueryStatementInput, $constraint: QueryStatementInput) {
    toolsDeleteProcedures(query: $query, constraint: $constraint) {
      ...ToolsProcedureFields
    }
  }
  ${toolsProcedureFields}
`;
// Mutation additionalApis
export const upScriptProcedureMutation: TypedDocumentNode<
  ToolsUpScriptProcedureMutation,
  ToolsUpScriptProcedureMutationVariables
> = gql`
  mutation ToolsUpScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;
export const downScriptProcedureMutation: TypedDocumentNode<
  ToolsDownScriptProcedureMutation,
  ToolsDownScriptProcedureMutationVariables
> = gql`
  mutation ToolsDownScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsDownScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;
export const checkScriptProcedureMutation: TypedDocumentNode<
  ToolsCheckScriptProcedureMutation,
  ToolsCheckScriptProcedureMutationVariables
> = gql`
  mutation ToolsCheckScriptProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsCheckScriptProcedure(payload: $payload, constraint: $constraint)
  }
`;
export const runScriptsProcedureMutation: TypedDocumentNode<
  ToolsRunScriptsProcedureMutation,
  ToolsRunScriptsProcedureMutationVariables
> = gql`
  mutation ToolsRunScriptsProcedure(
    $payload: ToolsUpdateProcedureByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsRunScriptsProcedure(payload: $payload, constraint: $constraint)
  }
`;
