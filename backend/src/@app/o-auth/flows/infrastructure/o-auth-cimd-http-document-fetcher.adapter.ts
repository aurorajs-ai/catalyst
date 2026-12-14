import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuthCimdDocumentRefusedError } from '../domain/errors/index.js';
import type { OAuthCimdDocument, OAuthCimdDocumentFetcher } from '../domain/ports/index.js';

const TIMEOUT_MS = 5000;
const MAX_BODY_BYTES = 5 * 1024;

/**
 * HTTP adapter of the CIMD document fetcher port. The `OAUTH_CIMD_ALLOWED_HOSTS` allow-list
 * (comma-separated hostnames, case-insensitive; empty or undeclared allows nothing) is checked
 * before any request is made. The request is `https` only, follows no redirect, and the whole
 * exchange (headers and body) is bounded by 5 seconds and 5 KB.
 */
@Injectable()
export class OAuthCimdHttpDocumentFetcherAdapter implements OAuthCimdDocumentFetcher {
  constructor(private readonly configService: ConfigService) {}

  async fetch(clientIdUrl: string): Promise<OAuthCimdDocument> {
    const url = this.parseAllowedHttpsUrl(clientIdUrl);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(url.toString(), {
        redirect: 'manual',
        signal: controller.signal,
        headers: { accept: 'application/json' },
      });
      if (response.status < 200 || response.status > 299) {
        throw new OAuthCimdDocumentRefusedError(`HTTP ${response.status}`);
      }
      const text = await this.readCapped(response);
      return this.parseObject(text);
    } catch (error) {
      if (error instanceof OAuthCimdDocumentRefusedError) throw error;
      throw new OAuthCimdDocumentRefusedError(
        error instanceof Error ? error.message : 'transport failure',
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private parseAllowedHttpsUrl(clientIdUrl: string): URL {
    let url: URL;
    try {
      url = new URL(clientIdUrl);
    } catch {
      throw new OAuthCimdDocumentRefusedError('not a URL');
    }
    if (url.protocol !== 'https:') throw new OAuthCimdDocumentRefusedError('not https');

    const allowed = (this.configService.get<string>('OAUTH_CIMD_ALLOWED_HOSTS') ?? '')
      .split(',')
      .map((host) => host.trim().toLowerCase())
      .filter((host) => host.length > 0);
    if (!allowed.includes(url.hostname.toLowerCase())) {
      throw new OAuthCimdDocumentRefusedError('host not allowed');
    }
    return url;
  }

  private async readCapped(response: Response): Promise<string> {
    if (!response.body) return '';
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new OAuthCimdDocumentRefusedError('body over 5 KB');
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks).toString('utf8');
  }

  private parseObject(text: string): OAuthCimdDocument {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new OAuthCimdDocumentRefusedError('body is not JSON');
    }
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      throw new OAuthCimdDocumentRefusedError('body is not a JSON object');
    }
    return parsed as OAuthCimdDocument;
  }
}
