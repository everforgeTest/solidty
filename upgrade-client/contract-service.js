const HotPocket = require('hotpocket-js-client');
const bson = require('bson');

class ContractService {
  constructor(servers, keyPair) {
    this.servers = servers;
    this.userKeyPair = keyPair;
    this.client = null;
    this.promiseMap = new Map();
  }

  async init() {
    if (!this.client) {
      this.client = await HotPocket.createClient(this.servers, this.userKeyPair, { protocol: HotPocket.protocols.bson });
    }

    this.client.on(HotPocket.events.disconnect, () => console.log('Disconnected'));
    this.client.on(HotPocket.events.connectionChange, (server, action) => console.log(server + ' ' + action));
    this.client.on(HotPocket.events.contractOutput, (r) => {
      r.outputs.forEach((o) => {
        const output = bson.deserialize(o);
        const pId = output.promiseId;
        if (output.error) this.promiseMap.get(pId)?.rejecter(output.error);
        else this.promiseMap.get(pId)?.resolver(output.success || output);
        this.promiseMap.delete(pId);
      });
    });

    if (!(await this.client.connect())) {
      console.log('Connection failed.');
      return false;
    }
    console.log('HotPocket Connected.');
    return true;
  }

  submitInputToContract(inp) {
    let resolver, rejecter;
    const promiseId = this.#getUniqueId();
    const inpBuf = bson.serialize({ promiseId, ...inp });
    this.client.submitContractInput(inpBuf).then((input) => {
      input?.submissionStatus.then((s) => {
        if (s.status !== 'accepted') {
          console.log(`Ledger_Rejection: ${s.reason}`);
        }
      });
    });
    return new Promise((resolve, reject) => {
      resolver = resolve; rejecter = reject;
      this.promiseMap.set(promiseId, { resolver, rejecter });
    });
  }

  #getUniqueId() {
    const crypto = require('crypto');
    const randomBytes = crypto.randomBytes(10);
    return randomBytes.toString('hex');
  }
}

module.exports = ContractService;
