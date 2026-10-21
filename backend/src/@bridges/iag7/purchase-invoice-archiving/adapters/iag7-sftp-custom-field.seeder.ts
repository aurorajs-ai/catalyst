import {
  IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS,
  IAG7_SFTP_CUSTOM_FIELD_GROUP,
} from '@app/iag7/sftp/index.js';
import {
  IToolsCustomFieldSeeder,
  TOOLS_CUSTOM_FIELD_SEEDER,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

/**
 * Seeds the SFTP custom field group of the legal entity (host, port, base path, user, password,
 * host key fingerprint) when the application boots. The seeder port writes nothing when the group
 * already exists, so what an administrator edited is never overwritten, a single definition an
 * administrator deleted is not restored, and a restart is harmless. Deleting the WHOLE group makes
 * the next boot recreate it with its definitions.
 *
 * A failure is logged and never aborts the boot: the rest of the application does not depend on the
 * archive fields, and the next boot tries again.
 */
@Injectable()
export class Iag7SftpCustomFieldSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(Iag7SftpCustomFieldSeeder.name);

  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_SEEDER)
    private readonly customFieldSeeder: IToolsCustomFieldSeeder,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.customFieldSeeder.seedGroup(
        IAG7_SFTP_CUSTOM_FIELD_GROUP,
        IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS,
      );
    } catch (error) {
      this.logger.error(
        `The SFTP archive custom fields of the legal entity could not be seeded: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
