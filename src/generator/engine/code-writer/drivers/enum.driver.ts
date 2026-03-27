import type { SourceFile } from 'ts-morph';

export const EnumDriver = {
  /**
   * Add or update an exported enum in a source file.
   * If the enum already exists and overwrite is false, skips it.
   */
  addEnum(
    sourceFile: SourceFile,
    enumName: string,
    members: string[],
    options: { overwrite?: boolean } = {},
  ): void {
    const existing = sourceFile.getEnum(enumName);

    if (existing) {
      if (!options.overwrite) return;

      // Remove existing members and replace
      for (const member of existing.getMembers()) {
        member.remove();
      }

      for (const member of members) {
        if (
          !existing.getMember(member)
        ) {
          existing.addMember({ name: member, value: member });
        }
      }
    } else {
      sourceFile.addEnum({
        isExported: true,
        members: members.map((m) => ({ name: m, value: m })),
        name: enumName,
      });
    }
  },
};
