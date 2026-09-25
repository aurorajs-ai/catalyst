import { Injectable, UnauthorizedException } from '@nestjs/common';

import type { ReportAccount, ReportCube, TenantColumnDeclaration } from './report-cube.types.js';

/** Result of building tenant predicates for a cube + account pair. */
export interface TenantScopeResult {
  /** SQL WHERE predicate strings (already parametrized, AND-joined by the builder). */
  predicates: string[];
  /** Named bind parameters for the predicates. Keys are referenced in the predicates. */
  binds: Record<string, unknown>;
}

/**
 * Builds tenant-scoping WHERE predicates for every table referenced by a cube.
 *
 * Design (D3 in design.md):
 * - Scalar tenant column (isArray=false): `col IN (:bindKey)`
 * - Array tenant column (isArray=true):   `col && ARRAY[:bindKey]`
 * - Nullable array (nullable=true):       `col IS NULL OR col && ARRAY[:bindKey]`
 *
 * One predicate is generated per DECLARED entry in `cube.tenantColumns` — an alias
 * (primary or joined) with no entry gets NO predicate of its own (D1: an entry per alias
 * is optional). A predicate on the primary table already scopes every row its joins
 * produce, so a cube commonly declares only the primary alias (see `accounts-by-role`,
 * whose `ra`/`r` joins carry no tenant column and declare no entry).
 *
 * The account is required. An absent account or empty dTenants throws BEFORE any
 * SQL is constructed (BR-REPORT: tenant-scoping-always; spec: unauthenticated call rejected).
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 * The account arrives as a plain `ReportAccount` interface, not an IAM model import.
 *
 * @throws {UnauthorizedException} when account is absent or dTenants is empty.
 */
@Injectable()
export class ReportTenantScoper {
  buildPredicates(cube: ReportCube, account: ReportAccount): TenantScopeResult {
    this.assertAuthenticated(account);

    const predicates: string[] = [];
    const binds: Record<string, unknown> = {};

    for (const [tableAlias, tenantDecl] of Object.entries(cube.tenantColumns)) {
      const bindKey = this.bindKeyForAlias(tableAlias);
      binds[bindKey] = account.dTenants;

      const predicate = this.buildPredicate(tenantDecl, bindKey);
      predicates.push(predicate);
    }

    return { predicates, binds };
  }

  // ---------------------------------------------------------------------------
  // Authentication guard
  // ---------------------------------------------------------------------------

  private assertAuthenticated(account: ReportAccount): void {
    if (!account) {
      throw new UnauthorizedException({
        statusCode: 401,
        message:
          '[ReportEngine] executeReport requires an authenticated account. No account provided (BR-REPORT: tenant-scoping-always).',
      });
    }

    if (!account.dTenants || account.dTenants.length === 0) {
      throw new UnauthorizedException({
        statusCode: 403,
        message:
          '[ReportEngine] The authenticated account has no accessible tenants (dTenants is empty). ' +
          'Reports cannot be executed without at least one tenant in scope (BR-REPORT: tenant-scoping-always).',
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Predicate builders — parametrized, never interpolated
  // ---------------------------------------------------------------------------

  private buildPredicate(tenantDecl: TenantColumnDeclaration, bindKey: string): string {
    const col = tenantDecl.column;

    if (!tenantDecl.isArray) {
      // Scalar FK: col = ANY($bindKey)
      //
      // Uses NAMED bind syntax ($name) — ReportQueryBuilder.toPositionalParams translates
      // this to pg's native positional form ($1, $2, …) immediately before execution, so
      // this scoper needed ZERO changes across the Sequelize→pg cutover (F3). NOT replacements
      // (:name), which would send a literal ":" to PostgreSQL ("syntax error at or near ':'").
      // NOT `col IN ($bindKey)` — bind mode passes the array as a single bound value, not an
      // expanded list, so `IN ($x)` would match only if the column literally equals the array.
      // PostgreSQL's `= ANY($x)` accepts a bound array natively and expands it correctly.
      const scalarPredicate = `${col} = ANY($${bindKey})`;

      if (tenantDecl.nullable) {
        // NULL means "visible to all tenants" (global records) — mirrors the array
        // branch below. Without this, a scalar nullable tenant column silently
        // excludes global rows from every report (fails closed, no leak, but wrong).
        return `(${col} IS NULL OR ${scalarPredicate})`;
      }

      return scalarPredicate;
    }

    // Array column: && overlap operator (hooks GIN index).
    //
    // Design D3 specifies `tenant_col && $dTenants` (named bind syntax) — bind the JS array
    // directly, no ARRAY[] constructor wrapper. `col && ARRAY[$bind]` wraps an already-array
    // bound value into uuid[][] which PostgreSQL rejects with a type mismatch.
    const overlapPredicate = `${col} && $${bindKey}`;

    if (tenantDecl.nullable) {
      // NULL means "visible to all tenants" (global records).
      // GIN does NOT cover NULLs, so we add an explicit IS NULL branch.
      return `(${col} IS NULL OR ${overlapPredicate})`;
    }

    return overlapPredicate;
  }

  // ---------------------------------------------------------------------------
  // Bind key naming — deterministic, safe for SQL parameter names
  // ---------------------------------------------------------------------------

  /**
   * Derives a stable bind key from a table alias.
   * Replaces non-alphanumeric characters so the key is safe as a SQL bind name.
   * Example: 'order_items' → 'dTenants_order_items'
   */
  private bindKeyForAlias(tableAlias: string): string {
    const sanitized = tableAlias.replace(/[^a-zA-Z0-9]/g, '_');
    return `dTenants_${sanitized}`;
  }
}
