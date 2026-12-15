import type { PaletteId } from '../../../themes/palettes.generated';
import type { StyleId } from '../../../themes/styles';

/** The look of the application: colours and fonts (`palette`) and shape (`style`), chosen apart. */
export interface Appearance {
  palette: PaletteId;
  style: StyleId;
}

/**
 * Marks the root element so the stylesheets of the palette and the style apply. The two attributes
 * are independent: each selects its own variables and neither stylesheet reads the other's.
 */
export const applyAppearance = (
  appearance: Appearance,
  root: HTMLElement = document.documentElement,
): void => {
  root.dataset['palette'] = appearance.palette;
  root.dataset['style'] = appearance.style;
};
