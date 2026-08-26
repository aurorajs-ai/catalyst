/**
 * Semantic color token for a status badge. The module that owns the enum decides which status
 * takes which color; `@aurora` only knows how to paint a token.
 */
export type StatusColor =
  'gray' | 'red' | 'orange' | 'amber' | 'yellow' | 'green' | 'blue' | 'purple' | 'pink';

/** Maps every value of an enum to its color, e.g. `{ PENDING: 'gray', DONE: 'blue' }`. */
export type StatusColorMap = Record<string, StatusColor>;

/** Color for a status the map does not cover — a new enum value renders neutral, never unstyled. */
export const FALLBACK_STATUS_COLOR: StatusColor = 'gray';

/**
 * Tailwind classes per color token, for light and dark themes.
 *
 * Must stay a literal lookup table (never a template-built `bg-${color}-100`): Tailwind's JIT
 * scanner reads the source text, so a class name it cannot see is a class name it does not emit,
 * and the badge renders unstyled.
 */
export const STATUS_COLOR_CLASSES: Record<StatusColor, string> = {
  gray: 'bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-300',
  red: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
  orange: 'bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300',
  amber: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-300',
  green: 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-300',
  blue: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  purple: 'bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300',
  pink: 'bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300',
};

/** Resolves the color a status takes under `colors`, falling back to the neutral token. */
export function resolveStatusColor(
  colors: StatusColorMap,
  status: string | null | undefined,
): StatusColor {
  if (status === null || status === undefined || status === '') {
    return FALLBACK_STATUS_COLOR;
  }

  return colors[status] ?? FALLBACK_STATUS_COLOR;
}
