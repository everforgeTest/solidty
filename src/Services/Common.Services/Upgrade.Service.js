const fs = require('fs');
const Tables = require('../../Constants/Tables');
const { SqliteDatabase } = require('./dbHandler');
const settings = require('../../settings.json').settings;
const { SharedService } = require('./SharedService');

class UpgradeService {
  constructor(message) {
    this.message = message;
    this.dbPath = settings.dbPath;
    this.dbContext = new SqliteDatabase(this.dbPath);
  }

  async upgradeContract(zipBuffer, incomingVersion, description) {
    let resObj = {};
    try {
      this.dbContext.open();
      const row = await this.dbContext.getLastRecord(Tables.CONTRACTVERSION);
      const currentVersion = row?.Version ?? 1.0;
      if (!(incomingVersion > currentVersion)) {
        return { error: { code: 403, message: 'Contract version must be greater than current.' } };
      }

      fs.writeFileSync(settings.newContractZipFileName, zipBuffer);

      const shellScriptContent = `#!/bin/bash\
\
! command -v unzip &>/dev/null && apt-get update && apt-get install --no-install-recommends -y unzip\
\
zip_file=\"${settings.newContractZipFileName}\"\
\
unzip -o -d ./ \"$zip_file\" >>/dev/null\
\
rm \"$zip_file\" >>/dev/null\
`;
      fs.writeFileSync(settings.postExecutionScriptName, shellScriptContent);
      fs.chmodSync(settings.postExecutionScriptName, 0o777);

      const data = {
        Description: description,
        LastUpdatedOn: SharedService.getCurrentTimestamp(),
        Version: incomingVersion,
        CreatedOn: SharedService.getCurrentTimestamp()
      };
      const ins = await this.dbContext.insertValue(Tables.CONTRACTVERSION, data);
      resObj.success = { version: incomingVersion, id: ins.lastId };
      return resObj;
    } catch (e) {
      return { error: { code: 500, message: e.message || 'Failed to upgrade contract.' } };
    } finally {
      this.dbContext.close();
    }
  }
}

module.exports = { UpgradeService };
