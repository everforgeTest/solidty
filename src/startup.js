const HotPocket = require('hotpocket-nodejs-contract');
const { Controller } = require('./controller');
const { DBInitializer } = require('./Data.Deploy/initDB');
const { SharedService } = require('./Services/Common.Services/SharedService');

function loadEnv() {
  try {
    const fs = require('fs');
    if (!fs.existsSync('.env')) return;
    const res = fs.readFileSync('.env', 'utf8');
    res.split('\
').forEach(line => {
      if (!line || line.trim().startsWith('#')) return;
      const [key, ...rest] = line.split('=');
      const val = rest.join('=');
      if (!key) return;
      const trimmed = val.trim();
      let parsed = trimmed;
      if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) parsed = trimmed.slice(1, -1);
      process.env[key] = parsed;
    });
  } catch (_) {}
}//fhfh
//435435
const contract = async (ctx) => {
  console.log('SimpleStorage HotPocket contract running.');
  loadEnv();

  SharedService.context = ctx;
  const isReadOnly = ctx.readonly;

  if (!isReadOnly) {
    ctx.unl.onMessage((node, msg) => {
      try {
        const obj = JSON.parse(msg.toString());
        if (obj.type) SharedService.nplEventEmitter.emit(obj.type, node, msg);
      } catch (_) {}
    });
  }

  try { await DBInitializer.init(); } catch (e) { console.error('DB init error:', e); }

  const controller = new Controller();
  for (const user of ctx.users.list()) {
    for (const input of user.inputs) {
      const buf = await ctx.users.read(input);
      let message = null;
      try { message = JSON.parse(buf); } catch (e) { try { const bson = require('bson'); message = bson.deserialize(buf); } catch (_) { message = {}; } }
      await controller.handleRequest(user, message, isReadOnly);
    }
  }
};

const hpc = new HotPocket.Contract();
hpc.init(contract);
