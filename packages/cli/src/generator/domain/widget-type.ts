import type { ValueOf } from './types.js';

/**
 * Frontend widget kinds for properties with a `widget` block.
 * Const-as-type: usable as runtime value (`WidgetType.SELECT === 'select'`) and
 * as a TS type (`WidgetType` is the union of literal strings).
 */
export const WidgetType = {
  ASYNC_MULTIPLE_SEARCH_SELECT: 'async-multiple-search-select',
  ASYNC_SEARCH_SELECT: 'async-search-select',
  COLOR_PICKER: 'color-picker',
  DIALOG_STRING_LIST: 'dialog-string-list',
  GRID_ELEMENTS_MANAGER: 'grid-elements-manager',
  GRID_SELECT_ELEMENT: 'grid-select-element',
  GRID_SELECT_MULTIPLE_ELEMENTS: 'grid-select-multiple-elements',
  INLINE_STRING_LIST: 'inline-string-list',
  MULTIPLE_SEARCH_SELECT: 'multiple-search-select',
  MULTIPLE_SELECT: 'multiple-select',
  SEARCH_SELECT: 'search-select',
  SELECT: 'select',
} as const;

export type WidgetType = ValueOf<typeof WidgetType>;
