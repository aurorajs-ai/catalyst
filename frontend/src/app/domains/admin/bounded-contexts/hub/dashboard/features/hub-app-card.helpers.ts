/**
 * Pure helper functions for HubAppCardComponent.
 * Extracted to enable direct unit testing without Angular TestBed.
 */

/**
 * Returns the icon URL if it's a non-null, non-empty, non-whitespace string; null otherwise.
 * Null signals the template to show the letter-based fallback instead.
 */
export function resolveAppIcon(icon: string | null | undefined): string | null {
  return icon?.trim() ? icon.trim() : null;
}

/**
 * Returns the first letter of the app name in uppercase.
 * Used as the text fallback avatar when `icon` is null.
 */
export function buildIconFallback(name: string): string {
  if (!name) return '';
  return name.charAt(0).toUpperCase();
}

/**
 * Returns an inline CSS style object that sets the card's top accent color.
 * Returns an empty object when color is null/undefined so the CSS variable
 * for the platform primary color takes effect via the default stylesheet rule.
 */
export function buildCardAccentStyle(
  color: string | null | undefined,
): Record<string, string> {
  if (!color) return {};
  return { borderTopColor: color };
}
