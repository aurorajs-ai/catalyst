import type { HttpService } from '@nestjs/axios';

/** How much of a call a monitored integration stores. `PAYLOAD` adds headers and bodies. */
export type HttpMonitorLevel = 'METADATA' | 'PAYLOAD';

/** What a consumer declares once, where it knows which external system it talks to. */
export interface HttpMonitorDeclaration {
  /** kebab-case, at most 63 characters. */
  system: string;
  level: HttpMonitorLevel;
  /** Body key names replaced by `[masked]`, exact and case-sensitive match. */
  maskedBodyFields?: readonly string[];
}

export interface HttpMonitor {
  /** A dedicated axios instance wrapped as `HttpService`; create it once per consumer instance. */
  createHttpService(declaration: HttpMonitorDeclaration): HttpService;
  /** A function with the `fetch` signature, for global-fetch callers and SDKs that accept one. */
  createFetch(declaration: HttpMonitorDeclaration): typeof fetch;
  /** Every monitored call made inside `fn`, SDK internals included, carries `key`. */
  withBusinessKey<T>(key: string, fn: () => T): T;
}
