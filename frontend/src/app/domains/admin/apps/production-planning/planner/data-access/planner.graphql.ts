import gql from 'graphql-tag';

/**
 * Hand-written query for the planner board — NOT the generated
 * `production-order-position.graphql` `fields` fragment, which omits the
 * header's product/production-center relations the position card needs.
 * The GraphQL selection alone does NOT eager-load relations on the server:
 * the resolver must send the matching `relations` block in `constraint`
 * (see `plannerResolver`), or `productionOrderHeader` comes back `null` and
 * `accounts` comes back empty. `name`/`surname` of an assigned account live
 * on its `user` relation; the resolver flattens them.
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
        user {
          name
          surname
        }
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
