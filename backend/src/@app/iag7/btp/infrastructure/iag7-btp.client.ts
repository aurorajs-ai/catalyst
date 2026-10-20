import { Injectable, Logger } from '@nestjs/common';
import { iag7ResolveBtpConfig } from '../shared/functions/index.js';
import type {
  Iag7BtpConfig,
  Iag7BtpInvoiceDto,
  Iag7BtpMessage,
  Iag7BtpStandardResponse,
} from '../shared/types/index.js';
import { Iag7BtpClientError } from './iag7-btp-client.error.js';

// A call of the BTP app takes about a second (doc-13 probes: 0.5 to 2.2 s). The timeout applies to
// each request, so the worst case of one send is two of them.
const REQUEST_TIMEOUT_MS = 30_000;

export interface Iag7BtpSendResult {
  /** The BTP id of the invoice: the acknowledgement. */
  id: string;
  /** The non-error messages BTP answered (S, I, W). */
  messages: Iag7BtpMessage[];
}

type Step = 'token' | 'invoice';

/**
 * Client of the IAG7 BTP app (doc-13): one XSUAA client-credentials token per call, then one
 * invoice per call. It speaks only BTP and knows nothing of the portal.
 *
 * The configuration is read in the constructor, so a bound adapter fails the boot (fail-closed)
 * naming the missing variables; with the empty adapter bound this class is never constructed.
 *
 * BTP answers HTTP 200 even for functional errors, so the body decides: any `E` message, or a body
 * without an id, is a rejection. Network errors, timeouts, a failed token request, a 401 and a 5xx
 * are transport failures (a retry can help); any other non-2xx status is a rejection. Failures carry
 * the kind and the status and never a body, a header, the token or the secret.
 */
@Injectable()
export class Iag7BtpClient {
  private readonly logger = new Logger(Iag7BtpClient.name);
  private readonly config: Iag7BtpConfig = iag7ResolveBtpConfig();

  async sendInvoice(invoice: Iag7BtpInvoiceDto): Promise<Iag7BtpSendResult> {
    const token = await this.requestToken();
    const response = await this.call(
      'invoice',
      this.config.invoiceUrl,
      {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      JSON.stringify([invoice]),
    );

    if (response.status === 401 || response.status >= 500) {
      throw this.fail('invoice', 'TRANSPORT', response.status);
    }
    if (!response.ok) {
      throw this.fail('invoice', 'REJECTED', response.status);
    }

    return this.readAnswer(response);
  }

  private async requestToken(): Promise<string> {
    const { clientId, clientSecret, tokenUrl } = this.config;
    const response = await this.call(
      'token',
      tokenUrl,
      {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      'grant_type=client_credentials&response_type=token',
    );

    if (!response.ok) {
      throw this.fail('token', 'TRANSPORT', response.status);
    }

    const accessToken = await this.parse<{ access_token?: unknown }>(response)
      .then((body) => body?.access_token)
      .catch(() => undefined);

    if (typeof accessToken !== 'string' || accessToken.length === 0) {
      throw this.fail('token', 'TRANSPORT', response.status);
    }

    return accessToken;
  }

  private async readAnswer(response: Response): Promise<Iag7BtpSendResult> {
    const body = await this.parse<Iag7BtpStandardResponse>(response).catch(() => undefined);

    if (!body) {
      throw this.fail('invoice', 'REJECTED', response.status);
    }

    const messages = body.lstMessage ?? [];
    if (messages.some(({ messageType }) => messageType === 'E')) {
      throw this.fail('invoice', 'REJECTED', response.status, messages);
    }

    const id = body.content?.[0];
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw this.fail('invoice', 'REJECTED', response.status, messages);
    }

    return { id, messages };
  }

  private async call(
    step: Step,
    url: string,
    headers: Record<string, string>,
    body: string,
  ): Promise<Response> {
    try {
      return await fetch(url, {
        method: 'POST',
        headers,
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      // Only the error name and code: a message could echo what the request carried.
      const cause = (error as { cause?: { code?: unknown } }).cause;
      const code = typeof cause?.code === 'string' ? ` (${cause.code})` : '';
      const name = error instanceof Error ? error.name : 'Error';

      throw this.fail(step, 'TRANSPORT', undefined, undefined, `${name}${code}`);
    }
  }

  private async parse<T>(response: Response): Promise<T> {
    return (await response.json()) as T;
  }

  private fail(
    step: Step,
    kind: 'TRANSPORT' | 'REJECTED',
    httpStatus?: number,
    messages?: Iag7BtpMessage[],
    detail?: string,
  ): Iag7BtpClientError {
    const url = step === 'token' ? this.config.tokenUrl : this.config.invoiceUrl;
    const status = httpStatus === undefined ? '' : ` with HTTP ${httpStatus}`;
    const reason = detail ? `: ${detail}` : '';

    this.logger.error(
      `BTP ${step} request failed: kind=${kind} status=${httpStatus ?? 'none'} host=${new URL(url).host}`,
    );

    return new Iag7BtpClientError(`BTP ${step} request failed${status}${reason}`, {
      kind,
      httpStatus,
      messages,
    });
  }
}
