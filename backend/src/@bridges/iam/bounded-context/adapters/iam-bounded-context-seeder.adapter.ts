import { IamCreateBoundedContextsHandler } from '@app/iam/bounded-context/index.js';
import type { RepositoryOptions, SeederBoundedContext } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IIamBoundedContextSeeder } from '../ports/index.js';

@Injectable()
export class IamBoundedContextSeederAdapter implements IIamBoundedContextSeeder {
  constructor(private readonly handler: IamCreateBoundedContextsHandler) {}

  async seedAll(items: SeederBoundedContext[], options: RepositoryOptions): Promise<void> {
    await this.handler.main(items, {
      timezone: process.env.TZ,
      repositoryOptions: options,
    });
  }
}
