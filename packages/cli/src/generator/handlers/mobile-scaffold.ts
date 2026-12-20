import * as fs from 'node:fs';
import { basename, join } from 'node:path';

import { type MobileApplication, parseMobileApplication } from '../domain/project-lockfile.ts';
import { copyDirRecursive } from './handler-utils.ts';

export const MOBILE_APP_ID_TOKEN = '__MOBILE_APP_ID__';
export const MOBILE_APP_NAME_TOKEN = '__MOBILE_APP_NAME__';

const escapeXml = (text: string): string => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const escapeHtml = (text: string): string =>
  escapeXml(text).replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const escapeTypeScriptString = (text: string): string => text.replaceAll('\\', String.raw`\\`).replaceAll("'", String.raw`\'`);

/** Android reads `\` in a string resource, and a leading `@` or `?` as a reference. */
const escapeAndroidString = (text: string): string =>
  escapeXml(text.replaceAll(/[\\'"]/g, String.raw`\$&`).replace(/^[@?]/, String.raw`\$&`));

const escapeMarkdown = (text: string): string => text.replaceAll(/[\\`*_[\]<>]/g, String.raw`\$&`);

/**
 * The files of `mobile/` that hold the identity of the application, each with how the name is
 * escaped for its type. The identifier needs no escaping: it is validated to letters, digits and
 * dots. The packager declares the same files (`IDENTITY_FILES` in `scripts/packager/mobile/application.mjs`)
 * and a test renders the real template to catch a drift between both lists.
 */
export const MOBILE_IDENTITY_FILES: ReadonlyArray<{ escapeName: (name: string) => string; file: string }> = [
  { escapeName: escapeTypeScriptString, file: 'capacitor.config.ts' },
  { escapeName: escapeAndroidString, file: 'android/app/build.gradle' },
  { escapeName: escapeAndroidString, file: 'android/app/src/main/res/values/strings.xml' },
  { escapeName: escapeXml, file: 'ios/App/App.xcodeproj/project.pbxproj' },
  { escapeName: escapeXml, file: 'ios/App/App/Info.plist' },
  { escapeName: escapeHtml, file: 'src/index.html' },
  { escapeName: escapeMarkdown, file: 'README.md' },
];

/**
 * Copies the mobile template over the scaffold already in `dest`: the application to `mobile/` and
 * the root files that differ with mobile (they replace the base ones). Then writes the identity
 * of the project in place of the tokens.
 */
export function copyMobileTemplate(templatesDir: string, dest: string, mobile: MobileApplication): void {
  const applicationSrc = join(templatesDir, 'mobile', 'application');
  const monorepoSrc = join(templatesDir, 'mobile', 'monorepo');

  for (const source of [applicationSrc, monorepoSrc]) {
    if (!fs.existsSync(source)) {
      throw new Error(`Mobile application template not found at ${source}`);
    }
  }

  copyDirRecursive(applicationSrc, join(dest, 'mobile'));
  copyDirRecursive(monorepoSrc, dest);

  for (const { escapeName, file } of MOBILE_IDENTITY_FILES) {
    const path = join(dest, 'mobile', file);
    // Replacer functions: a name such as `$&` must stay literal.
    const content = fs
      .readFileSync(path, 'utf8')
      .replaceAll(MOBILE_APP_ID_TOKEN, () => mobile.id)
      .replaceAll(MOBILE_APP_NAME_TOKEN, () => escapeName(mobile.name));

    fs.writeFileSync(path, content);
  }
}

/**
 * The mobile application `catalyst new` records, from its `--mobile` and `--mobile-name` values;
 * none without `--mobile`. The name defaults to the project folder name. Validated with the same
 * parser as the lockfile, so what the command accepts is what every later command can read.
 */
export function resolveMobileApplication(
  projectName: string,
  id?: string,
  name?: string,
): MobileApplication | undefined {
  if (id === undefined) return undefined;

  return parseMobileApplication({ id, name: name ?? basename(projectName) });
}
