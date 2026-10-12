import { IamGetAccountsService } from '@app/iam/account/index.js';
import type {
  IProductionPlanningOperatorAccountReader,
  ProductionPlanningOperatorAccount,
} from '@bridges/production-planning/operator-account/ports/index.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * Adapter: IamOperatorAccountReaderAdapter
 *
 * Implements IProductionPlanningOperatorAccountReader by filtering iam accounts through the
 * `roles` many-to-many relation (EXISTS-style `where` filter — see the Aurora Query DSL
 * orthogonality rule) and eager-loading `user` to project name/surname.
 *
 * Lives in production-planning's territory, not in `@bridges/iam/` (HR-BRIDGES-003, E3): iam
 * ships in the `identity` package, which installs without production-planning. IamModule exports
 * only `IamGetAccountsService`; BridgesModule registers this class and maps the port token to it.
 *
 * See: `@bridges/production-planning/operator-account/ports/production-planning-operator-account-reader.port.ts`
 * See: `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md` — exception for packages.
 */
@Injectable()
export class IamOperatorAccountReaderAdapter implements IProductionPlanningOperatorAccountReader {
  constructor(private readonly getAccountsService: IamGetAccountsService) {}

  async findByRoleId(roleId: string): Promise<ProductionPlanningOperatorAccount[]> {
    const accounts = await this.getAccountsService.main({
      where: { roles: { id: { eq: roleId } } },
      relations: { user: true },
    } satisfies QueryStatement);

    return accounts.map((account) => ({
      id: account.id,
      username: account.username,
      email: account.email ?? null,
      name: account.user?.name ?? null,
      surname: account.user?.surname ?? null,
    }));
  }
}
