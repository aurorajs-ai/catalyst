// TDD — RED phase for StorageAccountSignedUrlAdapter.
//
// Turns `generateReadSharedAccessSignature` (D4) from dead code into live
// code: the adapter delegates to `StorageAccountSharedAccessSignatureService`
// via `storageAccountApplySharedAccessSignatureFunction`, which is
// FAIL-CLOSED (a signing error propagates — the adapter never returns a raw
// or unsigned URL).
import { StorageAccountSharedAccessSignatureService } from '@app/storage-account/shared-access-signature/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';

import { StorageAccountSignedUrlAdapter } from './storage-account-signed-url.adapter.js';

describe('StorageAccountSignedUrlAdapter', () => {
  let adapter: StorageAccountSignedUrlAdapter;
  let sharedAccessSignatureService: { generateReadSharedAccessSignature: Mock };

  beforeEach(async () => {
    sharedAccessSignatureService = { generateReadSharedAccessSignature: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageAccountSignedUrlAdapter,
        {
          provide: StorageAccountSharedAccessSignatureService,
          useValue: sharedAccessSignatureService,
        },
      ],
    }).compile();

    adapter = module.get(StorageAccountSignedUrlAdapter);
  });

  it('delegates to StorageAccountSharedAccessSignatureService.generateReadSharedAccessSignature', () => {
    sharedAccessSignatureService.generateReadSharedAccessSignature.mockReturnValue(
      'http://host/private/a.pdf?exp=1&sig=abc',
    );

    const result = adapter.signReadUrl('http://host/private/a.pdf', 10 * 60 * 1000);

    expect(sharedAccessSignatureService.generateReadSharedAccessSignature).toHaveBeenCalledWith(
      'http://host/private/a.pdf',
      10 * 60 * 1000,
    );
    expect(result).toBe('http://host/private/a.pdf?exp=1&sig=abc');
  });

  it('propagates a signing error fail-closed and NEVER returns an unsigned url', () => {
    const rawUrl = 'http://host/private/a.pdf';
    sharedAccessSignatureService.generateReadSharedAccessSignature.mockImplementation(() => {
      throw new Error('STORAGE_ACCOUNT_SIGNING_SECRET is not configured (fail-closed).');
    });

    let returnedValue: unknown;
    let thrown: unknown;
    try {
      returnedValue = adapter.signReadUrl(rawUrl, 10 * 60 * 1000);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Error);
    expect(returnedValue).toBeUndefined();
  });

  it('implements the IStorageAccountSignedUrl contract (signReadUrl present)', () => {
    expect(typeof adapter.signReadUrl).toBe('function');
  });
});
