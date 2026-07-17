/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/production-order-position-event.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  rowId
  productionOrderPositionId
  productionOrderPosition {
    id
    rowId
    status
    code
    batch
    roomIds
    equipments
    startDate
    endDate
    totalEstimatedWeight
    totalWeight
    totalKilosProcessed
    totalDuration
  }
  accountId
  account {
    id
    rowId
    type
    code
    email
    username
    isActive
    tags
    scopes
    dApplicationCodes
    dPermissions
    dTenants
    meta
  }
  status
  processId
  process {
    id
    rowId
    name
    isWeightRequired
    isEquipmentRequired
  }
  roomId
  room {
    id
    rowId
    name
  }
  equipmentId
  equipment {
    id
    rowId
    name
    processes {
      id
      rowId
      name
      isWeightRequired
      isEquipmentRequired
    }
    type
  }
  startAt
  endAt
  typeStop
  issueTypeId
  issueType {
    id
    rowId
    name
  }
  totalDuration
  observations
  totalWeight
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateProductionOrderPositionEvents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateProductionOrderPositionEvents(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ProductionPlanningGetProductionOrderPositionEvents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetProductionOrderPositionEvents(
      query: $query
      constraint: $constraint
    ) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindProductionOrderPositionEventById(
    $id: ID
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPositionEventById(
      id: $id
      constraint: $constraint
    ) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindProductionOrderPositionEvent(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindProductionOrderPositionEvent(
      query: $query
      constraint: $constraint
    ) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateProductionOrderPositionEvent (
    $payload: ProductionPlanningCreateProductionOrderPositionEventInput!
  ) {
    productionPlanningCreateProductionOrderPositionEvent (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateProductionOrderPositionEvents(
    $payload: [ProductionPlanningCreateProductionOrderPositionEventInput]!
  ) {
    productionPlanningCreateProductionOrderPositionEvents(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateProductionOrderPositionEventById (
    $payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderPositionEventById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateProductionOrderPositionEvents (
    $payload: ProductionPlanningUpdateProductionOrderPositionEventsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateProductionOrderPositionEvents (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteProductionOrderPositionEventById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderPositionEventById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteProductionOrderPositionEvents (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteProductionOrderPositionEvents (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Queries additionalApis
export const getEventsByAccountProductionOrderPositionEventQuery = gql`
  query ProductionPlanningGetEventsByAccountProductionOrderPositionEvent (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningGetEventsByAccountProductionOrderPositionEvent (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

// Mutation additionalApis
export const finishProductionProductionOrderPositionEventMutation = gql`
  mutation ProductionPlanningFinishProductionProductionOrderPositionEvent(
    $payload: ProductionPlanningUpdateProductionOrderPositionEventByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningFinishProductionProductionOrderPositionEvent(
      payload: $payload
      constraint: $constraint
    )
  }
`;
