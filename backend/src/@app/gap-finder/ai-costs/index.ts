/**
 * Hand-maintained — gap-finder `ai-costs` protocol-flow (V7 "Costes de IA",
 * add-gap-finder-ai-costs-view, design D1). Read-only aggregation over `ai_usage`/`ai_task_config`/
 * `ai_price` + the monthly budget (`BudgetCheckService`, reused from `@app/gap-finder/ai`, never
 * duplicated). No new schema, no new producers — this area only READS what Fase 4A already writes.
 */
export * from './application';
export * from './domain';
