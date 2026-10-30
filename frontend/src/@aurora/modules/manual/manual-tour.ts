/**
 * A guided tour already loaded and translated. The runner never knows where it came from: the
 * source (the manual authoring channel) is a concern of whoever loads it.
 */
export interface Tour {
  /** Stable identifier, e.g. `iam.account.list`; it is what `meta.tours` stores once seen. */
  id: string;
  steps: TourStep[];
}

export interface TourStep {
  /** Value of the `data-tour` attribute of the element to highlight, e.g. `iam.account.table`. */
  target: string;
  title: string;
  text: string;
}
