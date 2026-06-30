/**
 * Public API of the Report Engine.
 * Consumers import from this barrel only — never from internal files directly.
 * HR-PORTS-001 COMPLY: everything exported here is @aurora-layer only.
 */

// Token + registration helper
export { AURORA_REPORT, createReportAccumulator, provideReport } from './aurora-report.token';

// Core types
export type {
  AggregateFunction,
  ColumnFilter,
  ColumnMeta,
  ColumnType,
  CubeDimension,
  CubeJoin,
  CubeMeasure,
  ExecuteReportParams,
  ExecuteReportResult,
  JoinCardinality,
  JoinType,
  PaginationInput,
  ReportAccount,
  ReportCube,
  ReportResult,
  ReportSelection,
  ResultMeta,
  ResultMode,
  SortingState,
  TenantColumnDeclaration,
  TimeGrain,
  TooLargeResult,
} from './report-cube.types';

// Const maps
export {
  AGGREGATE_FUNCTION,
  COLUMN_TYPE,
  JOIN_CARDINALITY,
  JOIN_TYPE,
  RESULT_MODE,
  TIME_GRAIN,
} from './report-cube.types';

// Validators
export { validateCubeRegistration } from './report-cube.validator';
export { SelectionValidationError, validateReportSelection } from './report-selection.validator';

// Cardinality guard
export { CardinalityError, checkCardinality } from './report-cardinality.guard';

// Builder
export { ReportQueryBuilder } from './report-query.builder';
export type { BuildExecuteOptions, BuilderResult } from './report-query.builder';

// Tenant scoper
export { ReportTenantScoper } from './report-tenant.scoper';
export type { TenantScopeResult } from './report-tenant.scoper';

// Result modes
export { ClientMode } from './result-modes/client-mode';
export type { ClientModeConfig, ClientModeExecuteOptions } from './result-modes/client-mode';
export { ServerMode } from './result-modes/server-mode';
export type { ServerModeExecuteOptions } from './result-modes/server-mode';

// Registry + composite entry point
export {
  CARDINALITY_GUARD_TOKEN,
  ExecuteReportService,
  SELECTION_VALIDATOR_TOKEN,
} from './execute-report.service';
export { ReportRegistry } from './report-registry';

// Read-only pool
export { reportDbPoolProvider } from './report-db-pool.provider';
export { REPORT_DB_POOL } from './report-db-pool.token';
export { ReportPreflightService } from './report-preflight.service';

// Module (imported by consumer BCs)
export { ReportEngineModule } from './report-engine.module';
