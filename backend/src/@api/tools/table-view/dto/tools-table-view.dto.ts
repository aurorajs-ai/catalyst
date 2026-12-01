/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsTableViewDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the view. UUID v4 format, generated automatically on creation. The default view of an account and table is the exception: its id is derived deterministically from both, so concurrent saves converge on one row.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all views.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      'Stable identity of the list the view belongs to, in the form `<bc>.<module>.<variant>[.<dataKey>]` (camelCase segments, for example `iam.tag.list`). The first two segments give the read permission `<bc>.<module>.get` that every operation checks at runtime; the client never sends the permission.',
  })
  tableId: string;

  @ApiProperty({
    type: String,
    description:
      'Label of the view shown in the view manager. The automatic default view is named `default`.',
  })
  name: string;

  @ApiProperty({
    type: String,
    description:
      'Account that owns the view. A plain identifier with no relationship on purpose: a foreign key could not tell a personal row (deleted with its owner) from a shared one (kept without owner), and `tools` takes no coupling to the `iam` account table. It is taken from the token, never from a client payload. Null only for a shared view whose owner account was deleted; such a view stays visible and only `iam.sudo` edits or deletes it.',
  })
  ownerAccountId?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the view is shared with a tenant. A shared view requires the `tools.tableView.share` permission of its owner and a tenantId; a personal view carries no tenant. The default view is never shared.',
  })
  isShared: boolean;

  @ApiProperty({
    type: String,
    description:
      "Tenant the view is shared in, set if and only if isShared is true. It is one of the owner's direct tenants, never a descendant. A plain identifier with no relationship on purpose: the rule does not need referential integrity and `tools` imports no `iam` table. Not the generated tenant scope: visibility is direct tenants plus their ancestors, written by hand.",
  })
  tenantId?: string;

  @ApiProperty({
    type: Boolean,
    description:
      'Whether the view is the automatic personal view of the owner for the tableId, saved by the column toggle with the column layout only. Never writable through create or update; only the save-default-columns operation sets it.',
  })
  isDefault: boolean;

  @ApiProperty({
    type: Object,
    description:
      "The view's working state in the URL form of the list: `filter` (the base64url filter tree, at most 2000 characters), `sort` (`col` or `-col`, at most 255 characters) and `columns` (visibility, order and pinning of the column toggle). Never search, page or page size: a state with any other key is rejected. Frozen record, not auto-synced with the list: the server does not know the list's columns, so the frontend passes a saved filter and sort through the working-state parser before using them.",
  })
  state: any;

  @ApiProperty({
    type: String,
    description:
      'Only meaningful on the default view: the id of the view the account last chose for this tableId, so a new session starts from it. A plain id with no relationship on purpose: a view can stop being visible without being deleted (unshared, moved), so the client resolves the pointer against the visible views and falls back to the default view; a foreign key would cover only one of those cases. Null means «Vista predeterminada».',
  })
  activeViewId?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp when the view was created. Set automatically on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description: 'Timestamp of the last update of the view. Set automatically on every update.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy deletion timestamp required by the module contract. Not used: views are really deleted.',
  })
  deletedAt?: string;
}
