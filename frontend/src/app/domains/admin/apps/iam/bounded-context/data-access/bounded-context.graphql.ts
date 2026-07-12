/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  root
  sort
  isActive
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query IamPaginateBoundedContexts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateBoundedContexts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query IamGetBoundedContexts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetBoundedContexts(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query IamFindBoundedContextById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindBoundedContextById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query IamFindBoundedContext($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindBoundedContext(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation IamCreateBoundedContext (
    $payload: IamCreateBoundedContextInput!
  ) {
    iamCreateBoundedContext (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation IamCreateBoundedContexts($payload: [IamCreateBoundedContextInput]!) {
    iamCreateBoundedContexts(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation IamUpdateBoundedContextById (
    $payload: IamUpdateBoundedContextByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateBoundedContextById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation IamUpdateBoundedContexts (
    $payload: IamUpdateBoundedContextsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateBoundedContexts (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation IamDeleteBoundedContextById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteBoundedContextById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation IamDeleteBoundedContexts (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteBoundedContexts (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
