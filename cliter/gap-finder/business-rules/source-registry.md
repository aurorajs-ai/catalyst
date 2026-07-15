---
bounded_contexts:
  - gap-finder
aggregates:
  - gap-finder/source-registry
paths:
  - cliter/gap-finder/source-registry.aurora.yaml
  - backend/src/@app/gap-finder/shared/services/gap-finder-source-healthcheck.service.ts
last_updated: 2026-07-15
keywords:
  - registro de fuentes
  - source registry
  - healthcheck
  - salud de fuentes
  - source health
  - latencia
  - latency
---

# Reglas de GapFinderSourceRegistry

> **Glosario**:
>
> - **Source registry**: catálogo de las fuentes externas del BC (FMP, FRED) con su estado de salud observado — HEALTHY/DEGRADED/DOWN medidos por sondas reales, o UNKNOWN si nunca se comprobó.

---

## BR-GAPFINDER-027 — Honestidad del healthcheck: el `health` de una fuente refleja SIEMPRE una medición real (`HEALTHY` = sondeo con éxito y latencia bajo umbral; `DEGRADED` = respuesta lenta sobre el umbral de latencia o rate-limited; `DOWN` = caída/timeout/error de red); una fuente sin adaptador implementado, inactiva o nunca comprobada permanece `UNKNOWN` con `lastHealthcheck`/`lastLatencyMs` en `null` y se renderiza «— sin dato», NUNCA verde; `lastLatencyMs` se persiste solo cuando el sondeo produjo respuesta real (HEALTHY/DEGRADED), `null` para DOWN; el ejecutor jamás fabrica un estado para una fuente que no puede alcanzar

| Campo     | Valor                                                                  |
| --------- | ---------------------------------------------------------------------- |
| Estado    | `active`                                                               |
| Severidad | `blocking`                                                             |
| Origen    | `openspec/changes/archive/2026-07-15-add-gap-finder-system-health/proposal.md`                |

### Enunciado

El estado `health` de `source-registry` es SIEMPRE producto de una sonda real: el adaptador mapea su taxonomía de error tipada a `HEALTHY`/`DEGRADED`/`DOWN` (`mapHealthcheckErrorToStatus`), y el ejecutor superpone un overlay de latencia que degrada un `HEALTHY` lento. Una fuente sin adaptador registrado, inactiva o nunca comprobada permanece `UNKNOWN` sin ninguna escritura — el `health` previo se conserva, nunca se fuerza a verde. `lastLatencyMs` solo se persiste cuando hubo un round-trip sano (HEALTHY/DEGRADED); para `DOWN` es siempre `null`.

### Casos exhaustivos

| #   | Resultado del sondeo / contexto | `HealthStatus` final | `lastLatencyMs` persistido |
| --- | ------------------------------- | -------------------- | -------------------------- |
| 1   | Respuesta bien formada, latencia ≤ `DEGRADED_LATENCY_MS` (2000 ms) | `HEALTHY` | latencia medida |
| 2   | Respuesta bien formada, latencia > `DEGRADED_LATENCY_MS` (overlay del ejecutor) | `DEGRADED` | latencia medida |
| 3   | `SourceRateLimitedError` (la fuente responde pero throttlea) | `DEGRADED` | latencia medida |
| 4   | `SourceNotFoundError` sobre el ticker/serie de sondeo conocido-bueno (AAPL/EUR-USD) | `DEGRADED` (anómalo, no caída) | latencia medida |
| 5   | `SourceDownError` / timeout / error inesperado | `DOWN` | `null` (sin round-trip sano) |
| 6   | Fuente sin adaptador registrado (código futuro, p. ej. `marketaux`) | sin cambio — se salta, cero escritura | sin cambio |
| 7   | Fuente `isActive: false` | ni siquiera se sondea — se excluye de la consulta `isActive: { eq: true }` | sin cambio |
| 8   | Fuente nunca comprobada (recién seedeada) | `UNKNOWN` (default del schema) | `null` |

### Implementa

- `backend/src/@app/gap-finder/sources/infrastructure/adapters/map-healthcheck-error-to-status.ts:18-22` — `mapHealthcheckErrorToStatus`: `SourceRateLimitedError`→DEGRADED, `SourceNotFoundError`→DEGRADED, cualquier otro→DOWN (nunca UNKNOWN, ese estado queda reservado a la fuente jamás sondeada)
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fmp/fmp.adapter.ts:68-75` — `FmpAdapter.healthcheck()`: `GET /profile?symbol=AAPL`, éxito→HEALTHY, error→delega en `mapHealthcheckErrorToStatus`
- `backend/src/@app/gap-finder/sources/infrastructure/adapters/fred/fred.adapter.ts:32-39` — `FredAdapter.healthcheck()`: `getFxRate('EUR','USD', hoy)`, misma delegación
- `backend/src/@app/gap-finder/shared/services/gap-finder-source-healthcheck.service.ts:23` — `DEGRADED_LATENCY_MS = 2000`, el umbral del overlay
- `backend/src/@app/gap-finder/shared/services/gap-finder-source-healthcheck.service.ts:114-140` — `probe()`: cronometra `adapter.healthcheck()`, aplica el overlay (HEALTHY + latencia > umbral → DEGRADED); un throw no tipado también degrada a DOWN
- `backend/src/@app/gap-finder/shared/services/gap-finder-source-healthcheck.service.ts:68-89` — `run()`: consulta solo `isActive: { eq: true }`; fuente sin adaptador → `skippedNoAdapter += 1`, `continue` sin escritura
- `backend/src/@app/gap-finder/shared/services/gap-finder-source-healthcheck.service.ts:93-103` — persistencia: `lastLatencyMs` = latencia medida solo si el estado final es HEALTHY/DEGRADED, si no `null`
- `cliter/gap-finder/source-registry.aurora.yaml:54-58` — campo `lastLatencyMs` (int nullable) con la semántica NULL = DOWN/nunca-comprobado («— sin dato», nunca 0)
- `cliter/gap-finder/source-registry.aurora.yaml:59-71` — enum `health` (HEALTHY/DEGRADED/DOWN/UNKNOWN), default `UNKNOWN`

### Tests

- `backend/src/@app/gap-finder/sources/infrastructure/adapters/map-healthcheck-error-to-status.spec.ts` › `maps SourceRateLimitedError to DEGRADED (the source responds but throttles)`, `maps SourceNotFoundError over the known-good probe to DEGRADED (anomalous, not down)`, `maps SourceDownError to DOWN`, `maps any unexpected/unrecognized error to DOWN (never fabricates HEALTHY/UNKNOWN)`
- `backend/src/@app/gap-finder/shared/services/gap-finder-source-healthcheck.service.spec.ts` › `queries only isActive source_registry rows`, `resolves the adapter by code and writes health/lastHealthcheck/lastLatencyMs on HEALTHY`, `a source with NO registered adapter is skipped honestly — no write, no fabrication`, `persists lastLatencyMs as null when the final status is DOWN (no sane round-trip)`, `overlay: a HEALTHY probe slower than DEGRADED_LATENCY_MS is downgraded to DEGRADED`, `resolves both fmp and fred codes and returns an accurate summary`
- `backend/test/acceptance/gap-finder/system-health.e2e-spec.ts` › `a never-checked source stays UNKNOWN with null latency — never fabricated (@rule BR-GAPFINDER-027)`

### Reglas relacionadas

- **BR-GAPFINDER-017** — misma disciplina de taxonomía tipada de error (not-found vs. down) ya aplicada en el gate de validación live del pipeline; vive en [`study-run.md`](./study-run.md).
- **BR-GAPFINDER-028** — comparte el mismo principio rector de honestidad («nada fabricado») aplicado al crash-recovery del janitor; vive en [`study-run.md`](./study-run.md).

