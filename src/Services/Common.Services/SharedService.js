const { v4: uuidv4 } = require('uuid');
const EventEmitter = require('events');

class SharedService {
  static context = null;
  static nplEventEmitter = new EventEmitter();

  static getUtcISOStringFromUnixTimestamp(milliseconds) {
    const date = new Date(milliseconds);
    return date.toISOString();
  }

  static getCurrentTimestamp() {
    return this.getUtcISOStringFromUnixTimestamp(this.context.timestamp);
  }

  static generateUUID() { return uuidv4(); }

  static generateConcurrencyKey() {
    const timestamp = this.getCurrentTimestamp();
    const extractedTimestamp = timestamp.replace(/\D/g, "");
    const tsHex = Number(extractedTimestamp).toString(16).toUpperCase().padStart(14, '0');
    const checksum = 16 - tsHex.length;
    return `0x${'0'.repeat(checksum)}${tsHex}`;
  }
}

module.exports = { SharedService };
