const Tables = require('../../Constants/Tables');
const { SqliteDatabase } = require('../Common.Services/dbHandler');
const { SharedService } = require('../Common.Services/SharedService');
const settings = require('../../settings.json').settings;

class SimpleStorageService {
  constructor(message) {
    this.message = message;
    this.dbPath = settings.dbPath;
    this.dbContext = new SqliteDatabase(this.dbPath);
  }

  async setNumber() {
    let resObj = {};
    try {
      const number = parseInt(this.message.data?.number, 10);
      if (Number.isNaN(number)) return { error: { code: 400, message: 'number is required' } };
      this.dbContext.open();
      const existing = await this.dbContext.getValues(Tables.SIMPLESTORAGE, {});
      if (existing.length === 0) {
        const row = {
          Number: number,
          ConcurrencyKey: SharedService.generateConcurrencyKey()
        };
        const r = await this.dbContext.insertValue(Tables.SIMPLESTORAGE, row);
        resObj.success = { id: r.lastId, number };
      } else {
        const id = existing[0].Id;
        const r = await this.dbContext.updateValue(Tables.SIMPLESTORAGE, { Number: number, LastUpdatedOn: new Date().toISOString() }, { Id: id });
        resObj.success = { id, number, changes: r.changes };
      }
      return resObj;
    } finally {
      this.dbContext.close();
    }
  }

  async getNumber() {
    let resObj = {};
    try {
      this.dbContext.open();
      const existing = await this.dbContext.getValues(Tables.SIMPLESTORAGE, {});
      if (existing.length === 0) resObj.success = { id: null, number: 0 };
      else resObj.success = { id: existing[0].Id, number: existing[0].Number };
      return resObj;
    } finally {
      this.dbContext.close();
    }
  }
}

module.exports = { SimpleStorageService };
