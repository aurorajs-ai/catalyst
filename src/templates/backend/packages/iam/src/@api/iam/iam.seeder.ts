/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
// import { IamCreateBoundedContextsHandler } from '@app/iam/bounded-context';
// import { IamCreatePermissionsHandler } from '@app/iam/permission';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class IamSeeder implements OnApplicationBootstrap {
  constructor() {
    // private readonly iamCreateBoundedContextsHandler: IamCreateBoundedContextsHandler,
    // private readonly iamCreatePermissionsHandler: IamCreatePermissionsHandler,
  }

  async onApplicationBootstrap(): Promise<void> {
    /**
    await this.iamCreateBoundedContextsHandler.main(
      boundedContexts, {
        timezone: process.env.TZ,
        repositoryOptions: {
          updateOnDuplicate: ['name', 'root', 'sort', 'isActive'],
          conflictAttributes: ['id'],
        },
      },
    );

    void this.iamCreatePermissionsHandler.main(
      permissions, {
        timezone: process.env.TZ,
        repositoryOptions: {
          updateOnDuplicate: ['name', 'boundedContextId'],
          conflictAttributes: ['id'],
        },
      },
    );
    */
  }
}
