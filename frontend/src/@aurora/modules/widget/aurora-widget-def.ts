import type { Type } from '@angular/core';
import type { WidgetCategory } from './widget-category';

/**
 * Optional drill-down affordance rendered by the dashboard tile (design D9).
 * When present, the tile renders an `<a [routerLink]>` that navigates to the
 * source screen. Absent → no affordance rendered, keeping the tile chrome clean.
 * The route is BC-supplied config, never an import — HR-PORTS-001 holds.
 */
export interface AuroraWidgetLink {
  /** Router path, e.g. `'/iam/accounts'`. */
  route: string;
  /**
   * Optional full i18n key for the link's visible label (e.g. `'o-auth.access-token.Title'`).
   * When omitted the dashboard page defaults to `'dashboard.widgets.SeeFullList'`
   * ("Ver listado completo" / "See full list"). Must be a full key (scope included as
   * the first dot-segment) — never a literal display string.
   */
  label?: string;
}

/**
 * Cell span constraints for a dashboard widget.
 * Enforced by the grid facade (`<au-dashboard-grid>`) at render time.
 */
export interface AuroraWidgetSpan {
  minCols: number;
  maxCols: number;
  minRows: number;
  maxRows: number;
  defaultCols: number;
  defaultRows: number;
}

/**
 * Result of validating a widget instance's per-instance configuration (design D3).
 * A discriminated union: `valid: true` carries no payload; `valid: false` carries the
 * human-facing reasons the value was rejected (structural shape, stale version, …).
 */
export type WidgetConfigValidation = { valid: true } | { valid: false; reasons: string[] };

/**
 * Optional per-instance configuration contract a widget definition MAY declare (design D3,
 * HR-PORTS-001). The framework treats the configuration value itself as `unknown`: it carries
 * no type owned by any bounded context, so a BC can publish a configurable widget without the
 * framework — or the dashboard — importing that BC. There is no configuration-schema catalog in
 * the database and no new validation library; the contract is plain TypeScript, co-located with
 * the widget definition.
 */
export interface AuroraWidgetConfigContract {
  /** The contract's current version. A configuration whose own `version` differs is stale. */
  version: number;
  /**
   * Decides whether `config` is acceptable for THIS contract version. `context` is an optional,
   * owner-supplied semantic context (e.g. a report widget's filter descriptors and result
   * columns) — the framework never builds it and never inspects its shape.
   */
  validateConfig: (config: unknown, context?: unknown) => WidgetConfigValidation;
  /**
   * Lazy editor factory — like `component`, kept out of the eager bundle. Resolves to a
   * standalone component that declares a `config` input (the initial value, `null` when adding)
   * and two outputs, `confirmed` (the new configuration) and `cancelled`.
   */
  editor: () => Promise<Type<unknown>>;
}

/**
 * Contract that a bounded context publishes to declare a dashboard widget.
 *
 * Design decision D1: flat interface (not abstract base class) so the contract
 * is structural — any object satisfying the shape is a valid widget declaration.
 * Calques `NavItem` field conventions (`translation`, optional `permission`).
 */
export interface AuroraWidgetDef {
  /** Namespaced, globally unique. The BC owns its namespace (e.g. `'hub.launcher'`). */
  id: string;
  /** i18n key resolved by Transloco. Same convention as `NavItem.translation`. */
  translation: string;
  /**
   * URL of the widget's icon SVG, served from a CDN (e.g. Iconify:
   * `https://api.iconify.design/lucide/users.svg?color=%236366f1`). The catalog renders it as an
   * `<img>` — no `@ng-icons` import or `provideIcons` registration. Include a `?color=` so the
   * glyph is visible on both light and dark surfaces (an `<img>` SVG can't inherit `currentColor`).
   */
  iconUrl: string;
  /**
   * Optional URL of an icon to paint as a translucent, full-surface background watermark
   * behind the tile chrome (header + content). Opt-in per archetype: `defineStatWidget`
   * sets it (from `iconUrl`) so KPI tiles get the watermark, while chart/table archetypes
   * leave it absent — their content already fills the surface, so a watermark would clash.
   * Absent → the tile renders no watermark.
   */
  watermarkIconUrl?: string;
  /**
   * Optional one-line description shown under the title in the catalog card. Like `translation`,
   * this is a FULL i18n key resolved in the consuming scope (e.g. the catalog loads the `dashboard`
   * scope, so keys are `dashboard.widgets.<bc>.<Key>Description`) — not a scope-relative key.
   */
  description?: string;
  /**
   * Optional permission gate. Absent → always visible (NavItem-compatible).
   * A single string requires the session to hold that one permission.
   * An array requires the session to hold ALL listed permissions (require-all — design D5).
   *
   * **Empty array `[]`**: treated as not-gated (widget visible to everyone), same as
   * `undefined`. A dev-mode warning is emitted to flag the likely misconfiguration.
   * Use `permission: undefined` (or omit the field) to suppress the warning.
   */
  permission?: string | string[];
  /**
   * Per-instance config passed to the mounted widget component via
   * `[ngComponentOutletInputs]` (design D1). The archetype declares `input()`s
   * for the keys it expects; the registry holds them as `unknown` because the
   * multi-token cannot carry a per-entry generic type (design D2).
   */
  inputs?: Record<string, unknown>;
  /**
   * Optional drill-down link rendered as an `<a [routerLink]>` affordance in
   * every tile (design D9, cross-cutting). Absent → no affordance rendered.
   * Archetypes copy this from their typed config; the tile chrome reads it here.
   */
  link?: AuroraWidgetLink;
  /**
   * Optional catalog tab classification. The widget catalog groups widgets under
   * KPIs / Gráficas / Tablas / Sistema by this value; absent → treated as `'system'`
   * by the catalog filter, so a widget always appears under at least one tab.
   */
  category?: WidgetCategory;
  /** Lazy component factory — the widget's CONTENT (not the chrome). */
  component: () => Promise<Type<unknown>>;
  /** Cell span constraints enforced by the grid facade. */
  span: AuroraWidgetSpan;
  /**
   * Optional per-instance configuration contract (design D3). Absent → the widget behaves
   * exactly as before this feature: the catalog offers no configuration step, and the mounted
   * component receives exactly `inputs` — no `config`, no `reconfigure` callback.
   */
  config?: AuroraWidgetConfigContract;
}
