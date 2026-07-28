"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrizzleAuditingAgent = void 0;
const common_1 = require("@nestjs/common");
const lodash_1 = require("lodash");
const domain_1 = require("../../../domain");
/** Columns excluded from audit payloads, matching the Sequelize agent. */
const EXCLUDED_COLUMNS = ['createdAt', 'updatedAt', 'deletedAt'];
/**
 * Drizzle successor of `SequelizeAuditingAgent`. Drizzle has NO lifecycle
 * hooks, so this agent is invoked EXPLICITLY from the repository write paths
 * (no `@Auditable` decorator). It preserves the exact event shape the
 * Sequelize agent emits: same `AuditingSideEffectEvent` values, `auditableId`,
 * `oldValue`/`newValue` as `Obj.diff` deltas, delivered through
 * `auditingMeta.auditingRunner.create(...)`.
 */
class DrizzleAuditingAgent {
    static registerSideEffect({ auditing, event, modelPath, modelName, data, previousData, }) {
        if (!auditing) {
            common_1.Logger.log(`Event ${event} of ${modelName} model, is not audited`, DrizzleAuditingAgent.name);
            return;
        }
        // upsert returns an array of rows, but only one record is upserted (parity with Sequelize)
        if (event === domain_1.AuditingSideEffectEvent.UPSERTED && Array.isArray(data) && data.length > 0) {
            data = data[0];
        }
        let dataValues;
        let previousDataValues;
        if (event === domain_1.AuditingSideEffectEvent.CREATED ||
            event === domain_1.AuditingSideEffectEvent.UPDATED ||
            event === domain_1.AuditingSideEffectEvent.DELETED ||
            event === domain_1.AuditingSideEffectEvent.RESTORED ||
            event === domain_1.AuditingSideEffectEvent.UPSERTED) {
            dataValues = (0, lodash_1.omit)(data, EXCLUDED_COLUMNS);
            previousDataValues = (0, lodash_1.omit)(previousData ?? {}, EXCLUDED_COLUMNS);
        }
        if (event === domain_1.AuditingSideEffectEvent.BULK_CREATED) {
            dataValues = data.map((item) => (0, lodash_1.omit)(item, EXCLUDED_COLUMNS));
            previousDataValues = (previousData ?? []).map((item) => (0, lodash_1.omit)(item, EXCLUDED_COLUMNS));
        }
        const now = domain_1.DateTime.nowTimestamp();
        let oldValue = {};
        let newValue = {};
        let auditableId;
        switch (event) {
            case domain_1.AuditingSideEffectEvent.CREATED:
                newValue = dataValues;
                auditableId = dataValues.id;
                break;
            case domain_1.AuditingSideEffectEvent.BULK_CREATED:
                newValue = dataValues;
                break;
            case domain_1.AuditingSideEffectEvent.UPDATED:
                newValue = domain_1.Obj.diff(DrizzleAuditingAgent.parseObject(dataValues), DrizzleAuditingAgent.parseObject(previousDataValues));
                oldValue = domain_1.Obj.diff(DrizzleAuditingAgent.parseObject(previousDataValues), DrizzleAuditingAgent.parseObject(dataValues));
                auditableId = dataValues.id;
                break;
            case domain_1.AuditingSideEffectEvent.DELETED:
                oldValue = dataValues;
                auditableId = dataValues.id;
                break;
        }
        // execute auditing runner
        auditing.auditingRunner.create(auditing, now, event, modelPath, modelName, auditableId, oldValue, newValue);
    }
    static parseObject(object) {
        return JSON.parse(JSON.stringify(object));
    }
}
exports.DrizzleAuditingAgent = DrizzleAuditingAgent;
//# sourceMappingURL=drizzle-auditing-agent.js.map