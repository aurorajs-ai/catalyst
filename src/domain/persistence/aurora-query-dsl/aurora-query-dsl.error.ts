/**
 * Thrown by {@link AuroraQueryDslValidator} whenever a query violates the
 * default-deny whitelist — an unknown operator, an unknown block key, a
 * malformed shape, or a raw SQL escape hatch attempt. This is a SECURITY
 * BOUNDARY error: no query that triggers it may reach translation or the
 * database.
 */
export class AuroraQueryDslError extends Error {
  /** Dot-path locating the offending node inside the query statement. */
  readonly path: string;

  constructor(path: string, reason: string) {
    super(`Invalid Aurora Query DSL at "${path}": ${reason}`);
    this.name = 'AuroraQueryDslError';
    this.path = path;
  }
}
