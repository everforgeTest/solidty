const nacl = require('tweetnacl');

function hexToUint8(hex) {
  if (!hex) return new Uint8Array();
  const bytes = new Uint8Array(Math.ceil(hex.length / 2));
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  return bytes;
}

function verifyEd25519Signature(messageBuffer, signatureHex, publicKeyHex) {
  const sig = hexToUint8(signatureHex);
  const pub = hexToUint8(publicKeyHex);
  return nacl.sign.detached.verify(new Uint8Array(messageBuffer), sig, pub);
}

module.exports = { verifyEd25519Signature };
