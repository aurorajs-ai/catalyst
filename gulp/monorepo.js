/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs');
const cp = require('node:child_process');
const fse = require('fs-extra');
const { src, dest, series } = require('gulp');
const jeditor = require('gulp-json-editor');

function cleanSourceDirectory(cb) {
  cp.exec('find . -name ".DS_Store" -delete', () => cb());
}

/**
 * Copy monorepo root files to publish folder.
 * Only includes root-level config files — backend and frontend
 * are separate templates.
 *
 * NOTE: Do NOT use inline negation patterns (e.g. '!file.json') in the src
 * array — glob-stream@8 has an off-by-one bug with anymatch indices that
 * causes the last singular glob to be reported as "not found". Use the
 * `ignore` option instead.
 */
function copyMonorepo() {
  return src(
    [
      '.claude/**',
      '.husky/**',
      '.vscode/**',
      '.gitignore',
      '.npmrc',
      '.prettierrc',
      'CLAUDE.md',
      'commitlint.config.js',
      'package.json',
      'pnpm-workspace.yaml',
    ],
    {
      base: '.',
      dot: true,
      ignore: ['.claude/settings.local.json'],
    },
  ).pipe(dest('publish/'));
}

function createDirectories(cb) {
  fs.mkdirSync('publish/cliter', { recursive: true });
  fs.openSync('publish/cliter/.gitkeep', 'w');
  cb();
}

/**
 * Remove build tooling dependencies from template package.json
 */
function editPackageJson() {
  return src(['publish/package.json'])
    .pipe(
      jeditor(function (json) {
        delete json.devDependencies.gulp;
        delete json.devDependencies['gulp-json-editor'];
        delete json.devDependencies['fs-extra'];

        return json;
      }),
    )
    .pipe(dest('publish'));
}

function copyToCLI() {
  fs.rmSync('../aurora-catalyst-cli/src/templates/monorepo', {
    recursive: true,
    force: true,
  });
  return fse.copy('publish', '../aurora-catalyst-cli/src/templates/monorepo', {
    overwrite: true,
  });
}

async function clean() {
  fs.rmSync('publish', { recursive: true, force: true });
}

exports.publishMonorepo = series(
  cleanSourceDirectory,
  copyMonorepo,
  createDirectories,
  editPackageJson,
  copyToCLI,
  clean,
);
