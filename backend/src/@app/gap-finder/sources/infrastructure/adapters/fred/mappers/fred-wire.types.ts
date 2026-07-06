/**
 * FRED `series/observations` wire shapes — adapter-internal DTOs, never exported past this
 * adapter (mirrors `fmp-wire.types.ts`). `value` is a STRING on the wire (FRED convention),
 * including the literal `"."` for a day with no published observation (weekends/holidays).
 */
export interface FredObservationDto {
  date: string;
  value: string;
}

export interface FredObservationsResponseDto {
  observations: FredObservationDto[];
}
