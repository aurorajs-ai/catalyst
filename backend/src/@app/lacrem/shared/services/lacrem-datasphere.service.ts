/**
 * LacremDatasphereService
 *
 * Fetches stock data from the SAP Datasphere analytical view via HTTP GET.
 *
 * Authentication: Bearer token obtained from LacremSapAuthService (OAuth2
 * client_credentials, cached with 60-second expiry safety margin).
 *
 * 401 recovery: a single retry after invalidating the cached token — same
 * pattern as the origin datasphere.service.ts from lacrem-datasphere-adapter.
 *
 * Config keys consumed (SOPS-managed, via backend/.env):
 *   LACREM_SAP_API_BASE_URL — base URL of the Datasphere OData service
 */

import {
  AUDITING_HTTP_MONITOR,
  type HttpMonitor,
} from '@bridges/auditing/http-communication/index.js';
import type { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { LACREM_HTTP_MONITOR_DECLARATION } from './lacrem-http-monitor.declaration.js';
import { LacremSapAuthService } from './lacrem-sap-auth.service.js';
import type { SapDatasphereStockResponse } from './lacrem-stock.mapper.js';

/**
 * Name of the Datasphere analytical view that contains equipment stock data
 * for Lacrem. Kept as a module-level constant to make it easy to spot if the
 * view name ever changes in SAP without touching the method signatures.
 */
const STOCK_VIEW_NAME = 'ANALYTICAL_MODEL_V_EQUIPOS_RFV_CLIENTES_LACREM';

@Injectable()
export class LacremDatasphereService {
  private readonly logger = new Logger(LacremDatasphereService.name);
  private readonly apiBaseUrl: string;

  private readonly httpService: HttpService;

  constructor(
    private readonly configService: ConfigService,
    @Inject(AUDITING_HTTP_MONITOR) httpMonitor: HttpMonitor,
    private readonly sapAuthService: LacremSapAuthService,
  ) {
    this.httpService = httpMonitor.createHttpService(LACREM_HTTP_MONITOR_DECLARATION);
    this.apiBaseUrl = this.configService.getOrThrow<string>('LACREM_SAP_API_BASE_URL');
  }

  /**
   * Fetches the contents of a named Datasphere view.
   *
   * On a 401 response the cached SAP token is invalidated and the request is
   * retried exactly once with a freshly obtained token. Any other error (or a
   * second 401 after the retry) is re-thrown to the caller.
   *
   * @param viewName — the Datasphere view identifier (appended to the base URL).
   */
  async getViewData(viewName: string): Promise<SapDatasphereStockResponse> {
    const token = await this.sapAuthService.getAccessToken();

    try {
      const { data } = await firstValueFrom(
        this.httpService.get<SapDatasphereStockResponse>(`${this.apiBaseUrl}/${viewName}/`, {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'Accept-Language': 'es-ES',
          },
        }),
      );
      return data;
    } catch (error) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        this.logger.debug('Datasphere returned 401, invalidating token and retrying');
        await this.sapAuthService.invalidateToken();
        const freshToken = await this.sapAuthService.getAccessToken();

        const { data } = await firstValueFrom(
          this.httpService.get<SapDatasphereStockResponse>(`${this.apiBaseUrl}/${viewName}/`, {
            headers: {
              Authorization: `Bearer ${freshToken}`,
              Accept: 'application/json',
              'Accept-Language': 'es-ES',
            },
          }),
        );
        return data;
      }
      throw error;
    }
  }

  /**
   * Convenience wrapper that fetches the equipment stock view used by Lacrem.
   */
  async getStockData(): Promise<SapDatasphereStockResponse> {
    return this.getViewData(STOCK_VIEW_NAME);
  }
}
