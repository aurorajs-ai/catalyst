/**
 * TDD spec for HealthService.
 *
 * Tests cover:
 *  A. On successful HTTP response, both `version` and `status` signals are set from the response
 *  B. On HTTP error, previously-set values are preserved (silent degradation —
 *     signals are NOT wiped to null) and the returned promise still resolves
 *     (bootstrap is never blocked)
 *  C. `fetch()` calls the correct REST endpoint: `<api.rest>/health`
 */

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { HealthService } from './health.service';

describe('HealthService', () => {
  let service: HealthService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(HealthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  // ─── Initial state ───────────────────────────────────────────────────────────

  it('exposes version as null before fetch() is called', () => {
    expect(service.version()).toBeNull();
  });

  it('exposes status as null before fetch() is called', () => {
    expect(service.status()).toBeNull();
  });

  // ─── A. Successful fetch ─────────────────────────────────────────────────────

  describe('fetch() — success', () => {
    it('sets the version signal to the value from the response body', () => {
      service.fetch();
      const req = httpTesting.expectOne(() => true);
      req.flush({ status: 'ok', version: '2.3.4', timestamp: '2024-01-01T00:00:00Z' });

      expect(service.version()).toBe('2.3.4');
    });

    it('sets the status signal to the value from the response body', () => {
      service.fetch();
      const req = httpTesting.expectOne(() => true);
      req.flush({ status: 'ok', version: '2.3.4', timestamp: '2024-01-01T00:00:00Z' });

      expect(service.status()).toBe('ok');
    });
  });

  // ─── B. HTTP error ───────────────────────────────────────────────────────────
  //
  // Both tests follow the same pattern:
  //   1. Drive a SUCCESSFUL fetch first so the signals hold real values.
  //   2. Drive a SECOND fetch that fails (network error / 500).
  //   3. Assert the previously-set values are preserved — NOT wiped to null.
  //   4. Assert the promise resolves — bootstrap is never blocked.
  //
  // Why these tests would FAIL if `catchError(() => EMPTY)` were removed:
  //   Without catchError the error propagates to subscribe()'s error handler.
  //   The `complete` callback never fires, so the Promise resolve() is never
  //   called — the promise hangs indefinitely, blocking bootstrap.
  //   Assertion (b) (resolves within the test timeout) would therefore time out
  //   and fail. Assertions for (a) guard against regressions where someone adds
  //   `this._version.set(null)` or `this._status.set(null)` inside catchError,
  //   which would wipe previously-set values and break silent-degradation behaviour.

  describe('fetch() — HTTP error', () => {
    it('preserves the previously-set version and status on a network error and the promise resolves', async () => {
      // Step 1 — successful fetch establishes known values
      const successPromise = service.fetch();
      const successReq = httpTesting.expectOne(() => true);
      successReq.flush({ status: 'ok', version: '1.2.3', timestamp: '2024-01-01T00:00:00Z' });
      await successPromise;
      expect(service.version()).toBe('1.2.3');
      expect(service.status()).toBe('ok');

      // Step 2 — second fetch fails with a network error
      const errorPromise = service.fetch();
      const errorReq = httpTesting.expectOne(() => true);
      errorReq.error(new ProgressEvent('error'));

      // (a) Previously-set values are preserved — not wiped to null
      expect(service.version()).toBe('1.2.3');
      expect(service.status()).toBe('ok');

      // (b) Promise still resolves — bootstrap is never blocked
      await expect(errorPromise).resolves.toBeUndefined();
    });

    it('preserves the previously-set version and status on a 500 server error and the promise resolves', async () => {
      // Step 1 — successful fetch establishes known values
      const successPromise = service.fetch();
      const successReq = httpTesting.expectOne(() => true);
      successReq.flush({ status: 'ok', version: '1.2.3', timestamp: '2024-01-01T00:00:00Z' });
      await successPromise;
      expect(service.version()).toBe('1.2.3');
      expect(service.status()).toBe('ok');

      // Step 2 — second fetch fails with a 500 server error
      const errorPromise = service.fetch();
      const errorReq = httpTesting.expectOne(() => true);
      errorReq.flush('Internal Server Error', { status: 500, statusText: 'Internal Server Error' });

      // (a) Previously-set values are preserved — not wiped to null
      expect(service.version()).toBe('1.2.3');
      expect(service.status()).toBe('ok');

      // (b) Promise still resolves — bootstrap is never blocked
      await expect(errorPromise).resolves.toBeUndefined();
    });
  });

  // ─── C. Endpoint URL ─────────────────────────────────────────────────────────

  describe('fetch() — endpoint', () => {
    it('calls the correct endpoint: api.rest + /health', () => {
      service.fetch();
      const req = httpTesting.expectOne((r) => r.url.endsWith('/health'));
      expect(req.request.method).toBe('GET');
      req.flush({ status: 'ok', version: '1.0.0', timestamp: '' });
    });
  });
});
