/**
 * Public API of the Report Engine.
 * Consumers import from this barrel only — never from internal files directly.
 * HR-PORTS-001 COMPLY: everything exported here is @aurora-layer only.
 */

// Cube contribution marker (design D13 — single registry, per-BC contributions)
export { ReportCubeContribution } from './report-cube-contribution.js';

// Core types
export type {
  AggregateFunction,
  ColumnDisplay,
  ColumnDisplayType,
  ColumnMeta,
  ColumnType,
  CubeAggregateMeasure,
  CubeDimension,
  CubeFilter,
  CubeJoin,
  CubeMeasure,
  CubeRatioMeasure,
  CubeSystemReport,
  ExecuteReportParams,
  ExecuteReportResult,
  JoinCardinality,
  JoinType,
  ReportAccount,
  ReportCube,
  ReportExpressionTarget,
  ReportFilter,
  ReportFilterOperator,
  ReportFilterTarget,
  ReportFilterValue,
  ReportFilterWidget,
  ReportIntervalTarget,
  ReportPagination,
  ReportResult,
  ReportSelection,
  ReportSort,
  ResultMeta,
  ResultMode,
  TenantColumnDeclaration,
  TooLargeResult,
} from './report-cube.types.js';

// Const maps
export {
  AGGREGATE_FUNCTION,
  COLUMN_TYPE,
  JOIN_CARDINALITY,
  JOIN_TYPE,
  REPORT_FILTER_OPERATOR,
  REPORT_FILTER_WIDGET,
  REPORT_FILTER_WIDGET_OPERATOR,
  RESULT_MODE,
} from './report-cube.types.js';

// Validators
export { validateCubeRegistration } from './report-cube.validator.js';
export { SelectionValidationError, validateReportSelection } from './report-selection.validator.js';

// Filter operator registry
export {
  DIMENSION_FILTER_OPERATORS,
  MEASURE_FILTER_OPERATORS,
  REPORT_FILTER_OPERATORS,
} from './report-filter-operators.js';
export type {
  CompiledPredicate,
  ReportFilterOperatorEntry,
  ReportFilterValueContext,
} from './report-filter-operators.js';

// Selection merge (stored defaults + runtime params)
export { mergeRuntimeIntoSelection } from './report-selection.merge.js';

// Filter compiler (WHERE / HAVING, one path for both result modes)
export { compileReportFilters } from './report-filter.compiler.js';
export type { CompiledFilters } from './report-filter.compiler.js';

// Cardinality guard
export { CardinalityError, checkCardinality } from './report-cardinality.guard.js';

// Builder
export { ReportQueryBuilder, compileMeasureExpression } from './report-query.builder.js';
export type { BuildExecuteOptions, BuilderResult } from './report-query.builder.js';

// Tenant scoper
export { ReportTenantScoper } from './report-tenant.scoper.js';
export type { TenantScopeResult } from './report-tenant.scoper.js';

// Result modes
export { ClientMode } from './result-modes/client-mode.js';
export type { ClientModeConfig, ClientModeExecuteOptions } from './result-modes/client-mode.js';
export { ServerMode } from './result-modes/server-mode.js';
export type { ServerModeExecuteOptions } from './result-modes/server-mode.js';

// Registry + composite entry point
export {
  CARDINALITY_GUARD_TOKEN,
  ExecuteReportService,
  SELECTION_VALIDATOR_TOKEN,
} from './execute-report.service.js';
export { ReportRegistry } from './report-registry.js';

// Read-only pool
export { reportDbPoolProvider } from './report-db-pool.provider.js';
export { REPORT_DB_POOL } from './report-db-pool.token.js';
export { ReportPreflightService } from './report-preflight.service.js';

// Module (imported by consumer BCs)
export { ReportEngineModule } from './report-engine.module.js';
