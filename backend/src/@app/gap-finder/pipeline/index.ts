/**
 * Hand-maintained — gap-finder study-pipeline orchestrator flow (V2 "Lanzar estudio",
 * add-gap-finder-study-pipeline). Consumes `IngestionService` (Fase 2a) and
 * `ComputeStudyHandler` (Fase 3) as-is; never reimplements either (design D1).
 */
export * from './application';
export * from './domain/pipeline.types';
