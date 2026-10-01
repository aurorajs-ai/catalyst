import { IamAccount, IamAccountTypeEnum, IamUpdateAccountsInput } from '@api/graphql.js';
import {
  IamCountAccountService,
  IamGetAccountsService,
  IamUpdateAccountsService,
} from '@app/iam/account/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { IAM_ACCOUNT_SESSION_REVOKER } from '@bridges/iam/account-session/index.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { IamUpdateAccountsHandler } from './iam-update-accounts.handler.js';

const buildPayload = (overrides: Partial<IamUpdateAccountsInput> = {}): IamUpdateAccountsInput => ({
  ...overrides,
});

/**
 * Asserting only the exception class would also pass for any other 400 (a type or null-element
 * failure); the message binds the assertion to the readonly gate
 * (`buildReadonlyFieldRejectedMessage` in `type-handler.types.ts`).
 */
const readonlyRejection = (field: string) => ({
  response: {
    message: expect.arrayContaining([
      expect.stringMatching(new RegExp(`^${field}: property is readonly`)),
    ]),
  },
});

const buildAccount = (overrides: Partial<IamAccount> = {}): IamAccount =>
  ({
    id: 'a1111111-a111-4111-8111-111111111111',
    type: IamAccountTypeEnum.USER,
    ...overrides,
  }) as unknown as IamAccount;

describe('IamUpdateAccountsHandler', () => {
  let handler: IamUpdateAccountsHandler;
  let updateService: { main: Mock };
  let getService: { main: Mock };
  let countService: { main: Mock };
  let eventEmitter: { emit: Mock };
  let sessionRevoker: { revokeAllForAccounts: Mock };

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    getService = { main: vi.fn().mockResolvedValue([]) };
    countService = { main: vi.fn().mockResolvedValue(0) };
    eventEmitter = { emit: vi.fn() };
    sessionRevoker = { revokeAllForAccounts: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamUpdateAccountsHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: IamUpdateAccountsService, useValue: updateService },
        { provide: IamGetAccountsService, useValue: getService },
        { provide: IamCountAccountService, useValue: countService },
        { provide: IAM_ACCOUNT_SESSION_REVOKER, useValue: sessionRevoker },
      ],
    }).compile();

    handler = module.get<IamUpdateAccountsHandler>(IamUpdateAccountsHandler);
  });

  it('rejects a bulk update that would change the type of a matched account', async () => {
    countService.main.mockResolvedValueOnce(0); // managed-record guard: no managed offender
    countService.main.mockResolvedValueOnce(1); // decide: an offender exists
    getService.main.mockResolvedValueOnce([
      buildAccount({ id: 'x', type: IamAccountTypeEnum.USER }),
    ]); // describe: names it

    await expect(
      handler.main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), {
        where: { id: { in: ['x'] } },
      }),
    ).rejects.toMatchObject({
      response: { translation: 'iam.error.typeImmutableBulk' },
    });

    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('allows a bulk update that repeats the same type on every matched account (count === 0)', async () => {
    countService.main.mockResolvedValueOnce(0); // decide: no offender

    await handler.main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), {
      where: { id: { in: ['x', 'y'] } },
    });

    expect(updateService.main).toHaveBeenCalledTimes(1);
  });

  // DECIDE step — structural regression guard. `$count` compiles WHERE only
  // (`executeCount` → `connection.$count(this.table, this.compileWhereSql(translation))`), so a
  // statement built with no `limit`/`offset` at all is the property that makes pagination inert
  // here, from EITHER channel — not a literal this handler has to remember to pick correctly.
  it('the decide step queries the count service with a statement composing the caller where AND the type-mismatch predicate, with no limit/offset', async () => {
    const callerWhere: QueryStatement['where'] = { isActive: { eq: true } };
    countService.main.mockResolvedValueOnce(0);

    await handler.main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), {
      where: callerWhere,
      limit: 10,
      offset: 999999,
    });

    expect(countService.main).toHaveBeenCalledWith(
      { where: { and: [callerWhere, { type: { ne: IamAccountTypeEnum.SERVICE } }] } },
      undefined,
      undefined,
    );
  });

  it('when the count comes back zero, no describe read happens and the update proceeds', async () => {
    countService.main.mockResolvedValueOnce(0);
    getService.main.mockResolvedValueOnce([]); // this is the FINAL read, not a describe probe

    await handler.main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), {
      where: { id: { in: ['x', 'y'] } },
    });

    expect(getService.main).toHaveBeenCalledTimes(1);
    expect(updateService.main).toHaveBeenCalledTimes(1);
  });

  it('the describe read is bounded to limit:1 and drops the caller query offset, even when the caller supplied both', async () => {
    countService.main.mockResolvedValueOnce(1);
    getService.main.mockResolvedValueOnce([
      buildAccount({ id: 'x', type: IamAccountTypeEnum.USER }),
    ]);

    // The describe read throws (an offender was found) — that is expected here; only the
    // arguments recorded on the mock are under test.
    await handler
      .main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), {
        where: { isActive: { eq: true } },
        limit: 10,
        offset: 999999,
      })
      .catch(() => undefined);

    const [describeStatement] = getService.main.mock.calls[0];
    expect(describeStatement.limit).toBe(1);
    expect(describeStatement).not.toHaveProperty('offset');
    expect(describeStatement).not.toHaveProperty('order');
  });

  // The exploit from the security review (query channel), expressed as a test: a paginated
  // describe read is blinded by a large `offset` in `query`, but the decide step (count) never
  // carries one, so the batch is still rejected.
  it('rejects the exploit: a differing type plus query offset:999999 must still be rejected', async () => {
    countService.main.mockResolvedValueOnce(0); // managed-record guard: no managed offender
    countService.main.mockResolvedValueOnce(1);
    getService.main.mockResolvedValueOnce([
      buildAccount({ id: 'x', type: IamAccountTypeEnum.USER }),
    ]);

    await expect(
      handler.main(buildPayload({ type: IamAccountTypeEnum.SERVICE }), {
        where: { isActive: { eq: true } },
        offset: 999999,
      }),
    ).rejects.toMatchObject({ response: { translation: 'iam.error.typeImmutableBulk' } });

    expect(updateService.main).not.toHaveBeenCalled();
  });

  // The SECOND exploit channel: `constraint` is client-supplied on this endpoint and merges OVER
  // `queryStatement` (`mergeQueryConstraintStatement`'s `merge({}, query, constraint)` — last
  // source wins on scalar keys). A guard that reads via `getService.main` and forwards
  // `constraint` unmodified is blinded by `constraint: { offset: 999999 }` exactly like the query
  // channel. `$count` never applies `limit`/`offset` from either channel, so the decide step is
  // immune; only the describe read must strip the windowing keys from `constraint` before using
  // it (never its `where`, honoured as legitimate scope). Modeled here: a read that still carries
  // an `offset` from either `query` or `constraint` sees an empty page (a stand-in for the real
  // merge-then-window SQL behaviour), while `$count` always sees the true count regardless.
  it('rejects the exploit: pagination injected via constraint (offset:999999) with a differing type is still rejected', async () => {
    countService.main.mockResolvedValueOnce(0); // managed-record guard: no managed offender
    countService.main.mockResolvedValueOnce(1); // $count ignores limit/offset from either channel
    getService.main.mockImplementationOnce(
      async (probeQueryStatement?: QueryStatement, probeConstraint?: QueryStatement) =>
        probeQueryStatement?.offset !== undefined || probeConstraint?.offset !== undefined
          ? [] // a read that forwarded the constraint's offset would see an empty page here
          : [buildAccount({ id: 'x', type: IamAccountTypeEnum.USER })],
    );

    await expect(
      handler.main(
        buildPayload({ type: IamAccountTypeEnum.SERVICE }),
        { where: { isActive: { eq: true } } },
        { offset: 999999 },
      ),
    ).rejects.toMatchObject({ response: { translation: 'iam.error.typeImmutableBulk' } });

    expect(updateService.main).not.toHaveBeenCalled();
  });

  // The nastier variant: `constraint: { limit: 0 }` overrides ANY literal bound the handler sets
  // on its own probe statement (last-source-wins merge), so no choice of `limit` on our side can
  // save a probe-based guard. Only a count, which never applies `limit` at all, is immune.
  it('rejects the exploit: constraint limit:0 with a differing type is still rejected', async () => {
    countService.main.mockResolvedValueOnce(0); // managed-record guard: no managed offender
    countService.main.mockResolvedValueOnce(1);
    getService.main.mockImplementationOnce(
      async (probeQueryStatement?: QueryStatement, probeConstraint?: QueryStatement) =>
        probeQueryStatement?.limit === 0 || probeConstraint?.limit === 0
          ? []
          : [buildAccount({ id: 'x', type: IamAccountTypeEnum.USER })],
    );

    await expect(
      handler.main(
        buildPayload({ type: IamAccountTypeEnum.SERVICE }),
        { where: { isActive: { eq: true } } },
        { limit: 0 },
      ),
    ).rejects.toMatchObject({ response: { translation: 'iam.error.typeImmutableBulk' } });

    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('does not run the TYPE decide/describe steps when the payload does not touch type', async () => {
    getService.main.mockResolvedValueOnce([]); // this is the FINAL read, not a decide/describe step

    await handler.main(buildPayload({}), { where: { isActive: { eq: true } } });

    // The managed-record guard (T-201) always runs its own count first — only the
    // TYPE-immutability decide/describe pair is skipped when payload.type is absent.
    expect(countService.main).toHaveBeenCalledTimes(1);
    expect(getService.main).toHaveBeenCalledTimes(1);
    expect(getService.main).toHaveBeenCalledWith(
      { where: { isActive: { eq: true } } },
      undefined,
      undefined,
    );
    expect(updateService.main).toHaveBeenCalledTimes(1);
  });

  // The bulk-update path had NO defence at all before this change: dApplicationCodes,
  // dPermissions and dTenants are derived OUTPUT columns nothing here recomputes, so a
  // client-supplied value used to reach the persistence delta verbatim (the
  // privilege-escalation path the incident comment on the by-id handler warns about).
  // `readonly: true` on the field schema now rejects all three uniformly.
  it('rejects a client-supplied dApplicationCodes', async () => {
    const payload = {
      ...buildPayload(),
      dApplicationCodes: ['APP_HACKED'],
    } as IamUpdateAccountsInput;

    await expect(handler.main(payload, { where: { id: { in: ['x'] } } })).rejects.toMatchObject(
      readonlyRejection('dApplicationCodes'),
    );
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dPermissions', async () => {
    const payload = {
      ...buildPayload(),
      dPermissions: { all: ['SUDO'] },
    } as IamUpdateAccountsInput;

    await expect(handler.main(payload, { where: { id: { in: ['x'] } } })).rejects.toMatchObject(
      readonlyRejection('dPermissions'),
    );
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dTenants', async () => {
    const payload = {
      ...buildPayload(),
      dTenants: ['tenant-a'],
    } as IamUpdateAccountsInput;

    await expect(handler.main(payload, { where: { id: { in: ['x'] } } })).rejects.toMatchObject(
      readonlyRejection('dTenants'),
    );
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('rejects a client-supplied dTenants containing a null entry (production incident)', async () => {
    const payload = {
      ...buildPayload(),
      dTenants: ['tenant-a', null as unknown as string, 'tenant-b'],
    } as IamUpdateAccountsInput;

    await expect(handler.main(payload, { where: { id: { in: ['x'] } } })).rejects.toMatchObject(
      readonlyRejection('dTenants'),
    );
    expect(updateService.main).not.toHaveBeenCalled();
  });

  // managedBy is a derived, server-only column (T-201 design D2) — no bulk-update path may
  // reassign it, so `readOnly: true` on the field schema rejects it uniformly with the other
  // derived columns above.
  it('rejects a client-supplied managedBy on bulk update', async () => {
    const payload = {
      ...buildPayload(),
      managedBy: 'client-hacked',
    } as IamUpdateAccountsInput;

    await expect(handler.main(payload, { where: { id: { in: ['x'] } } })).rejects.toMatchObject(
      readonlyRejection('managedBy'),
    );
    expect(updateService.main).not.toHaveBeenCalled();
  });

  // A bulk update has no per-account "existing" row to recompute dTenants against (unlike
  // create/update-by-id, which read one account and expand its tenant tree). Letting
  // hasAddChildTenants through here would flip the flag on every matched account with no
  // recompute at all — reject it outright instead.
  it('rejects a bulk update that carries hasAddChildTenants', async () => {
    const payload = {
      ...buildPayload(),
      hasAddChildTenants: true,
    } as IamUpdateAccountsInput;

    await expect(handler.main(payload, { where: { id: { in: ['x'] } } })).rejects.toMatchObject({
      response: { translation: 'iam.error.hasAddChildTenantsBulkNotAllowed' },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  describe('managed record guard (T-201 design D4)', () => {
    it('rejects a bulk update whose filter matches a foreign-managed account', async () => {
      countService.main.mockResolvedValueOnce(1);
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await expect(
        handler.main(buildPayload({ isActive: true }), { where: { id: { in: ['x'] } } }),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(updateService.main).not.toHaveBeenCalled();
      expect(countService.main).toHaveBeenCalledTimes(1);
    });

    it('still rejects with constraint: { limit: 0 } — pagination cannot hide a managed record', async () => {
      countService.main.mockResolvedValueOnce(1);
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await expect(
        handler.main(
          buildPayload({ isActive: true }),
          { where: { id: { in: ['x'] } } },
          { limit: 0 },
        ),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(updateService.main).not.toHaveBeenCalled();

      // The decide step ($count) compiles WHERE only, so it is immune to limit/offset from
      // either channel — the handler forwards `constraint` to it unmodified, on purpose. Only
      // the describe read (below) must strip the windowing keys before using it.
      expect(countService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] } },
        { limit: 0 },
        undefined,
      );
      expect(getService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] }, limit: 1 },
        {},
        undefined,
      );
    });

    it('still rejects with a large constraint offset — pagination cannot hide a managed record', async () => {
      countService.main.mockResolvedValueOnce(1);
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await expect(
        handler.main(
          buildPayload({ isActive: true }),
          { where: { id: { in: ['x'] } } },
          { offset: 999999 },
        ),
      ).rejects.toMatchObject({
        response: { translation: 'iam.error.managedRecordLockedBulk' },
      });
      expect(updateService.main).not.toHaveBeenCalled();

      expect(countService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] } },
        { offset: 999999 },
        undefined,
      );
      expect(getService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] }, limit: 1 },
        {},
        undefined,
      );
    });

    it('proceeds when the filter matches only IAM-managed rows (managedBy = null)', async () => {
      countService.main.mockResolvedValueOnce(0);
      getService.main.mockResolvedValueOnce([buildAccount({ id: 'x' })]);

      await handler.main(buildPayload({ isActive: true }), { where: { id: { in: ['x'] } } });

      expect(updateService.main).toHaveBeenCalledTimes(1);
      // `updateService` alone would still pass with the guard removed entirely — asserting the
      // offender check ran with the expected filter proves the guard actually fired.
      expect(countService.main).toHaveBeenCalledWith(
        { where: { and: [{ id: { in: ['x'] } }, { managedBy: { isNull: false } }] } },
        undefined,
        undefined,
      );
    });

    it('proceeds when the caller declares the SAME identity as every matched managed row', async () => {
      countService.main.mockResolvedValueOnce(0); // no FOREIGN-managed offender for this caller
      getService.main.mockResolvedValueOnce([
        buildAccount({ id: 'x', managedBy: 'business-partner-portal' } as Partial<IamAccount>),
      ]);

      await handler.main(
        buildPayload({ isActive: true }),
        { where: { id: { in: ['x'] } } },
        undefined,
        {
          timezone: 'UTC',
          repositoryOptions: { auditing: null },
          meta: { managedBy: 'business-partner-portal' },
        },
      );

      expect(updateService.main).toHaveBeenCalledTimes(1);
      // Would fail if the guard stopped excluding the caller's OWN identity from the offender
      // filter (e.g. `ne` flipped to `eq`) — the decide count would then wrongly include this
      // caller's own managed rows as offenders.
      expect(countService.main).toHaveBeenCalledWith(
        {
          where: {
            and: [
              { id: { in: ['x'] } },
              {
                and: [
                  { managedBy: { isNull: false } },
                  { managedBy: { ne: 'business-partner-portal' } },
                ],
              },
            ],
          },
        },
        undefined,
        expect.objectContaining({ meta: { managedBy: 'business-partner-portal' } }),
      );
    });
  });

  describe('account-wide session revocation (D5)', () => {
    const callerWhere: QueryStatement['where'] = { id: { in: ['x', 'y'] } };

    it('revokes the sessions of every matched account when the payload sets isActive: false', async () => {
      // 1st read resolves the matched ids BEFORE the write; the 2nd is the final response read.
      getService.main
        .mockResolvedValueOnce([buildAccount({ id: 'x' }), buildAccount({ id: 'y' })])
        .mockResolvedValueOnce([]);

      await handler.main(buildPayload({ isActive: false }), { where: callerWhere });

      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledTimes(1);
      expect(sessionRevoker.revokeAllForAccounts).toHaveBeenCalledWith(['x', 'y']);
      // Resolved before the write, revoked after it.
      expect(getService.main.mock.invocationCallOrder[0]).toBeLessThan(
        updateService.main.mock.invocationCallOrder[0],
      );
      expect(updateService.main.mock.invocationCallOrder[0]).toBeLessThan(
        sessionRevoker.revokeAllForAccounts.mock.invocationCallOrder[0],
      );
    });

    it('resolves the matched ids with the same where, ignoring pagination the UPDATE never applies', async () => {
      getService.main.mockResolvedValueOnce([buildAccount({ id: 'x' })]).mockResolvedValueOnce([]);

      await handler.main(
        buildPayload({ isActive: false }),
        { where: callerWhere, limit: 1, offset: 5 },
        { where: { tenantId: { eq: 't' } }, limit: 0, offset: 9 },
      );

      expect(getService.main.mock.calls[0]).toEqual([
        { where: callerWhere },
        { where: { tenantId: { eq: 't' } } },
        undefined,
      ]);
    });

    it.each([
      ['the payload does not touch isActive', buildPayload({ tags: ['a'] })],
      ['the payload sets isActive: true', buildPayload({ isActive: true })],
    ])('revokes nothing and reads no ids when %s', async (_label, payload) => {
      await handler.main(payload, { where: callerWhere });

      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
      // Only the final response read happened: no id-resolution read.
      expect(getService.main).toHaveBeenCalledTimes(1);
    });

    it('revokes nothing when no account matches', async () => {
      getService.main.mockResolvedValue([]);

      await handler.main(buildPayload({ isActive: false }), { where: callerWhere });

      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('does not revoke when a guard refuses the update', async () => {
      getService.main.mockResolvedValue([buildAccount({ id: 'x' })]);
      countService.main.mockResolvedValueOnce(1); // managed-record guard fires

      await expect(
        handler.main(buildPayload({ isActive: false }), { where: callerWhere }),
      ).rejects.toThrow();

      expect(updateService.main).not.toHaveBeenCalled();
      expect(sessionRevoker.revokeAllForAccounts).not.toHaveBeenCalled();
    });

    it('fails the request when the revocation fails (visible, never silent)', async () => {
      getService.main.mockResolvedValue([buildAccount({ id: 'x' })]);
      sessionRevoker.revokeAllForAccounts.mockRejectedValue(new Error('revocation down'));

      await expect(
        handler.main(buildPayload({ isActive: false }), { where: callerWhere }),
      ).rejects.toThrow('revocation down');
    });
  });
});
