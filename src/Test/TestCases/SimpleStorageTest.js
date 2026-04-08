const { createClient, assertSuccessResponse, assertEqual } = require('../test-utils');

module.exports = async function run() {
  const url = 'wss://localhost:8081';
  const client = await createClient(url);

  const setReq = { Service: 'SimpleStorage', Action: 'SetNumber', data: { number: 42 } };
  const setRes = await new Promise(resolve => client.submitContractInput(Buffer.from(JSON.stringify(setReq))).then(() => client.on('contract-output', () => {})));
  // We can't easily capture async outputs with HP client here; do a read to verify

  const getResRaw = await client.submitContractReadRequest(JSON.stringify({ Service: 'SimpleStorage', Action: 'GetNumber' }));
  const getRes = typeof getResRaw === 'string' ? JSON.parse(getResRaw) : getResRaw;
  assertSuccessResponse(getRes);
  assertEqual(getRes.success.number, 42, 'Number should be 42');

  await client.close();
};
