/**
 * SPEC-14: form field width helpers.
 *
 * Replaces the legacy SPAN_TABLE / pickGridMode / lengthToProportion /
 * calculateFieldColSpan logic in `form-body.eta` with a flat type-based
 * default table, a YAML-level `widget.span` override, and a single-pass
 * auto-expand algorithm that fills the last incomplete row of a container.
 *
 * The grid is uniform 12-column (`grid-cols-1 md:grid-cols-12`) — there
 * are no tiers. `getDefaultSpan` returns an integer in `[1, 12]`;
 * `resolveFieldSpan` honors `widget.span` when declared; `applyAutoExpand`
 * walks a list of spans and expands the last field of any incomplete final
 * row. Containers (form, group, tab) each invoke the auto-expand pass
 * independently.
 */

import type { Property } from './model.js';

import { WidgetType } from './widget-type.js';

const MIN_SPAN = 1;
const MAX_SPAN = 12;

/**
 * Default column span for a property when no `widget.span` override is
 * declared. The table is type-based; `maxLength` is consulted ONLY for
 * `varchar` (the one type where character length is a useful proxy of
 * typical UI width).
 */
export function getDefaultSpan(property: Property): number {
  // Relational widgets — dispatched in form-body.eta — have their own
  // sizing intent that overrides the underlying primitive type.
  const widgetType = property.widget?.type;
  if (widgetType === WidgetType.GRID_SELECT_ELEMENT) return 12;
  if (widgetType === WidgetType.GRID_SELECT_MULTIPLE_ELEMENTS) return 12;
  if (widgetType === WidgetType.ASYNC_SEARCH_SELECT) return 6;
  if (widgetType === WidgetType.SELECT || widgetType === WidgetType.MULTIPLE_SELECT) return 4;

  switch (property.type) {
    case 'array': {
      // Array of enums — same heuristic as enum.
      if (property.arrayOptions?.type === 'enum') {
        const optionCount = property.arrayOptions.enumOptions?.length ?? 0;
        return optionCount > 5 ? 4 : 3;
      }

      return 12;
    }

    case 'bigint':
    case 'decimal':
    case 'float':
    case 'int':
    case 'smallint': {
      return 4;
    }

    case 'boolean':
    case 'date':
    case 'timestamp': {
      return 3;
    }

    case 'char':
    case 'varchar': {
      const maxLen = property.maxLength ?? property.length;
      if (maxLen === undefined || maxLen > 80) return 12;
      if (maxLen <= 30) return 4;
      return 6;
    }

    case 'enum': {
      const optionCount = property.enumOptions?.length ?? 0;
      return optionCount > 5 ? 4 : 3;
    }

    case 'id': {
      // FK with a relational widget already handled above; bare id without
      // widget is not rendered (filtered by form-body.eta), but a defensive
      // default keeps the helper total.
      return 4;
    }

    case 'password': {
      return 6;
    }

    case 'text': {
      return 12;
    }

    default: {
      return 12;
    }
  }
}

/**
 * Resolves the final desktop span for a field: honors `widget.span` when
 * declared, falls back to `getDefaultSpan`. Out-of-range explicit overrides
 * are clamped to `[1, 12]` and surfaced via `console.warn` (defense in
 * depth — the JSON schema also validates the range, but this guard catches
 * pre-schema YAMLs and custom loaders).
 */
export function resolveFieldSpan(property: Property): number {
  const explicit = property.widget?.span;
  if (typeof explicit === 'number') {
    if (explicit < MIN_SPAN || explicit > MAX_SPAN) {
      console.warn(
        `[SPEC-14] widget.span out of range for property '${property.name}': ${explicit}. Clamping to [${MIN_SPAN}, ${MAX_SPAN}].`,
      );

      return Math.max(MIN_SPAN, Math.min(MAX_SPAN, explicit));
    }

    return explicit;
  }

  return getDefaultSpan(property);
}

/**
 * Auto-expand pass over a list of resolved spans for one container (form,
 * group, or tab). Walks left-to-right tracking a row accumulator; wraps
 * when the next span would overflow 12; expands the last field of the
 * container to fill the final row when the row is incomplete (acc < 12
 * after placing the last field).
 *
 * Pure function — invoked once per container, returns a new array of
 * the same length with each entry being the per-field span to emit.
 */
export function applyAutoExpand(spans: number[]): number[] {
  if (spans.length === 0) return [];

  const result: number[] = [...spans];
  let rowAcc = 0;

  for (const span of spans) {
    if (rowAcc + span > MAX_SPAN) rowAcc = 0; // wrap to a fresh row
    rowAcc += span;
    if (rowAcc === MAX_SPAN) rowAcc = 0; // row exactly full → reset for next
  }

  // Final row incomplete? Expand the last field to fill the remainder.
  if (rowAcc > 0 && rowAcc < MAX_SPAN) {
    const lastIdx = spans.length - 1;
    const remaining = MAX_SPAN - (rowAcc - result[lastIdx]);
    result[lastIdx] = remaining;
  }

  return result;
}
