/**
 * LacremPushService
 *
 * Sends transformed stock records to the Lacrem API via HTTP POST.
 *
 * Authentication: HTTP Basic using LACREM_USERNAME / LACREM_PASSWORD
 *   (credentials are SOPS-managed in backend/.env).
 *
 * Timeout: 5 minutes (300 000 ms) — the Lacrem API may take a long time to
 *   process large batches; same value as the origin lacrem-integration.service.ts.
 *
 * Config keys consumed (SOPS-managed, via backend/.env):
 *   LACREM_API_URL  — full URL of the Lacrem stock endpoint
 *   LACREM_USERNAME — HTTP Basic username
 *   LACREM_PASSWORD — HTTP Basic password
 */

import { HttpService } from '@nestjs/axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import type { LacremStockRecord } from './lacrem-stock.mapper.js';

/** Timeout for the push request in milliseconds (5 minutes). */
const PUSH_TIMEOUT_MS = 300_000;

@Injectable()
export class LacremPushService {
  private readonly logger = new Logger(LacremPushService.name);
  private readonly lacremApiUrl: string;
  private readonly lacremUsername: string;
  private readonly lacremPassword: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.lacremApiUrl = this.configService.getOrThrow<string>('LACREM_API_URL');
    this.lacremUsername = this.configService.getOrThrow<string>('LACREM_USERNAME');
    this.lacremPassword = this.configService.getOrThrow<string>('LACREM_PASSWORD');
  }

  /**
   * POSTs a batch of stock records to the Lacrem API.
   *
   * The request body is `{ stock: LacremStockRecord[] }` — exact shape expected
   * by the Lacrem endpoint. Returns a human-readable status string derived from
   * the HTTP response code (e.g. `"HTTP 200"`).
   *
   * @param records — stock records in Lacrem format (output of LacremStockMapper).
   * @returns a string such as `"HTTP 200"` on success.
   */
  async sendStock(records: LacremStockRecord[]): Promise<string> {
    const basicAuth = Buffer.from(`${this.lacremUsername}:${this.lacremPassword}`).toString(
      'base64',
    );

    const payload = { stock: records };

    const response = await firstValueFrom(
      this.httpService.post(this.lacremApiUrl, payload, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${basicAuth}`,
        },
        timeout: PUSH_TIMEOUT_MS,
      }),
    );

    this.logger.log(`Lacrem responded with HTTP ${response.status}`);
    return `HTTP ${response.status}`;
  }
}
