const { SimpleStorageService } = require('../Services/Domain.Services/SimpleStorage.Service');

class SimpleStorageController {
  constructor(message) {
    this.message = message;
    this.service = new SimpleStorageService(message);
  }

  async handleRequest() {
    try {
      switch (this.message.Action) {
        case 'SetNumber':
          return await this.service.setNumber();
        case 'GetNumber':
          return await this.service.getNumber();
        default:
          return { error: { code: 400, message: 'Invalid action.' } };
      }
    } catch (e) {
      return { error: { code: 500, message: e.message || 'Internal error' } };
    }
  }
}

module.exports = { SimpleStorageController };
