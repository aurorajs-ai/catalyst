/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/product.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ProductionPlanningCreateProductMutation,
  type ProductionPlanningCreateProductMutationVariables,
  type ProductionPlanningDeleteProductByIdMutation,
  type ProductionPlanningDeleteProductByIdMutationVariables,
  type ProductionPlanningFindProductByIdQuery,
  type ProductionPlanningFindProductByIdQueryVariables,
  type ProductionPlanningFindProductQuery,
  type ProductionPlanningFindProductQueryVariables,
  type ProductionPlanningGetProductsQuery,
  type ProductionPlanningGetProductsQueryVariables,
  type ProductionPlanningPaginateProductsQuery,
  type ProductionPlanningPaginateProductsQueryVariables,
  type ProductionPlanningProductFieldsFragment,
  type ProductionPlanningUpdateProductByIdMutation,
  type ProductionPlanningUpdateProductByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const productionPlanningProductFields: TypedDocumentNode<
  ProductionPlanningProductFieldsFragment,
  unknown
> = gql`
  fragment ProductionPlanningProductFields on ProductionPlanningProduct {
    rowId
    name
    reference
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ProductionPlanningPaginateProductsQuery,
  ProductionPlanningPaginateProductsQueryVariables
> = gql`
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

export const getQuery: TypedDocumentNode<
  ProductionPlanningGetProductsQuery,
  ProductionPlanningGetProductsQueryVariables
> = gql`
  query ProductionPlanningGetProducts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProducts(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductFields
    }
  }
  ${productionPlanningProductFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ProductionPlanningFindProductByIdQuery,
  ProductionPlanningFindProductByIdQueryVariables
> = gql`
  query ProductionPlanningFindProductById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindProductById(id: $id, constraint: $constraint) {
      id
      ...ProductionPlanningProductFields
    }
  }
  ${productionPlanningProductFields}
`;

export const findQuery: TypedDocumentNode<
  ProductionPlanningFindProductQuery,
  ProductionPlanningFindProductQueryVariables
> = gql`
  query ProductionPlanningFindProduct(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProduct(query: $query, constraint: $constraint) {
      id
      ...ProductionPlanningProductFields
    }
  }
  ${productionPlanningProductFields}
`;

export const createMutation: TypedDocumentNode<
  ProductionPlanningCreateProductMutation,
  ProductionPlanningCreateProductMutationVariables
> = gql`
  mutation ProductionPlanningCreateProduct($payload: ProductionPlanningCreateProductInput!) {
    productionPlanningCreateProduct(payload: $payload) {
      ...ProductionPlanningProductFields
    }
  }
  ${productionPlanningProductFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ProductionPlanningUpdateProductByIdMutation,
  ProductionPlanningUpdateProductByIdMutationVariables
> = gql`
  mutation ProductionPlanningUpdateProductById(
    $payload: ProductionPlanningUpdateProductByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductById(payload: $payload, constraint: $constraint) {
      ...ProductionPlanningProductFields
    }
  }
  ${productionPlanningProductFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ProductionPlanningDeleteProductByIdMutation,
  ProductionPlanningDeleteProductByIdMutationVariables
> = gql`
  mutation ProductionPlanningDeleteProductById($id: ID!, $constraint: QueryStatementInput) {
    productionPlanningDeleteProductById(id: $id, constraint: $constraint) {
      ...ProductionPlanningProductFields
    }
  }
  ${productionPlanningProductFields}
`;
