const test = require('node:test');
const assert = require('node:assert/strict');
const { getMerkleRoot, getMerkleProof, verifyMerkleProof } = require('../src/chain/merkle');

test('merkle proof verifies for included transaction', () => {
  const hashes = ['a1', 'b2', 'c3', 'd4'].map((s) => s.padEnd(64, '0'));
  const root = getMerkleRoot(hashes);
  const proof = getMerkleProof(hashes, hashes[2]);

  assert.equal(verifyMerkleProof(hashes[2], proof, root), true);
});

test('merkle proof fails for tampered hash', () => {
  const hashes = ['11', '22', '33'].map((s) => s.padEnd(64, '0'));
  const root = getMerkleRoot(hashes);
  const proof = getMerkleProof(hashes, hashes[1]);

  assert.equal(verifyMerkleProof(hashes[0], proof, root), false);
});
