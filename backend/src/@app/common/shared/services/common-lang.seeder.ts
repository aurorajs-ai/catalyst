import { CommonLangDirEnum, CoreLangDir } from '@api/graphql.js';
import { CommonCreateLangHandler, CommonFindLangByIdHandler } from '@app/common/lang/index.js';
import { coreLangs } from '@aurora/modules/lang/index.js';
import { WithSystemContext } from '@aurorajs.dev/core-back';
import { Injectable, Logger, NotFoundException, OnApplicationBootstrap } from '@nestjs/common';

/**
 * `CoreLangDir` (the JSON-adapter enum, `@aurora/modules/lang/core-langs.ts`) and
 * `CommonLangDirEnum` (this BC's generated GraphQL enum) share the same key set and
 * string values by construction — the YAML mirrors `CoreLang`'s shape (design D2). This
 * map is the single explicit conversion point between the two nominal types (no `as
 * unknown as`, HR-ACL-002).
 */
const DIR_MAP: Record<CoreLangDir, CommonLangDirEnum> = {
  [CoreLangDir.LTR]: CommonLangDirEnum.LTR,
  [CoreLangDir.RTL]: CommonLangDirEnum.RTL,
};

/**
 * Boot-time seed of `CommonLang` from `coreLangs` (design D4): inserts the 5 languages
 * preserving their EXACT ids and metadata — `IamUser.langId` already references these
 * UUIDs without a physical FK, so the ids must never change.
 *
 * Mechanism choice: the aggregate has no generated `upsert` operation
 * (`lang.module.yaml` excludes it), so idempotency is achieved with an application-level
 * find-or-create per row instead of a DB-level upsert.
 * An existing row is never touched or re-created — this survives across every boot and
 * across the two-run idempotency scenario in the spec (design D4 / spec.md "Seed
 * idempotente").
 */
@Injectable()
export class CommonLangSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(CommonLangSeeder.name);

  constructor(
    private readonly findLangByIdHandler: CommonFindLangByIdHandler,
    private readonly createLangHandler: CommonCreateLangHandler,
  ) {}

  @WithSystemContext('common.seeder')
  async onApplicationBootstrap(): Promise<void> {
    for (const lang of coreLangs) {
      await this.seedOne(lang);
    }
  }

  private async seedOne(lang: (typeof coreLangs)[number]): Promise<void> {
    try {
      await this.findLangByIdHandler.main(lang.id);

      return; // Row exists — never overwrite (ids/metadata are the source of truth on disk).
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        // Seeding must never take the boot down; the row can be created on the next boot.
        this.logger.error(
          `Could not verify the CommonLang "${lang.iso6392}" (${lang.id}) row: ${String(error)}`,
        );

        return;
      }
    }

    try {
      await this.createLangHandler.main({
        id: lang.id,
        name: lang.name,
        image: lang.image,
        iso6392: lang.iso6392,
        iso6393: lang.iso6393,
        ietf: lang.ietf,
        externalId: lang.externalId,
        dir: DIR_MAP[lang.dir],
        sort: lang.sort,
        isActive: lang.isActive,
      });
      this.logger.log(`Seeded CommonLang "${lang.iso6392}" (${lang.id}).`);
    } catch (error) {
      this.logger.error(
        `Could not seed the CommonLang "${lang.iso6392}" (${lang.id}) row: ${String(error)}`,
      );
    }
  }
}
