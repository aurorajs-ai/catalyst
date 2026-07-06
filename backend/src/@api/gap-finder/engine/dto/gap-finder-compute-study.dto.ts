import { ApiProperty } from '@nestjs/swagger';

export class GapFinderComputeStudyMarketSnapshotDto {
  @ApiProperty({ type: Number, description: 'Share price at the point of the compute.' })
  price: number;

  @ApiProperty({ type: Number, required: false, description: 'Market capitalization.' })
  marketCap?: number;

  @ApiProperty({ type: Number, required: false, description: 'Net debt (total debt − cash).' })
  netDebt?: number;
}

export class GapFinderComputeStudyDto {
  @ApiProperty({
    type: String,
    description: 'Target ticker to compute a study for (e.g. "AAPL"). Normalized to uppercase.',
  })
  ticker: string;

  @ApiProperty({
    type: String,
    required: false,
    description:
      'ISO date (yyyy-MM-dd). Present ⇒ point-in-time (counterfactual) compute: knowledge-date ' +
      'filters apply and NO study is persisted. Requires marketSnapshot.',
  })
  asOfDate?: string;

  @ApiProperty({
    type: GapFinderComputeStudyMarketSnapshotDto,
    required: false,
    description:
      'MANDATORY with asOfDate (a counterfactual compute must never use a live quote); ignored ' +
      'in live mode, where the price comes from the live ProfileProvider.',
  })
  marketSnapshot?: GapFinderComputeStudyMarketSnapshotDto;

  @ApiProperty({
    type: Boolean,
    required: false,
    description:
      'RESERVED / NO-OP in Fase 3: validated but not read by the handler. Compute is always an ' +
      'immutable create (BR-GAPFINDER-004), so there is no cached/existing result for it to force ' +
      'past. Kept for contract parity with the ingestion flow, which does use it; sending it has ' +
      'no effect here today.',
  })
  force?: boolean;
}
