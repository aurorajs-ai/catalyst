const TIME_PATTERN = /T(\d{2}):(\d{2}):(\d{2})/;

/**
 * Prints the hours, minutes and seconds of a stored ISO datetime verbatim — same string-slicing
 * reasoning as `billerFormatDate`: no `Date` object, no timezone conversion. The document prints the
 * instant's own recorded clock reading, not a reprojection into any viewer's zone.
 */
export function billerFormatTime(value: string): string {
  const match = TIME_PATTERN.exec(value);
  if (!match) {
    throw new Error(`billerFormatTime: '${value}' is not an ISO datetime with a time component`);
  }
  const [, hours, minutes, seconds] = match;
  return `${hours}:${minutes}:${seconds}`;
}
