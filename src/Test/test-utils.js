const HotPocket = require('hotpocket-js-client');

async function createClient(url, privateKeyHex = null) {
  let keyPair;
  if (privateKeyHex) {
    const nacl = require('tweetnacl');
    const sk = Buffer.from(privateKeyHex, 'hex');
    let kp;
    if (sk.length === 32) kp = nacl.sign.keyPair.fromSeed(new Uint8Array(sk));
    else if (sk.length === 64) kp = nacl.sign.keyPair.fromSecretKey(new Uint8Array(sk));
    else kp = nacl.sign.keyPair();
    keyPair = { publicKey: Buffer.from(kp.publicKey), privateKey: Buffer.from(kp.secretKey) };
  } else {
    keyPair = await HotPocket.generateKeys();
  }
  const client = await HotPocket.createClient([url], keyPair);
  const ok = await client.connect();
  if (!ok) throw new Error('Connection failed');
  return client;
}

function assertEqual(actual, expected, message) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Assertion failed: ${message}. Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertSuccessResponse(res) {
  if (!res || !res.success) throw new Error('Expected success response');
}

function assertErrorResponse(res) {
  if (!res || !res.error) throw new Error('Expected error response');
}

module.exports = { createClient, assertEqual, assertSuccessResponse, assertErrorResponse };
