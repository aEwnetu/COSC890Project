const fs = require('fs');
const path = require('path');
const { Blockchain } = require('../chain/blockchain');

class LedgerService {
  constructor() {
    this.chainPath = path.join(process.cwd(), 'data', 'chain', 'ledger.json');
    this.blockchain = new Blockchain();
    this.reload();
  }

  reload() {
    if (!fs.existsSync(this.chainPath)) {
      return;
    }

    const parsed = JSON.parse(fs.readFileSync(this.chainPath, 'utf8'));
    if (Array.isArray(parsed.chain) && parsed.chain.length > 0) {
      this.blockchain.chain = parsed.chain;
    }
  }

  getChainHeaders() {
    return this.blockchain.chain.map((block) => ({
      index: block.index,
      timestamp: block.timestamp,
      prevHash: block.prevHash,
      blockHash: block.blockHash,
      difficulty: block.difficulty,
      merkleRoot: block.merkleRoot,
      txCount: block.txCount,
    }));
  }

  getBlock(hash) {
    return this.blockchain.chain.find((block) => block.blockHash === hash) || null;
  }

  getTransaction(txHash) {
    return this.blockchain.getTransaction(txHash);
  }

  getProof(txHash) {
    return this.blockchain.getMerkleProof(txHash);
  }

  verify(txHash, proofBundle) {
    const found = this.getTransaction(txHash);
    if (!found) {
      return { valid: false, reason: 'Transaction not found' };
    }

    const txValid = Blockchain.validateSignedTransaction(found.tx);
    if (!txValid) {
      return { valid: false, reason: 'Transaction signature invalid' };
    }

    const proofValid = this.blockchain.verifyProof(txHash, proofBundle);
    return {
      valid: txValid && proofValid,
      reason: proofValid ? 'Proof and signature valid' : 'Merkle proof invalid',
      blockHash: found.block.blockHash,
    };
  }

  searchFlights(query) {
    const rows = [];
    for (const block of this.blockchain.chain) {
      for (const tx of block.transactions) {
        rows.push({ blockHash: block.blockHash, ...tx });
      }
    }

    return rows.filter((tx) => {
      if (query.location && !String(tx.location_area_surveyed || '').toLowerCase().includes(String(query.location).toLowerCase())) {
        return false;
      }
      if (query.model && !String(tx.drone_make_model || '').toLowerCase().includes(String(query.model).toLowerCase())) {
        return false;
      }
      if (query.startDate && tx.timestamp && new Date(tx.timestamp) < new Date(query.startDate)) {
        return false;
      }
      if (query.endDate && tx.timestamp && new Date(tx.timestamp) > new Date(query.endDate)) {
        return false;
      }
      return true;
    });
  }
}

module.exports = {
  LedgerService,
};
