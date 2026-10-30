import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineOperatorDeclaration,
} from '@bridges/automation/rules-engine/index.js';
import { Injectable } from '@nestjs/common';

/**
 * In-memory registry of the rules engine: the implementations a consumer declares at boot (field
 * resolvers, action handlers, operator functions), keyed by the same codes the catalog tables hold
 * (design D2/D5: tables name, code implements). One instance per process, filled by the registrar
 * adapter and read on every evaluation.
 */
@Injectable()
export class AutomationRulesEngineRegistryService {
  private readonly entities = new Map<string, AutomationRulesEngineEntityDeclaration>();
  private readonly operators = new Map<string, AutomationRulesEngineOperatorDeclaration>();

  assertEntityNotRegistered(entityType: string): void {
    if (this.entities.has(entityType)) {
      throw new Error(`Rules engine entity "${entityType}" is already registered in this process`);
    }
  }

  assertOperatorNotRegistered(code: string): void {
    if (this.operators.has(code)) {
      throw new Error(`Rules engine operator "${code}" is already registered in this process`);
    }
  }

  registerEntity(declaration: AutomationRulesEngineEntityDeclaration): void {
    this.assertEntityNotRegistered(declaration.entityType);
    this.entities.set(declaration.entityType, declaration);
  }

  registerOperator(declaration: AutomationRulesEngineOperatorDeclaration): void {
    this.assertOperatorNotRegistered(declaration.code);
    this.operators.set(declaration.code, declaration);
  }

  findEntity(entityType: string): AutomationRulesEngineEntityDeclaration | undefined {
    return this.entities.get(entityType);
  }

  findOperator(code: string): AutomationRulesEngineOperatorDeclaration | undefined {
    return this.operators.get(code);
  }
}
