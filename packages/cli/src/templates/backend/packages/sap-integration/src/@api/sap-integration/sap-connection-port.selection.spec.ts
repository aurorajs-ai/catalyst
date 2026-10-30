/**
 * Bootstrap smoke — SAP_CONNECTION_PORT provider selection (task 5.2).
 *
 * Verifies that the factory provider in SapIntegrationModule wires the correct
 * adapter to SAP_CONNECTION_PORT based on SAP_CONNECTION_TYPE:
 *
 *   SAP_CONNECTION_TYPE=on-premise  → SapOnPremiseAdapter
 *   SAP_CONNECTION_TYPE=public-cloud → SapPublicCloudAdapter
 *   SAP_CONNECTION_TYPE unset        → SapPublicCloudAdapter (default)
 *
 * Strategy: resolve SAP_CONNECTION_PORT through the REAL production provider
 * (sapConnectionPortProvider imported from sap-integration.module.ts) with stub
 * adapter and config dependencies. Any swap/flip in the module factory — changed
 * comparison, swapped inject order, altered default — will break these tests.
 */

import {
  SAP_CONNECTION_PORT,
  SAP_CONNECTION_TYPE_ENV,
  SapOnPremiseAdapter,
  SapPublicCloudAdapter,
} from '@app/sap-integration/infrastructure/index.js';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { sapConnectionPortProvider } from './sap-connection-port.provider.js';

/** Minimal stubs — only the token identity matters for provider resolution. */
const stubPublicCloud = { tag: 'public-cloud' } as unknown as SapPublicCloudAdapter;
const stubOnPremise = { tag: 'on-premise' } as unknown as SapOnPremiseAdapter;

const buildConfigStub = (type: string | undefined): Pick<ConfigService, 'get'> => ({
  get: (key: string) => (key === SAP_CONNECTION_TYPE_ENV ? type : undefined),
});

const resolvePort = async (type: string | undefined): Promise<unknown> => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      sapConnectionPortProvider,
      { provide: SapPublicCloudAdapter, useValue: stubPublicCloud },
      { provide: SapOnPremiseAdapter, useValue: stubOnPremise },
      { provide: ConfigService, useValue: buildConfigStub(type) },
    ],
  }).compile();

  return moduleRef.get(SAP_CONNECTION_PORT);
};

describe('SAP_CONNECTION_PORT selection factory', () => {
  it('resolves to SapOnPremiseAdapter when SAP_CONNECTION_TYPE=on-premise', async () => {
    const port = await resolvePort('on-premise');
    expect(port).toBe(stubOnPremise);
  });

  it('resolves to SapPublicCloudAdapter when SAP_CONNECTION_TYPE=public-cloud', async () => {
    const port = await resolvePort('public-cloud');
    expect(port).toBe(stubPublicCloud);
  });

  it('resolves to SapPublicCloudAdapter when SAP_CONNECTION_TYPE is unset (default)', async () => {
    const port = await resolvePort(undefined);
    expect(port).toBe(stubPublicCloud);
  });
});
