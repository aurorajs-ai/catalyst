// TDD for BusinessPartnerPortalSupplierLegalEntityConditionService (T-136, PRD F8): the rules-engine
// field that tells whether the supplier of an invoice is assigned to the invoice's legal entity.
//
// The pivot query is answered by a tiny in-test evaluator of the `where` the service sends (and/eq
// over the two key columns), so each filter is proven by behaviour: drop one clause from the query
// and an unassigned pair is reported as assigned.

vi.mock(
  '@app/business-partner-portal/business-partner-legal-entity/application/get/business-partner-portal-get-business-partners-legal-entities.service.js',
  () => ({
    BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService: class BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService {},
  }),
);

import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/get/business-partner-portal-get-business-partners-legal-entities.service.js';
import type { QueryStatement, RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  BUSINESS_PARTNER_PORTAL_SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY_FIELD_CODE,
  BusinessPartnerPortalSupplierLegalEntityConditionService,
} from './business-partner-portal-supplier-legal-entity-condition.service.js';

interface Assignment {
  businessPartnerId: string;
  legalEntityId: string;
}

const ASSIGNMENTS: Assignment[] = [
  { businessPartnerId: 'bp-1', legalEntityId: 'le-1' },
  { businessPartnerId: 'bp-2', legalEntityId: 'le-2' },
];

type Clause = Partial<Record<keyof Assignment, { eq: string }>>;

const matches = (row: Assignment, clause: Clause): boolean =>
  Object.entries(clause).every(
    ([column, condition]) => row[column as keyof Assignment] === condition.eq,
  );

const REPOSITORY_OPTIONS = { transaction: 'tx' } as unknown as RepositoryOptions;

describe('BusinessPartnerPortalSupplierLegalEntityConditionService', () => {
  let getService: { main: ReturnType<typeof vi.fn> };
  let condition: BusinessPartnerPortalSupplierLegalEntityConditionService;

  beforeEach(() => {
    getService = {
      main: vi.fn(async (queryStatement?: QueryStatement) => {
        const clauses = (queryStatement?.where as { and: Clause[] }).and;

        return ASSIGNMENTS.filter((row) => clauses.every((clause) => matches(row, clause)));
      }),
    };
    condition = new BusinessPartnerPortalSupplierLegalEntityConditionService(
      getService as unknown as BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService,
    );
  });

  const resolve = (item: {
    id: string;
    businessPartnerId?: string | null;
    legalEntityId?: string | null;
  }) => condition.field().resolve(item, REPOSITORY_OPTIONS);

  it('declares the field under a stable code', () => {
    expect(condition.field().code).toBe(
      BUSINESS_PARTNER_PORTAL_SUPPLIER_ASSIGNED_TO_LEGAL_ENTITY_FIELD_CODE,
    );
  });

  it('declares a TEXT value type: a rule compares the fact as the text true or false', () => {
    expect(condition.field().valueType).toBe('TEXT');
  });

  it('holds when the supplier is assigned to the legal entity of the invoice', async () => {
    await expect(
      resolve({ id: 'inv-1', businessPartnerId: 'bp-1', legalEntityId: 'le-1' }),
    ).resolves.toBe(true);
  });

  it('does not hold when the supplier is assigned only to another legal entity', async () => {
    await expect(
      resolve({ id: 'inv-2', businessPartnerId: 'bp-1', legalEntityId: 'le-2' }),
    ).resolves.toBe(false);
  });

  it('does not hold when the legal entity has other suppliers but not this one', async () => {
    await expect(
      resolve({ id: 'inv-3', businessPartnerId: 'bp-3', legalEntityId: 'le-1' }),
    ).resolves.toBe(false);
  });

  it.each([
    ['no supplier', { id: 'inv-4', businessPartnerId: null, legalEntityId: 'le-1' }],
    ['no legal entity', { id: 'inv-5', businessPartnerId: 'bp-1', legalEntityId: null }],
    ['neither', { id: 'inv-6' }],
  ])('does not hold, and does not fail, with %s identified', async (_label, item) => {
    await expect(resolve(item)).resolves.toBe(false);
    expect(getService.main).not.toHaveBeenCalled();
  });

  it('reads the relation through the run options, so it joins the evaluation transaction', async () => {
    await resolve({ id: 'inv-1', businessPartnerId: 'bp-1', legalEntityId: 'le-1' });

    expect(getService.main).toHaveBeenCalledWith(expect.anything(), undefined, {
      repositoryOptions: REPOSITORY_OPTIONS,
    });
  });
});
