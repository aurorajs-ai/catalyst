// monorepo gulp tasks
const { publishMonorepo } = require('./gulp/monorepo');

// backend gulp tasks
const { publishBackend } = require('./gulp/backend/application');
const { publishAuthorizationCode } = require('./gulp/backend/authorization-code');

function defaultTask(cb) {
  cb();
}

exports.default = defaultTask;

// monorepo tasks
exports.publishMonorepo = publishMonorepo;

// backend gulp tasks
exports.publishBackend = publishBackend;
exports.publishAuthorizationCode = publishAuthorizationCode;
