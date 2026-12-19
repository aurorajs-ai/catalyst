import { expect } from 'chai';

import {
  assertAdminEmailDomain,
  type DnsLookup,
} from '../../src/deploy/domain/admin-email-domain.ts';

function dnsError(code: string): Error {
  return Object.assign(new Error(`query ${code}`), { code });
}

function lookupFailingWith(code: string): DnsLookup {
  const fails = async (): Promise<never> => {
    throw dnsError(code);
  };

  return { resolve4: fails, resolve6: fails, resolveMx: fails };
}

async function noData(): Promise<never> {
  throw dnsError('ENODATA');
}

function lookupThatFails(code: string, failing: 'resolve4' | 'resolve6' | 'resolveMx'): DnsLookup {
  const failingAll = lookupFailingWith(code);

  return {
    resolve4: failing === 'resolve4' ? failingAll.resolve4 : noData,
    resolve6: failing === 'resolve6' ? failingAll.resolve6 : noData,
    resolveMx: failing === 'resolveMx' ? failingAll.resolveMx : noData,
  };
}

async function messageOf(promise: Promise<void>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the check to reject');
}

describe('assertAdminEmailDomain', () => {
  for (const code of ['ENODATA', 'ENOTFOUND']) {
    it(`treats ${code} on every record type as a domain without records`, async () => {
      const message = await messageOf(
        assertAdminEmailDomain('ops@nowhere.invalid', lookupFailingWith(code)),
      );

      expect(message).to.include('has no MX, A or AAAA record');
    });
  }

  for (const code of ['ETIMEOUT', 'ECONNREFUSED', 'ESERVFAIL']) {
    for (const failing of ['resolveMx', 'resolve4', 'resolve6'] as const) {
      it(`propagates ${code} from ${failing} as a lookup failure, not as a missing record`, async () => {
        const message = await messageOf(
          assertAdminEmailDomain('ops@avvale.com', lookupThatFails(code, failing)),
        );

        expect(message).to.include('DNS lookup');
        expect(message).to.include('avvale.com');
        expect(message).to.include(code);
        expect(message).to.not.include('has no MX, A or AAAA record');
      });
    }
  }

  it('accepts a domain whose MX exists without consulting A or AAAA', async () => {
    const lookup: DnsLookup = {
      resolve4: lookupFailingWith('ETIMEOUT').resolve4,
      resolve6: lookupFailingWith('ETIMEOUT').resolve6,
      resolveMx: async () => [{ exchange: 'mail.avvale.com', priority: 10 }],
    };

    await assertAdminEmailDomain('ops@avvale.com', lookup);
  });
});
