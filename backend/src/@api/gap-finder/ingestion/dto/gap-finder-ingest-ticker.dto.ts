import { ApiProperty } from '@nestjs/swagger';

export class GapFinderIngestTickerPeerOverridesDto {
  @ApiProperty({
    type: [String],
    required: false,
    description:
      'Tickers to ingest as peers IN ADDITION to the source-suggested peer list. Persisted with peerGroup.source = MANUAL.',
  })
  add?: string[];

  @ApiProperty({
    type: [String],
    required: false,
    description: 'Tickers to EXCLUDE from the source-suggested peer list for this run.',
  })
  remove?: string[];
}

export class GapFinderIngestTickerDto {
  @ApiProperty({
    type: String,
    description: 'Target ticker to ingest (e.g. "AAPL"). Normalized to uppercase.',
  })
  ticker: string;

  @ApiProperty({
    type: Boolean,
    required: false,
    description: 'Bypass the 7-day ingestion cache and refetch from the source.',
  })
  force?: boolean;

  @ApiProperty({
    type: GapFinderIngestTickerPeerOverridesDto,
    required: false,
    description: 'Optional additions/removals over the source-suggested peer list.',
  })
  peerOverrides?: GapFinderIngestTickerPeerOverridesDto;
}
