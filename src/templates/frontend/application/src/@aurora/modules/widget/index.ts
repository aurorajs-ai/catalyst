// ─── Archetype factories (eager — safe) ──────────────────────────────────────
// The archetypes/X-widget.ts files contain only the factory function + type-only
// imports. The component implementations live in archetypes/X-widget.component.ts
// and are NOT re-exported here — they pull echarts (~186 KB) and other heavy
// deps and must only enter lazy routes via dynamic import().
// (mirrors the components barrel exclusion of aurora-chart for the same reason.)
export * from './archetypes/chart-widget';
export * from './archetypes/stat-widget';
export * from './archetypes/table-widget';
export * from './aurora-widget-def';
export * from './refreshable-widget';
export * from './widget-category';
export * from './widget-data-source';
export * from './widget-data-source-runner';
export * from './widget-permission-filter';
export * from './widget-registry';
export * from './widget-scope-deriver';
