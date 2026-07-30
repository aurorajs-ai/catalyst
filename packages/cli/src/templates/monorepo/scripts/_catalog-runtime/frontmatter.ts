/**
 * Frontmatter normalization shared by every catalog parser.
 *
 * gray-matter (js-yaml) auto-parses ISO dates into `Date` objects; the catalog
 * contract uses ISO date strings, so coerce `last_updated` back to YYYY-MM-DD.
 */
export function normalizeFrontmatter(
  data: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...data };
  if (out.last_updated instanceof Date) {
    out.last_updated = out.last_updated.toISOString().slice(0, 10);
  }
  return out;
}
