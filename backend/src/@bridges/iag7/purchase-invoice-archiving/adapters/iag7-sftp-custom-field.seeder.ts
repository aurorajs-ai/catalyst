import {
  IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS,
  IAG7_SFTP_CUSTOM_FIELD_GROUP,
} from '@app/iag7/sftp/index.js';
import {
  IToolsCustomFieldSeeder,
  TOOLS_CUSTOM_FIELD_SEEDER,
} from '@bridges/tools/custom-field/index.js';
import { Inject, Injectable, OnApplicationBootstrap } from '@nestjs/common';

/**
 * Seeds the SFTP custom field group of the legal entity (host, port, base path, user, password) when
 * the application boots. The seeder port writes nothing when the group already exists, so what an
 * administrator edited or deleted is never restored or overwritten, and a restart is harmless.
 */
@Injectable()
export class Iag7SftpCustomFieldSeeder implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_SEEDER)
    private readonly customFieldSeeder: IToolsCustomFieldSeeder,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.customFieldSeeder.seedGroup(
      IAG7_SFTP_CUSTOM_FIELD_GROUP,
      IAG7_SFTP_CUSTOM_FIELD_DEFINITIONS,
    );
  }
}
