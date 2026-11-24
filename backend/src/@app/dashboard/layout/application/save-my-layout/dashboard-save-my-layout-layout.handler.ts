/**
 * @aurora-catalyst-generated
 * @source blueprint/dashboard/layout.module.yaml
 *
 * MANUALLY MAINTAINED — hand-written body implementing the save-my-layout business logic.
 * Re-apply after regen: XOR guard, currentAccount injection, server-resolved upsert + items replace.
 *
 * Design:
 *  - accountId comes exclusively from the JWT principal (@CurrentAccount()) passed in —
 *    never from the wire payload, never via a cross-BC iam read (HR-BRIDGES-002 safe).
 *  - SECURITY (IDOR): the layout is resolved ON THE SERVER from the principal's accountId
 *    (find WHERE accountId = principal AND roleId null). The client-supplied `payload.id` is
 *    IGNORED for locating/keying the layout — a caller cannot delete or overwrite another
 *    account's layout by sending its id. Items are always bound to the server-resolved layout id.
 *  - Upsert: if no layout exists for the principal, one is created with a server-generated id.
 *  - The XOR invariant (BR-DASHBOARD-LAYOUT-001) is enforced before any persistence.
 *  - Items are replaced wholesale: existing items for the resolved layout are deleted, then the
 *    incoming list is inserted through DashboardCreateLayoutItemHandler.main so @ApplySchema /
 *    @Sanitize / @EmitEvent run on every item (range + length validation, event emission).
 *  - config is forwarded opaquely (`item.config ?? null`): no shape, size or content check runs
 *    here — the dashboard never interprets it, only the owning widget does (see
 *    dashboard/layout-item.module.yaml).
 *  - Defense in depth: the item count is capped and per-item geometry/widgetId is range-checked
 *    in this handler before any DB work, so a hostile payload is rejected up-front (DoS guard).
 */
import { DashboardSaveMyLayoutInput, DashboardSaveMyLayoutItemInput } from '@api/graphql.js';
import {
  DashboardCreateLayoutItemHandler,
  DashboardDeleteLayoutItemByIdService,
  DashboardGetLayoutItemsService,
} from '@app/dashboard/layout-item/index.js';
import { DashboardCreateLayoutService } from '@app/dashboard/layout/application/create/dashboard-create-layout.service.js';
import { DashboardFindLayoutService } from '@app/dashboard/layout/application/find/dashboard-find-layout.service.js';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';

/**
 * Maximum number of widget tiles a single layout may hold. The grid surfaces a realistic
 * handful of widgets; this cap bounds the per-save work (delete + insert loops) so a hostile
 * or buggy client cannot trigger an unbounded batch of writes (DoS).
 */
const MAX_LAYOUT_ITEMS = 256;

/** PostgreSQL smallint bounds — x / y / cols / rows / sort are smallint columns. */
const SMALLINT_MIN = -32768;
const SMALLINT_MAX = 32767;

/** widgetId is varchar(128) with minLength 1 (see dashboard-layout-item.field-schema.ts). */
const WIDGET_ID_MAX_LENGTH = 128;

/**
 * @rule BR-DASHBOARD-LAYOUT-001
 * Validates the accountId XOR roleId invariant: exactly one owner must be present.
 * A layout with both owners or neither owner is a domain invariant violation.
 *
 * Exported for direct unit testing of the guard logic without wiring a full handler.
 */
export function assertXorOwner(
  accountId: string | null | undefined,
  roleId: string | null | undefined,
): void {
  const hasAccount = accountId != null && accountId !== '';
  const hasRole = roleId != null && roleId !== '';

  if (hasAccount && hasRole) {
    throw new BadRequestException({
      statusCode: 400,
      message: 'dashboard.layout.xorOwnerViolation',
      params: { rule: 'BR-DASHBOARD-LAYOUT-001' },
    });
  }

  if (!hasAccount && !hasRole) {
    throw new BadRequestException({
      statusCode: 400,
      message: 'dashboard.layout.xorOwnerViolation',
      params: { rule: 'BR-DASHBOARD-LAYOUT-001' },
    });
  }
}

/**
 * Validates a single incoming item: widgetId length and smallint geometry ranges.
 * Belt-and-braces in front of @ApplySchema on the create-item handler so a malformed
 * payload is rejected before any DB write begins.
 */
function assertValidItem(item: DashboardSaveMyLayoutItemInput): void {
  const widgetId = item.widgetId;
  if (
    typeof widgetId !== 'string' ||
    widgetId.length < 1 ||
    widgetId.length > WIDGET_ID_MAX_LENGTH
  ) {
    throw new BadRequestException({
      statusCode: 400,
      message: 'dashboard.layout.invalidWidgetId',
      params: { maxLength: WIDGET_ID_MAX_LENGTH },
    });
  }

  for (const [field, value] of [
    ['x', item.x],
    ['y', item.y],
    ['cols', item.cols],
    ['rows', item.rows],
    ['sort', item.sort],
  ] as const) {
    if (value == null) {
      // sort is nullable; the geometry columns are not, but null there is still a smallint
      // violation only if the column forbids it — let @ApplySchema own nullability and skip.
      continue;
    }
    if (!Number.isInteger(value) || value < SMALLINT_MIN || value > SMALLINT_MAX) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'dashboard.layout.invalidItemGeometry',
        params: { field, min: SMALLINT_MIN, max: SMALLINT_MAX },
      });
    }
  }
}

@Injectable()
export class DashboardSaveMyLayoutLayoutHandler {
  constructor(
    private readonly findLayoutService: DashboardFindLayoutService,
    private readonly createLayoutService: DashboardCreateLayoutService,
    private readonly createLayoutItemHandler: DashboardCreateLayoutItemHandler,
    private readonly getLayoutItemsService: DashboardGetLayoutItemsService,
    private readonly deleteLayoutItemByIdService: DashboardDeleteLayoutItemByIdService,
  ) {}

  async main(
    accountId: string,
    payload: DashboardSaveMyLayoutInput,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const items = payload.items ?? [];

    // DoS guard FIRST — reject an oversized payload before any DB work.
    if (items.length > MAX_LAYOUT_ITEMS) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'dashboard.layout.tooManyItems',
        params: { max: MAX_LAYOUT_ITEMS },
      });
    }

    // accountId comes from the JWT principal; roleId is always null in the per-user path.
    // Template layouts (roleId set) are future scope — not implemented here.
    const resolvedRoleId: string | null = null;

    // @rule BR-DASHBOARD-LAYOUT-001 — XOR guard: exactly one owner must be present.
    assertXorOwner(accountId, resolvedRoleId);

    // Defense in depth: validate each item up-front (widgetId length + smallint ranges).
    for (const item of items) {
      assertValidItem(item);
    }

    // SECURITY (IDOR): resolve the layout from the PRINCIPAL, never from payload.id.
    const existingLayout = await this.findLayoutService.main(
      {
        where: {
          accountId: { eq: accountId },
          roleId: { isNull: true },
        },
      },
      undefined,
      handlerMeta,
    );

    let layoutId: string;
    if (existingLayout) {
      // Reuse the server-side id of the principal's own layout. Never the wire id.
      layoutId = existingLayout.id;
    } else {
      // Upsert: no layout for this principal yet — create one with a server-generated id.
      layoutId = uuid();
      await this.createLayoutService.main(
        {
          id: layoutId,
          accountId,
          roleId: resolvedRoleId,
          name: payload.name ?? null,
        },
        handlerMeta,
      );
    }

    // Replace items: delete all existing items for the RESOLVED layout, then insert incoming ones.
    const existingItems = await this.getLayoutItemsService.main(
      { where: { layoutId: { eq: layoutId } } },
      undefined,
      handlerMeta,
    );

    for (const item of existingItems ?? []) {
      await this.deleteLayoutItemByIdService.main(item.id, undefined, handlerMeta);
    }

    for (const item of items) {
      const itemId = item.id ?? uuid();
      await this.createLayoutItemHandler.main(
        {
          id: itemId,
          layoutId,
          widgetId: item.widgetId,
          x: item.x,
          y: item.y,
          cols: item.cols,
          rows: item.rows,
          sort: item.sort ?? null,
          config: item.config ?? null,
        },
        handlerMeta,
      );
    }

    return true;
  }
}
