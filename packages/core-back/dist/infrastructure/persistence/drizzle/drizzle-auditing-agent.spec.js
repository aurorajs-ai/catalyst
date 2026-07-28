"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const domain_1 = require("../../../domain");
const drizzle_auditing_agent_1 = require("./drizzle-auditing-agent");
const createAuditingMeta = () => ({
    account: { id: 'account-1' },
    auditingRunner: { create: jest.fn() },
});
describe('DrizzleAuditingAgent', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });
    it('emits no event when there is no auditing meta (unaudited model)', () => {
        // must not throw and must not touch any runner
        expect(() => drizzle_auditing_agent_1.DrizzleAuditingAgent.registerSideEffect({
            auditing: undefined,
            event: domain_1.AuditingSideEffectEvent.CREATED,
            modelPath: 'user',
            modelName: 'User',
            data: { id: '1', name: 'Ana' },
        })).not.toThrow();
    });
    it('CREATED: emits newValue without timestamp columns and auditableId from the row', () => {
        const auditing = createAuditingMeta();
        drizzle_auditing_agent_1.DrizzleAuditingAgent.registerSideEffect({
            auditing,
            event: domain_1.AuditingSideEffectEvent.CREATED,
            modelPath: 'user',
            modelName: 'User',
            data: { id: '1', name: 'Ana', createdAt: 'x', updatedAt: 'y', deletedAt: null },
        });
        expect(auditing.auditingRunner.create).toHaveBeenCalledTimes(1);
        const [meta, now, event, modelPath, modelName, auditableId, oldValue, newValue] = auditing.auditingRunner.create.mock.calls[0];
        expect(meta).toBe(auditing);
        expect(typeof now).toBe('string');
        expect(event).toBe(domain_1.AuditingSideEffectEvent.CREATED);
        expect(modelPath).toBe('user');
        expect(modelName).toBe('User');
        expect(auditableId).toBe('1');
        expect(oldValue).toEqual({});
        expect(newValue).toEqual({ id: '1', name: 'Ana' });
    });
    it('BULK_CREATED: emits an array of newValues without timestamps', () => {
        const auditing = createAuditingMeta();
        drizzle_auditing_agent_1.DrizzleAuditingAgent.registerSideEffect({
            auditing,
            event: domain_1.AuditingSideEffectEvent.BULK_CREATED,
            modelPath: 'user',
            modelName: 'User',
            data: [
                { id: '1', name: 'a', createdAt: 'x' },
                { id: '2', name: 'b', updatedAt: 'y' },
            ],
        });
        const [, , , , , , , newValue] = auditing.auditingRunner.create.mock.calls[0];
        expect(newValue).toEqual([
            { id: '1', name: 'a' },
            { id: '2', name: 'b' },
        ]);
    });
    it('UPDATED: computes oldValue/newValue as Obj.diff deltas from the explicit previous state', () => {
        const auditing = createAuditingMeta();
        drizzle_auditing_agent_1.DrizzleAuditingAgent.registerSideEffect({
            auditing,
            event: domain_1.AuditingSideEffectEvent.UPDATED,
            modelPath: 'user',
            modelName: 'User',
            data: { id: '1', name: 'New', role: 'admin' },
            previousData: { id: '1', name: 'Old', role: 'admin' },
        });
        const [, , event, , , auditableId, oldValue, newValue] = auditing.auditingRunner.create.mock.calls[0];
        expect(event).toBe(domain_1.AuditingSideEffectEvent.UPDATED);
        expect(auditableId).toBe('1');
        // only the CHANGED properties travel — deltas via Obj.diff
        expect(newValue).toEqual({ name: 'New' });
        expect(oldValue).toEqual({ name: 'Old' });
    });
    it('DELETED: emits the prior row as oldValue', () => {
        const auditing = createAuditingMeta();
        drizzle_auditing_agent_1.DrizzleAuditingAgent.registerSideEffect({
            auditing,
            event: domain_1.AuditingSideEffectEvent.DELETED,
            modelPath: 'user',
            modelName: 'User',
            data: { id: '1', name: 'Ana', createdAt: 'x' },
        });
        const [, , event, , , auditableId, oldValue, newValue] = auditing.auditingRunner.create.mock.calls[0];
        expect(event).toBe(domain_1.AuditingSideEffectEvent.DELETED);
        expect(auditableId).toBe('1');
        expect(oldValue).toEqual({ id: '1', name: 'Ana' });
        expect(newValue).toEqual({});
    });
    it('UPSERTED: unwraps a single-element array and emits the event (parity with the Sequelize agent)', () => {
        const auditing = createAuditingMeta();
        drizzle_auditing_agent_1.DrizzleAuditingAgent.registerSideEffect({
            auditing,
            event: domain_1.AuditingSideEffectEvent.UPSERTED,
            modelPath: 'user',
            modelName: 'User',
            data: [{ id: '1', name: 'Ana' }],
        });
        expect(auditing.auditingRunner.create).toHaveBeenCalledTimes(1);
        const [, , event] = auditing.auditingRunner.create.mock.calls[0];
        expect(event).toBe(domain_1.AuditingSideEffectEvent.UPSERTED);
    });
});
//# sourceMappingURL=drizzle-auditing-agent.spec.js.map