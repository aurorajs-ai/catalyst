/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  name
  reference
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateProducts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProducts(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ProductionPlanningGetProducts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProducts(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindProductById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProductById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindProduct(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProduct(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateProduct (
    $payload: ProductionPlanningCreateProductInput!
  ) {
    productionPlanningCreateProduct (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateProducts($payload: [ProductionPlanningCreateProductInput]!) {
    productionPlanningCreateProducts(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateProductById (
    $payload: ProductionPlanningUpdateProductByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateProducts (
    $payload: ProductionPlanningUpdateProductsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProducts (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteProductById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteProducts (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProducts (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
