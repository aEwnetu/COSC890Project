const crypto = require('crypto');

function signHash(privateKeyPem, txHash) {
  const signer = crypto.createSign('SHA256');
  signer.update(txHash);
  signer.end();
  return signer.sign(privateKeyPem, 'base64');
}

function verifyHash(publicKeyPem, txHash, signature) {
  const verifier = crypto.createVerify('SHA256');
  verifier.update(txHash);
  verifier.end();
  return verifier.verify(publicKeyPem, signature, 'base64');
}

module.exports = {
  signHash,
  verifyHash,
};
