import { Pipe, type PipeTransform } from '@angular/core';

/**
 * Maps a `ProductionOrderPositionEvent.typeStop` to a color token. See
 * `get-color-status.pipe.ts` for the composition convention.
 */
export function getTypeStopColor(typeStop: string): string {
  switch (typeStop) {
    case 'PROCESS_COMPLETED':
      return 'green';
    case 'WORK_STOP':
      return 'orange';
    case 'ISSUE':
      return 'red';
    case 'OTHER':
      return 'gray';
    default:
      return 'gray';
  }
}

@Pipe({
  name: 'getColorTypeStop',
  pure: true,
})
export class GetColorTypeStopPipe implements PipeTransform {
  transform(typeStop: string): string {
    return getTypeStopColor(typeStop);
  }
}
