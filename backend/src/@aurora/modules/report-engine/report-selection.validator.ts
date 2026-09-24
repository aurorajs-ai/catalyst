import type { CubeFilter, ReportCube, ReportFilter, ReportSelection } from './report-cube.types.js';
import {
  DIMENSION_FILTER_OPERATORS,
  MEASURE_FILTER_OPERATORS,
  REPORT_FILTER_OPERATORS,
} from './report-filter-operators.js';

/**
 * Validates a `ReportSelection` against the cube's whitelist (design D3/D4/D5,
 * spec "Cube instance (selection) validated against whitelist" — supersedes
 * BR-REPORT-002).
 *
 * Checks: every dimension/measure id exists in the cube; every filter id resolves
 * against dimensions ∪ measures ∪ declared filters; every filter's operator is
 * allowed for its target (`eq` for a dimension, `gte` for a measure, one of the
 * declared `operators` for a declared filter); every filter value satisfies that
 * operator's value contract (delegated to the operator registry); filter ids are
 * unique within one filter list; every sort id is a measure key or a dimension key
 * present in `selection.dimensions`.
 *
 * Throws before any SQL is constructed, naming the first offending field.
 *
 * HR-PORTS-001 COMPLY: no imports from @app or @api.
 */
export function validateReportSelection(cube: ReportCube, selection: ReportSelection): void {
  const dimensionKeys = new Set(cube.dimensions.map((d) => d.key));
  const measureKeys = new Set(cube.measures.map((m) => m.key));
  const declaredFiltersByKey = new Map<string, CubeFilter>(
    (cube.filters ?? []).map((f) => [f.key, f]),
  );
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
    validateFilters(cube, selection.filters, dimensionKeys, measureKeys, declaredFiltersByKey);
  }

  if (selection.sort) {
    for (const sortItem of selection.sort) {
      const isMeasure = measureKeys.has(sortItem.id);
      const isSelectedDimension = selection.dimensions.includes(sortItem.id);
      if (!isMeasure && !isSelectedDimension) {
        throw new SelectionValidationError(cube.key, 'sort', sortItem.id, [
          ...measureKeys,
          ...selection.dimensions,
        ]);
      }
    }
  }
}

function validateFilters(
  cube: ReportCube,
  filters: ReportFilter[],
  dimensionKeys: Set<string>,
  measureKeys: Set<string>,
  declaredFiltersByKey: Map<string, CubeFilter>,
): void {
  const seenFilterIds = new Set<string>();

  for (const filter of filters) {
    if (seenFilterIds.has(filter.id)) {
      throw new Error(
        `[ReportEngine] Cube "${cube.key}": duplicate filter id "${filter.id}" within one filter list.`,
      );
    }
    seenFilterIds.add(filter.id);

    if (dimensionKeys.has(filter.id)) {
      assertOperatorAllowed(cube, filter, DIMENSION_FILTER_OPERATORS, 'dimension');
    } else if (measureKeys.has(filter.id)) {
      assertOperatorAllowed(cube, filter, MEASURE_FILTER_OPERATORS, 'measure');
    } else if (declaredFiltersByKey.has(filter.id)) {
      const declared = declaredFiltersByKey.get(filter.id) as CubeFilter;
      assertOperatorAllowed(cube, filter, declared.operators, 'declared filter');
    } else {
      throw new SelectionValidationError(cube.key, 'filter', filter.id, [
        ...dimensionKeys,
        ...measureKeys,
        ...declaredFiltersByKey.keys(),
      ]);
    }

    REPORT_FILTER_OPERATORS[filter.operator].assertValue(filter.value, {
      cubeKey: cube.key,
      filterId: filter.id,
    });
  }
}

function assertOperatorAllowed(
  cube: ReportCube,
  filter: ReportFilter,
  allowedOperators: readonly string[],
  targetDescription: string,
): void {
  if (!allowedOperators.includes(filter.operator)) {
    throw new Error(
      `[ReportEngine] Cube "${cube.key}": filter "${filter.id}" targets a ${targetDescription} ` +
        `but uses operator "${filter.operator}", which is not allowed there. Allowed operators: ` +
        `[${allowedOperators.join(', ')}].`,
    );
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
