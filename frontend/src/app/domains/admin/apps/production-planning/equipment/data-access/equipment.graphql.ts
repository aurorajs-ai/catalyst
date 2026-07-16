/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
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
  productionCenterId
  productionCenter {
    id
    rowId
    name
  }
  roomId
  room {
    id
    rowId
    name
  }
  createdAt
  updatedAt
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateEquipments(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateEquipments(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery = gql`
  query ProductionPlanningGetEquipments(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetEquipments(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindEquipmentById($id: ID, $constraint: QueryStatementInput) {
    object: productionPlanningFindEquipmentById(id: $id, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindEquipment(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipment(query: $query, constraint: $constraint) {
      id
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateEquipment (
    $payload: ProductionPlanningCreateEquipmentInput!
  ) {
    productionPlanningCreateEquipment (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateEquipments($payload: [ProductionPlanningCreateEquipmentInput]!) {
    productionPlanningCreateEquipments(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateEquipmentById (
    $payload: ProductionPlanningUpdateEquipmentByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateEquipments (
    $payload: ProductionPlanningUpdateEquipmentsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipments (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteEquipmentById (
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipmentById (
      id: $id
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteEquipments (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipments (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
