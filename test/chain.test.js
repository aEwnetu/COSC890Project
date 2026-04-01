const test = require('node:test');
const assert = require('node:assert/strict');
const { Blockchain } = require('../src/chain/blockchain');
const { canonicalStringify, sha256 } = require('../src/tx/normalize');
const { generateKeyPair } = require('../src/crypto/keys');
const { signHash } = require('../src/crypto/signing');

function createSignedTx(seed, keyPair) {
  const payload = {
    flight_id: `flight-${seed}`,
    timestamp: '2024-07-24T00:00:00.000Z',
    department: 'UAV Unit',
    drone_make_model: 'Model-X',
    faa_drone_reg: 'FAA-123',
    pilot_certificate: 'PILOT-1',
    location_area_surveyed: 'Downtown',
    street_address_area_surveyed: '123 Main St',
    authorized_use: 'Inspection',
    source_url: 'test',
    snapshot_hash: 'snapshot',
  };

  const canonicalTxJson = canonicalStringify(payload);
  const txHash = sha256(canonicalTxJson);

  return {
    ...payload,
    canonicalTxJson,
    txHash,
    issuerPublicKey: keyPair.publicKey,
    signature: signHash(keyPair.privateKey, txHash),
  };
}

test('blockchain validates mined signed blocks', () => {
  const keyPair = generateKeyPair();
  const txs = [1, 2, 3].map((idx) => createSignedTx(idx, keyPair));

  const chain = new Blockchain({ difficulty: 1, blockSize: 2 });
  chain.appendTransactions(txs, { timestampProvider: () => '2024-07-24T00:00:00.000Z' });

  const result = chain.validateChain();
  assert.equal(result.valid, true);
});

test('blockchain detects tampered transaction', () => {
  const keyPair = generateKeyPair();
  const chain = new Blockchain({ difficulty: 1, blockSize: 2 });
  const tx = createSignedTx(1, keyPair);

  chain.appendTransactions([tx], { timestampProvider: () => '2024-07-24T00:00:00.000Z' });
  chain.chain[1].transactions[0].authorized_use = 'Tampered';

  const result = chain.validateChain();
  assert.equal(result.valid, false);
});
