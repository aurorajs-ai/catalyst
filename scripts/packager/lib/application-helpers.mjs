/**
 * Pure utility helpers shared between the frontend packager and its tests.
 *
 * Extracted so the test file can import them directly (no ts-morph, no FS side
 * effects) and unit-test the conversion logic in isolation.
 */

/**
 * Convert a kebab-case bounded-context directory name to camelCase.
 *
 * Used to derive the navigation-spread identifier, icon-spread identifier, and
 * widget-spread identifier from the filesystem BC name:
 *   'o-auth'          → 'oAuth'       → oAuthNavigation / oAuthIcons
 *   'queue-manager'   → 'queueManager'→ queueManagerNavigation
 *   'sap-integration' → 'sapIntegration'
 *   'iam'             → 'iam'          (single-word: identity)
 *
 * Collapses a dash before ANY character (not just `[a-z]`) so a dash followed by a
 * digit or uppercase letter never leaks through as a literal `-` (which would yield
 * an invalid identifier, e.g. `foo-4bar` → `foo4bar`). Consecutive dashes collapse too.
 *
 * @param {string} kebab - Kebab-case string, e.g. `'queue-manager'`.
 * @returns {string} camelCase equivalent.
 */
export function kebabToCamel(kebab) {
  return kebab.replace(/-+(.)/g, (_, c) => c.toUpperCase());
}
