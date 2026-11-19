import { type StatusColor } from '@aurora';
import { BusinessPartnerPortalSupplierDocumentStatusEnum as Status } from '@src/src/app/aurora.types';

/** i18n prefix of the status enum (`<prefix>.<VALUE>` is the translated name). */
export const SUPPLIER_DOCUMENT_STATUS_I18N_PREFIX =
  'business-partner-portal.supplier-document.Status';

// `status` is a closed enum, so the color is a code map. Typed as `Record<Status, …>` so a new
// enum value fails the build until it is given a color.
export const SUPPLIER_DOCUMENT_STATUS_COLORS: Record<Status, StatusColor> = {
  [Status.PENDING_UPLOAD]: 'gray',
  [Status.UPLOADED]: 'blue',
  [Status.VALIDATED]: 'purple',
  [Status.SENT_FOR_PROCESSING]: 'amber',
  [Status.PROCESSING]: 'yellow',
  [Status.PROCESSED]: 'green',
  [Status.LINKED]: 'green',
  [Status.ERROR]: 'red',
  [Status.REJECTED]: 'orange',
  [Status.DISCARDED]: 'gray',
};

/**
 * Dot class per color token. Must stay a literal table (never a template-built `bg-${color}-500`):
 * Tailwind's JIT scanner reads the source text, so a class it cannot see is a class it does not emit.
 */
export const SUPPLIER_DOCUMENT_STATUS_DOT_CLASSES: Record<StatusColor, string> = {
  gray: 'bg-gray-400',
  red: 'bg-red-500',
  orange: 'bg-orange-500',
  amber: 'bg-amber-500',
  yellow: 'bg-yellow-500',
  green: 'bg-green-500',
  blue: 'bg-blue-500',
  purple: 'bg-purple-500',
  pink: 'bg-pink-500',
};
