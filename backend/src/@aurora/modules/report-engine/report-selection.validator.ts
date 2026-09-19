import type { ReportCube, ReportSelection } from './report-cube.types.js';

/**
 * Validates a `ReportSelection` against the cube's whitelist.
 *
 * Checks dimensions, measures, filter ids, and sort ids. Throws a typed error
 * naming the first offending field before any SQL is constructed.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 *
 * @throws {Error} naming the offending field that is not in the cube whitelist.
 */
export function validateReportSelection(cube: ReportCube, selection: ReportSelection): void {
  const dimensionKeys = new Set(cube.dimensions.map((d) => d.key));
  const measureKeys = new Set(cube.measures.map((m) => m.key));
  const allColumnKeys = new Set([...dimensionKeys, ...measureKeys]);

  for (const dimKey of selection.dimensions) {
    if (!dimensionKeys.has(dimKey)) {
      throw new SelectionValidationError(cube.key, 'dimension', dimKey, [...dimensionKeys]);
    }
  }

  for (const measureKey of selection.measures) {
    if (!measureKeys.has(measureKey)) {
      throw new SelectionValidationError(cube.key, 'measure', measureKey, [...measureKeys]);
    }
  }

  if (selection.filters) {
    for (const filter of selection.filters) {
      if (!allColumnKeys.has(filter.id)) {
        throw new SelectionValidationError(cube.key, 'filter', filter.id, [...allColumnKeys]);
      }
    }
  }

  if (selection.sort) {
    for (const sortItem of selection.sort) {
      if (!allColumnKeys.has(sortItem.id)) {
        throw new SelectionValidationError(cube.key, 'sort', sortItem.id, [...allColumnKeys]);
      }
    }
  }
}

/** Typed error for selection whitelist violations. */
export class SelectionValidationError extends Error {
  readonly cubeKey: string;
  readonly fieldType: string;
  readonly offendingField: string;

  constructor(cubeKey: string, fieldType: string, offendingField: string, allowed: string[]) {
    super(
      `[ReportEngine] Cube "${cubeKey}": ${fieldType} field "${offendingField}" is not in the cube whitelist. ` +
        `Allowed ${fieldType} fields: [${allowed.join(', ')}]. ` +
        `Every field in the selection must be declared in the cube definition (BR-REPORT: selection whitelist validation).`,
    );
    this.name = 'SelectionValidationError';
    this.cubeKey = cubeKey;
    this.fieldType = fieldType;
    this.offendingField = offendingField;
  }
}
