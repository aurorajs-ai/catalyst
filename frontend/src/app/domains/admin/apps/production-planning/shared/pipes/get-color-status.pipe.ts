import { Pipe, type PipeTransform } from '@angular/core';

/**
 * Maps a `ProductionOrderHeader`/`ProductionOrderPosition` status to a color
 * token. The token is NOT a Tailwind class by itself — callers compose it
 * into utility classes (e.g. `bg-${color}-50 text-${color}-700`) or into a
 * Spartan badge variant, per `catalyst-data-table-management`.
 */
export function getStatusColor(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'gray';
    case 'PROVISIONED':
      return 'orange';
    case 'CANCELLED':
      return 'red';
    case 'IN_PROGRESS':
      return 'purple';
    case 'ON_HOLD':
      return 'brown';
    case 'DONE':
      return 'blue';
    default:
      return 'gray';
  }
}

@Pipe({
  name: 'getColorStatus',
  pure: true,
})
export class GetColorStatusPipe implements PipeTransform {
  transform(status: string): string {
    return getStatusColor(status);
  }
}
