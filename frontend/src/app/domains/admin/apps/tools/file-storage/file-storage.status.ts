import { type BadgeVariants } from '@spartan-ng/helm/badge';

// CONFIGURED (saved, never tested) is secondary: nothing proves it works, but it is not an error.
export function fileStorageStatusBadgeVariant(
  status: string | null | undefined,
): NonNullable<BadgeVariants['variant']> {
  switch (status) {
    case 'CONNECTION_ERROR':
      return 'destructive';
    case 'VERIFIED':
      return 'default';
    default:
      return 'secondary';
  }
}
