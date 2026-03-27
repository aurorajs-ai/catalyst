// monorepo gulp tasks
const { publishMonorepo } = require('./gulp/monorepo');

// backend-lite gulp tasks
const { publishBackendLite } = require('./gulp/backend-lite/application');
const {
  publishAuthorizationCode,
} = require('./gulp/backend-lite/authorization-code');

// backend gulp tasks
const { publishApplication } = require('./gulp/backend/application');
const { publishAuditing } = require('./gulp/backend/auditing');
const { publishCommon } = require('./gulp/backend/common');
const { publishIam } = require('./gulp/backend/iam');
const { publishMcp } = require('./gulp/backend/mcp');
const { publishMessage } = require('./gulp/backend/message');
const { publishMsEmail } = require('./gulp/backend/ms-email');
const { publishMsEntraId } = require('./gulp/backend/ms-entra-id');
const { publishOAuth } = require('./gulp/backend/o-auth');
const { publishQueueManager } = require('./gulp/backend/queue-manager');
const { publishStorageAccount } = require('./gulp/backend/storage-account');
const {
  publishStorageAccountAzure,
} = require('./gulp/backend/storage-account-azure');
const { publishSupport } = require('./gulp/backend/support');
const { publishTools } = require('./gulp/backend/tools');
const { publishWhatsapp } = require('./gulp/backend/whatsapp');

function defaultTask(cb) {
  cb();
}

exports.default = defaultTask;

// monorepo tasks
exports.publishMonorepo = publishMonorepo;
exports.publishBackendLite = publishBackendLite;
exports.publishAuthorizationCode = publishAuthorizationCode;

// backend tasks
exports.publishApplication = publishApplication;
exports.publishAuditing = publishAuditing;
exports.publishCommon = publishCommon;
exports.publishIam = publishIam;
exports.publishMcp = publishMcp;
exports.publishMessage = publishMessage;
exports.publishMsEmail = publishMsEmail;
exports.publishMsEntraId = publishMsEntraId;
exports.publishOAuth = publishOAuth;
exports.publishQueueManager = publishQueueManager;
exports.publishStorageAccount = publishStorageAccount;
exports.publishStorageAccountAzure = publishStorageAccountAzure;
exports.publishSupport = publishSupport;
exports.publishTools = publishTools;
exports.publishWhatsapp = publishWhatsapp;
