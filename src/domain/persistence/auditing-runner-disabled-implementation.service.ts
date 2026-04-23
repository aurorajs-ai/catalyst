import { Injectable } from '@nestjs/common';
import { AuditingMeta } from '../types';
import { AuditingRunner } from './auditing-runner';

@Injectable()
export class AuditingRunnerDisabledImplementationService extends AuditingRunner {
  create(
    _auditingMeta: AuditingMeta,
    _now: string,
    _event: string,
    _modelPath: string,
    _modelName: string,
    _auditableId: string,
    _oldValue: any,
    _newValue: any,
  ): void {
    //
  }
}
