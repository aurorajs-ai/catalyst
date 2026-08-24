import gql from 'graphql-tag';

/**
 * Hand-written query for the planner board — NOT the generated
 * `production-order-position.graphql` `fields` fragment, which omits the
 * header's product/production-center relations the position card needs.
 * `accounts` stays on the raw `IamAccount` projection (no name/surname there
 * — only the `get-operator-accounts` port DTO carries those, see
 * `getOperatorAccountsQuery` below), so assigned-chip labels fall back to
 * `username`.
 */
export const getPositionsForPlannerQuery = gql`
  query ProductionPlanningGetPositionsForPlanner(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionOrderPositions(query: $query, constraint: $constraint) {
      id
      code
      status
      batch
      totalWeight
      totalProcessedWeight
      accounts {
        id
        username
        email
      }
      productionOrderHeaderId
      productionOrderHeader {
        id
        productionCenterId
        totalEstimatedWeight
        totalProcessedWeight
        estimatedEndDate
        productionCenter {
          id
          name
        }
        product {
          id
          name
          reference
        }
      }
    }
  }
`;

export const getOperatorAccountsQuery = gql`
  query ProductionPlanningGetOperatorAccountsForPlanner {
    productionPlanningGetOperatorAccountsProductionOrderPosition {
      id
      username
      email
      name
      surname
    }
  }
`;
