// Own barrel, never re-exported by the manual core barrels: only `@config/manual` imports it, so
// Orama stays out of every other consumer's module graph (catalyst-provider-composition).
export * from './manual-orama-search-engine.js';
