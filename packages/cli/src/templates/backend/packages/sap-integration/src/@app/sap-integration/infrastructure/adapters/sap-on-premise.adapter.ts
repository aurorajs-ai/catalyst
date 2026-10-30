import { Injectable, InternalServerErrorException, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SapConnectionPort } from '../ports/sap-connection.port.js';
import { SAP_CONNECTION_TYPES, resolveSapConnectionType } from '../sap-connection-type.js';

@Injectable()
export class SapOnPremiseAdapter implements SapConnectionPort, OnModuleInit {
  private readonly logger = new Logger(SapOnPremiseAdapter.name);

  /** Required SAP on-premise env vars. Either ALL are set (enabled) or NONE (inert). */
  private static readonly REQUIRED_KEYS = [
    'SAP_CONNECTION_USERNAME',
    'SAP_CONNECTION_PASSWORD',
    'SAP_CONNECTION_BASE_URL',
  ] as const;

  /** False until onModuleInit confirms the full SAP on-premise config is present. */
  private configured = false;

  constructor(private readonly configService: ConfigService) {}

  /**
   * Validates the SAP on-premise connection config at bootstrap WITHOUT crashing app boot
   * when SAP integration is simply not configured. The BC is additive/inert (design D2):
   * absent config => disabled (warn, no throw); the SAP client/projector never run unless
   * events flow. A PARTIAL config (some vars set, others missing) is a genuine
   * misconfiguration => fail-fast at boot.
   *
   * Type-gate (Phase C / D3): when SAP_CONNECTION_TYPE selects a DIFFERENT adapter,
   * this adapter stays inert immediately without inspecting its own vars. The default is
   * public-cloud, so the on-premise adapter is only active when explicitly opted in.
   */
  async onModuleInit(): Promise<void> {
    const selectedType = resolveSapConnectionType(this.configService);

    if (selectedType !== SAP_CONNECTION_TYPES.ON_PREMISE) {
      this.configured = false;
      this.logger.debug(
        `SAP_CONNECTION_TYPE="${selectedType}" — SapOnPremiseAdapter is not the selected type, staying inert.`,
      );
      return;
    }

    const present = SapOnPremiseAdapter.REQUIRED_KEYS.filter((key) => {
      const value = this.configService.get<string>(key);
      return value != null && value !== '';
    });

    if (present.length === 0) {
      this.configured = false;
      this.logger.warn(
        'SAP on-premise connection not configured (SAP_CONNECTION_USERNAME/PASSWORD/BASE_URL absent) — ' +
          'SAP integration is inert. Set SAP_CONNECTION_USERNAME, SAP_CONNECTION_PASSWORD and ' +
          'SAP_CONNECTION_BASE_URL to enable outbound SAP calls.',
      );
      return;
    }

    if (present.length < SapOnPremiseAdapter.REQUIRED_KEYS.length) {
      const missing = SapOnPremiseAdapter.REQUIRED_KEYS.filter((key) => !present.includes(key));
      throw new InternalServerErrorException(
        `SAP on-premise connection is partially configured — missing: ${missing.join(', ')}. ` +
          'Set all SAP_CONNECTION_USERNAME/PASSWORD/BASE_URL vars or none.',
      );
    }

    this.configured = true;
    this.logger.log('SAP on-premise connection configuration validated.');
  }

  /** Throws a clear error if the adapter is used while SAP on-premise integration is disabled. */
  private assertConfigured(): void {
    if (!this.configured) {
      throw new InternalServerErrorException(
        'SAP on-premise integration is not configured. Set SAP_CONNECTION_USERNAME, ' +
          'SAP_CONNECTION_PASSWORD and SAP_CONNECTION_BASE_URL to use it.',
      );
    }
  }

  getBaseUrl(): string {
    this.assertConfigured();
    return this.configService.getOrThrow<string>('SAP_CONNECTION_BASE_URL');
  }

  /**
   * Returns `Basic <base64(username:password)>` — the full Authorization header value
   * for HTTP Basic authentication against SAP S/4 on-premise gateways.
   *
   * The credentials are never logged: neither the password nor the resulting header
   * are emitted to any logger or included in error messages.
   */
  async getAuthorizationHeader(): Promise<string> {
    this.assertConfigured();
    const username = this.configService.getOrThrow<string>('SAP_CONNECTION_USERNAME');
    const password = this.configService.getOrThrow<string>('SAP_CONNECTION_PASSWORD');
    return `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`;
  }

  /**
   * No-op for Basic auth: there is no cached credential to invalidate.
   *
   * Design D5: under Basic auth, a 401 response means the credentials themselves are
   * wrong — retrying with the same username/password will not succeed. The SapClient's
   * retry-on-401 mechanism (which calls invalidate() then retries once) is harmless
   * but pointless: this no-op ensures the retry path does not crash while keeping
   * SapClient agnostic of the auth scheme.
   */
  async invalidate(): Promise<void> {
    return;
  }
}
