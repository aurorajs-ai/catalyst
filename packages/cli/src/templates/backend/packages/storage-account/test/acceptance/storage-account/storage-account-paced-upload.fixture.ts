import { randomUUID } from 'node:crypto';
import { request as httpRequest, type ClientRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

/** Long enough for the server of the same process to handle what the client has just sent. */
const SERVER_TURN_MS = 100;

export interface PacedUploadResponse {
  status: number;
  body: { data?: Record<string, any> | null; errors?: { message: string }[] };
}

/**
 * GraphQL multipart client that sends the body in steps. `supertest` sends it in one go, so it can
 * neither fail a file while the server still waits for the next one nor cut the connection halfway.
 */
export class PacedUpload {
  private readonly boundary = `paced-${randomUUID()}`;
  private readonly request: ClientRequest;
  private readonly response: Promise<PacedUploadResponse>;

  constructor(
    server: Server,
    token: string,
    operations: { query: string; variables: Record<string, unknown> },
    map: Record<string, string[]>,
  ) {
    this.request = httpRequest({
      host: '127.0.0.1',
      port: (server.address() as AddressInfo).port,
      path: '/graphql',
      method: 'POST',
      agent: false,
      headers: {
        Authorization: `Bearer ${token}`,
        'Apollo-Require-Preflight': 'true',
        'Content-Type': `multipart/form-data; boundary=${this.boundary}`,
      },
    });
    this.response = new Promise((resolve, reject) => {
      this.request.on('error', reject);
      this.request.on('response', (response) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('error', reject);
        response.on('end', () => {
          try {
            resolve({
              status: response.statusCode!,
              body: JSON.parse(Buffer.concat(chunks).toString('utf-8')),
            });
          } catch (error) {
            reject(error);
          }
        });
      });
    });
    // `disconnect()` makes the request fail on purpose; `finish()` still sees any other failure.
    this.response.catch(() => undefined);

    this.field('operations', JSON.stringify(operations));
    this.field('map', JSON.stringify(map));
  }

  async startFile(name: string, filename: string, contentType: string, bytes: Buffer) {
    this.request.write(
      `--${this.boundary}\r\nContent-Disposition: form-data; name="${name}"; filename="${filename}"\r\n` +
        `Content-Type: ${contentType}\r\n\r\n`,
    );
    await this.sendBytes(bytes);
  }

  async sendBytes(bytes: Buffer) {
    this.request.write(bytes);
    await sleep(SERVER_TURN_MS);
  }

  async endFile() {
    this.request.write('\r\n');
    await sleep(SERVER_TURN_MS);
  }

  async finish(): Promise<PacedUploadResponse> {
    this.request.end(`--${this.boundary}--\r\n`);
    return this.response;
  }

  async disconnect() {
    this.request.destroy();
    await sleep(SERVER_TURN_MS);
  }

  private field(name: string, value: string) {
    this.request.write(
      `--${this.boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`,
    );
  }
}

/** Collects what would have ended the process: Node exits on an exception nobody handles. */
export function captureUncaughtExceptions(): { errors: unknown[]; stop: () => void } {
  const errors: unknown[] = [];
  const listener = (error: unknown) => errors.push(error);
  process.on('uncaughtException', listener);

  return { errors, stop: () => process.off('uncaughtException', listener) };
}
