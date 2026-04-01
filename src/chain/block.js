const { getMerkleRoot } = require('./merkle');
const { sha256 } = require('../tx/normalize');

function hashBlockHeader(header) {
  const source = [
    header.index,
    header.timestamp,
    header.prevHash,
    header.nonce,
    header.difficulty,
    header.merkleRoot,
    header.txCount,
  ].join('|');

  return sha256(source);
}

function isHashValidForDifficulty(hash, difficulty) {
  return hash.startsWith('0'.repeat(difficulty));
}

function calculateWork(difficulty) {
  return BigInt(16) ** BigInt(difficulty);
}

function mineBlock({ index, timestamp, prevHash, difficulty, transactions }) {
  const txHashes = transactions.map((tx) => tx.txHash);
  const merkleRoot = getMerkleRoot(txHashes);

  let nonce = 0;
  while (true) {
    const header = {
      index,
      timestamp,
      prevHash,
      nonce,
      difficulty,
      merkleRoot,
      txCount: transactions.length,
    };

    const blockHash = hashBlockHeader(header);
    if (isHashValidForDifficulty(blockHash, difficulty)) {
      return {
        ...header,
        blockHash,
        transactions,
      };
    }

    nonce += 1;
  }
}

module.exports = {
  calculateWork,
  hashBlockHeader,
  isHashValidForDifficulty,
  mineBlock,
};
