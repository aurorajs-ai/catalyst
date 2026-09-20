import { checkCardinality } from './report-cardinality.guard.js';
import type { ReportCube } from './report-cube.types.js';
import { validateReportSelection } from './report-selection.validator.js';

/**
 * Validates a cube at registration time:
 *   1. Every referenced table has a `tenantColumns` entry.
 *   2. Every declared `systemReports[].selection` is within the cube's own
 *      whitelist and cardinality-safe.
 *
 * Throws at registration / module-init time — before any SQL is built.
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @throws {Error} naming the first table alias found without a tenantColumns entry,
 *   or the first invalid systemReports instance (cube, instance name, offending field).
 */
export function validateCubeRegistration(cube: ReportCube): void {
  const requiredAliases = collectRequiredTableAliases(cube);

  for (const alias of requiredAliases) {
    if (!cube.tenantColumns[alias]) {
      throw new Error(
        `[ReportEngine] Cube "${cube.key}" is missing a tenantColumns entry for table alias "${alias}". ` +
          `Every table referenced by a cube must declare its tenant column so the engine can enforce ` +
          `tenant scoping (BR-REPORT: tenant-scoping-always). ` +
          `Add tenantColumns["${alias}"] = { column: '<col>', isArray: <boolean> } to the cube definition.`,
      );
    }
  }

  validateSystemReports(cube);
}

/**
 * Validates each declared `systemReports` entry:
 *   - `name` must be unique within the cube (case-sensitive, after trim) — it is
 *     the find-or-create key the seeder uses, so a duplicate would be silently
 *     swallowed at seed time.
 *   - `selection` must pass the cube's own whitelist (`validateReportSelection`)
 *     and the cardinality guard (`checkCardinality`) — the same rules the runtime
 *     applies to any selection, run here so an invalid curated instance fails the
 *     boot instead of execution.
 *
 * @throws {Error} naming the cube, the offending system report instance, and the
 *   underlying violation. The original typed error is preserved as `cause`.
 */
function validateSystemReports(cube: ReportCube): void {
  if (!cube.systemReports || cube.systemReports.length === 0) {
    throw new Error(
      `[ReportEngine] Cube "${cube.key}" does not declare any systemReports. ` +
        `Every registered cube MUST declare at least one curated system report so it stays ` +
        `discoverable in the catalog (BR-REPORT: system-report-required). ` +
        `Add a systemReports: [{ name, selection: { dimensions, measures } }] entry to the cube definition.`,
    );
  }

  const seenNames = new Set<string>();

  for (const systemReport of cube.systemReports) {
    const normalizedName = systemReport.name.trim();
    if (seenNames.has(normalizedName)) {
      throw new Error(
        `[ReportEngine] Cube "${cube.key}": duplicate systemReports name "${normalizedName}". ` +
          `The name is the find-or-create key for seeding — every declared system report must have a unique name.`,
      );
    }
    seenNames.add(normalizedName);

    try {
      validateReportSelection(cube, systemReport.selection);
      checkCardinality(cube, systemReport.selection);
    } catch (error) {
      // The inner message already carries the '[ReportEngine] Cube "…"' prefix —
      // append only the instance context and keep the typed original as cause.
      throw new Error(
        `${(error as Error).message} (declared by system report "${systemReport.name}" — validated at cube registration)`,
        { cause: error },
      );
    }
  }
}

/**
 * Collects all table aliases referenced by the cube that require a tenantColumns entry:
 * - the primary table alias
 * - every join's tableAlias
 */
function collectRequiredTableAliases(cube: ReportCube): string[] {
  const aliases: string[] = [cube.primaryTableAlias];

  if (cube.joins) {
    for (const join of cube.joins) {
      aliases.push(join.tableAlias);
    }
  }

  return aliases;
}
