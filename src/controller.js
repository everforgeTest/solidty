const ServiceTypes = require('./Constants/ServiceTypes');
const { SimpleStorageController } = require('./Controllers/SimpleStorage.Controller');
const { UpgradeController } = require('./Controllers/Upgrade.Controller');

class Controller {
  async handleRequest(user, message, isReadOnly) {
    let result = {};
    try {
      if (message.Data) message.data = message.Data;
      const service = message.Service || message.service;
      if (service === ServiceTypes.SIMPLE_STORAGE) {
        const ctrl = new SimpleStorageController(message);
        result = await ctrl.handleRequest();
      } else if (service === ServiceTypes.UPGRADE) {
        message.userPubKey = user.pubKey; // HotPocket user public key hex
        const ctrl = new UpgradeController(message);
        result = await ctrl.handleRequest();
      } else {
        result = { error: { code: 400, message: 'Invalid service.' } };
      }
    } catch (e) {
      result = { error: { code: 500, message: e.message || 'Internal error' } };
    }

    if (isReadOnly) {
      await user.send(result);
    } else {
      await user.send(message.promiseId ? { promiseId: message.promiseId, ...result } : result);
    }
  }
}

module.exports = { Controller };
