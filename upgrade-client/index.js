const fs = require('fs');
const path = require('path');
const nacl = require('tweetnacl');
const ContractService = require('./contract-service');

// Usage: node index.js <contractUrl> <zipFilePath> <privateKeyHex> <version> <description>

function buildKeyPairFromSecretHex(privateKeyHex) {
  const sk = Buffer.from(privateKeyHex, 'hex');
  let kp;
  if (sk.length === 32) kp = nacl.sign.keyPair.fromSeed(new Uint8Array(sk));
  else if (sk.length === 64) kp = nacl.sign.keyPair.fromSecretKey(new Uint8Array(sk));
  else throw new Error('privateKeyHex must be 32-byte seed or 64-byte secretKey (hex)');
  return { publicKey: Buffer.from(kp.publicKey), privateKey: Buffer.from(kp.secretKey) };
}

async function main() {
  const contractUrl = process.argv[2];
  const filepath = process.argv[3];
  const privateKeyHex = process.argv[4];
  const version = parseFloat(process.argv[5]);
  const description = process.argv[6] || '';

  if (!contractUrl || !filepath || !privateKeyHex || !version) {
    console.error('Usage: node index.js <contractUrl> <zipFilePath> <privateKeyHex> <version> <description>');
    process.exit(1);
  }

  const keyPair = buildKeyPairFromSecretHex(privateKeyHex);
  const service = new ContractService([contractUrl], keyPair);
  const ok = await service.init();
  if (!ok) process.exit(1);

  const fileName = path.basename(filepath);
  const fileContent = fs.readFileSync(filepath);
  const signature = nacl.sign.detached(new Uint8Array(fileContent), new Uint8Array(keyPair.privateKey));
  const signatureHex = Buffer.from(signature).toString('hex');

  const payload = {
    Service: 'Upgrade',
    Action: 'UpgradeContract',
    data: {
      version: version,
      description: description,
      zipBase64: fileContent.toString('base64'),
      zipSignatureHex: signatureHex
    }
  };

  console.log(`Uploading ${fileName} (${Math.round(fileContent.length/1024)} KB)`);
  service.submitInputToContract(payload)
    .then((r) => { console.log('Upgrade submission response:', r); process.exit(0); })
    .catch((e) => { console.error('Upgrade submission failed:', e); process.exit(1); });
}

main().catch((e) => { console.error(e); process.exit(1); });
