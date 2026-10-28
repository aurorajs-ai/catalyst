export interface LoadConfig {
  /** Invoice headers the list spec seeds. The table grows ~60000/year: raise it to project ahead. */
  invoiceCount: number;
  /** Documents the queue spec receives in one burst (the agreed daily peak). */
  peakDocuments: number;
  /** Latency of the simulated OCR (step 1) per document. */
  ocrLatencyMs: number;
  /** Latency of the simulated extraction step two per document. */
  stepTwoLatencyMs: number;
  /** How long the queue spec waits for the whole pipeline to drain before failing. */
  queueTimeoutMs: number;
}

type Env = Readonly<Record<string, string | undefined>>;

function readInteger(env: Env, name: string, fallback: number, minimum: number): number {
  const raw = env[name]?.trim();
  if (!raw) {
    return fallback;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value < minimum) {
    throw new RangeError(`${name} must be an integer >= ${minimum}, got "${raw}"`);
  }

  return value;
}

export function readLoadConfig(env: Env): LoadConfig {
  return {
    invoiceCount: readInteger(env, 'LOAD_INVOICE_COUNT', 5000, 1),
    peakDocuments: readInteger(env, 'LOAD_PEAK_DOCUMENTS', 500, 1),
    ocrLatencyMs: readInteger(env, 'LOAD_OCR_LATENCY_MS', 2000, 0),
    stepTwoLatencyMs: readInteger(env, 'LOAD_STEP_TWO_LATENCY_MS', 3000, 0),
    queueTimeoutMs: readInteger(env, 'LOAD_QUEUE_TIMEOUT_MS', 3_600_000, 1),
  };
}
