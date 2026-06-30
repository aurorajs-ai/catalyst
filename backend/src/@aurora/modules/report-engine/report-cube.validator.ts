import type { ReportCube } from './report-cube.types';

/**
 * Validates that every table referenced by a cube has a `tenantColumns` entry.
 *
 * A cube is non-executable if any of its tables (primary + joined) lacks a
 * tenant column declaration, because the engine cannot construct the mandatory
 * tenant predicate for that table (BR-REPORT: tenant-scoping-always invariant).
 *
 * Throws at registration / module-init time — before any SQL is built.
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @throws {Error} naming the first table alias found without a tenantColumns entry.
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
