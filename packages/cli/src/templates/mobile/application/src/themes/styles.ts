/**
 * The styles a project can select with `environment.appearance.style`. Each id has a stylesheet in
 * `styles/<id>.css`; a test fails when the two lists differ.
 */
export const STYLE_IDS = ['soft', 'sharp'] as const;
export type StyleId = (typeof STYLE_IDS)[number];
