/**
 * Unit-level isolation spec for `partner-contact`'s tenant scoping.
 *
 * `@TenantConstraint` / `@TenantPolicy` wrap `descriptor.value` (the same mechanism
 * `catalyst-backend-testing` documents for `@ApplySchema`/`@Format`/`@Sanitize`/`@EmitEvent`), so
 * calling a decorated resolver method directly exercises the exact same code path NestJS's request
 * pipeline would — no HTTP, no GraphQL layer, no database required. This complements
 * `partner-contact-tenant-scoping.e2e-spec.ts`, which proves the SAME four guarantees over the real
 * transport; it does not replace it.
 *
 * Every assertion inspects the STATEMENT the resolver hands to the next layer (the `constraint`
 * object built by `@TenantConstraint`, or whether the handler was invoked at all for a rejected
 * write) — never merely that a mock function was called.
 */

// The resolvers carry `@Auth`, which drags in `@aurora/modules/authentication` and transitively
// `jwks-rsa` (ESM ts-jest cannot transform). Mock the adapter before any import — same "Jest + @Auth
// ESM limitation" workaround `partner-contact-tenant-scoping.e2e-spec.ts` uses.
vi.mock(
  '@aurora/modules/authentication/infrastructure/strategies/aurora-hub/aurora-hub-consumer.adapter.js',
  () => ({
    AuroraHubConsumerAdapter: class AuroraHubConsumerAdapterMock {
      getPassportOptions() {
        return { jwtFromRequest: () => null, secretOrKey: 'mock' };
      }
      validate(): Promise<Record<string, never>> {
        return Promise.resolve({});
      }
    },
  }),
);

import { IamAccount } from '@api/graphql.js';
import {
  BusinessPartnerPortalCreatePartnerContactHandler,
  BusinessPartnerPortalGetPartnerContactsHandler,
} from '@app/business-partner-portal/partner-contact/index.js';
import { TenantScopeViolationError } from '@aurorajs.dev/core-back';

import { BusinessPartnerPortalCreatePartnerContactResolver } from './business-partner-portal-create-partner-contact.resolver.js';
import { BusinessPartnerPortalGetPartnerContactsResolver } from './business-partner-portal-get-partner-contacts.resolver.js';

const scopedAccount = (dTenants: string[]) => ({ dTenants }) as unknown as IamAccount;

describe('business-partner-portal/partner-contact — tenant isolation (direct resolver call)', () => {
  describe('(a) a read with no filter of its own is scoped to the caller dTenants', () => {
    it('builds a constraint naming exactly the caller tenants, with no caller constraint to combine', async () => {
      const handler = { main: vi.fn().mockResolvedValue([]) };
      const resolver = new BusinessPartnerPortalGetPartnerContactsResolver(
        handler as unknown as BusinessPartnerPortalGetPartnerContactsHandler,
      );
      const account = scopedAccount(['tenant-a']);

      await resolver.main(account, undefined, undefined, 'UTC');

      expect(handler.main).toHaveBeenCalledWith(
        account,
        undefined,
        { where: { tenantId: { in: ['tenant-a'] } } },
        {
          timezone: 'UTC',
        },
      );
    });
  });

  describe('(b) a write whose payload names a tenant outside the caller scope is rejected', () => {
    it('throws before the handler — and the create handler is NEVER invoked', async () => {
      const handler = { main: vi.fn() };
      const resolver = new BusinessPartnerPortalCreatePartnerContactResolver(
        handler as unknown as BusinessPartnerPortalCreatePartnerContactHandler,
      );
      const account = scopedAccount(['tenant-a']);
      const payload = {
        id: 'contact-1',
        tenantId: 'tenant-b', // outside the caller's ['tenant-a'] scope
        businessPartnerId: 'bp-1',
      } as Parameters<typeof resolver.main>[0];

      // `@TenantPolicy`'s wrapper is a plain (non-async) function that throws BEFORE ever calling
      // the wrapped method — the rejection is synchronous, not a rejected promise.
      expect(() => resolver.main(payload, account, undefined, undefined)).toThrow(
        TenantScopeViolationError,
      );
      expect(handler.main).not.toHaveBeenCalled();
    });
  });

  describe('(c) a caller-supplied constraint narrows and never cancels', () => {
    it('an `or` disjunction that never mentions tenantId still gets the WHOLE disjunction wrapped in one AND operand alongside the tenant predicate', async () => {
      const handler = { main: vi.fn().mockResolvedValue([]) };
      const resolver = new BusinessPartnerPortalGetPartnerContactsResolver(
        handler as unknown as BusinessPartnerPortalGetPartnerContactsHandler,
      );
      const account = scopedAccount(['tenant-a']);
      // Regression guard for the merge-by-index leak: a naive `lodash.merge` combines arrays by
      // index and would land the tenant predicate on only the FIRST `or` operand, leaving the
      // second unscoped. Neither operand below mentions the tenant column at all.
      const callerConstraint = {
        where: { or: [{ isActive: { eq: true } }, { isActive: { eq: false } }] },
      };

      await resolver.main(account, undefined, callerConstraint, undefined);

      expect(handler.main).toHaveBeenCalledWith(
        account,
        undefined,
        { where: { and: [callerConstraint.where, { tenantId: { in: ['tenant-a'] } }] } },
        { timezone: undefined },
      );
    });
  });

  describe('(d) an empty dTenants matches nothing rather than everything (fail closed)', () => {
    it('builds an `in: []` predicate — a scope that widens to nothing would open the boundary instead of closing it', async () => {
      const handler = { main: vi.fn().mockResolvedValue([]) };
      const resolver = new BusinessPartnerPortalGetPartnerContactsResolver(
        handler as unknown as BusinessPartnerPortalGetPartnerContactsHandler,
      );
      const account = scopedAccount([]);

      await resolver.main(account, undefined, undefined, undefined);

      expect(handler.main).toHaveBeenCalledWith(
        account,
        undefined,
        { where: { tenantId: { in: [] } } },
        {
          timezone: undefined,
        },
      );
    });
  });
});
