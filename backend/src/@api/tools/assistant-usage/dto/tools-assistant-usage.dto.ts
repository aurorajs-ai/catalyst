/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { ApiProperty } from '@nestjs/swagger';

export class ToolsAssistantUsageDto {
  @ApiProperty({
    type: String,
    description:
      'Unique identifier of the usage row. UUID v4 format, generated automatically on creation.',
  })
  id: string;

  @ApiProperty({
    type: Number,
    description:
      'Auto-incrementing numeric identifier. Used for efficient sorting and internal ordering. Unique across all usage rows.',
  })
  rowId: number;

  @ApiProperty({
    type: String,
    description:
      "Account that spent the tokens. A plain identifier with no relationship on purpose: when an account is deleted its tokens keep counting toward the month's global total, and `tools` takes no coupling to the `iam` account table. Combined with period, forms the unique constraint that keeps one row per account and month, which the atomic increment relies on. The human-readable label lives in accountUsername.",
  })
  accountId: string;

  @ApiProperty({
    type: String,
    description:
      "Snapshot of the account's username, taken from the authenticated token and refreshed on every increment of the row, so the label follows a rename on the account's next question. Username is the one human-readable value of an account that is never null (a SERVICE account has no email and no user). It is a copy, not a relationship, so `tools` reads nothing from `iam` and the label survives the deletion of the account. Rows recorded before this property existed stay empty until the account asks again. Length matches `iam/account.username`.",
  })
  accountUsername?: string;

  @ApiProperty({
    type: String,
    description:
      'Calendar month of the usage in `YYYY-MM` format, computed in UTC (for example `2026-10`). Combined with accountId, forms the unique constraint of the ledger; a new month starts a new row, so the counters never need resetting.',
  })
  period: string;

  @ApiProperty({
    type: Number,
    description:
      'Tokens sent to the provider (prompt side) by the account during the period. Only ever incremented by the assistant flow.',
  })
  inputTokens: number;

  @ApiProperty({
    type: Number,
    description:
      'Tokens received from the provider (completion side) by the account during the period. Only ever incremented by the assistant flow.',
  })
  outputTokens: number;

  @ApiProperty({
    type: String,
    description:
      'Timestamp when the first usage of the period was recorded. Set automatically on creation.',
  })
  createdAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Timestamp of the last recorded usage of the period. Set automatically on every update.',
  })
  updatedAt?: string;

  @ApiProperty({
    type: String,
    description:
      'Legacy deletion timestamp required by the module contract. Not used: usage rows are never deleted through the API.',
  })
  deletedAt?: string;
}
