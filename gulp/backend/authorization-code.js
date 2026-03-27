/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs');
const cp = require('node:child_process');
const fse = require('fs-extra');
const { series } = require('gulp');

function cleanSourceDirectory(cb) {
  cp.exec('find . -name ".DS_Store" -delete', () => cb());
}

/**
 * Copy authorization code files to publish folder
 */
function copyAuthorizationCode() {
  return Promise.all([
    fse.copy(
      'backend-lite/src/@api/authorization-code',
      'publish/backend-lite/src/@api/authorization-code',
      { overwrite: true },
    ),
    fse.copy(
      'backend-lite/src/@app/authorization-code',
      'publish/backend-lite/src/@app/authorization-code',
      { overwrite: true },
    ),
  ]);
}

function copyToCLI() {
  // remove old cli authorization code files
  fs.rmSync(
    '../aurora-cli/src/templates/backend-lite/packages/authorization-code',
    {
      recursive: true,
      force: true,
    },
  );
  // copy new cli authorization code files
  return fse.copy(
    'publish',
    '../aurora-cli/src/templates/backend-lite/packages/authorization-code',
    {
      overwrite: true,
    },
  );
}

async function clean() {
  // remove publish folder
  fs.rmSync('publish', { recursive: true, force: true });
}

exports.publishAuthorizationCode = series(
  cleanSourceDirectory,
  copyAuthorizationCode,
  copyToCLI,
  clean,
);
