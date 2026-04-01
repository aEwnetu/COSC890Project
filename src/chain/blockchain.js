const { hashBlockHeader, isHashValidForDifficulty, mineBlock, calculateWork } = require('./block');
const { getMerkleProof, getMerkleRoot, verifyMerkleProof } = require('./merkle');
const { canonicalStringify, sha256 } = require('../tx/normalize');
const { verifyHash } = require('../crypto/signing');

class Blockchain {
  constructor(options = {}) {
    this.blockSize = options.blockSize || 25;
    this.difficulty = options.difficulty || 3;
    this.chain = options.chain || [Blockchain.createGenesisBlock(this.difficulty)];
  }

  static createGenesisBlock(difficulty) {
    const timestamp = '1970-01-01T00:00:00.000Z';
    const block = {
      index: 0,
      timestamp,
      prevHash: '0'.repeat(64),
      nonce: 0,
      difficulty,
      merkleRoot: getMerkleRoot([]),
      txCount: 0,
      blockHash: '',
      transactions: [],
    };

    block.blockHash = hashBlockHeader(block);
    return block;
  }

  static validateSignedTransaction(tx) {
    if (!tx || !tx.txHash || !tx.issuerPublicKey || !tx.signature || !tx.canonicalTxJson) {
      return false;
    }

    const recomputedHash = sha256(tx.canonicalTxJson);
    if (recomputedHash !== tx.txHash) {
      return false;
    }

    const parsed = JSON.parse(tx.canonicalTxJson);
    const recanonicalized = canonicalStringify(parsed);
    if (recanonicalized !== tx.canonicalTxJson) {
      return false;
    }

    for (const key of Object.keys(parsed)) {
      if (tx[key] !== parsed[key]) {
        return false;
      }
    }

    return verifyHash(tx.issuerPublicKey, tx.txHash, tx.signature);
  }

  appendTransactions(transactions, options = {}) {
    const blocksAdded = [];
    const timestampProvider = options.timestampProvider || (() => new Date().toISOString());

    for (let i = 0; i < transactions.length; i += this.blockSize) {
      const batch = transactions.slice(i, i + this.blockSize);
      const prev = this.chain[this.chain.length - 1];
      const block = mineBlock({
        index: this.chain.length,
        timestamp: timestampProvider(),
        prevHash: prev.blockHash,
        difficulty: this.difficulty,
        transactions: batch,
      });

      this.chain.push(block);
      blocksAdded.push(block);
    }

    return blocksAdded;
  }

  getTransaction(txHash) {
    for (const block of this.chain) {
      const tx = block.transactions.find((item) => item.txHash === txHash);
      if (tx) {
        return { block, tx };
      }
    }

    return null;
  }

  getMerkleProof(txHash) {
    const found = this.getTransaction(txHash);
    if (!found) {
      return null;
    }

    return {
      blockHash: found.block.blockHash,
      merkleRoot: found.block.merkleRoot,
      proof: getMerkleProof(found.block.transactions.map((tx) => tx.txHash), txHash),
      txHash,
    };
  }

  verifyProof(txHash, proofBundle) {
    if (!proofBundle) {
      return false;
    }

    return verifyMerkleProof(txHash, proofBundle.proof, proofBundle.merkleRoot);
  }

  static cumulativeWork(chain) {
    return chain.reduce((acc, block) => acc + calculateWork(block.difficulty), 0n);
  }

  validateChain(chain = this.chain) {
    if (!chain || chain.length === 0) {
      return { valid: false, reason: 'Chain is empty' };
    }

    if (chain[0].index !== 0) {
      return { valid: false, reason: 'Invalid genesis index' };
    }

    for (let i = 1; i < chain.length; i += 1) {
      const current = chain[i];
      const previous = chain[i - 1];

      if (current.prevHash !== previous.blockHash) {
        return { valid: false, reason: `Broken prevHash at block ${current.index}` };
      }

      const recomputedHash = hashBlockHeader(current);
      if (recomputedHash !== current.blockHash) {
        return { valid: false, reason: `Block hash mismatch at block ${current.index}` };
      }

      if (!isHashValidForDifficulty(current.blockHash, current.difficulty)) {
        return { valid: false, reason: `PoW invalid at block ${current.index}` };
      }

      const merkleRoot = getMerkleRoot(current.transactions.map((tx) => tx.txHash));
      if (merkleRoot !== current.merkleRoot) {
        return { valid: false, reason: `Merkle root mismatch at block ${current.index}` };
      }

      for (const tx of current.transactions) {
        if (!Blockchain.validateSignedTransaction(tx)) {
          return { valid: false, reason: `Invalid transaction signature in block ${current.index}` };
        }
      }
    }

    return { valid: true, reason: 'OK' };
  }

  resolveFork(candidateChains) {
    const currentWork = Blockchain.cumulativeWork(this.chain);
    let winner = this.chain;

    for (const candidate of candidateChains) {
      const validation = this.validateChain(candidate);
      if (!validation.valid) {
        continue;
      }

      const candidateWork = Blockchain.cumulativeWork(candidate);
      if (candidateWork > currentWork) {
        winner = candidate;
      } else if (candidateWork === currentWork && candidate.length > winner.length) {
        winner = candidate;
      }
    }

    this.chain = winner;
    return this.chain;
  }
}

module.exports = {
  Blockchain,
};
