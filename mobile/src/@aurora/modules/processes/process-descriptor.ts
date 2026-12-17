/** What a process declares about itself; the menu and the guards read nothing else. */
export interface ProcessDescriptor {
  id: string;
  /** Absolute route of its entry page. */
  route: string;
  /** Translation key of the title shown in the menu and the page header. */
  titleKey: string;
  /** The icon itself, as exported by `ionicons/icons`; it needs no registration. */
  icon: string;
  /** Every one of them is required: the permissions of the account decide, never OAuth scopes. */
  permissions: readonly string[];
}

export function availableProcesses(
  descriptors: readonly ProcessDescriptor[],
  permissions: readonly string[],
): ProcessDescriptor[] {
  return descriptors.filter((descriptor) =>
    descriptor.permissions.every((required) => permissions.includes(required)),
  );
}
