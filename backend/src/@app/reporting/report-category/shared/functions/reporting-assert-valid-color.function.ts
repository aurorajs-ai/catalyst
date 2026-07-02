import { BadRequestException } from '@nestjs/common';

/**
 * Asserts that `color` is a valid `#rrggbb` hex string (exactly 7 characters:
 * a `#` followed by 6 hex digits, case-insensitive).
 *
 * Enforces BR-REPORT-CATEGORY-001 at handler level. Core-back's varchar
 * type handler reads only `maxLength` and `rules.minLength` — it ignores
 * `rules.pattern` — so this runtime check is the enforcement point.
 *
 * @throws BadRequestException when `color` does not match `^#[0-9A-Fa-f]{6}$`
 */
export function reportingAssertValidColor(color: string): void {
  const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
  const isValid = HEX_COLOR_REGEX.test(color);

  if (!isValid) {
    throw new BadRequestException({
      message: `color "${color}" is invalid. Must be a 7-character hex string matching #rrggbb (e.g. #f97316).`,
      translation: 'reporting.error.invalidCategoryColor',
    });
  }
}
