/**
 * Frontend cell-renderer registry for report columns (D4 — dependency inversion by name).
 *
 * The backend cube references a bespoke renderer by a serializable string key
 * (`display.cellRenderer`). The frontend owns all function-typed parts; the
 * registry resolves the key to a `CellFactory` at build-column time.
 *
 * Usage:
 *   provideReportCellRenderer('severityBadge', (info) => auroraRenderComponent(SeverityBadgeCell, {}));
 *
 * Fallback behavior (D5): an unregistered key produces undefined so the caller
 * falls back to columnType/role rendering — never throws.
 */
import type { AuroraCellContext } from '../../components/data-table/lib/table-engine';

/** Factory function type: receives an Aurora cell context and returns a renderable value. */
export type ReportCellFactory = (ctx: AuroraCellContext<unknown[]>) => unknown;

// Module-level registry (global singleton — one per Angular application).
const REGISTRY = new Map<string, ReportCellFactory>();

/**
 * Registers a cell renderer factory under the given key.
 *
 * Idempotent: registering the same key twice overwrites the previous factory
 * (last-write-wins), so hot-module replacement and repeated calls are safe.
 *
 * @param key     Unique renderer key referenced in the cube's `display.cellRenderer`.
 * @param factory Factory function that produces the cell content.
 */
export function provideReportCellRenderer(key: string, factory: ReportCellFactory): void {
  REGISTRY.set(key, factory);
}

/**
 * Resolves a registered cell renderer by key.
 *
 * Returns the factory when found, `undefined` when the key is not registered
 * (graceful degradation — callers fall back to columnType/role rendering).
 *
 * @param key  Renderer key from `display.cellRenderer`.
 */
export function resolveReportCellRenderer(key: string): ReportCellFactory | undefined {
  return REGISTRY.get(key);
}

/**
 * Returns all registered keys (useful for debugging / diagnostics).
 */
export function listRegisteredRenderers(): string[] {
  return Array.from(REGISTRY.keys());
}
