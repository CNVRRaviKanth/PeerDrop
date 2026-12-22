const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const KEYS_DIR = path.join(__dirname, '..', '..', 'keys');
const PRIV_KEY_PATH = path.join(KEYS_DIR, 'rsa_priv.pem');
const PUB_KEY_PATH = path.join(KEYS_DIR, 'rsa_pub.pem');

/**
 * Ensures RSA key pairs exist for JWT RS256 signing.
 * If they don't exist, it generates them automatically.
 */
function ensureKeysExist() {
  if (!fs.existsSync(KEYS_DIR)) {
    fs.mkdirSync(KEYS_DIR);
  }

  if (!fs.existsSync(PRIV_KEY_PATH) || !fs.existsSync(PUB_KEY_PATH)) {
    console.log('Generating RSA key pair for JWT signing...');
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });

    fs.writeFileSync(PRIV_KEY_PATH, privateKey);
    fs.writeFileSync(PUB_KEY_PATH, publicKey);
    console.log('RSA keys generated successfully.');
  }
}

// Automatically ensure keys on require
ensureKeysExist();

const getPrivateKey = () => fs.readFileSync(PRIV_KEY_PATH, 'utf8');
const getPublicKey = () => fs.readFileSync(PUB_KEY_PATH, 'utf8');

module.exports = {
  getPrivateKey,
  getPublicKey
};
