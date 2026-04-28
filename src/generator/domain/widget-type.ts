import type { ValueOf } from './types.js';

/**
 * Frontend widget kinds rendered for a property with a `widget` block.
 *
 * Single source of truth — the const-as-type pattern lets you reference
 * a widget kind both as a runtime value (`WidgetType.SELECT === 'select'`)
 * and as a TypeScript type (`WidgetType` is the union of literal strings).
 */
export const WidgetType = {
  ASYNC_SEARCH_MULTIPLE_SELECT: 'async-search-multiple-select',
  ASYNC_SEARCH_SELECT: 'async-search-select',
  GRID_ELEMENTS_MANAGER: 'grid-elements-manager',
  GRID_SELECT_ELEMENT: 'grid-select-element',
  GRID_SELECT_MULTIPLE_ELEMENTS: 'grid-select-multiple-elements',
  MULTIPLE_SELECT: 'multiple-select',
  SEARCH_SELECT: 'search-select',
  SELECT: 'select',
} as const;

export type WidgetType = ValueOf<typeof WidgetType>;
