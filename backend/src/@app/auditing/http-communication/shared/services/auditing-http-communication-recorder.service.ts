import type { AuditingCreateHttpCommunicationInput } from '@api/graphql.js';
import { AuditingDrizzleHttpCommunicationRepository } from '@app/auditing/http-communication/infrastructure/drizzle/auditing-drizzle-http-communication.repository.js';
import {
  Injectable,
  Logger,
  type BeforeApplicationShutdown,
  type OnModuleInit,
} from '@nestjs/common';

/**
 * The record the monitor builds. `startedAt` is the call start; `createdAt` is not part of it: the
 * repository stamps it with the write time, which the retention purge relies on.
 */
export type AuditingHttpCommunicationRecord = AuditingCreateHttpCommunicationInput;

// Initial values, not measured limits: named exports so an incident changes one line.
export const RECORDER_FLUSH_INTERVAL_MS = 2000;
export const RECORDER_FLUSH_THRESHOLD = 100;
export const RECORDER_INSERT_CHUNK_SIZE = 100;
export const RECORDER_MAX_BUFFERED_RECORDS = 5000;
export const RECORDER_MAX_BUFFERED_BYTES = 32 * 1024 * 1024;

function bodyBytes(record: AuditingHttpCommunicationRecord): number {
  return Buffer.byteLength(record.requestBody ?? '') + Buffer.byteLength(record.responseBody ?? '');
}

/**
 * Write path of the communication log: a bounded in-memory buffer flushed in batches, so an
 * outbound call never waits for, nor competes for a pool connection with, its own record (the pool
 * starvation incident). `record` is synchronous and never throws; a failed insert is logged and its
 * chunk dropped, because retrying would only grow memory for a best-effort log. Shutdown hooks run
 * on `app.close()`; the app does not enable them for SIGTERM, so up to one interval of records is
 * lost there.
 */
@Injectable()
export class AuditingHttpCommunicationRecorder implements OnModuleInit, BeforeApplicationShutdown {
  private readonly logger = new Logger(AuditingHttpCommunicationRecorder.name);
  private buffer: AuditingHttpCommunicationRecord[] = [];
  private bufferedBytes = 0;
  private dropped = 0;
  private timer: NodeJS.Timeout | undefined;
  private inFlight: Promise<void> | undefined;

  constructor(private readonly repository: AuditingDrizzleHttpCommunicationRepository) {}

  onModuleInit(): void {
    this.timer = setInterval(() => void this.flush(), RECORDER_FLUSH_INTERVAL_MS);
    this.timer.unref();
  }

  async beforeApplicationShutdown(): Promise<void> {
    clearInterval(this.timer);
    this.timer = undefined;
    await this.inFlight;
    await this.flush();
  }

  record(record: AuditingHttpCommunicationRecord): void {
    try {
      const bytes = bodyBytes(record);
      if (
        this.buffer.length >= RECORDER_MAX_BUFFERED_RECORDS ||
        this.bufferedBytes + bytes > RECORDER_MAX_BUFFERED_BYTES
      ) {
        this.dropped++;
        return;
      }
      this.buffer.push(record);
      this.bufferedBytes += bytes;
      if (this.buffer.length >= RECORDER_FLUSH_THRESHOLD) void this.flush();
    } catch (error) {
      this.logger.error(`Could not queue an HTTP communication record: ${String(error)}`);
    }
  }

  /** One flush at a time: a request made while one runs joins it, the next interval picks up the rest. */
  flush(): Promise<void> {
    this.inFlight ??= this.run().finally(() => {
      this.inFlight = undefined;
    });
    return this.inFlight;
  }

  private async run(): Promise<void> {
    if (this.dropped > 0) {
      this.logger.warn(
        `Dropped ${this.dropped} HTTP communication records: the pending queue was full`,
      );
      this.dropped = 0;
    }

    const batch = this.buffer;
    this.buffer = [];
    this.bufferedBytes = 0;

    for (let i = 0; i < batch.length; i += RECORDER_INSERT_CHUNK_SIZE) {
      const chunk = batch.slice(i, i + RECORDER_INSERT_CHUNK_SIZE);
      try {
        await this.repository.insert(chunk);
      } catch (error) {
        this.logger.error(
          `Could not write ${chunk.length} HTTP communication records${safeDriverFields(error)}`,
        );
      }
    }
  }
}

/**
 * A Drizzle query error carries the statement and its parameters, which hold the record bodies and
 * headers: only the driver's code and constraint or column are logged.
 */
function safeDriverFields(error: unknown): string {
  const driver = (error as { cause?: unknown } | null)?.cause ?? error;
  const fields = ['code', 'constraint', 'column', 'table']
    .map((name) => [name, (driver as Record<string, unknown> | null)?.[name]] as const)
    .filter(([, value]) => typeof value === 'string' && value !== '')
    .map(([name, value]) => `${name}=${String(value)}`);
  return fields.length > 0 ? ` (${fields.join(', ')})` : '';
}
