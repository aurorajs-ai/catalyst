/**
 * Loads and reconciles curated system-report rows for every registered cube.
 *
 * OWNERSHIP SEMANTICS: `isSystem` rows are OWNED BY THE CODE. On every boot this
 * loader converges the database to the cube-declared state (`ReportCube.systemReports`,
 * now mandatory — a cube without any declared instance fails registration before this
 * loader ever runs, see `validateCubeRegistration`). A manual edit to a system row's
 * `name` is reverted on the next boot: the renamed row is deleted and the canonical
 * one recreated. Curate system reports in code (the cube file), never in the DB.
 *
 * Invoked from the generated `@api/reporting/reporting.seeder.ts` (region-fenced),
 * AFTER category seeding. The `name → id` map is NOT built from the static
 * `reportCategories` array in `@app/reporting/reporting.seed.ts` — categories are
 * seeded INSERT-ONLY (`ignoreDuplicates: true`), so on a DB seeded by an older
 * version of this code the rows may already exist under DIFFERENT (random) ids than
 * the fixed uuidv5 values in the static array. This loader therefore reads the
 * categories back from the DB itself (`ReportingGetReportCategoriesService`) and
 * builds the map from the returned rows — the only source of truth for which id a
 * category name actually resolves to.
 *
 * Order of operations (D12 — the cleanup runs even when no cube is registered
 * at all; only the SEEDING is skipped then):
 *   1. Resolve the `name → id` map from the DB (one bulk `get` of report categories) —
 *      only when at least one cube is registered (seeding needs it, cleanup does not).
 *   2. For each registered cube, find-or-create each declared `systemReports` instance
 *      by `{ definitionKey, name, isSystem: true }`. Category resolution (cube's
 *      category name → categoryId UUID, falling back to the System category) uses the
 *      DB-resolved map.
 *   3. Delete EVERY orphan report row — system AND user-created (D12; supersedes the
 *      system-only cleanup) — favorites of each deleted row are deleted FIRST (the
 *      pivot FK has no DB-level cascade, `constraints: false`), then the row itself
 *      BY ID (not by `definitionKey + name + isSystem`, which cannot address a user
 *      row unambiguously):
 *      - branch (a): rows whose definitionKey is no longer registered by any cube
 *        (unconditional, system or user), AND
 *      - branch (b): SYSTEM rows of a REGISTERED cube whose `name` is not among that
 *        cube's declared instance names — gated on the cube having fully
 *        seeded/verified its expected set THIS boot, so a transient seeding failure
 *        never wipes a cube's reports. Unchanged from before D12.
 *      Each deletion is logged individually:
 *      `[SystemReportLoad] Deleted orphan report <id> (definitionKey "<key>", <system|user>).`
 *
 * HR-PORTS-001 COMPLY: no imports from other @app BCs (report/report-favorite/
 * report-category are the SAME BC — reporting — so this is intra-BC DI, not a
 * cross-BC dependency).
 */
import { randomUUID } from 'crypto';

import { ReportingGetReportCategoriesService } from '@app/reporting/report-category/index.js';
import { ReportingDeleteReportsFavoritesService } from '@app/reporting/report-favorite/index.js';
import {
  ReportingCreateReportService,
  ReportingDeleteReportsService,
  ReportingFindReportService,
  ReportingGetReportsService,
} from '@app/reporting/report/index.js';
import {
  ReportCube,
  ReportRegistry,
  ReportSelection,
} from '@aurora/modules/report-engine/index.js';
import { Injectable, Logger } from '@nestjs/common';

const SYSTEM_CATEGORY_NAME = 'System';

/** One resolved system-report instance ready to be find-or-created. */
interface ResolvedSystemReportInstance {
  name: string;
  description: string;
  selection: ReportSelection;
}

/** Minimal shape of a report row as returned by `getReportService.main`. */
interface ReportRow {
  id: string;
  definitionKey: string;
  name: string;
  isSystem: boolean;
}

@Injectable()
export class ReportingSystemReportLoaderService {
  private readonly logger = new Logger(ReportingSystemReportLoaderService.name);

  constructor(
    // Design D13: the single registry, populated by discovery from every BC's
    // ReportEngineModule.forFeature() contribution — not a per-module token.
    private readonly registry: ReportRegistry,
    // Concrete classes (not string tokens): report/report-favorite/report-category live
    // in the SAME BC (reporting) as this loader, so this is intra-BC DI, not a cross-BC
    // dependency — see design.md D1. NestJS resolves the token from the parameter's own
    // class type, which requires injecting the concrete class rather than a
    // `Pick<T, 'main'>` alias.
    private readonly createReportService: ReportingCreateReportService,
    private readonly findReportService: ReportingFindReportService,
    private readonly getReportService: ReportingGetReportsService,
    private readonly deleteReportService: ReportingDeleteReportsService,
    private readonly deleteFavoriteService: ReportingDeleteReportsFavoritesService,
    private readonly getReportCategoriesService: ReportingGetReportCategoriesService,
  ) {}

  async load(): Promise<void> {
    // D12: the cleanup runs even when NO cube is registered at all — only the
    // SEEDING is skipped then (there is nothing to seed, but every existing
    // report row becomes an orphan and must still be removed).
    const convergedCubeKeys = new Set<string>();
    const cubes = this.registry.listAll();

    if (cubes.length === 0) {
      this.logger.warn(
        '[ReportingSystemReportLoader] No cubes registered — skipping system report seeding.',
      );
    } else {
      // Resolve the name→id map from the DB — NEVER from the static `reportCategories`
      // array. Categories seed INSERT-ONLY, so an already-seeded DB may hold these rows
      // under different (random) ids than the static array's fixed uuidv5 values; only
      // the DB is authoritative for "which id does this category name have right now".
      const categoryIdByName = await this.resolveCategoryIdByName();

      // Seed the declared system-report instance(s) for each registered cube, tracking
      // which cubes fully converged (all expected instances seeded/verified) this boot.
      for (const cube of cubes) {
        const converged = await this.seedCubeSystemReports(cube, categoryIdByName);
        if (converged) {
          convergedCubeKeys.add(cube.key);
        }
      }
    }

    await this.deleteOrphanReports(convergedCubeKeys);
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Build the category `name → id` map by reading the rows back from the DB (one
  // bulk `get`). This is the ONLY correct source: the static `reportCategories`
  // array declares the INITIAL seed values, not the authoritative current ids.
  // ────────────────────────────────────────────────────────────────────────────
  private async resolveCategoryIdByName(): Promise<Map<string, string>> {
    const categories = await this.getReportCategoriesService.main(undefined, undefined, undefined);
    return new Map(categories.map((category) => [category.name, category.id]));
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Seed the declared system-report instance(s) for one cube.
  // Returns true only when EVERY declared instance was seeded or verified — the
  // convergence signal that gates name-based orphan cleanup.
  // ────────────────────────────────────────────────────────────────────────────
  private async seedCubeSystemReports(
    cube: ReportCube,
    categoryIdByName: Map<string, string>,
  ): Promise<boolean> {
    let allSeeded = true;
    for (const systemReport of cube.systemReports) {
      const seeded = await this.seedSystemReport(cube, categoryIdByName, {
        name: systemReport.name,
        description: systemReport.description ?? this.defaultDescription(cube),
        selection: systemReport.selection,
      });
      allSeeded = seeded && allSeeded;
    }
    return allSeeded;
  }

  private defaultDescription(cube: ReportCube): string {
    return cube.description ?? `Auto-seeded system report for cube ${cube.key}.`;
  }

  /**
   * Find-or-create a single system report instance.
   * Resolves the cube's category name to a categoryId UUID, falling back to the
   * System category id if no match. Skips seeding entirely if neither the cube's
   * category NOR the System category resolves to a real seeded id — categoryId
   * is a NOT NULL FK and must reference a real row; fabricating a UUID would
   * cause a FK violation.
   * Returns true when the instance exists after the call (found or created);
   * false on skip or failure — callers use it as the convergence signal.
   */
  private async seedSystemReport(
    cube: ReportCube,
    categoryIdByName: Map<string, string>,
    instance: ResolvedSystemReportInstance,
  ): Promise<boolean> {
    try {
      // Idempotency check — find-or-create by definitionKey + name + isSystem, so a
      // cube can declare several curated instances without colliding on the key alone.
      const existing = await this.findReportService.main(
        {
          where: {
            definitionKey: { eq: cube.key },
            name: { eq: instance.name },
            isSystem: { eq: true },
          },
        },
        undefined,
        undefined,
      );

      if (existing?.id) {
        this.logger.debug(
          `[SystemReportLoad] Report "${instance.name}" for cube "${cube.key}" already exists — skipping.`,
        );
        return true;
      }

      // Resolve cube's category name → UUID; fall back to System if not found.
      // Do NOT fall back to a fabricated UUID — categoryId is a NOT NULL FK constraint.
      const cubeCategory: string = cube.category ?? SYSTEM_CATEGORY_NAME;
      const categoryId: string | undefined =
        categoryIdByName.get(cubeCategory) ?? categoryIdByName.get(SYSTEM_CATEGORY_NAME);

      if (categoryId === undefined) {
        this.logger.warn(
          `[SystemReportLoad] No resolved categoryId for cube "${cube.key}" (tried "${cubeCategory}" and "${SYSTEM_CATEGORY_NAME}") — skipping to avoid FK violation.`,
        );
        return false;
      }

      await this.createReportService.main(
        {
          id: randomUUID(),
          definitionKey: cube.key,
          name: instance.name,
          description: instance.description,
          categoryId,
          owner: 'aurora',
          updateFrequency: 'on-demand',
          selection: instance.selection,
          isSystem: true,
          accountId: null,
          // Seeded rows are always public: they are isSystem:true with accountId:null,
          // and the catalog ignores `visibility` for system rows.
          visibility: 'public',
          tenantId: null,
        },
        undefined,
      );

      this.logger.log(
        `[SystemReportLoad] Seeded system report "${instance.name}" for cube "${cube.key}".`,
      );
      return true;
    } catch (err) {
      this.logger.error(
        `[SystemReportLoad] Failed to seed system report "${instance.name}" for cube "${cube.key}": ${(err as Error).message}`,
      );
      return false;
    }
  }

  // ────────────────────────────────────────────────────────────────────────────
  // Remove orphan report rows — EVERY row, system AND user-created (D12):
  //   (a) rows whose definitionKey is no longer registered by any cube
  //       (unconditional — real orphans, regardless of isSystem), and
  //   (b) SYSTEM rows of a REGISTERED cube whose `name` is not among that cube's
  //       declared instance names — ONLY when the cube fully converged this
  //       boot, so a transient seeding failure never leaves a registered cube
  //       with zero reports. Unchanged from before D12 — user rows are never
  //       touched by branch (b), only by branch (a).
  // Favorites of each deleted row are deleted FIRST: the pivot FK is declared
  // with constraints:false, so the DB does not cascade. Each row is deleted BY
  // ID (not by `definitionKey + name + isSystem`, which cannot address a user
  // row unambiguously — two different accounts could name their reports alike).
  // ────────────────────────────────────────────────────────────────────────────
  private async deleteOrphanReports(convergedCubeKeys: Set<string>): Promise<void> {
    try {
      const expectedNamesByKey = new Map<string, Set<string>>(
        this.registry
          .listAll()
          .map((cube) => [
            cube.key,
            new Set(cube.systemReports.map((systemReport) => systemReport.name)),
          ]),
      );

      // No `isSystem` filter — branch (a) must catch orphan USER rows too.
      const allRows = (await this.getReportService.main(
        undefined,
        undefined,
        undefined,
      )) as ReportRow[];

      const rowsToDelete = allRows.filter((row) => {
        const expectedNames = expectedNamesByKey.get(row.definitionKey);
        if (!expectedNames) {
          // Branch (a): the cube is not registered at all — orphan regardless of isSystem.
          return true;
        }
        // Branch (b): registered cube, but this SYSTEM row's name is stale. User rows of
        // a registered cube are never orphans by name — only the cube author's declared
        // systemReports names are code-owned.
        return (
          row.isSystem === true &&
          convergedCubeKeys.has(row.definitionKey) &&
          !expectedNames.has(row.name)
        );
      });

      for (const row of rowsToDelete) {
        // Favorites MUST be deleted before the report row — no DB cascade on this FK.
        await this.deleteFavoriteService.main(
          { where: { reportId: { eq: row.id } } },
          undefined,
          undefined,
        );
        await this.deleteReportService.main(
          { where: { id: { eq: row.id } } },
          undefined,
          undefined,
        );

        this.logger.log(
          `[SystemReportLoad] Deleted orphan report ${row.id} (definitionKey ` +
            `"${row.definitionKey}", ${row.isSystem ? 'system' : 'user'}).`,
        );
      }
    } catch (err) {
      this.logger.error(
        `[SystemReportLoad] Failed to delete orphan reports: ${(err as Error).message}`,
      );
    }
  }
}
