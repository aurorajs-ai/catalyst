import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';

import { checkCardinality } from './report-cardinality.guard.js';
import type {
  ExecuteReportParams,
  ReportAccount,
  ReportResult,
  ReportSelection,
} from './report-cube.types.js';
import { ReportQueryBuilder } from './report-query.builder.js';
import { ReportRegistry } from './report-registry.js';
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
 * Pipeline for each `executeReport` call:
 *   1. Resolve cube from registry (throws NotFoundException if unknown).
 *   1b. Check requiredPermissions — rejects with ForbiddenException if account lacks any.
 *   2. Validate selection against the cube's whitelist (throws SelectionValidationError).
 *   3. Check cardinality — reject unsafe SUM/AVG through many-joins (throws CardinalityError).
 *   4. Scope tenant — build WHERE predicates from account.dTenants (throws UnauthorizedException).
 *   5. Dispatch to ClientMode or ServerMode per `cube.resultMode`.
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

    // Step 2: validate selection against whitelist
    this.selectionValidator.validateReportSelection(cube, selection);

    // Step 3: check cardinality safety
    this.cardinalityGuard.checkCardinality(cube, selection);

    // Step 4: scope tenant predicates
    const { predicates: tenantPredicates, binds: tenantBinds } = this.tenantScoper.buildPredicates(
      cube,
      account,
    );

    const executionBinds = { ...tenantBinds };

    // Step 5: dispatch to result mode
    if (cube.resultMode === 'server') {
      return this.serverMode.execute(cube, selection, tenantPredicates, this.builder, {
        pagination: params.pagination,
        sort: params.sort,
        filters: params.filters,
        binds: executionBinds,
      });
    }

    return this.clientMode.execute(cube, selection, tenantPredicates, this.builder, {
      pagination: params.pagination,
      binds: executionBinds,
    });
  }
}
