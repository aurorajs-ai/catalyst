/**
 * Boot-time self-registration of `IamTag` as a custom-field-capable aggregate
 * (remodel-custom-field-group-association, design.md D5 amendment — the
 * pilot consumer). Being custom-field-capable is a CODE property (the
 * `iam-get-custom-field-values-tag.handler.ts` / `iam-submit-custom-field-values-tag.handler.ts`
 * pair is already wired for `entityType: 'IamTag'`), so `tag` registers
 * itself in `tools`' curated `ToolsCustomFieldEntity` registry through the
 * cross-BC write port instead of relying on a hand-maintained key-value
 * catalog entry.
 *
 * Idempotent + non-fatal: `IToolsCustomFieldEntityRegistrar.register` already
 * ensures existence without ever touching `isActive` (operator-owned); this
 * seeder only needs to call it once per boot. A registration failure is
 * logged, never thrown — a seeder failure must not prevent the application
 * from starting (same posture as `IamBootstrapSeeder`).
 */
import { IAM_TAG_ENTITY_TYPE } from '@app/iam/tag/domain';
import type { IToolsCustomFieldEntityRegistrar } from '@bridges/tools/custom-field-entity';
import { TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR } from '@bridges/tools/custom-field-entity';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

const IAM_TAG_ENTITY_LABEL = 'Tags';

@Injectable()
export class IamTagCustomFieldEntitySeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(IamTagCustomFieldEntitySeeder.name);

  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR)
    private readonly registrar: IToolsCustomFieldEntityRegistrar,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await this.registrar.register(IAM_TAG_ENTITY_TYPE, IAM_TAG_ENTITY_LABEL);
    } catch (err) {
      this.logger.error(
        `Could not register "${IAM_TAG_ENTITY_TYPE}" in the custom-field entity registry: ${String(err)}`,
        err instanceof Error ? err.stack : undefined,
      );
    }
  }
}
