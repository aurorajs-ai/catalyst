import { AuditingMeta } from '../types';
export declare abstract class AuditingRunner {
    abstract create(auditingMeta: AuditingMeta, now: string, event: string, modelPath: string, modelName: string, auditableId: string, oldValue: any, newValue: any): void;
}
//# sourceMappingURL=auditing-runner.d.ts.map