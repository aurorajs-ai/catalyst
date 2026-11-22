/**
 * What the `business-partner-portal` package must carry, measured on the tree
 * `publishPackage({ solutionRoot })` publishes (a framework solution never reaches the CLI mirror): the three
 * adapters relocated from its suppliers (HR-BRIDGES-003, E3), its queue configuration, the invoice
 * number SQL, and no trace of the installation-only `iag7` context.
 *
 * Runner: `pnpm test:packager` (`node --test "scripts/packager/**\/*.test.mjs"`).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import fg from 'fast-glob';

import { publishSolutionTree } from './lib/publish-solution-tree.mjs';

const PACKAGER_DIR = path.dirname(fileURLToPath(import.meta.url));
const MIRROR = path.resolve(PACKAGER_DIR, '..', '..', 'packages', 'cli', 'src', 'templates');
const SOLUTION = await publishSolutionTree('business-partner-portal');
const BACK = path.join(SOLUTION, 'backend', 'packages', 'business-partner-portal');
const FRONT = path.join(SOLUTION, 'frontend', 'packages', 'business-partner-portal');
const RULES = path.join(SOLUTION, 'backend', 'business-rules', 'business-partner-portal');

const exists = (root, ...segments) => fs.existsSync(path.join(root, ...segments));

describe('the business-partner-portal framework solution', () => {
  it('never reaches the CLI mirror', () => {
    for (const half of ['backend', 'frontend']) {
      assert.ok(!exists(MIRROR, half, 'packages', 'business-partner-portal'), half);
    }
    assert.ok(!exists(MIRROR, 'backend', 'business-rules', 'business-partner-portal'));
    assert.ok(!exists(MIRROR, 'backend', 'manual', 'business-partner-portal'));
    assert.ok(!exists(MIRROR, 'frontend', 'navigation-i18n', 'business-partner-portal'));
  });

  it('publishes its manifest with the kind and repository the installer never reads', () => {
    const manifest = fs.readFileSync(path.join(BACK, 'package.yaml'), 'utf8');
    assert.match(manifest, /^kind: framework-solution$/m);
    assert.match(manifest, /^repository: .+$/m);
  });
});

describe('the business-partner-portal backend package', () => {
  it('ships the module and the application tree', () => {
    assert.ok(exists(BACK, 'src/@api/business-partner-portal/business-partner-portal.module.ts'));
    assert.ok(exists(BACK, 'src/@app/business-partner-portal/business-partner-portal.relations.ts'));
    assert.ok(exists(BACK, 'src/@app/business-partner-portal/business-partner-portal.seed.ts'));
  });

  it('ships the three adapters relocated from its suppliers', () => {
    for (const adapter of [
      'country/adapters/common-country-reader.adapter.ts',
      'purchase-tax/adapters/fiscal-purchase-tax-reader.adapter.ts',
      'sap-pull/adapters/sap-integration-pull-queue.adapter.ts',
    ]) {
      assert.ok(exists(BACK, 'src/@bridges/business-partner-portal', adapter), adapter);
    }
  });

  it('ships exactly the five bridge files whose token belongs to the portal or its provisioning', () => {
    const bridges = fg
      .sync('src/@bridges/providers/*.bridge.ts', { cwd: BACK })
      .map((file) => path.basename(file))
      .sort();
    assert.deepEqual(bridges, [
      'business-partner-portal-country-reader.bridge.ts',
      'business-partner-portal-purchase-tax-reader.bridge.ts',
      'business-partner-portal-sap-pull-queue.bridge.ts',
      'iam-account-provisioner.bridge.ts',
      'iam-tenant-writer.bridge.ts',
    ]);
  });

  it('ships the provider bindings without the iag7 isolation spec', () => {
    assert.ok(exists(BACK, 'src/@config/business-partner-portal/business-partner-portal.providers.ts'));
    assert.ok(exists(BACK, 'src/@config/business-partner-portal/business-partner-portal.providers.spec.ts'));
    assert.ok(exists(BACK, 'src/@config/business-partner-portal/index.ts'));
    assert.ok(
      !exists(BACK, 'src/@config/business-partner-portal/business-partner-portal.providers.iag7-isolation.spec.ts'),
    );
  });

  it('ships the queue configuration but never the reference barrel', () => {
    for (const file of ['constants', 'module', 'module.spec']) {
      assert.ok(exists(BACK, `src/@config/bullmq/business-partner-portal-queue.${file}.ts`), file);
    }

    assert.ok(!exists(BACK, 'src/@config/bullmq/index.ts'));
    assert.equal(fg.sync('src/@config/bullmq/*', { cwd: BACK }).length, 3);
  });

  it('ships the invoice number migration and its two procedures', () => {
    assert.ok(
      exists(
        BACK,
        'src/database/migrations/0005_create_purchase_invoice_header_invoice_number_sequence.sql',
      ),
    );
    const procedures = fs
      .readdirSync(path.join(BACK, 'src/database/procedures'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
    assert.deepEqual(procedures, [
      'business_partner_portal_set_purchase_invoice_header_invoice_number',
      'business_partner_portal_trg_set_purchase_invoice_header_invoice_number',
    ]);
  });

  it('ships the translations and the notice template the application template excludes', () => {
    assert.ok(exists(BACK, 'src/i18n/en/businessPartnerPortal.json'));
    assert.ok(exists(BACK, 'src/i18n/es/businessPartnerPortal.json'));
    assert.ok(exists(BACK, 'src/assets/email/templates/business-partner-portal-notice.mjml'));
  });

  // The full specifier scan over the mirror is `iag7-exclusion.test.mjs`; this pins the package
  // itself. The providers file may name `iag7` in comments, never import it.
  it('carries no iag7 directory and imports no iag7 module', () => {
    assert.deepEqual(fg.sync('**/iag7', { cwd: BACK, onlyDirectories: true }), []);
    const offenders = fg
      .sync('**/*.ts', { cwd: BACK })
      .filter((file) =>
        /(?:from\s+|import\(\s*)(['"])@(?:app|bridges)\/iag7[^'"\n]*\1/.test(
          fs.readFileSync(path.join(BACK, file), 'utf8'),
        ),
      );
    assert.deepEqual(offenders, []);
  });
});

describe('the business-partner-portal business-rules sidecar', () => {
  it('ships the rules of its aggregates', () => {
    assert.ok(exists(RULES, 'business-partner.md'));
    assert.ok(exists(RULES, 'purchase-invoice-header.md'));
  });
});

describe('the business-partner-portal frontend package', () => {
  it('ships the screens and the i18n scope', () => {
    const app = 'src/app/domains/admin/apps/business-partner-portal';
    assert.ok(exists(FRONT, `${app}/business-partner-portal.routes.ts`));
    assert.ok(exists(FRONT, `${app}/business-partner-portal.navigation.ts`));
    assert.ok(exists(FRONT, 'public/i18n/business-partner-portal/en.json'));
    assert.ok(exists(FRONT, 'public/i18n/business-partner-portal/es.json'));
  });
});
