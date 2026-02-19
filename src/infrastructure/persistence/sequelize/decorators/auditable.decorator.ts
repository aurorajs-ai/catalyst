import {
  AfterBulkCreate,
  AfterBulkDestroy,
  AfterBulkRestore,
  AfterBulkUpdate,
  AfterCreate,
  AfterDestroy,
  AfterRestore,
  AfterUpdate,
  AfterUpsert,
} from 'sequelize-typescript';
import { AuditingSideEffectEvent } from '../../../../domain';
import { SequelizeAuditingAgent } from '../sequelize-auditing-agent';

/**
 * Class decorator that registers all Sequelize auditing hooks
 * (afterCreate, afterBulkCreate, afterUpdate, etc.) on the model.
 *
 * Replaces the 9 individual @After* hook methods with a single decorator.
 *
 * @param modelPath - The model's module path used for auditing traceability.
 *   If omitted, defaults to the class name.
 */
export function Auditable(modelPath?: string): ClassDecorator {
  return (target: any): void => {
    const modelName: string = target.name;
    const path: string = modelPath ?? modelName;

    const hookConfigs: [
      (...args: any[]) => void,
      string,
      AuditingSideEffectEvent,
      boolean,
    ][] = [
      [AfterCreate, 'auditingCreate', AuditingSideEffectEvent.CREATED, true],
      [
        AfterBulkCreate,
        'auditingBulkCreate',
        AuditingSideEffectEvent.BULK_CREATED,
        true,
      ],
      [AfterUpdate, 'auditingUpdate', AuditingSideEffectEvent.UPDATED, true],
      [
        AfterBulkUpdate,
        'auditingBulkUpdate',
        AuditingSideEffectEvent.BULK_UPDATED,
        false,
      ],
      [AfterDestroy, 'auditingDestroy', AuditingSideEffectEvent.DELETED, true],
      [
        AfterBulkDestroy,
        'auditingBulkDestroy',
        AuditingSideEffectEvent.BULK_DELETED,
        false,
      ],
      [AfterRestore, 'auditingRestore', AuditingSideEffectEvent.RESTORED, true],
      [
        AfterBulkRestore,
        'auditingBulkRestore',
        AuditingSideEffectEvent.BULK_RESTORED,
        false,
      ],
      [AfterUpsert, 'auditingUpsert', AuditingSideEffectEvent.UPSERTED, true],
    ];

    for (const [decorator, methodName, event, hasInstance] of hookConfigs) {
      target[methodName] = (instanceOrOpts: any, options?: any): void => {
        SequelizeAuditingAgent.registerSideEffect(
          hasInstance ? instanceOrOpts : null,
          hasInstance ? options : instanceOrOpts,
          event,
          path,
          modelName,
        );
      };
      decorator(target, methodName);
    }
  };
}
