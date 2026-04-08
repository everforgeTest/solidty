const { UpgradeService } = require('../Services/Common.Services/Upgrade.Service');
const { verifyEd25519Signature } = require('../Utils/Crypto.Helper');

function isMaintainer(userPubKeyHex) {
  const expected = (process.env.MAINTAINER_PUBKEY || '').toLowerCase();
  if (!expected) return false;
  return (userPubKeyHex || '').toLowerCase() === expected;
}

class UpgradeController {
  constructor(message) {
    this.message = message;
    this.service = new UpgradeService(message);
  }

  async handleRequest() {
    try {
      if (this.message.Action !== 'UpgradeContract') {
        return { error: { code: 400, message: 'Invalid action.' } };
      }

      const userPubKey = this.message.userPubKey;
      if (!isMaintainer(userPubKey)) {
        return { error: { code: 401, message: 'Unauthorized' } };
      }

      const payload = this.message.data || {};
      const { version, description, zipBase64, zipSignatureHex } = payload;
      if (!version || !zipBase64 || !zipSignatureHex) {
        return { error: { code: 400, message: 'Missing one of required fields: version, zipBase64, zipSignatureHex' } };
      }

      const zipBuffer = Buffer.from(zipBase64, 'base64');
      const verified = verifyEd25519Signature(zipBuffer, zipSignatureHex, userPubKey);
      if (!verified) {
        return { error: { code: 401, message: 'Signature verification failed' } };
      }

      return await this.service.upgradeContract(zipBuffer, version, description || '');
    } catch (e) {
      return { error: { code: 500, message: e.message || 'Upgrade error' } };
    }
  }
}

module.exports = { UpgradeController };
