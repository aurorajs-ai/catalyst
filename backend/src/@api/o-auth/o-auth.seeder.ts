// ignored file
/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
// import { IamCreateBoundedContextsHandler } from '@app/iam/bounded-context';
// import { IamCreatePermissionsHandler } from '@app/iam/permission';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';

@Injectable()
export class OAuthSeeder implements OnApplicationBootstrap {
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
