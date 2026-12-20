/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import { OAuthDrizzleScopeRepository } from '@app/o-auth/scope/infrastructure/drizzle/o-auth-drizzle-scope.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthDeleteScopeByIdService {
  constructor(private readonly repository: OAuthDrizzleScopeRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const scope = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!scope) throw new NotFoundException('OAuthScope not found');

    await this.repository.deleteById(id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
