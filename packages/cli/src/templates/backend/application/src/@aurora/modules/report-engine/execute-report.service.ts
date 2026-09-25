import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';

import { checkCardinality } from './report-cardinality.guard.js';
import type {
  ExecuteReportParams,
  ReportAccount,
  ReportResult,
  ReportSelection,
} from './report-cube.types.js';
import { compileReportFilters } from './report-filter.compiler.js';
import { ReportQueryBuilder } from './report-query.builder.js';
import { ReportRegistry } from './report-registry.js';
import { mergeRuntimeIntoSelection } from './report-selection.merge.js';
import { validateReportSelection } from './report-selection.validator.js';
import { ReportTenantScoper } from './report-tenant.scoper.js';
import { ClientMode } from './result-modes/client-mode.js';
import { ServerMode } from './result-modes/server-mode.js';

/** DI tokens for the duck-typed validator/guard dependencies. */
export const SELECTION_VALIDATOR_TOKEN = 'REPORT_SELECTION_VALIDATOR';
export const CARDINALITY_GUARD_TOKEN = 'REPORT_CARDINALITY_GUARD';

/**
 * Composite entry point for the report engine.
 *
 * Pipeline for each `executeReport` call (design D2/D6 — ONE compilation path
 * shared by both result modes):
 *   1. Resolve cube from registry (throws NotFoundException if unknown).
 *   1b. Check requiredPermissions — rejects with ForbiddenException if account lacks any.
 *   2. Merge stored selection with runtime params into the EFFECTIVE selection
 *      (`mergeRuntimeIntoSelection`) — a runtime filter replaces the stored filter
 *      with the same id; a non-empty runtime sort replaces the stored sort.
 *   3. Validate the effective selection against the cube's whitelist (throws
 *      SelectionValidationError) — validation runs on the MERGED selection, so a
 *      bad stored default and a bad runtime value fail identically.
 *   4. Check cardinality on the effective selection (throws CardinalityError).
 *   5. Scope tenant — build WHERE predicates from account.dTenants (throws
 *      UnauthorizedException); tenantColumns MAY be empty (D1) — no predicate then.
 *   6. Compile the effective filters (`compileReportFilters`) and the effective
 *      sort (`builder.buildOrderBy`) — identical for client and server (D6).
 *   7. Dispatch to ClientMode or ServerMode per `cube.resultMode`, each receiving
 *      the SAME compiled `{ extraWhere, extraHaving, orderBy, binds }`; the mode
 *      decides only between the capped single query and the COUNT + paginated pair.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
@Injectable()
export class ExecuteReportService {
  constructor(
    private readonly registry: ReportRegistry,
    @Inject(SELECTION_VALIDATOR_TOKEN)
    private readonly selectionValidator: {
      validateReportSelection: typeof validateReportSelection;
    },
    @Inject(CARDINALITY_GUARD_TOKEN)
    private readonly cardinalityGuard: { checkCardinality: typeof checkCardinality },
    private readonly tenantScoper: ReportTenantScoper,
    private readonly clientMode: ClientMode,
    private readonly serverMode: ServerMode,
    private readonly builder: ReportQueryBuilder,
  ) {}

  async executeReport(
    key: string,
    selection: ReportSelection,
    account: ReportAccount,
    params: ExecuteReportParams,
  ): Promise<ReportResult> {
    // Step 1: resolve cube
    const cube = this.registry.findByKey(key);

    if (!cube) {
      throw new NotFoundException(
        `[ReportEngine] Report cube "${key}" is not registered. ` +
          `Ensure the BC that owns this cube registers it via ReportEngineModule.forFeature([cube]) in its module imports.`,
      );
    }

    // Step 1b: enforce cube-level required permissions (AND semantics).
    // This is a security boundary: if the cube exposes data from a domain the
    // account has no read access to, reject before any SQL is built.
    if (cube.requiredPermissions?.length) {
      const missingPermissions = cube.requiredPermissions.filter(
        (permission) => !account.permissions.includes(permission),
      );

      if (missingPermissions.length > 0) {
        throw new ForbiddenException(
          `[ReportEngine] Access denied for cube "${key}". ` +
            `This report exposes data that requires the following permission(s): ${missingPermissions.join(', ')}. ` +
            `The authenticated account does not hold them.`,
        );
      }
    }

    // Step 2: merge stored defaults with runtime params into the effective selection.
    const effectiveSelection = mergeRuntimeIntoSelection(selection, params);

    // Step 3: validate the EFFECTIVE selection against the whitelist.
    this.selectionValidator.validateReportSelection(cube, effectiveSelection);

    // Step 4: check cardinality safety on the effective selection.
    this.cardinalityGuard.checkCardinality(cube, effectiveSelection);

    // Step 5: scope tenant predicates (fail-closed regardless of tenantColumns size).
    const { predicates: tenantPredicates, binds: tenantBinds } = this.tenantScoper.buildPredicates(
      cube,
      account,
    );

    // Step 6: compile the effective filters + sort — ONE path for both modes.
    const compiledFilters = compileReportFilters(cube, effectiveSelection.filters ?? []);
    const orderBy = this.builder.buildOrderBy(
      cube,
      effectiveSelection,
      effectiveSelection.sort ?? [],
    );

    const executionBinds = { ...tenantBinds, ...compiledFilters.binds };

    const compiledOptions = {
      pagination: params.pagination,
      binds: executionBinds,
      extraWhere: compiledFilters.where,
      extraHaving: compiledFilters.having,
      orderBy,
    };

    // Step 7: dispatch to result mode — both modes receive the SAME compiled plan.
    if (cube.resultMode === 'server') {
      return this.serverMode.execute(
        cube,
        effectiveSelection,
        tenantPredicates,
        this.builder,
        compiledOptions,
      );
    }

    return this.clientMode.execute(
      cube,
      effectiveSelection,
      tenantPredicates,
      this.builder,
      compiledOptions,
    );
  }
}
