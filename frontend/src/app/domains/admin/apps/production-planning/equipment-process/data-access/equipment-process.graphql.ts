/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/equipment-process.aurora.yaml
 */
import gql from 'graphql-tag';

export const fields = `
  equipment {
    id
    rowId
    name
    type
  }
  process {
    id
    rowId
    name
    isWeightRequired
    isEquipmentRequired
  }
`;

// default methods
export const paginationQuery = gql`
  query ProductionPlanningPaginateEquipmentsProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: productionPlanningPaginateEquipmentsProcesses(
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
  query ProductionPlanningGetEquipmentsProcesses(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: productionPlanningGetEquipmentsProcesses(query: $query, constraint: $constraint) {
      equipmentId
      processId
      #FIELDS
    }
  }
`;

export const findByIdQuery = gql`
  query ProductionPlanningFindEquipmentProcessById(
    $equipmentId: ID
    $processId: ID
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipmentProcessById(
      equipmentId: $equipmentId
      processId: $processId
      constraint: $constraint
    ) {
      equipmentId
      processId
      #FIELDS
    }
  }
`;

export const findQuery = gql`
  query ProductionPlanningFindEquipmentProcess(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: productionPlanningFindEquipmentProcess(query: $query, constraint: $constraint) {
      equipmentId
      processId
      #FIELDS
    }
  }
`;

export const createMutation = gql`
  mutation ProductionPlanningCreateEquipmentProcess (
    $payload: ProductionPlanningCreateEquipmentProcessInput!
  ) {
    productionPlanningCreateEquipmentProcess (
      payload: $payload
    ) {
      ${fields}
    }
  }
`;

export const insertMutation = gql`
  mutation ProductionPlanningCreateEquipmentsProcesses(
    $payload: [ProductionPlanningCreateEquipmentProcessInput]!
  ) {
    productionPlanningCreateEquipmentsProcesses(payload: $payload)
  }
`;

export const updateByIdMutation = gql`
  mutation ProductionPlanningUpdateEquipmentProcessById (
    $payload: ProductionPlanningUpdateEquipmentProcessByIdInput!
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentProcessById (
      payload: $payload
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const updateMutation = gql`
  mutation ProductionPlanningUpdateEquipmentsProcesses (
    $payload: ProductionPlanningUpdateEquipmentsProcessesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningUpdateEquipmentsProcesses (
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteByIdMutation = gql`
  mutation ProductionPlanningDeleteEquipmentProcessById (
    $equipmentId: ID!
    $processId: ID!
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipmentProcessById (
      equipmentId: $equipmentId
      processId: $processId
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;

export const deleteMutation = gql`
  mutation ProductionPlanningDeleteEquipmentsProcesses (
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    productionPlanningDeleteEquipmentsProcesses (
      query: $query
      constraint: $constraint
    ) {
      ${fields}
    }
  }
`;
