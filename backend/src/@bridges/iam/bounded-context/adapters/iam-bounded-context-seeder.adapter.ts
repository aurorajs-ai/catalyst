import { IamCreateBoundedContextsHandler } from '@app/iam/bounded-context';
import type {
  BoundedContextSeed,
  BoundedContextSeedingOptions,
  IIamBoundedContextSeeder,
} from '@bridges/o-auth/seeding/ports';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamBoundedContextSeederAdapter implements IIamBoundedContextSeeder {
  constructor(private readonly handler: IamCreateBoundedContextsHandler) {}

  async seedAll(items: BoundedContextSeed[], options: BoundedContextSeedingOptions): Promise<void> {
    await this.handler.main(items, {
      timezone: process.env.TZ,
      repositoryOptions: {
        updateOnDuplicate: options.updateOnDuplicate,
        conflictAttributes: options.conflictAttributes,
      },
    });
  }
}
