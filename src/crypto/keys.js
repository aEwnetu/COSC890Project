const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DEFAULT_KEY_DIR = path.join(process.cwd(), 'keys');

function generateKeyPair() {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', {
    namedCurve: 'secp256k1',
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });

  return { privateKey, publicKey };
}

function ensureRoleKeyPair(roleName, keyDir = DEFAULT_KEY_DIR) {
  fs.mkdirSync(keyDir, { recursive: true });

  const safeRole = roleName.toLowerCase();
  const privatePath = path.join(keyDir, `${safeRole}.private.pem`);
  const publicPath = path.join(keyDir, `${safeRole}.public.pem`);

  if (!fs.existsSync(privatePath) || !fs.existsSync(publicPath)) {
    const pair = generateKeyPair();
    fs.writeFileSync(privatePath, pair.privateKey, 'utf8');
    fs.writeFileSync(publicPath, pair.publicKey, 'utf8');
  }

  return {
    role: roleName,
    privateKeyPath: privatePath,
    publicKeyPath: publicPath,
    privateKey: fs.readFileSync(privatePath, 'utf8'),
    publicKey: fs.readFileSync(publicPath, 'utf8'),
  };
}

function ensureDefaultRoles(keyDir = DEFAULT_KEY_DIR) {
  return {
    cityIssuer: ensureRoleKeyPair('cityissuer', keyDir),
    auditor: ensureRoleKeyPair('auditor', keyDir),
  };
}

module.exports = {
  ensureDefaultRoles,
  ensureRoleKeyPair,
  generateKeyPair,
};
