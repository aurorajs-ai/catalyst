import { Pipe, type PipeTransform } from '@angular/core';

/**
 * Formats a duration in seconds as `HH:MM:SS`. Hours are NOT capped/rolled
 * into days — a long-running production order position can legitimately
 * exceed 24h of accumulated `totalDuration`.
 * @rule BR-PROD (duration unit) — `duration`/`totalDuration` are persisted in
 * SECONDS end to end (see `finish-production` handler: `Math.round((endAt -
 * startAt) / 1000)`).
 */
export function formatSecondsAsHms(totalSeconds: number | null | undefined): string {
  if (totalSeconds == null || Number.isNaN(totalSeconds) || totalSeconds < 0) {
    return '00:00:00';
  }

  const total = Math.floor(totalSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

@Pipe({
  name: 'secondsToHms',
  pure: true,
})
export class SecondsToHmsPipe implements PipeTransform {
  transform(totalSeconds: number | null | undefined): string {
    return formatSecondsAsHms(totalSeconds);
  }
}
