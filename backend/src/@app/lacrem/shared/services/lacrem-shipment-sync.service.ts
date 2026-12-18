/**
 * LacremShipmentSyncService
 *
 * Orchestrates the pull→transform→push pipeline for Lacrem stock sync and
 * persists a Shipment log entry per attempt.
 *
 * Business rules applied:
 *   @rule BR-LACREM-SHIPMENT-003 — Reintenta hasta MAX_RETRIES=3 veces con
 *     RETRY_DELAY_MS=15 min entre cada intento. Tras agotar los reintentos
 *     propaga el último error para que el scheduler lo registre.
 *
 * Multi-instance safety:
 *   The actual @Cron entry-point (lacrem-stock.scheduler.ts, grupo 6) acquires a
 *   SESSION-level pg_try_advisory_lock before calling syncStock(). This service
 *   is deliberately lock-free so it stays unit-testable without a real Sequelize
 *   connection. The advisory lock lives in the scheduler wrapper.
 *
 * @Cron wiring:
 *   Registered by lacrem-stock.scheduler.ts (grupo 6), not here, so this service
 *   stays unit-testable without booting a NestJS application.
 */

import { randomUUID } from 'crypto';

import { LacremShipmentStatusEnum } from '@api/graphql.js';
import { LacremCreateShipmentHandler } from '@app/lacrem/shipment/index.js';
import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { LacremDatasphereService } from './lacrem-datasphere.service.js';
import { LacremPushService } from './lacrem-push.service.js';
import { LacremStockMapper } from './lacrem-stock.mapper.js';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 15 * 60 * 1000; // 15 minutes

@Injectable()
export class LacremShipmentSyncService {
  private readonly logger = new Logger('LacremShipmentSync');

  constructor(
    private readonly datasphereService: LacremDatasphereService,
    private readonly pushService: LacremPushService,
    private readonly createShipmentHandler: LacremCreateShipmentHandler,
    @Inject(AUDITING_HTTP_MONITOR) private readonly httpMonitor: HttpMonitor,
  ) {}

  /**
   * Executes the stock sync pipeline with up to MAX_RETRIES=3 attempts.
   *
   * Each attempt:
   *  1. Pulls raw stock data from SAP Datasphere.
   *  2. Transforms it via LacremStockMapper (groups by WERKS+MATERIAL, drops
   *     records with empty WERKS).
   *  3. Pushes the valid records to the Lacrem API.
   *  4. Persists a Shipment row (SUCCESS or FAIL) via the generated create handler.
   *
   * On failure the error message is stored in `response` and after a 15-minute
   * delay the next attempt begins. After all retries are exhausted the last error
   * is re-thrown to the caller.
   */
  async syncStock(): Promise<void> {
    this.logger.log('Starting Lacrem stock sync...');

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      // The shipment id doubles as the business key of the attempt's HTTP calls.
      const shipmentId = randomUUID();

      try {
        const { lacremRecords, pushResponse } = await this.httpMonitor.withBusinessKey(
          shipmentId,
          async () => {
            this.logger.log(`Attempt ${attempt}/${MAX_RETRIES} — fetching from SAP Datasphere`);
            const rawData = await this.datasphereService.getStockData();

            this.logger.log(`Attempt ${attempt}/${MAX_RETRIES} — transforming data`);
            // payload is typed JSON (= any in @api/graphql) — no cast needed.
            const records = LacremStockMapper.toLacremFormat(rawData);

            this.logger.log(
              `Attempt ${attempt}/${MAX_RETRIES} — pushing ${records.length} records to Lacrem`,
            );
            return {
              lacremRecords: records,
              pushResponse: await this.pushService.sendStock(records),
            };
          },
        );

        // Persist success log.
        await this.createShipmentHandler.main(
          {
            id: shipmentId,
            executedAt: new Date(),
            status: LacremShipmentStatusEnum.SUCCESS,
            attemptNumber: attempt,
            payload: lacremRecords,
            response: pushResponse,
          },
          { timezone: 'UTC' },
        );

        this.logger.log('Lacrem stock sync completed successfully');
        return;
      } catch (error) {
        const err = error as { response?: { status?: number }; code?: string; message?: string };
        const statusPart = err?.response?.status
          ? `HTTP ${err.response.status}`
          : err.code || 'Unknown';
        const errorMessage = `${statusPart}: ${err.message ?? 'Unknown error'}`;

        // Persist failure log regardless of whether more retries remain.
        await this.createShipmentHandler.main(
          {
            id: shipmentId,
            executedAt: new Date(),
            status: LacremShipmentStatusEnum.FAIL,
            attemptNumber: attempt,
            response: errorMessage,
          },
          { timezone: 'UTC' },
        );

        const isLastAttempt = attempt === MAX_RETRIES;
        if (isLastAttempt) {
          this.logger.error(
            `Lacrem stock sync failed after ${MAX_RETRIES} attempts. Last error: ${errorMessage}`,
          );
          throw error;
        }

        this.logger.warn(
          `Attempt ${attempt}/${MAX_RETRIES} failed (${errorMessage}), retrying in 15 min...`,
        );
        await new Promise<void>((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      }
    }
  }
}
