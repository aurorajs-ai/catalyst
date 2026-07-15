/**
 * Core barrel — ports, errors, prompts, criticality ONLY. NEVER re-exports
 * `infrastructure/adapters/{anthropic,openai}` (design D2 SDK-isolation invariant); enforced by
 * `ai/ai-sdk-isolation.spec.ts`.
 */
export * from './criticality/critical-tasks';
export * from './errors';
export * from './ports';
export * from './prompts/peer-curation.prompt';
